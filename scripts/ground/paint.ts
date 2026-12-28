// Bakes everything that lies on the ground: the edges of paving, kerbs, road paint, trees and their shade.
//   node --experimental-strip-types scripts/ground/paint.ts
// Writes src/ground/tex/*.png, src/ground/marks.json and src/ground/trees.json. Paving comes from the map, moved and
// widened to what the laser scan saw (measured.json), and Leeds from the 2025 aerial (src/leedsGround.ts).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { extent, sites as districtSites, surfaces, works } from "../../src/districts.ts";
import { leedsPatch, leedsTrees, paintLeeds } from "../../src/leedsGround.ts";
import { bridgeDecks } from "../../src/ground/bridges.ts";
import { measured as ground } from "../../src/ground/land.ts";
import { campusSites } from "../../src/sites.ts";
import { coreBuildings } from "../../src/worlds/boulder/main-campus/core/footprints.ts";
import { Field, simplify, type Line } from "./field.ts";
import { inRing, json, lengthOf, ways, type Way } from "./land.ts";
import { boxes, lines as padLines, rings as padRings } from "./pads.ts";
import { png, Sheet } from "./pixels.ts";
import { hillMarks } from "./hillMarks.ts";
import paving from "./hillPaving.json" with { type: "json" };
import blocks from "../../src/ground/boulder.json" with { type: "json" };
import { chooseTrees } from "./trees.ts";

const began = performance.now();
/** Decimetres. */
const cm10 = (v: number) => Math.round(v * 10);
const out = new URL("../../src/ground/", import.meta.url);
mkdirSync(new URL("tex/", out), { recursive: true });
const here = (name: string) => new URL(name, import.meta.url);
const seen = JSON.parse(readFileSync(here("measured.json"), "utf8")) as {
  ways: { id: number; line: Line; half: number; seen: number }[];
  bands: { line: Line; half: number }[];
  added: { ring: Line; light: number; hole: boolean; brown: number }[];
  lawn: Line[];
  bars: [x: number, z: number, angle: number, long: number, wide: number, kind: string][];
  lanes: { line: Line; share: number; yellow: number; off: number; half: number; name: string }[];
  stalls: number[][][];
  /** Both ends, the height of the top at each, the lowest ground beside it, and how much of it stands on paving. */
  walls: number[][];
  /** Traced by eye along halls and curves, with the width last. */
  traced: number[][];
  /** One end and its height, the other, and the width. */
  steps: number[][];
  shrubs: [x: number, z: number, height: number, radius: number][];
};

// ---- The areas ---------------------------------------------------------------
const main = { x0: -440, z0: -360, x1: 1000, z1: 952 };
const patch = leedsPatch;
const inside = (box: { x0: number; z0: number; x1: number; z1: number }, x: number, z: number, by = 0) => x > box.x0 - by && x < box.x1 + by && z > box.z0 - by && z < box.z1 + by;
/** The Hill, where back lanes have no kerb. */
const hill = (x: number, z: number) => z > 158 && x < Math.min(40, z * 0.95 - 412);

const measuredWays = new Map<number, { line: Line; half: number }[]>();
for (const w of seen.ways) (measuredWays.get(w.id) ?? measuredWays.set(w.id, []).get(w.id)!).push(w);
const GUTTER = 0.45;
interface Road extends Way {
  half: number;
  city: boolean;
  pale: boolean;
}
const roads: Road[] = [];
const service = new Set<number>(json("main-campus/grounds/roads.geojson").features.filter((f: any) => f.properties.highway === "service").map((f: any) => Number(f.properties.osm_id.slice(4))));
for (const way of ways()) {
  if (way.tunnel) continue;
  const city = way.kind === "street" && !service.has(way.id) && way.width >= 6.9;
  const pale = way.kind === "street" && /concrete|brick|paving/.test(way.surface) && !city;
  for (const { line, half } of measuredWays.get(way.id) ?? [{ line: way.line, half: way.width / 2 }]) roads.push({ ...way, line, half, city, pale });
}
/** A footbridge has its own deck, so nothing is painted on the bank below it. */
const lifted = (x: number, z: number) => bridgeDecks(ground)(x, z) - ground(x, z) > 0.5;
function onLand(line: Line): Line[] {
  const parts: Line[] = [[]];
  for (let i = 1; i < line.length; i++) {
    const n = Math.max(1, Math.ceil(Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) / 2));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const p = [0, 1].map((a) => line[i - 1][a] + ((line[i][a] - line[i - 1][a]) * k) / n);
      if (lifted(p[0], p[1])) parts.push([]);
      else parts.at(-1)!.push(p);
    }
  }
  return parts.filter((p) => p.length > 1).map((p) => simplify(p, 0.01));
}
const nearBridge = (line: Line) => line.some(([x, z]) => z < -230 && x > 80 && x < 460);

