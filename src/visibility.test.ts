import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BoxGeometry,
  Box3,
  Mesh,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  Frustum,
  Group,
  InstancedMesh,
  InstancedBufferAttribute,
  Matrix4,
  MeshBasicMaterial,
  DoubleSide,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Sphere,
  Vector3,
  type InstancedBufferGeometry,
} from "three";
import {
  cameraVolumes,
  buildingVisibility,
  landmarkVisibility,
  terrainVisibility,
  dynamicVisibility,
  instanceVisibility,
} from "./visibility.ts";
import { createForest, createGrass } from "./surfaces/index.ts";
import { randomFrom } from "./surfaces/trees/grow.ts";
import { waterLevel } from "./varsitySite.ts";
import { umc, umcScreen } from "./halls/umc.ts";
import { drawHall } from "./kit/hall.ts";
import { Sink } from "./kit/mesh.ts";

function setup() {
  const view = cameraVolumes();
  const camera = new PerspectiveCamera(50, 1, 0.1, 100);
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 96);
  for (let i = 0; i < 96; i++) {
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, i < 48 ? 10 : -10));
    mesh.setColorAt(i, new Color(i < 48 ? 0xff0000 : 0x0000ff));
  }
  return { view, camera, mesh };
}

test("turning swaps tree geometry with its color and retains shadow casters", () => {
  const { view, camera, mesh } = setup();
  const ranges = new InstancedBufferAttribute(
    Float32Array.from({ length: 96 }, (_, i) => (i < 48 ? 190 : 340)),
    1,
  );
  mesh.geometry.setAttribute("treeRange", ranges);
  const batch = dynamicVisibility(mesh);
  batch.refresh();
  const tint = new Color();
  for (let i = 0; i < 10; i++) {
    camera.rotation.y = (i % 2) * Math.PI;
    view.update(camera);
    batch.cull(view);
    assert.equal(mesh.count, 48);
    for (let j = 0; j < mesh.count; j++) {
      mesh.getColorAt(j, tint);
      assert.equal(ranges.getX(j), i % 2 ? 190 : 340);
      assert.equal(tint.getHex(), i % 2 ? 0xff0000 : 0x0000ff);
      assert.equal(mesh.instanceMatrix.array[16 * j + 14], i % 2 ? 10 : -10);
    }
    Reflect.apply(mesh.onBeforeShadow, mesh, []);
    assert.equal(mesh.count, 96);
    Reflect.apply(mesh.onAfterShadow, mesh, []);
    assert.equal(mesh.count, 48);
  }
});

test("a shadow ray can enter the view from outside, including the filter margin", () => {
  const { camera, view } = setup();
  camera.fov = 90;
  camera.updateProjectionMatrix();
  view.update(camera, new Vector3(1, 0, 0));
  const tree = new Sphere(new Vector3(-30, 0, -10), 1);
  assert(!view.sphere(tree));
  assert(view.castsIntoView(tree));
  tree.center.x = 30;
  assert(!view.castsIntoView(tree));
  tree.center.set(-30, 11.8, -10);
  assert(view.castsIntoView(tree));
  tree.center.y = 20;
  assert(!view.castsIntoView(tree));
  // Moving toward the camera, the ray leaves the near plane before it
  // could cross the right edge, even with the padded sphere.
  view.update(camera, new Vector3(-1, 0, 1));
  tree.center.set(30, 0, -10);
  assert(!view.castsIntoView(tree));
});

