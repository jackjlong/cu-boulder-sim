import { attribute, cameraPosition, float, floor, hash, instanceIndex, mix, sin, smoothstep, texture, uniform, varying, vec2, vec3, cos, Fn, cameraViewMatrix, vec4, positionPrevious, time } from "three/tsl";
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
  Vector2,
  Vector3,
  Vector4,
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
  let row = CELLS;
  // The patch lies ahead of the eye, so few blades are spent behind it.
  const ahead = uniform(new Vector2());
  const forward = new Vector3();

  const layer = (cell: number, count: number, blades: number, width: number, from: number, to: number, tall: number) => {
    const plain = from > 0;
    const source = tuft(blades, cell * 0.75, width, plain);
    const geometry = new InstancedBufferGeometry();
    geometry.index = source.index;
    for (const name of ["position", "blade"]) geometry.setAttribute(name, source.getAttribute(name));
    geometry.instanceCount = count * count;
    const shape = attribute<"vec4">("blade", "vec4");
    const local = attribute<"vec3">("position", "vec3");
    // The grid slides with the eye in whole cells, so every tuft keeps its place in the world.
    const home = floor(cameraPosition.xz.add(ahead.mul((count * cell) / 2 - 0.8)).div(cell)).sub(count / 2);
    const id = vec2(float(instanceIndex.mod(count)), floor(float(instanceIndex).div(count))).add(home).toVar();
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
    const away = at.sub(cameraPosition.xz).length().toVar();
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
  };
  layer(0.06, 150, 11, 0.0040, 0, 7.6, 0.058);
  layer(0.13, 200, 13, 0.0100, 5.4, 21, 0.056);

  return {
    group,
    /** Height and cover near the eye, a pair for each cell, with the world place of its first corner. */
    ground: { map, corner: corner.value, unit: SPAN / CELLS, cells: CELLS },
    /** Call each frame. Height and cover refresh a few rows at a time. */
    update(camera: PerspectiveCamera) {
      const { x, z } = camera.position;
      camera.getWorldDirection(forward);
      const level = Math.hypot(forward.x, forward.z) || 1;
      ahead.value.set(forward.x / level, forward.z / level);
      const unit = SPAN / CELLS;
      const far = Math.max(Math.abs(want.x + SPAN / 2 - x), Math.abs(want.y + SPAN / 2 - z));
      if (row >= CELLS && far > 8) {
        want.set(Math.round((x - SPAN / 2) / unit) * unit, Math.round((z - SPAN / 2) / unit) * unit);
        row = 0;
      }
      if (row >= CELLS) return;
      const end = far > 40 ? CELLS : Math.min(CELLS, row + 8);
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
    },
  };
}