/** Every place where lines of one kind meet, with how many arms it has. */
function meetings(list: Road[]) {
  const at = new Map<string, { x: number; z: number; arms: number; half: number }>();
  for (const { line, half } of list)
    line.forEach(([x, z], i) => {
      const key = Math.round(x) + "," + Math.round(z);
      const node = at.get(key) ?? { x, z, arms: 0, half: 0 };
      node.arms += i === 0 || i === line.length - 1 ? 1 : 2;
      node.half = Math.max(node.half, half);
      at.set(key, node);
    });
  return [...at.values()].filter((n) => n.arms > 2);
}
// Measured lines have moved, so their ends no longer share a point. The mapped ones still do.
const mapped = ways().filter((w) => !w.tunnel).map((w) => ({ ...w, half: w.width / 2, city: !service.has(w.id) && w.width >= 6.9, pale: false }));

const lots: Line[] = [...json("main-campus/core/perimeter.json").parking.map((p: { ring: Line }) => p.ring), ...surfaces.parking];
const plazas: Line[] = json("main-campus/grounds/plazas.geojson").features.map((f: { geometry: { coordinates: Line[] } }) => f.geometry.coordinates[0]);
const neighbours = json("main-campus/core/neighbors.json").buildings as { entrances: { x: number; z: number; walk?: number[] }[] }[];
const boxRing = ([x, z, w, h]: number[]): Line => [[x, z], [x + w, z], [x + w, z + h], [x, z + h]];

/** Streets and walks on any grid. `fine` also takes what only the scan has. */
function lay(x0: number, z0: number, step: number, w: number, h: number, reach: number, fine: boolean) {
  const street = new Field(x0, z0, step, w, h, fine ? 7 : reach),
    walk = new Field(x0, z0, step, w, h, reach);
  const touches = (line: Line, by: number) => line.some(([x, z]) => x > x0 - by && x < x0 + w * step + by && z > z0 - by && z < z0 + h * step + by) || lengthOf(line) > 60;
  for (const road of roads) {
    if (road.kind === "crossing" || !touches(road.line, 20)) continue;
    const to = road.kind === "street" && !road.pale ? street : walk;
    for (const line of nearBridge(road.line) ? onLand(road.line) : [road.line]) to.line(line, road.half + (road.city ? GUTTER : 0));
  }
  for (const ring of lots) if (touches(ring, 5)) street.ring(ring, 0.1);
  if (fine) {
    // Mapped lots stop a little short of the road they open on.
    for (const ring of lots)
      for (let i = 0; i < ring.length; i++) {
        const [a, b] = [ring[i], ring[(i + 1) % ring.length]];
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4);
        for (let k = 0; k < n; k++) {
          const [x, z] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
          if (inside(main, x, z)) street.fillet(x, z, 1.5, 3.2);
        }
      }
    for (const { x, z, half } of meetings(mapped.filter((r) => r.kind === "street"))) if (inside(main, x, z)) street.fillet(x, z, half >= 3.4 ? 5 : 2.6, half + (half >= 3.4 ? 7 : 4));
    // Patches that only the scan has, on a sheet of their own because their holes must not reach the rest.
    for (const [dark, to] of [[true, street], [false, walk]] as const) {
      const own = to.like(2);
      for (const p of seen.added) if (!p.hole && p.light < 1230 === dark && !p.ring.some(([x, z]) => inside(patch, x, z))) own.ring(p.ring);
      for (const p of seen.added) if (p.hole) own.cut(p.ring);
      for (let i = 0; i < own.at.length; i++) if (own.at[i] < to.at[i]) to.at[i] = own.at[i];
    }
    for (const ring of seen.lawn) walk.cut(ring), street.cut(ring);
  }
  for (const ring of plazas) walk.ring(ring, 0.1);
  for (const ring of [...works, ...padRings]) walk.ring(ring);
  for (const box of boxes) walk.ring(boxRing(box));
  for (const [line, wide] of padLines) walk.line(line, wide / 2);
  for (const { entrances } of neighbours)
    for (const { x, z, walk: to } of entrances)
      if (to) walk.line([[x, z], to], 0.9), walk.ring(boxRing([x - 1.6, z - 1.6, 3.2, 3.2]));
  if (fine) {
    for (const { x, z, half } of meetings(mapped.filter((r) => r.kind === "path"))) if (inside(main, x, z)) walk.fillet(x, z, 1.1, half + 1.6);
    // A walk of concrete goes through the asphalt.
    for (const { line, half } of seen.bands) street.cutLine(line, half), walk.line(line, half);
  }
  return { street, walk };
}

