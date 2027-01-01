import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Texture } from "three";
import { decodeGround } from "../../scripts/scan/ground.ts";
import { halls } from "../halls.ts";
import { inside } from "../kit/plan.ts";
import { hallOutlines, type HallSite } from "../kit/site.ts";
import { leedsPatch } from "../leedsGround.ts";
import { gradedGround } from "../sites.ts";
import { leedsSurface } from "../terrain.ts";
import { landGeometry, layLand, measured } from "./land.ts";
import { flights } from "./walls.ts";

const graded = gradedGround(measured);
const land = layLand(graded);
const folder = new URL("../../data/processed/boulder/main-campus/scan/", import.meta.url);
const open = (name: string) => {
  const raw = gunzipSync(readFileSync(new URL(name, folder)));
  return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
};
const grid = JSON.parse(readFileSync(new URL("ground.json", folder), "utf8")).grids[0];
const scan = decodeGround(open(grid.file), grid);
const unseen = new Uint8Array(open(grid.filled));
const seen = (x: number, z: number) => {
  const k = (z - grid.z0) * grid.columns + x - grid.x0;
  return !((unseen[k >> 3] >> (7 - (k & 7))) & 1);
};
const inLeeds = (x: number, z: number) => x > leedsPatch.x0 && z > leedsPatch.z0 && x < leedsPatch.x1 && z < leedsPatch.z1;

test("the ground of Main Campus is the laser scan", () => {
  const off: number[] = [];
  for (let z = -300; z < 930; z += 7)
    for (let x = -400; x < 980; x += 7) if (seen(x, z) && !inLeeds(x, z)) off.push(Math.abs(measured(x, z) - scan(x, z)));
  off.sort((a, b) => a - b);
  assert(off[off.length >> 1] < 0.03, "median " + off[off.length >> 1]);
  assert(off[Math.floor(off.length * 0.99)] < 0.2, "worst 1 percent " + off[Math.floor(off.length * 0.99)]);
});

test("the walker stands on the drawn triangles", () => {
  const geometry = landGeometry(land);
  const { array } = geometry.getAttribute("position");
  const index = geometry.getIndex()!.array;
  assert(array.every(Number.isFinite));
  const rim = land.heights.length;
  for (let t = 0; t < index.length; t += 3 * 11) {
    const corners = [index[t], index[t + 1], index[t + 2]];
    if (corners.some((k) => k >= rim)) continue;
    const mean = (axis: number) => corners.reduce((sum, k) => sum + array[k * 3 + axis], 0) / 3;
    assert(!inLeeds(mean(0), mean(2)), "the land shows through at Leeds");
    assert(Math.abs(mean(1) - land.elevationAt(mean(0), mean(2))) < 1e-4);
  }
  // Every triangle faces up.
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
    const up = (array[b + 2] - array[a + 2]) * (array[c] - array[a]) - (array[b] - array[a]) * (array[c + 2] - array[a + 2]);
    assert(up > 0);
  }
});

test("the ground at Leeds joins the land without a gap", () => {
  const { geometry } = leedsSurface(land.elevationAt);
  const edge = geometry.getAttribute("position");
  const { x0, z0, x1, z1 } = leedsPatch;
  const { widthSegments: w, heightSegments: h } = geometry.parameters;
  for (let i = 0; i < edge.count; i++) {
    const [x, y, z] = [edge.getX(i), edge.getY(i), edge.getZ(i)];
    if (x === x0 || z === z0 || x === x1 || z === z1) assert(Math.abs(y - land.elevationAt(x, z)) < 1e-4);
  }
  for (let k = 0; k < w * h; k += 5) {
    const a = Math.floor(k / w) * (w + 1) + (k % w);
    for (const corners of [[a, a + 1, a + w + 1], [a + 1, a + w + 1, a + w + 2]]) {
      const mean = (get: (i: number) => number) => corners.reduce((sum, i) => sum + get(i), 0) / 3;
      assert(Math.abs(mean((i) => edge.getY(i)) - land.elevationAt(mean((i) => edge.getX(i)), mean((i) => edge.getZ(i)))) < 1e-4);
    }
  }
});

