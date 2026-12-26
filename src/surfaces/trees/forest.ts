import {
  DynamicDrawUsage,
  Frustum,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Sphere,
  Vector3,
  type BufferGeometry,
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
type Batch = { meshes: InstancedMesh[]; seasons: InstancedBufferAttribute[] };

export type ForestOptions = {
  /** Different shapes grown per species. */
  shapes?: number;
  /** Metres at which trees drop to the middle and the far model. */
  steps?: [number, number];
};

/** Any number of trees and shrubs, instanced, each drawn at the detail its distance needs. */
export function createForest(plantings: Planting[], { shapes = 3, steps = [32, 95] }: ForestOptions = {}) {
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
  const batches: { placed: Placed[]; levels: Batch[] }[] = [];
  for (const { model, species, placed } of kinds.values()) {
    let pair = materials.get(species);
    if (!pair) materials.set(species, (pair = [barkMaterial(species), foliageMaterial(species)]));
    const levels = model.levels.map(({ wood, leaves }, level): Batch => {
      const season = new InstancedBufferAttribute(new Float32Array(placed.length * 3), 3).setUsage(DynamicDrawUsage);
      const parts = [[wood, pair![0]], [leaves, pair![1]]] as [BufferGeometry, Material][];
      // Small shrubs keep no wood in the far model.
      const meshes = parts.filter(([geometry]) => geometry.index!.count).map(([geometry, material]) => {
        const leafy = geometry === leaves;
        if (leafy) geometry.setAttribute("season", season);
        const mesh = new InstancedMesh(geometry, material, placed.length);
        mesh.name = `${species}-${leafy ? "leaves" : "wood"}-${level}`;
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.count = 0;
        group.add(mesh);
        return mesh;
      });
      return { meshes, seasons: [season] };
    });
    batches.push({ placed, levels });
  }

  const frustum = new Frustum();
  const seen = new Matrix4();
  const ball = new Sphere();
  const before = new Matrix4();
  /** Pick a level for every tree in or near the view. Trees just outside still cast their shadows in. */
  function sort(camera: PerspectiveCamera) {
    if (before.equals(camera.matrixWorld)) return;
    before.copy(camera.matrixWorld);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    frustum.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    for (const { placed, levels } of batches) {
      const counts = [0, 0, 0];
      for (const tree of placed) {
        const away = tree.centre.distanceTo(camera.position) - tree.reach;
        ball.center.copy(tree.centre);
        ball.radius = tree.reach * 2.4;
        if (away > 6 && !frustum.intersectsSphere(ball)) continue;
        const level = away < steps[0] ? 0 : away < steps[1] ? 1 : 2;
        const slot = counts[level]++;
        const { meshes, seasons } = levels[level];
        for (const mesh of meshes) tree.matrix.toArray(mesh.instanceMatrix.array, slot * 16);
        seasons[0].setXYZ(slot, ...tree.season);
      }
      levels.forEach(({ meshes, seasons }, level) => {
        for (const mesh of meshes) {
          mesh.count = counts[level];
          mesh.visible = counts[level] > 0;
          mesh.instanceMatrix.needsUpdate = true;
        }
        seasons[0].needsUpdate = true;
      });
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