const M = { step: 0.5, w: 2880, h: 2624 };
const near = lay(main.x0, main.z0, M.step, M.w, M.h, 3, true);
const width = extent.right - extent.left,
  depth = extent.bottom - extent.top;
const far = lay(extent.left, extent.top, 1, width, depth, 3, false);
// The measured islands and sidewalk gaps belong to their polygon only. Do not
// punch them through a different surface, especially an existing approach.
function cover(field: Field, polygons: number[][][][]) {
  const patch = new Field(-1110, -680, 1, 580, 1680, field.reach);
  for (const [outer, ...holes] of polygons) {
    patch.ring(outer);
    for (const hole of holes) patch.cut(hole);
  }
  for (let i = 0; i < patch.at.length; i++) {
    const k = (Math.floor(i / patch.w) + patch.z0 - field.z0) * field.w + (i % patch.w) + patch.x0 - field.x0;
    const x = patch.x0 + i % patch.w + 0.5, z = patch.z0 + Math.floor(i / patch.w) + 0.5;
    field.at[k] = polygons === blocks.asphalt && inRing(blocks.area, x, z)
      ? patch.at[i]
      : Math.min(field.at[k], patch.at[i]);
  }
}
cover(far.street, blocks.asphalt);
cover(far.street, paving.parking);
cover(far.walk, paving.walks);
cover(far.walk, paving.drives);
const westernKerbs = far.street.like(1);
for (const line of paving.curbs) westernKerbs.line(line, 1.35);
console.log("paving", Math.round(performance.now() - began), "ms");

// ---- Trees -------------------------------------------------------------------
const halls: Line[] = [...coreBuildings.map(({ ring }) => ring as unknown as Line), ...districtSites.map(({ ring }) => ring)];
const hallField = near.street.like(3);
for (const ring of halls) hallField.ring(ring);
const at = (which: "street" | "walk", x: number, z: number) => (inside(main, x, z, -2) ? near[which].sample(x, z) : far[which].sample(x, z));
const pitches: Line[] = [...surfaces.fields, ...campusSites.flatMap(({ field }) => (field ? [field] : [])), json("main-campus/core/perimeter.json").field.ring];
const trees = chooseTrees({ street: (x, z) => at("street", x, z), walk: (x, z) => at("walk", x, z), hall: (x, z) => hallField.sample(x, z), halls, pitches, main, extent });
const leeds = leedsTrees();
/** What the halls and other sites draw or keep free themselves. */
const own = campusSites.filter(({ name }) => name !== "Ground walls");
const taken = near.street.like(2);
for (const { rings = [], low = [], footprints } of own) {
  for (const ring of [...rings, ...low]) taken.ring(ring.map((p) => [p.x, p.z]));
  void footprints;
}
const cleared = (x: number, z: number) => own.some(({ clear = [] }) => clear.some((a) => (typeof a === "function" ? a(x, z) : "r" in a ? Math.hypot(x - a.x, z - a.z) < a.r : x > a[0] && x < a[1] && z > a[2] && z < a[3])));
const middle = ([a, b, c, d]: number[]) => [(a + c) / 2, (b + d) / 2] as const;
const alone = (w: number[]) => [[w[0], w[1]], [w[2], w[3]], middle(w)].every(([x, z]) => taken.sample(x, z) > 1 && hallField.sample(x, z) > 0.8);
const wallsKept = [...seen.walls.filter((w) => alone(w) && !works.some((ring) => inRing(ring, ...middle(w)))), ...seen.traced];
const stepsKept = seen.steps.filter((w) => alone(w) && !cleared(...middle(w)) && !works.some((ring) => inRing(ring, ...middle(w))));
const shrubsKept = seen.shrubs.filter(([x, z]) => near.walk.sample(x, z) > 0.3 && near.street.sample(x, z) > 0.5 && hallField.sample(x, z) > 0.4 && taken.sample(x, z) > 0.4 && !works.some((ring) => inRing(ring, x, z)));

