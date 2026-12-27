import { BufferGeometry, Float32BufferAttribute, Group, LoadingManager, Mesh, PerspectiveCamera, Scene, Vector3, WebGPURenderer } from "three/webgpu";
import grids from "../../data/processed/boulder/main-campus/scan/ground.json";
import groundUrl from "../../data/processed/boulder/main-campus/scan/ground.bin.gz?url";
import treesUrl from "../../data/processed/boulder/main-campus/scan/trees.json?url";
import { finishSamples, installFinishes } from "../kit/finishes.ts";
import { HallModel, handover, type HallSite } from "../kit/site.ts";
import { sidesOf } from "../kit/plan.ts";
import { linkPrograms } from "../programs.ts";
import { lawn, walk } from "../surfaces/ground.ts";
import { campusTime, createLight } from "../surfaces/light.ts";
import { createPipeline, exposure } from "../surfaces/pipeline.ts";
import { loadSurfaces, surfacesReady } from "../surfaces/textures.ts";
import { createForest, type Planting } from "../surfaces/trees/forest.ts";

// One hall, or all of them, on the measured ground: lab.html?hall=hale. A new file in src/halls appears by itself.
//   &sides    numbers every side of every mass, with its length
//   &trees    scanned trees around it
//   &paved    paving in place of the lawn
//   &far      holds the far version, &near the near one
//   &when=2025-06-01T17:00:00Z   the sun of a photograph
//   ?hall=all every hall there is, for speed
//   &copies=110   that many halls in a grid 105 m apart, for speed. Copies repeat the halls shown

const files = import.meta.glob<Record<string, unknown>>(["../halls/*.ts", "!../halls/*.test.ts"], { eager: true });
const isSite = (value: unknown): value is HallSite => typeof value === "object" && !!value && "plan" in value && "build" in value;
const halls = new Map<string, HallSite[]>();
for (const [path, file] of Object.entries(files)) halls.set(path.split("/").at(-1)!.replace(".ts", ""), Object.values(file).filter(isSite));

const query = new URLSearchParams(location.search);
const note = document.querySelector<HTMLElement>("#note")!;

async function measuredGround() {
  const grid = grids.grids.find(({ file }) => file === "ground.bin.gz")!;
  const { x0, z0, step, columns, rows } = grid;
  // Some servers already unzip a file that ends in gz.
  const bytes = new Uint8Array(await (await fetch(groundUrl)).arrayBuffer());
  const zipped = bytes[0] === 0x1f && bytes[1] === 0x8b;
  const raw = zipped ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : bytes.buffer;
  const cm = new Int16Array(raw);
  for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < columns; c++, i++) cm[i] += c ? cm[i - 1] : r ? cm[i - columns] : 0;
  return (x: number, z: number) => {
    const u = Math.min(columns - 1.001, Math.max(0, (x - x0) / step)), v = Math.min(rows - 1.001, Math.max(0, (z - z0) / step));
    const i = Math.floor(u), j = Math.floor(v), k = j * columns + i;
    const north = cm[k] + (cm[k + 1] - cm[k]) * (u - i), south = cm[k + columns] + (cm[k + columns + 1] - cm[k + columns]) * (u - i);
    return (north + (south - north) * (v - j)) / 100;
  };
}

function groundSheet(ground: (x: number, z: number) => number, x: number, z: number, reach: number, step: number) {
  const n = Math.round((reach * 2) / step), position: number[] = [], index: number[] = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const px = x - reach + i * step, pz = z - reach + j * step;
      position.push(px, ground(px, pz), pz);
      if (i < n && j < n) {
        const a = j * (n + 1) + i, b = a + n + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, query.has("paved") ? walk() : lawn());
  mesh.receiveShadow = true;
  return mesh;
}

type View = { x: number; y: number | null; z: number; yaw: number; pitch: number; hfov: number; roll?: number };

