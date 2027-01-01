import {
  Box3,
  InstancedMesh,
  Mesh,
  type Object3D,
  PCFShadowMap,
  Scene,
  Vector3,
  type PerspectiveCamera,
  type LoadingManager,
} from "three";
import type { WebGPURenderer } from "three/webgpu";
import roadsRaw from "../data/processed/boulder/main-campus/grounds/roads.geojson?raw";
import { surfaces } from "./districts.ts";
import { breathe } from "./early.ts";
import { SPAWN } from "./motion.ts";
import { addFoothills } from "./foothills.ts";
import { mergeStatic } from "./landmarkMesh.ts";
import { applyLook, massingReach } from "./look.ts";
import { breezeTime } from "./breeze.ts";
import { joinFar } from "./kit/farField.ts";
import { finishSamples, installFinishes } from "./kit/finishes.ts";
import { HallModel } from "./kit/site.ts";
import { createForest, createGrass, createLight, createLitter, loadSurfaces, sunDirection } from "./surfaces/index.ts";
import { plantCampus, rooted } from "./planting.ts";
import { clearOfBuses } from "./rides/route.ts";
import type { Model } from "./site.ts";
import { buildProps, campusSites, collisionRings, drawnTreads, gradedGround, openDoors, walkingSurface } from "./sites.ts";
import { underRoof } from "./interiors/list.ts";
import { layLand, measured } from "./ground/land.ts";
import { onLanding } from "./ground/landings.ts";
import { turfEdge, turfMap } from "./ground/paint.ts";
import { campusLamps, doorstep } from "./ground/lamps.ts";
import { createStreets } from "./ground/street.ts";
import { campusSurface, leedsSurface } from "./terrain.ts";
import { umcScreen } from "./halls/umc.ts";
import {
  cameraVolumes,
  type Volumes,
  buildingVisibility,
  landmarkVisibility,
  instanceVisibility,
} from "./visibility.ts";
import { createCoreBuildings } from "./worlds/boulder/main-campus/core/buildings.ts";
import { norlinScreens } from "./halls/norlin.ts";
import type { GeoCollection, LineProps } from "./worlds/boulder/main-campus/grounds/types.ts";
import { clearView } from "./worlds/boulder/main-campus/landscape/clearView.ts";
import { asPlanting } from "./worlds/boulder/main-campus/landscape/species.ts";

// This file only assembles. What each building adds is in its own module, and
// the list is in sites.ts.

/** How far windows and small building parts are drawn, in metres. */
const DETAIL_RADIUS_M = 720;

export { SPAWN };

export const roads = JSON.parse(roadsRaw) as GeoCollection<LineProps>;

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
  /** Draws the pictures that stand in for distant trees, when the textures are ready. Pass `again` if another call follows. */
  paintTrees: (renderer: WebGPURenderer, again?: boolean) => void;
  /** Draw a little less, for slow graphics chips. */
  lighten: (on: boolean) => void;
  /** Moves flags and the like. Call it before each frame. */
  animate: () => void;
  nearTrunks: NearTrunk[];
  trunks: NearTrunk[];
  /** Tree sizes, for flying round the leaves. */
  trees: { x: number; z: number; height: number; crown: number }[];
  walks: number[][][];
}