// ---- Beds ----------------------------------------------------------------------
// GUESS: a strip of bark mulch along the halls of campus, and a ring of it round trees that stand in lawn, as in the
// photographs of the quads.
const bed = near.street.like(2);
const noise = (x: number, z: number) => Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * 0.5 + Math.sin(z * 0.37 + Math.sin(x * 0.19) * 2) * 0.5;
const campusHalls = [...coreBuildings.map(({ ring }) => ring as unknown as Line), ...districtSites.filter(({ district, name }) => district === 46226108 && name).map(({ ring }) => ring)];
const hallEdge = near.street.like(4);
for (const ring of campusHalls) if (inside(main, ring[0][0], ring[0][1]) && !hill(ring[0][0], ring[0][1])) hallEdge.ring(ring);
for (let i = 0; i < bed.at.length; i++) {
  const d = hallEdge.at[i];
  if (d > 3.9 || d < -1) continue;
  const x = main.x0 + ((i % M.w) + 0.5) * M.step,
    z = main.z0 + (Math.floor(i / M.w) + 0.5) * M.step;
  // Lawn is left where the paving comes close anyway, so the strip never becomes a thin line.
  bed.at[i] = Math.max(d - 1.7 - 0.5 * noise(x, z), 0.25 - near.walk.at[i], 0.25 - near.street.at[i]);
}
for (const p of seen.added) if (p.brown > 0.24 && !p.hole) bed.ring(p.ring);
for (const { x, z, height, crown } of trees.placed) if (height > 3.5 && inside(main, x, z, -3) && near.walk.sample(x, z) > 1.2 && near.street.sample(x, z) > 1.4 && !hill(x, z) && z > -235) bed.line([[x, z], [x + 0.01, z]], Math.min(1.15, 0.55 + crown * 0.09));

// Bark lies under the shrubs the scan saw.
for (const [x, z, , radius] of shrubsKept) bed.line([[x, z], [x + 0.01, z]], radius + 0.3);

// ---- Shade, seen where the sun shadows of the game end ----------------------------
const shadeOf = (x0: number, z0: number, w: number, h: number) => {
  const shade = new Float32Array(w * h).fill(1);
  for (const { x, z, crown } of [...trees.placed, ...leeds]) {
    const r = crown * 1.28;
    for (let j = Math.max(0, Math.floor(z - r - z0)); j <= Math.min(h - 1, z + r - z0); j++)
      for (let i = Math.max(0, Math.floor(x - r - x0)); i <= Math.min(w - 1, x + r - x0); i++) {
        const t = Math.hypot(i + 0.5 + x0 - x, j + 0.5 + z0 - z) / r;
        if (t < 1) shade[j * w + i] *= t < 0.19 ? 0.22 + (t / 0.19) * 0.43 : 0.65 + ((t - 0.19) / 0.81) * 0.35;
      }
  }
  const walls = new Field(x0, z0, 1, w, h, 2.2);
  for (const ring of halls) walls.ring(ring);
  for (let i = 0; i < shade.length; i++) if (walls.at[i] < 2) shade[i] *= 0.8 + 0.1 * Math.max(0, walls.at[i]);
  return shade;
};
const nearShade = shadeOf(main.x0, main.z0, M.w / 2, M.h / 2),
  farShade = shadeOf(extent.left, extent.top, width, depth);

// ---- How bright each piece of paving is ---------------------------------------------
const light = gunzipSync(readFileSync(here("light.bin.gz")));
const TW = M.w / 2,
  TH = M.h / 2;
