// Writes PNG files, and a small stand-in for a browser canvas that fills and strokes flat shapes.
import { deflateSync } from "node:zlib";

const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
const crc = (bytes: Uint8Array) => {
  let c = 0xffffffff;
  for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
/** Eight-bit colour, three channels. Each row takes the filter that leaves the smallest numbers. */
export function png(rgb: Uint8Array, w: number, h: number) {
  const row = w * 3;
  const raw = Buffer.alloc((row + 1) * h);
  const tries = Array.from({ length: 5 }, () => new Uint8Array(row));
  for (let y = 0; y < h; y++) {
    const at = y * row;
    let best = 0,
      least = Infinity;
    for (let f = 0; f < 5; f++) {
      const out = tries[f];
      let sum = 0;
      for (let i = 0; i < row; i++) {
        const a = i > 2 ? rgb[at + i - 3] : 0,
          b = y ? rgb[at + i - row] : 0,
          c = y && i > 2 ? rgb[at + i - row - 3] : 0;
        let guess = 0;
        if (f === 1) guess = a;
        else if (f === 2) guess = b;
        else if (f === 3) guess = (a + b) >> 1;
        else if (f === 4) {
          const p = a + b - c;
          const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
          guess = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        }
        out[i] = rgb[at + i] - guess;
        sum += out[i] < 128 ? out[i] : 256 - out[i];
      }
      if (sum < least) (least = sum), (best = f);
    }
    raw[y * (row + 1)] = best;
    raw.set(tries[best], y * (row + 1) + 1);
  }
  const chunk = (name: string, data: Uint8Array) => {
    const out = Buffer.alloc(data.length + 12);
    out.writeUInt32BE(data.length);
    out.write(name, 4, "latin1");
    out.set(data, 8);
    out.writeUInt32BE(crc(out.subarray(4, data.length + 8)), data.length + 8);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", new Uint8Array())]);
}

type Spot = [number, number];
/** The few canvas calls the traced ground uses, drawn with 4 x 4 samples for each pixel. */
export class Sheet {
  fillStyle = "#000000";
  strokeStyle = "#000000";
  lineWidth = 1;
  lineCap = "butt";
  private path: Spot[] = [];
  private kept: Pick<Sheet, "fillStyle" | "strokeStyle" | "lineWidth" | "lineCap">[] = [];
  readonly rgb: Uint8Array;
  readonly w: number;
  readonly h: number;
  private x0: number;
  private z0: number;
  private scale: number;
  constructor(w: number, h: number, x0: number, z0: number, scale: number) {
    this.w = w; this.h = h; this.x0 = x0; this.z0 = z0; this.scale = scale;
    this.rgb = new Uint8Array(w * h * 3);
  }
  save() {
    const { fillStyle, strokeStyle, lineWidth, lineCap } = this;
    this.kept.push({ fillStyle, strokeStyle, lineWidth, lineCap });
  }
  restore() {
    Object.assign(this, this.kept.pop());
  }
  beginPath() {
    this.path = [];
  }
  moveTo(x: number, z: number) {
    this.path.push([(x - this.x0) * this.scale, (z - this.z0) * this.scale]);
  }
  lineTo(x: number, z: number) {
    this.moveTo(x, z);
  }
  fill() {
    this.cover([this.path], this.fillStyle);
  }
  stroke() {
    const half = (this.lineWidth * this.scale) / 2;
    const shapes: Spot[][] = [];
    this.path.forEach(([x, z], i) => {
      if (!i) return;
      const [a, b] = this.path[i - 1];
      const l = Math.hypot(x - a, z - b) || 1;
      const [nx, nz] = [(-(z - b) / l) * half, ((x - a) / l) * half];
      shapes.push([[a + nx, b + nz], [x + nx, z + nz], [x - nx, z - nz], [a - nx, b - nz]]);
      if (i < this.path.length - 1) shapes.push(Array.from({ length: 16 }, (_, k): Spot => [x + half * Math.cos((k * Math.PI) / 8), z + half * Math.sin((k * Math.PI) / 8)]));
    });
    this.cover(shapes, this.strokeStyle);
  }
  /** Any pixel that a shape touches takes the colour by how much of it is covered. Shapes of one call count once. */
  private cover(shapes: Spot[][], style: string) {
    const colour = [1, 3, 5].map((i) => parseInt(style.slice(i, i + 2), 16));
    const xs = shapes.flat().map((p) => p[0]),
      zs = shapes.flat().map((p) => p[1]);
    if (!xs.length) return;
    const c0 = Math.max(0, Math.floor(Math.min(...xs))),
      c1 = Math.min(this.w - 1, Math.ceil(Math.max(...xs))),
      r0 = Math.max(0, Math.floor(Math.min(...zs))),
      r1 = Math.min(this.h - 1, Math.ceil(Math.max(...zs)));
    if (c1 < c0) return;
    const wide = (c1 - c0 + 1) * 4;
    const hit = new Uint8Array(wide);
    const sum = new Uint8Array(c1 - c0 + 1);
    for (let r = r0; r <= r1; r++) {
      sum.fill(0);
      for (let s = 0; s < 4; s++) {
        hit.fill(0);
        const z = r + (s + 0.5) / 4;
        for (const shape of shapes) {
          const cross: number[] = [];
          for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
            const [ax, az] = shape[i],
              [bx, bz] = shape[j];
            if (az > z !== bz > z) cross.push(((bx - ax) * (z - az)) / (bz - az) + ax);
          }
          cross.sort((a, b) => a - b);
          for (let i = 0; i + 1 < cross.length; i += 2) {
            const a = Math.max(0, Math.ceil((cross[i] - c0) * 4 - 0.5)),
              b = Math.min(wide - 1, Math.floor((cross[i + 1] - c0) * 4 - 0.5));
            for (let k = a; k <= b; k++) hit[k] = 1;
          }
        }
        for (let k = 0; k < wide; k++) sum[k >> 2] += hit[k];
      }
      for (let c = c0; c <= c1; c++) {
        const t = sum[c - c0] / 16;
        if (!t) continue;
        const k = (r * this.w + c) * 3;
        for (let n = 0; n < 3; n++) this.rgb[k + n] = Math.round(this.rgb[k + n] + (colour[n] - this.rgb[k + n]) * t);
      }
    }
  }
}
