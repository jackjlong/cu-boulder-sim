import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, type BufferGeometry } from "three";
import { attribute } from "three/tsl";
import { dimmed, withNodes } from "../surfaces/index.ts";
import { bus } from "./busDriver.ts";
import { createShapes, type Finish, finishes, meshes, span, type Shapes, type XYZ } from "./shapes.ts";

// A 40-foot low-floor city bus in plain black and gold. Sizes come from ordinary
// photographs and published sizes of this kind of bus. It carries no maker's
// badge and no university logo. -Z is forward, and the front axle is at zero.

const gold = 0xc9ab5c,
  black = 0x121315,
  soot = 0x1d1f22,
  grey = 0x5b6064,
  pale = 0xb9bcbc,
  yellow = 0xe9b51c,
  steel = 0xc6cacc;

const half = bus.width / 2;
const tail = bus.length - bus.nose;
/** Heights: floor pan edge, foot and head of the windows, start of the roof curve. */
const skirt = 0.3,
  sill = 1.12,
  head = 2.4,
  eave = 2.62;
export const floorLow = 0.37,
  floorHigh = 0.77;
const doorTop = 2.36;
export const doors = { front: [-2.12, -0.98], rear: [4.55, 5.75] } as const;
const arch = 0.57,
  axleY = 0.49;

/** Height of the bus floor under a rider, steps included. */
export const floorAt = (z: number) => (z < 6.05 ? floorLow : z < 6.33 ? floorLow + 0.2 : floorHigh);

export type Seat = { x: number; z: number; floor: number; /** Yaw of the sitter in the bus. */ face: number };
const pairs = (side: number, z: number, floor: number): Seat[] => [
  { x: side * 1.0, z, floor, face: 0 },
  { x: side * 0.56, z, floor, face: 0 },
];
export const seats: readonly Seat[] = [
  // Left side, front to back
  ...[1.35, 2.15, 2.95, 3.75, 4.55, 5.35].flatMap((z) => pairs(-1, z, floorLow)),
  // Three side seats opposite, where a wheelchair rides when they fold
  ...[1.2, 1.68, 2.16].map((z) => ({ x: 1.0, z, floor: floorLow, face: Math.PI / 2 })),
  ...[3.05, 3.85].flatMap((z) => pairs(1, z, floorLow)),
  // The raised rear
  ...[-1, 1].flatMap((side) => [6.95, 7.75, 8.5].flatMap((z) => pairs(side, z, floorHigh))),
  ...[-1.0, -0.5, 0, 0.5, 1.0].map((x) => ({ x, z: 9.25, floor: floorHigh, face: 0 })),
];
export const driverSeat: Seat = { x: -0.72, z: -1.02, floor: floorLow + 0.18, face: 0 };

const windows: Record<"left" | "right", [number, number][]> = {
  left: [
    [-1.75, -0.72],
    [-0.58, 0.72],
    [0.86, 2.2],
    [2.34, 3.68],
    [3.82, 5.16],
    [5.3, 6.64],
    [6.78, 8.6],
  ],
  right: [
    [-0.72, 0.72],
    [0.86, 2.2],
    [2.34, 3.42],
    [3.56, 4.42],
    [5.9, 7.1],
    [7.24, 8.6],
  ],
};

/** How far the face of the bus leans back at each height, at its middle. */
function noseAt(y: number) {
  const foot = Math.max(0, (0.5 - y) / 0.2) ** 2 * 0.07;
  const screen = Math.max(0, y - 1.12) * 0.17;
  const cap = Math.max(0, (y - 2.55) / 0.47) ** 2 * 0.62;
  return -bus.nose + foot + screen + cap;
}
const tailAt = (y: number) => tail - Math.max(0, y - 1.2) * 0.05 - Math.max(0, (y - 2.6) / 0.42) ** 2 * 0.3;
/** Half width of the body at a height, with the rounded shoulder of the roof. */
function wideAt(y: number) {
  if (y <= eave) return half;
  const t = Math.min(1, (y - eave) / 0.4);
  return half - 0.46 * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
}
const roofTop = 3.02;

/** A point on the wrapped face. `u` runs from -1 at the left side to 1. */
function face(u: number, y: number, end: "front" | "back", out = 0): XYZ {
  const w = wideAt(y);
  const [flat, deep, bow] = end === "front" ? [0.68, 0.46, 0.13] : [0.84, 0.2, 0.03];
  const a = Math.abs(u);
  let x: number, back: number;
  const inner = w - deep * 0.95;
  if (a < flat) {
    x = (a / flat) * inner;
    back = bow * (a / flat) ** 2;
  } else {
    const t = ((a - flat) / (1 - flat)) * (Math.PI / 2);
    x = inner + (w - inner) * Math.sin(t);
    back = bow + deep * (1 - Math.cos(t));
  }
  const s = Math.sign(u) || 1;
  return end === "front" ? [s * (x + (a > 0.8 ? out * 0.7 : 0)), y, noseAt(y) + back - out] : [s * x, y, tailAt(y) - back + out];
}
const sideStart = (y: number) => face(1, y, "front")[2];
const sideEnd = (y: number) => face(1, y, "back")[2];

