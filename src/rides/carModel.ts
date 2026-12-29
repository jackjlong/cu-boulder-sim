import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  Euler,
  Group,
  InstancedMesh,
  LinearFilter,
  type LoadingManager,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { addLight } from "../surfaces/index.ts";
import { type Car, wheelbase } from "./car.ts";
import { lacquer, pane, rearLamps } from "./carFinish.ts";
import { finishes, type Finish, type XYZ } from "./shapes.ts";
import model from "./m3.bin?url";

// Blender G80 in metres, centred between the axles and facing -z. Each finish
// gets one draw per moving part. The same bytes work offline and in Vite.
type Part = { name: string; finish: Finish | "brake"; at: XYZ; count: number; indices: number };
async function buildCar(url: string) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`M3 request failed (${response.status})`);
  const data = await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const size = new DataView(data).getUint32(0, true);
  const { colors, parts } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))) as { colors: XYZ[]; parts: Part[] };
  if (!colors.every((color) => color.length === 3 && color.every(Number.isFinite))) throw new Error("Invalid M3 palette");
  const group = new Group(),
    pivots = new Map<string, Group>();
  const brake = finishes.lamp.clone(),
    paint = lacquer(finishes.paint.clone()),
    glass = pane(finishes.glass.clone());
  const materials = { ...finishes, paint, glass, brake, lamp: finishes.lamp.clone(), shell: finishes.shell.clone() };
  // The body panels and thin optical lenses are single faces in the Blender file.
  paint.side = materials.lamp.side = brake.side = materials.shell.side = DoubleSide;
  let start = 4 + size;
  function next(length: number) {
    if (!Number.isSafeInteger(length) || length <= 0 || start + length > data.byteLength) throw new Error("Invalid M3 part length");
    const from = start;
    start += length;
    return data.slice(from, start);
  }
  for (const { name, finish, at, count, indices } of parts) {
    if (!Object.hasOwn(materials, finish) || !Number.isInteger(count) || !Number.isInteger(indices) || indices % 3 ||
        at.length !== 3 || !at.every(Number.isFinite)) throw new Error("Invalid M3 part");
    // Six signed 16-bit channels (tenths of mm and unit normals), then a palette index.
    const channels = new Int16Array(next(count * 14));
    const position = new Float32Array(count * 3),
      normal = new Float32Array(count * 3),
      color = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < 3; j++) {
        position[3 * i + j] = channels[count * j + i] / 10000;
        normal[3 * i + j] = channels[count * (j + 3) + i] / 32767;
      }
      color.set(colors[channels[6 * count + i]], 3 * i);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(position, 3));
    geometry.setAttribute("normal", new BufferAttribute(normal, 3));
    geometry.setAttribute("color", new BufferAttribute(color, 3));
    const index = count <= 65535 ? new Uint16Array(next(indices * 2)) : new Uint32Array(next(indices * 4));
    if (index.some((vertex) => vertex >= count)) throw new Error("Invalid M3 triangle");
    geometry.setIndex(new BufferAttribute(index, 1));
    const mesh = new Mesh(geometry, materials[finish]);
    mesh.name = finish;
    mesh.castShadow = finish !== "glass" && finish !== "lamp" && finish !== "brake";
    // Glass takes shade too, or the sun would glint in it under a tree.
    mesh.receiveShadow = mesh.castShadow || finish === "glass";
    if (finish === "glass") mesh.renderOrder = 3;
    let pivot = pivots.get(name);
    if (!pivot) {
      pivot = new Group();
      pivot.name = name;
      pivot.position.set(...at);
      pivot.rotation.order = "YXZ";
      pivots.set(name, pivot);
      group.add(pivot);
    }
    pivot.add(mesh);
  }
  const body = pivots.get("Body");
  if (!body || start !== data.byteLength) throw new Error("Incomplete M3 model");
  return { group, body, pivots, setBrakes: rearLamps(brake) };
}

/** The static ground shading can't see the moving chassis. One soft patch
 * fills the gap underneath, darkest where each tyre touches the street. */
