import { onTheater } from "../halls/rippon.ts";
import { onForecourt } from "../hill/forecourts.ts";
import { onYardSurface } from "../sigmaNuPlot.ts";
import { chapterPaving } from "../sigmaNuWalks.ts";
import { onBridgePaving } from "../varsitySite.ts";
import turfs from "./turf.json" with { type: "json" };
import type { Node } from "three/webgpu";
import { abs, clamp, floor, float, Fn, fract, fwidth, hash, If, length, max, min, mix, mx_noise_float, select, positionView, positionWorld, sin, smoothstep, texture, vec2, vec3, vec4 } from "three/tsl";
import { extent, width, depth } from "../districts.ts";
import { onLodgeWalk } from "../chiPsiWalk.ts";
import { onHouseWalk } from "../houseWalks.ts";
import { leedsPatch } from "../leedsGround.ts";
import { turfSun, type Nodes } from "../surfaces/index.ts";
import { asphaltNodes, lawnNodes, mulchNodes, walkNodes } from "../surfaces/ground.ts";
import { surfaceMap } from "../surfaces/textures.ts";

// How the ground is painted. scripts/ground/paint.ts bakes the pictures: they hold the distance to the edge of each
// kind of ground, so edges stay sharp however close the eye is.

const campusUrl = new URL("./tex/campus.png", import.meta.url).href;
const leedsUrl = new URL("./tex/leeds.png", import.meta.url).href;

type Point = Node<"vec2">;
type F = Node<"float">;
type Colour = Node<"vec3">;

/** The part of the map with fine edges. */
const main = { x0: -440, z0: -360, wide: 1440, deep: 1312 };
/** The campus picture: the whole map with a pixel a metre, and below it the fine part with two. */
const sheet = { wide: width, high: depth + 16 + main.deep * 2, fine: depth + 16 };

/** Reads a picture at a place. Pictures are loaded upside down. */
const picture = (url: string, x0: number, z0: number, wide: number, deep: number) => {
  const map = surfaceMap(url);
  return (p: Point, level?: number) => {
    const seen = texture(map, vec2(p.x.sub(x0).div(wide), float(1).sub(p.y.sub(z0).div(deep))));
    return (level === undefined ? seen : seen.level(float(level))).rgb as Colour;
  };
};
const metres = (v: Colour, per: number) => v.mul(255).sub(128).div(per) as Colour;

/** Farthest that thin grass reaches from paving, in metres. Leeds cannot tell distances past 0.38. */
const VERGE = 0.36;
/**
 * Where turf meets paving. `d` is metres into the paving, less than nothing on the turf, and `line` is the same but
 * exact at the edge. Gives x: dry grass, y: bare soil, z: the dark cut beside the slab, w: soil washed onto the slab.
 * Patches come and go along a walk, so no edge is an even stripe. Ground away from an edge skips the noise.
 */
const verge = Fn(([into, exact, p, size]: [F, F, Point, F]) => {
  // Settle the inputs first. Pictures must not be read inside the branch.
  const given = vec3(into, exact, size).toVar();
  const [d, line, pixel] = [given.x, given.y, given.z];
  const out = vec4(0).toVar();
  If(d.greaterThan(-VERGE).and(d.lessThan(0.3)).and(pixel.lessThan(0.7)), () => {
    const patch = clamp(mx_noise_float(p.div(2.3)).add(mx_noise_float(p.div(0.37)).mul(0.35)), -1, 1).toVar();
    const reach = patch.mul(0.15).add(0.21);
    const beside = smoothstep(reach.negate(), -0.01, d).toVar();
    const dry = beside.mul(patch.mul(0.3).add(0.5));
    const bare = beside.mul(beside).mul(patch.mul(0.35).add(0.3).max(0.04));
    const wide = max(pixel, 0.03).toVar();
    const cut = float(1).sub(smoothstep(0, wide, abs(line.add(wide.mul(0.5))))).mul(float(0.018).div(wide)).mul(float(1).sub(smoothstep(0.04, 0.09, pixel)));
    const silt = float(1).sub(smoothstep(0, patch.mul(0.08).add(0.13), d)).mul(patch.mul(0.12).add(0.15));
    const seen = float(1).sub(smoothstep(0.25, 0.7, pixel));
    out.assign(vec4(dry.mul(seen), bare.mul(seen), cut, silt.mul(seen)));
  });
  return out;
}) as unknown as (d: F, line: F, p: Point, pixel: F) => Node<"vec4">;
const straw = vec3(1.38, 1.12, 1.05);
const soil = vec3(0.2, 0.155, 0.1);
/** Lawn beside paving, and paving beside lawn. */
const edgedTurf = (lawn: Colour, v: Node<"vec4">) => mix(lawn.mul(mix(vec3(1), straw, v.x)), soil, v.y).mul(float(1).sub(v.z)) as Colour;
const silted = (slab: Colour, v: Node<"vec4">) => slab.mul(mix(vec3(1), vec3(0.62, 0.55, 0.46), v.w)) as Colour;

