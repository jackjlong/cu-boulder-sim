// Bakes the ground of University Hill into src/hill/: heights, the edges of paving, kerbs, road paint, lawns, trees and
// the outlines of the houses. Takes about 20 seconds.
//   python3 scripts/ground/hill.py <folder>
//   node --experimental-strip-types scripts/ground/hill.ts <folder>
// The folder holds public downloads: bare-earth heights of the USGS 3D Elevation Program with a value every metre,
// OpenStreetMap, and the street trees in the inventory of the City of Boulder.
import { readFileSync, writeFileSync } from "node:fs";
import { sites as districtSites } from "../../src/districts.ts";
import { surveyed } from "../../src/ground/land.ts";
import { groundTrees } from "../../src/ground/trees.ts";
import { decode, encode } from "../../src/ground/tin.ts";
import { court, hillBox as box, HILL_EDGE, inHill, lot, lotParking, lotWalks, sand, type Box } from "../../src/hill/box.ts";
import { Field, simplify, type Line } from "./field.ts";
import { inRing, lengthOf, nearLine, ways } from "./land.ts";
import { png } from "./pixels.ts";

const began = performance.now();
const say = (...words: unknown[]) => console.log(...words, Math.round(performance.now() - began), "ms");
const folder = process.argv[2];
const out = new URL("../../src/hill/", import.meta.url);
/** Metres per degree, east and south, and the middle of the map. */
const [LX, LZ, LON, LAT] = [85383.013, 111034.772, -105.27086, 40.00868];
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const width = box.x1 - box.x0,
  depth = box.z1 - box.z0;
/** A steady random number for a place. */
const chance = (x: number, z: number, salt = 0) => {
  const s = Math.sin(x * 12.9898 + z * 78.233 + salt * 37.719) * 43758.5453;
  return s - Math.floor(s);
};
const ringOf = ([w, e, n, s]: Box): Line => [[w, n], [e, n], [e, s], [w, s]];

// ---- The map -----------------------------------------------------------------------
type Tags = Record<string, string>;
const source = readFileSync(folder + "/hill.osm", "utf8");
const tagsOf = (body: string): Tags => Object.fromEntries([...body.matchAll(/<tag k="([^"]*)" v="([^"]*)"/g)].map(([, k, v]) => [k, v]));
const nodes = new Map<string, { x: number; z: number; tags: Tags }>();
for (const [, head, , body] of source.matchAll(/<node ([^>]*?)(\/>|>([\s\S]*?)<\/node>)/g)) {
  const read = (name: string) => head.match(new RegExp(`\\b${name}="([^"]*)"`))![1];
  nodes.set(read("id"), { x: (+read("lon") - LON) * LX, z: (LAT - +read("lat")) * LZ, tags: body ? tagsOf(body) : {} });
}
const lines = [...source.matchAll(/<way id="(\d+)"[^>]*>([\s\S]*?)<\/way>/g)].map(([, id, body]) => ({
  id: +id,
  tags: tagsOf(body),
  line: [...body.matchAll(/<nd ref="(\d+)"/g)].flatMap(([, ref]) => { const n = nodes.get(ref); return n ? [[n.x, n.z]] : []; }) as Line,
})).filter(({ line }) => line.length > 1 && line.some(([x, z]) => inHill(x, z, 30)));

interface Road { line: Line; half: number; kind: "street" | "lane" | "walk" | "crossing"; name: string; tags: Tags }
/** Streets keep the width the map of campus gave them, so both paintings agree where they meet. */
const known = new Map(ways().map((way) => [way.id, way]));
const GUTTER = 0.45;
const roads: Road[] = [];
for (const { id, tags, line } of lines) {
  const { highway, service, footway } = tags;
  if (!highway || tags.tunnel || tags.area === "yes") continue;
  const mapped = known.get(id)?.width;
  if (/^(footway|path|cycleway|steps|pedestrian)$/.test(highway)) {
    const crossing = footway === "crossing";
    roads.push({ line, half: (mapped ?? (footway === "sidewalk" ? 1.7 : 1.5)) / 2, kind: crossing ? "crossing" : "walk", name: "", tags });
  } else if (highway === "service") roads.push({ line, half: (service === "alley" ? 4.4 : mapped ?? 4.5) / 2, kind: "lane", name: tags.name ?? "", tags });
  else roads.push({ line, half: (mapped ?? (highway === "tertiary" ? 10 : 7)) / 2 + GUTTER, kind: "street", name: tags.name ?? "", tags });
}
const street = roads.filter(({ kind }) => kind === "street"),
  lanes = roads.filter(({ kind }) => kind === "lane"),
  walks = roads.filter(({ kind }) => kind === "walk"),
  crossings = roads.filter(({ kind }) => kind === "crossing");