test("a turn restores culled casters, and only populated instance data is uploaded", () => {
  const { camera, view, mesh } = setup();
  mesh.castShadow = true;
  mesh.count = 3;
  const ranges = new InstancedBufferAttribute(new Float32Array(96), 1);
  mesh.geometry.setAttribute("treeRange", ranges);
  [30, -30, 0].forEach((x, i) => {
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, -10));
    ranges.setX(i, x + 100);
    mesh.setColorAt(i, new Color(x + 100));
  });
  const batch = dynamicVisibility(mesh);
  batch.refresh();
  const ray = new Vector3(1, 0, 0);
  view.update(camera, ray);
  assert(!view.update(camera, ray));
  batch.cull(view);
  assert.equal(mesh.count, 1);
  Reflect.apply(mesh.onBeforeShadow, mesh, []);
  assert.equal(mesh.count, 2);
  assert.equal(mesh.instanceMatrix.array[28], -30);
  Reflect.apply(mesh.onAfterShadow, mesh, []);
  assert.equal(mesh.count, 1);
  for (const attr of [mesh.instanceMatrix, mesh.instanceColor!, ranges]) {
    assert.deepEqual(attr.updateRanges, [{ start: 0, count: 3 * attr.itemSize }]);
  }

  camera.rotation.y = -Math.PI / 2;
  assert(view.update(camera, ray));
  batch.cull(view);
  assert.equal(mesh.count, 1);
  assert.equal(mesh.instanceMatrix.array[12], 30);
  assert.equal(ranges.getX(0), 130);
  const tint = new Color();
  mesh.getColorAt(0, tint);
  assert.equal(tint.getHex(), 130);
  camera.aspect = 2;
  camera.updateProjectionMatrix();
  assert(view.update(camera, ray));

  // The lake's reflected receivers may see shadows outside the direct view.
  camera.position.set(-295, waterLevel + 4, -115);
  assert(view.update(camera, ray));
  batch.cull(view);
  Reflect.apply(mesh.onBeforeShadow, mesh, []);
  assert.equal(mesh.count, 3);
});

test("lake preserves geometry visible only to the mirror", () => {
  const { view, camera } = setup();
  camera.position.set(-295, waterLevel + 4, -115);
  camera.rotation.x = -Math.PI / 4;
  const crown = new Sphere(new Vector3(-295, waterLevel + 11, -130), 1);
  view.update(camera);
  assert(view.sphere(crown));
  camera.position.x = 0;
  crown.center.x = 0;
  view.update(camera);
  assert(!view.sphere(crown));
});

test("window runs return after a half-turn and include light-only casters", () => {
  const { view, camera, mesh } = setup();
  const cull = instanceVisibility(mesh);
  view.update(camera);
  const light = new Frustum().setFromProjectionMatrix(camera.projectionMatrix);
  cull(view, light);
  assert.equal(mesh.count, 48);
  camera.rotation.y = Math.PI;
  view.update(camera);
  cull(view, light);
  assert.equal(mesh.count, 48);
  assert.equal(mesh.instanceMatrix.array[14], 10);
  mesh.castShadow = true;
  cull(view, light);
  assert.equal(mesh.count, 48);
  Reflect.apply(mesh.onBeforeShadow, mesh, []);
  assert.equal(mesh.count, 96);
  Reflect.apply(mesh.onAfterShadow, mesh, []);
  assert.equal(mesh.count, 48);
});

test("terrain culling restores all indices without shifting the height grid", () => {
  const { view, camera } = setup();
  const grid = new PlaneGeometry(96, 96, 32, 32).rotateX(-Math.PI / 2);
  const expected = Array.from(grid.index!.array).sort((a, b) => a - b);
  const positions = grid.attributes.position.array.slice();
  const cull = terrainVisibility(grid);
  camera.position.y = 5;
  camera.rotation.x = Math.PI / 2;
  view.update(camera);
  cull(view);
  assert.equal(grid.drawRange.count, 0);
  camera.position.y = 90;
  camera.rotation.x = -Math.PI / 2;
  camera.fov = 90;
  camera.updateProjectionMatrix();
  view.update(camera);
  cull(view);
  assert.equal(grid.drawRange.count, expected.length);
  assert.deepEqual(
    Array.from(grid.index!.array).sort((a, b) => a - b),
    expected,
  );
  assert.deepEqual(grid.attributes.position.array, positions);
});

