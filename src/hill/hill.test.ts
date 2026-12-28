import assert from "node:assert/strict";
import { test } from "node:test";
import { chapterHouse } from "../halls/chapterHouse.ts";
import { hillGeometry, landGeometry, layLand, measured, surveyed } from "../ground/land.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink } from "../kit/mesh.ts";
import { inside } from "../kit/plan.ts";
import { landingPoint, walkable, WALK_LIMITS } from "../motion.ts";
import { gradedGround } from "../sites.ts";
import { houseArrival, westLawn } from "../chapterHouse.ts";
import { groundShrubs, groundTrees } from "../ground/trees.ts";
import { plantCampus } from "../planting.ts";
import { hillBox, hillWalk } from "./box.ts";
import { hillSites } from "./index.ts";
import { chapter } from "./chapter.ts";
import { greekStrokes } from "./greek.ts";
import { houses, patches } from "./houses.ts";
import { createCars } from "./cars.ts";
import { createFurniture } from "./furniture.ts";
import map from "./map.json" with { type: "json" };

const land = layLand(gradedGround(measured));

test("the Hill meets the land of campus without a step, and leaves it as it was", () => {
  const e = 1e-3;
  for (let z = hillBox.z0; z < hillBox.z1; z += 0.5) assert(Math.abs(land.elevationAt(hillBox.x1 - e, z) - land.elevationAt(hillBox.x1 + e, z)) < 0.012, "a step at z " + z);
  for (let x = -640; x < hillBox.x1; x += 0.5)
    for (const [z, out] of [[hillBox.z0, -1], [hillBox.z1, 1]]) assert(Math.abs(land.elevationAt(x, z + out * e) - land.elevationAt(x, z - out * e)) < 0.012, `a step at ${x}, ${z}`);
  for (let z = hillBox.z0; z < hillBox.z1; z += 3) for (let x = -512; x < hillBox.x1; x += 3) assert(Math.abs(measured(x, z) - surveyed(x, z)) < 0.02);
});

test("there is ground everywhere on the Hill, drawn once", () => {
  const cover = new Map<string, number>();
  for (const geometry of [landGeometry(land), hillGeometry(land)]) {
    const { array: p } = geometry.getAttribute("position"), index = geometry.getIndex()!.array;
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3];
      const area = ((p[b] - p[a]) * (p[c + 2] - p[a + 2]) - (p[c] - p[a]) * (p[b + 2] - p[a + 2])) / 2;
      const [x, z] = [(p[a] + p[b] + p[c]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3];
      if (x < hillBox.x0 || x > -384 || z < -384 || z > 256) continue;
      const key = Math.floor(x / 64) + "," + Math.floor(z / 64);
      cover.set(key, (cover.get(key) ?? 0) + Math.abs(area));
    }
  }
  for (let x = hillBox.x0; x < -384; x += 64)
    for (let z = hillBox.z0; z < hillBox.z1; z += 64) {
      // The skirt hangs outside, so inside the box every square metre is there once.
      const own = cover.get(x / 64 + "," + z / 64) ?? 0;
      assert(Math.abs(own - 4096) < 1, `${own} square metres at ${x}, ${z}`);
    }
});

test("people can walk from campus to the house and back, and no farther than the drawn streets", () => {
  for (const [x, z] of [[-505, -94], [-560, -94], [houseArrival.x, houseArrival.z], [hillWalk.left, -100]]) assert(walkable({ x, z }), `${x}, ${z}`);
  assert(!walkable({ x: -600, z: 60 }) && !walkable({ x: hillWalk.left - 1, z: -90 }));
  const open = { rings: [], nearTrunks: [] };
  // From just past a side, back to the nearest ground and never across the map.
  for (const [x, z] of [[-600, hillWalk.bottom + 2], [-600, hillWalk.top - 2], [hillWalk.left - 2, -80], [WALK_LIMITS.left - 2, 400]]) {
    const p = landingPoint(x, z, open);
    assert(walkable(p) && Math.hypot(p.x - x, p.z - z) < 2.1, JSON.stringify(p));
  }
});

test("trees on campus keep their place in the list, and so their shape", () => {
  const before = plantCampus([], []).trees, { trees } = plantCampus(hillSites, []);
  const onHill = ({ x, z }: { x: number; z: number }) => x < WALK_LIMITS.left && x > hillBox.x0 && z > hillBox.z0 && z < hillBox.z1;
  const replant = hillSites.flatMap((site) => site.replant ?? []);
  const old = [...groundTrees(), ...groundShrubs()];
  for (const [x, z] of replant) assert(old.some((tree) => tree.x === x && tree.z === z), `no tree at ${x}, ${z} any more, so take it out of replant`);
  // Trees that a wall removes were never in the list. Leave them out here as well.
  const listed = before.filter((tree) => !onHill(tree) || replant.some(([x, z]) => tree.x === x && tree.z === z));
  listed.forEach((tree, i) => assert(onHill(tree) || (trees[i].x === tree.x && trees[i].z === tree.z), `tree ${i} moved`));
});

test("the lawn stays open and level enough to dance on", () => {
  const [w, e, n, s] = westLawn;
  const at = [[w, n], [e, n], [w, s], [e, s]].map(([x, z]) => land.elevationAt(x, z));
  assert(Math.max(...at) - Math.min(...at) < 0.9, at.join());
});

test("every neighbour stands on the ground with its outline covered", () => {
  assert(houses.length > 150);
  for (const { ring } of houses) {
    const [x, z] = [ring.reduce((sum, p) => sum + p[0], 0) / ring.length, ring.reduce((sum, p) => sum + p[1], 0) / ring.length];
    assert(x < WALK_LIMITS.left && x > hillBox.x0 && z > hillBox.z0 && z < hillBox.z1);
    assert(patches(ring).length > 0);
  }
});

test("nothing personal is written on a neighbour, and parked cars stay out of houses", () => {
  for (const house of map.houses) assert.deepEqual(Object.keys(house).filter((key) => !["ring", "levels", "door", "faces", "shop"].includes(key)), []);
  for (const [x, z] of map.cars) assert(!houses.some(({ ring }) => inside(ring, x / 100, z / 100)));
  const { low } = createCars(land.elevationAt);
  assert.equal(low.length, map.cars.length);
  assert(createFurniture(land.elevationAt).low.length > map.lamps.length);
});

test("the house is drawn without a mistake, and its letters can all be written", () => {
  const { problems } = drawHall(chapterHouse.plan, new Sink(), land.elevationAt);
  assert.deepEqual(problems, []);
  for (const word of chapter.letters) for (const letter of word) assert(greekStrokes(letter).length > 0, letter);
  assert.match(chapter.name + chapter.sign.join(""), /^[A-PR-Y& ]+$/);
});
