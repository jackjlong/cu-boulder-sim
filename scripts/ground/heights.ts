// Bakes the ground heights of the whole map into src/ground/heights.json. Takes about 20 seconds.
//   node --experimental-strip-types scripts/ground/heights.ts
// Inside x -420 to 1000 and z -330 to 950 they are the laser scan of May 2020. Farther out they are the 24 m grid of
// the districts, bent to meet the scan. Run it again when a site changes how it digs or levels the ground.
import { writeFileSync } from "node:fs";
import { encode, decode } from "../../src/ground/tin.ts";
import { leedsPatch } from "../../src/leedsGround.ts";
import { coreBuildings } from "../../src/worlds/boulder/main-campus/core/footprints.ts";
import { campusSites, gradedGround } from "../../src/sites.ts";
import { sites as districtSites } from "../../src/districts.ts";
import { inRing, json, lengthOf, nearLine, readScan, sample, ways, type Line } from "./land.ts";
import { mend } from "./mend.ts";

const shape = { x0: -640, z0: -1216, tile: 128, columns: 28, rows: 24, least: 3, unit: 0.005 };
const wide = shape.tile * shape.columns + 1,
  deep = shape.tile * shape.rows + 1;
const spot = (x: number, z: number) => (z - shape.z0) * wide + (x - shape.x0);
const ease = (t: number) => t * t * (3 - 2 * t);

const scan = readScan();
const roads = ways();
const edge = { w: scan.x0 + 1, n: scan.z0 + 1, e: scan.x0 + scan.columns - 2, s: scan.z0 + scan.rows - 2 };

// ---- The scan itself -------------------------------------------------------
mend(scan, roads);
{
  // Small bumps are noise of a few centimetres. Steps, kerbs and banks stay.
  const { columns: w, rows: h, heights } = scan;
  const from = heights.slice();
  const weight = [0.06, 0.24, 0.4, 0.24, 0.06];
  for (let r = 2; r < h - 2; r++)
    for (let c = 2; c < w - 2; c++) {
      let sum = 0;
      for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) sum += from[(r + j - 2) * w + c + i - 2] * weight[i] * weight[j];
      const k = r * w + c;
      const off = Math.abs(sum - from[k]);
      heights[k] = from[k] + (sum - from[k]) * (1 - ease(Math.min(1, Math.max(0, (off - 0.05) / 0.07))));
    }
}
const measured = sample(scan);

// ---- The land outside ------------------------------------------------------
const far = json("districts/heights.json") as number[][];
/** Decimetres on a 24 m grid from (-576, -1176). */
const outside = (x: number, z: number) => {
  const u = Math.max(0, Math.min(far[0].length - 1.001, (x + 576) / 24)),
    v = Math.max(0, Math.min(far.length - 1.001, (z + 1176) / 24));
  const i = Math.floor(u),
    j = Math.floor(v);
  const row = (k: number) => far[k][i] * (1 - u + i) + far[k][i + 1] * (u - i);
  return (row(j) * (1 - v + j) + row(j + 1) * (v - j)) * 0.1;
};
const BLEND = 170;
const land = (x: number, z: number) => {
  const a = Math.min(edge.e, Math.max(edge.w, x)),
    b = Math.min(edge.s, Math.max(edge.n, z));
  const away = Math.hypot(x - a, z - b);
  if (!away) return measured(x, z);
  if (away > BLEND) return outside(x, z);
  // The difference along the edge, averaged over more of it the farther out we are.
  let miss = 0;
  for (let k = -3; k <= 3; k++) {
    const p = Math.min(edge.e, Math.max(edge.w, a + (x === a ? k * away * 0.25 : 0))),
      q = Math.min(edge.s, Math.max(edge.n, b + (z === b ? k * away * 0.25 : 0)));
    miss += (measured(p, q) - outside(p, q)) / 7;
  }
  return outside(x, z) + miss * (1 - ease(away / BLEND));
};

const height = new Float32Array(wide * deep);
for (let z = shape.z0, k = 0; z < shape.z0 + deep; z++) for (let x = shape.x0; x < shape.x0 + wide; x++, k++) height[k] = land(x, z);