test("the UMC wall hides only objects entirely behind the opaque facade", () => {
  const camera = new PerspectiveCamera(105, 2, 0.1, 600);
  const { min, max } = umcScreen;
  const view = cameraVolumes(umcScreen);
  camera.position.set(-57, 7, 278);
  view.update(camera);
  const behind = new Box3(new Vector3(-74, 2, 142), new Vector3(-43, 15, 178));
  assert(!view.box(behind));
  assert(!view.sphere(new Sphere(new Vector3(-57, 6, 136), 8)));
  // Preserve the terrace, the roof line and a window run straddling a corner.
  assert(view.box(new Box3(new Vector3(-60, 3, 236), new Vector3(-53, 11, 242))));
  assert(view.sphere(new Sphere(new Vector3(-57, 35, 215), 5)));
  assert(view.box(new Box3(new Vector3(-48, 2, 198), new Vector3(12, 14, 211))));
  assert(view.box(new Box3(new Vector3(-110, 2, 198), new Vector3(-60, 14, 211))));
  assert(view.box(new Box3(new Vector3(-60, -30, 198), new Vector3(-53, 5, 211))));
  // Low enough that only the check on the eye itself keeps it in view.
  const low = new Box3(behind.min, new Vector3(-43, 10, 178));
  for (const [x, y, z] of [
    [min.x - 0.3, 7, 274],
    [max.x + 0.3, 7, 263],
    [-57, max.y + 1, 267],
    [-57, 7, min.z],
  ]) {
    camera.position.set(x, y, z);
    view.update(camera);
    assert(view.box(low));
  }
});

for (const far of [false, true]) {
  test(`the UMC screen is covered by the ${far ? "distant" : "nearby"} hall from every active viewpoint`, () => {
    const { min, max } = umcScreen;
    const sink = new Sink(far);
    drawHall(umc.plan, sink, () => 0);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(sink.position.done(), 3));
    geometry.setIndex([...sink.batches.values()].flatMap(({ index }) => [...index.done()]));
    const group = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }));
    const ray = new Raycaster();
    for (const z of [241, 340])
      for (const eyeX of [min.x + 0.1, max.x - 0.1])
        for (const eyeY of [1.7, 14.9])
          for (let i = 0; i <= 6; i++)
            for (let j = 0; j <= 3; j++) {
              const eye = new Vector3(eyeX, eyeY, z);
              const at = new Vector3(min.x + ((max.x - min.x) * i) / 6, min.y + ((max.y - min.y) * j) / 3, min.z);
              ray.set(eye, at.clone().sub(eye).normalize());
              const hit = ray.intersectObject(group).some((h) => h.point.z > max.z);
              assert(hit, "see-through at " + JSON.stringify({ eye, at }));
            }
  });
}

test("rigid landmarks behind walls still cast local shadows and return on exit", () => {
  const { camera } = setup();
  const stone = new Mesh(new BoxGeometry(4, 5, 4), new MeshBasicMaterial());
  stone.position.z = -36;
  const view = cameraVolumes(new Box3(new Vector3(-6, -6, -5), new Vector3(6, 6, -4)));
  const cull = landmarkVisibility([stone]);
  const shadow = new Frustum().setFromProjectionMatrix(camera.projectionMatrix);
  const away = new Frustum().setFromProjectionMatrix(new Matrix4().makeTranslation(500, 0, 0));
  view.update(camera);
  cull(view, away);
  assert(!stone.visible);
  cull(view, shadow);
  assert(stone.visible);
  cull(view, away);
  camera.position.z = -6;
  view.update(camera);
  cull(view, away);
  assert(stone.visible);
});

test("stone batches restore original indices and retain buildings seen only by the sun", () => {
  const { view, camera } = setup();
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new Float32BufferAttribute([-1, 0, 8, 1, 0, 8, 0, 1, 8, -1, 0, -8, 1, 0, -8, 0, 1, -8], 3),
  );
  g.setIndex([0, 1, 2, 3, 4, 5]);
  const cull = buildingVisibility(g, [3, 6]);
  const light = new Frustum().setFromProjectionMatrix(camera.projectionMatrix);
  const active = () => Array.from(g.index!.array.slice(0, g.drawRange.count));
  view.update(camera);
  cull(view);
  assert.deepEqual(active(), [3, 4, 5]);
  camera.rotation.y = Math.PI;
  view.update(camera);
  cull(view);
  assert.deepEqual(active(), [0, 1, 2]);
  cull(view, light);
  assert.deepEqual(active(), [0, 1, 2, 3, 4, 5]);
});