function outside(s: Shapes) {
  // Sides, in upright strips
  for (const side of [-1, 1]) {
    const right = side > 0;
    const door = (z: number) => right && ((z > doors.front[0] && z < doors.front[1]) || (z > doors.rear[0] && z < doors.rear[1]));
    const jambs = right ? [...doors.front, ...doors.rear] : [];
    const zs = span(-2.0, tail - 0.2, 0.09, [0, bus.wheelbase, ...jambs, ...jambs.map((z) => z + 0.0001)]);
    const low = (z: number) => {
      let y = skirt;
      for (const axle of [0, bus.wheelbase]) if (Math.abs(z - axle) < arch) y = Math.max(y, axleY + Math.sqrt(arch ** 2 - (z - axle) ** 2));
      return y;
    };
    /** The black sweep rises from the skirt behind the front wheel. */
    const sweep = (z: number) => {
      const t = Math.max(0, Math.min(1, (z - 1.0) / 3.3));
      return skirt + (sill - skirt) * t * t * (3 - 2 * t);
    };
    const strip = (finish: Finish, tint: number, from: number, to: number, lo: (z: number) => number, hi: (z: number) => number, x = half) =>
      s.skin(
        zs.filter((z) => z >= from - 1e-6 && z <= to + 1e-6),
        [0, 1],
        (z, v) => {
          const y = lo(z) + (Math.max(lo(z), hi(z)) - lo(z)) * v;
          // The first strip meets the curved face.
          return [side * x, y, z < -1.99 ? sideStart(y) : z > tail - 0.21 ? sideEnd(y) : z];
        },
        (z) => (door(z) ? undefined : [finish, tint]),
        right,
      );
    const whole: [number, number] = [-2.0, tail - 0.2];
    strip("paint", black, ...whole, low, (z) => Math.max(low(z), Math.min(sill, sweep(z))));
    strip("paint", gold, ...whole, (z) => Math.max(low(z), Math.min(sill, sweep(z))), () => sill);
    strip("paint", gold, ...whole, () => head + 0.06, () => eave);
    // Over the doors the paint comes down to the frame
    for (const [a, b] of right ? [doors.front, doors.rear] : [])
{
      s.box("shell", soot, [side * (half - 0.034), (doorTop + head + 0.06) / 2, (a + b) / 2], [0.06, head + 0.06 - doorTop, b - a], 0.004);
      s.box("paint", gold, [side * (half - 0.03), (head + 0.06 + eave) / 2, (a + b) / 2], [0.0602, eave - head - 0.06, b - a], 0.001);
    }
    // Window band: a black frame, with real openings
    const panes = windows[right ? "right" : "left"];
    const edges = panes.flat();
    const inPane = (z: number) => panes.some(([a, b]) => z > a && z < b);
    const bandZ = span(-2.0, tail - 0.2, 0.4, [...edges, ...jambs, 8.75, 9.05]);
    s.skin(
      bandZ,
      [sill, sill + 0.1, head - 0.06, head + 0.06],
      (z, y) => [side * half, y, z < -1.99 ? sideStart(y) : z > tail - 0.21 ? sideEnd(y) : z],
      (z, y) => (door(z) || (inPane(z) && y > sill + 0.1 && y < head - 0.06) ? undefined : z > 8.75 ? ["paint", black] : ["shell", black]),
      right,
    );
    for (const [a, b] of panes) {
      const mid = (a + b) / 2,
        wide = b - a;
      s.skin([a, b], [sill + 0.1, head - 0.06], (z, y) => [side * (half - 0.012), y, z], () => ["glass", 0], right);
      // The upper quarter tips open
      if (wide > 1 && b < 8) s.box("shell", soot, [side * (half - 0.02), head - 0.4, mid], [0.03, 0.035, wide], 0.004);
      for (const z of [a, b]) s.box("shell", soot, [side * (half - 0.03), (sill + head) / 2, z], [0.05, head - sill - 0.06, 0.05], 0.004);
    }
    // Wheel arches, skirts and small service lids
    for (const axle of [0, bus.wheelbase]) {
      s.ring("plain", 0x17181a, [side * (half - 0.004), axleY, axle], arch + 0.008, 0.026, [0, Math.PI / 2, 0], Math.PI);
      s.skin(
        span(0, Math.PI, 0.2),
        [0, 1],
        (a, v) => [side * (half - v * 0.62), axleY + Math.sin(a) * (arch + 0.01), axle + Math.cos(a) * (arch + 0.01)],
        () => ["plain", 0x0d0e0f],
        !right,
      );
      s.box("plain", 0x0d0e0f, [side * (half - 0.62), 0.62, axle], [0.02, 0.9, 1.16], 0.002);
    }
    for (const z of right ? [1.25, 6.35, 8.6] : [1.25, 3.2, 5.2, 8.3, 9.0])
      s.box("lamp", 0xff8a1f, [side * (half + 0.006), 0.99, z], [0.018, 0.035, 0.09], 0.004);
    // Raised seams between the body panels
    for (const z of right ? [2.1, 3.4, 8.35] : [1.4, 2.8, 4.2, 5.6, 8.35, 9.1])
      s.box("plain", 0x08090a, [side * half, (sweep(z) + skirt) / 2, z], [0.004, Math.max(0.02, sweep(z) - skirt), 0.008], 0.001);
    s.box("shell", 0x0b0c0d, [side * (half - 0.002), skirt + 0.005, 3.6], [0.02, 0.03, 5.9], 0.004);
  }
  // The passenger door openings: jambs, sill plate and yellow edge
  for (const [a, b] of [doors.front, doors.rear]) {
    for (const z of [a, b]) s.box("shell", soot, [half - 0.05, (floorLow + doorTop) / 2, z], [0.11, doorTop - floorLow + 0.1, 0.05], 0.006);
    s.box("plain", 0x33373a, [half - 0.05, (skirt + floorLow) / 2, (a + b) / 2], [0.1, floorLow - skirt, b - a], 0.004);
    s.box("shell", yellow, [half - 0.05, floorLow + 0.004, (a + b) / 2], [0.1, 0.012, b - a - 0.06], 0.003);
  }

  // The face
  const us = [...span(-1, 1, 0.06, [-0.93, -0.86, -0.5, -0.012, 0.012, 0.5, 0.86, 0.93])];
  const ys = span(skirt, roofTop, 0.09, [0.62, 0.7, 0.93, 1.12, 1.2, 2.26, 2.32, 2.62, 2.66]);
  s.skin(us, ys, (u, y) => face(u, y, "front"), (u, y) => {
    const a = Math.abs(u);
    if (y < 0.62) return ["plain", 0x191b1d];
    // Headlamp housings
    if (y > 0.7 && y < 0.93 && a > 0.5 && a < 0.93) return undefined;
    if (y < 1.12) return ["paint", gold];
    if (y > 2.66) return ["paint", gold];
    if (y < 1.2 || y > 2.26 || a > 0.93 || a < 0.012) return ["shell", 0x0c0d0e];
    if (y < 2.26) return ["glass", 0];
    return ["shell", 0x0a0b0c];
  }, true);
  for (const side of [-1, 1]) {
    // Headlamps: a dark bowl, two lenses, a lit edge and an amber corner
    const lampU = span(0.5, 0.93, 0.04);
    const place = (u: number, y: number, out: number) => face(side * u, y, "front", out);
    s.skin(lampU, [0.7, 0.93], (u, y) => place(u, y, -0.07), () => ["shell", 0x202225], side > 0);
    s.skin(lampU, [0.7, 0.93], (u, y) => place(u, y, 0.002), () => ["glass", 0], side > 0);
    s.skin(span(0.52, 0.86, 0.04), [0.715, 0.738], (u, y) => place(u, y, -0.03), () => ["lamp", 0xfff4dc], side > 0);
    s.skin(span(0.88, 0.925, 0.02), [0.74, 0.92], (u, y) => place(u, y, -0.02), () => ["lamp", 0xd9731a], side > 0);
    for (const u of [0.58, 0.71]) {
      const [x, y, z] = place(u, 0.835, -0.03);
      s.add("metal", ballCap(0.072), 0xf2f4f5, [x, y, z]);
      s.add("lamp", ballCap(0.046), 0xfff6e2, [x, y, z - 0.018]);
    }
    // Folding mirror arms, reaching ahead of the pillar
    const [mx, , mz] = face(side * 0.97, 2.45, "front");
    s.pipe("plain", black, [[mx, 2.5, mz], [mx + side * 0.1, 2.52, mz - 0.22], [mx + side * 0.22, 2.44, mz - 0.34], [mx + side * 0.24, 2.3, mz - 0.34]], 0.02);
    s.box("shell", black, [mx + side * 0.24, 2.02, mz - 0.33], [0.25, 0.46, 0.13], 0.05);
    s.box("metal", 0xdfe6ea, [mx + side * 0.24, 2.06, mz - 0.262], [0.2, 0.3, 0.008], 0.003);
    // Wipers
    const [wx, wy, wz] = face(side * 0.14, 1.17, "front", 0.03);
    const [tx, ty, tz] = face(side * 0.33, 1.98, "front", 0.035);
    s.bar("plain", 0x0b0c0d, [wx, wy, wz], [tx, ty, tz], 0.012);
    const [bx, by, bz] = face(side * 0.24, 1.36, "front", 0.03);
    const [cx, cy, cz] = face(side * 0.36, 2.16, "front", 0.03);
    s.bar("plain", 0x0b0c0d, [bx, by, bz], [cx, cy, cz], 0.008);
  }
  // Marker lamps over the sign
  for (const u of [-0.72, -0.1, 0, 0.1, 0.72]) {
    const [x, y, z] = face(u, 2.72, "front", 0.01);
    s.box("lamp", 0xff9226, [x, y, z], [0.1, 0.028, 0.03], 0.008);
  }
  // Folded bicycle rack
  const rackZ = noseAt(0.6) - 0.12;
  for (const x of [-0.62, 0.62]) {
    s.pipe("metal", steel, [[x * 0.5, 0.42, rackZ + 0.16], [x * 0.55, 0.5, rackZ], [x, 0.62, rackZ - 0.06], [x, 1.02, rackZ - 0.07], [x * 0.7, 1.1, rackZ - 0.07]], 0.015);
    s.pipe("metal", steel, [[x * 0.62, 0.62, rackZ - 0.03], [x * 0.62, 1.0, rackZ - 0.04]], 0.012);
  }
  for (const y of [0.62, 0.8, 1.1]) s.bar("metal", steel, [-0.62 * (y > 1 ? 0.7 : 1), y, rackZ - 0.065], [0.62 * (y > 1 ? 0.7 : 1), y, rackZ - 0.065], 0.013);
  s.box("plain", black, [0, 0.45, rackZ + 0.1], [0.5, 0.1, 0.16], 0.02);
  // Number plate, blank
  s.box("shell", 0xe8e6da, [-0.0, 0.52, -bus.nose - 0.015], [0.3, 0.15, 0.012], 0.006);

  // The back: engine lid with louvres, lamps in two stacks, a high brake lamp
  const backs = span(-1, 1, 0.08, [-0.84, 0.84]);
  const backY = span(skirt, roofTop, 0.12, [0.62, 1.55, 2.3, 2.62]);
  s.skin(backs, backY, (u, y) => face(u, y, "back"), (_u, y) => {
    if (y < 0.62) return ["plain", 0x191b1d];
    if (y > 2.3) return ["paint", gold];
    return ["paint", black];
  });
  const rearZ = (y: number, out = 0.012) => tailAt(y) - 0.03 + out;
  s.box("plain", 0x0b0c0d, [0, 1.02, rearZ(1.02, 0.02)], [1.5, 0.68, 0.03], 0.02);
  for (let i = 0; i < 9; i++) s.box("shell", 0x2a2d30, [0, 0.74 + i * 0.07, rearZ(1, 0.04)], [1.4, 0.03, 0.03], 0.008, [0.5, 0, 0]);
  s.box("shell", 0x0d0e10, [0, 1.95, rearZ(1.95, 0.0)], [1.7, 0.56, 0.03], 0.06);
  for (const side of [-1, 1])
    for (const [y, tint] of [
      [1.86, 0x8c130d],
      [1.66, 0xd97a16],
      [1.46, 0xe9e7df],
    ] as const)
      s.add("lamp", ballCap(0.075, true), tint, [side * 1.05, y, rearZ(y, -0.005)]);
  s.box("lamp", 0x8c130d, [0, 2.44, rearZ(2.44, 0.005)], [0.5, 0.05, 0.03], 0.01);

  // Roof: curved shoulders, then the long equipment fairing
  const across = [...span(eave, roofTop, 0.05)];
  for (const side of [-1, 1])
    s.skin(span(-1, 1, 0.25), across, (t, y) => {
      const a = sideStart(y),
        b = sideEnd(y);
      return [side * wideAt(y), y, a + ((t + 1) / 2) * (b - a)];
    }, () => ["paint", gold], side > 0);
  s.skin([-1, 0, 1], span(-1, 1, 0.2), (u, t) => {
    const a = sideStart(roofTop),
      b = sideEnd(roofTop);
    return [u * wideAt(roofTop), roofTop + (1 - u * u) * 0.03, a + ((t + 1) / 2) * (b - a)];
  }, () => ["paint", gold], true);
  // Closes the gaps between each end and the flat of the roof
  for (const end of ["front", "back"] as const) {
    const [edge, inward] = end === "front" ? [sideStart(roofTop), 0.02] : [sideEnd(roofTop), -0.02];
    s.skin(end === "front" ? us : backs, [0, 1], (u, v) => {
      const [x, y, z] = face(u, roofTop, end);
      return [x, y + v * (1 - Math.abs(u)) * 0.03 + 0.001, z + v * (edge - z + inward)];
    }, () => ["paint", gold], end === "front");
  }
  const pod = (t: number) => {
    const rise = Math.min(1, t / 0.12),
      fall = Math.min(1, (1 - t) / 0.05);
    return Math.sin((Math.min(rise, 1) * Math.PI) / 2) * Math.sin((fall * Math.PI) / 2);
  };
  s.skin(
    [-1, -0.93, -0.8, -0.6, 0, 0.6, 0.8, 0.93, 1],
    [0, 0.02, 0.04, 0.07, 0.1, 0.14, 0.4, 0.7, 0.94, 0.96, 0.98, 1],
    (u, t) => [u * 0.98, 3.0 + pod(t) * 0.3 * Math.sqrt(1 - Math.abs(u) ** 6), -0.9 + t * 9.6],
    (_u, t) => (t > 0.45 && t < 0.9 ? ["paint", gold] : ["paint", gold]),
    true,
  );
  for (const z of [1.6, 2.5, 6.4]) s.box("plain", 0x2b2e31, [0, 3.3, z], [1.1, 0.03, 0.6], 0.01);
  for (const x of [-0.35, 0.35]) s.box("metal", 0x6d7275, [x, 3.37, 4.2], [0.1, 0.1, 2.0], 0.03);

  // Underneath, so there is no daylight below the floor
  s.box("plain", 0x0c0d0e, [0, 0.31, 3.6], [bus.width - 0.12, 0.08, 5.9], 0.01);
  s.box("plain", 0x0c0d0e, [0, 0.33, -1.6], [bus.width - 0.5, 0.06, 1.7], 0.01);
  s.box("plain", 0x0c0d0e, [0, 0.45, 8.6], [bus.width - 0.2, 0.3, 1.9], 0.01);
}

