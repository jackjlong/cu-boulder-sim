import test from "node:test";
import assert from "node:assert/strict";
import { sites as districtSites } from "./districts.ts";
import { treeBlocker } from "./planting.ts";
import type { Site } from "./site.ts";
import { campusSites, claims, collisionRings, gradedGround, walkingSurface } from "./sites.ts";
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