function contactShadow() {
  const width = 64, height = 128;
  const pixels = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const x = Math.abs(((i % width) + 0.5) / width - 0.5) * 3.2;
    const z = Math.abs((Math.floor(i / width) + 0.5) / height - 0.5) * 6;
    const body = Math.exp(-((x / 1.01) ** 4 + (z / 2.26) ** 6));
    const tyre = Math.exp(-(((x - 0.805) / 0.19) ** 2 + ((z - wheelbase / 2) / 0.28) ** 2));
    pixels[4 * i + 3] = Math.round(144 * body + 122 * tyre);
  }
  const map = new DataTexture(pixels, width, height);
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  const shade = new Mesh(new PlaneGeometry(3.2, 6), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.025;
  return shade;
}

export async function createCarModel(ground: (x: number, z: number) => number, manager: LoadingManager) {
  const axle = wheelbase / 2;
  // Reuse the standalone page's embedded URL without joining the required campus image requests.
  const { group, body, pivots, setBrakes } = await buildCar(manager.resolveURL(model));
  group.add(contactShadow());
  group.rotation.order = "YXZ";
  const lamps = [-1, 1].map(() => addLight({ at: [0, 0, 0], aim: [0, -0.08, -1], color: 0xfff2d8, strength: 70, reach: 34, spread: 26, shine: 0.7 }));
  group.visible = false;
  const hideLights = () => {
    for (const lamp of lamps) lamp.set(0xfff2d8, 0);
  };
  const hide = () => {
    group.visible = false;
    hideLights();
  };
  // Join the previous rear tyre contacts to the new ones, even when the tail swings wide.
  const tracks = new InstancedMesh(
    new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: 0x090d10, transparent: true, opacity: 0.37, depthWrite: false, side: DoubleSide }),
    240,
  );
  tracks.userData.moves = true;
  tracks.frustumCulled = false;
  tracks.count = 0;
  let cursor = 0;
  const last = [new Vector3(), new Vector3()];
  const clearTracks = () => {
    tracks.count = cursor = 0;
    for (const p of last) p.x = Infinity;
  };
  function tread(s: Car) {
    const a = Math.sin(s.yaw),
      b = Math.cos(s.yaw);
    for (const [i, p] of last.entries()) {
      const side = i ? 0.8025 : -0.8025,
        x = s.x + side * b + axle * a,
        z = s.z - side * a + axle * b;
      const y = ground(x, z) + 0.028;
      const dx = x - p.x,
        dz = z - p.z,
        d = Math.hypot(dx, dz);
      if (d < 0.19) continue;
      if (d < 5 && s.asphalt && Math.abs(s.slip) > 0.19) {
        const q = new Quaternion().setFromEuler(new Euler(-Math.atan2(y - p.y, d), Math.atan2(dx, dz), 0, "YXZ"));
        const center = new Vector3(x, y, z).lerp(p, 0.5);
        tracks.setMatrixAt(cursor, new Matrix4().compose(center, q, new Vector3(0.196, 1, d + 0.014)));
        tracks.count = Math.min(240, tracks.count + 1);
        cursor = (cursor + 1) % 240;
        tracks.instanceMatrix.needsUpdate = true;
      }
      p.set(x, y, z);
    }
  }
  hide();
  return {
    group,
    body,
    hide,
    hideLights,
    clearTracks,
    tracks,
    draw(s: Car) {
      tread(s);
      group.visible = true;
      group.position.set(s.x, s.y, s.z);
      group.rotation.set(s.pitch, s.yaw, s.lean);
      setBrakes(s.braking);
      for (const [name, part] of pivots) {
        if (name === "Body") part.rotation.set(s.bodyPitch, 0, s.bodyRoll);
        // The calipers turn with the front wheels but never spin with the rims.
        else part.rotation.set(name.startsWith("Wheel_") ? s.roll : 0, part.position.z < 0 ? s.steer : 0, 0);
      }
      const a = Math.sin(s.yaw),
        b = Math.cos(s.yaw);
      lamps.forEach((light, i) => {
        const side = i ? 0.6 : -0.6;
        light.move(s.x + b * side - 2.34 * a, s.y + 0.65, s.z - a * side - 2.34 * b, [-a, s.pitch - 0.08, -b]);
        light.set(0xfff2d8, 70);
      });
    },
  };
}
