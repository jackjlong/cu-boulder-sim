import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  DirectionalLight,
  HemisphereLight,
  LinearFilter,
  Mesh,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
} from "three";
import { MeshBasicNodeMaterial, PMREMGenerator, type Node, type WebGPURenderer } from "three/webgpu";
import {
  Fn,
  asin,
  atan,
  cameraProjectionMatrix,
  cameraViewMatrix,
  clamp,
  color,
  lightTargetDirection,
  max,
  min,
  mix,
  normalView,
  positionGeometry,
  smoothstep,
  texture,
  varying,
  vec2,
  vec4,
} from "three/tsl";
import { addHaze, paintedSky, setTone } from "./atmosphere.ts";
import { light, sky, sunOffset } from "./palette.ts";

export { sunOffset } from "./palette.ts";

// The cloud painting covers the full compass and the lowest part of the sky.
const cloudTop = 1.12;

/**
 * Paint cumulus with a round brush: a cool body, then warm light on the side
 * that faces the sun. Alpha stores coverage, so the sky gradient shows through.
 */
function paintClouds() {
  const width = 4096,
    height = 768;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  let seed = 4021;
  const random = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  const css = (hex: number, alpha: number) =>
    `rgba(${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255},${alpha})`;
  const sunAt = ((Math.atan2(sunOffset.z, sunOffset.x) / (2 * Math.PI) + 1) % 1) * width;
  const dab = (x: number, y: number, r: number, hex: number, alpha: number, flat = 1) => {
    // Repeat each mark across the seam behind the camera's starting view.
    for (const wrap of [-width, 0, width]) {
      if (x + wrap < -r * 1.1 || x + wrap > width + r * 1.1) continue;
      ctx.save();
      ctx.translate(x + wrap, y);
      ctx.scale(1, flat);
      const soft = ctx.createRadialGradient(0, 0, r * 0.78, 0, 0, r);
      soft.addColorStop(0, css(hex, alpha));
      soft.addColorStop(1, css(hex, 0));
      ctx.fillStyle = soft;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
  };
  const row = (elevation: number) => height * (1 - elevation / cloudTop);
  const cloud = (x: number, elevation: number, w: number) => {
    const base = row(elevation);
    let toSun = sunAt - x;
    if (Math.abs(toSun) > width / 2) toSun -= Math.sign(toSun) * width;
    const lean = Math.max(-1, Math.min(1, toSun / 500));
    // Two or three towers of different heights keep each outline lopsided.
    const towers = Array.from({ length: 2 + Math.floor(random() * 2) }, () => ({
      u: (random() - 0.5) * 0.62,
      h: w * (0.13 + random() * 0.17),
      s: 0.13 + random() * 0.13,
    }));
    const puffs = Array.from({ length: 110 }, () => {
      const u = (random() + random() - 1) * 0.5;
      let crown = w * 0.03 * (1 - (2 * u) ** 2);
      for (const t of towers) crown = Math.max(crown, t.h * Math.exp(-(((u - t.u) / t.s) ** 2)));
      const v = random() ** 0.7;
      const r = w * (0.014 + 0.042 * random()) * (0.4 + crown / (w * 0.17)) * (1.15 - 0.5 * v);
      return { x: x + u * w, y: base - Math.max(r * 0.35, crown * v), r, v };
    }).sort((a, b) => a.v - b.v);
    // Lay the cool body first and warm light over its top and sunward side.
    for (const p of puffs) dab(p.x, p.y, p.r, sky.cloudShade, 0.9);
    for (const p of puffs)
      if (p.v > 0.2) dab(p.x + lean * p.r * 0.12, p.y - p.r * 0.17, p.r * 0.95, sky.cloud, 0.35 + 0.55 * p.v);
    // Sweep the base flat.
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    dab(x, base + w * 0.11, w * 0.7, 0, 1, 0.16);
    ctx.restore();
    for (let i = 0; i < 4; i++)
      dab(
        x + (random() - 0.5) * w * 0.8,
        base - random() * w * 0.012,
        w * (0.05 + random() * 0.07),
        sky.cloudShade,
        0.5,
        0.1,
      );
  };
  // Far banks sit low and small. Larger clouds drift above, clear of the sun.
  for (let i = 0; i < 24; i++) cloud(((i + random() * 0.8) * width) / 24, 0.075 + random() * 0.09, 90 + random() * 130);
  for (let i = 0; i < 11; i++) {
    const x = ((i + 0.15 + random() * 0.7) * width) / 11;
    cloud(x, Math.abs(x - sunAt) < 330 ? 0.24 : 0.3 + random() * 0.3, 210 + random() * 240);
  }
  // Thin, high strokes give the upper sky a brush direction.
  for (let i = 0; i < 70; i++)
    dab(random() * width, row(0.62 + random() * 0.36), 60 + random() * 160, sky.cloud, 0.1 + random() * 0.09, 0.08);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  // The compass angle jumps at the seam, which would pick the smallest mip.
  map.generateMipmaps = false;
  map.minFilter = LinearFilter;
  return map;
}

// Draw at the far plane after opaque geometry, shading only exposed sky.
function addSky(scene: Scene) {
  const material = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  const clouds = texture(paintClouds());
  // The box turns with the camera but never moves away from it.
  material.vertexNode = Fn(() => {
    const ray = cameraViewMatrix.mul(vec4(positionGeometry, 0));
    return cameraProjectionMatrix.mul(vec4(ray.xyz, 1)).xyww;
  })();
  material.colorNode = Fn(() => {
    const ray = varying(positionGeometry).normalize().toVar();
    const up = asin(clamp(ray.y, 0, 1)).div(cloudTop);
    // Row zero of the painting is the top, and the texture is flipped on upload.
    const cloud = clouds.sample(vec2(atan(ray.z, ray.x).div(2 * Math.PI), min(up, 0.998)));
    // The lowest banks sink into the same haze as the mountains.
    return mix(paintedSky(ray), cloud.rgb, cloud.a.mul(smoothstep(0.02, 0.2, up)).mul(0.94));
  })();
  const box = new BoxGeometry();
  box.deleteAttribute("normal");
  box.deleteAttribute("uv");
  const mesh = new Mesh(box, material);
  mesh.name = "Campus sky";
  mesh.frustumCulled = false;
  mesh.renderOrder = 1000;
  scene.add(mesh);
}

/**
 * Wrap grazing sunlight, so walls the sun only skims still read as lit. This
 * scales the sun's own color, because the materials multiply it by the angle.
 */
function softSun(sun: DirectionalLight) {
  const facing = max(normalView.dot(lightTargetDirection(sun)), 0.001);
  return color(light.sun).mul(light.sunIntensity).mul(smoothstep(-0.02, 0.24, facing).mul(0.44).div(facing).add(0.56));
}

/** The same warm sun and cool shade everywhere on campus. */
export function campusDaylight(scene: Scene, renderer: WebGPURenderer, sun: DirectionalLight) {
  addHaze(scene);
  sun.color.setHex(light.sun);
  sun.intensity = light.sunIntensity;
  (sun as DirectionalLight & { colorNode: Node }).colorNode = softSun(sun);
  sun.position.copy(sunOffset);
  scene.add(new HemisphereLight(light.skyFill, light.groundFill, light.fillIntensity));
  scene.environmentIntensity = light.environment;
  setTone(renderer);
  return { prepareSky: () => addSky(scene) };
}

/** Soft sky and ground colors for reflections in metal and polished stone. */
export function outdoorEnvironment(renderer: WebGPURenderer) {
  const surroundings = new Scene();
  const material = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  const height = positionGeometry.normalize().y;
  const above = mix(color(0xf2d2ae), color(0x8fb4d4), smoothstep(0, 0.45, height));
  material.colorNode = mix(color(0x6e7a62), above, smoothstep(-0.4, 0.08, height));
  const dome = new SphereGeometry(40, 20, 14);
  surroundings.add(new Mesh(dome, material));
  const pmrem = new PMREMGenerator(renderer);
  const { texture: environment } = pmrem.fromScene(surroundings, 0.04);
  pmrem.dispose();
  material.dispose();
  dome.dispose();
  return environment;
}
