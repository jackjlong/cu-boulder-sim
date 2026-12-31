import type { Builder, Flat, Hole } from "../../interiors/build.ts";
import type { P3 } from "../../interiors/collider.ts";
import { beam, chair, flight, glazing, Piece, plant, rail, table, tube } from "../../interiors/parts.ts";
import { diffuser, framed, grille, led, light, pinboard, plate, shutDoor, skirting, sprinklers } from "./common.ts";
import { HALL_E, HALL_W, suiteSign } from "./hall.ts";
import { AXIS, CEILING, DOME_Z, L1, L2, L3, L4, S } from "./plan.ts";
import { PASSAGE } from "./west.ts";

// The Koelbel atrium under the dome. The square, columns, windows, stairs and octagon are solved from the 2007 photo
// pair and the 2025 entry photo together. The solved middle lies 9 cm from the dome's own middle.
// Known gap: the photos put level 3 about 4.3 m above level 2. The scan leaves 4.0 m, so every storey here follows the scan.

const HALF = 4.9;
const DEEP = 0.52;
export const W = AXIS - HALF;
export const E = AXIS + HALF;
/** Solved middle of the square. */
const MID_Z = 355.75;
export const N = MID_Z - HALF;
export const Z = N + 2 * HALF;
const TOP = L4 + 2.05;
/** Sill and head of the inner windows on levels 3 and 4. */
const OFFICE = [L3 + 0.67, L3 + 2.38] as const;
const FACULTY = [L4 + 0.35, L4 + 1.92] as const;
/** Middle of the octagon to each side. */
const WELL = 3.33;
const DRUM = 13.6;

/** Floor around the well. The depth of the side aisles is a guess. The south one ends at the piers of the entry hall. */
export const RING = { x0: AXIS - 8.4, x1: AXIS + 8.4, z0: 347.2, z1: 363.1 };
/** Lower floor around the tables. Its outer walls are a guess. */
export const TABLES = { x0: AXIS - 8.9, x1: AXIS + 8.9, z0: 346.4, z1: 364.3 };
/** The corridor north to the cafe. Its line is a guess: the library's open stair has to meet it. */
export const SPINE = { x0: 633, x1: 636.6 };

const RISE = (L3 - L2) / 24;
const RUN = 0.286;
const WIDE = 1.42;

const sides = [
  { key: "s", axis: "z", at: Z, face: -1, mid: AXIS },
  { key: "n", axis: "z", at: N, face: 1, mid: AXIS },
  { key: "w", axis: "x", at: W, face: 1, mid: MID_Z },
  { key: "e", axis: "x", at: E, face: -1, mid: MID_Z },
] as const;
type Side = (typeof sides)[number];

/** Three bays between the columns. */
const bays = (mid: number, low: number, high: number): Hole[] => [
  [mid - HALF + 0.02, mid - 3.2, low, high],
  [mid - 2.5, mid + 2.5, low, high],
  [mid + 3.2, mid + HALF - 0.02, low, high],
];

export function atrium(b: Builder) {
  const section = b.enter("atrium", [W, E, L1, TOP + 3, N, Z], [AXIS, L2 + 2.5, DOME_Z]);

  for (const side of sides) {
    const { axis, at, face, mid, key } = side;
    const out = at - face * DEEP;
    const low = bays(mid, L1, L1 + 2.7);
    const main = bays(mid, L2, L2 + 2.6);
    const office = key === "n" ? bays(mid, L3, L3 + 2.45) : bays(mid, ...OFFICE);
    const top = bays(mid, ...FACULTY);
    b.wall(S.panel, axis, at, face, mid - HALF, mid + HALF, L1, TOP, [...low, ...main, ...office, ...top]);
    for (const hole of [...low, ...main]) b.reveal(S.creamPlain, axis, at, out, hole, false);
    for (const hole of office) b.reveal(S.creamPlain, axis, at, out, hole, key !== "n");
    for (const hole of top) b.reveal(S.creamPlain, axis, at, out, hole);
    // The same wall seen from the aisles.
    b.wall(S.creamPlain, axis, out, face === 1 ? -1 : 1, mid - HALF - DEEP, mid + HALF + DEEP, L2, L2 + CEILING, main);
    b.wall(S.creamPlain, axis, out, face === 1 ? -1 : 1, mid - HALF - DEEP, mid + HALF + DEEP, L1, L1 + CEILING, low);
    // Floor edges in the openings.
    for (const [s0, s1] of main) {
      const [a, c] = at < out ? [at, out] : [out, at];
      if (axis === "z") b.floor(S.stone, s0, s1, a, c, L2);
      else b.floor(S.stone, a, c, s0, s1, L2);
    }
    for (const [s0, s1] of low) {
      const [a, c] = at < out ? [at, out] : [out, at];
      if (axis === "z") b.floor(S.rust, s0, s1, a, c, L1);
      else b.floor(S.rust, a, c, s0, s1, L1);
    }
    // The photo shows this glass almost level with the panels.
    const inner = at - face * 0.07;
    const windows = (holes: Hole[]) =>
      holes.forEach(([s0, s1, y0, y1], i) => {
        const cuts = i === 1 ? [mid - 1.25, mid - 0.8, mid + 0.8, mid + 1.25] : [(s0 + s1) / 2];
        glazing(b, { frame: S.frameCream, glass: S.glass, axis, at: inner, from: s0, to: s1, low: y0, high: y1, cuts, size: 0.045, deep: 0.08 });
      });
    if (key !== "n") windows(office);
    windows(top);
    // Air grilles on the columns, as in both photos.
    for (const s of [-2.85, 2.85]) {
      grille(b, axis, at, face, mid + s, L2 + 3.15);
      grille(b, axis, at, face, mid + s, L4 - 0.55, 0.28);
      // Wall lights on the lower columns. The photo shows the one on the west; the others repeat it, which is a guess.
      const lamp = (skin: typeof S.white, w: number, y0: number, y1: number, d0: number, d1: number) => {
        const [a, c] = [at + face * d0, at + face * d1].sort((p, q) => p - q);
        if (axis === "z") b.box(skin, mid + s - w, mid + s + w, y0, y1, a, c);
        else b.box(skin, a, c, y0, y1, mid + s - w, mid + s + w);
      };
      if (key !== "n") {
        lamp(S.steel, 0.05, L1 + 1.85, L1 + 2.7, 0, 0.04);
        lamp(S.bowl, 0.07, L1 + 1.9, L1 + 2.65, 0.04, 0.1);
      }
    }
    joints(b, side);
    // A long air slot over the lower opening on the west side.
    if (key === "w") grille(b, axis, at, face, 354.1, L1 + 3.2, 0.2, 2.2);
  }
  well(b);
  mainStair(b);
  lowerStair(b);
  guards(b);
  for (const side of sides) {
    if (side.key !== "n") offices(b, side, L3, side.key === "s");
    offices(b, side, L4, false);
  }
  b.resume(section);
  // Half wall with a maple top in the north-east bay of the lower floor, from the photo.
  b.box(S.creamPlain, AXIS + 3.2, E, L1, -10.97, N - DEEP - 0.01, N - DEEP + 0.13, { skip: "d", stop: "block" });
  b.box(S.maple, AXIS + 3.2, E, -10.97, -10.93, N - DEEP - 0.04, N - DEEP + 0.16);
  framed(b, "z", N + 1.13, 1, 633.65, -10.7, 0.45, 0.35, 0, S.frameBlack);
  gallery(b);
  ring(b);
  tables(b);
}

