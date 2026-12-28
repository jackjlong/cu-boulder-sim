import { float, floor, fract, mix, smoothstep, texture, vec2, vec3 } from "three/tsl";
import { DoubleSide, Vector3 } from "three/webgpu";
import { SHARP, bumpShadow, cellHash, near, slope, tilted, wallFrame, type Around, type F, type V2, type V3 } from "./frame.ts";
import { SurfaceMaterial, carried1, carried3, carry, shared, tint, type Look } from "./material.ts";
import { surfaceMap } from "./textures.ts";

const grainUrl = new URL("./tex/grain.jpg", import.meta.url).href;
const reliefUrl = new URL("./tex/roof-n.jpg", import.meta.url).href;

const COVER = 0.23;
const COURSE = 0.36;
const SIZE = vec2(8 * COVER, 5 * COURSE);

type Rgb = readonly [number, number, number];
/** Colours a tile can take, in linear reflectance, and how often. */
export type TileBlend = readonly { color: Rgb; share: number }[];

/** The usual roof: red to orange, with about one tile in eight burnt dark and a few pale ones. Fitted to the Engineering
 * Center (2013), Duane and an aerial of Leeds (2019). The pale share is from the UMC (2015). */
const plainBlend = (burnt: number): TileBlend => [
  { color: [0.345, 0.098, 0.041], share: 0.45 * (0.97 - burnt) },
  { color: [0.43, 0.142, 0.059], share: 0.55 * (0.97 - burnt) },
  { color: [0.58, 0.36, 0.21], share: 0.03 },
  { color: [0.165, 0.068, 0.044], share: burnt },
];
/** Leeds: red, as in its photographs of 2015 and 2025. */
export const redBlend: TileBlend = [
  { color: [0.38, 0.086, 0.041], share: 0.40 },
  { color: [0.50, 0.132, 0.062], share: 0.45 },
  { color: [0.50, 0.25, 0.15], share: 0.015 },
  { color: [0.15, 0.072, 0.054], share: 0.135 },
];
/** Older dormitories such as Aden, Brackett and Crosman: orange and yellow beside dark red and near black, one in ten pale. */
export const mixedBlend: TileBlend = [
  { color: [0.50, 0.158, 0.054], share: 0.39 },
  { color: [0.42, 0.108, 0.037], share: 0.28 },
  { color: [0.56, 0.285, 0.105], share: 0.10 },
  { color: [0.27, 0.078, 0.040], share: 0.10 },
  { color: [0.095, 0.058, 0.048], share: 0.04 },
  { color: [0.60, 0.415, 0.24], share: 0.09 },
];
/** Houses on University Hill: duller and closer together than on campus, with more dark ones. Fitted to the roof of Sigma Nu. */
export const quietBlend: TileBlend = [
  { color: [0.315, 0.112, 0.058], share: 0.43 },
  { color: [0.375, 0.146, 0.078], share: 0.36 },
  { color: [0.44, 0.25, 0.155], share: 0.03 },
  { color: [0.155, 0.075, 0.053], share: 0.18 },
];

/** Clay barrel tile. Every tile takes its own colour from a blend. `burnt` is the share of dark ones in the usual blend, and
 * `spread` is how much tiles of one colour differ. Use `around` for domes: covers then narrow toward the top as laid tiles do. */
export function tile({ around, burnt = 0.13, blend, spread = 0.44, ...look }: Look & { around?: Around; burnt?: number; blend?: TileBlend; spread?: number } = {}) {
  // Roof planes are single sheets. Both sides must draw into the shadow map or eaves throw no shade.
  const material = new SurfaceMaterial("tile", { name: "barrel-tile", shadowSide: DoubleSide, ...look }, shared("tile", around, () => tileNodes(around)));
  return carry(material, "tiles", { ...numbers(blend ?? plainBlend(burnt)), spread });
}