function ballCap(r: number, back = false): BufferGeometry {
  const s = createShapes();
  s.wheel("plain", 0, [[0.0001, r * 0.45], [r * 0.5, r * 0.4], [r * 0.85, r * 0.22], [r, 0], [r, -0.02]], [0, 0, 0], 20);
  return s.build().get("plain")!.rotateY(back ? -Math.PI / 2 : Math.PI / 2);
}

function inside(s: Shapes) {
  const floorTint = 0x50565b;
  // Floor, two steps up behind the rear door, yellow edges
  s.box("plain", floorTint, [0, floorLow - 0.02, 2.0], [bus.width - 0.12, 0.04, 8.1], 0.002);
  s.box("plain", floorTint, [0, floorLow + 0.1, 6.19], [bus.width - 0.12, 0.2, 0.28], 0.002);
  s.box("plain", floorTint, [0, floorHigh / 2 + 0.2, 7.95], [bus.width - 0.12, floorHigh - 0.4, 3.24], 0.002);
  s.box("shell", yellow, [0, floorLow + 0.202, 6.07], [0.84, 0.008, 0.05], 0.002);
  s.box("shell", yellow, [0, floorHigh + 0.002, 6.35], [0.84, 0.008, 0.05], 0.002);
  for (const side of [-1, 1]) {
    const x = side * (half - 0.055);
    const flip = side < 0;
    // Lower lining, broken at the doors
    const spans: [number, number][] = side > 0 ? [[doors.front[1], doors.rear[0]], [doors.rear[1], 9.6]] : [[-1.95, 9.6]];
    for (const [a, b] of spans) {
      s.skin([a, b], [floorLow, sill + 0.09], (z, y) => [x, y, z], () => ["shell", 0x8d9395], flip);
      s.box("shell", 0x3a3e42, [x - side * 0.02, sill + 0.095, (a + b) / 2], [0.06, 0.03, b - a], 0.008);
    }
    // Pillars and window heads seen from the seats
    s.skin([-1.95, 9.6], [head - 0.06, head + 0.1], (z, y) => [x, y, z], () => ["shell", 0x2b2e32], flip);
    for (const [, b] of windows[side > 0 ? "right" : "left"]) {
      if (side > 0 && b > 4 && b < 5) continue;
      s.box("shell", 0x26292c, [x, (sill + head) / 2, b + 0.07], [0.05, head - sill, 0.17], 0.01);
    }
    // Slanted lamp cover, a card rail, then the cove into the ceiling
    const cove: [number, number, Finish, number][] = [
      [half - 0.055, 2.44, "shell", 0x2b2e32],
      [half - 0.12, 2.47, "lamp", 0xe9edec],
      [half - 0.26, 2.585, "shell", 0x74797d],
      [half - 0.62, 2.72, "shell", 0xa9adae],
      [half - 0.86, 2.755, "shell", 0xc9cbc9],
      [0, 2.775, "shell", 0xc9cbc9],
    ];
    for (let i = 0; i + 1 < cove.length; i++) {
      const [x0, y0] = cove[i],
        [x1, y1, finish, tint] = [cove[i + 1][0], cove[i + 1][1], cove[i + 1][2], cove[i + 1][3]];
      const cuts = finish === "lamp" ? span(-1.0, 9.3, 1.29) : [-2.0, 9.6];
      s.skin(cuts, [0, 1], (z, v) => [side * (x0 + (x1 - x0) * v), y0 + (y1 - y0) * v, z], () => [finish, tint], flip);
    }
    // Wheel boxes
    s.box("shell", 0x3b4044, [side * 0.92, 0.72, 0], [0.62, 0.72, 1.24], 0.05);
    s.box("shell", 0x3b4044, [side * 0.92, 0.92, bus.wheelbase], [0.62, 0.36, 1.2], 0.05);
    // Ceiling rail with hanging straps
    s.pipe("shell", yellow, [[side * 0.5, 2.74, 0.8], [side * 0.47, 2.4, 0.92], [side * 0.46, 2.34, 1.1], [side * 0.46, 2.34, 4], [side * 0.46, 2.34, 7], [side * 0.46, 2.34, 8.7], [side * 0.47, 2.4, 8.88], [side * 0.5, 2.74, 9.0]], 0.017, 60);
    for (const z of [1.5, 2.6, 3.6, 5.0, 5.6, 6.9, 8.0]) {
      s.bar("plain", 0x5d6367, [side * 0.46, 2.34, z], [side * 0.46, 2.14, z], 0.012, 0.012, 6);
      s.ring("plain", 0x5d6367, [side * 0.46, 2.06, z], 0.075, 0.011, [0, Math.PI / 2, 0]);
    }
  }
  // Upright poles, each with a gentle bend at shoulder height
  for (const [x, z, floor] of [
    [-0.4, 0.86, floorLow],
    [0.42, 0.86, floorLow],
    [-0.36, 1.75, floorLow],
    [-0.36, 3.35, floorLow],
    [0.36, 2.62, floorLow],
    [0.36, 4.3, floorLow],
    [-0.36, 4.95, floorLow],
    [0.42, 5.9, floorLow],
    [-0.36, 6.42, floorHigh],
    [0.36, 7.3, floorHigh],
    [-0.36, 7.3, floorHigh],
    [0.36, 8.1, floorHigh],
    [-0.36, 8.1, floorHigh],
  ] as const) {
    const lean = Math.sign(x) * 0.1;
    s.pipe("shell", yellow, [[x, floor, z], [x, floor + 0.85, z], [x + lean * 0.4, floor + 1.25, z], [x + lean, 2.34, z]], 0.017, 14);
    s.add("shell", ballCap(0.035), yellow, [x, floor + 0.01, z], [Math.PI / 2, 0, 0]);
  }
  // Screens beside the rear door and behind the front wheel boxes
  const screen = (x0: number, x1: number, z: number, floor: number) => {
    const mid = (x0 + x1) / 2,
      wide = Math.abs(x1 - x0);
    s.box("shell", 0x26292c, [mid, floor + 0.5, z], [wide - 0.06, 0.7, 0.02], 0.02);
    s.skin([Math.min(x0, x1) + 0.04, Math.max(x0, x1) - 0.04], [floor + 0.9, floor + 1.45], (x, y) => [x, y, z], () => ["glass", 0]);
    s.pipe("shell", yellow, [[x0, floor, z], [x0, floor + 1.42, z], [x0 + (x1 - x0) * 0.08, floor + 1.5, z], [x1, floor + 1.5, z]], 0.017, 16, 8, 0);
    s.bar("shell", yellow, [x0, floor + 0.88, z], [x1, floor + 0.88, z], 0.013);
  };
  screen(0.42, 1.2, 4.46, floorLow);
  screen(0.42, 1.2, 5.86, floorLow);
  screen(0.44, 1.2, 0.78, floorLow);
  screen(-0.44, -1.2, 0.78, floorLow);

  for (const seat of seats) chair(s, seat);
  // The driver's place
  const { x: dx, z: dz, floor: df } = driverSeat;
  s.box("plain", 0x3a3f43, [-0.74, (floorLow + df) / 2, -1.35], [0.98, df - floorLow, 1.35], 0.02);
  s.box("plain", 0x23262a, [dx, df + 0.42, dz], [0.52, 0.14, 0.5], 0.05);
  s.box("plain", 0x23262a, [dx, df + 0.86, dz + 0.27], [0.5, 0.82, 0.13], 0.06, [-0.12, 0, 0]);
  s.box("plain", 0x23262a, [dx, df + 1.36, dz + 0.33], [0.28, 0.2, 0.1], 0.04, [-0.12, 0, 0]);
  s.bar("plain", 0x17191b, [dx, df, dz], [dx, df + 0.4, dz], 0.1);
  // Dash, wheel and column
  s.skin(span(-0.96, 0.62, 0.1), [0, 0.35, 1], (u, v) => {
    const [x, , z] = face(u, 1.18, "front", -0.05);
    return v < 0.5 ? [x, floorLow + 0.1 + v * 1.9, z + 0.5 + v * 0.1] : [x, 1.13 + (1 - v) * 0.1, z + 0.05];
  }, () => ["plain", 0x1c1e21]);
  s.box("shell", 0x15171a, [dx, 1.15, -1.86], [0.72, 0.22, 0.2], 0.04, [-0.5, 0, 0]);
  s.box("lamp", 0x6f8f86, [dx, 1.19, -1.77], [0.2, 0.1, 0.012], 0.004, [-0.5, 0, 0]);
  s.bar("plain", 0x17191b, [dx, df + 0.05, -1.72], [dx, df + 0.72, -1.5], 0.05);
  s.ring("plain", 0x121314, [dx, df + 0.74, -1.49], 0.235, 0.016, [-1.05, 0, 0]);
  for (const a of [0.5, 2.6, 4.7])
    s.bar("plain", 0x1d1f21, [dx, df + 0.73, -1.49], [dx + Math.cos(a) * 0.22, df + 0.74 + Math.sin(a) * 0.22 * 0.5, -1.49 - Math.sin(a) * 0.22 * 0.86], 0.012);
  // Half door, guard and fare box
  s.box("shell", 0x2c3034, [-0.7, floorLow + 0.62, -0.62], [1.08, 1.2, 0.035], 0.02);
  s.skin([-1.22, -0.2], [1.62, 2.3], (x, y) => [x, y, -0.62], () => ["glass", 0]);
  s.bar("shell", yellow, [-0.18, floorLow, -0.62], [-0.18, 2.7, -0.62], 0.017);
  s.box("shell", 0x2c3034, [-0.2, floorLow + 0.45, -1.0], [0.03, 0.85, 0.72], 0.02);
  s.box("metal", 0x8f9599, [0.02, floorLow + 0.5, -1.62], [0.24, 1.0, 0.24], 0.03);
  s.box("shell", 0x25282b, [0.02, floorLow + 1.05, -1.62], [0.2, 0.14, 0.2], 0.02, [0.3, 0, 0]);
  s.box("lamp", 0x86a8b8, [0.02, floorLow + 1.1, -1.55], [0.12, 0.07, 0.01], 0.004, [0.3, 0, 0]);
  s.bar("shell", yellow, [0.16, floorLow, -1.42], [0.16, 2.7, -1.42], 0.017);
  // Bulkhead over the windscreen, for the sign box and the next stop board
  s.box("shell", 0x8d9294, [0, 2.6, -1.55], [2.2, 0.32, 0.1], 0.02);
  s.box("shell", 0x101214, [0, 2.52, -0.35], [0.94, 0.2, 0.09], 0.02);
  for (const x of [-0.3, 0.3]) s.bar("shell", 0x101214, [x, 2.6, -0.35], [x, 2.77, -0.35], 0.012);
  // Back wall
  s.skin([-1.2, 1.2], [floorHigh, 2.7], (x, y) => [x, y, 9.5], () => ["shell", 0x33373b], true);
}