const parking = lines.filter(({ tags }) => tags.amenity === "parking" && !/underground|multi/.test(tags.parking ?? "")).map(({ line }) => line);
say(street.length, "streets,", lanes.length, "lanes,", walks.length, "walks,", parking.length, "lots");

// ---- Houses ------------------------------------------------------------------------
const middleOf = (ring: Line) => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
const areaOf = (ring: Line) => ring.reduce((s, [x, z], i) => { const [p, q] = ring[(i + 1) % ring.length]; return s + (x * q - p * z) / 2; }, 0);
interface House { ring: Line; levels: number; door?: number[]; faces?: number; shop: boolean }
/** The party house is drawn by src/halls/chapterHouse.ts. */
const [homeX, homeZ] = [-692, -115];
const every: Line[] = [];
const houses: House[] = [];
let home: Line = [];
for (const { tags, line } of lines) {
  if (!tags.building || tags.building === "roof") continue;
  const ring = line.slice(0, -1);
  const [x, z] = middleOf(ring);
  if (!inHill(x, z)) continue;
  every.push(ring);
  if (inRing(ring, homeX, homeZ)) { home = ring; continue; }
  if (x > HILL_EDGE || tags.building === "hotel" || (x > -580 && districtSites.some((site) => /Moxy/i.test(site.name ?? "") && inRing(site.ring, x, z)))) continue;
  const size = Math.abs(areaOf(ring));
  if (size < 9) continue;
  houses.push({ ring: areaOf(ring) < 0 ? ring.toReversed() : ring, levels: +(tags["building:levels"] ?? 0) || (size < 75 ? 1 : size < 480 ? 2 : 3), shop: /retail|commercial/.test(tags.building) || (x > -640 && z < -205 && size > 300) });
}
const front = street.filter(({ name }) => name && !/Broadway/.test(name));
const near = (line: Line, x: number, z: number) => {
  let best = { away: Infinity, x: 0, z: 0 };
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
    const p = { x: a[0] + dx * t, z: a[1] + dz * t };
    const away = Math.hypot(x - p.x, z - p.z);
    if (away < best.away) best = { away, ...p };
  }
  return best;
};
/** A front door looks at the nearest street, and a walk runs from it to the pavement. */
const paths: { line: Line; half: number }[] = [];
for (const house of houses) {
  if (Math.abs(areaOf(house.ring)) < 75) continue;
  const [x, z] = middleOf(house.ring);
  const to = front.map(({ line, half }) => ({ ...near(line, x, z), half })).sort((a, b) => a.away - b.away)[0];
  if (!to || to.away > 45) continue;
  const way = [(to.x - x) / to.away, (to.z - z) / to.away];
  let best = { score: -1, a: [0, 0], b: [0, 0], n: [0, 0] };
  house.ring.forEach((a, i) => {
    const b = house.ring[(i + 1) % house.ring.length];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Outlines run clockwise as seen from above, so outside is to the left of each wall on the map.
    const n = [(b[1] - a[1]) / long, -(b[0] - a[0]) / long];
    const facing = n[0] * way[0] + n[1] * way[1];
    const ahead = ((a[0] + b[0]) / 2 - x) * way[0] + ((a[1] + b[1]) / 2 - z) * way[1];
    const score = facing < 0.7 || long < 1.6 ? -1 : long + ahead * 0.8;
    if (score > best.score) best = { score, a, b, n };
  });
  if (best.score < 0) continue;
  const t = 0.5;
  const door = [best.a[0] + (best.b[0] - best.a[0]) * t, best.a[1] + (best.b[1] - best.a[1]) * t];
  house.door = door;
  house.faces = Math.atan2(best.n[0], -best.n[1]);
  const reach = near([[to.x - way[1] * 60, to.z + way[0] * 60], [to.x + way[1] * 60, to.z - way[0] * 60]], door[0], door[1]).away - to.half - 1.5;
  const end = [door[0] + best.n[0] * reach, door[1] + best.n[1] * reach];
  if (reach > 2 && reach < 30 && !every.some((ring) => [0.3, 0.6, 0.95].some((k) => inRing(ring, door[0] + (end[0] - door[0]) * k, door[1] + (end[1] - door[1]) * k)))) paths.push({ line: [door, end], half: 0.65 });
}
say(houses.length, "houses,", paths.length, "front walks, the house has", home.length, "corners,");

// ---- Heights -----------------------------------------------------------------------
const [COLUMNS, ROWS] = [156, 144];
const survey = new Float32Array(COLUMNS * 4 * ROWS * 4);
for (let r = 0; r < 4; r++)
  for (let c = 0; c < 4; c++) {
    const raw = readFileSync(`${folder}/dem/hill_${r}_${c}.f32`);
    const tile = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + COLUMNS * ROWS * 4));
    for (let j = 0; j < ROWS; j++) survey.set(tile.subarray(j * COLUMNS, (j + 1) * COLUMNS), (r * ROWS + j) * COLUMNS * 4 + c * COLUMNS);
  }
