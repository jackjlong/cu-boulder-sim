import { CustomToneMapping, FogExp2, type Scene, type Vector3 } from "three";
import type { Node, WebGPURenderer } from "three/webgpu";
import {
  Fn,
  cameraPosition,
  clamp,
  color,
  dot,
  exp,
  float,
  floor,
  fract,
  length,
  max,
  min,
  mix,
  output,
  pow,
  positionWorld,
  reference,
  renderGroup,
  sin,
  smoothstep,
  vec3,
  vec4,
} from "three/tsl";
import { air, light, palette, sky, sunOffset } from "./palette.ts";

/**
 * Air, sky color and tone for every shader, each in one place:
 * `paintedSky` is the sky without clouds, `haze` is the distance, `toneCurve`
 * is the last step before the screen. The sun itself is in src/daylight.ts.
 */

type Float = Node<"float">;
type Vec3 = Node<"vec3">;

/** A fixed direction or position as a shader constant. */
export const fixed = (v: Vector3) => vec3(v.x, v.y, v.z);
export const sunward = sunOffset.clone().normalize();

/** The sky without clouds, in linear light. The haze and the window
 * reflections call the same function, so all three always agree. */
export const paintedSky = Fn(([ray]: [Vec3]) => {
  const up = max(ray.y, 0);
  const sun = max(0, dot(ray, fixed(sunward)));
  const low = mix(color(sky.horizon), color(sky.middle), smoothstep(0, 0.24, up));
  const tone = mix(low, color(sky.zenith), smoothstep(0.16, 0.82, up));
  const glow = pow(sun, 5).mul(0.34).add(pow(sun, 28).mul(0.4));
  return mix(tone, color(sky.glow), min(0.82, glow));
});

/** From the camera to the surface being drawn, in world metres. */
export const sightline = positionWorld.sub(cameraPosition);

/** The share of a surface that haze covers after so many metres. */
export const hazeShare = (metres: number) => air.most * (1 - Math.exp(-metres * air.density));

/** One haze for the whole campus. Set `density` to zero for clear aerials. */
export const haze = new FogExp2(sky.horizon, air.density);
const density = reference("density", "float", haze).setGroup(renderGroup) as unknown as Float;
/** Distance ends in the lowest band of the sky, in the same compass direction. */
const hazeTone = paintedSky(vec3(sightline.x, 0, sightline.z).normalize());
/** `share` scales the haze, for a material that needs less than its distance gives.
 * The two colors mix by eye and not by light, which keeps far lawns and roofs
 * from washing out. For physical haze, return `fog(hazeTone, cover)` instead. */
export const inHaze = (share: Float | number = 1) => {
  const cover = float(1).sub(exp(density.negate().mul(length(sightline)))).mul(air.most).mul(share);
  const seen = mix(pow(output.rgb.max(0), vec3(1 / 2.2)), pow(hazeTone, vec3(1 / 2.2)), cover);
  return vec4(pow(seen, vec3(2.2)), output.a);
};

/** Haze over everything in the scene, except materials that turn `fog` off. */
export function addHaze(scene: Scene) {
  scene.fog = haze;
  scene.fogNode = inHaze();
}

/** Bright colors roll off without changing hue, and dark ones stay soft. */
export const toneCurve = Fn(([linear, exposure]: [Vec3, Float]) => {
  const lit = linear.mul(exposure);
  // Below 0.72 every step here leaves the color as it is.
  const peak = max(0.72, max(lit.r, max(lit.g, lit.b)));
  const rolled = float(1).sub(float(0.0784).div(peak.sub(0.44)));
  const bleach = float(1).sub(float(1).div(peak.sub(rolled).mul(0.22).add(1)));
  const eased = mix(lit.mul(rolled).div(peak), vec3(rolled), bleach);
  // Lift the deepest tones toward the shade color, never to black.
  const value = dot(eased, vec3(0.213, 0.715, 0.072));
  return clamp(eased.add(color(palette.shade).mul(0.07).mul(float(1).sub(smoothstep(0, 0.12, value)))), 0, 1);
});

/** Use the campus tone curve on the finished picture. */
export function setTone(renderer: WebGPURenderer) {
  const { library } = renderer as unknown as {
    library: { addToneMapping(curve: typeof toneCurve, type: number): void };
  };
  library.addToneMapping(toneCurve, CustomToneMapping);
  renderer.toneMapping = CustomToneMapping;
  renderer.toneMappingExposure = light.exposure;
}

export const spotHash = Fn(([p]: [Vec3]) => fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))).mul(43758.5453)));

/** Smooth value noise, 0 to 1, one lump per unit. */
export const lumps = Fn(([p]: [Vec3]) => {
  const i = floor(p).toVar();
  const f = fract(p).toVar();
  f.assign(f.mul(f).mul(float(3).sub(f.mul(2))));
  const corner = (x: number, y: number, z: number) => spotHash(i.add(vec3(x, y, z)));
  const side = (z: number) =>
    mix(mix(corner(0, 0, z), corner(1, 0, z), f.x), mix(corner(0, 1, z), corner(1, 1, z), f.x), f.y);
  return mix(side(0), side(1), f.z);
});
