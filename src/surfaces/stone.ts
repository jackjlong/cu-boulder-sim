import { float, floor, fract, mix, smoothstep, texture, vec2, vec3 } from "three/tsl";
import { Vector3 } from "three/webgpu";
import { SHARP, bumpShadow, cellHash, near, slope, tilted, wallFrame, type Around, type F, type V2 } from "./frame.ts";
import { SurfaceMaterial, carried1, carried3, carry, shared, tint, type Look } from "./material.ts";
import { surfaceMap } from "./textures.ts";

const colourUrl = new URL("./tex/stone-c.jpg", import.meta.url).href;
const reliefUrl = new URL("./tex/stone-n.jpg", import.meta.url).href;
const grainUrl = new URL("./tex/grain.jpg", import.meta.url).href;

/** Colours are linear reflectance. */
export type StoneMix = {
  rose: [number, number, number];
  gold: [number, number, number];
  grey: [number, number, number];
  joint: [number, number, number];
  /** Moves the whole wall toward gold (above 0) or rose (below 0). */
  warmth: number;
  /** 0 for deep dry joints, 1 for joints pointed nearly flush. */
  pointing: number;
};

/** Koelbel's 2007 front: cool rose and mauve with deep joints. Fitted to the June 2025 photograph. */
export const koelbelMix: StoneMix = {
  rose: [0.555, 0.275, 0.218],
  gold: [0.57, 0.355, 0.235],
  grey: [0.50, 0.395, 0.37],
  joint: [0.10, 0.066, 0.054],
  warmth: 0,
  pointing: 0,
};

/** The usual campus mix, as on the 1970 wing: more buff and gold, sandy joints a little behind the face. The pale stones
 * are cream, as on Leeds (2015), Aden and the Kittredge tower. */
export const campusMix: StoneMix = {
  rose: [0.50, 0.235, 0.146],
  gold: [0.665, 0.425, 0.205],
  grey: [0.66, 0.54, 0.42],
  joint: [0.34, 0.265, 0.20],
  warmth: 0.14,
  pointing: 0.45,
};

const WIDE = 8;
const BANDS = 4;
const DEPTH = 0.075;

/** Lyons sandstone in random courses. Joints follow world height, so they line up around corners. */
export function sandstone({ mix: mixture = campusMix, around, ...look }: Look & { mix?: StoneMix; around?: Around } = {}) {
  const material = new SurfaceMaterial("sandstone", look, shared("sandstone", around, () => stoneNodes(around)));
  if (!material.name) material.name = "sandstone";
  const { rose, gold, grey, joint, warmth, pointing } = mixture;
  return carry(material, "stone", { rose: new Vector3(...rose), gold: new Vector3(...gold), grey: new Vector3(...grey), joint: new Vector3(...joint), warmth, pointing });
}