/** One moulded seat with a cushion and a grab handle on the aisle side. */
function chair(s: Shapes, { x, z, floor, face: turn }: Seat) {
  const shellTint = 0x24272b,
    cloth = 0x8a7440;
  const c = Math.cos(turn),
    n = Math.sin(turn);
  // Local: -z the way the sitter faces.
  const at = (lx: number, y: number, lz: number): XYZ => [x + lx * c + lz * n, floor + y, z - lx * n + lz * c];
  const w = 0.215;
  const profile: [number, number][] = [
    [-0.24, 0.4],
    [-0.2, 0.435],
    [-0.05, 0.43],
    [0.12, 0.42],
    [0.19, 0.46],
    [0.225, 0.62],
    [0.25, 0.82],
    [0.262, 0.95],
    [0.268, 0.985],
  ];
  const at2 = (u: number, v: number, off: number): XYZ => {
    const i = Math.min(profile.length - 2, Math.floor(v)),
      t = v - i;
    const lz = profile[i][0] + (profile[i + 1][0] - profile[i][0]) * t,
      y = profile[i][1] + (profile[i + 1][1] - profile[i][1]) * t;
    // Narrower at the shoulders, with the edges curled toward the sitter
    const narrow = v > 5 ? 1 - ((v - 5) / 3) ** 2 * 0.24 : 1;
    const curl = u ** 4 * 0.03;
    const seat = v < 3.6;
    return at(u * w * narrow, y + (seat ? curl + off : 0), lz - (seat ? 0 : curl + off));
  };
  const vs = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const us = [-1, -0.8, -0.4, 0.4, 0.8, 1];
  s.skin(us, vs, (u, v) => at2(u, v, 0), () => ["shell", shellTint], true);
  s.skin(us, vs, (u, v) => at2(u, v, -0.035), () => ["shell", shellTint], false);
  s.skin([-0.78, -0.4, 0.4, 0.78], [0.5, 2, 3, 3.5], (u, v) => at2(u, v, 0.016), () => ["plain", cloth], true);
  s.skin([-0.74, -0.4, 0.4, 0.74], [4.3, 5, 6, 7], (u, v) => at2(u * (v > 6 ? 0.9 : 1), v, 0.016), () => ["plain", cloth], true);
  const leg = at(0, 0, 0.05),
    seatAt = at(0, 0.41, 0.05);
  s.bar("plain", 0x33373b, leg, seatAt, 0.035, 0.035, 8);
  if (turn === 0) s.pipe("shell", yellow, [at(-0.15, 0.93, 0.27), at(-0.13, 1.04, 0.28), at(0.13, 1.04, 0.28), at(0.15, 0.93, 0.27)], 0.012, 10, 6);
}