/** Joints between the panels. In both photos the clear ones cross the columns at the sills and heads of the openings and
 * halfway up each spandrel. */
function joints(b: Builder, { axis, at, face, mid }: Side) {
  const d = at + face * 0.003;
  const way = axis === "z" ? face : -face;
  const heights = [L1 + 2.7, (L1 + 2.7 + L2) / 2, L2, L2 + 2.6, (L2 + 2.6 + OFFICE[0]) / 2, OFFICE[0], OFFICE[1], (OFFICE[1] + FACULTY[0]) / 2, FACULTY[0], FACULTY[1]];
  for (const y of heights)
    for (const s of [-2.85, 2.85]) {
      const [p, q] = [mid + s - way * 0.35, mid + s + way * 0.35];
      const c = (t: number, h: number): P3 => (axis === "z" ? [t, h, d] : [d, h, t]);
      b.face(S.seam, [c(p, y - 0.006), c(q, y - 0.006), c(q, y + 0.006), c(p, y + 0.006)]);
    }
}

/** Ceiling, octagon well and drum windows. */
function well(b: Builder) {
  const corner = (r: number, i: number): Flat => {
    const t = Math.PI / 8 + (i * Math.PI) / 4;
    const far = r / Math.cos(Math.PI / 8);
    return [AXIS + Math.cos(t) * far, DOME_Z + Math.sin(t) * far];
  };
  const octagon = Array.from({ length: 8 }, (_, i) => corner(WELL, i));
  b.ceiling(S.white, W, E, N, Z, TOP, [octagon], 6);
  // The rim hangs a little below the ceiling, and the ribs end against it.
  const rim = Array.from({ length: 8 }, (_, i) => corner(WELL + 0.34, i));
  b.panel(S.creamPlain, [0, TOP - 0.34, 0], [1, 0, 0], [0, 0, 1], rim, [octagon], { stop: "lid" });
  for (let i = 0; i < 8; i++) {
    const [p, q] = [rim[i], rim[(i + 1) % 8]];
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    b.panel(S.creamPlain, [q[0], TOP - 0.34, q[1]], [(p[0] - q[0]) / long, 0, (p[1] - q[1]) / long], [0, 1, 0], [[0, 0], [long, 0], [long, 0.34], [0, 0.34]]);
  }
  const flat = 2 * WELL * Math.tan(Math.PI / 8);
  const high = DRUM - TOP;
  for (let i = 0; i < 8; i++) {
    const [x0, z0] = octagon[i];
    const [x1, z1] = octagon[(i + 1) % 8];
    const u: P3 = [(x1 - x0) / flat, 0, (z1 - z0) / flat];
    // The shell's drum window.
    const pane = (y0: number, y1: number): Flat[] => [[flat / 2 - 0.46, y0 - TOP], [flat / 2 + 0.46, y0 - TOP], [flat / 2 + 0.46, y1 - TOP], [flat / 2 - 0.46, y1 - TOP]];
    b.panel(S.panel, [x0, TOP, z0], u, [0, 1, 0], [[0, -0.34], [flat, -0.34], [flat, high], [0, high]], [pane(10.4, 12.42)], { stop: "wall", density: 5 });
    // Two rings of joints, below and between the small windows on the north-west side.
    for (const y of [3.5, 6.22]) {
      const c = (s: number, h: number): P3 => [x0 + u[0] * s - u[2] * 0.004, h, z0 + u[2] * s + u[0] * 0.004];
      b.face(S.seam, [c(0, y - 0.012), c(flat, y - 0.012), c(flat, y + 0.012), c(0, y + 0.012)]);
    }
    // Reveals of the drum windows.
    const n = [-u[2], u[0]] as const;
    const mid = [(x0 + x1) / 2, (z0 + z1) / 2] as const;
    // `n` must point outward, away from the middle.
    const sign = (mid[0] - AXIS) * n[0] + (mid[1] - DOME_Z) * n[1] > 0 ? 1 : -1;
    const at = (s: number, d: number, y: number): P3 => [mid[0] + u[0] * s + n[0] * sign * d, y, mid[1] + u[2] * s + n[1] * sign * d];
    for (const [y0, y1] of [[10.4, 12.42]]) {
      const quad = (c: P3[]) => b.face(S.white, c);
      quad([at(-0.46, 0, y0), at(0.46, 0, y0), at(0.46, 0.3, y0), at(-0.46, 0.3, y0)]);
      quad([at(-0.46, 0.3, y1), at(0.46, 0.3, y1), at(0.46, 0, y1), at(-0.46, 0, y1)]);
      quad([at(-0.46, 0.3, y0), at(-0.46, 0.3, y1), at(-0.46, 0, y1), at(-0.46, 0, y0)]);
      quad([at(0.46, 0, y0), at(0.46, 0, y1), at(0.46, 0.3, y1), at(0.46, 0.3, y0)]);
      b.face(S.glass, [at(-0.46, 0.25, y0), at(0.46, 0.25, y0), at(0.46, 0.25, y1), at(-0.46, 0.25, y1)], "glass");
    }
    // Lower down, the photo shows two small windows on the north-west side and a tall grille on the north one. The other
    // sides repeat them in turn, which is a guess. What lies behind these windows is not known, so they are plain panes.
    const flush = (skin: typeof S.white, half: number, y0: number, y1: number, d: number) => b.face(skin, [at(-half, -d, y0), at(half, -d, y0), at(half, -d, y1), at(-half, -d, y1)]);
    if (Math.abs(Math.abs(n[0]) - Math.abs(n[1])) < 0.2)
      for (const [y0, y1] of [[4.4, 5.75], [6.6, 7.8]]) {
        flush(S.frameBlack, 0.47, y0 - 0.04, y1 + 0.04, 0.008);
        flush(S.drumPane, 0.42, y0, y1, 0.014);
      }
    else flush(S.grille, 0.48, 4.5, 7.5, 0.008);
    // Ribs from the columns to the corners of the octagon.
    const [cx, cz] = octagon[i];
    const dx = cx - AXIS;
    const dz = cz - DOME_Z;
    const side = Math.abs(dx) > Math.abs(dz);
    const from: P3 = side ? [dx > 0 ? E : W, TOP, DOME_Z + Math.sign(dz) * 2.85] : [AXIS + Math.sign(dx) * 2.85, TOP, dz > 0 ? Z : N];
    const [rx, rz] = rim[i];
    beam(b, S.creamPlain, from, [rx, TOP, rz], 0.5, 0.33, -0.33);
    const t = (i * Math.PI) / 4;
    light(b, AXIS + Math.cos(t) * 4.25, TOP, DOME_Z + Math.sin(t) * 4.25, 2);
  }
  // A plain lid above the windows. The inside of the dome itself is not in any photo.
  b.panel(S.white, [0, DRUM, 0], [1, 0, 0], [0, 0, 1], octagon, [], { stop: "lid", density: 4 });
  // Daylight fills the well in the photo. This stands in for it: four soft lights that face its sides, and one that
  // lifts the ceiling around it.
  for (let i = 0; i < 4; i++) {
    const t = (i * Math.PI) / 2;
    const [dx, dz] = [Math.cos(t), Math.sin(t)];
    b.lamp(S.tube, [AXIS + dx * 0.3, TOP + 5, DOME_Z + dz * 0.3], [dz * 2, 0, -dx * 2], [0, 4, 0], 5.5, [1, 0.98, 0.95], false);
  }
  b.lamp(S.tube, [AXIS, TOP - 4.5, DOME_Z], [0, 0, 5], [5, 0, 0], 7, [1, 0.97, 0.93], false);
  // Daylight that falls down the well onto the stairs and the panels.
  b.lamp(S.tube, [AXIS, TOP + 1, DOME_Z], [5, 0, 0], [0, 0, 5], 6, [1, 0.98, 0.95], false);
  // Cove light at the foot of the drum: the well is the brightest thing in the photo.
  for (let i = 0; i < 4; i++) {
    const t = (i * Math.PI) / 2 + Math.PI / 4;
    b.lamp(S.tube, [AXIS + Math.cos(t) * 1.8, DRUM - 0.05, DOME_Z + Math.sin(t) * 1.8], [1, 0, 0], [0, 0, 1], 2, [1, 0.98, 0.95], false);
  }
}

