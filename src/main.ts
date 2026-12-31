import { picturesAsked } from "./early.ts";
import { canopyFocus } from "./worlds/boulder/main-campus/landscape/clearView.ts";
import { breezeTime } from "./breeze.ts";
import { addSwifts } from "./air.ts";
import { createBasketball } from "./basketball/index.ts";
import { createSocial } from "./social/index.ts";
import { createPeople } from "./people.ts";
import { drawMirror } from "./mirror.ts";
import { drawAhead, keepNames, linkPrograms, showAll } from "./programs.ts";
import { quadView } from "./reflections.ts";
import { LoadingManager, PerspectiveCamera } from "three";
import { campusTime, createPipeline, exposure, hazeRange, sunDirection } from "./surfaces/index.ts";
import { WebGPURenderer } from "three/webgpu";
import { createCampus } from "./campus.ts";
import { RUN, WALK } from "./motion.ts";
import { createWalker } from "./walk.ts";
import { createTurn } from "./turn.ts";
import { createStudent } from "./student.ts";
import { createRides } from "./rides/index.ts";
import { startupScreen } from "./startup.ts";
import { title } from "./title.ts";
import { createOpening } from "./opening.ts";
import { setupNavigation } from "./navigation.ts";
import { hints } from "./screens/hintArea.ts";
import { hourNow, onSetting, reducedMotion as reduced, settings } from "./screens/settings.ts";
import { createGameDay } from "./gameday/index.ts";
import { createTogether } from "./together/index.ts";
import { alone } from "./together/shared.ts";
import { createFit, DOTS, SMOOTHEST } from "./fit.ts";
import { store } from "./screens/store.ts";

const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
const startup = startupScreen(canvas);
const query = new URLSearchParams(location.search);
const shot = query.get("shot");

// Three's scene pass calls compileAsync without exposing its progress callback.
// Count that work only on the way in. Later passes run during play.
class CampusRenderer extends WebGPURenderer {
  override compileAsync(...args: Parameters<WebGPURenderer["compileAsync"]>) {
    const [scene, camera, target, progress = startup.ready ? null : startup.progress.programs] = args;
    return super.compileAsync(scene, camera, target, progress);
  }
}

