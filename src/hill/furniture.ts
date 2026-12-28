import { BoxGeometry, Color, CylinderGeometry, Euler, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import type { Elevation, Ring } from "../site.ts";
import map from "./map.json" with { type: "json" };

// Lamps, stop signs, the signals at Broadway, and the wires of the alleys. Stop signs and signals stand where the map
// has them. GUESS: the places of lamps and poles, and all sizes.

const STEEL = 0x8b9094, BLACK = 0x26272a, WOOD = 0x59493b, YELLOW = 0xc79a1c;
/** Lamp heads, for the light they throw at night: place and height above the ground. */
export const hillLamps: readonly { x: number; z: number; up: number }[] = map.lamps.map(([x, z, turn]) => {
  const a = (turn * Math.PI) / 180;
  return { x: x / 100 + Math.sin(a) * 1.75, z: z / 100 - Math.cos(a) * 1.75, up: 6.9 };
});

/** One shape, stretched and tinted piece by piece. */
function batch(geometry: BufferGeometry, name: string) {
  const queue: { matrix: Matrix4; color: number }[] = [];
  return {
    put(x: number, y: number, z: number, w: number, h: number, d: number, color: number, yaw = 0, roll = 0) {
      const turn = new Quaternion().setFromEuler(new Euler(0, yaw, roll, "YXZ"));
      queue.push({ matrix: new Matrix4().compose(new Vector3(x, y, z), turn, new Vector3(w, h, d)), color });
    },
    mesh() {
      const mesh = new InstancedMesh(geometry, new MeshStandardMaterial({ roughness: 0.65 }), queue.length);
      mesh.name = name;
      mesh.castShadow = mesh.receiveShadow = true;
      queue.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, new Color(color));
      });
      return mesh;
    },
  };
}

/** STOP in strokes: middle, half width and half height, in twentieths of a letter that is 20 high and 10 wide. */
const word: readonly (readonly [number, number, number, number])[][] = [
  [[0, 9, 5, 1.2], [0, 0, 5, 1.2], [0, -9, 5, 1.2], [-4, 4.5, 1.2, 4.5], [4, -4.5, 1.2, 4.5]],
  [[0, 9, 5, 1.2], [0, -1, 1.2, 9]],
  [[0, 9, 5, 1.2], [0, -9, 5, 1.2], [-4, 0, 1.2, 9], [4, 0, 1.2, 9]],
  [[0, 9, 5, 1.2], [0, 0, 5, 1.2], [-4, 0, 1.2, 10], [4, 4.5, 1.2, 4.5]],
];