const bars = { post: S.teal, cap: S.teal, bars: 0.115, capSize: [0.06, 0.05] as const, every: 1.45 };

/** The central stair: two flights with a landing that bulges on both sides. */
function mainStair(b: Builder) {
  const foot = 360.27;
  const mid = foot - 11 * RUN;
  const half = L2 + 12 * RISE;
  const back = N + 0.42 + 11 * RUN;
  flight(b, { foot: [AXIS, L2, foot], way: "n", wide: WIDE, steps: 12, rise: RISE, run: RUN, tread: S.stairDark, riser: S.stairDark, nose: S.stairEdge, body: S.creamPlain, deep: 0.36 });
  flight(b, { foot: [AXIS, half, back], way: "n", wide: WIDE, steps: 12, rise: RISE, run: RUN, tread: S.stairDark, riser: S.stairDark, nose: S.stairEdge, body: S.creamPlain, deep: 0.36 });
  // Landing, wider in the middle.
  const bulge = (t: number) => WIDE / 2 + 0.5 * Math.sin(Math.PI * t);
  const steps = 8;
  const line = (s: number): P3[] => Array.from({ length: steps + 1 }, (_, i): P3 => [AXIS + s * bulge(i / steps), half, mid + (back - mid) * (i / steps)]);
  const ring = [...line(1), ...line(-1).reverse()].map(([x, , z]): Flat => [x, -z]);
  b.panel(S.stairDark, [0, half, 0], [1, 0, 0], [0, 0, -1], ring, [], { stop: "floor" });
  b.panel(S.creamPlain, [0, half - 0.36, 0], [1, 0, 0], [0, 0, 1], ring.map(([x, z]) => [x, -z] as const), [], { stop: "lid" });
  for (const s of [-1, 1]) {
    const edge = line(s);
    for (let i = 1; i <= steps; i++) {
      const [p, q] = s > 0 ? [edge[i - 1], edge[i]] : [edge[i], edge[i - 1]];
      b.face(S.creamPlain, [[p[0], half - 0.36, p[2]], [q[0], half - 0.36, q[2]], [q[0], half, q[2]], [p[0], half, p[2]]]);
    }
    const x = AXIS + s * (WIDE / 2 - 0.03);
    const grip = { skin: S.maple, high: 0.88, side: s };
    // A dark blue-green stringer runs along each side, with small lamps set in it.
    const low: P3 = [x, L2 + RISE, foot];
    const top: P3 = [x, half, mid];
    const low2: P3 = [x, half + RISE, back];
    const top2: P3 = [x, L3, N + 0.42];
    for (const [p, q] of [[low, top], [low2, top2]] as const) {
      beam(b, S.teal, p, q, 0.05, 0.3, -0.12);
      rail(b, { ...bars, line: [p, q], high: 0.98, grip });
      for (const t of [0.14, 0.42, 0.7, 0.95]) {
        const c: P3 = [x - s * 0.035, p[1] + (q[1] - p[1]) * t + 0.06, p[2] + (q[2] - p[2]) * t];
        tube(b, S.steel, [c, [c[0] - s * 0.02, c[1], c[2]]], 0.055, 14);
        tube(b, S.bulb, [c, [c[0] - s * 0.024, c[1], c[2]]], 0.042, 14);
        b.lamp(S.bulb, [c[0] - s * 0.05, c[1], c[2]], [0, 0, s * 0.08], [0, 0.08, 0], 0.05, [1, 0.88, 0.7], false);
      }
    }
    rail(b, { ...bars, line: edge, high: 1.0, every: 0.75, grip });
    // Plates where the stringers meet the landing.
    for (const z of [mid, back]) b.box(S.teal, x - 0.05, x + 0.05, half - 0.42, half + 0.2, z - 0.13, z + 0.13);
    // Plates hung on the outside of the flights and on the bulge, solved from the west photo.
    for (const [z, low3, high3] of [[359, -7.27, -6.63], [357.7, -6.55, -5.9], [353.5, -5.72, -5.06], [352.2, -4.93, -4.3], [350.98, -4.19, -3.55]])
      b.box(S.teal, AXIS + s * (WIDE / 2 + 0.015) - 0.015, AXIS + s * (WIDE / 2 + 0.015) + 0.015, low3, high3, z - 0.13, z + 0.13);
    const out = AXIS + s * (bulge(0.5) + 0.015);
    b.box(S.teal, out - 0.015, out + 0.015, -6.28, -5.6, (mid + back) / 2 - 0.13, (mid + back) / 2 + 0.13);
  }
  // Blue edge of the floor in the south opening, as in the 2025 photo.
  b.box(S.teal, AXIS - 2.5, AXIS + 2.5, L2 - 0.26, L2 - 0.004, Z - 0.02, Z, { skip: "s" });
  // The floor ends a little before the first step.
  b.shapes.face("floor", [[AXIS - WIDE / 2, L2, foot], [AXIS + WIDE / 2, L2, foot], [AXIS + WIDE / 2, L2, Z], [AXIS - WIDE / 2, L2, Z]]);
  // Bridge from the last step to the gallery.
  b.floor(S.charcoal, AXIS - WIDE / 2, AXIS + WIDE / 2, N, N + 0.42, L3);
  b.box(S.creamPlain, AXIS - WIDE / 2, AXIS + WIDE / 2, L3 - 0.4, L3 - 0.002, N, N + 0.42, { skip: "u" });
}

