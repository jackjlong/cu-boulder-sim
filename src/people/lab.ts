import * as three from "three/webgpu";
import { BoxGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Scene, WebGPURenderer } from "three/webgpu";
import { createLight, createPipeline, exposure, lawn, loadSurfaces, surfacesReady, walk } from "../surfaces/index.ts";
import { createStudent } from "../student.ts";
import { createExtras } from "./extras.ts";
import * as postures from "./postures.ts";
import { gaitPose } from "./gait.ts";
import { createStand } from "./stand.ts";

// A small yard for looking at people under the campus light. Time only moves when `lab.step` is called, so pictures repeat.
const query = new URLSearchParams(location.search);
const renderer = new WebGPURenderer({ antialias: false, trackTimestamp: query.has("time"), forceWebGL: query.has("webgl") });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);
const scene = new Scene();
const camera = new PerspectiveCamera(40, 1.5, 0.1, 2600);
camera.rotation.order = "YXZ";
exposure.value = 1.45;

/** Flat ground with a flight of steps rising toward -z from z = -30, as a slope for the walker and real treads to look at. */
const STEPS = 14, RISE = 0.155, RUN = 0.34, FOOT = -30;
const grade = (x: number, z: number) => (Math.abs(x) < 4 ? Math.max(0, Math.min(STEPS * RISE, ((FOOT - z) / RUN) * RISE)) : 0);

const treads = (x: number, z: number) => (Math.abs(x) < 4 && z < FOOT ? Math.min(STEPS, Math.floor((FOOT - z) / RUN) + 1) * RISE : null);

async function start() {
  await renderer.init();
  renderer.setSize(innerWidth, innerHeight);
  const light = createLight(scene, camera, renderer);
  const ground = new Mesh(new PlaneGeometry(500, 500).rotateX(-Math.PI / 2), lawn());
  const path = new Mesh(new BoxGeometry(12, 0.1, 120), walk({ joints: 1.5 } as never));
  path.position.y = -0.045;
  ground.position.y = -0.03;
  ground.receiveShadow = path.receiveShadow = true;
  scene.add(ground, path);
  for (let i = 0; i < STEPS; i++) {
    const tread = new Mesh(new BoxGeometry(8, RISE, i === STEPS - 1 ? 12 : RUN * 2), path.material);
    tread.position.set(0, (i + 0.5) * RISE, FOOT - RUN * (i + 0.5) - (i === STEPS - 1 ? 5.8 : RUN * 0.5));
    tread.castShadow = tread.receiveShadow = true;
    scene.add(tread);
  }
  const student = createStudent(grade, query.has("slope") ? undefined : treads);
  scene.add(student.group);
  const picture = createPipeline(renderer, scene, camera);
  loadSurfaces(new three.LoadingManager());
  await surfacesReady();
  addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight); aim(view); });

  type View = { x: number; y: number; z: number; tx: number; ty: number; tz: number; hfov: number };
  let view: View = { x: 0, y: 1.9, z: 5, tx: 0, ty: 1, tz: 0, hfov: 50 };
  function aim(next: View) {
    view = next;
    camera.position.set(next.x, next.y, next.z);
    camera.lookAt(next.tx, next.ty, next.tz);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = (2 * Math.atan(Math.tan((next.hfov * Math.PI) / 360) / camera.aspect) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  aim(view);
  const each: ((dt: number) => void)[] = [];
  const draw = (times = 1) => { for (let i = 0; i < times; i++) { light.update(); picture.render(); } };
  Object.assign(window, {
    lab: {
      three, renderer, scene, camera, light, student, postures, createStand, createExtras, gaitPose, each, aim, draw, grade,
      /** Walk the player for `seconds` at `speed` toward `yaw`, `hz` times a second. */
      walk(seconds: number, speed: number, yaw = 0, { hz = 60, jump = 0, turn = 0 } = {}) {
        const n = Math.round(seconds * hz), dt = 1 / hz;
        for (let i = 0; i < n; i++) {
          yaw += turn * dt;
          const g = student.group.position;
          g.x -= Math.sin(yaw) * speed * dt;
          g.z -= Math.cos(yaw) * speed * dt;
          const t = (i + 1) * dt, height = jump && t < 0.72 ? 6.2 * t * (0.72 - t) : 0;
          g.y = grade(g.x, g.z) + height;
          student.group.rotation.y = yaw;
          student.animate(dt, speed, height);
          for (const step of each) step(dt);
        }
      },
      put(x: number, z: number, yaw = 0) { student.group.position.set(x, grade(x, z), z); student.group.rotation.y = yaw; student.animate(1 / 60, 0); },
    },
    labReady: true,
  });
  draw(2);
}
start().catch((error) => {
  console.error(error);
  document.querySelector("#note")!.textContent = String(error.stack ?? error);
});
