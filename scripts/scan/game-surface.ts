// Draws the game's own buildings straight down into a half-metre height raster, so
// they can be compared with the laser scan. No browser needed.
// node --experimental-strip-types scripts/scan/game-surface.ts <output folder>
import { readFileSync, writeFileSync } from "node:fs";
import { Group, InstancedMesh, Matrix4, Mesh, Vector3, type Object3D } from "three";
import { createArts } from "../../src/arts.ts";
import { createDalWard } from "../../src/dalWard.ts";
import { createEngineering } from "../../src/engineering.ts";
import { gradeEngineering } from "../../src/engineeringCourt.ts";
import { createEventsCenter } from "../../src/eventsCenter.ts";
import { createFiske } from "../../src/fiske.ts";
import { createFolsom, gradeFolsom } from "../../src/folsom.ts";
import { createHistoric } from "../../src/historic.ts";
import { createKittredge } from "../../src/kittredge.ts";
import { createLeeds, createLeedsGrounds } from "../../src/leeds/index.ts";
import { gradeLeeds } from "../../src/leedsGround.ts";
import { createNorth } from "../../src/north.ts";
import { oldMainDetails } from "../../src/oldMain.ts";
import { eastSkyline } from "../../src/perimeter.ts";
import { createSewall } from "../../src/sewall.ts";
import { createSouth } from "../../src/south.ts";
import { continuousHeight, interpolateCells } from "../../src/terrain.ts";
import { withBlankCanvas } from "../../src/testWorld.ts";
import { createUmc } from "../../src/umc.ts";
import { createVarsity } from "../../src/varsity.ts";
import { createWolfLaw } from "../../src/wolfLaw.ts";
import { createCoreBuildings } from "../../src/worlds/boulder/main-campus/core/buildings.ts";

// Lettering and carved panels draw on canvases, which Node lacks. Only shapes matter here.
const nothing: unknown = new Proxy(function () {}, { get: () => nothing, apply: () => nothing, construct: () => nothing as object });
Object.assign(globalThis, { Path2D: nothing });

const out = process.argv[2];
const step = 0.5,
  left = -450,
  top = -360,
  columns = 2961,
  rows = 2681;

// The same 12 m averages as buildElevation in src/campus.ts, which does not export it.
const grounds = new URL("../../data/processed/boulder/main-campus/grounds/", import.meta.url);
const cells = new Map<string, number[]>();
for (const [name, line] of [["roads.geojson", true], ["greens.geojson", false]] as const) {
  for (const { geometry } of JSON.parse(readFileSync(new URL(name, grounds), "utf8")).features) {
    for (const [x, z, y] of line ? geometry.coordinates : geometry.coordinates[0]) {
      const key = `${Math.floor(x / 12)},${Math.floor(z / 12)}`;
      const slot = cells.get(key) ?? [0, 0];
      cells.set(key, [slot[0] + y, slot[1] + 1]);
    }
  }
}
const mean = new Map([...cells].map(([key, [sum, n]]) => [key, sum / n]));
const base = continuousHeight(interpolateCells(mean, 12), 12);

const heights = new Float32Array(columns * rows).fill(NaN);
const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
function draw(mesh: Mesh, matrix: Matrix4) {
  const { position } = mesh.geometry.attributes;
  const { index } = mesh.geometry;
  const n = index ? index.count : position.count;
  const get = (v: Vector3, i: number) => v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(matrix);
  for (let i = 0; i + 2 < n; i += 3) {
    get(a, i);
    get(b, i + 1);
    get(c, i + 2);
    const area = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
    if (Math.abs(area) < 1e-6) continue;
    const c0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - left) / step)),
      c1 = Math.min(columns - 1, Math.floor((Math.max(a.x, b.x, c.x) - left) / step)),
      r0 = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - top) / step)),
      r1 = Math.min(rows - 1, Math.floor((Math.max(a.z, b.z, c.z) - top) / step));
    for (let r = r0; r <= r1; r++)
      for (let q = c0; q <= c1; q++) {
        const x = left + q * step,
          z = top + r * step;
        const u = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / area,
          v = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / area;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const y = a.y + u * (b.y - a.y) + v * (c.y - a.y),
          k = r * columns + q;
        if (!(heights[k] >= y)) heights[k] = y;
      }
  }
}
function drawAll(root: Object3D) {
  root.updateMatrixWorld(true);
  const one = new Matrix4();
  root.traverse((child) => {
    if (!(child instanceof Mesh) || !child.geometry.attributes.position) return;
    if (!(child instanceof InstancedMesh)) return draw(child, child.matrixWorld);
    for (let i = 0; i < child.count; i++) {
      child.getMatrixAt(i, one);
      draw(child, one.premultiply(child.matrixWorld));
    }
  });
}

withBlankCanvas(() => {
  const lake = createVarsity(gradeLeeds(gradeEngineering(gradeFolsom(base))));
  const at = lake.terrain;
  const ground = new Float32Array(columns * rows);
  for (let r = 0, k = 0; r < rows; r++) for (let q = 0; q < columns; q++) ground[k++] = at(left + q * step, top + r * step);
  writeFileSync(out + "/game-ground.f32", ground);
  const buildings = createCoreBuildings(at);
  lake.finish(buildings);
  const landmarks: Record<string, () => Object3D> = {
    arts: () => createArts(at, buildings),
    historic: () => createHistoric(at, buildings),
    north: () => createNorth(at, buildings),
    south: () => createSouth(at, buildings),
    sewall: () => createSewall(at, buildings),
    folsom: () => createFolsom(at, buildings),
    leeds: () => createLeeds(),
    leedsGrounds: () => createLeedsGrounds(at).group,
    engineering: () => createEngineering(at, buildings),
    dalWard: () => createDalWard(buildings),
    eventsCenter: () => createEventsCenter(at, buildings),
    fiske: () => createFiske(at, buildings),
    kittredge: () => createKittredge(at, buildings),
    wolfLaw: () => createWolfLaw(at, buildings),
    umc: () => createUmc(buildings, at).group,
    oldMain: () => oldMainDetails(at).group,
    skyline: () => eastSkyline(at),
  };
  const parts: Object3D[] = [buildings];
  for (const [name, build] of Object.entries(landmarks)) {
    try {
      parts.push(build());
    } catch (error) {
      console.error("could not build", name, (error as Error).message);
      process.exitCode = 1;
    }
  }
  // Builders may hang their work on the shared group or return their own.
  const seen = new Set<Object3D>();
  for (const part of parts) {
    let root = part;
    while (root.parent) root = root.parent;
    if (seen.has(root)) continue;
    seen.add(root);
    drawAll(root);
  }
});
writeFileSync(out + "/game-top.f32", heights);
console.log("cells drawn", heights.reduce((n, y) => n + (y === y ? 1 : 0), 0));