/** The lower stair: two flights along the north wall to one landing, then one flight south to the tables. */
function lowerStair(b: Builder) {
  const rise = (L2 - L1) / 24;
  const y = L1 + 12 * rise;
  const z1 = N + 1.16;
  const zm = N + 0.6;
  const wide = 1.1;
  const reach = 0.75 + 11 * RUN;
  const treads = { tread: S.stairCarpet, riser: S.stairCarpet, body: S.creamPlain, deep: 0.34, rise, run: RUN, steps: 12 };
  flight(b, { ...treads, foot: [AXIS, L1, z1 + 11 * RUN], way: "n", wide: 1.5 });
  b.floor(S.stairCarpet, AXIS - 0.75, AXIS + 0.75, N, z1, y);
  b.box(S.creamPlain, AXIS - 0.75, AXIS + 0.75, y - 0.34, y - 0.002, N, z1, { skip: "u" });
  // Below the landing it is closed, so nobody walks under it.
  b.box(S.creamPlain, AXIS - 0.75, AXIS + 0.75, L1, y - 0.34, N, z1, { skip: "ud", stop: "block" });
  for (const s of [-1, 1] as const) {
    flight(b, { ...treads, foot: [AXIS + s * 0.75, y, zm], way: s > 0 ? "e" : "w", wide });
    const [x0, x1] = [AXIS + s * reach, AXIS + s * HALF].sort((p, q) => p - q);
    b.floor(S.stairCarpet, x0, x1, N, z1, L2);
    b.box(S.creamPlain, x0, x1, L2 - 0.34, L2 - 0.002, N, z1, { skip: "u" });
    rail(b, { ...bars, line: [[AXIS + s * HALF, L2, z1], [AXIS + s * reach, L2, z1], [AXIS + s * 0.75, y + rise, z1]], grip: { skin: S.maple, high: 0.88, side: -s } });
    // Centre flight.
    rail(b, { ...bars, line: [[AXIS + s * 0.75, y, z1], [AXIS + s * 0.75, L1 + rise, z1 + 11 * RUN]], grip: { skin: S.maple, high: 0.88, side: s } });
    beam(b, S.teal, [AXIS + s * 0.77, y, z1], [AXIS + s * 0.77, L1 + rise, z1 + 11 * RUN], 0.04, 0.3, -0.16);
    beam(b, S.teal, [AXIS + s * reach, L2, z1 + 0.02], [AXIS + s * 0.75, y + rise, z1 + 0.02], 0.04, 0.3, -0.16);
    // A maple handrail on the wall side.
    tube(b, S.maple, [[AXIS + s * 0.4, y + 0.9, N + 0.08], [AXIS + s * 0.75, y + 0.9 + rise, N + 0.08], [AXIS + s * reach, L2 + 0.9, N + 0.08], [AXIS + s * 4.5, L2 + 0.9, N + 0.08]], 0.021, 8);
    // Solid wall below the landing and the first part of each side flight. The east half is solved from the photo; the
    // west half repeats it, which is a guess.
    const end = 2.23;
    const under = (d: number) => y - 0.34 + ((d - 0.75) / RUN) * rise;
    const wedge: P3[] = [[AXIS + s * 0.75, L1, z1 - 0.03], [AXIS + s * end, L1, z1 - 0.03], [AXIS + s * end, under(end) + 0.06, z1 - 0.03], [AXIS + s * 0.75, under(0.75) + 0.06, z1 - 0.03]];
    b.face(S.creamPlain, s > 0 ? wedge : wedge.reverse());
    const cheek: P3[] = [[AXIS + s * end, L1, z1 - 0.03], [AXIS + s * end, L1, N], [AXIS + s * end, under(end) + 0.06, N], [AXIS + s * end, under(end) + 0.06, z1 - 0.03]];
    b.face(S.creamPlain, s > 0 ? cheek : cheek.reverse());
    // Small plates on the outside of the side flights, continued from the ones in the photo.
    for (const d of [1.1, 2.7]) b.box(S.teal, AXIS + s * d - 0.13, AXIS + s * d + 0.13, under(d) - 0.05, under(d) + 0.6, z1 + 0.04, z1 + 0.06);
    // The sloping space under the side flights is closed off below head height.
    b.shapes.box("block", Math.min(AXIS + s * 0.75, AXIS + s * 3), Math.max(AXIS + s * 0.75, AXIS + s * 3), L1, L1 + 1.6, N, z1);
    b.shapes.box("block", AXIS - 0.75, AXIS + 0.75, L1, L1 + 1.4, z1, z1 + 1.4);
  }
}

