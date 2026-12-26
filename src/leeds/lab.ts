import { BufferGeometry, Float32BufferAttribute, Mesh, PerspectiveCamera, Scene, WebGPURenderer } from "three/webgpu";
import scanUrl from "../../data/processed/boulder/main-campus/scan/ground-leeds.bin.gz?url";
import { decodeScan } from "./scan.ts";
import { asphalt, campusMix, campusTime, concrete, createForest, createGrass, createLight, createPipeline, exposure, glass, koelbelMix, lawn, limestone, metal, mulch, sandstone, stonePanels, surfacesReady, tile, walk } from "../surfaces/index.ts";
import { gradeLeeds, walkLeeds } from "./grounds.ts";
import { createLeeds, createLeedsGrounds } from "./index.ts";
import { plainFinishes, type Finishes } from "./materials.ts";
import { axis } from "./openings.ts";

// Leeds alone with the realistic surfaces, on the ground of the laser scan. Open leeds.html with `npm run dev`.
// Options in the address: ?at=2025-06-26T17:27:34Z sets the sun, ?ev= the exposure, ?bare leaves out trees and grass.

const query = new URLSearchParams(location.search);

export const realFinishes = (): Finishes => ({
  ...plainFinishes((color, roughness, metalness) => metal({ color, roughness, metalness })),
  // The colors that the look branch has settled on. It will bring them itself when the two meet.
  front: sandstone({ mix: { ...koelbelMix, rose: [0.555, 0.275, 0.218], gold: [0.57, 0.355, 0.235], grey: [0.5, 0.395, 0.37], joint: [0.1, 0.066, 0.054] } }),
  stone: sandstone({ mix: { ...campusMix, rose: [0.47, 0.235, 0.16], gold: [0.63, 0.425, 0.225] } }),
  panels: stonePanels(),
  lime: limestone(),
  blush: limestone({ color: 0xccab9b }),
  concrete: concrete(),
  cast: concrete({ boards: false }),
  paving: walk({ joints: 1.8 }),
  mulch: mulch(),
  tile: tile({ color: 0xf7e9cd }),
  dome: tile({ color: 0xf7e9cd,  around: { x: axis, y: 13.85, z: 355.84, radius: 3.6 } }),
  glass: glass({ room: { wide: 3.1, high: 4.05, deep: 5.5, floor: -8.05 } }),
});

const renderer = new WebGPURenderer({ antialias: false });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);
const scene = new Scene();
const camera = new PerspectiveCamera(40, 1.5, 0.12, 2600);
camera.rotation.order = "YXZ";
exposure.value = Number(query.get("ev")) || 1.45;

type View = { x: number; y: number | null; z: number; yaw: number; pitch: number; hfov: number; roll?: number };
let view: View = { x: 626.19, y: -8.7, z: 411.58, yaw: -0.11, pitch: 0.212, hfov: 61.9 };

async function start() {
  const scan = await decodeScan(scanUrl);
  const ground = gradeLeeds(scan);
  const floor = walkLeeds(ground);
  function place(next: View) {
    view = next;
    camera.position.set(next.x, next.y ?? floor(next.x, next.z) + 1.7, next.z);
    camera.rotation.set(next.pitch, next.yaw, next.roll ?? 0);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = (2 * Math.atan(Math.tan((next.hfov * Math.PI) / 360) / camera.aspect) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  await renderer.init();
  place(view);
  renderer.setSize(innerWidth, innerHeight);
  const when = query.get("at");
  const light = createLight(scene, camera, renderer, { when: when ? new Date(when) : campusTime });

  /** South drive, by eye from the photographs. The game draws its own. */
  const drive = (x: number, z: number) => z > 389 + Math.min(8, 0.0052 * (x - 632) ** 2);
  const sheet = (keep: (x: number, z: number) => boolean) => {
    const [step, position, index, seen] = [0.5, [] as number[], [] as number[], new Map<number, number>()];
    const corner = (i: number, j: number) => {
      const key = i * 1000 + j;
      let at = seen.get(key);
      if (at === undefined) {
        const [x, z] = [530 + i * step, 200 + j * step];
        seen.set(key, (at = position.length / 3));
        position.push(x, ground(x, z), z);
      }
      return at;
    };
    for (let i = 0; i < 400; i++)
      for (let j = 0; j < 480; j++) {
        if (!keep(530.25 + i * step, 200.25 + j * step)) continue;
        const [a, b, c, d] = [corner(i, j), corner(i, j + 1), corner(i + 1, j + 1), corner(i + 1, j)];
        index.push(a, b, c, a, c, d);
      }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
  };
  const turf = new Mesh(sheet((x, z) => !drive(x, z)), lawn());
  const road = new Mesh(sheet(drive), asphalt());
  const finishes = realFinishes();
  const building = createLeeds(finishes);
  const outside = createLeedsGrounds(ground, finishes);
  const solids = [turf, road, building, outside.group];
  for (const mesh of [turf, road]) mesh.receiveShadow = true;
  scene.add(...solids);
  const bare = query.has("bare");
  const tree = (species: "pine" | "spruce" | "lilac" | "maple" | "ash" | "locust", x: number, z: number, height: number, radius?: number) => ({ species, x, z, y: ground(x, z), height, radius, turned: 0.1 });
  const forest = createForest(
    bare
      ? []
      : [
          tree("pine", 639.8, 384.2, 9.6, 3.9),
          tree("pine", 621.2, 383.6, 8.6, 3.2),
          tree("pine", 613.9, 382.8, 6.3, 2.2),
          tree("spruce", 626.9, 383, 7.7, 2.35),
          tree("lilac", 629.2, 383.4, 3.2, 1.2),
          tree("lilac", 635.9, 382.8, 3.8, 1.5),
          tree("maple", 651.5, 383.5, 9.5, 3.2),
          tree("maple", 595.5, 276.2, 4.6, 1),
          tree("maple", 608.6, 285.6, 4.4, 0.9),
          tree("maple", 594.4, 284, 4.8, 1.1),
          tree("ash", 578, 334, 12, 4.6),
          tree("locust", 597.4, 249, 11, 5.4),
          tree("ash", 572, 300, 12, 5),
        ],
  );
  const grass = createGrass({ height: ground, cover: (x, z) => (drive(x, z) || Math.abs(floor(x, z) - ground(x, z)) > 0.01 || (x > 600 && x < 662 && z > 236 && z < 376) ? 0 : 1) });
  scene.add(forest.group);
  if (!bare) scene.add(grass.group);
  const picture = createPipeline(renderer, scene, camera, {});
  await surfacesReady();
  light.survey(solids, { x: 625, z: 325 });

  let frames = 0;
  addEventListener("resize", () => {
    renderer.setSize(innerWidth, innerHeight);
    place(view);
    light.reshape();
  });
  renderer.setAnimationLoop(() => {
    light.update();
    forest.update(camera, 0);
    grass.update(camera);
    picture.render();
    frames++;
  });
  Object.assign(window, {
    lab: {
      renderer,
      scene,
      camera,
      triangles: [building.userData.triangles, outside.group.userData.triangles],
      frames: () => frames,
      place(next: View) {
        place(next);
        light.reshape();
      },
    },
    labReady: true,
  });
}
start().catch((error) => {
  console.error(error);
  document.querySelector("#note")!.textContent = String(error);
});
