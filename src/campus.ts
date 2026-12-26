import {
  BackSide,
  BufferGeometry,
  Color,
  CustomToneMapping,
  DirectionalLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  PCFSoftShadowMap,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
  type Camera,
  type Frustum,
  type Group,
  type LoadingManager,
} from "three";
import greensRaw from "../data/processed/boulder/main-campus/grounds/greens.geojson?raw";
import plazasRaw from "../data/processed/boulder/main-campus/grounds/plazas.geojson?raw";
import roadsRaw from "../data/processed/boulder/main-campus/grounds/roads.geojson?raw";
import { campusDaylight } from "./daylight.ts";
import { surfaces } from "./districts.ts";
import { addFoothills } from "./foothills.ts";
import { mergeStatic } from "./landmarkMesh.ts";
import { applyLook, installLook, massingReach } from "./look.ts";
import { plantCampus } from "./planting.ts";
import type { Model } from "./site.ts";
import { buildProps, campusSites, collisionRings, gradedGround, walkingSurface } from "./sites.ts";
import { interpolateCells, continuousHeight, campusSurface, groundsMap, lawnBlades } from "./terrain.ts";
import { umcScreen } from "./umc.ts";
import {
  cameraVolumes,
  type Volumes,
  buildingVisibility,
  landmarkVisibility,
  terrainVisibility,
  dynamicVisibility,
  instanceVisibility,
} from "./visibility.ts";
import { createCoreBuildings } from "./worlds/boulder/main-campus/core/buildings.ts";
import { norlinScreens } from "./worlds/boulder/main-campus/core/norlin.ts";
import { fromCoordinate } from "./worlds/boulder/main-campus/grounds/coordinates.ts";
import type {
  GeoCollection,
  GreenProps,
  LineProps,
  PlazaProps,
} from "./worlds/boulder/main-campus/grounds/types.ts";
import {
  createMainCampusLandscape,
  type CanopyTier,
} from "./worlds/boulder/main-campus/landscape/createLandscape.ts";
import { farCanopy } from "./worlds/boulder/main-campus/landscape/farCanopy.ts";
import type { TreeInstance } from "./worlds/boulder/main-campus/landscape/types.ts";

// This file only assembles. What each building adds is in its own module, and
// the list is in sites.ts.

/** Full population radius. Selected distant crowns frame the longer sightlines. */
const TREE_RADIUS_M = 190;
/** How far windows and small building parts are drawn, in metres. */
const DETAIL_RADIUS_M = 720;

/** Norlin Quadrangle, on the open lawn west of the library. */
export const SPAWN = { x: -100.75, z: -1.12 };

export const roads = JSON.parse(roadsRaw) as GeoCollection<LineProps>;
const greens = JSON.parse(greensRaw) as GeoCollection<GreenProps>;

interface NearTrunk {
  x: number;
  z: number;
  r: number;
}

export interface CampusWorld {
  scene: Scene;
  sun: DirectionalLight;
  daylight: ReturnType<typeof campusDaylight>;
  elevationAt: (x: number, z: number) => number;
  rings: { x: number; z: number }[][];
  cameraRings: { x: number; z: number }[][];
  cull: (camera: Camera, clear?: boolean) => Volumes;
  compact: (x: number, z: number) => void;
  /** Moves flags and the like. Call it before each frame. */
  animate: () => void;
  nearTrunks: NearTrunk[];
  trunks: NearTrunk[];
  walks: number[][][];
}