test("the ground has no steps between triangles, tiles or surveys", () => {
  for (const [x0, z0, dx, dz] of [[-640, 12.3, 1, 0], [128.4, -1216, 0, 1], [-420, 940, 1, -0.7], [996, -330, 0.013, 1]])
    for (let s = 0; s < 1400; s += 0.37) {
      const [x, z] = [x0 + dx * s, z0 + dz * s];
      if (inLeeds(x, z)) continue;
      assert(Math.abs(measured(x + 1e-3, z + 1e-3) - measured(x, z)) < 0.012, `a step at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
});

test("the net is fine enough wherever a site digs or levels the ground", () => {
  // If this fails, run scripts/ground/heights.ts again.
  const off: number[] = [];
  for (let z = -330; z < 950; z += 3)
    for (let x = -420; x < 1000; x += 3) {
      const own = graded(x, z);
      if (!inLeeds(x, z) && Math.abs(own - measured(x, z)) > 0.05) off.push(Math.abs(own - land.elevationAt(x, z)));
    }
  const bad = off.filter((d) => d > 0.35).length;
  assert(bad < off.length * 0.02, `${bad} of ${off.length} points are off`);
});

test("the kerb between Baker Hall and Farrand Field does not go up and down", () => {
  for (let x = 220; x <= 250; x++) {
    const bump = land.elevationAt(x, 247) - (land.elevationAt(x - 2, 247) + land.elevationAt(x + 2, 247)) / 2;
    assert(Math.abs(bump) < 0.1, `${bump.toFixed(2)} m at ${x}`);
  }
});

test("the sidewalk of Wardenburg Drive is level where buses stood in the scan", () => {
  for (let x = 228; x <= 274; x++)
    for (const z of [341, 342.5, 344]) {
      const over = land.elevationAt(x, z) - land.elevationAt(x, 348);
      assert(over < 0.2, `${over.toFixed(2)} m over the street at ${x}, ${z}`);
    }
});

test("no walk and no flower bed comes up through the landings of the halls", () => {
  // If this fails, add the landing to src/ground/landings.ts.
  const covered: string[] = [];
  for (const site of halls) {
    // Kittredge Central has lawn between its curved seats, and CASE a bed beside its stairs.
    if (!("plan" in site) || /Kittredge Central|Academic Success/.test(site.name)) continue;
    for (const { ring, height, box: [w, e, n, s] } of hallOutlines((site as HallSite).plan, land.elevationAt).steps) {
      const spots: [x: number, z: number, y: number][] = [];
      for (let x = w + 0.1; x < e; x += 0.2) for (let z = n + 0.1; z < s; z += 0.2) if (inside(ring, x, z)) spots.push([x, z, height(x, z)]);
      const top = Math.max(...spots.map(([, , y]) => y)), level = spots.filter(([, , y]) => y > top - 0.005);
      const share = level.filter(([x, z]) => land.elevationAt(x, z) > top + 0.006).length / level.length;
      if (share > 0.27 && share < 0.999) covered.push(`${site.name} at ${((w + e) / 2).toFixed(1)}, ${((n + s) / 2).toFixed(1)}: ${(share * 100).toFixed(0)} percent`);
    }
  }
  assert.deepEqual(covered, []);
});

test("no grey flight from the scan stands in Macky's red front stair", () => {
  const macky = halls.find(({ name }) => name === "Macky Auditorium") as HallSite, { steps } = hallOutlines(macky.plan, land.elevationAt);
  assert(steps.some(({ ring }) => inside(ring, -162.4, -107.7)), "the red stair has moved");
  assert.deepEqual(flights.filter(([ax, az, bx, bz]) => steps.some(({ ring }) => inside(ring, (ax + bx) / 2, (az + bz) / 2))), []);
});
