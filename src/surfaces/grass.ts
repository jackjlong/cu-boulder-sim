import { attribute, cameraPosition, float, hash, instanceIndex, int, ivec2, mix, sin, smoothstep, texture, textureLoad, uniform, varying, vec2, vec3, cos, Fn, cameraViewMatrix, vec4, positionPrevious, time } from "three/tsl";
import {
  BufferGeometry,
  ClampToEdgeWrapping,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  FloatType,
  Group,
  InstancedBufferGeometry,
  Mesh,
  NearestFilter,
  RGFormat,
  Sphere,
  Vector2,
  Vector4,
  type Vector3,
  type PerspectiveCamera,
} from "three/webgpu";
import { lawnTint } from "./ground.ts";
import { SurfaceMaterial } from "./material.ts";
import { turfSun } from "./sky.ts";
import type { F, V2, V3 } from "./frame.ts";
import { randomFrom } from "./trees/grow.ts";
import { windNow, windStrength } from "./trees/wind.ts";

/** Air blown down onto the lawn at a place: east, south, strength from 0 to 1. The jetpack sets it. */
export const grassWash = uniform(new Vector4());

const SPAN = 64;
const CELLS = 256;
/** Tufts on each side of a block. Whole blocks are left out where nobody looks and where no turf grows. */
const BLOCK = 10;
/** Room for the blocks of one layer around the eye. */
const MOST = 1200;
/** Up to so many metres over the lawn the eye sees every blade. Higher up they fade as they do with distance. */
const HEAD = 4;
type Sight = { sphere: (ball: Sphere) => boolean };

/** One tuft: `blades` bent blades around a point, 1 unit tall. */
function tuft(blades: number, spread: number, width: number, plain: boolean) {
  const random = randomFrom(blades * 31 + 7);
  const position: number[] = [];
  const blade: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < blades; i++) {
    const a = random() * 6.28;
    const r = Math.sqrt(random()) * spread;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const facing = random() * 6.28;
    const lean = 0.25 + random() * 0.75;
    const tall = 0.55 + random() * 0.6;
    const tone = random();
    const row = position.length / 3;
    const cx = Math.cos(facing);
    const cz = Math.sin(facing);
    for (const [t, w] of plain ? [[0, 1], [1, 0]] : [[0, 1], [0.55, 0.8], [1, 0]]) {
      const bend = lean * t * t * 0.055;
      for (const s of w ? [-1, 1] : [0]) {
        position.push(x + cz * s * w * width * 0.5 + cx * bend, t * tall * (1 - 0.18 * lean * t), z - cx * s * w * width * 0.5 + cz * bend);
        blade.push(t, tone, cx * lean, cz * lean);
      }
    }
    if (plain) index.push(row, row + 1, row + 2);
    else index.push(row, row + 1, row + 2, row + 2, row + 1, row + 3, row + 2, row + 3, row + 4);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("blade", new Float32BufferAttribute(blade, 4));
  geometry.setIndex(index);
  return geometry;
}

export type GrassOptions = {
  /** Ground height, and whether mown grass grows there (0 to 1). Called for about 65,000 points when the eye moves 8 m. */
  height: (x: number, z: number) => number;
  cover: (x: number, z: number) => number;
  /** Metres past the edge of the turf, less than nothing on it. `cover` is too coarse for a clean edge along a walk. */
  edge?: (at: V2) => F;
};