const bare = (x: number, z: number) => {
  const u = ((x + 920) * LZ) / LX - 0.5,
    v = z + 340 - 0.5;
  const i = Math.floor(u),
    j = Math.floor(v);
  const row = (k: number) => survey[k * COLUMNS * 4 + i] * (1 - u + i) + survey[k * COLUMNS * 4 + i + 1] * (u - i);
  return row(j) * (1 - v + j) + row(j + 1) * (v - j) - 1646.9;
};
const wide = width + 1,
  deep = depth + 1;
const spot = (x: number, z: number) => (z - box.z0) * wide + x - box.x0;
const height = new Float32Array(wide * deep);
{
  const weight = [0.06, 0.24, 0.4, 0.24, 0.06];
  for (let z = box.z0; z <= box.z1; z++)
    for (let x = box.x0; x <= box.x1; x++) {
      // East of -512 the land stays as it was. West of it the survey takes over within 48 m.
      const keep = Math.max(ease((x + 560) / 48), x >= -640 ? 1 - ease(Math.min(z - box.z0, box.z1 - z) / 48) * ease((x + 640) / 1 + 1) : 0);
      let y = 0;
      if (keep < 1) {
        const own = bare(x, z);
        for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) y += bare(x + i - 2, z + j - 2) * weight[i] * weight[j];
        // Small bumps are noise. Walls and banks stay.
        y = own + (y - own) * (1 - ease((Math.abs(y - own) - 0.05) / 0.07));
      }
      height[spot(x, z)] = keep > 0 ? y * (1 - keep) + surveyed(x, z) * keep : y;
    }
  // The two courts are level, and the ground round them falls to meet them.
  for (const [w, e, n, s] of [court, sand]) {
    let sum = 0,
      count = 0;
    for (let z = Math.ceil(n); z <= s; z++) for (let x = Math.ceil(w); x <= e; x++) (sum += height[spot(x, z)]), count++;
    const level = sum / count;
    for (let z = Math.floor(n) - 4; z <= s + 4; z++)
      for (let x = Math.floor(w) - 4; x <= e + 4; x++) {
        const away = Math.hypot(Math.max(0, w - x, x - e), Math.max(0, n - z, z - s));
        const k = spot(x, z);
        height[k] += (level - height[k]) * (1 - ease((away - 1) / 3));
      }
    console.log("level court at", level.toFixed(2));
  }
}

// ---- Paving ------------------------------------------------------------------------
const STEP = 0.5;
const [W, H] = [width / STEP, depth / STEP];
const paving = new Field(box.x0, box.z0, STEP, W, H, 7);
const lane = paving.like(7);
for (const { line, half } of street) paving.line(line, half);
{
  // Kerbs turn a corner of about 5 m where streets meet.
  const arms = new Map<string, { x: number; z: number; n: number }>();
  for (const { line } of street) line.forEach(([x, z], i) => {
    const key = Math.round(x) + "," + Math.round(z);
    const at = arms.get(key) ?? { x, z, n: 0 };
    at.n += i === 0 || i === line.length - 1 ? 1 : 2;
    arms.set(key, at);
  });
  for (const { x, z, n } of arms.values()) if (n > 2 && inHill(x, z, -2)) paving.fillet(x, z, 4.5, 14);
}
const kerbed = paving.like(7);
kerbed.at.set(paving.at);
for (const { line, half } of lanes) lane.line(line, half);
for (const ring of parking) lane.ring(ring, 0.1);
lane.ring(ringOf(lotParking));
// A pavement runs on through the mouth of a lane.
for (const { line, half } of walks) lane.cutLine(line, half);
for (let i = 0; i < paving.at.length; i++) paving.at[i] = Math.min(paving.at[i], lane.at[i]);
const walk = paving.like(3);
for (const { line, half } of [...walks, ...crossings, ...paths]) walk.line(line, half);
for (const [ax, az, bx, bz, w] of lotWalks) walk.line([[ax, az], [bx, bz]], w / 2);
const wall = paving.like(4);
for (const ring of every) wall.ring(ring);
const at = (i: number) => [box.x0 + ((i % W) + 0.5) * STEP, box.z0 + (Math.floor(i / W) + 0.5) * STEP];

/** GUESS: mulch along the houses, as in the photographs of the block. */
const bed = paving.like(2);
for (let i = 0; i < bed.at.length; i++) {
  const d = wall.at[i];
  if (d > 3 || d < -1) continue;
  const [x, z] = at(i);
  if (x > HILL_EDGE) continue;
  const wave = Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * 0.5 + Math.sin(z * 0.37 + Math.sin(x * 0.19) * 2) * 0.5;
  bed.at[i] = Math.max(d - 1 - 0.6 * wave, 0.2 - walk.at[i], 0.2 - paving.at[i]);
}
const play = paving.like(2);
for (const area of [court, sand]) play.ring(ringOf(area));