/** Railings along the edge of the well on level 2. */
function guards(b: Builder) {
  for (const { axis, at, mid, key, face } of sides) {
    const d = at - face * 0.12;
    const p = (s: number): P3 => (axis === "z" ? [s, L2, d] : [d, L2, s]);
    for (const [s0, s1] of bays(mid, 0, 1)) {
      const centre = s0 < mid && s1 > mid;
      if (key === "s" && centre) {
        // The main stair starts here.
        rail(b, { ...bars, line: [p(s0), p(AXIS - WIDE / 2 - 0.02)] });
        rail(b, { ...bars, line: [p(AXIS + WIDE / 2 + 0.02), p(s1)] });
      } else if ((key === "w" || key === "e") && s1 < mid - 1) {
        // The lower stair starts in the northern bays.
        if (s1 > N + 1.3) rail(b, { ...bars, line: [p(N + 1.18), p(s1)] });
      } else rail(b, { ...bars, line: [p(s0), p(s1)] });
    }
  }
}

/** Rooms behind the inner windows. Only the board room on the south side is seen in a photo; the others are plain
 * lit rooms, 3 m deep, that nobody can enter. */
function offices(b: Builder, { axis, at, face, mid }: Side, floor: number, board: boolean) {
  b.enter("atrium", [0, 1, 0, 1, 0, 1]);
  const out = at - face * DEEP;
  const far = out - face * 3;
  const [d0, d1] = out < far ? [out, far] : [far, out];
  const [s0, s1] = [mid - HALF, mid + HALF];
  const [low, head] = floor === L3 ? OFFICE : FACULTY;
  const top = floor + 2.6;
  const wall = board ? S.honey : S.white;
  const flat = (skin: typeof S.white, y: number, up: boolean) => {
    const [x0, x1, z0, z1] = axis === "z" ? [s0, s1, d0, d1] : [d0, d1, s0, s1];
    if (up) b.floor(skin, x0, x1, z0, z1, y, [], 4);
    else b.ceiling(skin, x0, x1, z0, z1, y);
  };
  flat(S.charcoal, floor, true);
  flat(S.ceilingTile, top, false);
  b.wall(wall, axis, far, face, s0, s1, floor, top);
  const across = axis === "z" ? "x" : "z";
  b.wall(wall, across, s0, 1, d0, d1, floor, top);
  b.wall(wall, across, s1, -1, d0, d1, floor, top);
  // The back of the window wall.
  b.wall(S.white, axis, out, face === 1 ? -1 : 1, s0, s1, floor, top, bays(mid, low, Math.min(head, top)));
  const depth = (d0 + d1) / 2;
  const spot = (s: number, d: number): [number, number] => (axis === "z" ? [s, d] : [d, s]);
  if (board) {
    for (const s of [-2.2, 0, 2.2]) {
      const [x, z] = spot(mid + s, depth);
      new Piece(b, x, top - 0.55, z).drum(S.bowl, 0, 0, 0, 0.1, 0.36, 24).drum(S.steel, 0, 0, 0.1, 0.55, 0.012, 6);
      b.lamp(S.bowl, [x, top - 0.6, z], [0.6, 0, 0], [0, 0, 0.6], 1.5, [1, 0.86, 0.68], false);
    }
    // A white board with the long table and black chairs in front of it.
    b.box(S.quartz, mid - 1.5, mid + 1.5, floor + 0.9, floor + 2.1, Math.min(far, far + face * 0.03), Math.max(far, far + face * 0.03));
    table(new Piece(b, mid, floor, depth), S.maple, S.mapleUp, 6.4, 1.1, 0.74);
    for (let i = 0; i < 8; i++) chair(new Piece(b, mid - 2.8 + i * 0.8, floor, depth - 0.75, Math.PI), S.frameBlack, S.steel, false);
  } else {
    // The photo of level 4 shows only white walls and lamps, so just the rooms on level 3 have doors.
    for (const s of [-3.2, -1.1, 1.1, 3.2]) {
      const [x, z] = spot(mid + s, depth);
      led(b, x, top, z, 1.2, axis === "z" ? "x" : "z", 0.75);
    }
    if (floor === L3) for (const s of [-2.6, 2.4]) {
      const [x, z] = spot(mid + s, far + face * 0.03);
      b.box(S.mapleUp, x - (axis === "z" ? 0.45 : 0.02), x + (axis === "z" ? 0.45 : 0.02), floor, floor + 2.1, z - (axis === "z" ? 0.02 : 0.45), z + (axis === "z" ? 0.02 : 0.45), { skip: "du" });
    }
  }
}

