import {
  atan,
  cameraViewMatrix,
  cross,
  dot,
  faceDirection,
  float,
  Fn,
  If,
  hash,
  interleavedGradientNoise,
  mix,
  normalize,
  normalWorldGeometry,
  positionWorld,
  renderGroup,
  screenCoordinate,
  select,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { Vector3, type Node, type Texture } from "three/webgpu";

/** The smoothing pass adds up many shifted frames, so textures can be read finer than one frame alone could stand. */
export const SHARP = 0.55;

// Shared shader pieces: where a pixel lies on its surface in metres, and how the sun strikes the bumps there.

export type F = Node<"float">;
export type V2 = Node<"vec2">;
export type V3 = Node<"vec3">;

/** Unit vector toward the sun. `createLight` sets it. */
export const sunDirection = uniform(new Vector3(0.5, 0.7, 0.4).normalize()).setGroup(renderGroup);

/** `around` wraps a surface about an upright axis, for drums, apses and domes. */
export type Around = { x: number; z: number; radius: number; y?: number };

/** The geometry's normal, turned to the side that is seen, as three does for its own double-sided materials. */
const seenNormal = () => normalWorldGeometry.mul(faceDirection).toVar() as V3;

/** Metres along the wall and up it. Works at any wall angle and on roof slopes, where `v` runs up the slope. */
export function wallFrame(around?: Around) {
  const n = seenNormal();
  const flat = n.y.abs().greaterThan(0.94);
  const t = select(flat, vec3(1, 0, 0), normalize(vec3(n.z, 0, n.x.negate().add(1e-6)))).toVar() as V3;
  const b = cross(n, t).toVar() as V3;
  let uv: V2;
  if (around) {
    const p = positionWorld.sub(vec3(around.x, around.y ?? 0, around.z));
    const lift = around.y === undefined ? positionWorld.y : atan(p.y, p.xz.length()).mul(around.radius);
    uv = vec2(atan(p.x, p.z).mul(around.radius), lift);
  } else {
    uv = vec2(dot(positionWorld, t), select(n.y.abs().lessThan(0.02), positionWorld.y, dot(positionWorld, b)));
  }
  return frame(n, t, b, uv.toVar() as V2);
}

/** Like `wallFrame` but by the nearest axis, for fine grain on round or odd shapes where joints do not matter. */
export function boxFrame() {
  const n = seenNormal();
  const a = n.abs();
  const p = positionWorld;
  const up = a.y.greaterThan(0.75);
  const across = a.x.greaterThan(a.z);
  const t = select(up, vec3(1, 0, 0), select(across, vec3(0, 0, n.x.sign().negate()), vec3(n.z.sign(), 0, 0))).toVar() as V3;
  const b = select(up, vec3(0, 0, -1), vec3(0, 1, 0)).toVar() as V3;
  return frame(n, t, b, vec2(dot(p, t), dot(p, b)).toVar() as V2);
}

/** Level ground: x east and z south, in metres. */
export function groundFrame() {
  const n = seenNormal();
  return frame(n, vec3(1, 0, 0) as V3, vec3(0, 0, -1) as V3, vec2(positionWorld.x, positionWorld.z.negate()).toVar() as V2);
}

function frame(n: V3, t: V3, b: V3, uv: V2) {
  const dx = uv.dFdx().toVar() as V2;
  const dy = uv.dFdy().toVar() as V2;
  /** Metres covered by one pixel. */
  const pixel = dx.length().max(dy.length()).toVar() as F;
  return { n, t, b, uv, dx, dy, pixel };
}
export type Frame = ReturnType<typeof frame>;

/** The octahedral map: every direction on one square, from 0 to 1 each way, with up in the middle and down at the corners. */
export const onSquare = (way: V3) => {
  const e = way.div(way.x.abs().add(way.y.abs()).add(way.z.abs()).max(1e-4)).toVar();
  const fold = vec2(e.z.abs().oneMinus(), e.x.abs().oneMinus()).mul(vec2(e.x.greaterThanEqual(0).select(float(1), float(-1)), e.z.greaterThanEqual(0).select(float(1), float(-1))));
  return select(e.y.lessThan(0), fold, vec2(e.x, e.z)).mul(0.5).add(0.5) as V2;
};

/** 1 up close, 0 once a detail of `size` metres is smaller than a pixel or two. */
export const near = (f: Frame, size: number | F) => smoothstep(size, typeof size === "number" ? size * 0.25 : size.mul(0.25), f.pixel) as F;

/** Read a tiling picture that is `size` metres wide. */
export const tiled = (map: Texture, f: Frame, size: number, offset: V2 = vec2(0) as V2) => texture(map, f.uv.div(size).add(offset));

/** Turn packed red and green into a slope along the surface. */
export const slope = (packed: Node<"vec4">, strength: number | F = 1) => packed.xy.mul(2).sub(1).mul(strength) as V2;

/** Shading normal, in view space for `material.normalNode`, from a slope along the frame. */
export function tilted(f: Frame, tilt: V2) {
  const world = normalize(f.n.add(f.t.mul(tilt.x)).add(f.b.mul(tilt.y)));
  return normalize(cameraViewMatrix.mul(vec4(world, 0)).xyz);
}

/**
 * Sun shadows that the bumps of a surface throw on each other. `height` reads the height (0 to 1) at an offset in metres.
 * `depth` is the full height range in metres. Where a pixel covers more than `until` metres, beyond the range where bumps can be seen it settles on their average.
 */
export function bumpShadow(f: Frame, height: (offset: V2) => F, here: F, depth: number | F, reach: number, average: number | F, until = reach * 0.35) {
  const steps = 6;
  return Fn(() => {
    const along = vec2(dot(sunDirection, f.t), dot(sunDirection, f.b)).toVar();
    const rise = dot(sunDirection, f.n).max(0.06).toVar();
    const run = float(1).sub(here).mul(depth).div(rise).min(reach).toVar();
    const dark = float(0).toVar();
    const seen = near(f, until).toVar();
    // Far walls and roofs use only the average, so they need not read the heights. `height` must bring its own gradients.
    If(seen.greaterThan(0), () => {
      const jitter = interleavedGradientNoise(screenCoordinate.xy);
      for (let i = 0; i < steps; i++) {
        const s = run.mul(float(i).add(jitter.mul(0.8)).add(0.25).div(steps)).toVar();
        const over = height(along.mul(s) as V2).sub(here.add(s.mul(rise).div(depth)));
        dark.assign(dark.max(smoothstep(0.0, 0.10, over)));
      }
    });
    // A low sun along the wall throws longer shadows, so the far average follows it.
    const far = mix(1, average, along.length().clamp(0, 1));
    return mix(far, float(1).sub(dark), seen);
  })() as F;
}

/** A steady random number from 0 to 1 for a whole-number cell. */
export const cellHash = (cell: V2, salt = 0) => hash(cell.x.add(4096).mul(73.0).add(cell.y.add(4096).mul(9973.0)).add(salt * 131)) as F;
