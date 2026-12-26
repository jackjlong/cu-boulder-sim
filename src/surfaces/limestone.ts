import { float, floor, materialReference, mix, smoothstep, texture, vec2, vec3, vec4 } from "three/tsl";
import type { Node } from "three/webgpu";
import { boxFrame, near, slope, tilted, wallFrame, type V2, type V3 } from "./frame.ts";
import { SurfaceMaterial, shared, tint, type Look } from "./material.ts";
import { surfaceMap } from "./textures.ts";

const boardsUrl = new URL("./tex/boards.jpg", import.meta.url).href;
const grainUrl = new URL("./tex/grain.jpg", import.meta.url).href;

/** Rain leaves grey streaks and dust. Shared by the smooth cast and cut surfaces. */
const stains = (uv: V2) => {
  const grain = surfaceMap(grainUrl);
  const streaks = texture(grain, uv.div(vec2(0.9, 11))).b.sub(0.5);
  const clouds = texture(grain, uv.div(vec2(5.3, 4.1))).b.sub(0.5);
  return streaks.mul(0.45).add(clouds.mul(0.7));
};

// The game's palette colors for these two, which give the measured tones below.
const LIMESTONE = 0xd8ceb8;
const CONCRETE = 0xbba18a;

/** Smooth Indiana limestone: surrounds, courses, columns and balconies. `joint` draws a level joint every so many metres,
 * counted from the height `from`. A `map` is taken as carved lettering and keeps its print and clear background. */
export function limestone({ joint = 0, from = 0, ...look }: Look & { joint?: number; from?: number } = {}) {
  const print = !!look.map;
  return new SurfaceMaterial("limestone", { name: "limestone", color: LIMESTONE, ...look }, shared("limestone", [joint, from, print], () => limestoneNodes(joint, from, print)));
}

function limestoneNodes(joint: number, from: number, print: boolean) {
  const grain = surfaceMap(grainUrl);
  const f = boxFrame();
  const fine = texture(grain, f.uv.div(0.5)).toVar();
  const close = near(f, 0.006);
  let shade = stains(f.uv).add(1);
  if (joint) {
    const at = f.uv.y.sub(from).div(joint);
    const gap = at.sub(floor(at.add(0.5))).abs().mul(joint);
    const width = f.pixel.max(0.005);
    shade = shade.mul(smoothstep(width, 0, gap).mul(float(0.005).div(width)).mul(0.5).oneMinus());
  }
  const colour = vec3(0.575, 0.55, 0.525).mul(tint(LIMESTONE)).mul(shade).mul(mix(1, fine.b.mul(2), close.mul(0.22))) as V3;
  const normalNode = tilted(f, slope(fine, close.mul(0.14)));
  if (!print) return { colorNode: colour, roughnessNode: float(0.82), normalNode };
  const ink = materialReference("map", "texture") as unknown as Node<"vec4">;
  return { colorNode: vec4(ink.rgb.mul(colour), ink.a), roughnessNode: float(0.82), normalNode };
}

/** Concrete cast against upright boards: the 1970 wing, Engineering and many terraces. `boards: false` is smooth. */
export function concrete({ boards = true, ...look }: Look & { boards?: boolean } = {}) {
  return new SurfaceMaterial("concrete", { name: "concrete", color: CONCRETE, ...look }, shared("concrete", boards, () => concreteNodes(boards)));
}

function concreteNodes(boards: boolean) {
  const f = wallFrame();
  const map = surfaceMap(boards ? boardsUrl : grainUrl);
  const a = texture(map, f.uv.div(boards ? 2.24 : 0.5)).toVar();
  const base = vec3(0.43, 0.40, 0.345).mul(tint(CONCRETE)).mul(stains(f.uv).add(1));
  if (!boards) return { colorNode: base.mul(mix(1, a.b.mul(2), near(f, 0.006).mul(0.4))), roughnessNode: float(0.88), normalNode: tilted(f, slope(a, near(f, 0.006).mul(0.3))) };
  // A second reading at another width breaks the repeat in tone.
  const b = texture(map, f.uv.div(vec2(5.6, 7.1)).add(vec2(0.37, 0.61)));
  const colorNode = base.mul(a.b.mul(2).sub(1).mul(0.85).add(1)).mul(b.b.mul(2).sub(1).mul(0.6).add(1));
  return { colorNode, roughnessNode: float(0.88), normalNode: tilted(f, slope(a, 0.9)) };
}