/** The open landing on level 3. Its doors stay shut: nothing shows the corridors behind them. */
function gallery(b: Builder) {
  const back = 347.7;
  const out = N - DEEP;
  const top = L3 + 2.6;
  b.floor(S.charcoal, W, E, back, N, L3);
  b.ceiling(S.ceilingTile, W, E, back, out, top);
  b.wall(S.white, "z", back, 1, W, E, L3, top);
  b.wall(S.white, "x", W, 1, back, out, L3, top);
  b.wall(S.white, "x", E, -1, back, out, L3, top);
  for (const [s0, s1] of bays(AXIS, 0, 1)) {
    const y = (x: number): P3 => [x, L3, N - 0.12];
    if (s0 < AXIS && s1 > AXIS) {
      rail(b, { ...bars, line: [y(s0), y(AXIS - WIDE / 2)] });
      rail(b, { ...bars, line: [y(AXIS + WIDE / 2), y(s1)] });
    } else rail(b, { ...bars, line: [y(s0), y(s1)] });
  }
  shutDoor(b, "z", back, 1, AXIS - 2.9, L3);
  shutDoor(b, "z", back, 1, AXIS + 2.9, L3);
  shutDoor(b, "x", W, 1, 349, L3);
  shutDoor(b, "x", E, -1, 349, L3);
  skirting(b, "z", back, 1, W, E, L3);
  for (const x of [-3.6, -1.2, 1.2, 3.6]) light(b, AXIS + x, top, 349, 1.3);
  framed(b, "z", back, 1, AXIS, L3 + 1.6, 2, 0.9, 2);
}

