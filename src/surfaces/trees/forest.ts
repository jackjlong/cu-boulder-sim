import { bool } from "three/tsl";
import {
  BufferGeometry,
  Frustum,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Sphere,
  Vector3,
  type Node,
  type PerspectiveCamera,
  type WebGPURenderer,
} from "three/webgpu";
import { sunDirection } from "../frame.ts";
import type { SurfaceMaterial } from "../material.ts";
import { barkMaterial, foliageMaterial } from "./foliage.ts";
import { growTree, randomFrom, type Species, type TreeModel } from "./grow.ts";
import { liftOf, withLift, type Crown } from "./lift.ts";
import { createPortraits, treeEye, type Portrait } from "./portraits.ts";
import { windBefore, windNow } from "./wind.ts";

export type Planting = Crown & {
  x: number;
  /** Ground height at the trunk. */
  y: number;
  z: number;
  /** Crown radius in metres. Left out, the species' own shape is kept. */
  radius?: number;
  /** 0 summer green to 1 fully turned. */
  turned?: number;
  /** Turns red and not yellow. */
  red?: boolean;
};

type Placed = { matrix: Matrix4; season: [number, number, number]; root: Vector3; centre: Vector3; reach: number };
type Batch = { meshes: InstancedMesh[]; season: InstancedBufferAttribute; count: number };

/** Layers that only shadow cameras draw. Trees throw their shadows from lighter models, sorted by distance, so each
 * shadow map draws only the trees that can reach it. */
export const SHADE = { near: 1, middle: 2, far: 3 };
/** Every shadow map draws this layer and the eye does not. For buildings whose shadow has a simpler shape of its own. */
export const SHADE_LAYER = 4;
/** Trees nearer than this can shade the first 16 m while the sun is well up. Under a low sun light.ts takes them all. */
const NEAR_SHADE = 40;
/** The leaves of a flat picture come in this many metres before the model's go. Its leaves do not lie quite over the model's, so
 * without a start the crown thins halfway, and with a long one it swells. */
const LEAD = 1;

/** Kinds that need just one shape: few of them stand on the map, or their shapes look alike from a few metres. */
const PLAIN: Species[] = ["ash", "spruce", "lilac"];

export type ForestOptions = {
  /** Different shapes grown per species. Every shape has a row in the picture of far trees, which takes 8 MB. */
  shapes?: number;
  /** Metres at which trees change from the full model to the lighter one, and then to a flat picture. */
  steps?: [number, number];
  /** Trees farther than this throw no shadow, in metres. */
  shadowRange?: number;
  /** Trees farther than this are not drawn, in metres. */
  until?: number;
  /** Where leaves and wood may be drawn, such as not in front of the walker. */
  mask?: Node<"bool">;
};

/** A test for what is in sight, such as the game's own view volumes. */
export type Sight = { sphere(s: Sphere): boolean; castsIntoView(s: Sphere): boolean };