async function start() {
  const wanted = query.get("hall")!;
  const shown = wanted === "all" ? [...halls.values()].flat() : halls.get(wanted);
  if (!shown?.length) throw new Error(`No hall "${wanted}" in src/halls. There is: ${[...halls.keys()].join(", ")}`);
  const ground = await measuredGround();
  exposure.value = Number(query.get("ev")) || 1.45;
  installFinishes();
  const renderer = new WebGPURenderer({ antialias: false, trackTimestamp: query.has("time") });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  document.body.append(renderer.domElement);
  renderer.domElement.style.cssText += ";position:fixed;left:0;top:0";
  await renderer.init();
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1.5, 0.12, 2600);
  camera.rotation.order = "YXZ";

  const group = new Group();
  const models: HallModel[] = [];
  for (const site of shown) {
    const model = site.build!(ground, group);
    group.add(model.group);
    model.group.traverse((child) => child instanceof HallModel && models.push(child));
  }
  const copies = Number(query.get("copies")) || 0;
  if (copies) {
    // Whole campus, roughly: the first hall stays where it is and the rest stand around it.
    group.clear();
    models.length = 0;
    const centre = (site: HallSite) => [0, 1].map((k) => {
      const all = site.plan.masses.flatMap((mass) => mass.outline.map((p) => p[k]));
      return (Math.min(...all) + Math.max(...all)) / 2;
    });
    const [ox, oz] = centre(shown[0]), across = Math.ceil(Math.sqrt(copies));
    for (let i = 0; i < copies; i++) {
      const site = shown[i % shown.length], [x, z] = centre(site);
      const dx = ox - x + ((i % across) - across / 2) * 105, dz = oz - z + (Math.floor(i / across) - across / 2) * 105;
      const model = site.build!((px, pz) => site.plan.floor - 0.1 + 0 * (px + pz), group);
      model.group.position.set(dx, ground(ox, oz) - site.plan.floor + 0.2, dz);
      group.add(model.group);
      model.group.traverse((child) => child instanceof HallModel && models.push(child));
    }
  }
  const lines = (copies ? [] : models).map((model) => {
    const near = model.ready().stats, far = model.far.stats;
    if (query.has("far")) model.hold = 1;
    if (query.has("near")) model.hold = 0;
    const show = (s: typeof near) => `${s.triangles} triangles, ${s.draws} draws, ${(s.bytes / 1e6).toFixed(2)} MB, ${s.milliseconds.toFixed(0)} ms`;
    return `${model.plan.name}: near ${show(near)}. Far ${show(far)}.`;
  });
  const points = shown.flatMap((site) => site.plan.masses.flatMap((mass) => mass.outline));
  const mid = (k: 0 | 1) => (Math.min(...points.map((p) => p[k])) + Math.max(...points.map((p) => p[k]))) / 2;
  const cx = mid(0), cz = mid(1);
  const plain = groundSheet(ground, Math.round(cx), Math.round(cz), 260, 2);

  let view: View = { x: cx, y: null, z: cz + 70, yaw: 0, pitch: 0.08, hfov: 70 };
  const place = (next: View) => {
    view = next;
    camera.position.set(next.x, next.y ?? ground(next.x, next.z) + 1.7, next.z);
    camera.rotation.set(next.pitch, next.yaw, next.roll ?? 0);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = (2 * Math.atan(Math.tan((next.hfov * Math.PI) / 360) / camera.aspect) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  place(view);
  renderer.setSize(innerWidth, innerHeight);
  const light = createLight(scene, camera, renderer, { when: query.has("when") ? new Date(query.get("when")!) : campusTime });
  scene.add(plain, group);
  let forest: ReturnType<typeof createForest> | undefined;
  if (query.has("trees")) {
    const data = await (await fetch(treesUrl)).json();
    const rows = (Array.isArray(data) ? data : data.trees) as [number, number, number, number, number, string][];
    forest = createForest(
      rows
        .filter(([x, z]) => Math.hypot(x - cx, z - cz) < 130)
        .map(([x, z, y, height, radius, kind]): Planting => ({ species: String(kind)[0] === "c" ? "pine" : "ash", x, y, z, height, radius, turned: 0.1 })),
    );
    scene.add(forest.group);
  }
  const picture = createPipeline(renderer, scene, camera);
  loadSurfaces(new LoadingManager());
  await surfacesReady();
  forest?.prepare(renderer);
  light.survey([plain, group], { x: cx, z: cz }, 420);
  const linking = performance.now();
  if (copies) {
    // As the game does, so that a speed test does not time the building of shaders.
    scene.add(finishSamples());
    await linkPrograms(renderer, scene, picture.main);
  }
  const linked = performance.now() - linking;

  if (query.has("sides")) labelSides(shown, camera);
  const problems = models.flatMap((model) => model.problems.map((text) => `${model.plan.name}: ${text}`));
  if (!query.has("quiet")) note.innerText = [...lines, ...problems].join("\n");
  for (const text of problems) console.warn(text);

  addEventListener("resize", () => {
    renderer.setSize(innerWidth, innerHeight);
    place(view);
  });
  walkAbout(renderer.domElement, camera, () => view, place);
  let frames = 0, last = performance.now();
  const times: number[] = [];
  const draw = () => {
    const now = performance.now();
    times.push(now - last);
    if (times.length > 600) times.shift();
    last = now;
    light.update();
    forest?.update(camera, now / 1000);
    picture.render();
    frames++;
  };
  renderer.setAnimationLoop(draw);
  Object.assign(window, {
    lab: { renderer, scene, camera, light, models, times, handover, ground, stats: lines, problems, linked, frames: () => frames, place, draw },
    labReady: true,
  });
}

/** W, A, S, D to move, drag to look, Q and E for height, Shift to hurry. */
function walkAbout(canvas: HTMLCanvasElement, camera: PerspectiveCamera, now: () => View, go: (view: View) => void) {
  const keys = new Set<string>();
  addEventListener("keydown", (event) => keys.add(event.code));
  addEventListener("keyup", (event) => keys.delete(event.code));
  canvas.addEventListener("pointermove", (event) => {
    if (!event.buttons) return;
    const v = now();
    go({ ...v, yaw: v.yaw + event.movementX * 0.003, pitch: v.pitch + event.movementY * 0.003 });
  });
  const pressed = (more: string, less: string) => Number(keys.has(more)) - Number(keys.has(less));
  let last = performance.now();
  const step = (time: number) => {
    const right = pressed("KeyD", "KeyA"), ahead = pressed("KeyW", "KeyS"), up = pressed("KeyE", "KeyQ");
    const d = ((time - last) / 1000) * (keys.has("ShiftLeft") ? 40 : 9);
    last = time;
    if (right || ahead || up) {
      const v = now(), s = Math.sin(v.yaw), c = Math.cos(v.yaw);
      go({ ...v, x: v.x + (right * c - ahead * s) * d, z: v.z - (right * s + ahead * c) * d, y: up || v.y !== null ? camera.position.y + up * d : null });
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function labelSides(shown: readonly HallSite[], camera: PerspectiveCamera) {
  const tags = shown.flatMap((site) =>
    site.plan.masses.flatMap((mass, m) =>
      sidesOf(mass.outline)
        .filter(({ length }) => length > 1.5)
        .map((side) => {
          const tag = document.createElement("div");
          tag.textContent = `${mass.name ?? m}:${side.index} ${side.length.toFixed(1)}`;
          tag.style.cssText = "position:fixed;font:11px system-ui;color:#fff;background:#000a;padding:1px 4px;transform:translate(-50%,-50%);white-space:nowrap";
          document.body.append(tag);
          return { tag, side, at: new Vector3((side.a[0] + side.b[0]) / 2, site.plan.floor + 2, (side.a[1] + side.b[1]) / 2) };
        }),
    ),
  );
  const p = new Vector3();
  const move = () => {
    for (const { tag, side, at } of tags) {
      const facing = (camera.position.x - at.x) * side.nx + (camera.position.z - at.z) * side.nz > 0;
      p.copy(at).project(camera);
      tag.style.display = facing && p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1 ? "" : "none";
      tag.style.left = (p.x * 0.5 + 0.5) * innerWidth + "px";
      tag.style.top = (0.5 - p.y * 0.5) * innerHeight + "px";
    }
    requestAnimationFrame(move);
  };
  move();
}

start().catch((error) => {
  console.error(error);
  note.textContent = String(error);
});