/** Level 2 around the well. */
function ring(b: Builder) {
  const { x0, x1, z0, z1 } = RING;
  const top = L2 + CEILING;
  b.enter("ring", [x0, x1, L2, top, z0, z1], [AXIS - 6, L2 + 1.4, DOME_Z]);
  const hole: Flat[] = [[W - DEEP, N - DEEP], [E + DEEP, N - DEEP], [E + DEEP, Z + DEEP], [W - DEEP, Z + DEEP]];
  b.floor(S.stone, x0, x1, z0, z1, L2, [hole]);
  b.ceiling(S.ceilingTile, x0, x1, z0, z1, top, [hole]);
  b.wall(S.white, "x", x0, 1, z0, z1, L2, top, [[PASSAGE.z0, PASSAGE.z1, L2, top]]);
  b.wall(S.white, "x", x1, -1, z0, z1, L2, top);
  b.wall(S.white, "z", z0, 1, x0, x1, L2, top, [[SPINE.x0, SPINE.x1, L2, top]]);
  b.wall(S.white, "z", z1, -1, x0, x1, L2, top, [[HALL_W + 0.46, HALL_E - 0.46, L2, top]]);
  // The aisle side of the maple doors into the two suites.
  shutDoor(b, "z", z1, -1, AXIS - 3.75, L2, undefined, { high: 2.35, lite: true, skin: S.mapleUp, frame: S.mapleUp });
  shutDoor(b, "z", z1, -1, AXIS + 3.75, L2, undefined, { high: 2.35, lite: true, skin: S.mapleUp, frame: S.mapleUp });
  // The same sign that the entry hall sees in mirror writing reads the right way from here.
  for (const s of [-1, 1]) suiteSign(b, s, z1, -1);
  // Maple doors in the north aisle, from the west photo. Where they lead is not known.
  for (const x of [628.7, 630.15]) shutDoor(b, "z", z0, 1, x, L2, undefined, { wide: 0.86 });
  plate(b, "z", z0, 1, SPINE.x0 - 0.9, L2 + 1.75, ["Cafe", "Library", "Olson Atrium"], 1.1, 0.62, { back: "#2a2320", align: "left", size: 0.52 });
  for (const [axis, at, face, from, to] of [["x", x0, 1, z0, PASSAGE.z0], ["x", x0, 1, PASSAGE.z1, z1], ["x", x1, -1, z0, z1], ["z", z0, 1, x0, SPINE.x0], ["z", z0, 1, SPINE.x1, x1], ["z", z1, -1, x0, HALL_W + 0.46], ["z", z1, -1, HALL_E - 0.46, x1]] as const) skirting(b, axis, at, face, from, to, L2, S.stoneBase, 0.15);
  for (let i = 0; i < 6; i++) {
    const z = z0 + 1.6 + i * 2.7;
    light(b, x0 + 1.5, top, z, 1.5);
    light(b, x1 - 1.5, top, z, 1.5);
  }
  for (let i = 0; i < 5; i++) {
    const x = AXIS + (i - 2) * 2.3;
    light(b, x, top, z0 + 1.45, 1.4);
    light(b, x, top, z1 - 0.95, 1.4);
  }
  for (const x of [x0 + 1.5, x1 - 1.5]) {
    for (const z of [350.15, 355.55, 360.95]) diffuser(b, x, top, z);
    sprinklers(b, [351.5, 356.9, 359.6].map((z) => [x, z] as const), top);
  }
  // Doors, prints and a board on the long outer walls. What really hangs there is not known.
  for (const [x, face, n] of [[x0, 1, 0], [x1, -1, 1]] as const) {
    shutDoor(b, "x", x, face, 355.7, L2, undefined, { lite: "narrow" });
    framed(b, "x", x, face, 352.6, L2 + 1.6, 1.4, 0.9, n);
    framed(b, "x", x, face, 358.8, L2 + 1.6, 1.4, 0.9, n + 2);
    // The corridor to the west doors takes this place on the west side.
    if (n) pinboard(b, "x", x, face, 349.6, L2 + 1.5, 1.7, 1.05, n);
  }
  framed(b, "z", z0, 1, 626.2, L2 + 1.6, 1.4, 0.9, 1);
  framed(b, "z", z0, 1, AXIS + 6.4, L2 + 1.6, 1.2, 0.8, 0);
  // Benches and plants along the outer walls are a guess.
  for (const z of [352.6, 358.8]) {
    b.box(S.oak, x0 + 0.06, x0 + 0.5, L2 + 0.38, L2 + 0.45, z - 0.9, z + 0.9, { stop: "block" });
    for (const s of [-0.75, 0.75]) b.box(S.oakUp, x0 + 0.1, x0 + 0.46, L2, L2 + 0.38, z + s - 0.04, z + s + 0.04);
    b.box(S.oak, x1 - 0.5, x1 - 0.06, L2 + 0.38, L2 + 0.45, z - 0.9, z + 0.9, { stop: "block" });
    for (const s of [-0.75, 0.75]) b.box(S.oakUp, x1 - 0.46, x1 - 0.1, L2, L2 + 0.38, z + s - 0.04, z + s + 0.04);
  }
  for (const [x, z] of [[x0 + 0.45, 350.75], [x1 - 0.45, z1 - 0.5], [x0 + 0.45, z1 - 0.5]]) {
    const p = new Piece(b, x, L2, z);
    plant(p, S.leaf, S.pot, S.soil, 1.55, 0.5, 0.46, x);
    p.block(-0.25, 0.25, -0.25, 0.25);
  }
}