async function start() {
  if (startup.failed) return;
  keepNames();

  // Without WebGPU the renderer draws with WebGL 2 instead. `?webgl` asks for that.
  const renderer = new CampusRenderer({
    canvas,
    // The smoothing pass in the picture pipeline does this better.
    antialias: false,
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
  // Subscribe before constructing the campus, even when every image is cached.
  const images = new Promise<void>((resolve) => {
    manager.onLoad = resolve;
  });
  manager.onError = () => startup.fail("asset");
  manager.onProgress = (_, loaded, total) => startup.progress.images(loaded, total);
  const embedded = document.getElementById("local-assets")?.textContent;
  if (embedded) {
    const assets: Record<string, string> = JSON.parse(embedded);
    // Bundled pictures go by file name, because their folder depends on how the page was opened.
    manager.setURLModifier((url) => assets[url] ?? assets[url.slice(url.lastIndexOf("/") + 1)] ?? url);
  }
  const camera = new PerspectiveCamera(settings.view, 1, 0.1, 14500);
  const world = createCampus(renderer, manager, camera);
  picturesAsked();
  const walker = createWalker(canvas, world);
  const student = createStudent(world.elevationAt, walker.treads);
  const hoops = createBasketball(world, walker, student);
  const social = createSocial(world, walker, student);
  const navigation = setupNavigation(canvas, walker, shot, world, hoops, social);
  const turn = createTurn();
  world.scene.add(student.group);
  const people = createPeople(world);
  const rides = createRides(world, walker, student, canvas, people);
  const picture = createPipeline(renderer, world.scene, camera);
  const view = quadView(world, picture.drawTo);
  // Game day at Folsom Field. It does nothing until the player starts it.
  const gameday = shot ? undefined : createGameDay({ canvas, world, walker, student, camera, prepare: () => picture.main.compileAsync(renderer), riding: () => rides.on });
  navigation.connect(rides, gameday, (kind) => {
    if (rides.on || walker.airborne || gameday?.play?.on) return;
    if (!student.gesture(kind)) return;
    together?.act(kind);
    if (kind === "wave" && !walker.inside) people.greet(walker.position, student.facing);
  });
  // Only the development server can run the room client. Saved settings and invite URLs cannot enable it in a build.
  const together = import.meta.env.DEV && !shot
    ? createTogether({ world, walker, student, rides, social, prepare: () => picture.main.compileAsync(renderer) })
    : undefined;
  navigation.meet(together);
  const shared = together?.shared ?? alone();
  const lake = world.scene.getObjectByName("varsity-lake")!;

  // Stills and measurements always get the sharpest picture. `?inspect&fit` measures the fitting itself.
  const fitting = !shot && (!query.has("inspect") || query.has("fit"));
  const fit = createFit(store.get("dots"), (level) => {
    store.set("dots", level);
    resize();
  });
  const dots = () => DOTS[!fitting || settings.picture === "sharp" ? 0 : settings.picture === "smooth" ? SMOOTHEST : fit.level];
  onSetting((key) => key === "picture" && resize());

  function resize() {
    if (startup.failed) return;
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(dots() / (innerWidth * innerHeight))));
    renderer.setSize(innerWidth, innerHeight);
  }
  window.addEventListener("resize", resize);
  resize();

  let lastFrame: number | undefined;
  /** Totals of the last frame, shadows included. The renderer clears its own before the next one. */
  let drawn = { triangles: 0, draws: 0 }, seenAt = 0;
  const flight = addSwifts(world.scene);
  let strideZoom = 0;
  const opening = createOpening();
  /** Frames still to draw behind the film, so that the first ones of the game are not the slow ones. */
  let warm = 8;

  let treeX = Infinity,
    treeZ = Infinity;
  const { light, scene } = world;
  const spawn = walker.position.clone();
  /** The other times of day in Settings, on the date of the campus standard. */
  const hours = { midday: "2025-09-26T19:00:00Z", evening: "2025-09-26T23:20:00Z", golden: "2025-09-26T23:40:00Z", night: "2025-09-27T03:30:00Z" };
  const keepTime = () => {
    const now = hourNow();
    light.setTime(now === "afternoon" ? campusTime : new Date(hours[now]));
  };
  if (settings.hour !== "afternoon" && !shot) keepTime();
  onSetting((key) => key === "hour" && keepTime());

  // Inspection can hold the camera where a reference photo was taken, so a
  // facade is compared from the same spot through the same lens. `shift` moves
  // the picture centre for a cropped photo and `clear` lifts the haze for aerials.
  type Lens = { x: number; y: number; z: number; yaw: number; pitch: number; fov: number; shift?: number; clear?: boolean };
  let pinned: Lens | undefined;
  let shifted = 0;
  const clearAir = hazeRange.value;
  let hour = campusTime.getTime();
  if (query.has("inspect")) {
    Object.assign(window, {
      /** For measuring what each part of the picture costs. */
      campusParts: { world, picture, renderer },
      campusVisit: (...place: Parameters<typeof walker.teleport>) => {
        title.lift();
        walker.teleport(...place);
      },
      campusRides: rides,
      campusGameDay: gameday,
      campusHints: hints,
      campusTogether: together,
      campusShared: shared,
      campusCamera: (pose?: typeof pinned) => {
        title.lift();
        pinned = pose;
      },
      /** The sun and camera exposure of a reference photo, or the campus standard. */
      campusLight: (when?: string, gain = 1.35) => {
        const moment = when ? new Date(when) : campusTime;
        if (moment.getTime() !== hour) light.setTime(moment);
        hour = moment.getTime();
        exposure.value = gain;
      },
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

  /** One frame. Returns the shaders that are still being built, for what it had to leave out. */
  function render(dt: number) {
    rides.update(dt);
    navigation.update(dt, performance.now());
    const feet = walker.position;
    if (!shot && !reduced.matches) breezeTime.value += dt;

    flight(breezeTime.value);
    world.animate();
    // A subtle widening at a sprint eases back out as the runner coasts.
    const desired = rides.on ? rides.widening : reduced.matches ? 0 : Math.max(0, Math.min(1, (walker.speed - WALK) / (RUN - WALK))) * 2.6;
    strideZoom += (desired - strideZoom) * (reduced.matches ? 1 : 1 - Math.exp(-4 * dt));
    // Only the view that the film shows leads into the game. After a jump the camera is the player's at once.
    const elsewhere = rides.on || Math.hypot(feet.x - spawn.x, feet.z - spawn.z) > 40;
    opening.update(dt, navigation.opening, !title.drifting || !!shot || elsewhere || (reduced.matches && !navigation.opening));
    const fov = pinned?.fov ?? opening.view(settings.view + strideZoom, camera.aspect);
    const shift = pinned?.shift ?? 0;
    const beside = opening.beside(camera.aspect);
    if (Math.abs(camera.fov - fov) > 0.01 || shift !== shifted || camera.projectionMatrix.elements[8] !== -beside) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
      shifted = shift;
      if (shift || beside) {
        camera.projectionMatrix.elements[8] = -beside;
        camera.projectionMatrix.elements[9] += 2 * shift;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
    }
    people.update(dt, feet.x, feet.z);
    rides.meet(dt);
    const moved = (feet.x - treeX) ** 2 + (feet.z - treeZ) ** 2 > 36;
    if (moved) {
      treeX = feet.x;
      treeZ = feet.z;
      world.compact(treeX, treeZ);
    }
    walker.placeCamera(camera);
    rides.placeCamera(camera, dt);
    if (opening.hold && !reduced.matches) opening.place(camera, feet, title.part);
    if (pinned) {
      camera.position.set(pinned.x, pinned.y, pinned.z);
      camera.rotation.set(pinned.pitch, pinned.yaw, 0, "YXZ");
      camera.updateMatrixWorld();
    }
    canopyFocus.value.copy(feet).y += 0.95;
    student.group.visible = !pinned && rides.seen;
    student.group.position.copy(feet);
    student.group.rotation.set(0, walker.yaw, 0);
    hoops.update(dt);
    social.update(dt);
    student.animate(dt, rides.afoot ? walker.speed : 0, walker.jumpHeight, !!walker.inside);
    turn(student.group, dt, walker.speed, rides.afoot && !walker.airborne && !reduced.matches && !gameday?.play?.on && !walker.inside);
    rides.pose(dt);
    rides.hint();
    together?.update(dt, !navigation.opening);
    gameday?.update(dt, !!pinned);
    hazeRange.value = pinned?.clear ? 1e7 : clearAir;
    light.update();
    const building = drawAhead(renderer, () => {
      if (!startup.ready || seenAt !== sunDirection.value.y) {
        // Uploads the trees and people that the library windows look at. They see another quad at another hour.
        seenAt = sunDirection.value.y;
        people.cull(world.cull(view.probe), rides.coveredByCar);
        light.hold(view.capture);
      }
      const inView = world.cull(camera, pinned?.clear);
      people.cull(inView, rides.coveredByCar);
      together?.cull(inView, camera);
      light.hold(() => drawMirror(renderer, camera, lake, picture.drawTo));
      picture.render();
    });
    drawn = { triangles: renderer.info.render.triangles, draws: renderer.info.render.drawCalls };
    navigation.afterRender();
    return building;
  }

  let stills = 0;
  function frame() {
    if (startup.failed) return;
    try {
      const now = performance.now();
      const gap = now - (lastFrame ?? now),
        dt = Math.min(gap / 1000, 0.1);
      lastFrame = now;
      if (fitting && settings.picture === "fit") fit.frame(gap, !navigation.opening && !navigation.panel.open);
      // Nobody sees the campus behind the film, so leave the graphics chip to the film.
      const covered = startup.ready && navigation.opening && !title.live && warm-- <= 0;
      if (!covered) {
        if (!navigation.panel.open) render(dt);
        else if (navigation.redraw) render(0);
      }
    } catch (cause) {
      broken(cause);
      return;
    }
    // A still needs some frames for the smoothing pass to settle.
    if (!shot || ++stills < 48) requestAnimationFrame(frame);
  }
  // Before anything is hidden or planted, because the picture covers the whole core campus and University Hill to 9th
  // Street, at three points a metre.
  light.survey(world.solids, { x: 60, z: 140 }, 1680, 4916);
  // What joins the campus with its first frame joins it now, so that its shaders are built with all the others.
  world.animate();
  walker.placeCamera(camera);
  world.cull(camera);
  walker.indoors.prepare(spawn.x, spawn.z);
  // Build shaders while the images download. The manager also finishes after an image error.
  await Promise.all([images, linkPrograms(renderer, scene, picture.main)]);
  if (startup.failed) return;
  // Tree pictures, shadows and finishing passes have shaders of their own. Draw them once with everything in view, only to ask for those.
  await Promise.all(drawAhead(renderer, () => {
    world.paintTrees(renderer, true);
    const restore = showAll(scene);
    light.update();
    picture.render();
    restore();
  }));
  if (startup.failed) return;
  world.paintTrees(renderer);
  // Three sets up the finishing passes again on their second frame. Draw behind the title until nothing is left out.
  for (let i = 0; i < 5; i++) {
    const building = render(0);
    if (!building.length) break;
    await Promise.all(building);
    if (startup.failed) return;
  }
  startup.reveal();
  void rides.loadCar(manager);
  requestAnimationFrame(frame);
}

function broken(cause: unknown) {
  startup.fail("scene");
  console.error(cause);
}

start().catch(broken);
