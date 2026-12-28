import assert from "node:assert/strict";
import test from "node:test";
import { Group, LOD, Mesh, Vector3 } from "three";
import { testGround } from "./rides/testRoads.ts";
import { ringSet } from "./rings.ts";
import { cornerBed, hackberry, plant, planting } from "./sigmaNuPlanting.ts";
import { fence, gate } from "./sigmaNuWalks.ts";
import { campusWorld } from "./testWorld.ts";
import { SHADE_LAYER } from "./surfaces/trees/forest.ts";

const garden = plant(testGround);
const meshes = (level: Group) => level.children.flatMap(child => child instanceof Mesh ? [child] : []);

test("the garden is light from afar and only its light level casts shadows", () => {
  let near = 0, far = 0;
  const count = (list: Mesh[]) => list.reduce((sum, { geometry }) => sum + (geometry.index?.count ?? geometry.getAttribute("position").count) / 3, 0);
  for (const detail of garden.children as LOD[]) {
    assert(detail instanceof LOD && detail.levels.length === 3);
    const [full, light, none] = detail.levels.map(({ object }) => object as Group), shade = full.children.at(-1) as Group;
    assert(meshes(full).every(mesh => !mesh.castShadow));
    assert(meshes(shade).length && meshes(shade).every(mesh => mesh.castShadow && mesh.layers.mask === 1 << SHADE_LAYER));
    assert.equal(none.children.length, 0);
    near += count(meshes(full));
    far += count(meshes(light));
    for (const { geometry, name } of [...meshes(full), ...meshes(light)])
      assert(geometry.getAttribute("position").array.every(Number.isFinite), name);
  }
  assert(near < 105000 && far < 11000, `${near} near, ${far} far`);
});

test("the hackberry by the gate leaves the front of the house in view", () => {
  // Leaves within three metres of the trunk, by height above the ground.
  const foot = testGround(hackberry.x, hackberry.z), p = new Vector3();
  let low = Infinity, high = 0;
  for (const mesh of meshes((garden.children[0] as LOD).levels[0].object as Group)) {
    if (!mesh.name.startsWith("Hackberry")) continue;
    const at = mesh.geometry.getAttribute("position"), leaf = mesh.geometry.getAttribute("leaf");
    for (let i = 0; i < at.count; i++) {
      if (leaf.getZ(i) < 0.3 || Math.hypot(at.getX(i) - hackberry.x, at.getZ(i) - hackberry.z) > 2.4) continue;
      p.fromBufferAttribute(at, i);
      low = Math.min(low, p.y - foot);
      high = Math.max(high, p.y - foot);
    }
  }
  assert(low > 3.2 && high > 6 && high < 7.6, `leaves from ${low} to ${high}`);
});

test("trunks, the corner bed and the fence stop a walker, and both ways in stay open", () => {
  const solid = ringSet(campusWorld.rings);
  assert(solid(hackberry.x, hackberry.z) && solid(cornerBed.x, cornerBed.z));
  for (const [x, z, u, v] of fence) assert(solid((x + u) / 2, (z + v) / 2));
  for (let z = -92; z > -99; z -= 0.2) assert(!solid(z > -93.6 ? gate + 1 : gate + 0.3, z, 0.42), "gate at " + z);
  // From the sidewalk to the west lawn and to the foot of the annex steps.
  const way = [[-711.5, -93.4], [-711.3, -96.2], [-709.8, -98.4], [-716, -98.6], [-722, -97.2], [-729, -97.2]];
  for (let i = 1; i < way.length; i++) for (let t = 0; t <= 1; t += 0.02) {
    const [[x, z], [u, v]] = [way[i - 1], way[i]], a = x + (u - x) * t, b = z + (v - z) * t;
    assert(!solid(a, b, 0.42), "west way in at " + [a, b]);
  }
});

test("leaves join the scene after the rides have listed what they can land on", () => {
  const { group, animate } = planting(testGround) as ReturnType<typeof planting> & { animate: () => void };
  assert.equal(group.children.length, 0);
  animate();
  animate();
  assert.equal(group.children.length, 1);
});
