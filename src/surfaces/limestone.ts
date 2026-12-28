import { float, floor, fract, materialReference, mix, smoothstep, texture, vec2, vec3, vec4 } from "three/tsl";
import type { Node } from "three/webgpu";
import { SHARP, boxFrame, cellHash, near, slope, tilted, wallFrame, type F, type V2, type V3 } from "./frame.ts";
import { SurfaceMaterial, shared, tint, type Look } from "./material.ts";
import { surfaceMap } from "./textures.ts";
import { splash } from "./weather.ts";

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
  const stained = stains(f.uv).toVar() as F;
  let shade = stained.add(1);
  if (joint) {
    const at = f.uv.y.sub(from).div(joint);
    const gap = at.sub(floor(at.add(0.5))).abs().mul(joint);
    const width = f.pixel.max(0.005);
    shade = shade.mul(smoothstep(width, 0, gap).mul(float(0.005).div(width)).mul(0.5).oneMinus());
  }
  const colour = vec3(0.575, 0.55, 0.525).mul(tint(LIMESTONE)).mul(shade).mul(splash(f, stained.add(0.5) as F)).mul(mix(1, fine.b.mul(2), close.mul(0.22))) as V3;
  const normalNode = tilted(f, slope(fine, close.mul(0.14)));
  if (!print) return { colorNode: colour, roughnessNode: float(0.82), normalNode };
  const ink = materialReference("map", "texture") as unknown as Node<"vec4">;
  return { colorNode: vec4(ink.rgb.mul(colour), ink.a), roughnessNode: float(0.82), normalNode };
}

/** Concrete cast against upright boards: the 1970 wing, Engineering and many terraces. `boards: false` is smooth. */
export function concrete({ boards = true, ...look }: Look & { boards?: boolean } = {}) {
  return new SurfaceMaterial("concrete", { name: "concrete", color: CONCRETE, ...look }, shared("concrete", boards, boards ? boardNodes : smoothNodes));
}

function smoothNodes() {
  const f = wallFrame();
  const a = texture(surfaceMap(grainUrl), f.uv.div(0.5)).toVar();
  const stained = stains(f.uv).toVar() as F;
  const base = vec3(0.43, 0.40, 0.345).mul(tint(CONCRETE)).mul(stained.add(1)).mul(splash(f, stained.add(0.5) as F));
  return { colorNode: base.mul(mix(1, a.b.mul(2), near(f, 0.006).mul(0.4))), roughnessNode: float(0.88), normalNode: tilted(f, slope(a, near(f, 0.006).mul(0.3))) };
}

/** Boards on the Engineering Center are six inches wide. */
const BOARD = 0.152;
const COUNT = 16;

function boardNodes() {
  const map = surfaceMap(boardsUrl, { anisotropy: 12 }), grain = surfaceMap(grainUrl);
  const f = wallFrame();
  // Every board of the wall takes one of the drawn ones and slides it, so nothing repeats.
  const board = floor(f.uv.x.div(BOARD)).toVar();
  const pick = floor(cellHash(vec2(board, 5) as V2).mul(COUNT)), slide = cellHash(vec2(board, 9) as V2);
  const size = BOARD * COUNT, half = 0.5 / 1024;
  const across = pick.add(fract(f.uv.x.div(BOARD))).div(COUNT).clamp(pick.div(COUNT).add(half), pick.add(1).div(COUNT).sub(half));
  const a = texture(map, vec2(across, f.uv.y.div(size).add(slide))).grad(f.dx.div(size).mul(SHARP), f.dy.div(size).mul(SHARP)).toVar();
  // Metres under a pixel along the wall. Boards fade before they are as small as a pixel. Level faces were never against boards.
  const along = f.dx.x.abs().max(f.dy.x.abs()).toVar() as F;
  const upright = smoothstep(0.9, 0.75, f.n.y.abs());
  const seen = smoothstep(BOARD * 0.75, BOARD * 0.25, along).mul(upright).toVar() as F;
  const own = cellHash(vec2(board, 21) as V2).sub(0.5).mul(0.11).mul(seen);
  const marks = a.b.sub(0.5).mul(3).mul(seen);
  // Broad, faint weather, with a little more warmth where it is darker, and a few long runs of water.
  const cloud = texture(grain, f.uv.div(vec2(7.3, 5.1))).b.sub(0.5), wide = texture(grain, f.uv.div(vec2(23, 19)).add(vec2(0.31, 0.77))).b.sub(0.5);
  const runs = texture(grain, f.uv.div(vec2(3.7, 37)).add(vec2(0.13, 0.41))).b.sub(0.5).mul(upright);
  const weather = cloud.mul(0.65).add(wide.mul(0.55)).add(runs.mul(0.55));
  const fine = texture(grain, f.uv.div(0.5)).b;
  const base = vec3(0.462, 0.428, 0.357).mul(tint(CONCRETE)).mul(vec3(1, 1, 1).add(vec3(0.85, 1, 1.2).mul(weather)));
  const colorNode = base.mul(marks.add(1)).mul(own.add(1)).mul(mix(1, fine.mul(2), near(f, 0.006).mul(0.35)));
  return { colorNode, roughnessNode: float(0.88), normalNode: tilted(f, slope(a, seen.mul(0.9))) };
}