function wheelParts() {
  const s = createShapes();
  // The tyre, with a shoulder and three grooves
  s.wheel("plain", 0x17181a, [
    [0.3, -0.13], [0.33, -0.14], [0.43, -0.15], [0.475, -0.135], [0.49, -0.11], [0.49, -0.06], [0.481, -0.058], [0.481, -0.05], [0.49, -0.048],
    [0.49, -0.005], [0.481, -0.003], [0.481, 0.005], [0.49, 0.007], [0.49, 0.05], [0.481, 0.052], [0.481, 0.06], [0.49, 0.062], [0.49, 0.11],
    [0.475, 0.135], [0.43, 0.15], [0.33, 0.14], [0.3, 0.13],
  ], [0, 0, 0], 48);
  s.wheel("metal", 0xb8bdc0, [[0.305, 0.13], [0.295, 0.135], [0.285, 0.11], [0.28, 0.06], [0.24, 0.045], [0.16, 0.075], [0.135, 0.08], [0.13, 0.12], [0.11, 0.14], [0.0001, 0.145]], [0, 0, 0], 40);
  s.wheel("metal", 0x3a3d40, [[0.0001, -0.12], [0.3, -0.12], [0.3, 0.02]], [0, 0, 0], 24);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    s.add("plain", ballCap(0.026), 0x0a0a0b, [0.052, Math.cos(a) * 0.205, Math.sin(a) * 0.205], [0, -Math.PI / 2, 0]);
    s.add("metal", ballCap(0.014), 0xe2e6e8, [0.085, Math.cos(a + 0.3) * 0.15, Math.sin(a + 0.3) * 0.15], [0, -Math.PI / 2, 0]);
  }
  return s.build();
}