export async function createCampus(renderer: WebGPURenderer, manager: LoadingManager, camera: PerspectiveCamera): Promise<CampusWorld> {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const hillsInView = addFoothills(scene);
  const light = createLight(scene, camera, renderer);

  installFinishes();
  const land = layLand(gradedGround(measured));
  const { elevationAt } = land;
  const outdoors = buildProps(elevationAt);
  const props = outdoors.flatMap((built) => built.props ?? []);
  await breathe();
  const collision = collisionRings(outdoors);
  const surface = walkingSurface(elevationAt, outdoors);
  /** How far steps, decks and terraces lie above the ground. */
  const built = (x: number, z: number) => surface(x, z) - elevationAt(x, z);
  const doors = openDoors(surface);
  const trees = plantCampus(campusSites, collision.planting).trees.filter(clearOfBuses).filter(rooted(built, doors));
  const plantings = trees.map((tree) => asPlanting(tree, elevationAt(tree.x, tree.z)));
  await breathe();
  const forest = createForest(plantings, { mask: clearView as never, until: 3400 });
  scene.add(forest.group);
  await breathe();
  const field = campusSurface(land);
  const leeds = leedsSurface(elevationAt);
  const streets = createStreets(elevationAt);
  const turf = turfMap();
  // No blades inside buildings that can be entered.
  const grass = createGrass({ height: elevationAt, cover: (x, z) => (underRoof(x, z) || onLanding(x, z) ? 0 : turf(x, z)), edge: turfEdge });
  const litter = createLitter({ trees: plantings, height: elevationAt, cover: turf, roofed: underRoof });
  scene.add(field, leeds, streets.group, grass.group, litter.mesh);
  await breathe();

  const buildings = createCoreBuildings(elevationAt);
  for (const model of props) model.finish?.(buildings);
  const landmarks = campusSites.flatMap((site) => site.build?.(elevationAt, buildings) ?? []);
  for (const { group } of landmarks) mergeStatic(group);
  await breathe();
  const models: Model[] = [...props, ...landmarks];
  const groups = models.map(({ group }) => group);
  scene.add(buildings, ...groups, finishSamples());
  const lamps = campusLamps(elevationAt, roads, collision.walker, [...trees, ...doors.flatMap(doorstep), { ...SPAWN, clear: 6.5 }], (x, z) => built(x, z) > 0.06);
  scene.add(...lamps.meshes);
  // Before the visibility filters copy any instance colors.
  applyLook(buildings, field, ...groups);
  const halls: HallModel[] = [];
  for (const group of groups) group.traverse((child) => child instanceof HallModel && halls.push(child));
  const farHalls = joinFar(halls);
  scene.add(farHalls.group);
  const culled = (how: "whole" | "parts") =>
    models.filter(({ cull = "both" }) => cull === "both" || cull === how).map(({ group }) => group);
  const cullWhole = landmarkVisibility(culled("whole"));
  const animated = models.flatMap(({ animate }) => animate ?? []);

  const nearTrunks: NearTrunk[] = [];

  const terrainInView = buildingVisibility(field.geometry, field.geometry.userData.buildingEnds);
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
  for (const mesh of lamps.meshes) instanceBatches.push(instanceVisibility(mesh, 8, 380));
  const view = cameraVolumes(umcScreen, norlinScreens, {
    // North Dining, inset from the walls. Retain the full room and its shell.
    bounds: new Box3(new Vector3(-67.8, 2.8, 177.5), new Vector3(-26.2, 6.3, 188.7)),
    // Both doorways to the corridor.
    exit: new Box3(new Vector3(-64.4, 2.6, 188.8), new Vector3(-37, 5.5, 189.2)),
    radius: 44,
  });
  const sunlight = new Vector3();
  // True while the camera, trees and light stay where the last pass saw them.
  let settled = false;
  function cull(camera: PerspectiveCamera, clear = false) {
    // Ground and buildings run out into the haze.
    const limit = clear ? Infinity : massingReach;
    if (limit !== view.reach) settled = false;
    view.reach = limit;
    // Another hour throws other shadows into the picture, even while the camera stands still.
    if (sunlight.dot(sunDirection.value) > -0.99999) settled = false;
    sunlight.copy(sunDirection.value).negate();
    if (view.update(camera, sunlight)) settled = false;
    grass.update(camera, view);
    litter.update(camera);
    forest.update(camera, breezeTime.value, view);
    if (settled) return view;
    settled = true;
    streets.update(camera);
    cullWhole(view, view);
    farHalls.cull(camera.position, view);
    terrainInView(view);
    hillsInView(view);
    for (const cullStone of masonry) cullStone(view);
    for (const cullInstances of instanceBatches) cullInstances(view, view);
    return view;
  }
  /** Round things that stop the walker: trunks and lamp posts. */
  const stems = [...trees.map(({ x, z, trunk }) => ({ x, z, r: Math.max(0.18, trunk) })), ...lamps.posts.map(({ x, z }) => ({ x, z, r: 0.13 }))];
  // x and z for each of them, flat so the scan of all of them is quick.
  const spots = new Float64Array(stems.flatMap(({ x, z }) => [x, z]));
  const compact = (x: number, z: number) => {
    nearTrunks.length = 0;
    for (let i = 0; i < stems.length; i++)
      if ((spots[i * 2] - x) ** 2 + (spots[i * 2 + 1] - z) ** 2 <= 32 * 32)
        nearTrunks.push(stems[i]);
  };

  // Every picture has been asked for by now.
  loadSurfaces(manager);

  return {
    scene,
    light,
    solids: [field, leeds, streets.group, buildings, ...groups],
    elevationAt: surface,
    treadAt: drawnTreads(elevationAt, outdoors),
    cameraRings: collision.camera,
    rings: collision.walker,
    compact,
    paintTrees: forest.prepare,
    cull,
    lighten(on) {
      grass.shorten(on);
      light.coarsen(on);
    },
    nearTrunks,
    trees,
    trunks: stems,
    walks: [
      ...roads.features
        .filter((f) => !f.properties.tunnel && ["path", "cycle"].includes(f.properties.class))
        .map((f) => f.geometry.coordinates as number[][]),
      ...surfaces.streets.filter((s) => s.kind !== "road").map((s) => s.line),
    ],
    animate: () => animated.forEach((step) => step()),
  };
}