export function createCampus(renderer: WebGLRenderer, manager: LoadingManager): CampusWorld {
  renderer.outputColorSpace = SRGBColorSpace;
  // The curve in look.ts keeps each surface on its palette hue. Filmic
  // curves mute the reds and crush the shade.
  renderer.toneMapping = CustomToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  // Before any material compiles, because the ground shader uses its noise.
  installLook();
  const scene = new Scene();
  const hillsInView = addFoothills(scene, manager, (x, z) => elevationAt(x, z));
  const loader = new TextureLoader(manager);
  scene.environment = outdoorEnvironment(renderer);
  scene.environmentIntensity = 0.46;

  const mobile = Math.min(window.innerWidth, window.innerHeight) < 760;
  // Ground and buildings run out into the haze. Phones stop sooner.
  const massing = massingReach(mobile);
  const sun = new DirectionalLight(0xffdfb5, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1536 : 3072, mobile ? 1536 : 3072);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 340;
  sun.shadow.camera.left = -94;
  sun.shadow.camera.right = 94;
  sun.shadow.camera.top = 94;
  sun.shadow.camera.bottom = -94;
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00014;
  sun.shadow.normalBias = 0.035;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  scene.add(sun);
  scene.add(sun.target);

  const daylight = campusDaylight(scene, renderer, sun);

  const elevationAt = gradedGround(buildElevation());
  const outdoors = buildProps(elevationAt);
  const props = outdoors.flatMap((built) => built.props ?? []);
  const collision = collisionRings(outdoors);
  const fields = campusSites.flatMap((site) => (site.field ? [site.field] : []));
  const ground = groundsMap(roads, JSON.parse(plazasRaw) as GeoCollection<PlazaProps>, greens, mobile, fields);
  const { trees, detailed } = plantCampus(campusSites, collision.planting, ground);
  // The same continuous surface carries both lawns and paths here.
  const landscape = createMainCampusLandscape({ trees });
  scene.add(landscape);
  const field = campusSurface(elevationAt, ground.finish(trees, collision.shade), loader, ground.outer);
  const grass = lawnBlades(field, mobile, ground.outer);
  scene.add(field, grass.mesh);

  const buildings = createCoreBuildings(elevationAt);
  for (const model of props) model.finish?.(buildings);
  const landmarks = campusSites.flatMap((site) => site.build?.(elevationAt, buildings) ?? []);
  for (const { group } of landmarks) mergeStatic(group);
  const models: Model[] = [...props, ...landmarks];
  const groups = models.map(({ group }) => group);
  scene.add(buildings, ...groups);
  // Before the visibility filters copy any instance colors.
  applyLook(buildings, field, ...groups);
  const terrace = buildings.getObjectByName("norlin-west-terrace") as Group;
  const culled = (how: "whole" | "parts") =>
    models.filter(({ cull = "both" }) => cull === "both" || cull === how).map(({ group }) => group);
  const cullWhole = landmarkVisibility([...culled("whole"), terrace]);
  const animated = models.flatMap(({ animate }) => animate ?? []);

  const nearTrunks: NearTrunk[] = [];

  const tiers = landscape.userData.tiers as CanopyTier[];
  const treesInView = tiers.flatMap(({ mesh }) => [
    dynamicVisibility(mesh, 0.6),
    dynamicVisibility(mesh.userData.far as InstancedMesh, 0.6),
  ]);
  const terrainInView = terrainVisibility(field.geometry);
  const masonry = [...buildings.children, ...field.children].flatMap((child) => {
    if (!(child instanceof Mesh)) return [];
    const ends = child.geometry.userData.buildingEnds;
    if (!ends?.length) return [];
    const filter = buildingVisibility(child.geometry, ends);
    return [
      (view: Volumes, light: Frustum) => {
        filter(view, child.castShadow ? light : undefined);
        child.visible = child.geometry.drawRange.count !== 0;
      },
    ];
  });
  const instanceBatches = buildings.children
    .filter(
      (child): child is InstancedMesh => child instanceof InstancedMesh && child.name.startsWith("window-"),
    )
    .map((mesh) => instanceVisibility(mesh, 24, DETAIL_RADIUS_M));
  // Rigid detail batches can span multiple blocks, including parts
  // behind the camera. Local transforms are fixed after construction.
  for (const group of culled("parts")) {
    group.traverse((child) => {
      if (child instanceof InstancedMesh && child.count > 16)
        instanceBatches.push(instanceVisibility(child, 16, DETAIL_RADIUS_M));
    });
  }
  const view = cameraVolumes(umcScreen, norlinScreens(terrace));
  terrace.getObjectByName("norlin-sandstone")!.renderOrder = -2;
  const sunlight = new Vector3();
  // True while the camera, trees and light stay where the last pass saw them.
  let settled = false;
  function cull(camera: Camera, clear = false) {
    const limit = clear ? Infinity : massing;
    if (limit !== view.reach) settled = false;
    view.reach = limit;
    // Turning or resizing while standing still can reveal new shadows
    // before the next scheduled refresh. The initial probe keeps all casters.
    sunlight.subVectors(sun.target.position, sun.position);
    if (view.update(camera, sunlight)) {
      sun.shadow.needsUpdate = true;
      settled = false;
    }
    if (settled) return view;
    settled = true;
    cullWhole(view, sun.shadow.getFrustum());
    for (const batch of treesInView) batch.cull(view);
    grass.update(view, camera.position);
    terrainInView(view);
    hillsInView(view);
    for (const cullStone of masonry) cullStone(view, sun.shadow.getFrustum());
    for (const cullInstances of instanceBatches) cullInstances(view, sun.shadow.getFrustum());
    return view;
  }
  // Hold the west stand and scattered tall specimens through the outer haze.
  const range = new Map<TreeInstance, number>();
  for (const tree of trees) {
    const west = tree.x < -220 && tree.x > -348 && Math.abs(tree.z) < 32;
    const specimen = tree.height > 14 && Math.floor(tree.x * 31 + tree.z * 17) % 4 === 0;
    range.set(tree, west || specimen ? 340 : TREE_RADIUS_M);
  }
  // Simple crowns take over where the detailed trees fade out.
  const horizonTrees = farCanopy(trees, elevationAt, (tree) => range.get(tree)!, massing);
  scene.add(horizonTrees.group);
  instanceBatches.push(...horizonTrees.filters);
  // Trees never move, so keep the place and tint of each one near the walker.
  // x, z and range for each tree, flat so the scan of all of them is quick.
  const spots = new Float64Array(trees.flatMap((tree) => [tree.x, tree.z, range.get(tree)!]));
  type Pose = { matrix: Matrix4; tint: Color } | null;
  const poses: (Pose[] | undefined)[] = trees.map(() => undefined);
  const poseOf = (tree: TreeInstance): Pose[] =>
    tiers.map(({ accepts, place, tint }) => {
      if (!accepts(tree)) return null;
      const matrix = new Matrix4();
      place(tree, matrix, elevationAt(tree.x, tree.z) + 0.03);
      return { matrix, tint: new Color(tint(tree)) };
    });
  const compact = (x: number, z: number) => {
    settled = false;
    horizonTrees.compact(x, z);
    const near: number[] = [];
    for (let i = 0; i < trees.length; i++) {
      const dx = spots[i * 3] - x;
      const dz = spots[i * 3 + 1] - z;
      if (dx * dx + dz * dz <= spots[i * 3 + 2] ** 2) {
        near.push(i);
        poses[i] ??= poseOf(trees[i]);
      } else poses[i] = undefined;
    }
    nearTrunks.length = 0;
    const shadow2 = 72 * 72;
    for (const [t, tier] of tiers.entries()) {
      const far = tier.mesh.userData.far as InstancedMesh;
      let nearCount = 0;
      let farCount = 0;
      for (const i of near) {
        const pose = poses[i]![t];
        if (!pose) continue;
        const tree = trees[i];
        const dx = tree.x - x;
        const dz = tree.z - z;
        const casting = dx * dx + dz * dz <= shadow2 || detailed.has(tree);
        const mesh = casting ? tier.mesh : far;
        const index = casting ? nearCount : farCount;
        mesh.setMatrixAt(index, pose.matrix);
        mesh.geometry.getAttribute("treeRange").setX(index, spots[i * 3 + 2]);
        mesh.setColorAt(index, pose.tint);
        if (casting) nearCount += 1;
        else farCount += 1;
      }
      tier.mesh.count = nearCount;
      far.count = farCount;
    }
    for (const batch of treesInView) batch.refresh();
    for (const i of near) {
      const tree = trees[i];
      if ((tree.x - x) ** 2 + (tree.z - z) ** 2 > 32 * 32) continue;
      nearTrunks.push({ x: tree.x, z: tree.z, r: Math.max(0.18, tree.trunk) });
    }
  };

  separateBindings(scene);

  return {
    scene,
    sun,
    daylight,
    elevationAt: walkingSurface(elevationAt, outdoors),
    cameraRings: collision.camera,
    rings: collision.walker,
    compact,
    cull,
    nearTrunks,
    trunks: trees
      .map(({ x, z, trunk }) => ({ x, z, r: Math.max(0.18, trunk) })),
    walks: [
      ...roads.features
        .filter((f) => !f.properties.tunnel && ["path", "cycle"].includes(f.properties.class))
        .map((f) => f.geometry.coordinates as number[][]),
      ...surfaces.streets.filter((s) => s.kind !== "road").map((s) => s.line),
    ],
    animate: () => animated.forEach((step) => step()),
  };
}