const tone = new Float32Array(TW * TH);
const city = near.street.like(1);
for (const road of roads) if (road.city && !hill(road.line[0][0], road.line[0][1])) city.line(road.line, road.half + GUTTER);
{
  // Seen cells spread over the unseen ones beside them, so cars and trees leave no holes.
  let value = new Float32Array(TW * TH),
    known = new Float32Array(TW * TH);
  for (let r = 0; r < Math.min(TH, 1310); r++)
    for (let c = 0; c < TW; c++) {
      const v = light[r * 1440 + c] * 9;
      // Paint on the road would lift it to concrete.
      if (v > 350 && v < 2300) (value[r * TW + c] = v), (known[r * TW + c] = 1);
    }
  const isStreet = Uint8Array.from({ length: TW * TH }, (_, i) => (near.street.at[Math.floor(i / TW) * 2 * M.w + (i % TW) * 2] < 0 ? 1 : 0));
  for (let pass = 0; pass < 14; pass++) {
    const [v2, k2] = [value.slice(), known.slice()];
    for (let r = 1; r < TH - 1; r++)
      for (let c = 1; c < TW - 1; c++) {
        const i = r * TW + c;
        if (known[i] && pass > 1) continue;
        let sum = value[i] * known[i] * 2,
          n = known[i] * 2;
        for (const k of [i - 1, i + 1, i - TW, i + TW]) if (known[k] && isStreet[k] === isStreet[i]) (sum += value[k]), n++;
        if (n) (v2[i] = sum / n), (k2[i] = 1);
      }
    value = v2;
    known = k2;
  }
  // Asphalt or concrete is settled over a few metres, so no blot of one lies in the other.
  const wide = new Float32Array(TW * TH);
  const R = 4;
  for (let r = R; r < TH - R; r++)
    for (let c = R; c < TW - R; c++) {
      const i = r * TW + c;
      if (!isStreet[i]) continue;
      let [sum, n] = [0, 0];
      for (let q = -R; q <= R; q += 1) for (let p = -R; p <= R; p += 1) { const k = i + q * TW + p; if (known[k] && isStreet[k]) (sum += Math.min(value[k], 1700)), n++; }
      wide[i] = n ? sum / n : 1050;
    }
  for (let i = 0; i < tone.length; i++) {
    const v = known[i] ? value[i] : isStreet[i] ? wide[i] || 1050 : 1650;
    const pale = isStreet[i] ? Math.max(0, Math.min(1, (wide[i] - 1370) / 60)) : 1;
    // Asphalt lies near 0.2, concrete from 0.6 up.
    const dark = 0.12 + (Math.max(0, Math.min(700, v - 600)) / 700) * 0.14,
      light = 0.56 + (Math.max(0, Math.min(900, v - 1350)) / 900) * 0.3;
    tone[i] = Math.min(0.9, dark + (light - dark) * pale);
  }
  // The scan of 2020 has a building site there.
  for (const ring of works) for (let i = 0; i < tone.length; i++) if (inRing(ring, main.x0 + (i % TW) + 0.5, main.z0 + Math.floor(i / TW) + 0.5)) tone[i] = 0.47;
}

// ---- Pictures ------------------------------------------------------------------------
const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
/** Fewer steps, for numbers that change slowly. The file halves. */
const coarse = (v: number) => byte(Math.round((v * 255) / 9) * 9);
/** Far inside campus the finer pictures are used, so the outer one is left plain there. */
const unused = (i: number) => inside(main, extent.left + (i % width) + 0.5, extent.top + Math.floor(i / width) + 0.5, -12);
/** 128 at the edge, more inside. One step is a centimetre near campus and 24 millimetres far out. */
const code = (d: number, per: number) => byte(128 - d * per);
const water = near.street.like(1.3),
  farWater = far.street.like(1.3);
