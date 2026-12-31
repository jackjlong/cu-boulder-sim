import test from "node:test";
import assert from "node:assert/strict";
import { InstancedMesh, Matrix4, Vector3 } from "three";
import { courtsSite } from "./courts.ts";
import { sites as districtSites } from "./districts.ts";
import { layLand, measured } from "./ground/land.ts";
import { groundShrubs } from "./ground/trees.ts";
import { inside } from "./kit/plan.ts";
import type { HallSite } from "./kit/site.ts";
import { advance } from "./motion.ts";
import { eastSkyline } from "./perimeter.ts";
import { plantCampus, rooted, treeBlocker } from "./planting.ts";
import type { Site } from "./site.ts";
import { buildProps, campusSites, claims, collisionRings, gradedGround, openDoors, walkingSurface } from "./sites.ts";
import { withBlankCanvas } from "./testWorld.ts";
import { buildFacadeBatches } from "./worlds/boulder/main-campus/core/buildings.ts";
import { openRing } from "./worlds/boulder/main-campus/core/facade.ts";
import { coreBuildings } from "./worlds/boulder/main-campus/core/footprints.ts";

const slope = (x: number, z: number) => z * 0.01 - x * 0.018;

test("each claimed footprint is on the map and belongs to one site", () => {
  const known = new Set<string | number>(coreBuildings.flatMap(({ id, name }) => [id, name]));
  for (const { id } of districtSites) known.add(id);
  for (const footprint of claims().keys()) assert(known.has(footprint), `${footprint} is not a mapped building`);
  assert.equal(new Set(campusSites.map(({ name }) => name)).size, campusSites.length, "two sites share a name");
  const twin: Site = { name: "Twin", footprints: ["University Memorial Center"] };
  assert.throws(() => claims([...campusSites, twin]), /both claim/);
});

test("a claimed core building is drawn by its site and by nothing else", () => {
  // A made-up site and no others, so that this holds however many halls have files of their own.
  const { id, name } = coreBuildings[0];
  // Text, because comparing these long lists item by item takes seconds.
  const drawing = (...sites: Site[]) => JSON.stringify(buildFacadeBatches(slope, sites));
  const unclaimed = drawing();
  // A site that draws its own mesh leaves the shared batches alone.
  const without = drawing({ name: "Made up", footprints: [id] });
  assert(without.length < unclaimed.length);
  assert(drawing({ name: "Made up", footprints: [name] }) === without, "a claim by name and one by id differ");
  // A site with a facade draws into the shared batches, once, and gets its own building to do it.
  const drawn: string[] = [];
  const mark = [0, 1, 2].map((i) => ({ x: 98765.5, y: i, z: i * i }));
  const own = drawing({
    name: "Made up",
    footprints: [id],
    facade: (f) => {
      drawn.push(f.building.id);
      assert.deepEqual(f.ring.map(({ x, z }) => [x, z]), openRing(f.building.ring).map(({ x, z }) => [x, z]));
      f.walls.face(mark, { x: 1, y: 0, z: 0 });
    },
  });
  assert.deepEqual(drawn, [id]);
  assert.equal(own.match(/[[,]98765\.5,/g)?.length, 3);
  assert(own.length > without.length && own.length < without.length + 200);
});

test("sites add up: grades, walks, rings and tree openings", () => {
  const box = (x: number) => [0, 1, 2].map((i) => ({ x: x + i, z: i % 2 }));
  const list: Site[] = [
    { name: "a", grade: (base) => (x, z) => base(x, z) - 2, rings: [box(0)], clear: [[0, 4, 0, 4]] },
    {
      name: "b",
      walk: (base) => (x, z) => base(x, z) + 1,
      low: [box(10)],
      high: [box(20)],
      shade: [],
      clearPlanted: [{ x: 10, z: 10, r: 2 }, (x) => x > 100],
    },
  ];
  const ground = gradedGround(() => 5, list);
  assert.equal(ground(0, 0), 3);
  const built = list.map((site) => ({ site }));
  assert.equal(walkingSurface(ground, built)(0, 0), 4);

  const { walker, camera, shade, planting } = collisionRings(built);
  const [wall, low, high] = [list[0].rings![0], list[1].low![0], list[1].high![0]];
  assert(walker.includes(wall) && camera.includes(wall) && shade.includes(wall) && planting.includes(wall));
  assert(walker.includes(low) && !camera.includes(low) && !shade.includes(low));
  assert(camera.includes(high) && !walker.includes(high));

  const blocked = treeBlocker(list);
  const tree = (x: number, z: number, mapped: boolean) => blocked({ x, z, mapped });
  assert(tree(2, 2, true) && !tree(4, 2, false));
  assert(tree(11, 10, false) && !tree(11, 10, true) && !tree(12, 10, false));
  assert(tree(101, 0, false));
});

test("a site with walls of its own replaces the mapped ones", () => {
  const [hall, wing] = [coreBuildings[0], districtSites[0]];
  const wall = [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 1, z: 1 }];
  const has = (ring: number[][], ownWalls: boolean) => {
    const found = collisionRings([{ site: { name: "a", footprints: [hall.id, wing.id], rings: [wall], ownWalls } }]);
    return [found.walker, found.camera, found.shade].map((rings) => {
      assert(rings.includes(wall));
      return rings.some((r) => r.length === ring.length && r.every(({ x, z }, i) => x === ring[i][0] && z === ring[i][1]));
    });
  };
  for (const { ring } of [hall, wing]) {
    assert.deepEqual(has(ring, false), [true, true, true]);
    assert.deepEqual(has(ring, true), [false, false, false]);
  }
});