/** All of campus but Leeds: lawn, beds, walks, streets with their gutters, and painted water. */
export function campusNodes(): Nodes {
  const lawn = lawnNodes(),
    walk = walkNodes(float(1.5), 0),
    asphalt = asphaltNodes(),
    mulch = mulchNodes();
  const p = positionWorld.xz as Point;
  const spread = fwidth(p);
  const pixel = max(spread.x, spread.y).toVar() as F;
  // Metres to the rim of the fine part, less than nothing inside it.
  const q = abs(p.sub(vec2(main.x0 + main.wide / 2, main.z0 + main.deep / 2))).sub(vec2(main.wide / 2, main.deep / 2));
  const rim = max(q.x, q.y).toVar() as F;
  const out = smoothstep(-8, -4, rim).toVar() as F;
  // The middle of the coarse part holds tone and gutters in place of edges. It ends sooner, so the two never mix.
  const plain = smoothstep(-40, -28, rim).toVar() as F;
  const read = picture(campusUrl, 0, 0, sheet.wide, sheet.high);
  const coarse = read(p.sub(vec2(extent.left, extent.top)) as Point).toVar();
  const farEdges = metres(coarse, 42);
  // Past the survey the last row of paint would smear into stripes. Plain grass instead.
  const v = abs(p.sub(vec2(extent.left + width / 2, extent.top + depth / 2)).div(vec2(width / 2, depth / 2)));
  const past = smoothstep(0.988, 0.998, max(v.x, v.y));
  const nearEdges = metres(read(p.sub(vec2(main.x0, main.z0)).mul(2).add(vec2(0, sheet.fine)) as Point), 100);
  const edge = mix(mix(nearEdges, vec3(farEdges.xy, -1.2), out), vec3(-1.2), past).toVar() as Colour;
  const tone = mix(coarse.x, float(0.21), plain) as F;
  // West of 12th, the same pixel holds shade and the gutter flag.
  const west = smoothstep(-543, -545, p.x);
  const curb = smoothstep(0.57, 0.43, coarse.z).toVar();
  const lightness = clamp(coarse.z.sub(curb.oneMinus().mul(0.6)).mul(2.5), 0.25, 1);
  const shade = mix(mix(coarse.z, lightness, west), 1, past) as F;

  // Near, the edge is a line one pixel soft. Far off, a pixel holds paving and lawn together, and the mean distance
  // says how much of each.
  const blend = smoothstep(0.35, 1.8, pixel).toVar() as F;
  const cover = (d: F) => mix(clamp(d.div(pixel.mul(1.3).max(0.012)).add(0.5), 0, 1), clamp(d.add(1.28).div(1.95), 0, 1), blend) as F;
  // Keep the irregular turf margin on planting beds. Concrete follows the surveyed edge.
  const creep = sin(p.x.mul(9.1).add(sin(p.y.mul(7.3)).mul(1.7))).add(sin(p.y.mul(11.7).add(sin(p.x.mul(6.1)).mul(1.9)))).mul(0.03);
  const street = cover(edge.x as F).toVar() as F,
    path = cover(edge.y as F).toVar() as F,
    bed = cover((edge.z as F).add(creep) as F).toVar() as F;
  const pale = smoothstep(0.29, 0.49, tone).toVar() as F;
  const wet = float(1).sub(smoothstep(0.02, 0.07, coarse.x)).mul(path).mul(float(1).sub(plain));

  // A gutter of concrete along the kerbs of city streets, and the kerb itself where its stones are too far to draw.
  const near = float(1).sub(smoothstep(0.25, 0.7, pixel));
  const kerbed = mix(smoothstep(0.4, 0.6, coarse.y).mul(float(1).sub(plain)), curb, west) as F;
  const gutter = smoothstep(0.44, 0.42, edge.x).mul(kerbed).mul(near).toVar() as F;
  const seam = smoothstep(0.02, 0.006, abs((edge.x as F).sub(0.43))).mul(kerbed).mul(smoothstep(0.03, 0.01, pixel)) as F;
  const stone = smoothstep(-0.18, -0.15, edge.x).mul(kerbed).mul(near).mul(float(1).sub(street)) as F;

  // Beside a city street the turf ends at the back of the kerb stone, 15 cm before the gutter begins.
  const side = max((edge.x as F).add(kerbed.mul(0.15)), edge.y).toVar() as F;
  const rough = verge(side, side, p, pixel).toVar();
  const turf = edgedTurf(lawn.colorNode as Colour, rough);

  // Squares of newer asphalt where something was dug up.
  const cell = floor(p.div(17)) as Point;
  const seed = hash(cell.x.add(512).mul(31.7).add(cell.y.add(512).mul(7.9))) as F;
  const local = abs(fract(p.div(17)).sub(vec2(fract(seed.mul(57)).mul(0.4).add(0.3), fract(seed.mul(91)).mul(0.4).add(0.3)))).mul(17) as Point;
  const half = vec2(fract(seed.mul(13)).mul(1.7).add(0.7), fract(seed.mul(29)).mul(1.3).add(0.6));
  const inPatch = min(half.x.sub(local.x), half.y.sub(local.y)).toVar() as F;
  const mended = smoothstep(0, 0.03, inPatch).mul(smoothstep(0.46, 0.44, seed)) as F;
  const seal = smoothstep(0.05, 0.02, abs(inPatch)).mul(smoothstep(0.46, 0.44, seed)) as F;
  const age = clamp(tone.sub(0.12).div(0.14), 0, 1);
  const black = (asphalt.colorNode as Colour).mul(mix(0.66, 1.08, age)).mul(float(1).sub(mended.mul(0.24))).mul(float(1).sub(seal.mul(0.45)));
  const grey = (walk.colorNode as Colour).mul(clamp(tone.mul(1.36), 0.72, 1.12));
  const roadPale = max(pale, gutter).toVar() as F;
  const road = mix(black, grey.mul(mix(1, 0.84, gutter)), roadPale).mul(float(1).sub(seam.mul(0.6)));

  const light = mix(vec3(0.46, 0.5, 0.58), vec3(1), mix(1, shade, smoothstep(170, 250, length(positionView)))) as Colour;
  const paths = mix(silted(grey as Colour, rough), vec3(0.03, 0.045, 0.045), wet);
  const colorNode = mix(mix(mix(mix(turf, mulch.colorNode as Colour, bed), paths, path), (walk.colorNode as Colour).mul(0.92), stone), road, street).mul(light);
  const loose = mix(lawn.normalNode as Colour, mulch.normalNode as Colour, bed);
  const hard = mix(asphalt.normalNode as Colour, walk.normalNode as Colour, mix(float(1), roadPale, street)) as Colour;
  const paved = max(path, street) as F;
  return {
    colorNode,
    normalNode: mix(loose, hard, paved).normalize(),
    roughnessNode: mix(mix(float(0.95), float(0.88), paved), float(0.2), wet),
    bumpShadeNode: mix(turfSun, 1, max(paved, bed)) as F,
    glareNode: mix(0.25, 1, paved) as F,
  };
}

