import type { Face, Litter } from "./empties.ts";
import {
  BoxGeometry, BufferGeometry, CircleGeometry, CylinderGeometry, Euler, Float32BufferAttribute, Group,
  IcosahedronGeometry, LatheGeometry, Matrix4, Mesh, Quaternion, Vector2, Vector3, type Material,
} from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { palette } from "./palette.ts";
import { onYardSurface, rise } from "./sigmaNuPlot.ts";
import type { Elevation } from "./site.ts";
import { plain } from "./surfaces/index.ts";

type Turn = [number, number, number];
type Batch = BufferGeometry[];

const card = 0xa87f54, damp = 0x65472f, kraft = 0xb8946a, paper = 0xe4dfd2, grease = 0x8a5a2c;
const crust = 0xc08a4a, cheese = 0xe0b04c, sauce = 0x9c3524, steel = 0xa3a5a4;

// The mess is invented. It keeps to the walls, the shed and the tables, so
// the back walk, the west door, the court openings and the alley stay clear.
/** Things a player should walk around: x, z, width, depth. */
export const backlotSolids = [
  [-697.05, -130.92, 3.1, 0.95], // bags against the shed
  [-698.2, -126.6, 2.6, 0.64], // bins behind the rear wing
  [-701.13, -118.97, 0.62, 3.6], // plywood bar on two kegs
] as const;

/** Repeatable scatter from 0 to 1. */
const chance = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Move each corner by its position alone, so shared corners stay joined. */
function crumple(shape: BufferGeometry, amount: number, seed: number) {
  const p = shape.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const bend = (k: number) => amount * Math.sin(x * 17 * k + seed) * Math.cos(z * 13 + y * 19 * k + seed * k);
    p.setXYZ(i, x + bend(1), y + bend(1.4), z + bend(0.8));
  }
  return shape;
}

/** Bake one part. `low` stains its foot, as if it had stood in a puddle. */
function add(batch: Batch, shape: BufferGeometry, color: number, at: Vector3, turn: Turn = [0, 0, 0], low = color) {
  if (shape instanceof IcosahedronGeometry) {
    shape.deleteAttribute("uv");
    shape.deleteAttribute("normal");
    shape = mergeVertices(shape);
  }
  shape.computeVertexNormals();
  const part = shape.index ? shape.toNonIndexed() : shape;
  part.deleteAttribute("uv");
  part.computeBoundingBox();
  const { min, max } = part.boundingBox!, p = part.getAttribute("position");
  const tints = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const wet = low === color ? 0 : Math.max(0, 1 - (p.getY(i) - min.y) / (max.y - min.y) * 2.2);
    for (let k = 0; k < 3; k++) {
      const shift = 16 - k * 8, a = (color >> shift & 255) / 255, b = (low >> shift & 255) / 255;
      tints[i * 3 + k] = (a + (b - a) * wet) ** 2.2;
    }
  }
  part.setAttribute("color", new Float32BufferAttribute(tints, 3));
  part.applyMatrix4(new Matrix4().compose(at, new Quaternion().setFromEuler(new Euler(...turn, "YXZ")), new Vector3(1, 1, 1)));
  batch.push(part);
}

