import {
  BufferGeometry,
  DynamicDrawUsage,
  Frustum,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Sphere,
  Vector3,
  type Material,
  type PerspectiveCamera,
} from "three/webgpu";
import { barkMaterial, foliageMaterial } from "./foliage.ts";
import { growTree, randomFrom, type Species, type TreeModel } from "./grow.ts";
import { windBefore, windNow } from "./wind.ts";

export type Planting = {
  species: Species;
  x: number;
  /** Ground height at the trunk. */
  y: number;
  z: number;
  height: number;
  /** Crown radius in metres. Left out, the species' own shape is kept. */
  radius?: number;
  /** 0 summer green to 1 fully turned. */
  turned?: number;
};

type Placed = { matrix: Matrix4; season: [number, number, number]; centre: Vector3; reach: number };
type Batch = { meshes: InstancedMesh[]; season: InstancedBufferAttribute; count: number };

/** Shadow cameras draw this layer as well, and the eye does not. Trees use it to throw shadows from a lighter model. */
export const SHADE_LAYER = 1;

export type ForestOptions = {
  /** Different shapes grown per species. */
  shapes?: number;
  /** Metres at which trees drop to the middle and the far model. */
  steps?: [number, number];
  /** Trees farther than this throw no shadow, in metres. */
  shadowRange?: number;
};

/** Any number of trees and shrubs, instanced, each drawn at the detail its distance needs. */
export function createForest(plantings: Planting[], { shapes = 3, steps = [26, 80], shadowRange = 260 }: ForestOptions = {}) {
  const group = new Group();
  group.name = "forest";
  const random = randomFrom(5);
  const kinds = new Map<string, { model: TreeModel; species: Species; placed: Placed[] }>();
  const turn = new Quaternion();
  const axis = new Vector3(0, 1, 0);
  for (const plant of plantings) {
    const shape = Math.floor(random() * shapes);
    const key = plant.species + shape;
    let kind = kinds.get(key);
    if (!kind) kinds.set(key, (kind = { model: growTree(plant.species, shape + 1), species: plant.species, placed: [] }));
    const tall = plant.height / kind.model.height;
    const wide = plant.radius ? plant.radius / kind.model.radius : tall * (0.94 + random() * 0.12);
    turn.setFromAxisAngle(axis, random() * Math.PI * 2);
    const at = new Vector3(plant.x, plant.y, plant.z);
    kind.placed.push({
      matrix: new Matrix4().compose(at, turn, new Vector3(wide, tall, wide)),
      season: [plant.turned ?? 0, (random() - 0.5) * 0.3, 0.88 + random() * 0.24],
      centre: at.clone().setY(plant.y + plant.height / 2),
      reach: Math.hypot(plant.height / 2, kind.model.radius * wide),
    });
  }

  const materials = new Map<Species, [Material, Material]>();
  const batches: { placed: Placed[]; seen: Batch[]; shade: Batch[] }[] = [];
  for (const { model, species, placed } of kinds.values()) {
    let pair = materials.get(species);
    if (!pair) materials.set(species, (pair = [barkMaterial(species), foliageMaterial(species)]));
    const batch = (level: number, shade: boolean): Batch => {
      const { wood, leaves } = model.levels[level];
      const season = new InstancedBufferAttribute(new Float32Array(placed.length * 3), 3).setUsage(DynamicDrawUsage);
      const parts = [[wood, pair![0]], [leaves, pair![1]]] as [BufferGeometry, Material][];
      // Small shrubs keep no wood in the far model.
      const meshes = parts.filter(([geometry]) => geometry.index!.count).map(([source, material]) => {
        const leafy = source === leaves;
        // Same numbers on the card, but each batch has its own list of trees.
        const geometry = new BufferGeometry();
        geometry.setIndex(source.index);
        for (const name in source.attributes) geometry.setAttribute(name, source.attributes[name]);
        if (leafy) geometry.setAttribute("season", season);
        const mesh = new InstancedMesh(geometry, material, placed.length);
        mesh.name = `${species}-${leafy ? "leaves" : "wood"}-${level}${shade ? "-shade" : ""}`;
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.castShadow = shade;
        mesh.receiveShadow = !shade;
        if (shade) mesh.layers.set(SHADE_LAYER);
        mesh.frustumCulled = false;
        mesh.visible = false;
        group.add(mesh);
        return mesh;
      });
      return { meshes, season, count: 0 };
    };
    batches.push({ placed, seen: [0, 1, 2].map((level) => batch(level, false)), shade: [1, 2].map((level) => batch(level, true)) });
  }

  const frustum = new Frustum();
  const view = new Matrix4();
  const ball = new Sphere();
  const before = new Matrix4();
  const add = (batch: Batch, tree: Placed) => {
    for (const mesh of batch.meshes) tree.matrix.toArray(mesh.instanceMatrix.array, batch.count * 16);
    batch.season.setXYZ(batch.count++, ...tree.season);
  };
  /** Pick a model for every tree in the view. Trees just outside it only throw their shadows in. */
  function sort(camera: PerspectiveCamera) {
    if (before.equals(camera.matrixWorld)) return;
    before.copy(camera.matrixWorld);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    for (const { placed, seen, shade } of batches) {
      const all = [...seen, ...shade];
      for (const batch of all) batch.count = 0;
      for (const tree of placed) {
        const away = tree.centre.distanceTo(camera.position) - tree.reach;
        ball.center.copy(tree.centre);
        ball.radius = tree.reach * 1.1;
        if (frustum.intersectsSphere(ball)) add(seen[away < steps[0] ? 0 : away < steps[1] ? 1 : 2], tree);
        if (away > shadowRange) continue;
        ball.radius = tree.reach * 2.4;
        if (away < 6 || frustum.intersectsSphere(ball)) add(shade[away < steps[0] * 1.5 ? 0 : 1], tree);
      }
      for (const { meshes, season, count } of all) {
        for (const mesh of meshes) {
          mesh.count = count;
          mesh.visible = count > 0;
          mesh.instanceMatrix.needsUpdate = true;
        }
        season.needsUpdate = true;
      }
    }
  }

  return {
    group,
    /** Call each frame. `seconds` is the running clock for the wind. */
    update(camera: PerspectiveCamera, seconds: number) {
      windBefore.value = windNow.value;
      windNow.value = seconds;
      sort(camera);
    },
  };
}