// ---- Trees -------------------------------------------------------------------------
interface Tree { x: number; z: number; height: number; crown: number; kind: number }
/** The order of `kinds` in src/hill/trees.ts. */
const [ASH, MAPLE, LOCUST, PINE, SPRUCE, LILAC] = [0, 1, 2, 3, 4, 5];
const kindOf: Record<string, number> = { Acer: MAPLE, Quercus: MAPLE, Tilia: MAPLE, Catalpa: MAPLE, Liriodendron: MAPLE, Pyrus: MAPLE, Gleditsia: LOCUST, Robinia: LOCUST, Gymnocladus: LOCUST, Styphnolobium: LOCUST, Koelreuteria: LOCUST, Sorbus: LOCUST, Pinus: PINE, Picea: SPRUCE, Juniperus: SPRUCE, Syringa: LILAC };
const small = /Malus|Crataegus|Prunus|Pyrus|Rhamnus|Corylus|Koelreuteria/;
const trees: Tree[] = [];
const roomFor = (x: number, z: number, by: number) => inHill(x, z, -3) && x < HILL_EDGE && wall.sample(x, z) > by && paving.sample(x, z) > 0.5 && walk.sample(x, z) > 0.45 && play.sample(x, z) > 1.5;
const standing = groundTrees().filter(({ x, z }) => inHill(x, z, 10) && x >= HILL_EDGE);
const clear = (x: number, z: number, by: number) => ![...trees, ...standing].some((t) => Math.hypot(t.x - x, t.z - z) < by);
for (const { attributes, geometry } of JSON.parse(readFileSync(folder + "/trees.json", "utf8")).features) {
  const [x, z] = [(geometry.x - LON) * LX, (LAT - geometry.y) * LZ];
  const { GENUS: genus, DBHINT: inches } = attributes as { GENUS: string; DBHINT: number };
  // A tree stands where the inventory says. Its height and crown are a guess from the thickness of the trunk.
  if (!roomFor(x, z, 1) || !clear(x, z, 1.5)) continue;
  const thick = Math.max(1, Math.min(42, inches || 6));
  const top = small.test(genus) ? 2.4 + 6 * (1 - Math.exp(-thick / 11)) : 2.8 + 17.5 * (1 - Math.exp(-thick / 17));
  const kind = kindOf[genus] ?? ASH;
  trees.push({ x, z, height: top, crown: kind === SPRUCE || kind === PINE ? top * 0.21 : Math.min(8.5, top * (0.24 + thick * 0.0055)), kind });
}
const counted = trees.length;
/** GUESS: trees and shrubs in the yards. The inventory only has those of the city, and the blocks are leafy. */
const inLot = (x: number, z: number, by = 0) => x > lot[0] - by && x < lot[1] + by && z > lot[2] - by && z < lot[3] + by;
for (let z = box.z0 + 6; z < box.z1; z += 9)
  for (let x = box.x0 + 6; x < HILL_EDGE; x += 9) {
    const [a, b, c] = [chance(x, z), chance(x, z, 1), chance(x, z, 2)];
    const [px, pz] = [x + (a - 0.5) * 7, z + (b - 0.5) * 7];
    if (c > 0.62 || inLot(px, pz, 4) || play.sample(px, pz) < 1.9 || !roomFor(px, pz, 2.6) || paving.sample(px, pz) < 2 || walk.sample(px, pz) < 1.2) continue;
    const top = 6 + chance(x, z, 3) * 11;
    if (!clear(px, pz, 3 + top * 0.26)) continue;
    const kind = chance(x, z, 4) > 0.82 ? (chance(x, z, 5) > 0.5 ? SPRUCE : PINE) : Math.floor(chance(x, z, 6) * 3);
    trees.push({ x: px, z: pz, height: top, crown: top * (kind > 2 ? 0.22 : 0.33), kind });
  }
const grown = trees.length;
for (const { ring } of houses)
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let u = 1.4; u < long - 1; u += 1.9 + chance(a[0], u) * 2.4) {
      const [x, z] = [a[0] + ((b[0] - a[0]) * u) / long + ((b[1] - a[1]) / long) * 1.15, a[1] + ((b[1] - a[1]) * u) / long - ((b[0] - a[0]) / long) * 1.15];
      if (chance(x, z, 7) > 0.5 || !roomFor(x, z, 0.9) || inLot(x, z)) continue;
      const top = 0.8 + chance(x, z, 8) * 0.9;
      trees.push({ x, z, height: top, crown: top * 0.62, kind: LILAC });
    }
  });
for (const { x, z, height: top } of trees) if (top > 3.5 && walk.sample(x, z) > 1.2 && paving.sample(x, z) > 1.4) bed.line([[x, z], [x + 0.01, z]], Math.min(1.1, 0.5 + top * 0.035));
say(counted, "city trees,", grown - counted, "more in yards,", trees.length - grown, "shrubs");