export function backlot(group: Group, ground: Elevation, litter: Litter, wet: Face) {
  const rubbish: Batch = [], plastic: Batch = [], metal: Batch = [];
  const foot = (x: number, z: number) => ground(x, z) + (onYardSurface(x, z) ? rise : 0);
  const on = (x: number, z: number, up = 0) => new Vector3(x, foot(x, z) + up, z);
  /** Place a part in the frame of a larger object. */
  const local = (o: Vector3, yaw: number, x: number, y: number, z: number) =>
    new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), yaw).add(o);

  function bag(at: Vector3, r: number, seed: number, color: number = palette.ink) {
    const shape = new IcosahedronGeometry(r, 4), p = shape.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), t = y / r;
      const fold = 1 + 0.07 * Math.sin(a * 7 + seed + t * 2) * (1 - t * t) + 0.05 * Math.sin(a * 3 + seed * 2);
      const neck = t > 0.55 ? 1 - (t - 0.55) * 0.95 : 1;
      p.setXYZ(i, x * fold * neck, Math.max(-r * 0.62, y * (t > 0.55 ? 1.08 : 0.9)), z * fold * neck);
    }
    const yaw = seed * 2.4, lean = 0.22 * Math.sin(seed * 5);
    add(plastic, crumple(shape, r * 0.025, seed), color, at.clone().setY(at.y + r * 0.6), [lean, yaw, 0]);
    for (const s of [-1, 1])
      add(plastic, crumple(new CylinderGeometry(r * 0.19, r * 0.05, r * 0.42, 7), 0.012, seed), color, local(at, yaw, s * r * 0.1, r * 1.68, lean * r), [lean, yaw, s * -0.5]);
  }

  /** An open box with bowed walls, loose flaps and a damp foot. */
  function carton(at: Vector3, w: number, h: number, d: number, yaw: number, seed: number, crush = 0.1) {
    add(rubbish, new BoxGeometry(w, 0.012, d), damp, local(at, yaw, 0, 0.012, 0), [0, yaw, 0]);
    for (const s of [-1, 1]) {
      const a = s * crush * (0.6 + chance(seed + s)), b = s * crush * (0.5 + chance(seed + s + 5));
      add(rubbish, crumple(new BoxGeometry(w, h, 0.012, 5, 4, 1), 0.012, seed), card, local(at, yaw, 0, h / 2, s * d / 2), [a, yaw, 0], damp);
      add(rubbish, crumple(new BoxGeometry(0.012, h, d, 1, 4, 5), 0.012, seed), card, local(at, yaw, s * w / 2, h / 2, 0), [0, yaw, -b], damp);
      add(rubbish, new BoxGeometry(w * 0.94, 0.01, d * 0.42), kraft, local(at, yaw, 0, h * 0.95, s * d * 0.7), [s * (0.35 + chance(seed + 8)), yaw, 0]);
      add(rubbish, new BoxGeometry(w * 0.4, 0.01, d * 0.9), kraft, local(at, yaw, s * w * 0.69, h * 0.94, 0), [0, yaw, -s * (0.5 + chance(seed + 9))]);
    }
  }

  /** A flattened sheet with a ragged edge, laid over the ground beneath it. */
  function sheet(x: number, z: number, w: number, d: number, yaw: number, seed: number) {
    const shape = new BoxGeometry(w, 0.012, d, 9, 1, 7).rotateY(yaw), p = shape.getAttribute("position"), y = foot(x, z);
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getZ(i), tear = 1 - 0.11 * Math.abs(Math.sin(u * 23 + v * 31 + seed));
      const curl = 0.045 * Math.max(0, Math.hypot(u / w, v / d) - 0.42) / 0.28;
      p.setXYZ(i, u * tear, p.getY(i) + 0.018 + curl + foot(x + u * tear, z + v * tear) - y, v * tear);
    }
    add(rubbish, shape, seed % 2 ? card : 0x8d6a47, new Vector3(x, y, z));
  }

  function slice(at: Vector3, yaw: number, eaten = 0) {
    const r = 0.17 - eaten;
    add(rubbish, new CylinderGeometry(r, r, 0.012, 5, 1, false, -0.38, 0.76), cheese, local(at, yaw, 0, 0.008, eaten), [0, yaw, 0]);
    add(rubbish, new CylinderGeometry(0.014, 0.014, 0.13, 6), crust, local(at, yaw, 0, 0.016, 0.168), [0, yaw, Math.PI / 2]);
    for (const [u, v] of [[-0.022, 0.125], [0.025, 0.105]])
      add(rubbish, new CylinderGeometry(0.017, 0.017, 0.006, 8), sauce, local(at, yaw, u, 0.016, v));
  }

  function pizza(at: Vector3, yaw: number, slices: number, lid = 1.9) {
    const w = 0.42;
    add(rubbish, new BoxGeometry(w, 0.008, w), kraft, local(at, yaw, 0, 0.006, 0), [0, yaw, 0]);
    add(rubbish, new CircleGeometry(0.17, 14).rotateX(-Math.PI / 2), grease, local(at, yaw, 0.01, 0.0125, 0), [0, yaw, 0]);
    for (const s of [-1, 1]) {
      add(rubbish, new BoxGeometry(w, 0.042, 0.006), kraft, local(at, yaw, 0, 0.022, s * w / 2), [0, yaw, 0]);
      add(rubbish, new BoxGeometry(0.006, 0.042, w), kraft, local(at, yaw, s * w / 2, 0.022, 0), [0, yaw, 0]);
    }
    const c = Math.cos(lid), s = Math.sin(lid);
    add(rubbish, new BoxGeometry(w, 0.008, w), paper, local(at, yaw, 0, 0.045 + s * w / 2, -w / 2 + c * w / 2), [-lid, yaw, 0]);
    for (let i = 0; i < slices; i++) slice(local(at, yaw, 0, 0.013, 0), yaw + i * 0.82 + 0.6, i % 2 * 0.05);
  }

  const wad = (at: Vector3, seed: number, color = paper) =>
    add(rubbish, crumple(new BoxGeometry(0.112, 0.014, 0.097, 4, 1, 4), 0.028, seed), color, at.setY(at.y + 0.028), [0.12, seed, -0.08]);

  function plate(at: Vector3, seed: number, food = false) {
    const rim = new LatheGeometry([[0, 0], [0.075, 0], [0.115, 0.015], [0.115, 0.02], [0.075, 0.004], [0, 0.004]].map(([r, y]) => new Vector2(r, y)), 14);
    add(rubbish, crumple(rim, 0.004, seed), paper, at, [0, seed, food ? 0 : 0.09]);
    if (food) slice(at.clone().add(new Vector3(0, 0.012, 0)), seed, 0.06);
  }

  /** A crushed takeaway bag, a carton on its side and the fries that fell out. */
  function takeaway(at: Vector3, yaw: number, seed: number) {
    add(rubbish, crumple(new BoxGeometry(0.2, 0.23, 0.13, 4, 5, 3), 0.024, seed), kraft, local(at, yaw, 0, 0.09, 0), [1.25, yaw, 0.1], grease);
    add(rubbish, crumple(new CylinderGeometry(0.052, 0.034, 0.1, 4), 0.006, seed), sauce, local(at, yaw, 0.2, 0.045, 0.1), [0, yaw, 1.5]);
    for (let i = 0; i < 9; i++) {
      const p = local(at, yaw, 0.17 + 0.23 * chance(seed + i), 0, 0.02 + 0.24 * chance(seed + i + 20));
      add(rubbish, new BoxGeometry(0.062, 0.009, 0.009), cheese, p.setY(at.y + 0.007), [0, i * 2.1, 0]);
    }
    for (const s of [0, 1]) add(rubbish, new BoxGeometry(0.13, 0.035, 0.13), paper, local(at, yaw, -0.21, 0.02 + s * 0.06, 0.09 - s * 0.075), [-s * 1.2, yaw, 0]);
  }

  /** Two uneven washes, the darker one inside the other. Both follow the paving. */
  function spill(x: number, z: number, r: number, seed: number, color = 0x894216) {
    for (const [size, up] of [[1, 0.009], [0.62, 0.013]]) {
      const edge = Array.from({ length: 52 }, (_, i) => {
        const a = -Math.PI * 2 * i / 52;
        const k = r * size * (1 + 0.17 * Math.sin(a * 3 + seed) + 0.11 * Math.sin(a * 7 + seed * 3 + size));
        const u = x + Math.cos(a) * k, v = z + Math.sin(a) * k * 0.72;
        return [u, foot(u, v) + up, v] as const;
      });
      const center = [x, foot(x, z) + up, z] as const;
      edge.forEach((a, i) => wet({ color }, [center, a, edge[(i + 1) % edge.length]]));
    }
  }

  function scatter(count: number, x: number, z: number, w: number, d: number, seed: number) {
    for (let i = 0; i < count; i++) {
      const s = seed + i * 3.7, u = x + (chance(s) - 0.5) * w, v = z + (chance(s + 1) - 0.5) * d;
      litter((["can", "can", "bottle", "cup"] as const)[i % 4], u, foot(u, v), v, chance(s + 2) * 6.28, i % 5 > 0);
      if (i % 3 === 0) wad(on(u + 0.14, v + 0.09), s);
    }
  }

  // Shed wall: the bags nobody took to the alley. One has split at the front.
  for (const [x, z, r, up] of [
    [-698.2, -131.02, 0.35, 0], [-697.5, -131.06, 0.38, 0], [-696.75, -131.03, 0.36, 0], [-696.05, -131.06, 0.33, 0],
    [-697.85, -131.08, 0.31, 0.45], [-697.1, -131.08, 0.33, 0.46], [-697.2, -130.68, 0.27, 0],
  ]) bag(on(x, z, up), r, x * 3 + r, r === 0.33 && !up ? paper : palette.ink);
  carton(on(-695.47, -130.78), 0.46, 0.34, 0.36, 0.3, 4, 0.24);
  carton(on(-698.5, -130.62), 0.4, 0.28, 0.34, -0.4, 7, 0.32);
  sheet(-696.55, -130.33, 0.95, 0.62, 0.25, 3);
  sheet(-697.75, -130.28, 0.8, 0.55, -0.5, 6);
  pizza(on(-696.5, -130.35, 0.035), 0.7, 2);
  takeaway(on(-697.75, -130.3, 0.035), 0.4, 2);
  scatter(22, -697, -130, 3.6, 0.7, 40);

  // Two full bins and one on its side, tight to the rear wing.
  const bin = () => new LatheGeometry([[0, 0], [0.22, 0], [0.275, 0.72], [0.3, 0.72], [0.3, 0.76], [0.26, 0.76], [0.21, 0.04], [0, 0.04]].map(([r, y]) => new Vector2(r, y)), 18);
  for (const [x, seed] of [[-699.1, 1], [-698.42, 5]]) {
    add(plastic, bin(), seed > 1 ? 0x59605d : 0x4b5257, on(x, -126.58));
    bag(on(x, -126.58, 0.55), 0.27, seed);
    litter("can", x + 0.06, foot(x, -126.58), -126.95, seed, true);
  }
  add(plastic, bin(), 0x4b5257, on(-697.9, -126.62, 0.216), [0, 0.12, -Math.PI / 2 + 0.11]);
  bag(on(-697.02, -126.6), 0.24, 9, paper);
  spill(-696.75, -127.15, 0.52, 3);
  spill(-698.7, -127.02, 0.36, 8, 0x5a4322);
  for (let i = 0; i < 5; i++) wad(on(-697.1 + 0.2 * i, -126.93 - 0.1 * chance(i)), i + 3, i % 2 ? kraft : paper);
  slice(on(-696.5, -126.95), 2.2);
  plate(on(-696.2, -126.72), 2, true);
  scatter(12, -696.1, -126.88, 1.2, 0.5, 90);

  // The bar is a warped sheet of plywood over two kegs beside the west wall.
  const barX = -701.13, barZ = -118.95, bar = on(barX, barZ), top = 0.92;
  const keg = [[0, 0], [0.17, 0], [0.18, 0.05], [0.2, 0.1], [0.2, 0.13], [0.212, 0.14], [0.212, 0.155], [0.2, 0.165], [0.2, 0.29], [0.212, 0.31], [0.2, 0.33], [0.2, 0.45], [0.212, 0.46], [0.212, 0.475], [0.2, 0.485], [0.2, 0.5], [0.18, 0.55], [0.17, 0.6], [0.15, 0.6], [0.15, 0.55], [0, 0.55]];
  for (const s of [-1, 1]) {
    add(metal, new LatheGeometry(keg.map(([r, y]) => new Vector2(r, y)), 18), steel, on(barX, barZ + s * 0.62));
    add(rubbish, new BoxGeometry(0.38, 0.32, 0.38), 0x7b5b3e, local(bar, 0, 0, 0.76, s * 0.62), [0, s * 0.12, 0]);
  }
  add(rubbish, crumple(new BoxGeometry(0.6, 0.022, 1.9, 4, 1, 10), 0.003, 2), 0xa58558, local(bar, 0, 0, top, 0));
  const counter = bar.y + top + 0.015;
  for (let i = 0; i < 15; i++) {
    const u = barX - 0.2 + i % 4 * 0.13, v = barZ - 0.88 + i * 0.075;
    litter((["cup", "bottle", "can"] as const)[i % 3], u, counter, v, i, i % 7 === 3);
  }
  pizza(new Vector3(barX - 0.03, counter, barZ + 0.62), -Math.PI / 2, 1, 1.7);
  spill(-701.95, -118.7, 0.62, 5);
  spill(-701.85, -119.8, 0.34, 2, 0x6b5424);
  carton(on(-701.05, -117.45), 0.42, 0.3, 0.4, 0.2, 12, 0.3);
  bag(on(-701.08, -120.4), 0.32, 6);
  takeaway(on(-701.7, -120.3), 2.4, 14);
  plate(on(-701.75, -117.6), 4);
  scatter(18, -701.75, -118.7, 0.75, 3.2, 130);

  // Four picnic tables: the pergola and the two beside the putting green.
  [[-702.94, -105.99], [-702.94, -108.93], [-741.9, -121.52], [-746.18, -121.52]].forEach(([x, z], t) => {
    const y = ground(x, z) + rise, board = y + 0.783, seat = y + 0.474;
    pizza(new Vector3(x - 0.1, board, z + (t % 2 ? 0.55 : -0.5)), t * 1.3 + 0.3, 1 + t % 3, t % 2 ? 2.2 : 1.9);
    plate(new Vector3(x + 0.2, board, z + 0.05), t + 1, true);
    for (let i = 0; i < 7; i++) {
      const v = z + (t % 2 ? -0.82 + i * 0.13 : 0.84 - i * 0.13);
      litter((["cup", "can", "bottle"] as const)[(i + t) % 3], x - 0.3 + 0.3 * chance(t * 9 + i), board, v, i + t, i === 4);
    }
    litter("can", x - 0.7, seat, z - 0.5, t, false);
    litter("bottle", x + 0.7, seat, z + 0.6, t, false);
    wad(new Vector3(x + 0.68, seat, z - 0.3), t + 2);
    scatter(8, x, z, 1.1, 1.7, 200 + t * 40);
    if (t < 2) spill(x + 0.95, z + 0.4, 0.4, t + 4);
  });

  const layers: [string, Batch, Material][] = [
    ["Backyard rubbish", rubbish, plain({ vertexColors: true, roughness: 0.95 })],
    ["Bags and bins", plastic, plain({ vertexColors: true, roughness: 0.38 })],
    ["Kegs", metal, plain({ vertexColors: true, metalness: 0.72, roughness: 0.29 })],
  ];
  for (const [name, batch, material] of layers) {
    const mesh = new Mesh(mergeGeometries(batch), material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}
