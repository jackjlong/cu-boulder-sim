import assert from "node:assert/strict";
import { test } from "node:test";
import { Box3, Mesh, Vector3 } from "three";
import { layLand, measured } from "./ground/land.ts";
import { campusSites, gradedGround } from "./sites.ts";
import { campusWorld } from "./testWorld.ts";
import { createShore, shrubSpots, waterSheet, waterline } from "./varsityShore.ts";
import { bridgeAcross, bridgeAlong, bridgePoint, copingTop, damLine, damOffset, deck, lakeWalk, shoreDistance, waterLevel } from "./varsitySite.ts";
import { RUN, advance } from "./motion.ts";

const ground = layLand(gradedGround(measured, campusSites)).elevationAt;
const chains = waterline(ground);
const shore = createShore(ground);
const part = (name: string) => shore.children.filter((child): child is Mesh => child instanceof Mesh && child.name === name);
const triangles = (mesh: Mesh) => (mesh.geometry.index ?? mesh.geometry.attributes.position).count / 3;

test("the shore follows the drawn ground at water level, all the way round", () => {
  const points = chains.flat();
  assert(points.length * 0.55 > 180, `only ${points.length} points`);
  for (const { x, z, nx, nz } of points) {
    assert(Math.abs(ground(x, z) - waterLevel) < 0.12, `${x}, ${z} is at ${ground(x, z)}`);
    assert(Math.abs(Math.hypot(nx, nz) - 1) < 1e-6);
  }
  for (const bank of ["wall", "iris", "shrubs", "bridge", "mixed"]) assert(points.some((p) => p.bank === bank), bank);
});

test("the north bank goes down as gently as the measured one", () => {
  const fall = (at: (x: number, z: number) => number, x: number) => {
    let most = 0;
    for (let z = -156; z < -146; z += 0.25) most = Math.max(most, Math.abs(at(x, z + 0.5) - at(x, z)) / 0.5);
    return most;
  };
  for (let x = -297; x <= -241; x += 4) assert(fall(ground, x) < fall(measured, x) + 0.35, `${fall(ground, x)} at ${x}, measured ${fall(measured, x)}`);
});

test("the water sheet covers every wet place inside the lake", () => {
  const centre = { x: -295, z: -115 };
  const sheet = waterSheet(ground, centre);
  const { position, lakeDepth: depth } = sheet.attributes;
  const cells = new Set<string>();
  const index = sheet.index!;
  for (let i = 0; i < index.count; i += 6) {
    const xs = [0, 1, 2].map((k) => position.getX(index.getX(i + k)) + centre.x);
    const zs = [0, 1, 2].map((k) => position.getZ(index.getX(i + k)) + centre.z);
    cells.add(Math.min(...xs) + "," + Math.min(...zs));
    const [a, b, c] = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(position, index.getX(i + k)));
    assert(b.sub(a).cross(c.sub(a)).y > 0, "a cell faces down");
  }
  for (let x = -343.75; x < -246; x += 0.5)
    for (let z = -153.75; z < -78; z += 0.5)
      if (shoreDistance(x, z) < 2.5 && ground(x, z) < waterLevel) assert(cells.has(Math.floor(x) + "," + Math.floor(z)), `dry hole at ${x}, ${z}`);
  assert(Array.from(depth.array).every((d) => d >= 0 && Number.isFinite(d)));
});

test("soil lies on the bank without lawn showing through", () => {
  const [soil] = part("varsity-soil");
  const { position } = soil.geometry.attributes, index = soil.geometry.index!;
  const v = [new Vector3(), new Vector3(), new Vector3()];
  let through = 0;
  for (let i = 0; i < index.count; i += 3) {
    v.forEach((p, k) => p.fromBufferAttribute(position, index.getX(i + k)));
    const mid = v[0].clone().add(v[1]).add(v[2]).divideScalar(3);
    const gap = mid.y - ground(mid.x, mid.z);
    assert(gap < 0.3, `soil hangs ${gap} over the bank`);
    if (gap < 0 && mid.y > waterLevel) through++;
  }
  assert(through / (index.count / 3) < 0.02, `${through} of ${index.count / 3}`);
});

