// Test page for the stadium. Not part of the game.
import { BufferGeometry, Float32BufferAttribute, Group, LoadingManager, Mesh, PerspectiveCamera, Scene, WebGPURenderer } from "three/webgpu";
import { campusTime, createLight } from "../surfaces/light.ts";
import { createPipeline, exposure } from "../surfaces/pipeline.ts";
import { lawn } from "../surfaces/index.ts";
import { loadSurfaces, surfacesReady } from "../surfaces/textures.ts";
import grid from "./lab-ground.json" with { type: "json" };
import { installFinishes } from "../kit/finishes.ts";
import { createDalWard } from "../dalWard.ts";
import { createFolsom, gradeFolsom } from "../folsom.ts";
import { HallModel } from "../kit/index.ts";
import { balch } from "./balch.ts";
import { practice } from "./practice.ts";

const query = new URLSearchParams(location.search);
exposure.value = Number(query.get("ev")) || 1.45;
const renderer = new WebGPURenderer({ antialias: false });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);
const scene = new Scene();
const camera = new PerspectiveCamera(40, 1.5, 0.12, 2600);
camera.rotation.order = "YXZ";
type View = { x: number; y: number | null; z: number; yaw: number; pitch: number; hfov: number; roll?: number };
const base = (x: number, z: number) => {
  const { x0, z0, st, w, h, y } = grid;
  const u = Math.min(w - 1.001, Math.max(0, (x - x0) / st)), v = Math.min(h - 1.001, Math.max(0, (z - z0) / st));
  const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
  return (y[j * w + i] * (1 - f) + y[j * w + i + 1] * f) * (1 - g) + (y[(j + 1) * w + i] * (1 - f) + y[(j + 1) * w + i + 1] * f) * g;
};
let view: View = { x: 336, y: 60, z: 100, yaw: 0, pitch: -0.5, hfov: 65 };
function place(next: View) {
  view = next;
  camera.position.set(next.x, next.y ?? base(next.x, next.z) + 1.7, next.z);
  camera.rotation.set(next.pitch, next.yaw, next.roll ?? 0);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = (2 * Math.atan(Math.tan((next.hfov * Math.PI) / 360) / camera.aspect) * 180) / Math.PI;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
async function start() {
  await renderer.init();
  loadSurfaces(new LoadingManager());
  place(view);
  renderer.setSize(innerWidth, innerHeight);
  const light = createLight(scene, camera, renderer, { when: campusTime });
  installFinishes();
  const t0 = performance.now();
  const grade = gradeFolsom(base);
  const built = { grade, groups: [createFolsom(grade), createDalWard(undefined, grade), new HallModel(balch.plan, grade), new HallModel(practice.plan, grade)] };
  const world = new Group();
  const point: number[] = [];
  const index: number[] = [];
  for (let j = 0; j < grid.h; j++) for (let i = 0; i < grid.w; i++) {
    const x = grid.x0 + i * 3, z = grid.z0 + j * 3;
    point.push(x, built.grade(x, z), z);
    if (i + 1 < grid.w && j + 1 < grid.h) { const a = j * grid.w + i, b = a + 1, c = a + grid.w, d = c + 1; index.push(a, c, b, b, c, d); }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(point, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const ground = new Mesh(g, lawn());
  ground.receiveShadow = true;
  world.add(ground, ...built.groups);
  scene.add(world);
  console.log("built in " + Math.round(performance.now() - t0) + " ms");
  const picture = createPipeline(renderer, scene, camera, { contact: true, smooth: true });
  await surfacesReady();
  addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight); place(view); });
  let frames = 0;
  renderer.setAnimationLoop(() => { light.update(); picture.render(); frames++; });
  const count = () => { let n = 0; world.traverseVisible((o) => { const m = o as Mesh; if (m.isMesh && m !== ground) n += (m.geometry.index?.count ?? m.geometry.getAttribute("position").count) / 3 * ((m as unknown as { count?: number }).count ?? 1); }); return Math.round(n); };
  Object.assign(window, { lab: { frames: () => frames, count, info: renderer.info, world, place(next: View) { place(next); } }, labReady: true });
}
start().catch((error) => { console.error(error); document.title = "failed"; });
