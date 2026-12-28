import {
  acos,
  cross,
  dot,
  exp,
  float,
  Fn,
  fract,
  If,
  luminance,
  materialColor,
  normalize,
  mix,
  mx_fractal_noise_float,
  mx_noise_float,
  output,
  positionWorld,
  cameraPosition,
  renderGroup,
  smoothstep,
  uniform,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { Color, type MeshBasicMaterial, type Node } from "three/webgpu";
import { sunDirection, type F, type V3 } from "./frame.ts";

// One sky serves the backdrop, the soft fill light, the reflections in glass and the distant haze.
// Units: a white card square to the sun has brightness 1.

/** Brightness of the sky straight up, as a share of a sunlit white card. High, dry Boulder air keeps it low. */
export const zenith = uniform(0.135).setGroup(renderGroup);
/** How much of the sky the clouds may cover, 0 to 1. */
export const cloudiness = uniform(0.2).setGroup(renderGroup);
/** The backdrop and reflections are shown this much brighter than the fill light, as phone cameras do. */
export const skyGain = uniform(2.15).setGroup(renderGroup);
/** Colour and strength of sunlight. `setHour` in light.ts works these five out from the height of the sun. */
export const sunLight = uniform(new Color(1.0, 0.945, 0.865)).setGroup(renderGroup);
/** The same for use in a shader sum. */
export const sunColour = sunLight as unknown as V3;
/** Sky brightness beside that of the campus standard, for things that carry their own skylight. */
export const skyLevel = uniform(1).setGroup(renderGroup);
/** Sunlight that turf takes beside a flat sheet on the same ground, 1 at the campus standard. Upright blades catch a low sun. */
export const turfSun = uniform(1).setGroup(renderGroup);
/** 0 with the sun high, 1 when it stands just over the mountains. */
export const dusk = uniform(0).setGroup(renderGroup);
/** Brightness of the sky curve straight up, which sets its scale. The same for a whole picture, so not worked out in the shader. */
export const overhead = uniform(1).setGroup(renderGroup);
/** 1 at night and 0 by day. */
export const night = uniform(0).setGroup(renderGroup);
/** What is left at night of the brightness of a thing that is drawn without light. */
export const daylight = mix(1, 0.12, night) as unknown as F;
/** For a printed sign that is drawn without light, so that it does not shine at night. */
export const dimmed = <M extends MeshBasicMaterial>(material: M) => Object.assign(material, { colorNode: vec4((materialColor as unknown as Node<"vec4">).rgb.mul(daylight), (materialColor as unknown as Node<"vec4">).a) });
/** Light thrown back by lawns, walks and walls, seen from below the horizon. */
export const groundGlow = uniform(new Color(0.215, 0.19, 0.15)).setGroup(renderGroup);

/** How the CIE clear sky brightens toward the sun: `angle` from it in radians. */
export const sunward = (angle: number) => 1 + 10 * (Math.exp(-3 * angle) - 0.00898) + 0.45 * Math.cos(angle) ** 2;

/** The sky at half past nine: deep blue, a last glow behind the Flatirons, the town's light low in the east, and pale air round
 * the moon, which stands where the sun does by day. */
const nightSky = Fn(([direction]: [V3]) => {
  const y = direction.y.max(0).toVar();
  const flat = direction.xz.normalize().toVar();
  const low = exp(y.mul(-3.2)).toVar();
  const base = mix(vec3(0.0042, 0.0085, 0.024), vec3(0.0125, 0.0185, 0.036), low);
  const west = smoothstep(0.1, 1, dot(flat, vec2(-0.96, 0.28))).toVar();
  const ember = mix(vec3(0.020, 0.034, 0.056), vec3(0.19, 0.094, 0.052), exp(y.mul(-10))).mul(exp(y.mul(-4.8))).mul(west);
  const town = vec3(0.021, 0.015, 0.010).mul(exp(y.mul(-8))).mul(west.oneMinus());
  const halo = exp(acos(dot(direction, sunDirection).clamp(-1, 1)).mul(-6)).mul(vec3(0.028, 0.033, 0.042));
  return base.add(ember).add(town).add(halo);
}) as unknown as (direction: V3) => V3;

/** Clear sky without sun or clouds: the CIE clear-sky brightness curve with colours measured on the reference photo. */
const daySky = Fn(([direction]: [V3]) => {
  const y = direction.y.max(0.012).toVar();
  const cosSun = dot(direction, sunDirection).clamp(-1, 1).toVar();
  const angle = acos(cosSun).toVar();
  const glow = exp(angle.mul(-3)).sub(0.00898).mul(10).add(1).add(cosSun.mul(cosSun).mul(0.45));
  const depth = float(1).sub(exp(float(-0.32).div(y))).div(1 - Math.exp(-0.32));
  const bright = glow.div(overhead).mul(depth);
  const low = float(1).sub(y).pow(5).toVar();
  // Deep blue overhead, paler where the view passes through more air, whiter close to the sun.
  // Light from a low sun has lost its blue on the way, so the sky round it turns to straw and gold.
  const toSun = cosSun.mul(0.5).add(0.5).toVar();
  const warm = dusk.mul(toSun.mul(toSun)).mul(low.mul(0.75).add(0.25)).toVar();
  const hue = mix(mix(vec3(0.42, 1.0, 2.35), vec3(0.62, 1.05, 2.0), low), vec3(1.55, 0.92, 0.36), warm);
  const white = smoothstep(0.5, 0.0, angle).mul(0.55).add(low.mul(0.10));
  return mix(hue, mix(vec3(1.02, 1.0, 0.98), vec3(1.4, 0.98, 0.52), dusk), white).mul(bright.min(9)).mul(zenith);
}) as unknown as (direction: V3) => V3;

export const clearSky = Fn(([direction]: [V3]) => {
  const sky = vec3(0).toVar();
  If(night.greaterThan(0), () => void sky.assign(nightSky(direction))).Else(() => void sky.assign(daySky(direction)));
  return sky;
}) as unknown as (direction: V3) => V3;

/** The clear sky as a camera shows it, for the backdrop, the haze and reflections. Its glare is held back the way film
 * holds it, all three colours together. One colour at a time, a bright horizon would turn to turquoise. */
export const openSky = Fn(([direction]: [V3]) => {
  const c = clearSky(direction).mul(skyGain).toVar();
  const l = luminance(c).toVar();
  const pale = smoothstep(0.3, 1.5, l).mul(0.5);
  return mix(c, vec3(l).mul(mix(vec3(0.93, 1.0, 1.12), vec3(1.28, 0.96, 0.6), dusk)), pale).div(l.mul(dusk.mul(0.33).add(0.42)).add(0.89));
}) as unknown as (direction: V3) => V3;

/** A few small fair-weather clouds and thin high streaks. Returns colour, and cover in alpha. */
const clouds = Fn(([direction]: [V3]) => {
  const y = direction.y.max(0.02);
  const p = direction.xz.div(y.add(0.16)).toVar();
  const toSun = sunDirection.xz.mul(0.05);
  const bank = mx_noise_float(p.mul(0.55).add(vec2(7.3, 2.1)));
  const shape = (q: typeof p) => mx_fractal_noise_float(vec3(q.mul(2.3), 11.7), 6, 2.15, 0.56).add(bank.mul(0.75));
  const body = shape(p).toVar();
  const gate = float(1.02).sub(cloudiness).toVar();
  const cover = smoothstep(gate, gate.add(0.42), body).toVar();
  const lit = body.sub(shape(p.add(toSun) as typeof p)).mul(2.6).add(0.62).clamp(0.25, 1);
  const thick = smoothstep(gate.add(0.1), gate.add(0.7), body);
  const streak = mx_fractal_noise_float(vec3(p.x.mul(0.8).add(p.y.mul(0.5)), p.y.mul(3.2).sub(p.x.mul(1.4)), 9), 4, 2.2, 0.55);
  const veil = smoothstep(0.12, 0.75, streak.add(bank.mul(0.4))).mul(0.07);
  // Sunlit tops take the colour of the sunlight and the undersides that of the sky.
  const tone = mix(sunColour.mul(vec3(0.80, 0.857, 0.948)), vec3(0.47, 0.52, 0.60).mul(skyLevel), thick.mul(0.65)).mul(lit.mul(0.45).add(0.62));
  const fade = smoothstep(0.015, 0.14, direction.y);
  return vec4(tone, cover.mul(0.94).max(veil).mul(fade));
}) as unknown as (direction: V3) => Node<"vec4">;

/** About a thousand stars, one in every so many cells of a grid that the view points into, few bright and many faint. */
const stars = (direction: V3) => {
  const p = direction.mul(74).toVar();
  const cell = p.floor().toVar();
  const chance = (salt: number) => fract(dot(cell, vec3(12.9898, 78.233, 37.719)).add(salt).sin().mul(43758.5453)) as F;
  const own = chance(0).toVar();
  const at = cell.add(vec3(chance(1.7), chance(4.1), chance(9.3)).mul(0.6).add(0.2)).normalize();
  // Measured on the dome, so every star is as round and as small as a point on film.
  const off = direction.sub(at).length();
  const bright = own.mul(60).pow(6).mul(0.9).add(0.05);
  return mix(vec3(1, 0.86, 0.7), vec3(0.78, 0.88, 1), chance(6.6))
    .mul(smoothstep(0.0013, 0.0004, off)).mul(own.lessThan(1 / 60).select(bright, float(0)))
    .mul(smoothstep(0.03, 0.3, direction.y)) as V3;
};
/** The moon, two days before it is full. It is drawn twice its size, as everyone remembers it. */
const moon = (direction: V3) => {
  const side = normalize(cross(sunDirection, vec3(0, 1, 0))), up = cross(side, sunDirection);
  const at = vec2(dot(direction, side), dot(direction, up)).div(0.0092).toVar();
  const r = at.length();
  const seas = mx_noise_float(vec3(at.mul(1.5), 4.2)).mul(0.5).add(mx_noise_float(vec3(at.mul(4), 1.1)).mul(0.2));
  const lit = smoothstep(-1.02, -0.72, at.x.add(at.y.mul(0.35)));
  return vec3(1.05, 1.0, 0.9).mul(seas.mul(0.5).add(0.85)).mul(lit).mul(smoothstep(1, 0.93, r)).mul(dot(direction, sunDirection).greaterThan(0).select(float(1), float(0))) as V3;
};

/** The whole sky with clouds, and the sun's disc when asked. At night that is the moon, with the stars. */
export const fullSky = (direction: V3, disc = false) => {
  // Phone cameras deepen the blue. The fill light stays neutral.
  // At 1,650 m the sky overhead is darker still. The horizon keeps the tone of the haze, so far hills end in it.
  const high = mix(vec3(1.05, 1.15, 1.26), vec3(0.58, 0.71, 0.88), smoothstep(0.03, 0.4, direction.y));
  const base = openSky(direction).mul(mix(high, vec3(1.05, 1.1, 1.15), dusk)).toVar();
  const c = clouds(direction).toVar();
  if (disc)
    If(night.greaterThan(0), () => void base.addAssign(stars(direction).add(moon(direction))))
      .Else(() => void base.addAssign(sunColour.mul(smoothstep(0.99996, 0.99999, dot(direction, sunDirection)).mul(40))));
  return mix(base, c.rgb, c.a) as V3;
};

/** What lights a surface from every side: sky above, sunlit ground below. */
export const surroundings = (direction: V3) => {
  // Trees, walls and haze around any real place take the edge off a pure blue fill.
  const sky = clearSky(direction);
  const calm = mix(sky, vec3(luminance(sky)).mul(vec3(1.05, 1, 0.92)), 0.6);
  return mix(calm, groundGlow as unknown as V3, smoothstep(0.03, -0.06, direction.y)) as V3;
};

/** Sky with a line of trees and roofs along the horizon, for reflections in windows. */
export const skyline = (direction: V3) => {
  const around = direction.xz.div(direction.xz.length().max(1e-4));
  const height = mx_fractal_noise_float(vec3(around.mul(5), 1.5), 4, 2.3, 0.6).mul(0.10).add(0.17);
  const trees = smoothstep(height.add(0.012), height.sub(0.012), direction.y);
  const leaves = mx_noise_float(direction.mul(46)).mul(0.35).add(0.75);
  const dark = mix(vec3(0.055, 0.062, 0.035), vec3(0.17, 0.165, 0.125), smoothstep(0.03, -0.05, direction.y)).mul(leaves).mul(daylight);
  return mix(fullSky(direction), dark, trees) as V3;
};

/** Distance over which clear air hides about two thirds of what lies behind it, in metres. */
export const hazeRange = uniform(5200).setGroup(renderGroup);

/** Share of a thing `metres` away that the air hides. The shader below draws the same curve. */
export const hazeShare = (metres: number) => 1 - Math.exp(-metres / hazeRange.value);

export const haze = () => {
  const ray = positionWorld.sub(cameraPosition).toVar();
  const far = ray.length().toVar();
  const direction = ray.div(far.max(1e-3));
  const toward = vec3(direction.x, direction.y.abs().mul(0.2).add(0.05), direction.z).normalize() as V3;
  return { tone: openSky(toward), amount: float(1).sub(exp(far.div(hazeRange).negate())) };
};

/** Brightness on screen of a color picked by eye, for things that are drawn without light. */
export const UNLIT = 0.62;

/** Haze over a surface that carries its own light. `share` thins the air, as on high ground. */
export const inHaze = (share: F | number = 1) => {
  const air = haze();
  return vec4(mix(output.rgb, air.tone, air.amount.mul(share)), output.a);
};
