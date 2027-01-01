import { breathe, picturesAsked, seen } from "./early.ts";
import { canopyFocus } from "./worlds/boulder/main-campus/landscape/clearView.ts";
import { breezeTime } from "./breeze.ts";
import { addSwifts } from "./air.ts";
import { createBasketball } from "./basketball/index.ts";
import { createSocial } from "./social/index.ts";
import { createPeople } from "./people.ts";
import { drawMirror } from "./mirror.ts";
import { buildInTurns, buildsBeside, drawAhead, drawnByProcessor, keepNames, linkPrograms, refused, showAll, wholeWebGPU } from "./programs.ts";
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
import { stops } from "./map.ts";
import { hints } from "./screens/hintArea.ts";
import { hourNow, onSetting, reducedMotion as reduced, settings } from "./screens/settings.ts";
import { handover } from "./kit/site.ts";
import { createGameDay } from "./gameday/index.ts";
import { createTogether } from "./together/index.ts";
import { alone } from "./together/shared.ts";
import { createFit, DOTS, LIGHT, onNewScreen, SMOOTHEST, timePicture } from "./fit.ts";
import { store } from "./screens/store.ts";

const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
const startup = startupScreen(canvas);
const query = new URLSearchParams(location.search);
const shot = query.get("shot");

/** The game opens once everything this many metres round the start can be drawn. Most of what stands farther away shares those shaders. */
const AROUND = 120;