/** Level 1: red carpet with a grey path, white tables and maple chairs. */
function tables(b: Builder) {
  const { x0, x1, z0, z1 } = TABLES;
  const top = L1 + CEILING;
  b.enter("tables", [x0, x1, L1, top, z0, z1], [AXIS, L1 + 1.4, 357]);
  b.floor(S.rust, x0, x1, z0, z1, L1);
  // The grey path crosses at an angle from the west aisle to the foot of the stair. Fitted by eye.
  b.panel(S.path, [0, L1 + 0.004, 0], [1, 0, 0], [0, 0, -1], [[x0, -353.2], [x0, -355], [AXIS - 1, -357.9], [x1, -351.4], [x1, -349.4], [AXIS + 1.2, -355.4], [AXIS - 1.4, -355.4]].map(([x, z]) => [x, z] as const));
  const hole: Flat[] = [[W - DEEP, N - DEEP], [E + DEEP, N - DEEP], [E + DEEP, Z + DEEP], [W - DEEP, Z + DEEP]];
  b.ceiling(S.ceilingTile, x0, x1, z0, z1, top, [hole]);
  b.wall(S.creamPlain, "x", x0, 1, z0, z1, L1, top);
  b.wall(S.creamPlain, "x", x1, -1, z0, z1, L1, top, [[347.2, 350.2, L1, L1 + 2.45]]);
  b.wall(S.creamPlain, "z", z0, 1, x0, x1, L1, top);
  b.wall(S.creamPlain, "z", z1, -1, x0, x1, L1, top);
  for (const [axis, at, face, from, to] of [["x", x0, 1, z0, z1], ["x", x1, -1, z0, 347.2], ["x", x1, -1, 350.2, z1], ["z", z0, 1, x0, x1], ["z", z1, -1, x0, x1]] as const) skirting(b, axis, at, face, from, to, L1);
  shutDoor(b, "x", x0, 1, 351, L1);
  shutDoor(b, "z", z1, -1, AXIS - 5, L1);
  shutDoor(b, "z", z1, -1, AXIS + 5, L1);
  // The half wall with a maple top on the east side.
  b.box(S.creamPlain, E + 0.05, E + 0.25, L1, L1 + 1.08, 352.6, 358.2, { stop: "block" });
  b.box(S.maple, E - 0.02, E + 0.32, L1 + 1.08, L1 + 1.12, 352.55, 358.25);
  const set = (x: number, z: number, yaw = 0) => {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    table(new Piece(b, x, L1, z, yaw), S.tableTop, S.steel, 1.5, 0.9, 0.74);
    for (const [u, v, t] of [[-0.38, 0.62, 0], [0.38, 0.62, 0], [-0.38, -0.62, Math.PI], [0.38, -0.62, Math.PI]]) chair(new Piece(b, x + u * c + v * s, L1, z - u * s + v * c, yaw + t), S.maple, S.steel);
  };
  // These three are solved from the 2007 photo. The rest are placed by eye.
  set(628.1, 357.55, Math.PI / 2);
  set(628.1, 354.25, Math.PI / 2);
  set(627.55, 351.4, Math.PI / 2);
  set(AXIS + 3, 355.9);
  set(AXIS + 3, 359.2);
  set(AXIS - 6.9, 359.6, Math.PI / 2);
  set(AXIS - 6.9, 362.4);
  set(AXIS - 2.6, 362.6);
  set(AXIS + 1.4, 362.6);
  set(AXIS + 7, 354, Math.PI / 2);
  set(AXIS + 7, 358.2, Math.PI / 2);
  set(AXIS + 7, 362.2);
  for (let i = 0; i < 5; i++)
    for (const x of [x0 + 1.6, x1 - 1.6]) light(b, x, top, z0 + 1.8 + i * 3.6, 3);
  for (const x of [-4, 0, 4]) {
    light(b, AXIS + x, top, z1 - 1.5, 3);
    light(b, AXIS + x, top, z0 + 1.7, 3);
  }
  for (const x of [x0 + 1.6, x1 - 1.6]) {
    for (const z of [350, 357.2]) diffuser(b, x, top, z);
    sprinklers(b, [353.6, 360.8].map((z) => [x, z] as const), top);
  }
  pinboard(b, "x", x0, 1, 355.6, L1 + 1.5, 2.2, 1.1, 5);
  framed(b, "x", x0, 1, 360, L1 + 1.6, 1.4, 0.9, 3);
  framed(b, "x", x1, -1, 355.4, L1 + 1.6, 1.4, 0.9, 0);
  framed(b, "x", x1, -1, 360, L1 + 1.6, 1.4, 0.9, 1);
  framed(b, "z", z1, -1, AXIS, L1 + 1.6, 2, 0.9, 2);
}