/** Leeds has a picture of its own with ten pixels a metre: red for paving, green for its kind, no blue for bark. */
export function leedsNodes(): Nodes {
  const { x0, z0, x1, z1 } = leedsPatch;
  const lawn = lawnNodes(),
    walk = walkNodes(float(1.5), 0),
    asphalt = asphaltNodes(),
    mulch = mulchNodes();
  const at = picture(leedsUrl, x0, z0, x1 - x0, z1 - z0);
  const p = positionWorld.xz;
  // Five turned taps smooth the pixel steps on diagonal edges.
  const taps = [
    [0.12, 0.29],
    [-0.12, -0.29],
    [-0.29, 0.12],
    [0.29, -0.12],
  ].map(([x, z]) => at(p.add(vec2(x * 0.18, z * 0.18)) as Point));
  const soft = at(p as Point).mul(0.24).add(taps[0].add(taps[1]).add(taps[2]).add(taps[3]).mul(0.19)).toVar() as Colour;
  const pathEdge = clamp(fwidth(soft.r).mul(1.15), 0.075, 0.35);
  const paved = smoothstep(float(0.48).sub(pathEdge), float(0.48).add(pathEdge), soft.r).toVar();
  const value = soft.g.div(max(soft.r, 0.01));
  const pale = smoothstep(0.29, 0.49, value).toVar();
  // Sealed and newer asphalt is darker than the rest.
  const worn = (asphalt.colorNode as Colour).mul(mix(0.62, 1, smoothstep(0.14, 0.21, value)));
  const path = mix(worn, (walk.colorNode as Colour).mul(clamp(value.mul(1.36), 0.7, 1.08)), pale);
  const bed = smoothstep(0.42, 0.58, float(1).sub(soft.b)).toVar();
  // One blurred reading, 40 cm to the pixel, stands in for the distance that this picture does not hold.
  const spread = fwidth(p);
  const blurred = (at(p as Point, 2) as Colour).r;
  const rough = verge(blurred.sub(0.48).mul(0.8) as F, soft.r.sub(0.48).mul(0.24) as F, p as Point, max(spread.x, spread.y) as F).toVar();
  return {
    colorNode: mix(mix(edgedTurf(lawn.colorNode as Colour, rough), mix(path, silted(path as Colour, rough), pale), paved), mulch.colorNode as Colour, bed),
    normalNode: mix(mix(lawn.normalNode as Colour, mix(asphalt.normalNode as Colour, walk.normalNode as Colour, pale), paved), mulch.normalNode as Colour, bed).normalize(),
    roughnessNode: float(0.92),
    bumpShadeNode: mix(turfSun, 1, max(paved, bed)) as F,
    glareNode: mix(0.25, 1, paved) as F,
  };
}