for (const ring of surfaces.water) water.ring(ring), farWater.ring(ring);
const files: [string, Uint8Array, number, number][] = [];
{
  // One sheet for all, because a material may only read sixteen pictures. On top the whole map with a pixel a metre.
  // Its middle, 16 m inside the fine part, holds tone, gutters and shade instead. Below lie the fine edges.
  const gap = 16;
  const a = new Uint8Array(width * (depth + gap + M.h) * 3);
  const middle = (x: number, z: number) => inside(main, x, z, -16);
  for (let i = 0; i < width * depth; i++) {
    const x = extent.left + (i % width) + 0.5,
      z = extent.top + Math.floor(i / width) + 0.5;
    if (middle(x, z)) {
      const [c, r] = [Math.floor(x - main.x0), Math.floor(z - main.z0)];
      a[i * 3] = water.at[r * 2 * M.w + c * 2] < 0 ? 0 : coarse(tone[r * TW + c]);
      a[i * 3 + 1] = city.at[r * 2 * M.w + c * 2] < 0.6 ? 255 : 0;
      a[i * 3 + 2] = coarse(nearShade[r * TW + c]);
      continue;
    }
    a[i * 3] = code(far.street.at[i], 42);
    a[i * 3 + 1] = code(Math.min(far.walk.at[i], farWater.at[i]), 42);
    // The western strip packs the gutter flag and shade into the blue channel.
    a[i * 3 + 2] = x < -543 ? coarse(farShade[i] * 0.4 + (westernKerbs.at[i] > 0 ? 0.6 : 0)) : coarse(farShade[i]);
  }
  for (let r = 0; r < M.h; r++)
    for (let c = 0; c < M.w; c++) {
      const i = r * M.w + c,
        k = ((r + depth + gap) * width + c) * 3;
      a[k] = code(near.street.at[i], 100);
      a[k + 1] = code(Math.min(near.walk.at[i], water.at[i]), 100);
      a[k + 2] = code(bed.at[i], 100);
    }
  files.push(["campus.png", a, width, depth + gap + M.h]);
}
const FINE = 10;
const sheet = new Sheet((patch.x1 - patch.x0) * FINE, (patch.z1 - patch.z0) * FINE, patch.x0, patch.z0, FINE);
for (let r = 0, i = 0; r < sheet.h; r++)
  for (let c = 0; c < sheet.w; c++, i += 3) {
    const x = patch.x0 + (c + 0.5) / FINE,
      z = patch.z0 + (r + 0.5) / FINE;
    const s = Math.max(0, Math.min(1, 0.5 - near.street.sample(x, z) * FINE)),
      w = Math.max(0, Math.min(1, 0.5 - near.walk.sample(x, z) * FINE));
    const paved = Math.max(s, w);
    sheet.rgb[i] = byte(255 * paved);
    sheet.rgb[i + 1] = byte(s * 60 + (1 - s) * w * 186);
    sheet.rgb[i + 2] = 255;
  }
paintLeeds(sheet as unknown as CanvasRenderingContext2D);
files.push(["leeds.png", sheet.rgb, sheet.w, sheet.h]);

// ---- Where grass stands ----------------------------------------------------------------
/** Lengths of runs, row by row: 0 nothing, 1 lawn, 2 short sports turf. A run is value + 3 x length, seven bits a byte. */
function runs(w: number, h: number, value: (i: number) => number) {
  const bytes: number[] = [];
  let last = value(0),
    n = 0;
  const put = () => {
    for (let v = last + 3 * n; ; v = Math.floor(v / 128)) {
      if (v < 128) return bytes.push(v);
      bytes.push((v % 128) + 128);
    }
  };
  for (let i = 0; i < w * h; i++) {
    const v = value(i);
    if (v !== last) put(), (last = v), (n = 0);
    n++;
  }
  put();
  return Buffer.from(bytes).toString("base64");
}
const short = near.street.like(1);
for (const ring of pitches) short.ring(ring);
const shortFar = far.street.like(1);
for (const ring of pitches) shortFar.ring(ring);
const turf = {
  near: { x: main.x0, z: main.z0, step: 0.5, w: M.w, h: M.h, runs: runs(M.w, M.h, (i) => (Math.min(near.street.at[i], near.walk.at[i], bed.at[i], water.at[i]) < 0.04 ? 0 : short.at[i] < 0 ? 2 : 1)) },
  far: { x: extent.left, z: extent.top, step: 1, w: width, h: depth, runs: runs(width, depth, (i) => (unused(i) ? 0 : Math.min(far.street.at[i], far.walk.at[i], farWater.at[i]) < 0.3 ? 0 : shortFar.at[i] < 0 ? 2 : 1)) },
  leeds: { x: patch.x0, z: patch.z0, step: 0.2, w: sheet.w / 2, h: sheet.h / 2, runs: runs(sheet.w / 2, sheet.h / 2, (i) => {
    const k = (Math.floor(i / (sheet.w / 2)) * 2 * sheet.w + (i % (sheet.w / 2)) * 2) * 3;
    return sheet.rgb[k] < 96 && sheet.rgb[k + 2] > 128 ? 1 : 0;
  }) },
};