// ---- The net -----------------------------------------------------------------------
const slack = new Float32Array(wide * deep).fill(0.16);
const tighten = (x: number, z: number, to: number) => { if (x >= box.x0 && x <= box.x1 && z >= box.z0 && z <= box.z1) slack[spot(x, z)] = Math.min(slack[spot(x, z)], to); };
/** Where people go. */
const walked = (x: number, z: number) => x > -790 && z > -215 && z < 12;
for (let z = box.z0; z <= box.z1; z++)
  for (let x = box.x0; x <= box.x1; x++) {
    if (x > -512) slack[spot(x, z)] = 0.02;
    else if (inLot(x, z, 12)) slack[spot(x, z)] = 0.035;
    else if (walked(x, z)) slack[spot(x, z)] = 0.08;
  }
for (const { line, half, kind } of roads) nearLine(line, half + 1.5, (x, z) => tighten(x, z, walked(x, z) ? (kind === "lane" ? 0.05 : 0.035) : 0.08));
for (let z = box.z0; z <= box.z1; z++) for (let x = box.x0; x <= -513; x++) if (wall.sample(x, z) < -1.5) slack[spot(x, z)] = 0.5;
const shape = { x0: box.x0, z0: box.z0, tile: 64, columns: width / 64, rows: depth / 64, least: 1, unit: 0.005 };
const strain = new Float32Array(wide * deep);
for (let reach = 32; reach >= 1; reach /= 2)
  for (let z = 0; z < deep; z += reach)
    for (let x = 0; x < wide; x += reach) {
      const [i, j, k] = [x / reach, z / reach, z * wide + x];
      let guess: number;
      if (i & 1 && j & 1) {
        const down = reach < 32 && ((i >> 1) & 1) === ((j >> 1) & 1);
        const [p, q] = down ? [k - reach * wide - reach, k + reach * wide + reach] : [k - reach * wide + reach, k + reach * wide - reach];
        guess = (height[p] + height[q]) / 2;
      } else if (i & 1) guess = (height[k - reach] + height[k + reach]) / 2;
      else if (j & 1) guess = (height[k - reach * wide] + height[k + reach * wide]) / 2;
      else continue;
      strain[k] = Math.abs(height[k] - guess) / slack[k];
    }
// Along the seam with the land of campus every metre is a corner, so both nets draw the same line.
for (let x = -640; x <= box.x1; x++) for (const z of [box.z0, box.z1]) strain[spot(x, z)] = Infinity;
for (let z = box.z0; z <= box.z1; z++) strain[spot(box.x1, z)] = Infinity;
const baked = encode(shape, height, strain);
const tin = decode(baked);
const drawn = tin.read(tin.heights);
{
  const off: number[] = [],
    same: number[] = [];
  for (let z = box.z0; z <= box.z1; z += 2) for (let x = box.x0; x <= box.x1; x += 2) (walked(x, z) && x < -512 ? off : x >= -512 ? same : []).push(Math.abs(drawn(x, z) - (x >= -512 ? surveyed(x, z) : height[spot(x, z)])));
  for (const [name, list] of [["where people walk", off], ["east of -512, against the old land", same]] as const) {
    list.sort((a, b) => a - b);
    console.log(`net ${name}: median ${list[list.length >> 1].toFixed(3)}, 99% ${list[Math.floor(list.length * 0.99)].toFixed(3)}, most ${list.at(-1)!.toFixed(3)}`);
  }
}
say(tin.index.length / 3, "triangles,");

// ---- Kerbs -------------------------------------------------------------------------
const cm = (v: number) => Math.round(v * 100);
const kerbs: number[][] = [];
let stones = 0;
const ramp = paving.like(2);
for (const { line, half } of crossings) ramp.line(line, half + 0.2);
for (const { line, half } of walks) {
  const ends = [line[0], line.at(-1)!].filter(([x, z]) => kerbed.sample(x, z) < 1);
  for (const [x, z] of ends) ramp.line([[x, z], [x + 0.01, z]], half + 0.6);
}
for (const { line, half } of lanes) for (const [x, z] of [line[0], line.at(-1)!]) if (kerbed.sample(x, z) < 1) ramp.line([[x, z], [x + 0.01, z]], half + 2);
const drive = paving.like(2);
for (const { line, half } of lanes) drive.line(line, half + 0.4);
for (const edge of kerbed.outlines()) {
  let run: Line = [],
    low: number[] = [];
  const close = () => {
    if (run.length > 1 && lengthOf(run) > 2.5) {
      const cuts = [0, ...low.flatMap((v, i) => (i && v !== low[i - 1] ? [i] : [])), run.length - 1];
      const flat: number[] = [];
      let [px, pz] = [0, 0];
      for (let i = 1; i < cuts.length; i++) {
        const part = simplify(run.slice(cuts[i - 1], cuts[i] + 1), 0.015);
        for (const [x, z] of i === 1 ? part : part.slice(1)) flat.push(cm(x) - px, cm(z) - pz, low[cuts[i - 1]]), ([px, pz] = [cm(x), cm(z)]);
      }
      if (flat.length > 3) kerbs.push(flat), (stones += lengthOf(run));
    }
    run = [];
    low = [];
  };
  for (const [x, z] of edge)
    if (!inHill(x, z, -2) || wall.sample(x, z) < 0.25) close();
    else run.push([x, z]), low.push(ramp.sample(x, z) < 0 || drive.sample(x, z) < 0 ? 1 : 0);
  close();
}