/** Metres from the turf into the nearest paving at a place, less than nothing on the turf. For blades, so read without gradients. */
export const turfEdge = (p: Point) => {
  const q = abs(p.sub(vec2(main.x0 + main.wide / 2, main.z0 + main.deep / 2))).sub(vec2(main.wide / 2, main.deep / 2));
  const fine = max(q.x, q.y).lessThan(-4);
  const near = metres(picture(campusUrl, 0, 0, sheet.wide, sheet.high)(p.sub(vec2(main.x0, main.z0)).mul(2).add(vec2(0, sheet.fine)) as Point, 0), 100);
  const { x0, z0, x1, z1 } = leedsPatch;
  const leeds = p.x.greaterThan(x0).and(p.x.lessThan(x1)).and(p.y.greaterThan(z0)).and(p.y.lessThan(z1));
  const paved = picture(leedsUrl, x0, z0, x1 - x0, z1 - z0)(p, 0).r.sub(0.48).mul(0.24);
  // Beside a street the turf ends at the back of the kerb stone.
  return select(leeds, paved, select(fine, max(near.x.add(0.15), near.y), float(-1))) as F;
};

interface Sheet {
  x: number;
  z: number;
  step: number;
  w: number;
  h: number;
  runs: string;
}
/** Unpacks the runs of one sheet: 0 nothing, 1 lawn, 2 short sports turf. */
function unpack({ w, h, runs }: Sheet) {
  const out = new Uint8Array(w * h);
  const text = atob(runs);
  let at = 0,
    value = 0,
    scale = 1;
  for (let i = 0; i < text.length; i++) {
    const byte = text.charCodeAt(i);
    value += (byte & 127) * scale;
    scale *= 128;
    if (byte > 127) continue;
    const end = at + Math.floor(value / 3);
    if (value % 3) out.fill(value % 3, at, end);
    at = end;
    value = 0;
    scale = 1;
  }
  return out;
}

/** 1 on lawn, less on short sports turf, 0 on paving, beds and water. */
export function turfMap() {
  const sheets = [turfs.leeds, turfs.near, turfs.far].map((sheet, i) => ({ ...sheet, cells: unpack(sheet), rim: i === 1 ? 6 : 0 }));
  const blades = [0, 1, 0.43];
  return (x: number, z: number) => {
    if (onForecourt(x, z) || onBridgePaving(x, z) || chapterPaving(x, z) || onYardSurface(x, z) || onHouseWalk(x, z) || onTheater(x, z)) return 0;
    for (const { x: x0, z: z0, step, w, h, cells, rim } of sheets) {
      if (x < x0 + rim || z < z0 + rim || x >= x0 + w * step - rim || z >= z0 + h * step - rim) continue;
      if (onLodgeWalk(x, z)) return 0;
      return blades[cells[Math.floor((z - z0) / step) * w + Math.floor((x - x0) / step)]];
    }
    return 1;
  };
}