// ---- How close the net must stay to it ------------------------------------
/** Metres of error allowed at each point. */
const slack = new Float32Array(wide * deep).fill(0.3);
const rough = (x: number, z: number) => (z < -235 && x < 500) || x < -330 || (x < z - 560 && z > 400) || (x > 610 && z < 30) || z > 820;
for (let z = edge.n; z <= edge.s; z++) for (let x = edge.w; x <= edge.e; x++) slack[spot(x, z)] = rough(x, z) ? 0.16 : 0.07;
const tighten = (x: number, z: number, to: number) => {
  if (x <= edge.w || z <= edge.n || x >= edge.e || z >= edge.s) return;
  const k = spot(x, z);
  slack[k] = Math.min(slack[k], to);
};
for (const { line, width, kind } of roads) nearLine(line, width / 2 + 1.5, (x, z) => tighten(x, z, kind === "street" ? 0.045 : 0.04));
const outlines: Line[] = [...coreBuildings.map(({ ring }) => ring as unknown as Line), ...districtSites.map(({ ring }) => ring)];
for (const ring of outlines) {
  nearLine([...ring, ring[0]], 6, (x, z) => tighten(x, z, rough(x, z) ? 0.1 : 0.035));
}
// Nobody sees the ground deep under a building.
for (const ring of outlines) {
  const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
  for (let z = Math.ceil(Math.min(...zs)); z < Math.max(...zs); z++)
    for (let x = Math.ceil(Math.min(...xs)); x < Math.max(...xs); x++)
      if (slack[spot(x, z)] > 0.04 && inRing(ring, x, z)) slack[spot(x, z)] = 0.5;
}

// The sites dig and level afterwards, in the game. The net has to be fine where they do.
const graded = gradedGround((x, z) => {
  if (x === Math.floor(x) && z === Math.floor(z)) return height[spot(x, z)] ?? land(x, z);
  return land(x, z);
}, campusSites.filter(({ name }) => !/Leeds/.test(name)));
const final = height.slice();
for (let z = edge.n; z <= edge.s; z++) for (let x = edge.w; x <= edge.e; x++) final[spot(x, z)] = graded(x, z);

const strain = new Float32Array(wide * deep);
for (let reach = shape.tile / 2; reach >= 1; reach /= 2) {
  // Middles of diagonals: both coordinates are odd multiples of `reach`. Then the middles of straight sides.
  for (let z = 0; z < deep; z += reach)
    for (let x = 0; x < wide; x += reach) {
      const [i, j] = [x / reach, z / reach];
      const k = z * wide + x;
      let guess: number;
      if (i & 1 && j & 1) {
        // The long side runs through the middle of the next larger square. A whole tile is cut from south-west to north-east.
        const down = reach < shape.tile / 2 && ((i >> 1) & 1) === ((j >> 1) & 1);
        const [p, q] = down ? [k - reach * wide - reach, k + reach * wide + reach] : [k - reach * wide + reach, k + reach * wide - reach];
        guess = (final[p] + final[q]) / 2;
      } else if (i & 1) guess = (final[k - reach] + final[k + reach]) / 2;
      else if (j & 1) guess = (final[k - reach * wide] + final[k + reach * wide]) / 2;
      else continue;
      strain[k] = Math.abs(final[k] - guess) / slack[k];
    }
}
// The finer ground at Leeds is let into this one, so its edge must be made of whole-metre sides.
const { x0, z0, x1, z1 } = leedsPatch;
for (let x = x0; x <= x1; x++) for (const z of [z0, z1]) strain[spot(x, z)] = Infinity;
for (let z = z0; z <= z1; z++) for (const x of [x0, x1]) strain[spot(x, z)] = Infinity;
for (let z = z0 + 1; z < z1; z++) for (let x = x0 + 1; x < x1; x++) strain[spot(x, z)] = 0;

const baked = encode(shape, height, strain);
const file = new URL("../../src/ground/heights.json", import.meta.url);
writeFileSync(file, JSON.stringify(baked) + "\n");

// ---- What came out ---------------------------------------------------------
const tin = decode(baked);
const read = tin.read(tin.heights);
const after = new Float32Array(tin.heights.length);
for (let i = 0; i < after.length; i++) {
  const [x, z] = [tin.places[i * 2], tin.places[i * 2 + 1]];
  after[i] = final[spot(x, z)];
}
const drawn = tin.read(after);
const report = (name: string, a: (x: number, z: number) => number, b: (x: number, z: number) => number, keep = (_x: number, _z: number) => true) => {
  const off: number[] = [];
  for (let z = edge.n; z <= edge.s; z += 1) for (let x = edge.w; x <= edge.e; x += 1) if (keep(x, z)) off.push(Math.abs(a(x, z) - b(x, z)));
  off.sort((p, q) => p - q);
  const at = (t: number) => off[Math.min(off.length - 1, Math.floor(off.length * t))].toFixed(3);
  console.log(`${name}: median ${at(0.5)}, 95% ${at(0.95)}, 99% ${at(0.99)}, most ${at(1)}`);
};
const raw = sample(readScan());
const seen = (x: number, z: number) => !scan.filled[(z - scan.z0) * scan.columns + x - scan.x0] && !(x > x0 && z > z0 && x < x1 && z < z1);
console.log(`${tin.index.length / 3} triangles, ${tin.heights.length} corners, ${tin.ends.length} blocks, ${Math.round((baked.cuts.length + baked.steps.length) / 1024)} KB`);
report("net against the scan as measured, open ground", read, raw, seen);
report("net against the scan where nobody goes under", read, measured, seen);
report("after the sites have dug", drawn, (x, z) => final[spot(x, z)], seen);
void lengthOf;
