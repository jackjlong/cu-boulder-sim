import {
  InstancedMesh,
  Mesh,
  type Object3D,
  PCFShadowMap,
  Scene,
  Vector3,
  type PerspectiveCamera,
  type Group,
  type LoadingManager,
} from "three";
import type { WebGPURenderer } from "three/webgpu";
import greensRaw from "../data/processed/boulder/main-campus/grounds/greens.geojson?raw";
import plazasRaw from "../data/processed/boulder/main-campus/grounds/plazas.geojson?raw";
import roadsRaw from "../data/processed/boulder/main-campus/grounds/roads.geojson?raw";
import { surfaces } from "./districts.ts";
import { addFoothills } from "./foothills.ts";
import { mergeStatic } from "./landmarkMesh.ts";
import { applyLook, massingReach } from "./look.ts";
import { breezeTime } from "./breeze.ts";
import { finishSamples, installFinishes } from "./kit/finishes.ts";
import { createForest, createLight, loadSurfaces, sunDirection } from "./surfaces/index.ts";
import { plantCampus } from "./planting.ts";
import { clearOfBuses } from "./rides/route.ts";
import type { Model } from "./site.ts";
import { buildProps, campusSites, collisionRings, drawnTreads, gradedGround, walkingSurface } from "./sites.ts";
import { underRoof } from "./interiors/list.ts";
import { interpolateCells, continuousHeight, campusSurface, groundsMap, lawnBlades, leedsSurface } from "./terrain.ts";
import { umcScreen } from "./umc.ts";
import {
  cameraVolumes,
  type Volumes,
  buildingVisibility,
  landmarkVisibility,
  terrainVisibility,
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
import { clearView } from "./worlds/boulder/main-campus/landscape/clearView.ts";
import { asPlanting } from "./worlds/boulder/main-campus/landscape/species.ts";

// This file only assembles. What each building adds is in its own module, and
// the list is in sites.ts.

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
  light: ReturnType<typeof createLight>;
  /** Buildings and ground, which take light from the sky. Trees are left out. */
  solids: Object3D[];
  elevationAt: (x: number, z: number) => number;
  /** The drawn step under a sole, or null away from stairs. */
  treadAt: (x: number, z: number) => number | null;
  rings: { x: number; z: number }[][];
  cameraRings: { x: number; z: number }[][];
  cull: (camera: PerspectiveCamera, clear?: boolean) => Volumes;
  /** Notes the trunks near the walker. */
  compact: (x: number, z: number) => void;
  /** Draws the pictures that stand in for distant trees. Call once, when the textures are ready. */
  paintTrees: (renderer: WebGPURenderer) => void;
  /** Moves flags and the like. Call it before each frame. */
  animate: () => void;
  nearTrunks: NearTrunk[];
  trunks: NearTrunk[];
  /** Tree sizes, for flying round the leaves. */
  trees: { x: number; z: number; height: number; crown: number }[];
  walks: number[][][];
}

export function createCampus(renderer: WebGPURenderer, manager: LoadingManager, camera: PerspectiveCamera): CampusWorld {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const hillsInView = addFoothills(scene, manager, (x, z) => elevationAt(x, z));
  const light = createLight(scene, camera, renderer);

  installFinishes();
  const elevationAt = gradedGround(buildElevation());
  const outdoors = buildProps(elevationAt);
  const props = outdoors.flatMap((built) => built.props ?? []);
  const collision = collisionRings(outdoors);
  const fields = campusSites.flatMap((site) => (site.field ? [site.field] : []));
  const ground = groundsMap(roads, JSON.parse(plazasRaw) as GeoCollection<PlazaProps>, greens, fields);
  const trees = plantCampus(campusSites, collision.planting, ground).trees.filter(clearOfBuses);
  const forest = createForest(trees.map((tree) => asPlanting(tree, elevationAt(tree.x, tree.z))), { mask: clearView as never });
  scene.add(forest.group);
  const field = campusSurface(elevationAt, ground.finish(trees, collision.shade), ground.outer);
  const leeds = leedsSurface(elevationAt, ground.patch);
  // No blades inside buildings that can be entered.
  const grass = lawnBlades(field, leeds, (x, z) => (underRoof(x, z) ? 0 : ground.turf(x, z)));
  scene.add(field, leeds, grass.group);

  const buildings = createCoreBuildings(elevationAt);
  for (const model of props) model.finish?.(buildings);
  const landmarks = campusSites.flatMap((site) => site.build?.(elevationAt, buildings) ?? []);
  for (const { group } of landmarks) mergeStatic(group);
  const models: Model[] = [...props, ...landmarks];
  const groups = models.map(({ group }) => group);
  scene.add(buildings, ...groups, finishSamples());
  // Before the visibility filters copy any instance colors.
  applyLook(buildings, field, ...groups);
  const terrace = buildings.getObjectByName("norlin-west-terrace") as Group;
  const culled = (how: "whole" | "parts") =>
    models.filter(({ cull = "both" }) => cull === "both" || cull === how).map(({ group }) => group);
  const cullWhole = landmarkVisibility([...culled("whole"), terrace]);
  const animated = models.flatMap(({ animate }) => animate ?? []);

  const nearTrunks: NearTrunk[] = [];

  const terrainInView = terrainVisibility(field.geometry);
  const masonry = [...buildings.children, ...field.children].flatMap((child) => {
    if (!(child instanceof Mesh)) return [];
    const ends = child.geometry.userData.buildingEnds;
    if (!ends?.length) return [];
    const filter = buildingVisibility(child.geometry, ends);
    return [
      (view: Volumes) => {
        filter(view, child.castShadow ? view : undefined);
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
  function cull(camera: PerspectiveCamera, clear = false) {
    // Ground and buildings run out into the haze.
    const limit = clear ? Infinity : massingReach;
    if (limit !== view.reach) settled = false;
    view.reach = limit;
    sunlight.copy(sunDirection.value).negate();
    grass.update(camera);
    if (view.update(camera, sunlight)) settled = false;
    forest.update(camera, breezeTime.value, view);
    if (settled) return view;
    settled = true;
    cullWhole(view, view);
    terrainInView(view);
    hillsInView(view);
    for (const cullStone of masonry) cullStone(view);
    for (const cullInstances of instanceBatches) cullInstances(view, view);
    return view;
  }
  // x and z for each tree, flat so the scan of all of them is quick.
  const spots = new Float64Array(trees.flatMap((tree) => [tree.x, tree.z]));
  const compact = (x: number, z: number) => {
    nearTrunks.length = 0;
    for (let i = 0; i < trees.length; i++)
      if ((spots[i * 2] - x) ** 2 + (spots[i * 2 + 1] - z) ** 2 <= 32 * 32)
        nearTrunks.push({ x: spots[i * 2], z: spots[i * 2 + 1], r: Math.max(0.18, trees[i].trunk) });
  };

  // Every picture has been asked for by now.
  loadSurfaces(manager);

  return {
    scene,
    light,
    solids: [field, leeds, buildings, ...groups],
    elevationAt: walkingSurface(elevationAt, outdoors),
    treadAt: drawnTreads(elevationAt, outdoors),
    cameraRings: collision.camera,
    rings: collision.walker,
    compact,
    paintTrees: forest.prepare,
    cull,
    nearTrunks,
    trees,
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