// ---- Road paint --------------------------------------------------------------------
const stripes: number[][] = [];
const chain = (kind: number, wide: number, line: Line) => stripes.push([kind, cm(wide), ...line.flatMap(([x, z]) => [cm(x), cm(z)])]);
const along = (line: Line, on: number, off: number, draw: (part: Line) => void) => {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let u = off / 2; u + on <= long; u += on + off) draw([u, u + on].map((t) => [a[0] + ((b[0] - a[0]) * t) / long, a[1] + ((b[1] - a[1]) * t) / long]));
  }
};
const marked = (tags: Tags) => /zebra|ladder|yes|surface/.test(tags["crossing:markings"] ?? "") || /marked|zebra|traffic_signals|uncontrolled/.test(tags.crossing ?? "");
for (const { line, tags } of crossings) {
  if (!marked(tags)) continue;
  // Bars run with the traffic, 60 cm wide and as far apart.
  along(line, 0.55, 0.65, ([[ax, az], [bx, bz]]) => {
    const [x, z] = [(ax + bx) / 2, (az + bz) / 2];
    const l = Math.hypot(bx - ax, bz - az);
    const [nx, nz] = [-(bz - az) / l, (bx - ax) / l];
    if (inHill(x, z, -2) && kerbed.sample(x, z) < -0.5) chain(0, 0.55, [[x - nx * 1.4, z - nz * 1.4], [x + nx * 1.4, z + nz * 1.4]]);
  });
}
const crossed = paving.like(3);
for (const { line } of crossings) crossed.line(line, 1.4);
const junction = paving.like(3);
for (const [k, a] of street.entries()) for (const b of street.slice(k + 1)) if (a.name !== b.name) for (const p of [a.line[0], a.line.at(-1)!]) if (near(b.line, p[0], p[1]).away < 1) junction.line([p, [p[0] + 0.01, p[1]]], 7);
const free = (x: number, z: number) => inHill(x, z, -4) && crossed.sample(x, z) > 0.6 && junction.sample(x, z) > 0 && kerbed.sample(x, z) < -1;
const lineOf = (kind: number, wide: number, line: Line, on: number, off: number) => along(line, on, off, (part) => { if (part.every(([x, z]) => free(x, z))) chain(kind, wide, part); });
const shifted = (line: Line, by: number): Line => line.map(([x, z], i) => {
  const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [x - ((b[1] - a[1]) / l) * by, z + ((b[0] - a[0]) / l) * by];
});
for (const { line, name, tags } of street) {
  if (/Broadway/.test(name)) {
    // Each way has its own line on the map: dashes between lanes and a yellow line on the left.
    lineOf(0, 0.12, line, 3, 6);
    lineOf(1, 0.12, shifted(line, -5.6), 1.5, 0);
  } else if (/University|College|13th/.test(name) && tags.oneway !== "yes") for (const by of [-0.11, 0.11]) lineOf(1, 0.1, shifted(line, by), 1.5, 0);
}
// A bar across the lane at each stop sign.
const signs: number[][] = [];
for (const { x, z, tags } of nodes.values()) {
  if (tags.highway !== "stop" || !inHill(x, z, -4)) continue;
  const road = street.map((r) => ({ ...r, ...near(r.line, x, z) })).sort((a, b) => a.away - b.away)[0];
  const i = road.line.findIndex((p, k) => k > 0 && near([road.line[k - 1], p], x, z).away < road.away + 0.01);
  const [a, b] = [road.line[i - 1], road.line[i]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let [dx, dz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  if (tags.direction === "backward") [dx, dz] = [-dx, -dz];
  const side = tags.direction || road.tags.oneway !== "yes" ? 0 : -1;
  const [rx, rz] = [-dz, dx];
  chain(0, 0.5, [[x + rx * side * (road.half - 1), z + rz * side * (road.half - 1)], [x + rx * (road.half - 0.8), z + rz * (road.half - 0.8)]]);
  signs.push([cm(x + rx * (road.half + 0.7)), cm(z + rz * (road.half + 0.7)), Math.round((Math.atan2(-dx, dz) * 180) / Math.PI)]);
}

// ---- What stands along the streets ----------------------------------------------------
/** GUESS: which bays are taken, and where the lamps and the poles of the alleys stand. */
const cars: number[][] = [],
  lamps: number[][] = [],
  poles: number[][] = [];
/** Points along a line, with its direction. */
const paced = (line: Line, step: number, start: number, visit: (x: number, z: number, dx: number, dz: number) => void) => {
  let left = start;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dz] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    for (; left <= long; left += step) visit(a[0] + dx * left, a[1] + dz * left, dx, dz);
    left -= long;
  }
};
/** The kerb in front of the house stays free, so that it can be seen from the street. */
const kept = (x: number, z: number) => x > -712 && x < -676 && z < -84 && z > -96;
const onLine = (x: number, z: number) => crossed.sample(x, z) > 1.2 && junction.sample(x, z) > 1.5 && drive.sample(x, z) > 1.2;
for (const { line, half, name, tags } of street) {
  if (!name || /Broadway|University/.test(name) || half < 3.6) continue;
  for (const side of [-1, 1]) {
    paced(line, 6.2, 5, (x, z, dx, dz) => {
      const [cx, cz] = [x - dz * side * (half - 1.12), z + dx * side * (half - 1.12)];
      const ends = [-2.6, 0, 2.6].map((t) => [cx + dx * t, cz + dz * t]);
      if (!inHill(cx, cz, -8) || kept(cx, cz) || chance(cx, cz, 21) > 0.64) return;
      if (!ends.every(([a, b]) => onLine(a, b) && Math.abs(kerbed.sample(a, b) + 1.12) < 0.3)) return;
      const back = tags.oneway !== "yes" && side < 0;
      cars.push([cm(cx), cm(cz), Math.round((Math.atan2(back ? -dx : dx, back ? -dz : dz) * 180) / Math.PI), Math.floor(chance(cx, cz, 22) * 1000)]);
    });
  }
  paced(line, 7, 4, (x, z, dx, dz) => {
    const side = 1;
    const [px, pz] = [x - dz * side * (half + 0.75), z + dx * side * (half + 0.75)];
    if (!inHill(px, pz, -8) || lamps.some(([a, b]) => Math.hypot(a / 100 - px, b / 100 - pz) < 34) || walk.sample(px, pz) < 0.25 || drive.sample(px, pz) < 0.6 || kerbed.sample(px, pz) < 0.4) return;
    if (trees.some((t) => t.height > 3 && Math.hypot(t.x - px, t.z - pz) < 2.2)) return;
    lamps.push([cm(px), cm(pz), Math.round((Math.atan2(-dx * side, dz * side) * 180) / Math.PI)]);
  });
}
for (const { line, tags } of lanes) {
  if (tags.service !== "alley") continue;
  paced(line, 6, 3, (x, z, dx, dz) => {
    const [px, pz] = [x - dz * 2.9, z + dx * 2.9];
    if (!inHill(px, pz, -8) || px > HILL_EDGE || poles.some(([a, b]) => Math.hypot(a / 100 - px, b / 100 - pz) < 33) || wall.sample(px, pz) < 0.7 || paving.sample(px, pz) < 0.35) return;
    poles.push([cm(px), cm(pz), Math.abs(dx) > Math.abs(dz) ? 0 : 1]);
  });
}