/** Any number of trees and shrubs, instanced, each drawn at the detail its distance needs. */
export function createForest(
  plantings: Planting[],
  { shapes = 2, steps = [22, 44], shadowRange = 260, until = 1500, mask }: ForestOptions = {},
) {
  const group = new Group();
  group.name = "forest";
  const random = randomFrom(5);
  const kinds = new Map<string, { model: TreeModel; species: Species; placed: Placed[] }>();
  const portraits: Portrait[] = [];
  const turn = new Quaternion();
  const axis = new Vector3(0, 1, 0);
  for (const plant of plantings) {
    const shape = Math.floor(random() * (PLAIN.includes(plant.species) ? 1 : shapes));
    const key = plant.species + shape;
    let kind = kinds.get(key);
    if (!kind) kinds.set(key, (kind = { model: growTree(plant.species, shape + 1), species: plant.species, placed: [] }));
    const tall = plant.height / kind.model.height;
    const wide = plant.radius ? plant.radius / kind.model.radius : tall * (0.94 + random() * 0.12);
    const yaw = random() * Math.PI * 2;
    turn.setFromAxisAngle(axis, yaw);
    const root = new Vector3(plant.x, plant.y, plant.z);
    const season: Placed["season"] = [plant.turned ?? 0, (random() - 0.5) * 0.3 + (plant.red ? 1 : 0), 0.88 + random() * 0.24];
    const lift = liftOf(plant);
    kind.placed.push({
      matrix: new Matrix4().compose(root, turn, new Vector3(wide, tall, wide)),
      season: withLift(season, lift, yaw),
      root,
      centre: root.clone().setY(plant.y + plant.height / 2),
      reach: Math.hypot(plant.height / 2, kind.model.radius * wide * 1.15),
    });
    portraits.push({ x: plant.x, y: plant.y, z: plant.z, yaw, wide, tall, season, lift, species: plant.species, model: kind.model });
  }
  const [close, middle] = steps;
  const bands = [3, 5];
  const far = createPortraits(portraits, { from: middle, band: bands[1], lead: LEAD, until, shadowRange, shadeLayer: SHADE.far });
  group.add(far.group);

  /** Trees farther than this are flat pictures only. */
  const reach = middle;
  const materials = new Map<Species, [SurfaceMaterial, SurfaceMaterial]>();
  const masked = (material: SurfaceMaterial & { maskNode?: unknown; maskShadowNode?: unknown }) => {
    if (mask) {
      material.maskNode = mask.and(material.maskNode as Node<"bool">);
      material.maskShadowNode = bool(true);
    }
    return material;
  };
  const batches: { placed: Placed[]; seen: Batch[]; shade: Batch[] }[] = [];
  for (const { model, species, placed } of kinds.values()) {
    let pair = materials.get(species);
    if (!pair) materials.set(species, (pair = [masked(barkMaterial(species)), masked(foliageMaterial(species))]));
    const room = mostWithin(placed, reach);
    const batch = (level: number, layer = 0): Batch => {
      const shade = layer > 0;
      const { wood, leaves } = model.levels[level];
      const season = new InstancedBufferAttribute(new Float32Array(room * 4), 4);
      const parts = [[wood, pair![0]], [leaves, pair![1]]] as [BufferGeometry, SurfaceMaterial][];
      // Small shrubs keep no wood in the far model.
      const meshes = parts.filter(([geometry]) => geometry.index!.count).map(([source, material]) => {
        // Same numbers on the card, but each batch has its own list of trees.
        const geometry = new BufferGeometry();
        geometry.setIndex(source.index);
        for (const name in source.attributes) geometry.setAttribute(name, source.attributes[name]);
        geometry.setAttribute("season", season);
        const mesh = new InstancedMesh(geometry, material, room);
        mesh.name = `${species}-${source === leaves ? "leaves" : "wood"}-${level}${shade ? "-shade-" + layer : ""}`;
        mesh.castShadow = shade;
        mesh.receiveShadow = !shade;
        if (shade) mesh.layers.set(layer);
        mesh.frustumCulled = false;
        mesh.count = 0;
        mesh.visible = false;
        group.add(mesh);
        return mesh;
      });
      return { meshes, season, count: 0 };
    };
    batches.push({ placed, seen: [batch(0), batch(1)], shade: [batch(1, SHADE.near), batch(2, SHADE.near), batch(2, SHADE.middle)] });
  }

  const frustum = new Frustum();
  const view = new Matrix4();
  const ball = new Sphere();
  const before = new Matrix4();
  const lens = new Matrix4();
  /** The sun the shadows were last picked for. */
  const sorted = new Vector3();
  const add = (batch: Batch, tree: Placed, share: number) => {
    for (const mesh of batch.meshes) tree.matrix.toArray(mesh.instanceMatrix.array, batch.count * 16);
    batch.season.setXYZW(batch.count++, ...tree.season, share);
  };
  /** 0 before a change of model, 1 after it. The flat picture has taken over by `middle`, each leaf coming in as the model's goes. */
  const past = (away: number, step: number) => {
    const from = step ? middle - bands[1] : close - bands[0];
    const t = Math.min(1, Math.max(0, (away - from) / (step ? bands[1] : 2 * bands[0])));
    return t * t * (3 - 2 * t);
  };
  const own: Sight = {
    sphere: (s) => frustum.intersectsSphere(s),
    castsIntoView: (s) => frustum.intersectsSphere(ball.set(s.center, s.radius * 2.4)),
  };
  const bound = new Sphere();
  /** Pick a model for every tree in the view. Trees just outside it only throw their shadows in. */
  function sort(camera: PerspectiveCamera, sight: Sight) {
    if (before.equals(camera.matrixWorld) && lens.equals(camera.projectionMatrix) && sorted.equals(sunDirection.value)) return;
    sorted.copy(sunDirection.value);
    before.copy(camera.matrixWorld);
    lens.copy(camera.projectionMatrix);
    treeEye.value.copy(camera.position);
    if (sight === own) {
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    }
    const { x, z } = camera.position;
    for (const { placed, seen, shade } of batches) {
      for (const batch of seen) batch.count = 0;
      for (const batch of shade) batch.count = 0;
      for (const tree of placed) {
        const dx = tree.root.x - x;
        const dz = tree.root.z - z;
        if (dx * dx + dz * dz > reach * reach) continue;
        const away = Math.sqrt(dx * dx + dz * dz);
        bound.center.copy(tree.centre);
        bound.radius = tree.reach;
        if (sight.sphere(bound)) {
          const first = past(away, 0);
          const second = past(away, 1);
          // Two models share a tree while it changes, one taking the leaves the other drops.
          if (first < 1) add(seen[0], tree, first ? -first : 1);
          if (first > 0 && second < 1) add(seen[1], tree, first < 1 ? first : second ? -second : 1);
        }
        if (away < middle && sight.castsIntoView(bound)) add(shade[away < close ? 0 : away < NEAR_SHADE ? 1 : 2], tree, 1);
      }
      for (const { meshes, season, count } of [...seen, ...shade]) {
        for (const mesh of meshes) {
          mesh.count = count;
          mesh.visible = count > 0;
          upload(mesh.instanceMatrix, count);
        }
        upload(season, count);
      }
    }
  }

  return {
    group,
    /** Paint the distant trees. Call once, after `surfacesReady()` and before the first frame. */
    prepare: (renderer: WebGPURenderer) => far.paint(renderer),
    /** Call each frame. `seconds` is the running clock for the wind. */
    update(camera: PerspectiveCamera, seconds: number, sight: Sight = own) {
      windBefore.value = windNow.value;
      windNow.value = seconds;
      sort(camera, sight);
    },
  };
}

/** A number of trees that no circle of radius `reach` can exceed, wherever it lies. Any two trees in such a circle stand
 * within twice `reach` of each other, so the most neighbors one tree has at that distance is enough. */
function mostWithin(placed: Placed[], reach: number) {
  // A little over, so rounding cannot leave a tree out.
  const apart = 2.01 * reach;
  // From west to east, so each tree only looks at the strip around it.
  const roots = placed.map(({ root }) => root).sort((a, b) => a.x - b.x);
  let most = 0;
  let first = 0;
  for (const { x, z } of roots) {
    while (x - roots[first].x > apart) first++;
    let near = 0;
    for (let i = first; i < roots.length && roots[i].x - x <= apart; i++)
      if ((roots[i].x - x) ** 2 + (roots[i].z - z) ** 2 <= apart * apart) near++;
    most = Math.max(most, near);
  }
  return most;
}

/** Send only the trees in use. The buffers keep the static usage they are made with, because three sends a dynamic one
 * again at every render, changed or not. */
function upload(attribute: InstancedBufferAttribute, count: number) {
  if (!count) return;
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0, count * attribute.itemSize);
  attribute.needsUpdate = true;
}