/** Real blades of mown grass around the eye, over the `lawn` surface. */
export function createGrass({ height, cover, edge }: GrassOptions) {
  const group = new Group();
  group.name = "grass";
  // Height and cover near the eye, read by every blade in the vertex stage.
  const make = () => {
    const map = new DataTexture(new Float32Array(CELLS * CELLS * 2), CELLS, CELLS, RGFormat, FloatType);
    map.wrapS = map.wrapT = ClampToEdgeWrapping;
    map.minFilter = map.magFilter = NearestFilter;
    map.generateMipmaps = false;
    return map;
  };
  const map = make();
  const next = new Float32Array(CELLS * CELLS * 2);
  const corner = uniform(new Vector2(1e6, 1e6));
  const want = new Vector2(1e6, 1e6);
  /** Where the eye was in the last picture. */
  const last = new Vector2(1e6, 1e6);
  let row = CELLS;
  // The blocks to draw, by their place in the world: a line for each layer.
  const list = new DataTexture(new Float32Array(MOST * 2 * 2), MOST, 2, RGFormat, FloatType);
  list.minFilter = list.magFilter = NearestFilter;
  list.generateMipmaps = false;
  list.needsUpdate = true;

  const layer = (cell: number, blades: number, width: number, from: number, to: number, tall: number) => {
    const plain = from > 0, line = plain ? 1 : 0;
    const source = tuft(blades, cell * 0.75, width, plain);
    const geometry = new InstancedBufferGeometry();
    geometry.index = source.index;
    for (const name of ["position", "blade"]) geometry.setAttribute(name, source.getAttribute(name));
    geometry.instanceCount = 0;
    const shape = attribute<"vec4">("blade", "vec4");
    const local = attribute<"vec3">("position", "vec3");
    const nth = int(instanceIndex), inside = nth.mod(BLOCK * BLOCK).toVar();
    const block = textureLoad(list, ivec2(nth.div(BLOCK * BLOCK), line)).xy;
    const id = block.mul(BLOCK).add(vec2(float(inside.mod(BLOCK)), float(inside.div(BLOCK)))).toVar();
    const seed = id.x.add(8192).mul(7.31).add(id.y.add(8192).mul(311.7)).toVar();
    const at = id.add(vec2(hash(seed), hash(seed.add(0.37)))).mul(cell).toVar() as V2;
    const place = at.sub(corner).div(SPAN);
    const lookup = (offset: V2) => texture(map, place.add(offset)).level(float(0));
    const here = lookup(vec2(0) as V2).toVar();
    // Smooth the height by hand. Float pictures cannot always be filtered.
    const texel = 1 / CELLS;
    const part = place.mul(CELLS).sub(0.5).fract();
    const base = place.sub(part.sub(0.5).mul(texel));
    const h = (x: number, y: number) => texture(map, base.add(vec2(x * texel, y * texel))).level(float(0)).x;
    const level = mix(mix(h(0, 0), h(1, 0), part.x), mix(h(0, 1), h(1, 1), part.x), part.y);
    const away = vec3(at.sub(cameraPosition.xz), cameraPosition.y.sub(level).sub(HEAD).max(0)).length().toVar();
    const fade = smoothstep(to, to * 0.5, away).mul(from ? smoothstep(from * 0.8, from, away) : 1);
    const lawn = lawnTint(vec2(at.x, at.y.negate()) as V2);
    const size = fade.mul(smoothstep(0.35, 0.75, here.y)).mul(hash(seed.add(0.71)).mul(0.55).add(0.7)).mul(lawn.lump.mul(0.5).add(1)).mul(edge ? smoothstep(0.0, -0.05, edge(at)) : 1).toVar();
    const turn = hash(seed.add(0.13)).mul(6.283);
    const spun = (x: F, z: F) => vec2(x.mul(cos(turn)).sub(z.mul(sin(turn))), x.mul(sin(turn)).add(z.mul(cos(turn))));

    const sway = sin(windNow.mul(2.3).add(at.x.mul(0.9)).add(at.y.mul(1.3))).mul(windStrength).mul(0.006);
    const positionNode = Fn(() => {
      const flat = spun(local.x as F, local.z as F).mul(size.max(0.0001));
      const off = at.sub(grassWash.xy).toVar();
      const far = off.length().max(0.05).toVar();
      const push = smoothstep(4.2, 0.4, far).mul(grassWash.z).mul(sin(far.mul(7).sub(time.mul(34)).add(seed)).mul(0.25).add(0.75)).mul(shape.x).toVar();
      const blown = off.div(far).mul(push).mul(size).mul(0.055);
      const p = vec3(at.x.add(flat.x).add(sway.mul(shape.x)).add(blown.x), level.add(local.y.mul(size).mul(tall).mul(push.mul(-0.6).add(1))).sub(0.004), at.y.add(flat.y).add(blown.y));
      positionPrevious.assign(p);
      return p;
    })();
    const tint = varying(lawn.tint);
    const tone = shape.y;
    const straw = smoothstep(0.975, 0.985, tone);
    const green = mix(vec3(0.052, 0.088, 0.024), vec3(0.105, 0.140, 0.040), tone);
    const colour = mix(green, vec3(0.30, 0.24, 0.125), straw).mul(shape.x.mul(0.55).add(0.80)).mul(tint).mul(1.75).toVar();
    const colorNode = colour;
    // A blade thinner than a pixel must not glint, or the lawn turns to pale speckle against the sun.
    const roughnessNode = varying(mix(0.78, 1, smoothstep(1.5, 6, away))) as F;
    const throughNode = colour.mul(vec3(0.9, 1.0, 0.4)).mul(0.7) as V3;
    const aoNode = shape.x.mul(0.35).add(0.65);
    // Mostly the ground's own direction, so blades and lawn take the same light.
    const lean = varying(spun(shape.z as F, shape.w as F));
    const normalNode = cameraViewMatrix.mul(vec4(vec3(lean.x.mul(0.42), 1, lean.y.mul(0.42)).normalize(), 0)).xyz;
    const material = new SurfaceMaterial("leaves", { name: "grass-blades", side: DoubleSide }, { colorNode, roughnessNode, throughNode, aoNode, normalNode, positionNode, bumpShadeNode: turfSun as unknown as F, glareNode: float(0.25) as F });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    group.add(mesh);
    const wide = cell * BLOCK, side = Math.ceil((SPAN * 2) / wide);
    return { geometry, line, wide, side, from: from * 0.8, to, turf: new Float32Array(side * side * 2) };
  };
  const layers = [layer(0.06, 11, 0.0040, 0, 7.6, 0.058), layer(0.13, 13, 0.0100, 5.4, 21, 0.056)];

  /** Where `turf` holds the lowest and the highest ground with turf in a block. Worked out once for each new map, which clears
   * the numbers. Past the edge of the map its last row goes on, as it does in the shader. */
  function survey({ wide, side, turf }: (typeof layers)[number], x: number, z: number) {
    const unit = SPAN / CELLS, across = x - Math.floor((corner.value.x - SPAN / 2) / wide), down = z - Math.floor((corner.value.y - SPAN / 2) / wide);
    if (across < 0 || down < 0 || across >= side || down >= side) return -1;
    const at = (down * side + across) * 2;
    if (!Number.isNaN(turf[at])) return at;
    const data = map.image.data as Float32Array, x0 = x * wide - corner.value.x, z0 = z * wide - corner.value.y;
    turf[at] = Infinity;
    turf[at + 1] = -Infinity;
    for (let k = Math.floor(z0 / unit); k * unit < z0 + wide; k++)
      for (let i = Math.floor(x0 / unit); i * unit < x0 + wide; i++) {
        const o = (Math.min(Math.max(k, 0), CELLS - 1) * CELLS + Math.min(Math.max(i, 0), CELLS - 1)) * 2;
        if (data[o + 1] <= 0.35) continue;
        turf[at] = Math.min(turf[at], data[o]);
        turf[at + 1] = Math.max(turf[at + 1], data[o]);
      }
    return at;
  }

  const ball = new Sphere();
  let short = false;
  /** Choose the blocks with turf that are in the picture and near enough to show blades. */
  function choose({ x, y, z }: Vector3, view?: Sight) {
    const picks = list.image.data as Float32Array;
    let changed = false;
    for (const one of layers) {
      const { geometry, line, wide, from, to, turf } = one;
      geometry.instanceCount = 0;
      if (from && short) continue;
      let count = 0;
      for (let bz = Math.floor((z - to) / wide); bz * wide < z + to; bz++)
        for (let bx = Math.floor((x - to) / wide); bx * wide < x + to; bx++) {
          const away = Math.hypot((bx + 0.5) * wide - x, (bz + 0.5) * wide - z), half = wide * 0.71;
          if (away > to + half || away + half < from) continue;
          const at = survey(one, bx, bz);
          if (at < 0 || turf[at] > turf[at + 1]) continue;
          const low = turf[at], high = turf[at + 1];
          if (Math.hypot(Math.max(away - half, 0), Math.max(y - high - HEAD, 0)) > to) continue;
          // Tufts lean out of their block by up to 30 cm.
          ball.center.set((bx + 0.5) * wide, (low + high) / 2, (bz + 0.5) * wide);
          ball.radius = Math.hypot(half + 0.3, (high - low) / 2 + 0.15);
          if (view && !view.sphere(ball)) continue;
          const o = (line * MOST + count++) * 2;
          if (picks[o] === bx && picks[o + 1] === bz) continue;
          picks[o] = bx;
          picks[o + 1] = bz;
          changed = true;
        }
      geometry.instanceCount = count * BLOCK * BLOCK;
    }
    if (changed) list.needsUpdate = true;
  }

  /** Height and cover follow the eye, a few rows at a time. */
  function refresh({ x, z }: Vector3) {
    const unit = SPAN / CELLS;
    const far = Math.max(Math.abs(want.x + SPAN / 2 - x), Math.abs(want.y + SPAN / 2 - z));
    // A jump does not wait for the map of the last place, or blades would stand in the air until all rows are there. Turning
    // round the player takes the eye 12 m at most.
    const jump = far > 40 || Math.max(Math.abs(last.x - x), Math.abs(last.y - z)) > 13;
    last.set(x, z);
    if (far > 8 && (jump || row >= CELLS)) {
      want.set(Math.round((x - SPAN / 2) / unit) * unit, Math.round((z - SPAN / 2) / unit) * unit);
      row = 0;
    }
    if (row >= CELLS) return;
    const end = jump ? CELLS : Math.min(CELLS, row + 8);
    for (; row < end; row++)
      for (let i = 0; i < CELLS; i++) {
        const px = want.x + (i + 0.5) * unit;
        const pz = want.y + (row + 0.5) * unit;
        const o = (row * CELLS + i) * 2;
        next[o] = height(px, pz);
        next[o + 1] = cover(px, pz);
      }
    if (row < CELLS) return;
    (map.image.data as Float32Array).set(next);
    map.needsUpdate = true;
    corner.value.copy(want);
    for (const { turf } of layers) turf.fill(NaN);
  }

  return {
    group,
    /** For slow graphics chips: no single blades past 8 m. */
    shorten(on: boolean) {
      short = on;
    },
    /** Height and cover near the eye, a pair for each cell, with the world place of its first corner. */
    ground: { map, corner: corner.value, unit: SPAN / CELLS, cells: CELLS },
    /** The blocks drawn in the last picture, for each layer: the corner of each and its size. */
    blocks: () => layers.map(({ geometry, line, wide }) => Array.from({ length: geometry.instanceCount / BLOCK ** 2 }, (_, i) => {
      const [x, z] = (list.image.data as Float32Array).subarray((line * MOST + i) * 2);
      return { x: x * wide, z: z * wide, wide };
    })),
    /** Call each frame, once `view` has the camera. Without a view blades stand on every side of it. */
    update({ position }: PerspectiveCamera, view?: Sight) {
      refresh(position);
      choose(position, view);
    },
  };
}
