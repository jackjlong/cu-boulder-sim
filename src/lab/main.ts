import { LoadingManager, PerspectiveCamera, Scene, WebGPURenderer } from "three/webgpu";
import { campusTime, createLight } from "../surfaces/light.ts";
import { createPipeline, exposure } from "../surfaces/pipeline.ts";
import { target } from "../surfaces/shelter.ts";
import { loadSurfaces, surfacesReady } from "../surfaces/textures.ts";
import { koelbelFront } from "./koelbelFront.ts";
import { planting } from "./planting.ts";
import { createGrass } from "../surfaces/grass.ts";
import { createForest } from "../surfaces/trees/forest.ts";
import { createSite, createSwatches, ground, turfCover } from "./site.ts";

// Options in the address: ?photo sets the sun of the reference photo. ?noao, ?notraa switch effects off.
const query = new URLSearchParams(location.search);
const photoTime = new Date("2025-06-26T17:27:34Z");

type View = { x: number; y: number | null; z: number; yaw: number; pitch: number; hfov: number };
/** "Formal south entry, 2025" in docs/MAIN_CAMPUS_REFERENCES.md. */
const entry: View = { x: 626.19, y: -8.7, z: 411.58, yaw: -0.11, pitch: 0.212, hfov: 61.9 };

// The phone that took the photo exposed for the wall, which the sun only grazes at that hour.
exposure.value = Number(query.get("ev")) || (query.has("photo") ? 2.15 : 1.45);

const renderer = new WebGPURenderer({ antialias: false, trackTimestamp: query.has("time") });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);
const scene = new Scene();
const camera = new PerspectiveCamera(40, 1.5, 0.12, 2600);
camera.rotation.order = "YXZ";

let view = entry;
function place(next: View) {
  view = next;
  camera.position.set(next.x, next.y ?? ground(next.x, next.z) + 1.7, next.z);
  camera.rotation.set(next.pitch, next.yaw, 0);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = (2 * Math.atan(Math.tan((next.hfov * Math.PI) / 360) / camera.aspect) * 180) / Math.PI;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

async function start() {
  await renderer.init();
  place(entry);
  renderer.setSize(innerWidth, innerHeight);
  const light = createLight(scene, camera, renderer, { when: query.has("photo") ? photoTime : campusTime });
  const solids = [createSite(), koelbelFront(ground), createSwatches(590, 440)];
  scene.add(...solids);
  const forest = createForest(planting(query.has("photo"), Number(query.get("trees") ?? 60)));
  const grass = createGrass({ height: ground, cover: turfCover });
  scene.add(forest.group);
  if (!query.has("nograss")) scene.add(grass.group);
  const picture = createPipeline(renderer, scene, camera, { contact: !query.has("noao"), smooth: !query.has("notraa") });
  loadSurfaces(new LoadingManager());
  await surfacesReady();
  forest.prepare(renderer);
  if (!query.has("noshelter")) light.survey(solids, { x: 625, z: 365 });

  addEventListener("resize", () => {
    renderer.setSize(innerWidth, innerHeight);
    place(view);
  });
  let frames = 0;
  const times: number[] = [];
  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now();
    times.push(now - last);
    if (times.length > 600) times.shift();
    last = now;
    light.update();
    forest.update(camera, now / 1000);
    grass.update(camera);
    picture.render();
    frames++;
  });
  Object.assign(window, {
    lab: {
      renderer,
      scene,
      camera,
      light,
      heights: target,
      times,
      frames: () => frames,
      place(next: View) {
        place(next);
      },
    },
    labReady: true,
  });
}
// lab.html?hall=hale shows one hall of src/halls instead.
(query.has("hall") ? import("./hall.ts") : start()).catch((error: unknown) => {
  console.error(error);
  document.querySelector("#note")!.textContent = String(error);
});