/** three keeps attribute bindings per geometry, so instanced meshes sharing one
 * rebind everything at each draw. Give each its own object over the same buffers. */
function separateBindings(scene: Scene) {
  const taken = new Set<BufferGeometry>();
  scene.traverse((child) => {
    if (!(child instanceof InstancedMesh)) return;
    const shared = child.geometry as BufferGeometry;
    if (!taken.has(shared)) {
      taken.add(shared);
      return;
    }
    const own = new BufferGeometry();
    own.setIndex(shared.index);
    for (const [name, attribute] of Object.entries(shared.attributes)) own.setAttribute(name, attribute);
    own.groups = shared.groups;
    own.boundingBox = shared.boundingBox;
    own.boundingSphere = shared.boundingSphere;
    child.geometry = own;
  });
}

function outdoorEnvironment(renderer: WebGLRenderer) {
  const sky = new Scene();
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new Color(0x8fb4d4) },
      horizon: { value: new Color(0xf2d2ae) },
      ground: { value: new Color(0x6e7a62) },
    },
    vertexShader:
      "varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader:
      "varying vec3 vW; uniform vec3 top; uniform vec3 horizon; uniform vec3 ground; void main(){ float h = normalize(vW).y; vec3 c = mix(horizon, top, smoothstep(0.0, 0.45, h)); c = mix(ground, c, smoothstep(-0.4, 0.08, h)); gl_FragColor = vec4(c, 1.0); }",
  });
  sky.add(new Mesh(new SphereGeometry(40, 20, 14), material));
  const pmrem = new PMREMGenerator(renderer);
  const texture = pmrem.fromScene(sky, 0.04).texture;
  pmrem.dispose();
  material.dispose();
  return texture;
}

function buildElevation(): (x: number, z: number) => number {
  const cell = 12;
  const grid = new Map<string, { sum: number; n: number }>();
  const add = (x: number, y: number, z: number) => {
    const key = `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
    const slot = grid.get(key);
    if (slot) {
      slot.sum += y;
      slot.n += 1;
    } else grid.set(key, { sum: y, n: 1 });
  };

  for (const feature of roads.features) {
    for (const position of feature.geometry.coordinates as number[][]) {
      const point = fromCoordinate(position);
      add(point.x, point.y, point.z);
    }
  }
  for (const feature of greens.features) {
    const ring = (feature.geometry.coordinates as number[][][])[0];
    for (const position of ring) {
      const point = fromCoordinate(position);
      add(point.x, point.y, point.z);
    }
  }
  const height = new Map<string, number>();
  for (const [key, slot] of grid) height.set(key, slot.sum / slot.n);
  return continuousHeight(interpolateCells(height, cell), cell);
}