test("the library hides an eastern object only when its entire projection is behind stone", () => {
  const wall = new Box3(new Vector3(-26.4, -2, -51), new Vector3(-26.2, 12, 48));
  const view = cameraVolumes(undefined, [wall]);
  const camera = new PerspectiveCamera(95, 1.6, 0.1, 1500);
  camera.position.set(-104, 4, -1);
  camera.rotation.y = -Math.PI / 2;
  const lab = new Box3(new Vector3(65, 1, -21), new Vector3(96, 16, 20));
  view.update(camera);
  assert(!view.box(lab));
  assert(!view.sphere(new Sphere(new Vector3(70, 7, 1), 5)));
  assert(view.box(new Box3(new Vector3(-28, 2, 2), new Vector3(-25, 8, 4))));
  assert(view.box(new Box3(new Vector3(10, 0, 39), new Vector3(24, 9, 81))));
  assert(view.box(new Box3(new Vector3(70, 1, -1), new Vector3(81, 30, 4))));
  for (const [x, y, z] of [
    [-25, 5, -1],
    [-95, 14, -1],
    [-80, 4, 52],
  ]) {
    camera.position.set(x, y, z);
    view.update(camera);
    assert(view.box(lab));
  }
});

test("instance batches cull in world coordinates and restore tint and light-only runs after a turn", () => {
  const { mesh, camera, view } = setup();
  mesh.position.z = 18;
  const filter = instanceVisibility(mesh, 16);
  const light = new Frustum().setFromProjectionMatrix(camera.projectionMatrix);
  view.update(camera);
  filter(view, light);
  assert(!mesh.visible);
  camera.rotation.y = Math.PI;
  view.update(camera);
  filter(view, light);
  assert(mesh.visible);
  assert.equal(mesh.count, 96);
  const tint = new Color();
  mesh.getColorAt(48, tint);
  assert.equal(tint.getHex(), 0x0000ff);
  mesh.getColorAt(0, tint);
  assert.equal(tint.getHex(), 0xff0000);
});

test("every tree in view is drawn whole, by one model or by two that share its leaves", () => {
  const random = randomFrom(3);
  const species = ["ash", "maple", "locust", "elm", "oak", "linden", "pine", "spruce", "lilac"] as const;
  const trees = Array.from({ length: 400 }, (_, i) => ({
    species: species[i % species.length],
    x: random() * 240 - 120,
    y: random() * 6,
    z: random() * 240 - 120,
    height: 3 + random() * 14,
  }));
  const forest = createForest(trees, { steps: [26, 72] });
  const camera = new PerspectiveCamera(62, 1.6, 0.1, 2000);
  const view = cameraVolumes();
  const at = new Vector3();
  let changing = 0;
  for (const [x, z, yaw] of [[0, 0, 0], [0, 0, Math.PI], [-60, 30, 1.2], [90, -80, 2.4]]) {
    camera.position.set(x, 4, z);
    camera.rotation.set(-0.05, yaw, 0, "YXZ");
    camera.updateMatrixWorld();
    view.update(camera);
    forest.update(camera, 0, view);
    const drawn = new Map<string, { share: number; casts: number }>();
    for (const child of forest.group.children) {
      if (!(child instanceof InstancedMesh) || !child.visible || !child.name.includes("-leaves-")) continue;
      const matrix = new Matrix4();
      const season = child.geometry.getAttribute("season");
      for (let i = 0; i < child.count; i++) {
        child.getMatrixAt(i, matrix);
        at.setFromMatrixPosition(matrix);
        const key = at.x.toFixed(3) + "," + at.z.toFixed(3);
        const entry = drawn.get(key) ?? { share: 0, casts: 0 };
        if (child.castShadow) entry.casts++;
        else {
          // Above zero a model keeps that share of its leaves. Below zero it gives that share away.
          const share = season.getW(i);
          entry.share += share > 0 ? share : 1 + share;
          if (share !== 1) changing++;
        }
        drawn.set(key, entry);
      }
    }
    for (const tree of trees) {
      const away = Math.hypot(tree.x - x, tree.z - z);
      const entry = drawn.get(tree.x.toFixed(3) + "," + tree.z.toFixed(3));
      const seen = view.sphere(new Sphere(at.set(tree.x, tree.y + tree.height / 2, tree.z), tree.height / 2));
      // From 67 to 72 m the flat picture takes over. The model draws just the leaves that the picture does not have yet.
      const t = Math.min(1, Math.max(0, (away - 67) / 5));
      const left = 1 - t * t * (3 - 2 * t);
      if (seen && away < 72) assert(entry && Math.abs(entry.share - left) < 1e-5, `${tree.species} at ${away.toFixed(1)} m drawn ${entry?.share} and not ${left}`);
      if (seen && away < 72) assert.equal(entry?.casts, 1, "one shadow for each tree");
      if (away > 72) assert(!entry);
    }
  }
  assert(changing > 10, "no tree was between two models");
});