/** One glazed leaf, hung at z = 0 and reaching toward +z or -z. */
function leafParts(reach: number, width: number) {
  const s = createShapes();
  const mid = (reach * width) / 2,
    high = doorTop - floorLow - 0.03,
    y = floorLow + 0.02 + high / 2;
  for (const z of [0.03, width - 0.03]) s.box("shell", 0x17191b, [0, y, reach * z], [0.045, high, 0.06], 0.01);
  for (const dy of [-high / 2 + 0.05, high / 2 - 0.05]) s.box("shell", 0x17191b, [0, y + dy, mid], [0.045, 0.1, width], 0.01);
  s.skin([Math.min(reach * 0.05, reach * (width - 0.05)), Math.max(reach * 0.05, reach * (width - 0.05))], [y - high / 2 + 0.08, y + high / 2 - 0.08], (z, h) => [0.005, h, z], () => ["glass", 0]);
  s.pipe("shell", yellow, [[-0.03, y - 0.45, reach * (width - 0.09)], [-0.09, y - 0.38, reach * (width - 0.12)], [-0.09, y + 0.3, reach * (width - 0.12)], [-0.03, y + 0.36, reach * (width - 0.09)]], 0.014, 14);
  return s.build();
}

/** A lit sign drawn as amber dots. */
export function ledSign(wide: number, high: number) {
  const canvas = document.createElement("canvas");
  canvas.width = wide;
  canvas.height = high;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const dot = 4;
  let shown = "";
  function write(text: string, size = 0.8) {
    if (text === shown) return;
    shown = text;
    // Set the words small, then light one lamp for each pixel.
    const w = wide / dot,
      h = high / dot;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, wide, high);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let px = h * size;
    ctx.font = `700 ${px}px Arial, sans-serif`;
    const fit = (w - 4) / ctx.measureText(text).width;
    if (fit < 1) ctx.font = `700 ${(px *= fit)}px Arial, sans-serif`;
    ctx.fillText(text, w / 2, h / 2 + 1);
    const { data } = ctx.getImageData(0, 0, w, h);
    ctx.fillStyle = "#07080a";
    ctx.fillRect(0, 0, wide, high);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const on = data[(j * w + i) * 4] / 255;
        ctx.fillStyle = on > 0.35 ? `rgba(255, ${150 + 40 * on}, 40, ${0.45 + 0.55 * on})` : "#17140d";
        ctx.fillRect(i * dot + 0.5, j * dot + 0.5, dot - 1, dot - 1);
      }
    texture.needsUpdate = true;
  }
  return { texture, write };
}