test("no plain block is drawn where a hall has a plan", () => {
  const owners = claims(), masses = campusSites.flatMap((site) => ("plan" in site ? (site as HallSite).plan.masses : []));
  for (const { id, ring } of districtSites) {
    const [x, z] = [0, 1].map((k) => ring.reduce((sum, p) => sum + p[k], 0) / ring.length);
    assert(owners.has(id) || !masses.some(({ outline }) => inside(outline, x, z)), `block ${id} stands in a hall at ${x}, ${z}`);
  }
});

// The outdoors as createCampus builds it.
const { elevationAt } = layLand(gradedGround(measured)), built = withBlankCanvas(() => buildProps(elevationAt)), surface = walkingSurface(elevationAt, built);

test("a hall stops people at its walls as they are drawn, and leaves its porches open", () => {
  const { walker } = collisionRings(campusSites.map((site) => ({ site })));
  const solid = (x: number, z: number) => walker.some((ring) => inside(ring.map((p) => [p.x, p.z]), x, z));
  // The scan has the north and west walls of the CASE building 3 to 4 m outside the outline on the map.
  assert(solid(30, 238.5) && solid(12, 270), "one can walk through the walls of the CASE building");
  for (const [x, z] of [[-234.6, -250.2], [-234.6, -234.1], [-333.4, 47.4]]) assert(!solid(x, z), `the porch at ${x}, ${z} is closed`);
});

test("the guards of Old Main's south steps keep people on them, and the lawn beside them out", () => {
  const rings = built.flatMap(({ site }) => (site.name === "Old Main" ? [...(site.rings ?? []), ...(site.low ?? [])] : [])), world = { rings, nearTrunks: [] };
  const walk = (x: number, z: number, vx: number, vz: number) => {
    const p = { x, z };
    for (let i = 0; i < 60; i++) advance(p, { x: vx, z: vz }, { x: vx, z: vz }, 1 / 30, world);
    return surface(p.x, p.z);
  };
  assert(surface(-212.6, -45.5) - surface(-209, -45.5) > 1.9);
  for (const side of [-1, 1]) {
    assert(walk(-212.6, -45.5, side * 2.3, 0) > 5.3, "one stride leads off the landing");
    assert(walk(-212.6 + side * 3.5, -45.5, -side * 2.3, 0) < 3.7, "one stride leads up to the landing");
  }
  assert(walk(-212.6, -40, 0, -2.3) > 5.3 && walk(-212.6, -46, 0, 2.3) < 3.5, "the stairs are closed");
});

