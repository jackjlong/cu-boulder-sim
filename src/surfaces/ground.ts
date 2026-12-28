import { float, floor, fract, mix, mx_noise_float, sin, smoothstep, texture, vec2, vec3 } from "three/tsl";
import { cellHash, groundFrame, near, slope, tilted, type F, type Frame, type V2 } from "./frame.ts";
import { turfSun } from "./sky.ts";
import { SurfaceMaterial, carried1, carry, shared, tint, type Look } from "./material.ts";
import { pairedMap, surfaceMap } from "./textures.ts";

const asphaltUrl = new URL("./tex/asphalt.jpg", import.meta.url).href;
const cracksUrl = new URL("./tex/cracks.jpg", import.meta.url).href;
const chipsUrl = new URL("./tex/chips.jpg", import.meta.url).href;
const grainUrl = new URL("./tex/grain.jpg", import.meta.url).href;
const lawnColourUrl = new URL("./tex/lawn-c.jpg", import.meta.url).href;
const lawnReliefUrl = new URL("./tex/lawn-n.jpg", import.meta.url).href;
const walkUrl = new URL("./tex/walk.jpg", import.meta.url).href;

/** Cracks in red and green, grain in blue. The ground reads as many pictures as a graphics chip must allow, sixteen, so these
 * two share one. */
const grainAndCracks = () => pairedMap(cracksUrl, grainUrl, { anisotropy: 12 });

const turned = (uv: V2, angle: number) => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return vec2(uv.x.mul(c).sub(uv.y.mul(s)), uv.x.mul(s).add(uv.y.mul(c))) as V2;
};
/** Slow changes of tone across the ground. Every kind of ground shares one node, so a shader that mixes them reads it once. */
let drifting: F | undefined;
const drift = () => {
  if (drifting) return drifting;
  const grain = grainAndCracks();
  const { uv } = groundFrame();
  return (drifting = texture(grain, turned(uv, 0.5).div(37)).b.sub(0.5).add(texture(grain, turned(uv, 1.3).div(11)).b.sub(0.5).mul(0.6)).toVar() as F);
};
/** Jagged cracks and tar seals of old paving, drawn by scripts/surfaces/cracks.py. */
const cracks = (f: Frame, size: number, angle: number) => {
  const map = grainAndCracks();
  const seen = texture(map, turned(f.uv, angle).div(size));
  // Thin lines blur into nothing from afar. Lift what is left of them.
  return { open: smoothstep(0.08, 0.5, seen.r) as F, seal: smoothstep(0.1, 0.6, seen.g) as F };
};

/** Broomed concrete walk. `joints` metres between tooled joints, lined up with x and z unless `angle` turns them. */
export function walk({ joints = 1.5, angle = 0, ...look }: Look & { joints?: number; angle?: number } = {}) {
  return carry(new SurfaceMaterial("ground", { name: "walk", ...look }, shared("walk", angle, () => walkNodes(carried1("walk.joints"), angle))), "walk", { joints });
}

export function walkNodes(joints: F, angle: number) {
  const map = surfaceMap(walkUrl);
  const f = groundFrame();
  const p = turned(f.uv, angle);
  const cell = p.div(joints);
  const id = floor(cell) as V2;
  const offset = fract(cell).sub(0.5);
  const edge = offset.abs().sub(0.5).negate().mul(joints);
  const gap = edge.x.min(edge.y);
  const width = f.pixel.max(0.006);
  const line = smoothstep(width, width.mul(0.35), gap).mul(float(0.007).div(width).min(1));
  // The edging tool leaves a smooth pale border.
  const border = smoothstep(0.07, 0.05, gap).mul(near(f, 0.05));
  const a = texture(map, turned(p, 0).div(2).add(cellHash(id, 1))).grad(f.dx.div(2), f.dy.div(2)).toVar();
  // Slabs were poured in different years and from different loads.
  const slab = cellHash(id, 2).sub(0.5).mul(0.2).mul(near(f, joints.mul(2.4)));
  const shade = a.b.mul(2).sub(1).mul(border.mul(0.5).oneMinus()).mul(0.62).add(1).add(slab).add(drift().mul(0.45)).add(border.mul(0.03));
  // Years of rain, boots and spilled coffee: broad stains, and trodden gum in dark spots the size of a coin.
  const grime = texture(grainAndCracks(), turned(p, 0.7).div(4.3)).b.toVar();
  const stain = smoothstep(0.49, 0.40, grime).mul(0.28).add(smoothstep(0.49, 0.56, texture(grainAndCracks(), turned(p, 2.2).div(9.1)).b).mul(0.2));
  const spot = floor(p.div(0.42)) as V2;
  const away = fract(p.div(0.42)).sub(vec2(cellHash(spot, 7), cellHash(spot, 8)).mul(0.8).add(0.1)).length().mul(0.42);
  const gum = smoothstep(0.016, 0.011, away).mul(smoothstep(0.80, 0.81, cellHash(spot, 9))).mul(near(f, 0.03)).mul(0.42);
  // A crack stays inside its slab, and most slabs have none.
  const cracked = smoothstep(0.85, 0.86, cellHash(id, 3)).mul(0.35);
  const colorNode = vec3(0.47, 0.44, 0.41).mul(tint()).mul(shade).mul(line.mul(0.72).oneMinus()).mul(cracks(f, 23, 0.8).open.mul(cracked).oneMinus()).mul(mix(vec3(1), vec3(0.78, 0.72, 0.64), stain.mul(2))).mul(gum.oneMinus());
  const roughnessNode = float(0.86);
  // A shallow roll toward each joint catches grazing light. Fade before the lip is subpixel.
  const lip = smoothstep(0.004, 0.016, edge).oneMinus().mul(offset.sign()).mul(near(f, 0.016).mul(0.14));
  const relief = slope(a, border.mul(0.6).oneMinus()).add(lip) as V2;
  const normalNode = tilted(f, angle ? turned(relief, -angle) : relief);
  return { colorNode, roughnessNode, normalNode };
}

