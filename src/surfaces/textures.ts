import {
  ClampToEdgeWrapping,
  DataTexture,
  ImageBitmapLoader,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  type LoadingManager,
} from "three/webgpu";

// Every picture is loaded once and shared. Nothing is fetched until a page calls `loadSurfaces`, so tests can build
// materials without a network.
const loaded = new Map<string, Texture>();
const pending: Promise<unknown>[] = [];
const waiting: ((loader: ImageBitmapLoader) => void)[] = [];
let loader: ImageBitmapLoader | undefined;

/** Start loading every picture asked for so far, and those asked for later. The manager reports progress and errors. */
export function loadSurfaces(manager: LoadingManager) {
  loader = new ImageBitmapLoader(manager);
  // The channels hold numbers, so the browser must not adjust them.
  loader.setOptions({ colorSpaceConversion: "none", premultiplyAlpha: "none", imageOrientation: "flipY" });
  for (const start of waiting.splice(0)) start(loader);
}

/** All pictures asked for so far are ready. */
export const surfacesReady = () => Promise.all(pending);

function picture(url: string, use: (image: ImageBitmap) => void) {
  pending.push(
    new Promise<void>((resolve, reject) => {
      const start = (from: ImageBitmapLoader) =>
        from.load(
          url,
          (image) => {
            use(image);
            resolve();
          },
          undefined,
          reject,
        );
      if (loader) start(loader);
      else waiting.push(start);
    }),
  );
  // The manager already reports a failure. This only keeps the console quiet about the same one.
  pending.at(-1)!.catch(() => {});
}

/**
 * Lets go of a picture once the renderer has its copy and the smaller sizes. three calls `onUpdate` right after that. Only
 * the size stays, so these maps cannot be sent again: one page has one renderer, and a lost device needs a fresh page.
 */
function dropAfterUpload(map: Texture) {
  map.onUpdate = () => {
    const { width, height } = map;
    const image: unknown = map.image;
    map.onUpdate = null;
    map.image = { width, height };
    map.mipmaps = [];
    if (image instanceof ImageBitmap) image.close();
  };
}

export function surfaceMap(url: string, { srgb = false, anisotropy = 8 } = {}) {
  const known = loaded.get(url);
  if (known) return known;
  const map = new Texture();
  map.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = anisotropy;
  map.flipY = false;
  loaded.set(url, map);
  picture(url, (image) => {
    map.image = image;
    map.needsUpdate = true;
    dropAfterUpload(map);
  });
  return map;
}

/** Two pictures in one, for a shader that may read no more of them: red and green of the first and blue of the second. */
export function pairedMap(url: string, blue: string, { anisotropy = 8 } = {}) {
  const key = url + "+" + blue;
  const known = loaded.get(key);
  if (known) return known;
  const map = new DataTexture(new Uint8Array(4), 1, 1);
  map.colorSpace = NoColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = anisotropy;
  map.generateMipmaps = true;
  loaded.set(key, map);
  const images: ImageBitmap[] = [];
  const arrive = (at: number) => (image: ImageBitmap) => {
    images[at] = image;
    if (!images[0] || !images[1]) return;
    const { width, height } = images[0];
    const [data, other] = images.map((from) => {
      const ctx = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(from, 0, 0, width, height);
      from.close();
      return ctx.getImageData(0, 0, width, height).data;
    });
    for (let i = 2; i < data.length; i += 4) data[i] = other[i];
    map.image = { data: new Uint8Array(data.buffer), width, height };
    map.needsUpdate = true;
    dropAfterUpload(map);
  };
  picture(url, arrive(0));
  picture(blue, arrive(1));
  return map;
}

/** Leaf pictures. Mip levels are averaged by cover, so clear pixels never darken a leaf's edge. */
export function cutoutMap(url: string, cells: number) {
  const known = loaded.get(url);
  if (known) return known as DataTexture;
  const map = new DataTexture(new Uint8Array(4), 1, 1);
  map.colorSpace = NoColorSpace;
  map.wrapS = map.wrapT = ClampToEdgeWrapping;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 4;
  map.generateMipmaps = false;
  loaded.set(url, map);
  picture(url, (image) => {
      const size = image.width;
      const canvas = new OffscreenCanvas(size, size);
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(image, 0, 0);
      image.close();
      const levels = cutoutLevels(ctx.getImageData(0, 0, size, size).data, size, cells);
      map.image = { data: levels[0].data, width: size, height: size };
      map.mipmaps = levels as never;
      map.needsUpdate = true;
      dropAfterUpload(map);
  });
  return map;
}

type Level = { data: Uint8Array; width: number; height: number };

function cutoutLevels(source: Uint8ClampedArray, size: number, cells: number): Level[] {
  // Colour times alpha, so clear pixels add nothing to an average.
  const floats: Float32Array[] = [new Float32Array(size * size * 4)];
  for (let i = 0; i < source.length; i += 4) {
    const a = source[i + 3] / 255;
    floats[0][i] = source[i] * a;
    floats[0][i + 1] = source[i + 1] * a;
    floats[0][i + 2] = source[i + 2] * a;
    floats[0][i + 3] = a;
  }
  // Stop while a cell is still 8 pixels wide, or neighbours would mix.
  for (let n = size / 2; n >= cells * 8; n /= 2) {
    const from = floats.at(-1)!;
    const to = new Float32Array(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = (y * 2 * n * 2 + x * 2) * 4;
        const b = a + n * 2 * 4;
        const o = (y * n + x) * 4;
        for (let c = 0; c < 4; c++) to[o + c] = (from[a + c] + from[a + 4 + c] + from[b + c] + from[b + 4 + c]) / 4;
      }
    floats.push(to);
  }
  const out: Level[] = [];
  let coarse: Uint8Array | null = null;
  for (let l = floats.length - 1; l >= 0; l--) {
    const n = size >> l;
    const pixels = floats[l];
    const data: Uint8Array = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const o = (y * n + x) * 4;
        const a = pixels[o + 3];
        const up = coarse ? ((y >> 1) * (n / 2) + (x >> 1)) * 4 : -1;
        for (let c = 0; c < 3; c++) data[o + c] = a > 0.02 ? pixels[o + c] / a : up >= 0 ? coarse![up + c] : 128;
        data[o + 3] = Math.min(255, a * 255);
      }
    out.unshift({ data, width: n, height: n });
    coarse = data;
  }
  return out;
}