function stoneNodes(around?: Around) {
  const rgb = (name: string) => carried3("stone." + name), pointing = carried1("stone.pointing");
  const colours = surfaceMap(colourUrl, { anisotropy: 12 });
  const relief = surfaceMap(reliefUrl, { anisotropy: 12 });
  const grain = surfaceMap(grainUrl);
  const f = wallFrame(around);

  // Each metre of height picks one of four bands and slides it, so the pattern never lines up with itself.
  const row = floor(f.uv.y);
  const pick = floor(cellHash(vec2(row, 3) as V2).mul(BANDS));
  const slide = cellHash(vec2(row, 11) as V2).mul(WIDE);
  const at = (offset: V2) => {
    const v = f.uv.y.add(offset.y).sub(row).clamp(0.001, 0.999);
    return vec2(f.uv.x.add(offset.x).add(slide).div(WIDE), pick.add(v).div(BANDS)) as V2;
  };
  const scale = vec2(1 / WIDE, 1 / BANDS);
  const read = (map: typeof colours, offset: V2) => texture(map, at(offset)).grad(f.dx.mul(scale).mul(SHARP), f.dy.mul(scale).mul(SHARP));

  const zero = vec2(0) as V2;
  const c = read(colours, zero).toVar();
  const r = read(relief, zero).toVar();
  const fine = texture(grain, f.uv.div(0.5)).toVar();
  const close = near(f, 0.006).toVar();

  const buff = c.r.add(carried1("stone.warmth")).sub(0.12).div(0.8).clamp(0, 1);
  const stone = mix(mix(rgb("rose"), rgb("gold"), buff), rgb("grey"), c.b.sub(0.12).mul(0.95).clamp(0, 1));
  // Height tells stone from joint, and still gives the right share when averaged far away.
  const jointed = smoothstep(0.25, 0.11, r.b);
  // Slow drift in tone over several metres, and long faint runs where rain has carried dirt down the wall.
  const runs = texture(grain, f.uv.div(vec2(2.9, 23))).b.sub(0.5).toVar();
  const drift = texture(grain, f.uv.div(vec2(31, 17))).b.sub(0.5).mul(0.5).add(runs.mul(0.42));
  // Lyons sandstone splits along its beds, which show as thin level stripes on each face. Each stone has its own.
  const beds = texture(grain, vec2(f.uv.x.div(1.7), f.uv.y.div(0.23)).add(vec2(c.r, c.g).mul(3))).grad(f.dx.div(vec2(1.7, 0.23)), f.dy.div(vec2(1.7, 0.23))).b.sub(0.5).mul(near(f, 0.03));
  const value = c.g.div(0.54).pow(1.6).min(1.42).mul(beds.mul(0.75).add(1));
  // Mortar has been patched over the years, so some of it is paler and some has weathered dark.
  const joint = rgb("joint").mul(runs.mul(1.3).add(1.05));
  const base = mix(stone.mul(value), joint.mul(mix(value, float(1), pointing)), jointed.mul(0.85));

  const depth = pointing.mul(-0.55).add(1);
  const normalNode = tilted(f, slope(r, depth.mul(1.5) as F).add(slope(fine, close.mul(0.9))) as V2);
  const bumpShadeNode = bumpShadow(f, (o) => read(relief, o).b as F, r.b as F, depth.mul(DEPTH) as F, 0.12, pointing.mul(0.22).add(0.66) as F, 0.11);
  const colorNode = base.mul(drift.add(1)).mul(mix(1, fine.b.mul(2), close.mul(0.8))).mul(tint());
  // Joints and hollows see less of the sky, so a wall in the shade keeps its relief.
  const aoNode = mix(float(1), mix(0.55, 1, smoothstep(0.08, 0.5, r.b)), near(f, 0.11));
  return { colorNode, roughnessNode: float(0.92), normalNode, aoNode, bumpShadeNode };
}

/** A dressed stone panel, such as the red sandstone slabs behind Koelbel's columns. */
export function stonePanels({ wide = 1.05, high = 1.1, ...look }: Look & { wide?: number; high?: number } = {}) {
  return carry(new SurfaceMaterial("sandstone", { name: "stone-panels", color: 0x9a6558, ...look }, shared("panels", 0, panelNodes)), "panels", { wide, high });
}

function panelNodes() {
  const grain = surfaceMap(grainUrl);
  const f = wallFrame();
  const size = vec2(carried1("panels.wide"), carried1("panels.high"));
  const cell = f.uv.div(size);
  const id = floor(cell) as V2;
  const edge = fract(cell).sub(0.5).abs().sub(0.5).negate().mul(size);
  const line = smoothstep(f.pixel.max(0.004), 0, edge.x.min(edge.y)).mul(float(0.004).div(f.pixel.max(0.004)).min(1));
  const veins = texture(grain, f.uv.div(vec2(2.4, 1.7)).add(cellHash(id))).b.sub(0.5);
  const colorNode = tint().mul(cellHash(id).sub(0.5).mul(0.22).add(1).add(veins.mul(0.7))).mul(line.mul(0.45).oneMinus());
  return { colorNode, roughnessNode: float(0.7), normalNode: tilted(f, slope(texture(grain, f.uv.div(0.5)), near(f, 0.006).mul(0.35))) };
}