test("the picnic tables stand on the terrace of the UMC", () => {
  const { group } = built.find(({ site }) => site === courtsSite)!.props!, at = new Matrix4(), p = new Vector3();
  let pieces = 0;
  group.traverse((child) => {
    if (!(child instanceof InstancedMesh)) return;
    for (let i = 0; i < child.count; i++) {
      child.getMatrixAt(i, at);
      p.setFromMatrixPosition(at);
      if (p.x < -77 || p.x > -47.5 || Math.abs(p.z - 245.8) > 1.6) continue;
      pieces++;
      assert(p.y > surface(p.x, p.z), `a piece at ${p.x}, ${p.z} lies ${surface(p.x, p.z) - p.y} m under the floor`);
    }
  });
  assert(pieces >= 4 * 12, `${pieces} pieces`);
});

test("no plant grows through steps or in a doorway", () => {
  const door = { x: 0, y: 0, z: 0, nx: 0, nz: 1, wide: 2 };
  // A terrace half a metre high east of x 10, and a kerb west of x -10.
  const keep = rooted((x) => (x > 10 ? 0.5 : x < -10 ? 0.3 : 0), [door]);
  const shrub = (x: number, z: number) => keep({ x, z, height: 1, crown: 0.6, trunk: 0.05 }), tree = (x: number, z: number) => keep({ x, z, height: 9, crown: 3, trunk: 0.2 });
  assert(shrub(5, 9) && !shrub(12, 9) && !shrub(-12, 9));
  assert(tree(5, 9) && !tree(12, 9) && tree(-12, 9));
  assert(!shrub(0.5, 2) && shrub(1.6, 2) && shrub(0, 5));
  assert(!tree(0.5, 2) && tree(0, 3.5));

  // The west steps of Old Main and of Crosman, where the scan has a railing as a shrub.
  const doors = openDoors(surface);
  for (const [x, z] of [[-26.97, -1.95], [-162.57, 109.8]]) assert(doors.some((d) => Math.hypot(d.x - x, d.z - z) < 0.3), `the open door at ${x}, ${z} is missing`);
  const planted = plantCampus(campusSites, collisionRings(built).planting).trees.filter(rooted((x, z) => surface(x, z) - elevationAt(x, z), doors));
  for (const [x, z] of [[-233.3, -58.9], [510.3, 283.5]]) {
    assert(groundShrubs().some((s) => s.x === x && s.z === z) && surface(x, z) - elevationAt(x, z) > 0.5, `no shrub on steps at ${x}, ${z}`);
    assert(!planted.some((s) => s.x === x && s.z === z), `a shrub grows through the steps at ${x}, ${z}`);
  }
});

test("the greenhouse and the two huts at Research Park are one storey high", () => {
  const { array } = eastSkyline(elevationAt).geometry.attributes.position, low = districtSites.filter(({ id, name }) => id === 177434080 || name === "GONG");
  assert.equal(low.length, 3);
  for (const { name, ring } of low) {
    const [xs, zs] = [0, 1].map((i) => ring.map((p) => p[i]));
    let top = -Infinity;
    for (let i = 0; i < array.length; i += 3)
      if (array[i] >= Math.min(...xs) && array[i] <= Math.max(...xs) && array[i + 2] >= Math.min(...zs) && array[i + 2] <= Math.max(...zs)) top = Math.max(top, array[i + 1]);
    const high = top - Math.min(...ring.map(([x, z]) => elevationAt(x, z)));
    assert(high > 3 && high < 7, `${name} is ${high.toFixed(1)} m high`);
  }
});