// ---- Kerbs -----------------------------------------------------------------------------
// They follow the edge of streets and lots. Where a walk meets the street the stone goes down to the road.
const ramp = near.street.like(2);
for (const road of roads) {
  if (road.kind === "street" && !road.pale) continue;
  const pts: Line = [];
  for (let i = 1; i < road.line.length; i++) {
    const [a, b] = [road.line[i - 1], road.line[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
    for (let k = 0; k <= n; k++) pts.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  const d = pts.map(([x, z]) => (inside(main, x, z, -2) ? near.street.sample(x, z) : 9));
  for (let i = 0; i < pts.length; i++) if (d[i] < 1.2 && d.slice(Math.max(0, i - 6), i + 7).some((v) => v < -0.8)) ramp.line([pts[i], pts[Math.min(i + 1, pts.length - 1)]], Math.max(0.8, road.half - 0.1));
}
for (const { line, half } of seen.bands) ramp.line(line, half + 0.1);
const lane = near.street.like(1);
for (const road of roads) if (road.kind === "street" && !road.city && road.line.some(([x, z]) => hill(x, z))) lane.line(road.line, road.half + 1);
const kerbs: { line: Line; low: number[] }[] = [];
let stones = 0;
for (const edge of near.street.outlines()) {
  let run: Line = [];
  let low: number[] = [];
  const close = () => {
    if (run.length > 1 && lengthOf(run) > 2.5) {
      // Keep the corners of the line and the ends of each ramp.
      const cuts = [0, ...low.flatMap((v, i) => (i && v !== low[i - 1] ? [i] : [])), run.length - 1];
      const line: Line = [],
        flags: number[] = [];
      for (let i = 1; i < cuts.length; i++) {
        const part = simplify(run.slice(cuts[i - 1], cuts[i] + 1), 0.012);
        for (const p of i === 1 ? part : part.slice(1)) line.push(p), flags.push(0);
        flags[flags.length - 1] = 0;
        if (low[cuts[i - 1]]) for (let k = flags.length - part.length; k < flags.length; k++) flags[k] = 1;
      }
      if (line.length > 1) kerbs.push({ line, low: flags }), (stones += lengthOf(line));
    }
    run = [];
    low = [];
  };
  for (const [x, z] of edge) {
    const free = inside(main, x, z, -3) && !inside(patch, x, z) && hallField.sample(x, z) > 0.25 && lane.sample(x, z) > 0 && !lifted(x, z) && water.sample(x, z) > 0.5 && !works.some((ring) => inRing(ring, x, z)) && near.walk.sample(x, z) > -3 + (ramp.sample(x, z) < 0 ? 0 : 0);
    if (!free) close();
    else run.push([x, z]), low.push(ramp.sample(x, z) < 0 ? 1 : 0);
  }
  close();
}

// ---- Road paint --------------------------------------------------------------------------
const cm = (v: number) => Math.round(v * 100);
type Stripe = [kind: number, wide: number, ...at: number[]];
/** 0 white, 1 yellow, 2 blue square with a wheelchair, 3 bicycle, 4 turf paint. Centimetres. */
const stripes: Stripe[] = [];
const open = (x: number, z: number) => !inside(patch, x, z);
const chain = (kind: number, wide: number, line: Line) => stripes.push([kind, cm(wide), ...line.flatMap(([x, z]) => [cm(x), cm(z)])]);
const shifted = (line: Line, by: number): Line =>
  line.map(([x, z], i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(line.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [x - ((b[1] - a[1]) / l) * by, z + ((b[0] - a[0]) / l) * by];
  });
const dashes = (line: Line, on: number, off: number) => {
  const parts: Line[] = [];
  let left = on,
    draw = true,
    now: Line = [line[0]];
  for (let i = 1; i < line.length; i++) {
    let [ax, az] = line[i - 1];
    const [bx, bz] = line[i];
    for (;;) {
      const l = Math.hypot(bx - ax, bz - az);
      if (l < left) {
        left -= l;
        if (draw) now.push([bx, bz]);
        break;
      }
      ax += ((bx - ax) * left) / l;
      az += ((bz - az) * left) / l;
      if (draw) parts.push([...now, [ax, az]]);
      draw = !draw;
      now = [[ax, az]];
      left = draw ? on : off;
    }
  }
  return parts;
};
for (const { line, share, yellow, off, half, name } of seen.lanes) {
  if (!open(line[0][0], line[0][1])) continue;
  // The middle line of a two-way street is yellow and double. The scan cannot tell colour, the aerial helps a little.
  const middle = Math.abs(off) < half * 0.3 && (yellow > 6 || /Drive|Avenue|Street/.test(name));
  if (middle && share > 0.6) for (const s of [-0.11, 0.11]) chain(1, 0.1, shifted(line, s));
  else if (share > 0.6) chain(0, 0.12, line);
  else for (const part of dashes(line, 3, 6)) chain(middle ? 1 : 0, 0.12, part);
}
for (const [x, z, angle, long, wide, kind] of seen.bars) {
  if (!open(x, z)) continue;
  const [c, s] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const line: Line = [[x - (c * long) / 2, z - (s * long) / 2], [x + (c * long) / 2, z + (s * long) / 2]];
  if (kind === "disabled") stripes.push([2, 120, cm(x), cm(z), Math.round(angle)]);
  else if (kind === "sign") stripes.push([3, 90, cm(x), cm(z), Math.round(angle)]);
  else chain(0, kind === "stop" ? 0.6 : Math.max(0.45, Math.min(0.75, wide)), line);
}
const slope = ([a, b, c, d]: number[]) => (Math.atan2(d - b, c - a) * 180) / Math.PI;
const rows = seen.stalls.filter((row) => row.length > 4 || !seen.stalls.some((other) => other.length > 6 && Math.abs(((slope(other[0]) - slope(row[0]) + 270) % 180) - 90) > 12 && other.some(([x, z]) => row.some(([p, q]) => Math.hypot(x - p, z - q) < 6))));
for (const row of rows) for (const [a, b, c, d] of row) if (open(a, b) && city.sample((a + c) / 2, (b + d) / 2) > 0.3 && near.street.sample((a + c) / 2, (b + d) / 2) < -0.2) chain(0, 0.1, [[a, b], [c, d]]);
{
  // Gridiron on the pitch of Franklin Field: a line every five yards and hash marks.
  const [[w, n], [, s], [e]] = json("main-campus/core/perimeter.json").pitch.ring as Line;
  const step = (s - n) / 24;
  for (const [a, b] of [[[w, n], [e, n]], [[w, s], [e, s]], [[w, n], [w, s]], [[e, n], [e, s]]]) chain(4, 0.12, [a, b]);
  for (let i = 2; i <= 22; i++) {
    chain(4, 0.12, [[w, n + i * step], [e, n + i * step]]);
    for (const x of i < 22 ? [(w + e) / 2 - 6.1, (w + e) / 2 + 6.1] : []) for (let j = 1; j < 5; j++) chain(4, 0.12, [[x - 0.35, n + (i + j / 5) * step], [x + 0.35, n + (i + j / 5) * step]]);
  }
}

// ---- Write -----------------------------------------------------------------------------------
for (const [name, rgb, w, h] of files) {
  const data = png(rgb, w, h);
  writeFileSync(new URL("tex/" + name, out), data);
  console.log(name, w + " x " + h, Math.round(data.length / 1024), "KB");
}
const addition = hillMarks(far.street);
kerbs.push(...addition.kerbs);
stripes.push(...addition.stripes);
const flat = kerbs.map(({ line, low }) => {
  let [px, pz] = [0, 0];
  return line.flatMap(([x, z], i) => {
    const step = [cm(x) - px, cm(z) - pz, low[i]];
    [px, pz] = [cm(x), cm(z)];
    return step;
  });
});
const save = (name: string, value: unknown) => {
  const text = JSON.stringify(value) + "\n";
  writeFileSync(new URL(name, out), text);
  console.log(name, Math.round(text.length / 1024), "KB");
};
save("marks.json", { about: "Baked by scripts/ground/paint.ts. Kerbs: steps in centimetres and 1 on a ramp. Stripes: see the script.", kerbs: flat, stripes });
save("turf.json", turf);
save("trees.json", trees.packed);
save("low.json", { about: "Baked by scripts/ground/paint.ts. Walls: ends, top at each, foot, share on paving, width where it is known. Steps: end, end, heights, width. Shrubs: x, z, height and radius in decimetres.", walls: wallsKept, steps: stepsKept, shrubs: shrubsKept.flatMap((s) => s.map(cm10)) });
console.log(wallsKept.length, "walls", stepsKept.length, "flights", shrubsKept.length, "shrubs");
console.log(`${kerbs.length} kerbs, ${Math.round(stones)} m, ${kerbs.reduce((n, k) => n + k.line.length, 0)} corners; ${stripes.length} stripes; ${trees.placed.length} trees;`, trees.report, Math.round(performance.now() - began), "ms");