// ---- Pictures and lists ------------------------------------------------------------
const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
const code = (d: number, per: number) => byte(128 - d * per);
{
  // On top the edges with two pixels a metre, below them tone, gutters and shade with one.
  const [w, h, gap] = [W, H, 8];
  const rgb = new Uint8Array(w * (h + gap + depth) * 3);
  for (let i = 0; i < w * h; i++) {
    rgb[i * 3] = code(paving.at[i], 100);
    rgb[i * 3 + 1] = code(walk.at[i], 100);
    rgb[i * 3 + 2] = code(bed.at[i], 100);
  }
  const shade = new Float32Array(width * depth).fill(1);
  for (const { x, z, crown } of [...trees, ...standing]) {
    const r = crown * 1.28;
    for (let j = Math.max(0, Math.floor(z - r - box.z0)); j <= Math.min(depth - 1, z + r - box.z0); j++)
      for (let i = Math.max(0, Math.floor(x - r - box.x0)); i <= Math.min(width - 1, x + r - box.x0); i++) {
        const t = Math.hypot(i + 0.5 + box.x0 - x, j + 0.5 + box.z0 - z) / r;
        if (t < 1) shade[j * width + i] *= t < 0.19 ? 0.22 + (t / 0.19) * 0.43 : 0.65 + ((t - 0.19) / 0.81) * 0.35;
      }
  }
  for (let j = 0; j < depth; j++)
    for (let i = 0; i < width; i++) {
      const [x, z] = [box.x0 + i + 0.5, box.z0 + j + 0.5];
      const k = ((j + h + gap) * w + i) * 3;
      // GUESS: Pleasant Street and the alleys are older and greyer than the avenues.
      const [px, pz] = [Math.floor(x / 23), Math.floor(z / 23)];
      const road = 0.17 + chance(px, pz, 11) * 0.02 + (lane.sample(x, z) < 0.2 ? 0.03 : 0);
      const tone = Math.max(paving.sample(x, z) < 0.6 ? road : 0, paving.sample(x, z) >= 0.6 ? 0.6 + chance(px, pz, 12) * 0.12 : 0);
      rgb[k] = byte(tone * 255);
      // The painting of campus has no gutters here, so they fade out toward it.
      rgb[k + 1] = kerbed.sample(x, z) < 0.6 && x < box.x1 - 3 ? 255 : 0;
      rgb[k + 2] = byte(Math.round((shade[j * width + i] * (wall.sample(x, z) < 2 ? 0.8 + 0.1 * Math.max(0, wall.sample(x, z)) : 1) * 255) / 9) * 9);
    }
  const file = png(rgb, w, h + gap + depth);
  writeFileSync(new URL("tex/ground.png", out), file);
  console.log("ground.png", w, "x", h + gap + depth, Math.round(file.length / 1024), "KB");
  if (process.argv[3]) {
    // A plain picture of the same, for the eye.
    const view = new Uint8Array(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      const [x, z] = at(i);
      const c = wall.at[i] < 0 ? [150, 90, 70] : play.at[i] < 0 ? [70, 70, 90] : paving.at[i] < 0 ? [70, 70, 72] : walk.at[i] < 0 ? [205, 200, 190] : bed.at[i] < 0 ? [95, 65, 45] : [96, 128, 62];
      const s = shade[Math.floor(z - box.z0) * width + Math.floor(x - box.x0)];
      for (let n = 0; n < 3; n++) view[i * 3 + n] = c[n] * (0.4 + 0.6 * s);
    }
    writeFileSync(process.argv[3], png(view, w, h));
  }
}
function runs(value: (i: number) => number) {
  const bytes: number[] = [];
  let last = value(0),
    n = 0;
  const put = () => {
    for (let v = last + 3 * n; ; v = Math.floor(v / 128)) {
      if (v < 128) return bytes.push(v);
      bytes.push((v % 128) + 128);
    }
  };
  for (let i = 0; i < W * H; i++) {
    const v = value(i);
    if (v !== last) put(), (last = v), (n = 0);
    n++;
  }
  put();
  return Buffer.from(bytes).toString("base64");
}
const save = (name: string, value: unknown) => {
  const text = JSON.stringify(value) + "\n";
  writeFileSync(new URL(name, out), text);
  console.log(name, Math.round(text.length / 1024), "KB");
};
const dm = (v: number) => Math.round(v * 10);
save("land.json", baked);
save("marks.json", { about: "Baked by scripts/ground/hill.ts, in the form of src/ground/marks.json.", kerbs, stripes });
save("turf.json", { x: box.x0, z: box.z0, step: STEP, w: W, h: H, runs: runs((i) => (Math.min(paving.at[i], walk.at[i], bed.at[i], play.at[i], wall.at[i]) < 0.04 ? 0 : 1)) });
save("map.json", {
  about: "Baked by scripts/ground/hill.ts. Houses: outline and door in centimetres, way the door looks in degrees, storeys. Trees: x, z, height and crown in decimetres, and kind. Signs, cars, lamps: place in centimetres and the way they look. Cars have a number that picks kind and colour. Poles: place, and 1 where the alley runs north.",
  houses: houses.map(({ ring, levels, door, faces, shop }) => ({ ring: simplify([...ring, ring[0]], 0.2).slice(0, -1).flatMap(([x, z]) => [cm(x), cm(z)]), levels, ...(door && { door: door.map(cm), faces: Math.round((faces! * 180) / Math.PI) }), ...(shop && { shop: 1 }) })),
  trees: trees.flatMap(({ x, z, height: top, crown, kind }) => [dm(x), dm(z), dm(top), dm(crown), kind]),
  // Kind (0 street, 1 lane, 2 walk, 3 crossing), width, then the line, for the map, the walking routes and the rides.
  ways: [...roads, ...paths.map(({ line, half }) => ({ line, half, kind: "walk" as const }))]
    .filter(({ line }) => line.some(([x, z]) => inHill(x, z) && x < HILL_EDGE))
    .map(({ line, half, kind }) => [["street", "lane", "walk", "crossing"].indexOf(kind), cm(half * 2), ...line.flatMap(([x, z]) => [cm(x), cm(z)])]),
  signs,
  cars,
  lamps,
  poles,
});
say(kerbs.length, "kerbs,", Math.round(stones), "m;", stripes.length, "stripes;", signs.length, "stop signs;", cars.length, "cars;", lamps.length, "lamps;", poles.length, "poles");