test("feet stand on the north coping, and the bridge is as before", () => {
  const walk = lakeWalk(ground);
  const [a, b] = damLine[0], [u, v] = damLine[1];
  const mid = { x: (a + u) / 2, z: (b + v) / 2 };
  assert(damOffset(mid.x, mid.z - 0.5)! > 0.4 && damOffset(mid.x, mid.z + 0.5)! < -0.4);
  assert.equal(walk(mid.x, mid.z - 0.4), copingTop);
  assert.equal(walk(mid.x, mid.z - 1.1), ground(mid.x, mid.z - 1.1));
  for (let t = 0.02; t < 1; t += 0.02) {
    const x = a + (u - a) * t, z = b + (v - b) * t - 0.66;
    assert(Math.abs(copingTop - ground(x, z)) < 0.3, `step of ${copingTop - ground(x, z)} at ${x}`);
  }
  // The drawn slabs lie where the feet do.
  const { position } = part("varsity-coping")[0].geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const d = damOffset(position.getX(i), position.getZ(i));
    if (d !== null) assert(d > -0.25 && d < 0.65, `slab corner ${d} from the line`);
    assert(position.getY(i) <= copingTop + 1e-6);
  }
  const middle = bridgePoint(0, 0);
  assert.equal(walk(middle.x, middle.z), deck(0));
  // From the lawn straight at the lake: the walker stops on the coping, dry.
  const p = { x: mid.x, z: mid.z - 3 };
  advance(p, { x: 0, z: RUN }, { x: 0, z: RUN }, 2, campusWorld);
  assert(shoreDistance(p.x, p.z) > 0.25, `${shoreDistance(p.x, p.z)}`);
  assert.equal(walk(p.x, p.z), copingTop);
});

test("shrubs keep off walks, the deck and the arches, and plants keep out of the ducks' circle", () => {
  const spots = shrubSpots(chains, ground);
  assert(spots.length > 14 && spots.length < 60, `${spots.length} shrubs`);
  for (const { x, z, r } of spots) {
    assert(Math.abs(bridgeAcross(x, z)) > 2.4 + r || Math.abs(bridgeAlong(x, z)) >= 16);
    for (const line of campusWorld.walks)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1], [u, v] = line[i];
        const t = Math.max(0, Math.min(1, ((x - a) * (u - a) + (z - b) * (v - b)) / ((u - a) ** 2 + (v - b) ** 2 || 1)));
        const gap = Math.hypot(x - a - (u - a) * t, z - b - (v - b) * t);
        assert(gap > r + 0.9, `shrub at ${x}, ${z} is ${gap} from a walk`);
      }
  }
  for (const mesh of [...part("varsity-reeds"), ...part("varsity-shrubs"), ...part("varsity-rocks")]) {
    const { position } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < waterLevel) continue;
      const u = bridgeAlong(position.getX(i), position.getZ(i)), v = bridgeAcross(position.getX(i), position.getZ(i)) + 8;
      assert((u / 6.9) ** 2 + (v / 4.3) ** 2 > 1, `${mesh.name} at ${u}, ${v} is in the ducks' way`);
    }
  }
});

test("the shore stays small and has no broken numbers", () => {
  const meshes = shore.children as Mesh[];
  const total = meshes.reduce((sum, mesh) => sum + triangles(mesh), 0);
  assert(total < 45000, `${total} triangles`);
  assert(meshes.length <= 6);
  for (const mesh of meshes) {
    for (const attribute of Object.values(mesh.geometry.attributes)) assert(Array.from(attribute.array).every(Number.isFinite), mesh.name);
    const box = new Box3().setFromObject(mesh);
    assert(box.min.y > -1.6 && box.max.y < 5, `${mesh.name} from ${box.min.y} to ${box.max.y}`);
  }
});