/** Colours a blend may have. The shader reads them all, so that every blend can use the same one. */
const MOST = 6;
function numbers(blend: TileBlend) {
  if (blend.length > MOST) throw new Error(`A roof takes at most ${MOST} colours, not ${blend.length}. Raise MOST in src/surfaces/roof.ts.`);
  const total = blend.reduce((sum, { share }) => sum + share, 0);
  // The average of the blend, for distances where one tile is under a pixel or two.
  const average = new Vector3(), out: Record<string, number | Vector3> = { average };
  let sum = 0;
  for (let i = 0; i < MOST; i++) {
    const m = blend[i];
    // A colour starts where the ones before it end. Those not used start past the last.
    out["from" + i] = m ? sum / total : 2;
    out["color" + i] = new Vector3(...(m?.color ?? [0, 0, 0]));
    if (!m) continue;
    average.addScaledVector(out["color" + i] as Vector3, m.share / total);
    sum += m.share;
  }
  return out;
}

function tileNodes(around?: Around) {
  const relief = surfaceMap(reliefUrl, { anisotropy: 12 });
  const grain = surfaceMap(grainUrl);
  const f = wallFrame(around);
  const read = (offset: V2) => texture(relief, f.uv.add(offset).div(SIZE)).grad(f.dx.div(SIZE).mul(SHARP), f.dy.div(SIZE).mul(SHARP));
  const r = read(vec2(0) as V2).toVar();

  // Covers and pans are separate tiles, half a pitch apart.
  const across = f.uv.x.div(COVER);
  const pan = fract(across).sub(0.5).abs().greaterThan(0.33);
  const cell = vec2(floor(pan.select(across.add(0.5), across)), floor(f.uv.y.div(COURSE))) as V2;
  const salt = pan.select(float(0.5), float(0));
  const a = cellHash(cell.add(vec2(salt, 0)) as V2, 1);
  const b = cellHash(cell.add(vec2(0, salt)) as V2, 2);
  let own = carried3("tiles.color0");
  for (let i = 1; i < MOST; i++) own = a.greaterThan(carried1("tiles.from" + i)).select(carried3("tiles.color" + i), own) as unknown as V3;
  own = own.mul(b.sub(0.5).mul(carried1("tiles.spread")).add(1)) as V3;
  const average = carried3("tiles.average");
  const seen = near(f, 0.8);
  // Broad fading by the sun, and soot and lichen that rain draws out down the slope.
  const runs = texture(grain, f.uv.div(vec2(2.3, 15))).b.sub(0.5);
  const patches = texture(grain, f.uv.div(vec2(14, 9))).b.sub(0.5).mul(0.7).add(runs.mul(0.55)).add(1);
  const speck = texture(grain, f.uv.div(0.45)).b;

  // Dirt gathers in the pans.
  // Close by each cover is a round pipe. From further off the ribs of a real roof give way to its courses and colours.
  const ribs = near(f, 0.09);
  const dirt = mix(mix(0.72, 0.42, ribs), 1.04, smoothstep(0.02, 0.55, r.b));
  // Each course ends in open tile mouths that stay dark.
  const up = fract(f.uv.y.div(COURSE)).mul(COURSE);
  const mouth = f.pixel.max(0.05);
  // The nose of a cover stands lower on the slope than the pan beside it, so the line runs in scallops.
  const lip = smoothstep(mouth, 0, up.sub(r.b.mul(-0.05).add(0.035)).abs()).mul(float(0.05).div(mouth));
  const colorNode = mix(average, own, seen).mul(patches).mul(dirt).mul(lip.mul(0.92).oneMinus()).mul(mix(1.2, 0.74, up.div(COURSE))).mul(mix(1, speck.mul(2), near(f, 0.006).mul(0.7))).mul(tint());
  const bumpShadeNode = bumpShadow(f, (o) => read(o).b as F, r.b as F, 0.1, 0.16, 0.7, 0.2);
  // Pans lie deep between the covers and see little of the sky. Without this the blue of the sky turns the clay pink.
  const aoNode = mix(0.5, 1, smoothstep(0.0, 0.7, r.b));
  return { colorNode, roughnessNode: float(0.92), normalNode: tilted(f, slope(r, ribs.mul(0.5).add(0.6) as F)), aoNode, bumpShadeNode };
}