async function start() {
  if (startup.failed) return;
  // A mistyped still would leave a visitor in front of a picture without a way in. They get the game.
  if (shot && !["west", "steps"].includes(shot) && !stops.some(({ id }) => id === shot)) return location.replace(location.pathname);
  keepNames();

  // Without WebGPU, or with only a part of it, the renderer draws with WebGL 2 instead. `?webgl` asks for that, and so does
  // a start after WebGPU failed.
  const renderer = new WebGPURenderer({
    canvas,
    // The smoothing pass in the picture pipeline does this better.
    antialias: false,
    powerPreference: "high-performance",
    forceWebGL: query.has("webgl") || startup.webgl || !(await wholeWebGPU()),
  });
  renderer.onDeviceLost = ({ message }) => {
    // The browser's own reason, for a player's report. The page shows only what they can do about it.
    console.warn("The graphics were lost:", message);
    startup.fail("context");
  };
  try {
    await renderer.init();
  } catch (cause) {
    startup.fail("webgl");
    console.warn(cause);
    return;
  }
  startup.webgpu = "device" in renderer.backend;
  if (drawnByProcessor(renderer)) startup.crawl();
  const beside = buildsBeside(renderer);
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
  const world = await createCampus(renderer, manager, camera);
  picturesAsked();
  await breathe();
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
  const density = () => Math.min(devicePixelRatio, 2);
  const fit = createFit(
    store.get("dots"),
    (level) => {
      store.set("dots", level);
      resize();
    },
    () => innerWidth * innerHeight * density() ** 2,
  );
  /** Photo mode always gets the sharpest picture, because a postcard is a copy of it. */
  let posing = false;
  const level = () => (!fitting || posing || settings.picture === "sharp" ? 0 : settings.picture === "smooth" ? SMOOTHEST : fit.level);
  onSetting((key) => key === "picture" && resize());

  /** Frames until the smoothing pass has caught up with a new size. */
  let rough = 0;
  function resize() {
    // A window that is out of sight can say that it has no size. The last one stays until it is back.
    if (startup.failed || !innerWidth || !innerHeight) return;
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(density(), Math.sqrt(DOTS[level()] / (innerWidth * innerHeight))));
    renderer.setSize(innerWidth, innerHeight);
    world.lighten(level() >= LIGHT);
    people.lighten(level() >= LIGHT);
    gameday?.lighten(level() >= LIGHT);
    rough = 24;
    // A new size can empty the canvas, also behind an open panel.
    navigation.refresh();
  }
  window.addEventListener("resize", resize);
  onNewScreen(resize);
  resize();

  let lastFrame: number | undefined;
  /** Totals of the last frame, shadows included. The renderer clears its own before the next one. */
  let drawn = { triangles: 0, draws: 0 }, seenAt = 0;
  const flight = addSwifts(world.scene);
  let strideZoom = 0;
  const opening = createOpening();
  /** Frames still to draw behind the film, so that the first ones of the game are not the slow ones. */
  let warm = 8;
  /** For so many seconds of play, at most, shaders are built beside the game. Its pace says little about the computer then. */
  let unsettled = 0;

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

  /** One frame. Returns the shaders that are still being built, for what it had to leave out. `spare` is for `drawAhead()`. */
  function render(dt: number, spare = fitting ? 4 : Infinity) {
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
      if (seenAt !== sunDirection.value.y) {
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
    }, spare);
    drawn = { triangles: renderer.info.render.triangles, draws: renderer.info.render.drawCalls };
    navigation.afterRender(rough-- > 0);
    return building;
  }

  /** Ask for the shaders of the first view and, to open `early`, of all that stands near on every side. Returns what is being built. */
  async function lookRound(early: boolean) {
    const { far } = camera;
    await breathe();
    // The library windows look at the quad later.
    seenAt = sunDirection.value.y;
    if (early) camera.far = AROUND;
    camera.updateProjectionMatrix();
    const near = drawAhead(renderer, () => world.paintTrees(renderer, true));
    // The first frame also puts the people, the rides and the student in their places.
    if (waits) await finish(() => render(0, 1000), 0, first);
    else near.push(...render(0, Infinity));
    // With WebGL 2, three waits forever for a shader that a second draw replaces while it is still being built.
    if (!early) return near;
    // Three more views, wide enough to meet.
    Object.assign(camera, { aspect: 1.5, fov: 90 });
    camera.updateProjectionMatrix();
    for (let i = 0; i < 3; i++) {
      await breathe();
      near.push(...drawAhead(renderer, () => {
        camera.rotation.set(0, camera.rotation.y + Math.PI / 2, 0, "YXZ");
        camera.updateMatrixWorld();
        // Three draws the scene once for each frame number.
        renderer.updateFrame();
        light.update();
        people.cull(world.cull(camera), rides.coveredByCar);
        picture.render();
      }));
    }
    // The window may have changed meanwhile.
    camera.far = far;
    resize();
    return near;
  }

  const { programs } = startup.progress;
  /** Draw behind the title, a second at a time, until nothing is left out. The bar goes from one share of the wait to another. */
  async function finish(draw: () => Promise<void>[], from = all, to = 1) {
    for (let most = 0; !startup.failed; ) {
      renderer.updateFrame();
      const left = draw();
      if (!left.length) return;
      most = Math.max(most, left.length);
      programs({ loaded: to - ((to - from) * left.length) / most, total: 1 });
      await Promise.all(left);
    }
  }

  let stills = 0;
  function frame() {
    if (startup.failed) return;
    try {
      const now = performance.now();
      const gap = now - (lastFrame ?? now),
        dt = Math.min(gap / 1000, 0.1);
      lastFrame = now;
      unsettled -= dt;
      if (posing !== navigation.posing) {
        const before = level();
        posing = !posing;
        if (level() !== before) resize();
      }
      if (fitting && settings.picture === "fit") fit.frame(gap, unsettled <= 0 && !posing && !navigation.opening && !navigation.panel.open);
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
  walker.indoors.prepare(spawn.x, spawn.z);
  // Mixing the near and the far version of a hall takes shaders of its own, so until those are here each hall changes at once.
  handover.mixes = false;
  // Stills and measurements show everything from their first frame.
  const aside = await beside, early = aside && fitting, gpu = "device" in renderer.backend;
  // Firefox builds one shader after another in the line that also draws its window. One at a time, the film goes on in
  // between, and the browser answers. Safari without workers builds many at a time, if it gets them all at once.
  const turns = gpu && navigator.userAgent.includes("Firefox/");
  // For the bar three counts the things that have a shader, which says little here. Until Play works it takes 200 shaders.
  let shaders = 0;
  if (turns) buildInTurns(renderer, [], 1, () => programs({ loaded: Math.min(++shaders, 200), total: 200 }));
  /** With WebGL 2 Firefox even makes the page wait for each, because it lacks the extension for building them beside it. */
  const waits = !gpu && !(renderer.backend as unknown as { parallel: unknown }).parallel;
  /** The shares of the wait that end with the shaders of the first view and with all others. The rest goes to drawing all once. */
  const [first, all] = early || turns ? [1, 1] : waits ? [0.5, 0.7] : [0, gpu ? 1 : 0.4];
  const near = await lookRound(early);
  if (early) buildInTurns(renderer, near);
  let built = 0, linked = 0;
  const advance = () => {
    if (!turns) programs({ loaded: first * (near.length ? built / near.length : 1) + (all - first) * linked, total: 1 });
  };
  for (const shader of near)
    void shader.then(() => {
      built++;
      advance();
    });
  const everything = linkPrograms(renderer, scene, picture.main, ({ loaded, total }) => {
    linked = loaded / total;
    advance();
  }).then(() => {
    handover.mixes = true;
  });
  // The images are still downloading. The manager also finishes after an image error.
  await Promise.all([images, ...near, early || everything]);
  if (startup.failed) return;
  world.paintTrees(renderer);
  if (!early) {
    // Everything once, for the shaders of shadows and finishing passes, and to finish all others with WebGL 2.
    await finish(() => drawAhead(renderer, () => {
      const restore = showAll(scene);
      light.update();
      picture.render();
      restore();
    }, 1000));
    await finish(() => render(0, 1000));
  }
  if (startup.failed) return;
  // Two frames behind the title. The first draws the shadows of the quad, and in the second the library windows look at it.
  const spare = early ? 0 : Infinity;
  render(0, spare);
  seenAt = NaN;
  render(0, spare);
  if (refused(renderer)) return startup.fail("scene");
  // In a tab behind the others the film stands still and the chip answers late, so the rest waits until somebody looks.
  if (fitting) await seen();
  if (startup.failed) return;
  // The title still hides the campus, so this costs nobody a picture.
  const queue = (renderer.backend as unknown as { device?: GPUDevice }).device?.queue;
  if (fitting && settings.picture === "fit" && queue?.onSubmittedWorkDone) {
    const draw = () => {
      renderer.updateFrame();
      render(0, spare);
    };
    // A chip that stands still must not keep the game closed.
    const done = () => Promise.race([queue.onSubmittedWorkDone(), new Promise((next) => setTimeout(next, 1000))]).catch(() => {});
    const before = fit.level;
    fit.begin(await timePicture(draw, done));
    if (startup.failed) return;
    if (fit.level !== before) draw();
  }
  // A computer that is too slow for this picture should not have to wait for the last shader.
  if (early) unsettled = 10;
  startup.reveal();
  // The M3 arrives after all other shaders were asked for. Without its own it would first show up without paint and windows.
  void rides.loadCar(manager).then((car) => car && linkPrograms(renderer, scene, picture.main, undefined, car));
  requestAnimationFrame(frame);
  await everything;
  unsettled = 0;
}

function broken(cause: unknown) {
  startup.fail("scene");
  console.error(cause);
}

start().catch(broken);