test("grass stands on the drawn ground and only where grass is mown", () => {
  const blades = createGrass({ height: (x) => x * 0.05, cover: (x) => (x > 0 ? 1 : 0) });
  const camera = new PerspectiveCamera(62, 1.6, 0.1, 600);
  camera.position.set(3, 2, -5);
  camera.updateMatrixWorld();
  blades.update(camera);
  const { map, corner, unit, cells } = blades.ground;
  const data = map.image.data as Float32Array;
  let grown = 0;
  for (let row = 0; row < cells; row += 5)
    for (let i = 0; i < cells; i += 5) {
      const x = corner.x + (i + 0.5) * unit;
      const o = (row * cells + i) * 2;
      assert(Math.abs(data[o] - x * 0.05) < 1e-3);
      assert.equal(data[o + 1], x > 0 ? 1 : 0);
      grown += data[o + 1];
    }
  assert(grown > 0);
  // Blades taper: the tip is a point and the root is not.
  for (const { geometry } of blades.group.children as Mesh[]) {
    const blade = geometry.getAttribute("blade");
    const index = geometry.index!;
    const tips = Array.from({ length: index.count / 3 }, (_, t) => [0, 1, 2].filter((c) => blade.getX(index.getX(t * 3 + c)) === 1).length);
    assert(tips.every((count) => count <= 1) && tips.includes(1));
  }
});

test("after a jump of any length no blade stands on the ground of the last place", () => {
  const height = (x: number, z: number) => x * 0.2 - z * 0.1;
  const blades = createGrass({ height, cover: () => 1 });
  const camera = new PerspectiveCamera(62, 1.6, 0.1, 600);
  const { map, corner, unit, cells } = blades.ground;
  const go = (x: number, z: number) => {
    camera.position.set(x, height(x, z) + 2, z);
    camera.updateMatrixWorld();
    blades.update(camera);
  };
  /** How far the map reaches past the eye on the side where it ends first, and whether its heights belong to where it lies. */
  const reach = (x: number, z: number) => {
    assert(Math.abs((map.image.data as Float32Array)[0] - height(corner.x + unit / 2, corner.y + unit / 2)) < 1e-3);
    return Math.min(x - corner.x, z - corner.y, corner.x + cells * unit - x, corner.y + cells * unit - z);
  };
  let x = 0, z = 0;
  go(x, z);
  for (const [dx, dz] of [[14, 0], [0, -20], [-39, 39], [30, 12], [500, -300]]) {
    go((x += dx), (z += dz));
    assert(reach(x, z) > 21, `${reach(x, z)} m after a jump of ${dx}, ${dz}`);
  }
  // Also in the middle of a renewal that walking had begun.
  for (let i = 0; i < 20; i++) go((x += 0.5), z);
  go((x += 25), z);
  assert(reach(x, z) > 21);
});

