import { sunOffset } from "./daylight.ts";
import { canopyFocus } from "./worlds/boulder/main-campus/landscape/createLandscape.ts";
import { breezeTime } from "./breeze.ts";
import { addSwifts } from "./air.ts";
import { createPeople } from "./people.ts";
import { linkPrograms } from "./programs.ts";
import { quadView } from "./reflections.ts";
import { type FogExp2, LoadingManager, PerspectiveCamera } from "three";
import { WebGPURenderer } from "three/webgpu";
import { createCampus } from "./campus.ts";
import { createWalker } from "./walk.ts";
import { createStudent } from "./student.ts";
import { startupScreen } from "./startup.ts";
import { setupNavigation } from "./navigation.ts";

/** Height of the walking view, in degrees. */
const FOV = 52;

const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
const startup = startupScreen(canvas);
const query = new URLSearchParams(location.search);
const shot = query.get("shot");

async function start() {
  // A failed stylesheet can still have an empty CSSStyleSheet in WebKit.
  // Check the layout the simulator actually needs, including in the inline build.
  if (getComputedStyle(canvas).position !== "fixed") {
    startup.fail("style");
    return;
  }

  // Without WebGPU the renderer draws with WebGL 2 instead. `?webgl` asks for that.
  const renderer = new WebGPURenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    forceWebGL: query.has("webgl"),
  });
  renderer.onDeviceLost = () => startup.fail("context");
  try {
    await renderer.init();
  } catch (cause) {
    startup.fail("webgl");
    console.warn(cause);
    return;
  }
  const manager = new LoadingManager();
  manager.onError = () => startup.fail("asset");
  manager.onProgress = (_, loaded, total) => startup.progress(loaded, total);
  const embedded = document.getElementById("local-assets")?.textContent;
  if (embedded) {
    const assets: Record<string, string> = JSON.parse(embedded);
    manager.setURLModifier((url) => assets[url] ?? url);
  }
  const world = createCampus(renderer, manager);
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 14500);
  const walker = createWalker(canvas, world);
  const navigation = setupNavigation(canvas, walker, shot, world);
  const student = createStudent(world.elevationAt);
  world.scene.add(student.group);
  const people = createPeople(world);
  const view = quadView(renderer, world);

  function resize() {
    if (startup.failed) return;
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
  }
  window.addEventListener("resize", resize);
  resize();

  let lastFrame: number | undefined;
  /** Totals of the last frame, shadows included. The renderer clears its own before the next one. */
  let drawn = { triangles: 0, draws: 0 };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const flight = addSwifts(world.scene);
  let strideZoom = 0;
  let shadowAge = 0;

  let treeX = Infinity,
    treeZ = Infinity;
  const { sun, scene } = world;

  // Inspection can hold the camera where a reference photo was taken, so a
  // facade is compared from the same spot through the same lens. `shift` moves
  // the picture centre for a cropped photo and `clear` lifts the haze for aerials.
  type Lens = { x: number; y: number; z: number; yaw: number; pitch: number; fov: number; shift?: number; clear?: boolean };
  let pinned: Lens | undefined;
  let shifted = 0;
  let haze = 0;
  if (query.has("inspect")) {
    Object.assign(window, {
      campusVisit: walker.teleport,
      campusCamera: (pose?: typeof pinned) => (pinned = pose),
      campusGround: () => ({ rings: world.rings, trunks: world.trunks, walks: world.walks }),
      campusSnapshot: () => ({
        headNdc: walker.position
          .clone()
          .setY(walker.position.y + 1.85)
          .project(camera).y,
        feetNdc: walker.position.clone().project(camera).y,
        ...walker.position,
        yaw: walker.yaw,
        pitch: walker.pitch,
        speed: walker.speed,
        avatar: student.group.visible,
        distance: walker.distance,
        airborne: walker.airborne,
        jumpHeight: walker.jumpHeight,
        ...drawn,
        backend: "isWebGPUBackend" in renderer.backend ? "WebGPU" : "WebGL 2",
      }),
    });
  }

  function render(dt: number) {
    navigation.update(dt, performance.now());
    const feet = walker.position;
    if (!shot && !reduced.matches) breezeTime.value += dt;
    flight(breezeTime.value);
    world.animate();
    // A subtle widening at a sprint eases back out as the runner coasts.
    const desired = reduced.matches ? 0 : Math.max(0, Math.min(1, (walker.speed - 2) / 3.4)) * 2.6;
    strideZoom += (desired - strideZoom) * (1 - Math.exp(-4 * dt));
    const fov = pinned?.fov ?? FOV + strideZoom;
    const shift = pinned?.shift ?? 0;
    if (Math.abs(camera.fov - fov) > 0.01 || shift !== shifted) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
      shifted = shift;
      if (shift) {
        camera.projectionMatrix.elements[9] += 2 * shift;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
    }
    people.update(dt, feet.x, feet.z);
    // Fix the light projection between tree batches to avoid shimmering.
    const moved = (feet.x - treeX) ** 2 + (feet.z - treeZ) ** 2 > 36;
    if (moved) {
      treeX = feet.x;
      treeZ = feet.z;
      world.compact(treeX, treeZ);
      sun.target.position.set(treeX, feet.y - walker.jumpHeight + 6, treeZ);
      sun.position.copy(sun.target.position).add(sunOffset);
      sun.target.updateMatrixWorld();
      sun.updateMatrixWorld();
      sun.shadow.updateMatrices(sun);
    }
    walker.placeCamera(camera);
    if (pinned) {
      camera.position.set(pinned.x, pinned.y, pinned.z);
      camera.rotation.set(pinned.pitch, pinned.yaw, 0, "YXZ");
      camera.updateMatrixWorld();
    }
    canopyFocus.value.copy(feet).y += 0.95;
    student.group.visible = !pinned;
    student.group.position.copy(feet);
    student.group.rotation.y = walker.yaw;
    student.animate(dt, walker.speed, walker.jumpHeight);
    // A stationary avatar only needs occasional leaf and pedestrian
    // shadow refreshes. Keep the runner, takeoff and landing in sync.
    shadowAge += dt;
    sun.shadow.needsUpdate = moved || walker.airborne || walker.speed > 0.02 || shadowAge >= 1 / 24;
    if (sun.shadow.needsUpdate) shadowAge = 0;
    const fog = scene.fog as FogExp2;
    if (pinned?.clear) {
      haze = fog.density || haze;
      fog.density = 0;
    } else fog.density ||= haze;
    if (!startup.ready) {
      // Uploads the trees and people that the library windows look at.
      people.cull(world.cull(view.probe));
      view.capture();
    }
    people.cull(world.cull(camera, pinned?.clear));
    renderer.render(scene, camera);
    drawn = { triangles: renderer.info.render.triangles, draws: renderer.info.render.drawCalls };
    if (!startup.ready) startup.reveal();
    navigation.afterRender();
  }

  function frame() {
    if (startup.failed) return;
    try {
      const now = performance.now();
      const dt = Math.min((now - (lastFrame ?? now)) / 1000, 0.1);
      lastFrame = now;
      if (!navigation.panel.open) render(dt);
    } catch (cause) {
      broken(cause);
      return;
    }
    if (!shot) requestAnimationFrame(frame);
  }
  // Hold the first draw until every shader is built. The clock starts after
  // the wait, so stills and the opening frame begin at zero.
  async function open() {
    world.daylight.prepareSky();
    await linkPrograms(renderer, scene, camera, view);
    requestAnimationFrame(frame);
  }
  manager.onLoad = () => {
    if (!startup.failed) open().catch(broken);
  };
}

function broken(cause: unknown) {
  startup.fail("scene");
  console.error(cause);
}

start().catch(broken);