export function createFurniture(ground: Elevation) {
  const group = new Group(), low: Ring[] = [];
  const box = batch(new BoxGeometry(), "hill-boxes"), round = batch(new CylinderGeometry(1, 1, 1, 10), "hill-rounds");
  const plate = batch(new CylinderGeometry(1, 1, 1, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), "hill-plates");
  const stop = (x: number, z: number, r: number) => low.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => ({ x: x + u * r, z: z + v * r })));
  /** A straight rod between two places. */
  const rod = (a: Vector3, b: Vector3, r: number, color: number) => {
    const way = b.clone().sub(a), long = way.length(), flat = Math.hypot(way.x, way.z);
    round.put((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, r, long, r, color, Math.atan2(-way.z, way.x), Math.atan2(way.y, flat) - Math.PI / 2);
  };
  for (const [a, b, turn] of map.lamps) {
    const [x, z, yaw] = [a / 100, b / 100, (turn * Math.PI) / 180], y = ground(x, z);
    const [dx, dz] = [Math.sin(yaw), -Math.cos(yaw)];
    round.put(x, y + 0.2, z, 0.13, 0.4, 0.13, STEEL);
    round.put(x, y + 3.4, z, 0.065, 6.8, 0.065, STEEL);
    rod(new Vector3(x, y + 6.7, z), new Vector3(x + dx * 1.5, y + 7, z + dz * 1.5), 0.032, STEEL);
    box.put(x + dx * 1.75, y + 6.99, z + dz * 1.75, 0.62, 0.1, 0.25, STEEL, Math.atan2(-dz, dx));
    box.put(x + dx * 1.78, y + 6.925, z + dz * 1.78, 0.42, 0.03, 0.18, 0xf1ead8, Math.atan2(-dz, dx));
    stop(x, z, 0.13);
  }
  for (const [a, b, turn] of map.signs) {
    const [x, z, yaw] = [a / 100, b / 100, (-turn * Math.PI) / 180], y = ground(x, z), [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    box.put(x, y + 1.35, z, 0.05, 2.7, 0.05, STEEL, yaw);
    for (const [size, out, color] of [[0.33, 0.035, 0xe4e3de], [0.308, 0.041, 0x9d1a17]]) plate.put(x + s * out, y + 2.35, z + c * out, size, size, 0.012, color, yaw);
    word.forEach((strokes, i) => {
      for (const [across, up, wide, high] of strokes) {
        const u = (i - 1.5) * 0.128 + across * 0.0095;
        box.put(x + s * 0.049 + c * u, y + 2.35 + up * 0.0095, z + c * 0.049 - s * u, wide * 0.019, high * 0.019, 0.004, 0xe4e3de, yaw);
      }
    });
    stop(x, z, 0.08);
  }
  // Pleasant Street meets Broadway at a light. The mast stands on the corner and its arm reaches over the lanes.
  for (const [x, z, dx, dz, long] of [[-475.6, -101.4, 0.47, 0.88, 7.5], [-451.6, -96.6, -0.47, -0.88, 7.5], [-474.5, -80.2, 0, -1, 4.4]]) {
    const y = ground(x, z), at = (u: number, up: number) => new Vector3(x + dx * u, y + up, z + dz * u);
    round.put(x, y + 3.1, z, 0.12, 6.2, 0.12, BLACK);
    rod(at(0, 5.7), at(long, 6.1), 0.07, BLACK);
    for (const u of [long * 0.55, long * 0.96]) {
      const p = at(u, 5.6), yaw = Math.atan2(-dz, dx);
      box.put(p.x, p.y, p.z, 0.32, 1.05, 0.24, YELLOW, yaw);
      for (const side of [-1, 1]) [0x7a1512, 0x6b5312, 0x23c26a].forEach((color, k) => box.put(p.x - dz * 0.125 * side, p.y + 0.32 - k * 0.32, p.z + dx * 0.125 * side, 0.2, 0.2, 0.02, color, yaw));
    }
    stop(x, z, 0.2);
  }
  // Wooden poles with a cross arm, and three wires that sag between neighbours in one alley.
  const tops = map.poles.map(([a, b, north]) => {
    const [x, z] = [a / 100, b / 100], y = ground(x, z);
    round.put(x, y + 5, z, 0.13, 10, 0.13, WOOD);
    box.put(x, y + 9.3, z, north ? 2.2 : 0.1, 0.12, north ? 0.1 : 2.2, WOOD);
    stop(x, z, 0.16);
    return { x, y: y + 9.42, z, north };
  });
  tops.forEach((a, i) => {
    const b = tops[i + 1];
    if (!b || a.north !== b.north || Math.hypot(b.x - a.x, b.z - a.z) > 62 || Math.abs(a.north ? b.x - a.x : b.z - a.z) > 6) return;
    for (const side of [-0.95, 0.2, 0.95]) {
      const [ox, oz] = a.north ? [side, 0] : [0, side];
      const at = (t: number) => new Vector3(a.x + (b.x - a.x) * t + ox, a.y + (b.y - a.y) * t - 4 * 0.85 * t * (1 - t), a.z + (b.z - a.z) * t + oz);
      for (let k = 0; k < 6; k++) rod(at(k / 6), at((k + 1) / 6), 0.011, BLACK);
    }
  });
  group.add(box.mesh(), plate.mesh(), round.mesh());
  return { group, low };
}