test("blades stand on all the turf in the picture and nowhere else", () => {
  // Turf in broad stripes on a slope. One stripe is only sports turf, which has blades too.
  const cover = (x: number, z: number) => (Math.floor((x + z * 0.3) / 6) % 2 ? 1 : Math.floor(x / 20) % 2 ? 0.43 : 0);
  const height = (x: number, z: number) => 40 + x * 0.12 - z * 0.05;
  const blades = createGrass({ height, cover });
  const view = cameraVolumes();
  const camera = new PerspectiveCamera(62, 1.8, 0.1, 600);
  const tufts = () => (blades.group.children as Mesh[]).map(({ geometry }) => (geometry as InstancedBufferGeometry).instanceCount);
  const look = (x: number, z: number, up: number, yaw: number, pitch: number) => {
    camera.position.set(x, height(x, z) + up, z);
    camera.rotation.set(pitch, yaw, 0, "YXZ");
    camera.updateMatrixWorld();
    view.update(camera);
    blades.update(camera, view);
  };
  const spot = new Sphere(new Vector3(), 0.05);
  let turf = 0, bare = 0;
  for (const [x, z, yaw, pitch] of [[3, -5, 0.4, -0.2], [-140, 60, 2.6, -0.6], [-131, 60, -1.3, 0], [212, 9, 4.4, -1.2]]) {
    look(x, z, 2.2, yaw, pitch);
    const [near, far] = blades.blocks();
    for (const [blocks, from, to] of [[near, 0, 7.5], [far, 5.4, 20.9]] as const) {
      const at = (px: number, pz: number) => blocks.some((b) => Math.abs(px - b.x - b.wide / 2) < b.wide / 2 + 1e-6 && Math.abs(pz - b.z - b.wide / 2) < b.wide / 2 + 1e-6);
      for (let away = Math.max(from, 0.4); away < to; away += to / 40)
        for (let turn = 0; turn < 6.28; turn += 0.13) {
          const px = x + Math.cos(turn) * away, pz = z + Math.sin(turn) * away;
          spot.center.set(px, height(px, pz), pz);
          // The map has a number for every 25 cm, so leave out the edges.
          const all = [-0.3, 0, 0.3].flatMap((a) => [-0.3, 0, 0.3].map((b) => cover(px + a, pz + b)));
          if (view.sphere(spot) && all.every((v) => v > 0.35)) { turf++; assert(at(px, pz), `no blades at ${px.toFixed(1)}, ${pz.toFixed(1)}`); }
          if (blocks === near && [-0.9, 0, 0.9].flatMap((a) => [-0.9, 0, 0.9].map((b) => cover(px + a, pz + b))).every((v) => !v)) { bare++; assert(!at(px, pz)); }
        }
      // Each block once.
      assert.equal(new Set(blocks.map((b) => `${b.x.toFixed(2)},${b.z.toFixed(2)}`)).size, blocks.length);
    }
  }
  assert(turf > 500 && bare > 500, `${turf} and ${bare}`);
  // Looking up at the sky, and from high in the air, there are none.
  look(3, -5, 2.2, 0.4, 1.4);
  assert.deepEqual(tufts(), [0, 0]);
  look(3, -5, 30, 0.4, -1.4);
  assert.deepEqual(tufts(), [0, 0]);
  look(3, -5, 12, 0.4, -1.4);
  assert(tufts()[0] === 0 && tufts()[1] > 0);
});

test("enclosed dining views skip distant scenery until the opening is visible", () => {
  const bounds = new Box3(new Vector3(-5, -2, -5), new Vector3(5, 2, 5));
  const exit = new Box3(new Vector3(-5, -2, -2), new Vector3(-4.9, 2, 2));
  const view = cameraVolumes(undefined, [], { bounds, exit, radius: 15 });
  const camera = new PerspectiveCamera(60, 1, 0.1, 500);
  const far = new Sphere(new Vector3(100, 0, 0), 1);
  camera.lookAt(1, 0, 0);
  view.update(camera);
  assert.equal(view.sphere(far), false);
  assert.equal(view.box(far.getBoundingBox(new Box3())), false);
  assert.equal(view.sphere(new Sphere(new Vector3(4,0,0), 1)), true);
  camera.lookAt(-1, 0, 0);
  view.update(camera);
  assert.equal(view.sphere(new Sphere(new Vector3(-100,0,0), 1)), true);
  camera.position.x = 6;
  camera.lookAt(100, 0, 0);
  view.update(camera);
  assert.equal(view.sphere(far), true);
});
