import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { Group, MeshBasicMaterial, PerspectiveCamera, Vector3, type Mesh } from "three";
import { halls as sites } from "../halls.ts";
import { roofSurvey } from "../rides/roofs.ts";
import { joinFar } from "./farField.ts";
import { HallModel, handover, supplyFinishes, type HallSite, type Trio } from "./site.ts";

// From afar all halls are drawn together. Each has to look as it does when it draws itself.

const paints = new Map<string, Trio>();
supplyFinishes((finish) => {
  const key = JSON.stringify(finish), paint = () => Object.assign(new MeshBasicMaterial(), { name: key });
  if (!paints.has(key)) paints.set(key, { plain: paint(), leaving: paint(), arriving: paint() });
  return paints.get(key)!;
});
const build = (count: number) => sites.filter((site): site is HallSite => "plan" in site).slice(0, count).map(({ plan }) => new HallModel(plan, () => plan.floor - 0.4));

/** Place, direction and color of every corner that a mesh draws, in the order of drawing. */
function corners({ geometry }: Mesh) {
  const { position, normal, color } = geometry.attributes, { start, count } = geometry.drawRange, all = new Float32Array(count * 10);
  for (let i = 0; i < count; i++) {
    const at = geometry.index!.getX(start + i);
    [position, normal, color].forEach(({ array, itemSize }, k) => all.set(array.subarray(at * itemSize, (at + 1) * itemSize), i * 10 + k * 3));
  }
  return all;
}
const seen = (group: Group) => (group.children as Mesh[]).filter(({ visible }) => visible);
/** One line for each draw. Short, because a list of corners takes minutes to print when it is not the right one. */
const drawn = (meshes: readonly Mesh[]) => meshes.map((mesh) => {
  const hash = createHash("md5").update(corners(mesh)).digest("hex");
  return `${(mesh.material as MeshBasicMaterial).name}: ${mesh.geometry.drawRange.count} corners, ${hash}`;
});
const far = new Vector3(1e5, 0, 0);

test("halls drawn together look as they do alone, trim before or after the wall behind it as in the hall", () => {
  const halls = build(12), { group, cull } = joinFar(halls);
  cull(far, { box: () => true });
  const draws = seen(group).length, alone = halls.reduce((sum, hall) => sum + hall.far.seen.length, 0);
  assert(draws < alone / 2, `${draws} draws instead of ${alone}`);
  // One hall after the other, so every list also leaves and comes back.
  halls.forEach((hall, wanted) => {
    let i = 0;
    cull(far, { box: () => i++ === wanted });
    assert.deepEqual(drawn(seen(group)), drawn(hall.far.seen), hall.name);
  });
  cull(far, { box: () => false });
  assert.equal(seen(group).length, 0);
});

test("a hall draws itself from the moment it starts to change", () => {
  const [hall, other] = build(2), { group, cull } = joinFar([hall, other]);
  const camera = new PerspectiveCamera(), wall = new Vector3().fromBufferAttribute(hall.far.seen[0].geometry.getAttribute("position") as never, 0);
  const look = (x: number) => {
    camera.position.copy(wall).setX(x);
    camera.updateMatrixWorld();
    // In the order of a picture: what is in view, then what each hall shows.
    cull(camera.position, { box: () => true });
    for (const one of [hall, other]) one.update(camera);
    return hall.far.group.visible && hall.far.seen.every(({ visible }) => visible);
  };
  const west = hall.far.seen[0].geometry.boundingBox!.min.x;
  const together = () => seen(group).reduce((sum, { geometry }) => sum + geometry.drawRange.count, 0);
  assert.equal(look(west - handover.to - 1), false);
  const both = together();
  assert.equal(hall.far.shade.visible, true, "its shadow stays");
  hall.ready();
  assert.equal(look(west - handover.to + 1), true);
  assert(together() < both && together() > 0, "only the other hall is left in the joint draws");
  assert.equal(look(west - handover.from + 1), false, "its near version has taken over");
  assert.equal(hall.near!.group.visible, true);
});

test("the parts of a hall go where the hall goes", () => {
  const [hall] = build(1), scene = new Group().add(hall), place = ({ matrixWorld }: Mesh) => matrixWorld.elements[12];
  scene.updateMatrixWorld();
  hall.position.x = 5;
  scene.updateMatrixWorld();
  assert.equal(place(hall.far.seen[0]), 5);
  scene.position.x = 2;
  scene.updateMatrixWorld();
  assert.equal(place(hall.far.seen[0]), 7);
  const { seen: near } = hall.ready();
  scene.updateMatrixWorld();
  assert.equal(place(near[0]), 7);
});

test("the jetpack's survey of the roofs reads every triangle of a hall once", () => {
  const [hall] = build(1);
  let read = 0;
  for (const _ of roofSurvey([new Group(), new Group().add(hall)])({ add: () => read++, keepAbove() {} } as never, () => 0));
  assert.equal(read, hall.far.stats.triangles);
});