/** Sun-bleached asphalt with cracks and sealed seams. */
export const asphalt = (look: Look = {}) => new SurfaceMaterial("ground", { name: "asphalt", ...look }, shared("asphalt", 0, asphaltNodes));

export function asphaltNodes() {
  const map = surfaceMap(asphaltUrl);
  const f = groundFrame();
  const a = texture(map, f.uv.div(2)).toVar();
  const b = texture(map, turned(f.uv, 0.9).div(3.1)).b;
  const wear = drift();
  const crack = cracks(f, 16, 0.35);
  const colorNode = vec3(0.235, 0.222, 0.226)
    .mul(tint())
    .mul(mix(a.b, b, 0.3).div(0.5).pow(1.25))
    .mul(wear.mul(0.22).add(1))
    .mul(crack.open.mul(0.74).oneMinus())
    .mul(crack.seal.mul(0.45).oneMinus());
  const roughnessNode = float(0.9);
  const normalNode = tilted(f, slope(a, 0.9));
  return { colorNode, roughnessNode, normalNode };
}

/** Colour of the lawn from above, shared by the ground and the blades that stand on it. */
export function lawnTint(p: V2) {
  const grain = grainAndCracks();
  const wide = texture(grain, turned(p, 0.4).div(47)).b.sub(0.5);
  const mid = texture(grain, turned(p, 1.1).div(13)).b.sub(0.5);
  const small = texture(grain, turned(p, 2.0).div(3.7)).b.sub(0.5);
  const patch = wide.mul(2.4).add(mid.mul(2.4)).add(small.mul(1.8)).toVar();
  // Late-season bluegrass: mostly mid green, straw where it is dry, darker where it is lush.
  const dry = smoothstep(0.03, 0.42, patch);
  const lush = smoothstep(0.0, -0.35, patch);
  // A trodden lawn grows in tufts and hollows a pace wide. The mower's own lines are all but gone a day later.
  const lump = texture(grain, turned(p, 2.7).div(5.3)).b.sub(0.49).add(small.mul(0.6)).mul(9).clamp(-0.5, 0.5).toVar();
  const pass = smoothstep(-0.5, 0.5, sin(turned(p, 0.32).x.mul(Math.PI / 1.4))).sub(0.5);
  return {
    tint: mix(mix(vec3(1), vec3(1.5, 1.14, 1.3), dry), vec3(0.76, 0.9, 0.8), lush).mul(pass.mul(0.03).add(1)).mul(lump.mul(0.34).add(1)).mul(vec3(1.13, 1.03, 0.50)),
    dry,
    lump,
  };
}

/** Mown bluegrass lawn. Add `createGrass` for blades near the eye. */
export const lawn = (look: Look = {}) => new SurfaceMaterial("ground", { name: "lawn", ...look }, shared("lawn", 0, lawnNodes));

export function lawnNodes() {
  const map = surfaceMap(lawnColourUrl, { srgb: true, anisotropy: 12 });
  const relief = surfaceMap(lawnReliefUrl);
  const f = groundFrame();
  // Two turned readings swap places in patches, which hides the tile.
  const swap = smoothstep(-0.12, 0.12, mx_noise_float(f.uv.div(0.9)));
  const q = turned(f.uv, 2.1);
  const c = mix(texture(map, f.uv.div(1.6)), texture(map, q.div(1.75)), swap);
  const r = mix(texture(relief, f.uv.div(1.6)), texture(relief, q.div(1.75)), swap);
  const colorNode = c.rgb.mul(lawnTint(f.uv).tint).mul(tint());
  const roughnessNode = float(0.95);
  const normalNode = tilted(f, slope(r as never, near(f, 0.05).mul(0.55).add(0.1)));
  return { colorNode, roughnessNode, normalNode, bumpShadeNode: turfSun as unknown as F, glareNode: float(0.25) as F };
}

/** Shredded bark around shrubs. A plain guess in texture: no photo shows it close. */
export const mulch = (look: Look = {}) => new SurfaceMaterial("ground", { name: "mulch", ...look }, shared("mulch", 0, mulchNodes));

export function mulchNodes() {
  const map = surfaceMap(chipsUrl);
  const f = groundFrame();
  // Two turned readings swap in patches, which hides the tile.
  const swap = smoothstep(-0.1, 0.1, mx_noise_float(f.uv.div(0.7)));
  const a = mix(texture(map, f.uv.div(1.5)), texture(map, turned(f.uv, 1.9).div(1.62)), swap).toVar();
  const own = a.b.mul(1.5).clamp(0, 1);
  const colorNode = mix(vec3(0.030, 0.017, 0.012), vec3(0.30, 0.185, 0.130), own.mul(own).mul(0.55).add(own.mul(0.45))).mul(drift().mul(0.8).add(1)).mul(tint());
  return { colorNode, roughnessNode: float(1), normalNode: tilted(f, slope(a as never, near(f, 0.02).mul(0.9).add(0.1))) };
}