/** Plain words on a colored card. */
function card(text: string, ground: string, ink: string, wide = 512, high = 128, font = "700 58px Arial, sans-serif") {
  const canvas = document.createElement("canvas");
  canvas.width = wide;
  canvas.height = high;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, wide, high);
  ctx.fillStyle = ink;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, wide / 2, high / 2 + 4);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The parts every bus shares. Build them once. */
export function createBusFleet() {
  const shell = createShapes();
  outside(shell);
  const cabin = createShapes();
  inside(cabin);
  // The cabin lamps are always on, so its own colors glow a little.
  const lamplit = Object.fromEntries(
    (["plain", "shell", "metal"] as const).map((finish) => [
      finish,
      withNodes(finishes[finish].clone(), { emissiveNode: attribute<"vec3">("color", "vec3").mul(0.17) }),
    ]),
  );
  const outer = shell.build(),
    inner = cabin.build(),
    wheel = wheelParts();
  const frontWide = (doors.front[1] - doors.front[0]) / 2 - 0.03,
    rearWide = (doors.rear[1] - doors.rear[0]) / 2 - 0.03;
  const leaves = [
    { z: doors.front[0] + 0.03, parts: leafParts(1, frontWide), swing: 1 },
    { z: doors.front[1] - 0.03, parts: leafParts(-1, frontWide), swing: -1 },
    { z: doors.rear[0] + 0.03, parts: leafParts(1, rearWide), swing: 1 },
    { z: doors.rear[1] - 0.03, parts: leafParts(-1, rearWide), swing: -1 },
  ];
  const route = ledSign(1024, 160);
  route.write("CAMPUS LOOP");
  const lit = (map: CanvasTexture) => new MeshBasicMaterial({ map });
  const routeSign = lit(route.texture);
  /** A flat picture bent round the face. Seen from ahead, words run from the bus's right to its left. */
  function decal(u0: number, u1: number, y0: number, y1: number) {
    const g = new PlaneGeometry(1, 1, 24, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = face(u1 - (p.getX(i) + 0.5) * (u1 - u0), y0 + (p.getY(i) + 0.5) * (y1 - y0), "front", 0.01);
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  }
  const curved = decal(-0.66, 0.66, 2.35, 2.59),
    numberShape = decal(0.26, 0.48, 0.95, 1.1);
  const cards = [
    ["Move to the back", "#20405c", "#fff"],
    ["Hold on, please", "#cfb87c", "#111"],
    ["Give up this seat for others", "#7a2f26", "#fff"],
    ["Pull cord for next stop", "#2e5d3f", "#fff"],
  ].map(([text, ground, ink]) => dimmed(new MeshBasicMaterial({ map: card(text, ground, ink, 768, 128, "700 50px Arial, sans-serif"), color: 0xa8a8a8 })));
  const cardShape = new PlaneGeometry(1.15, 0.19);
  const words = card("BUFF BUS", "#00000000", "#cfb66c", 1024, 200, "800 170px Arial, sans-serif");
  const wordmark = dimmed(new MeshBasicMaterial({ map: words, transparent: true, depthWrite: false, color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2 }));

  const nameShape = new PlaneGeometry(1.25, 0.244);

  function create(number: number) {
    const group = new Group();
    group.name = "campus-bus-" + number;
    const body = new Group();
    group.add(body);
    body.add(meshes(outer));
    const interior = meshes(inner, { shadow: false, materials: lamplit });
    body.add(interior);

    const wheels = [-1, 1].flatMap((side) =>
      [0, bus.wheelbase].map((z) => {
        const pivot = new Group();
        pivot.position.set(side * (half - 0.17), axleY, z);
        const spin = meshes(wheel);
        const turn = new Group();
        turn.rotation.y = side > 0 ? 0 : Math.PI;
        turn.add(spin);
        pivot.add(turn);
        group.add(pivot);
        return { pivot, spin, side, front: z === 0 };
      }),
    );
    const panels = leaves.map(({ z, parts, swing }) => {
      const leaf = meshes(parts, { shadow: false });
      leaf.position.set(half - 0.035, 0, z);
      body.add(leaf);
      return { leaf, swing };
    });

    const sign = new Mesh(curved, routeSign);
    body.add(sign);
    const side = new Mesh(new PlaneGeometry(0.98, 0.17), routeSign);
    side.position.set(half + 0.004, 2.27, 1.52);
    side.rotation.y = Math.PI / 2;
    body.add(side);
    const back = new Mesh(new PlaneGeometry(0.9, 0.17), routeSign);
    back.position.set(0, 2.05, tailAt(2.05) + 0.004);
    body.add(back);
    for (const s of [-1, 1]) {
      const name = new Mesh(nameShape, wordmark);
      name.position.set(s * (half + 0.006), 0.82, 8.68);
      name.rotation.y = (s * Math.PI) / 2;
      body.add(name);
    }
    const digits = dimmed(new MeshBasicMaterial({ map: card(String(number), "#00000000", "#15161a", 256, 128, "800 100px Arial, sans-serif"), transparent: true, depthWrite: false }));
    body.add(new Mesh(numberShape, digits));

    const next = ledSign(768, 128);
    const board = new Mesh(new PlaneGeometry(0.86, 0.143), lit(next.texture));
    board.position.set(0, 2.52, -0.35 + 0.05);
    interior.add(board);
    cards.forEach((material, i) => {
      for (const s of [-1, 1]) {
        const poster = new Mesh(cardShape, material);
        const x = half - 0.44;
        poster.position.set(s * x, 2.645, 1.4 + ((i * 2 + (s > 0 ? 1 : 0)) % 8) * 0.98);
        poster.rotation.set(0, (-s * Math.PI) / 2, 0);
        poster.rotateX(0.62);
        interior.add(poster);
      }
    });
    const stopLamp = new MeshBasicMaterial({ color: 0x3a0f0c });
    const request = new Mesh(new PlaneGeometry(0.12, 0.06), stopLamp);
    request.position.set(0.55, 2.52, -0.3);
    interior.add(request);
    const brakes = new MeshBasicMaterial({ color: 0xff2a1a });
    const braking = new Group();
    for (const s of [-1, 1]) {
      const lamp = new Mesh(ballCap(0.077, true), brakes);
      lamp.position.set(s * 1.05, 1.86, tailAt(1.86) - 0.03);
      braking.add(lamp);
    }
    const bar = new Mesh(new PlaneGeometry(0.5, 0.05), brakes);
    bar.position.set(0, 2.44, tailAt(2.44) + 0.005);
    braking.add(bar);
    body.add(braking);

    return {
      group,
      body,
      interior,
      /** Doors 0 shut to 1 open. */
      setDoors(open: number) {
        const t = open * open * (3 - 2 * open);
        for (const { leaf, swing } of panels) leaf.rotation.y = -swing * t * 1.5;
      },
      setWheels(steer: number, roll: number) {
        for (const { pivot, spin, side: s, front } of wheels) {
          pivot.rotation.y = front ? steer : 0;
          spin.rotation.x = -roll * s;
        }
      },
      setBrakes: (on: boolean) => (braking.visible = on),
      setNext(text: string, requested: boolean) {
        next.write(requested ? "STOP REQUESTED" : text);
        stopLamp.color.setHex(requested ? 0xff3a22 : 0x3a0f0c);
      },
    };
  }
  return { create };
}
export type BusModel = ReturnType<ReturnType<typeof createBusFleet>["create"]>;
