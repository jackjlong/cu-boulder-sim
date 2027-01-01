import { Matrix4, OctahedronGeometry, SphereGeometry } from "three";
import type { Builder, Flat, Hole } from "../build.ts";
import type { P3 } from "../collider.ts";
import { Piece, beam, downlight, glazing, plant, rail as railing, roundTable, stool, strip, tube } from "../parts.ts";
import type { Skin } from "../skins.ts";
import type { GridBox } from "../surface.ts";
import { diffuser, exitSign, plate, shutDoor, skirting } from "../../leeds/interior/common.ts";
import { S } from "../../leeds/interior/plan.ts";

// M250, the West Entrance Reading Room behind the quad doors of Norlin Library, and a view into E230 past its old bay window.
// Sources and what each one settles are listed in docs/MAIN_CAMPUS_REFERENCES.md under "Norlin Library, inside".
//   [plan]  CU's second floor plan of August 2026, scaled to the survey outline, good to about 1 m
//   [photo] CU's picture of the finished room in the Libraries impact report
//   [plan3] CU's third floor plan of the same date, scaled the same way
//   [bay]   pictures of the bay from E230, 2015 and undated
//   [shell] src/halls/norlin.ts, solved from photographs to 0.15 m
//   [guess] nothing shows it
// Metres. x is east, y up, z south.

/** Middle of the west front, of the door and of the room. [shell] */
export const MID = -1.95;
/** The porch paving. The room carries on level from it. [shell] */
export const Y = 1.62;
/** Inner face of the west wall. The outer face is at -23. */
export const WEST = -22.5;
/** North and south walls. [plan] */
export const NORTH = MID - 10.75, SOUTH = MID + 10.75;
/** The bay is half a circle of this radius about (CX, MID). [plan] */
export const CX = -2.9, R = 10.75;
/** Clear opening of the door. [shell] */
export const DOOR = { half: 0.81, high: 2.28 } as const;
/** Ceiling, and the raised part over the lounge. [guess] It has to clear the porch windows, whose heads are at y 4.5. */
const HIGH = 3.35, RAISED = 3.85;
const TOP = Y + HIGH;
/** The lounge under the raised ceiling. Its columns, rug and lamps follow [photo], its place in the room is a [guess]. */
export const LOUNGE = { x: -14.6, half: 3.55, deep: 4.0 } as const;
export const COLUMNS = [...[-18.6, -10.6, -3.6].flatMap((x) => [-4.6, 4.6].map((d) => [x, MID + d] as const)), ...[-8.2, 8.2].map((d) => [-0.62, MID + d] as const)];
/** Long tables between the columns. */
export const TABLES = [-7.1, -0.5].flatMap((x) => [-4.6, 4.6].map((d) => [x, MID + d] as const));
/** Chairs stand this far from the middle of a table. */
export const SEAT = 0.9;
/** E230 behind the bay: only looked into. The void on [plan3] ends about 8 m past the tip of the bay and 16 m either side of its middle. The height is a guess, and the outer roof sets a limit on it. */
const BEYOND = { east: 15, half: 15.5, high: 7.3 } as const;
/**
 * The third floor looks into E230 from the north, east and south. [plan3] Both pictures of [bay] look north: white front in two
 * steps, low open top, white wall above. Heights above the floor come from their proportions in the undated picture, with the
 * eye at 1.6 and the third floor at 4.4. `deep` is a [guess] cut short to stay in the box: the plan has 3 m on the east, 4 to 5 m elsewhere.
 */
const BALCONY = { deep: 1.4, under: 2.6, step: 3.5, front: 5.4, open: 6.4, floor: 4.4 } as const;
/** How far the piers stand out from the corners of the bay on the E230 side. [guess] They have to clear the wall, whose face is at 0.36. */
const PROUD = 0.62;
/** Flat sides of the bay. [guess] With twelve, the windows come out nearly as slender as in [bay]. */
const SIDES = 12;
/**
 * The third floor stops short of the bay, so the half-round is open to the timber room's full height. [plan3] draws the
 * edge as a straight line at about x 0.05, and it shows through the lattice in [bay]. Here it meets the first pier on each side.
 * The levels are a [guess] from the railing: the white front is a little taller than the rail above it. Nobody can go up.
 */
const GALLERY = { edge: CX + R * Math.sin(Math.PI / SIDES), back: -6.5, floor: Y + 4.4, curb: Y + 4.55 } as const;
/** How thick the wall of the bay is. [guess] */
const THICK = 0.36;

export const grid: GridBox = { min: [-23.5, 1, -18], cells: [78, 18, 64], step: 0.5 };

/** True over the floor of M250, `slack` metres in from its walls. */
export const inRoom = (x: number, z: number, slack = 0) =>
  x > WEST + slack && Math.abs(z - MID) < R - slack && (x < CX || Math.hypot(x - CX, z - MID) < (R - slack) * Math.cos(Math.PI / (2 * SIDES)));
export function enclosed(x: number, y: number, z: number) {
  if (y < Y) return false;
  const open = x > GALLERY.edge || (x > GALLERY.back && y > GALLERY.floor);
  if (inRoom(x, z)) return y < TOP || (open && y < Y + BEYOND.high) || (y < Y + RAISED && Math.abs(x - LOUNGE.x) < LOUNGE.half && Math.abs(z - MID) < LOUNGE.deep);
  return x > CX && x < BEYOND.east && Math.abs(z - MID) < BEYOND.half && y < Y + BEYOND.high && Math.hypot(x - CX, z - MID) > R + THICK;
}

// Colors read by eye from the photographs, not measured.
const carpet: Skin = { color: 0x6a6763, joint: [1, 0.25, 0.004, 0.37], seam: 0.75, vary: 0.34, fiber: 1.1, rough: 1 };
const wall: Skin = { color: 0xd3c4a8 };
const pale: Skin = { color: 0xeee9dc };
const panelled: Skin = { color: 0x8d5429, wood: -0.35, rough: 0.42 };
const rail: Skin = { color: 0x7a4522, wood: 0.35, rough: 0.4 };
const door: Skin = { color: 0x9a6233, wood: -0.4, rough: 0.45 };
const slab: Skin = { color: 0xc0977f, joint: [9, 1.12, 0.012], seam: 0.62, vary: 0.2, fiber: 0.25, rough: 0.9 };
const slabs: readonly Skin[] = [{ color: 0xc79c88, fiber: 0.3, rough: 0.9 }, { color: 0xb98a72, fiber: 0.3, rough: 0.9 }, { color: 0xccb097, fiber: 0.3, rough: 0.9 }];
const iron: Skin = { color: 0x1b1a19, rough: 0.55, metal: 0.4 };
const globe: Skin = { color: 0xfff4e2, glow: 1.75 };
const bronze: Skin = { color: 0x33271d, rough: 0.4, metal: 0.5 };
const tweed: Skin = { color: 0x5d7d86, fiber: 0.7, rough: 1 };
const straw: Skin = { color: 0xb69d63, fiber: 0.5, rough: 1 };
const teal: Skin = { color: 0x347580, fiber: 0.3, rough: 0.8 };
const stripes: readonly Skin[] = [{ color: 0xe5e0d2, rough: 0.9 }, { color: 0x31526b, rough: 0.9 }, { color: 0xb8a45a, rough: 0.9 }, { color: 0x4c8088, rough: 0.9 }];
const oldOak: Skin = { color: 0xa5712f, wood: 0.6, rough: 0.36 };
const chairOak: Skin = { color: 0x94602c, wood: -0.4, rough: 0.45 };
const books: readonly Skin[] = [0x5a2a26, 0x24405a, 0x2f4d3a, 0x6b5a3a, 0x3a3432, 0x7c3f2c, 0x8b8674].map((color) => ({ color, joint: [0.042, 9, 0.004] as const, seam: 0.45, vary: 0.35, rough: 0.8 }));
const farCarpet: Skin = { color: 0x5f6660, joint: [0.6, 0.2, 0.004, 0.5], seam: 0.8, vary: 0.2, fiber: 1, rough: 1 };
const timber: Skin = { color: 0x94683f, wood: 0.4, joint: [6, 0.16, 0.005], seam: 0.6, vary: 0.1, rough: 0.7 };
/** Split stone under the window seats, and their two cushion cloths. [bay] */
const ledgestone: Skin = { color: 0xb7a27c, joint: [0.31, 0.075, 0.012, 0.41], seam: 0.45, vary: 0.4, fiber: 0.5, rough: 0.95 };
const cushions: readonly Skin[] = [0xc9853f, 0x24497d, 0x24497d, 0xc9853f].map((color) => ({ color, fiber: 0.35, rough: 0.95 }));
/** The rougher wall south of the bay. [bay] */
const splitStone: Skin = { color: 0x98816f, joint: [0.42, 0.07, 0.014, 0.37], seam: 0.4, vary: 0.42, fiber: 0.6, rough: 0.95 };
const glulam: Skin = { color: 0x9b6b40, wood: 0.4, joint: [9, 0.045, 0.003], seam: 0.75, rough: 0.6 };
const deskCloth: Skin = { color: 0x6d6b70, fiber: 0.6, rough: 1 };
const paleBlue: Skin = { color: 0x7089a8, fiber: 0.35, rough: 0.95 };
const redCloth: Skin = { color: 0xa52a38, fiber: 0.35, rough: 0.95 };
const pictured: Skin = { color: 0x77736d, rough: 0.6 };
const skylight: Skin = { color: 0xf1f5ff, glow: 1.5, sky: true };
const farTeal: Skin = { color: 0x3b8696 };
const blue: Skin = { color: 0x3f7691 };
const board: Skin = { color: 0xf3f2ee, rough: 0.25 };

const onAxis = (x: number, d: number) => [x, MID + d] as const;

/** Corners of the bay from north to south. */
const corner = (i: number, r = R): Flat => {
  const a = -Math.PI / 2 + (i * Math.PI) / SIDES;
  return [CX + r * Math.cos(a), MID + r * Math.sin(a)];
};
const arc = (r = R) => Array.from({ length: SIDES + 1 }, (_, i) => corner(i, r));

function column(b: Builder, x: number, z: number) {
  const h = 0.39, w = 0.46;
  // The shaft is a lit surface, so that the lamps shade it. It stops the walker with the base below it.
  for (const s of [-1, 1] as const) {
    b.wall(pale, "x", x + s * h, s, z - h, z + h, Y + 1, TOP, [], { stop: null });
    b.wall(pale, "z", z + s * h, s, x - h, x + h, Y + 1, TOP, [], { stop: null });
  }
  const p = new Piece(b, x, Y, z);
  p.box(S.base, -w, w, 0, 0.12, -w, w, "d").box(panelled, -w + 0.02, w - 0.02, 0.12, 0.94, -w + 0.02, w - 0.02, "ud").box(rail, -w - 0.015, w + 0.015, 0.94, 1.0, -w - 0.015, w + 0.015);
  // Two raised fields on each side of the base.
  for (let k = 0; k < 4; k++) {
    const side = new Piece(b, x, Y, z, (k * Math.PI) / 2);
    for (const s of [-1, 1]) side.box(rail, s * 0.21 - 0.16, s * 0.21 + 0.16, 0.24, 0.82, w - 0.02, w - 0.002, "n");
  }
  // A plain cap where the square shaft meets the ceiling. Height is a [guess]; the 2022 picture shows square white columns.
  p.box(pale, -h - 0.03, h + 0.03, HIGH - 0.08, HIGH, -h - 0.03, h + 0.03, "d");
  b.shapes.box("wall", x - w, x + w, Y, TOP, z - w, z + w);
}

const knot = new OctahedronGeometry(0.036);
/** How many diamonds stand across a window and up it, counted in [bay]. A shelf hides the lowest ones, so the nine may be ten. */
const ACROSS = 4, ROWS = 9;
/** The first and last sides stand under and over the gallery floor. */
const split = (i: number) => i === 0 || i === SIDES - 1;

/** One side of the bay: stone with a window, iron diamonds and glass in it. It is drawn on both faces. */
function baySide(b: Builder, i: number) {
  const [[ax, az], [bx, bz]] = [corner(i), corner(i + 1)];
  const long = Math.hypot(bx - ax, bz - az);
  const u: P3 = [(bx - ax) / long, 0, (bz - az) / long], up: P3 = [0, 1, 0];
  const out: P3 = [u[2], 0, -u[0]], back: P3 = [-out[0], 0, -out[2]], left: P3 = [-u[0], 0, -u[2]];
  const at = (s: number, y: number, d: number): P3 => [ax + u[0] * s + out[0] * d, y, az + u[2] * s + out[2] * d];
  const [s0, s1, low, high] = [0.53, long - 0.53, Y + 0.5, split(i) ? TOP - 0.1 : Y + BEYOND.high - 0.7];
  const box = (a0: number, a1: number, b0: number, b1: number): Flat[] => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
  b.panel(slab, at(0, 0, 0), u, up, box(0, long, Y, split(i) ? TOP : Y + BEYOND.high), [box(s0, s1, low, high)], { stop: "wall" });
  if (split(i)) b.panel(slab, at(0, 0, 0), u, up, box(0, long, GALLERY.floor, Y + BEYOND.high));
  // Toward E230 the stone ends at the window heads. Pale and smooth above, right round the bay. [bay]
  const head = Y + BEYOND.high - 0.7;
  b.panel(slab, at(long, 0, THICK), left, up, box(-0.06, long + 0.06, Y, head), [box(long - s1, long - s0, low, high)], { density: 4 });
  b.panel(S.creamPlain, at(long, 0, THICK), left, up, box(-0.06, long + 0.06, head, Y + BEYOND.high), [], { density: 4 });
  b.panel(slab, at(s0, 0, 0), out, up, box(0, THICK, low, high));
  b.panel(slab, at(s1, 0, THICK), back, up, box(0, THICK, low, high));
  b.panel(S.cream, at(0, low, 0), u, out, box(s0, s1, 0, THICK));
  // Short windows under the gallery show a pale head from M250. Tall windows run into the ceiling. [bay]
  b.panel(split(i) ? S.cream : slab, at(0, high, THICK), u, back, box(s0, s1, 0, THICK));
  // Diamonds stand upright, with a knot where two bars cross. [bay] Short windows keep the size of the tall ones, as near as whole diamonds allow.
  const size = (BEYOND.high - 1.2) / ROWS, rows = Math.round((high - low) / size);
  const wide = (s1 - s0) / ACROSS, tall = (high - low) / rows, mid = THICK / 2;
  for (const way of [-1, 1])
    for (let k = 1 - rows; k < ACROSS; k++) {
      const s = (v: number) => (way > 0 ? s0 + k * wide + v * wide : s1 - k * wide - v * wide);
      // `v` counts diamonds from the sill. Keep the piece that lies in the window.
      const from = Math.max(0, -k), to = Math.min(rows, ACROSS - k);
      tube(b, iron, [at(s(from), low + from * tall, mid + way * 0.012), at(s(to), low + to * tall, mid + way * 0.012)], 0.019, 4);
    }
  for (let v = 0.5; v < rows; v += 0.5)
    for (let k = v % 1 || 1; k < ACROSS; k++) b.add(iron, knot, new Matrix4().setPosition(...at(s0 + k * wide, low + v * tall, mid)));
  for (const [p, q] of [[[s0, low], [s1, low]], [[s1, low], [s1, high]], [[s1, high], [s0, high]], [[s0, high], [s0, low]]] as const) tube(b, iron, [at(p[0], p[1], mid), at(q[0], q[1], mid)], 0.04, 4);
  const pane = [at(s0, low, mid), at(s1, low, mid), at(s1, high, mid), at(s0, high, mid)];
  b.face(S.glass, pane, "glass");
  b.shapes.face("wall", pane);
}

/** Tall flat piers of pink and buff slabs between the windows. [bay] The two at the ends show on the E230 side only. */
function pier(b: Builder, i: number) {
  const ends = i === 0 || i === SIDES, inner = ends ? THICK - 0.04 : -0.17;
  const [x, z] = corner(i), a = -Math.PI / 2 + (i * Math.PI) / SIDES;
  const p = new Piece(b, x, Y, z, Math.PI / 2 - a);
  // Courses of about 1.3 m. Every second one is a wide slab between two narrow strips, under a stepped cap. [bay]
  const cuts = [0, 1.25, 2.55, 3.85, 5.15, 6.4];
  for (let k = 1; k < cuts.length; k++) {
    const [y0, y1] = [cuts[k - 1] + (k > 1 ? 0.012 : 0), cuts[k]], skin = slabs[(i * 2 + k) % 3];
    if (k % 2) p.box(skin, -0.5, 0.5, y0, y1, inner, PROUD, k > 1 ? "" : "d");
    else for (const [x0, x1, tone] of [[-0.5, -0.37, slabs[2]], [-0.358, 0.358, skin], [0.37, 0.5, slabs[2]]] as const) p.box(tone, x0, x1, y0, y1, inner, PROUD);
  }
  p.box(S.cream, -0.49, 0.49, 1.2, 6.45, inner + 0.01, PROUD - 0.02);
  for (const [k, out] of [0.03, 0.08, 0.13].entries()) p.box(S.creamPlain, -0.5 - out, 0.5 + out, 6.4 + k * 0.09, 6.49 + k * 0.09, ends ? inner : inner - out, PROUD + out);
  if (!ends) p.block(-0.5, 0.5, -0.17, 0.2, HIGH);
}

/** The open half-round: the gallery's edge, what shows above it, and the ceiling. Finishes upstairs are a [guess]. */
function gallery(b: Builder) {
  const { edge, back, floor, curb } = GALLERY, top = Y + BEYOND.high;
  const [n, s] = [corner(1)[1], corner(SIDES - 1)[1]];
  const upstairs: Flat[] = [[back, SOUTH], [back, NORTH], corner(0), corner(1), corner(SIDES - 1), corner(SIDES)];
  b.panel(farCarpet, [0, floor, 0], [1, 0, 0], [0, 0, -1], upstairs.map(([x, z]) => [x, -z] as const), [], { density: 3 });
  b.panel(pale, [0, top, 0], [1, 0, 0], [0, 0, 1], [[back, SOUTH], [back, NORTH], ...arc()], [], { density: 3 });
  b.wall(wall, "x", back, 1, NORTH, SOUTH, floor, top, [], { stop: null, density: 4 });
  b.wall(wall, "z", NORTH, 1, back, CX, floor, top, [], { stop: null, density: 4 });
  b.wall(wall, "z", SOUTH, -1, back, CX, floor, top, [], { stop: null, density: 4 });
  // A plain white front, then pale balusters under a wooden rail. [bay]
  b.wall(pale, "x", edge, 1, n, s, TOP, curb, [], { stop: "lid" });
  b.box(pale, edge - 0.14, edge, floor, curb, n, s, { skip: "ednsu" });
  b.box(pale, edge - 0.14, edge, curb, curb + 0.02, n, s, { skip: "dns" });
  railing(b, { line: [[edge - 0.07, curb, n], [edge - 0.07, curb, s]], high: 1, post: S.frameCream, cap: rail, every: 2, bars: 0.13, capSize: [0.07, 0.05] });
  // The camera stays below the gallery floor. Nothing is drawn here.
  b.shapes.face("lid", arc().slice(1, -1).map(([x, z]): P3 => [x, floor, z]));
  // Drum lights like those of E230, so that the tall windows are lit. Number and place are a [guess].
  for (const [x, d] of [[2.2, -6.4], [2.2, 0], [2.2, 6.4], [5, -3.3], [5, 3.3]] as const) drumLight(b, x, MID + d);
  for (const d of [-6.5, 0, 6.5]) strip(b, S.tube, -3.4, top, MID + d, 2.3, "z", 3);
}

/** A black drum hung under the timber. [bay] */
function drumLight(b: Builder, x: number, z: number, power = 10) {
  const low = BEYOND.high - 1.75;
  new Piece(b, x, Y, z).drum(iron, 0, 0, low, low + 0.7, 0.2, 20).drum(iron, 0, 0, low + 0.7, BEYOND.high, 0.01, 6);
  downlight(b, S.bulb, iron, x, Y + low, z, power, 0.17);
}

/** Seats along the foot of the windows on the E230 side: split stone, a pale ledge, and a cushion in each window. [bay] Sizes are a [guess]. */
function windowSeat(b: Builder, i: number) {
  const inner = R + THICK / Math.cos(Math.PI / (2 * SIDES)), outer = inner + 0.66;
  const [a, c] = [corner(i, 1), corner(i + 1, 1)];
  const block = (skin: Skin, f0: number, f1: number, r0: number, r1: number, y0: number, y1: number) => {
    const at = (f: number, r: number, y: number): P3 => [CX + r * (a[0] - CX + (c[0] - a[0]) * f), Y + y, MID + r * (a[1] - MID + (c[1] - a[1]) * f)];
    b.face(skin, [at(f1, r1, y0), at(f0, r1, y0), at(f0, r1, y1), at(f1, r1, y1)]);
    b.face(skin, [at(f0, r0, y1), at(f1, r0, y1), at(f1, r1, y1), at(f0, r1, y1)]);
    if (f0 > 0) b.face(skin, [at(f0, r1, y0), at(f0, r0, y0), at(f0, r0, y1), at(f0, r1, y1)]);
    if (f1 < 1) b.face(skin, [at(f1, r0, y0), at(f1, r1, y0), at(f1, r1, y1), at(f1, r0, y1)]);
  };
  block(ledgestone, 0, 1, inner, outer - 0.04, 0, 0.4);
  block(S.creamPlain, 0, 1, inner, outer, 0.4, 0.48);
  block(cushions[i % 4], 0.2, 0.8, inner + 0.01, outer - 0.06, 0.48, 0.58);
}

/** Pale stone ledge under each bay window on the M250 side. The sill line is in [bay]; the depth is a [guess] kept thin so the wall still stops the walker. */
function bayLedge(b: Builder, i: number) {
  const inner = R - 0.12, outer = R + 0.01;
  const a = corner(i), c = corner(i + 1);
  const point = (f: number, r: number, y: number): P3 => [
    CX + (r / R) * (a[0] - CX + (c[0] - a[0]) * f), Y + y,
    MID + (r / R) * (a[1] - MID + (c[1] - a[1]) * f),
  ];
  const face = (skin: Skin, y0: number, y1: number, top = false) => {
    const left = point(0.08, inner, y1), right = point(0.92, inner, y1);
    const backLeft = point(0.08, outer, y1), backRight = point(0.92, outer, y1);
    b.face(skin, [point(0.08, inner, y0), point(0.92, inner, y0), right, left]);
    b.face(skin, [point(0.08, outer, y0), point(0.08, inner, y0), left, backLeft]);
    b.face(skin, [point(0.92, inner, y0), point(0.92, outer, y0), backRight, right]);
    if (top) b.face(skin, [left, right, backRight, backLeft]);
  };
  face(slab, 0.42, 0.48);
  face(S.cream, 0.48, 0.52, true);
}

const ball = new SphereGeometry(1, 28, 18);
/** An opal globe on a rod with bronze caps. The middle one is larger, in a ring held by three chains. [photo] */
function lamp(b: Builder, x: number, z: number, r: number, ringed = false) {
  const ceiling = Y + RAISED, y = ceiling - 0.55 - r;
  const p = new Piece(b, x, 0, z);
  b.add(globe, ball, new Matrix4().makeScale(r, r, r).setPosition(x, y, z));
  p.drum(bronze, 0, 0, ceiling - 0.05, ceiling, 0.09).drum(bronze, 0, 0, y + r, ceiling, 0.012, 8).drum(bronze, 0, 0, y + r - 0.02, y + r + 0.05, 0.085).drum(bronze, 0, 0, y - r - 0.03, y - r + 0.02, 0.07).drum(bronze, 0, 0, y - r - 0.09, y - r - 0.03, 0.022, 10);
  if (ringed) {
    const ring = Array.from({ length: 25 }, (_, i): P3 => [Math.cos((i * Math.PI) / 12) * (r + 0.04), y + 0.03, Math.sin((i * Math.PI) / 12) * (r + 0.04)]);
    p.tube(bronze, ring, 0.013);
    for (const k of [0, 8, 16]) p.tube(bronze, [ring[k], [0, ceiling - 0.2, 0]], 0.007, 4);
  }
  // A globe shines all round. The baker knows flat lamps, so it gets one down and one up.
  const s = r * 1.6;
  b.lamp(globe, [x, y - r - 0.1, z], [s, 0, 0], [0, 0, s], ringed ? 3.8 : 2.7, [1, 0.93, 0.83], false);
  b.lamp(globe, [x, y + r + 0.03, z], [s, 0, 0], [0, 0, -s], 0.6, [1, 0.93, 0.83], false);
}

/** A high-backed tub chair on a black sled. Seats face -z. [photo] */
function tub(p: Piece, outer: Skin, inner: Skin) {
  p.box(inner, -0.29, 0.29, 0.3, 0.43, -0.32, 0.22);
  const back = (lift: number, skin: Skin, grow: number) =>
    p.sheet(skin, [[0.3, 0.3], [0.55, 0.33], [0.78, 0.37], [0.96, 0.42]].map(([y, z], k) =>
      [-1, -0.72, 0, 0.72, 1].map((s): P3 => [s * (0.33 + grow), y + (Math.abs(s) === 1 ? -0.1 * k : 0) + lift, Math.abs(s) === 1 ? -0.16 + 0.05 * k : z - 0.04 * s * s + grow])), 0.045);
  back(0, inner, -0.03);
  back(-0.01, outer, 0.02);
  for (const s of [-1, 1]) p.tube(S.frameBlack, [[s * 0.25, 0.3, -0.24], [s * 0.29, 0.012, -0.31], [s * 0.29, 0.012, 0.33], [s * 0.25, 0.3, 0.22]], 0.011, 5);
  p.block(-0.35, 0.35, -0.34, 0.42);
}

/** The library's old wooden armchair. [bay] */
function armchair(p: Piece) {
  p.box(chairOak, -0.23, 0.23, 0.42, 0.455, -0.23, 0.21);
  for (const s of [-1, 1]) {
    p.box(chairOak, s * 0.24 - 0.022, s * 0.24 + 0.022, 0, 0.66, -0.22, -0.175, "d").box(chairOak, s * 0.22 - 0.022, s * 0.22 + 0.022, 0, 0.88, 0.2, 0.245, "d");
    p.box(chairOak, s * 0.25 - 0.035, s * 0.25 + 0.035, 0.655, 0.685, -0.24, 0.22);
  }
  for (const y of [0.52, 0.8]) p.box(chairOak, -0.2, 0.2, y, y + 0.07, 0.21, 0.238);
  for (let k = -2; k <= 2; k++) p.box(chairOak, k * 0.075 - 0.02, k * 0.075 + 0.02, 0.59, 0.8, 0.217, 0.231, "ud");
  p.block(-0.27, 0.27, -0.24, 0.25);
}

function longTable(p: Piece, wide = 2.6, deep = 1.1) {
  const [w, d] = [wide / 2, deep / 2];
  p.box(oldOak, -w, w, 0.7, 0.76, -d, d).box(rail, -w + 0.1, w - 0.1, 0.6, 0.7, -d + 0.1, d - 0.1, "u");
  for (const s of [-1, 1]) p.box(rail, s * (w - 0.3) - 0.09, s * (w - 0.3) + 0.09, 0.08, 0.6, -d + 0.2, d - 0.2, "ud").box(rail, s * (w - 0.3) - 0.14, s * (w - 0.3) + 0.14, 0, 0.08, -d + 0.1, d - 0.1, "d");
  p.block(-w, w, -d, d);
}

/** A high table with a wood top, black slab ends and a foot rail. Type from [photo]; sizes stay as they were. */
function highTable(p: Piece) {
  p.box(oldOak, -0.42, 0.42, 1.0, 1.05, -0.95, 0.95).box(rail, -0.4, 0.4, 0.96, 1.0, -0.93, 0.93, "u");
  for (const e of [-1, 1]) {
    p.box(S.frameBlack, -0.3, 0.3, 0.04, 0.96, e * 0.8 - 0.03, e * 0.8 + 0.03, "d");
    p.box(S.frameBlack, -0.34, 0.34, 0, 0.04, e * 0.84 - 0.05, e * 0.84 + 0.05, "d");
  }
  p.box(S.frameBlack, -0.28, 0.28, 0.18, 0.22, -0.78, 0.78, "we");
  p.block(-0.42, 0.42, -0.95, 0.95);
}

/** A wooden bookcase with books facing -z. `rows` shelves, each 0.33 high. */
function bookcase(p: Piece, wide: number, rows: number, seed: number, top: Skin = board) {
  const w = wide / 2, high = 0.1 + rows * 0.34;
  p.box(panelled, -w, -w + 0.03, 0, high, -0.16, 0.16, "d").box(panelled, w - 0.03, w, 0, high, -0.16, 0.16, "d").box(rail, -w + 0.03, w - 0.03, 0, high, 0.13, 0.16, "dwe").box(top, -w - 0.01, w + 0.01, high, high + 0.03, -0.17, 0.17);
  for (let r = 0; r < rows; r++) {
    const y = 0.1 + r * 0.34;
    p.box(rail, -w + 0.03, w - 0.03, y - 0.025, y, -0.155, 0.13, "we");
    for (let x = -w + 0.05, k = 0; x < w - 0.2; k++) {
      const n = Math.abs(Math.sin(seed * 12.9 + r * 7.3 + k * 4.1)), run = Math.min(w - 0.05 - x, 0.22 + n * 0.4);
      if (n > 0.12) p.box(books[Math.floor(n * 997) % books.length], x, x + run, y, y + 0.2 + 0.08 * ((n * 31) % 1), -0.12 + 0.02 * ((n * 17) % 1), 0.12, "sd");
      x += run + (n > 0.8 ? 0.1 : 0.006);
    }
  }
  p.block(-w, w, -0.17, 0.17);
}

/** A rug in the colors of the real one. The pattern is our own: leaves and broken lattice in a border. */
function rug(ctx: CanvasRenderingContext2D, wide: number, high: number) {
  const m = wide / 72;
  const fill = (color: string, x: number, y: number, w: number, h: number) => ((ctx.fillStyle = color), ctx.fillRect(x, y, w, h));
  fill("#3a3733", 0, 0, wide, high);
  ctx.strokeStyle = "#7d745f";
  ctx.lineWidth = m * 0.16;
  for (let y = 0; y < high; y += m * 1.4) for (let x = 0; x < wide; x += m * 1.4) {
    const turn = (Math.round(x / m / 1.4) + Math.round(y / m / 1.4)) % 2;
    for (let k = 1; k < 4; k++) {
      ctx.beginPath();
      if (turn) ctx.moveTo(x + k * 0.35 * m, y), ctx.lineTo(x + k * 0.35 * m, y + 1.4 * m);
      else ctx.moveTo(x, y + k * 0.35 * m), ctx.lineTo(x + 1.4 * m, y + k * 0.35 * m);
      ctx.stroke();
    }
  }
  const e = m * 6;
  fill("#a98d62", e, e, wide - 2 * e, high - 2 * e);
  let s = 41;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  ctx.save();
  ctx.beginPath();
  ctx.rect(e, e, wide - 2 * e, high - 2 * e);
  ctx.clip();
  const cell = m * 5;
  for (let y = e; y < high - e; y += cell)
    for (let x = e; x < wide - e; x += cell) {
      const [cx, cy] = [x + cell / 2, y + cell / 2];
      fill(["#d8c9a6", "#b99b6d", "#26221f", "#cdbb95"][Math.floor(random() * 4)], x + m * 0.2, y + m * 0.2, cell - m * 0.4, cell - m * 0.4);
      const ink = ["#26221f", "#e4d9bd", "#8c6f48"];
      for (let k = 0; k < 9; k++) {
        ctx.fillStyle = ink[Math.floor(random() * 3)];
        ctx.beginPath();
        const a = (k * Math.PI) / 4 + random() * 0.5, far = random() * cell * 0.4;
        ctx.ellipse(cx + Math.cos(a) * far, cy + Math.sin(a) * far, cell * (0.1 + random() * 0.12), cell * (0.03 + random() * 0.05), a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = ink[Math.floor(random() * 2)];
      ctx.lineWidth = m * 0.22;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * (0.18 + random() * 0.2), random() * 6, 3 + random() * 6);
      ctx.stroke();
    }
  ctx.restore();
  ctx.strokeStyle = "#1f1c1a";
  ctx.lineWidth = m * 0.5;
  ctx.strokeRect(e, e, wide - 2 * e, high - 2 * e);
}

/** The west wall with its door and the porch windows, and the doorway out to the porch. */
function entrance(b: Builder) {
  const { half, high } = DOOR;
  const windows = [-7.9, -2.66, 2.66, 7.9].map((d): Hole => [MID + d - 0.65, MID + d + 0.65, 2.55, 4.5]);
  b.wall(wall, "x", WEST, 1, NORTH, SOUTH, Y, TOP, [[MID - half, MID + half, Y, Y + high], ...windows]);
  for (const hole of windows) {
    b.reveal(pale, "x", WEST - 0.19, WEST, hole);
    const [from, to, low, top] = hole;
    glazing(b, { frame: iron, glass: S.glass, axis: "x", at: WEST - 0.12, from, to, low, high: top, cuts: [(from + to) / 2], bars: [0.25, 0.5, 0.75].map((t) => low + (top - low) * t), size: 0.04, deep: 0.04 });
    b.box(rail, WEST - 0.02, WEST + 0.09, low - 0.05, low, from - 0.08, to + 0.08);
    // Shaded daylight from under the porch.
    b.lamp(S.brightPane, [WEST - 0.1, (low + top) / 2, (from + to) / 2], [0, 0, -1.2], [0, 1.8, 0], 1.2, [0.86, 0.94, 1], false);
  }
  // The floor runs through the doorway and a little way out over the paving, at the same height.
  b.shapes.face("floor", [[-24.3, Y, MID - 1.3], [WEST, Y, MID - 1.3], [WEST, Y, MID + 1.3], [-24.3, Y, MID + 1.3]]);
  b.floor(S.mat, -23, WEST, MID - half, MID + half, Y);
  for (const s of [-1, 1]) {
    // Jamb and limestone frame of the outer door, as deep as they are drawn. They meet the wall that stops people in the porch.
    const [z0, z1] = [MID + s * half, MID + s * 1.42];
    b.shapes.box("wall", -23.26, WEST, Y - 0.4, TOP, z0, z1);
    b.box(iron, -22.57, WEST + 0.03, Y, Y + high + 0.05, Math.min(z0, MID + s * (half + 0.07)), Math.max(z0, MID + s * (half + 0.07)));
  }
  b.shapes.box("wall", -23.26, WEST, Y + high, TOP, MID - half, MID + half);
  b.box(iron, -22.57, WEST + 0.03, Y + high, Y + high + 0.07, MID - half - 0.07, MID + half + 0.07);
  b.box(S.mat, WEST, WEST + 2.1, Y, Y + 0.012, MID - 1.2, MID + 1.2, { skip: "d" });
  exitSign(b, WEST + 0.09, Y + 2.62, MID, "x");
  skirting(b, "x", WEST, 1, NORTH, MID - half - 0.08, Y, rail, 0.18);
  skirting(b, "x", WEST, 1, MID + half + 0.08, SOUTH, Y, rail, 0.18);
  // Book returns, south of the door. [plan]
  for (const z of [6.75, 7.55]) {
    b.box(S.steel, WEST, WEST + 0.05, Y + 0.45, Y + 1.35, z - 0.33, z + 0.33);
    b.box(S.dark, WEST + 0.05, WEST + 0.056, Y + 1.0, Y + 1.12, z - 0.25, z + 0.25);
  }
  plate(b, "x", WEST, 1, 7.15, Y + 1.62, ["BOOK RETURN"], 1.1, 0.2, { back: "#24485c" });
}

/** The straight north and south walls: doors, lift, security office and study rooms. [plan] */
function sideWalls(b: Builder) {
  b.wall(wall, "z", NORTH, 1, WEST, CX, Y, TOP);
  skirting(b, "z", NORTH, 1, WEST, CX, Y, S.base, 0.14);
  for (const [at, face] of [[NORTH, 1], [SOUTH, -1]] as const) for (const s of [-1, 1]) shutDoor(b, "z", at, face, -20.55 + s * 0.47, Y, undefined, { wide: 0.9, skin: door, frame: bronze });
  plate(b, "z", NORTH, 1, -20.55, Y + 2.5, ["NORTH STAIR"], 1.3, 0.2, { back: "#24485c" });
  plate(b, "z", SOUTH, -1, -20.55, Y + 2.5, ["SOUTH STAIR"], 1.3, 0.2, { back: "#24485c" });
  // Lift.
  b.box(S.steel, -16.95, -15.05, Y, Y + 2.3, NORTH, NORTH + 0.05, { skip: "nd" });
  for (const s of [-1, 1]) b.box(S.edge, -16 + (s < 0 ? -0.78 : 0.006), -16 + (s < 0 ? -0.006 : 0.78), Y + 0.02, Y + 2.15, NORTH + 0.05, NORTH + 0.06);
  b.box(S.steel, -14.85, -14.7, Y + 1.0, Y + 1.25, NORTH, NORTH + 0.02);
  plate(b, "z", NORTH, 1, -16, Y + 2.5, ["ELEVATOR"], 1.0, 0.2, { back: "#24485c" });
  // Security, M298.
  shutDoor(b, "z", NORTH, 1, -8.8, Y, "M298", { skin: door, frame: bronze, lite: "narrow" });
  plate(b, "z", NORTH, 1, -8.8, Y + 2.42, ["SECURITY   ·   LOST & FOUND"], 1.7, 0.2, { back: "#24485c" });
  // Printer.
  const print = new Piece(b, -6.75, Y, NORTH + 0.42, Math.PI);
  print.box(S.cabinet, -0.32, 0.32, 0, 0.95, -0.3, 0.3, "d").box(S.bin, -0.32, 0.32, 0.95, 1.12, -0.3, 0.3).box(S.screen, -0.12, 0.18, 1.12, 1.3, 0.05, 0.08).block(-0.32, 0.32, -0.3, 0.3);
  bookcase(new Piece(b, -12.2, Y, NORTH + 0.19, Math.PI), 3.0, 3, 3);
  bookcase(new Piece(b, -4.5, Y, NORTH + 0.19, Math.PI), 2.4, 3, 8);

  // Study rooms E, D and C behind glass.
  const front = 6.45, cuts = [-18.1, -15.6, -13.1, -9.3], glassTop = Y + 2.55;
  b.wall(wall, "z", SOUTH, -1, WEST, cuts[0], Y, TOP);
  b.wall(blue, "z", SOUTH, -1, cuts[0], cuts[3], Y, TOP);
  b.wall(wall, "z", SOUTH, -1, cuts[3], CX, Y, TOP);
  skirting(b, "z", SOUTH, -1, cuts[3], CX, Y, S.base, 0.14);
  b.wall(wall, "z", front, -1, cuts[0], cuts[3], glassTop, TOP);
  b.wall(wall, "z", front + 0.08, 1, cuts[0], cuts[3], glassTop, TOP);
  cuts.forEach((x, i) => {
    b.wall(wall, "x", x - 0.05, -1, front, SOUTH, Y, TOP);
    b.wall(wall, "x", x + 0.05, 1, front, SOUTH, Y, TOP);
    b.box(iron, x - 0.055, x + 0.055, Y, TOP, front - 0.02, front + 0.02);
    if (!i) return;
    const from = cuts[i - 1] + 0.05, to = x - 0.05, mid = (from + to) / 2;
    glazing(b, { frame: iron, glass: S.glass, axis: "z", at: front, from, to, low: Y, high: glassTop, cuts: [from + 1.0], bars: [Y + 2.15], size: 0.06, deep: 0.08 });
    b.box(S.steel, from + 0.86, from + 0.89, Y + 0.85, Y + 1.25, front - 0.09, front - 0.06);
    plate(b, "z", front - 0.05, -1, from + 1.0 + 0.36, Y + 1.62, ["M250" + "EDC"[i - 1]], 0.46, 0.2, { back: "#24485c" });
    b.box(board, mid - 0.7, mid + 0.7, Y + 1.0, Y + 1.95, SOUTH - 0.03, SOUTH, { skip: "s" });
    const t = new Piece(b, mid + 0.2, Y, 7.75);
    t.box(S.tableTop, -0.6, 0.6, 0.71, 0.74, -0.4, 0.4).drum(S.frameBlack, 0, 0, 0, 0.71, 0.05);
    strip(b, S.tube, mid, TOP, 7.6, 1.3, "x", 1.9);
  });
}

function bay(b: Builder) {
  for (let i = 0; i < SIDES; i++) baySide(b, i);
  for (let i = 0; i <= SIDES; i++) pier(b, i);
  for (let i = 0; i < SIDES; i++) bayLedge(b, i);
}

function lounge(b: Builder) {
  const { x, half, deep } = LOUNGE;
  // Raised ceiling with a white cove. [photo]
  b.ceiling(pale, x - half, x + half, MID - deep, MID + deep, Y + RAISED);
  for (const s of [-1, 1] as const) {
    b.wall(pale, "x", x + s * half, s === 1 ? -1 : 1, MID - deep, MID + deep, TOP, Y + RAISED);
    b.wall(pale, "z", MID + s * deep, s === 1 ? -1 : 1, x - half, x + half, TOP, Y + RAISED);
    b.box(S.frameWhite, x + s * half - 0.06, x + s * half + 0.06, TOP + 0.06, TOP + 0.16, MID - deep, MID + deep);
    b.box(S.frameWhite, x - half, x + half, TOP + 0.06, TOP + 0.16, MID + s * deep - 0.06, MID + s * deep + 0.06);
  }
  b.picture(S.ink, [x, Y + 0.006, MID], [7.2, 0, 0], [0, 0, -7.6], 120, rug);
  lamp(b, x, MID, 0.42, true);
  for (const s of [-1, 1]) for (const t of [-1, 1]) lamp(b, x + s * 2.35, MID + t * 2.6, 0.31);
  for (const s of [-1, 1]) for (const t of [-1, 0, 1]) downlight(b, S.bulb, S.frameWhite, x + s * 2.9, Y + RAISED, MID + t * 3.3, 0.9);
  // A striped drum in the middle, chairs round it, and room to walk past on both sides.
  const middle = new Piece(b, x, Y, MID);
  for (let k = 0; k < 7; k++) middle.drum(stripes[k % 4], 0, 0, 0.04 + k * 0.055, 0.095 + k * 0.055, 0.6, 36);
  middle.drum(stripes[0], 0, 0, 0.42, 0.44, 0.59, 36).box(S.bin, -0.18, 0.14, 0.44, 0.455, -0.2, 0.02).block(-0.5, 0.5, -0.5, 0.5);
  for (const [i, deg] of [38, 90, 142, 218, 270, 322].entries()) {
    const a = (deg * Math.PI) / 180, r = 1.68;
    tub(new Piece(b, x + Math.cos(a) * r, Y, MID + Math.sin(a) * r, Math.PI / 2 - a), tweed, i % 2 ? straw : tweed);
  }
  for (const s of [-1, 1]) roundTable(new Piece(b, x + s * 1.75, Y, MID), S.tableTop, S.frameBlack, 0.22, 0.6);
}

function study(b: Builder) {
  for (const [i, [x, z]] of TABLES.entries()) {
    const t = new Piece(b, x, Y, z);
    longTable(t);
    for (const side of [-1, 1]) for (const d of [-0.72, 0.72]) armchair(new Piece(b, x + d, Y, z + side * SEAT, side > 0 ? 0 : Math.PI));
    // Laptops, paper and closed books.
    for (const [d, s] of i % 2 ? [[-0.72, 1], [0.72, -1]] : [[0.72, 1], [-0.72, -1]]) {
      t.box(S.edge, d - 0.16, d + 0.16, 0.76, 0.774, s * 0.2 - 0.11, s * 0.2 + 0.11, "d");
      t.box(S.screen, d - 0.16, d + 0.16, 0.774, 0.98, s * 0.09 - 0.006, s * 0.09 + 0.006);
      t.box(S.white, d + 0.24, d + 0.45, 0.76, 0.764, s * 0.3 - 0.14, s * 0.3 + 0.14, "d");
      t.box(books[(i + (d > 0 ? 2 : 4)) % 7], d - 0.44, d - 0.24, 0.76, 0.8, s * 0.32 - 0.13, s * 0.32 + 0.13, "d");
    }
  }
  // High tables beside the columns. [photo]
  for (const s of [-1, 1]) {
    const [x, z] = onAxis(-10.6, s * 6.55);
    highTable(new Piece(b, x, Y, z));
    for (const side of [-1, 1]) for (const d of [-0.45, 0.45]) {
      const seat = new Piece(b, x + side * 0.68, Y, z + d, (side * Math.PI) / 2);
      stool(seat, tweed, S.frameBlack, S.frameBlack, 0.7);
      seat.block(-0.2, 0.2, -0.2, 0.22);
    }
  }
  // Easy chairs that look out through the bay.
  for (const [deg, r] of [[-58, 8.6], [-40, 8.7], [40, 8.7], [58, 8.6]] as const) {
    const a = (deg * Math.PI) / 180;
    tub(new Piece(b, CX + r * Math.cos(a), Y, MID + r * Math.sin(a), Math.PI / 2 - a + Math.PI), tweed, straw);
  }
  for (const s of [-1, 1]) {
    const a = (s * 49 * Math.PI) / 180;
    roundTable(new Piece(b, CX + 8.75 * Math.cos(a), Y, MID + 8.75 * Math.sin(a)), S.tableTop, S.frameBlack, 0.22, 0.6);
    const pot = new Piece(b, -20.9, Y, MID + s * 3.6);
    plant(pot, S.leaf, S.pot, S.soil, 1.5, 0.45, 0.46, 30 + s);
    pot.block(-0.24, 0.24, -0.24, 0.24);
  }
  // Where to go, on a stand beside the way in. The words are ours. [photo] shows a sign like it.
  const stand = new Piece(b, -19.7, Y, MID - 2.25, -Math.PI / 2);
  stand.box(S.frameBlack, -0.5, 0.5, 0.75, 1.75, -0.02, 0.02).box(S.frameBlack, -0.02, 0.02, 0.02, 0.75, -0.02, 0.02).box(S.frameBlack, -0.35, 0.35, 0, 0.03, -0.22, 0.22, "d").block(-0.5, 0.5, -0.12, 0.12);
  plate(b, "x", -19.722, -1, MID - 2.25, Y + 1.25, ["What are you looking for?", "Study tables   ↑", "Group study rooms   →", "←   Elevator, security"], 0.94, 0.94, { back: "#1d2b36", size: 0.44 }, 240);
  // Self checkout, north of the lounge. [plan]
  const kiosk = new Piece(b, -14.0, Y, MID - 7.4);
  kiosk.box(S.cabinet, -0.35, 0.35, 0, 0.92, -0.25, 0.25, "d").box(S.tableTop, -0.4, 0.4, 0.92, 0.95, -0.3, 0.3).box(S.screen, -0.2, 0.2, 1.02, 1.32, 0.1, 0.13).box(S.steel, -0.03, 0.03, 0.95, 1.02, 0.08, 0.14).block(-0.4, 0.4, -0.3, 0.3);
  plate(b, "z", MID - 7.4 + 0.25, 1, -14.0, Y + 0.6, ["SELF CHECKOUT"], 0.62, 0.14, { back: "#24485c" });

  // Long lights under the ceiling of the study area, square ones near the walls.
  const line = (x: number, z: number) => {
    const y = TOP - 0.42;
    b.box(S.frameWhite, x - 1.2, x + 1.2, y, y + 0.07, z - 0.06, z + 0.06);
    for (const d of [-0.9, 0.9]) b.box(S.edge, x + d - 0.004, x + d + 0.004, y + 0.07, TOP, z - 0.004, z + 0.004, { skip: "ud" });
    strip(b, S.tube, x, y, z, 2.3, "x", 3.1);
    b.lamp(S.tube, [x, y + 0.08, z], [2.3, 0, 0], [0, 0, -0.09], 1, [1, 0.95, 0.87], false);
  };
  for (const x of [-7.1, -1.45]) for (const d of [-7.1, -2.6, 2.6, 7.1]) line(x, MID + d);
  for (const [x, d] of [[-20.4, -8], [-20.4, -3.6], [-20.4, 0], [-20.4, 3.6], [-20.4, 8], [-15.8, -7.6], [-12.4, -7.6], [-15.8, 6.4], [-12.4, 6.4]] as const) {
    diffuser(b, x, TOP, MID + d);
    strip(b, S.cool, x, TOP - 0.02, MID + d, 0.5, "x", 6, 0.5);
  }
}

/** One side of the third floor over E230. `from` and `to` bound its slab, the front runs from `from` to `end`. */
function balcony(b: Builder, axis: "x" | "z", back: number, face: 1 | -1, from: number, to: number, end = to) {
  const { deep, under, step, front, open, floor } = BALCONY, edge = back + face * deep;
  const flat = (skin: Skin, y: number, way: 1 | -1) => {
    const [a, c] = [Math.min(back, edge), Math.max(back, edge)];
    const [x0, x1, z0, z1] = axis === "z" ? [from, to, a, c] : [a, c, from, to];
    b.panel(skin, [0, Y + y, 0], [1, 0, 0], [0, 0, -way], [[x0, -way * z0], [x1, -way * z0], [x1, -way * z1], [x0, -way * z1]], [], { density: 3 });
  };
  const plain = (skin: Skin, at: number, y0: number, y1: number, first = from, last = end) => b.wall(skin, axis, at, face, first, last, Y + y0, Y + y1, [], { stop: null, density: 4 });
  flat(pale, under, -1);
  flat(farCarpet, floor, 1);
  flat(pale, open, -1);
  // The sides meet in the corners: the east wall runs on behind the others, and the lower bands reach each other.
  const past = axis === "x" ? 0.12 : 0;
  plain(wall, back, floor, open, axis === "x" ? from - deep : from, axis === "x" ? to + deep : to);
  // The upper part of the front hangs a little out over the lower. [bay]
  plain(pale, edge - face * 0.12, under, step, from - past, end + 0.12);
  plain(pale, edge, step, front);
  plain(pale, edge, open, BEYOND.high);
  const lip = (skin: Skin, y0: number, y1: number, in0: number, in1: number) => {
    const [a, c] = [edge - face * in0, edge - face * in1].sort((p, q) => p - q);
    if (axis === "z") b.box(skin, from, end, Y + y0, Y + y1, a, c);
    else b.box(skin, a, c, Y + y0, Y + y1, from, end);
  };
  lip(pale, step - 0.01, step, 0, 0.13);
  lip(rail, front, front + 0.035, -0.02, 0.14);
}

/** The north side of E230, which both pictures of [bay] look at. Places along it are read from them, good to about 1 m. */
function northSide(b: Builder) {
  const { east, half } = BEYOND, back = MID - half, edge = back + BALCONY.deep, top = Y + BALCONY.under;
  // Double doors in a pale stretch, then a teal wall with two openings, then a pale end.
  const teal = 4, end = 13.55, openings = [[6.3, 7.25], [7.4, 8.35]].map(([a, c]): Hole => [a, c, Y, Y + 2.1]);
  b.wall(wall, "z", back, 1, CX, teal, Y, top, [], { stop: null });
  b.wall(farTeal, "z", back, 1, teal, end, Y, top, openings, { stop: null });
  b.wall(wall, "z", back, 1, end, east, Y, top, [], { stop: null });
  for (const s of [-1, 1]) shutDoor(b, "z", back, 1, 2.7 + s * 0.32, Y, undefined, { wide: 0.62, skin: door, frame: bronze });
  // Stairs show through the openings in 2015. Only a shallow recess is drawn, because no picture shows how they run.
  for (const hole of openings) {
    b.reveal(wall, "z", back - 0.45, back, hole, false);
    b.wall(wall, "z", back - 0.45, 1, hole[0], hole[1], Y, hole[3], [], { stop: null });
    b.floor(farCarpet, hole[0], hole[1], back - 0.45, back, Y);
  }
  for (const [k, x] of [4.3, 5.24, 8.95, 9.89, 10.83, 11.77].entries()) bookcase(new Piece(b, x, Y, back + 0.19, Math.PI), 0.92, 3, 80 + k, S.creamPlain);
  // Two pairs of air grilles in the lower band.
  for (const x of [6.3, 12]) for (const s of [-1, 1]) b.box(S.bin, x + s * 0.17 - 0.15, x + s * 0.17 + 0.15, Y + 3.2, Y + 3.36, edge - 0.12, edge - 0.112, { skip: "n" });
  // A line of light under the wall above the opening, and two sets of four framed pictures. What they show is left out.
  for (const x of [-0.75, 3.35, 7.45, 11.55]) strip(b, S.tube, x, Y + BALCONY.open, edge - 0.16, 4.05, "x", 1.6, 0.16);
  for (const [k, x] of [5.25, 6.05, 6.9, 7.75, 9.4, 10.4, 11.4, 12.4].entries()) {
    const [w, h, y] = k < 4 ? [0.21, 0.26, Y + 5.95] : [0.29, 0.21, Y + 5.95];
    for (const [skin, cut, out] of [[S.frameBlack, 0, 0.025], [board, 0.025, 0.028], [pictured, 0.095, 0.031]] as const) b.box(skin, x - w + cut, x + w - cut, y - h + cut, y + h - cut, back, back + out, { skip: "n" });
  }
}

/** Low shelves back to back in a row that runs north and south, with pale tops edged in wood. [bay] `d` is the north end. */
function shelfRow(b: Builder, x: number, d: number, units: number, seed: number) {
  const unit = 0.94, high = 0.1 + 3 * 0.34, long = units * unit, z = MID + d;
  for (let k = 0; k < units; k++)
    for (const s of [-1, 1]) bookcase(new Piece(b, x + s * 0.17, Y, z + (k + 0.5) * unit, (-s * Math.PI) / 2), unit - 0.02, 3, seed + k * 2 + s, S.creamPlain);
  for (let k = 0; k <= units; k++) b.box(rail, x - 0.345, x + 0.345, Y + high + 0.03, Y + high + 0.034, z + k * unit - 0.012, z + k * unit + 0.012, { skip: "d" });
  for (const [z0, z1] of [[z - 0.025, z + 0.012], [z + long - 0.012, z + long + 0.025]]) b.box(panelled, x - 0.345, x + 0.345, Y, Y + high + 0.03, z0, z1, { skip: "d" });
}

/** A long oak table with three armchairs on each side. [bay] */
function oakTable(b: Builder, x: number, d: number, yaw: number) {
  const z = MID + d, [c, n] = [Math.cos(yaw), Math.sin(yaw)];
  longTable(new Piece(b, x, Y, z, yaw), 3, 1.15);
  for (const s of [-1, 1]) for (const t of [-0.95, 0, 0.95]) armchair(new Piece(b, x + t * c + s * 0.95 * n, Y, z - t * n + s * 0.95 * c, yaw + (s > 0 ? 0 : Math.PI)));
}

/** A low square chair with a round tablet on a post. [bay] Seats face -z. */
function clubChair(p: Piece, cloth: Skin) {
  p.box(cloth, -0.33, 0.33, 0.06, 0.42, -0.34, 0.3, "d").box(cloth, -0.33, 0.33, 0.42, 0.84, 0.16, 0.32, "d").box(S.base, -0.29, 0.29, 0, 0.06, -0.3, 0.27, "ud");
  p.drum(S.frameBlack, 0.42, -0.2, 0.02, 0.66, 0.014, 8).drum(S.frameBlack, 0.42, -0.2, 0.66, 0.685, 0.17, 20).drum(S.frameBlack, 0.42, -0.2, 0, 0.02, 0.12, 16);
  p.block(-0.35, 0.35, -0.36, 0.34);
}

/** The service desk past the tip of the bay: grey cloth panels between dark edges under a pale top. [bay] It is open to the northwest. */
function serviceDesk(b: Builder) {
  const line = [[9.9, 0], [10.45, 0.65], [11.65, 0.65], [12.2, 0], [12.2, -2.7]] as const;
  for (let k = 1; k < line.length; k++) {
    const [[ax, ad], [bx, bd]] = [line[k - 1], line[k]], long = Math.hypot(bx - ax, bd - ad), w = long / 2;
    const p = new Piece(b, (ax + bx) / 2, Y, MID + (ad + bd) / 2, Math.atan2(ad - bd, bx - ax));
    p.box(S.base, -w, w, 0, 0.1, -0.6, 0, "d").box(deskCloth, -w + 0.02, w - 0.02, 0.1, 0.95, -0.05, 0, "ud").box(S.creamPlain, -w, w, 0.95, 0.99, -0.68, 0.02);
    for (const s of [-1, 1]) p.box(S.frameBlack, s * (w - 0.015) - 0.015, s * (w - 0.015) + 0.015, 0.1, 0.95, -0.06, 0.006, "ud");
    p.block(-w, w, -0.68, 0.02);
  }
  // Screens turned to the people who work here.
  for (const d of [-0.7, -1.9]) {
    const p = new Piece(b, 11.85, Y + 0.99, MID + d, -Math.PI / 2);
    p.box(S.frameBlack, -0.11, 0.11, 0, 0.012, -0.08, 0.08, "d").box(S.frameBlack, -0.02, 0.02, 0.012, 0.16, 0, 0.02, "d").box(S.screen, -0.26, 0.26, 0.12, 0.44, -0.025, 0);
  }
}

/** What shows of E230 through the diamonds: shelves, tables, drum lights, timber and the third floor round it. [bay] Furniture places are estimates. */
function beyond(b: Builder) {
  const { east, half, high } = BEYOND, top = Y + high, deep = BALCONY.deep;
  b.enter("E230", [CX, east, Y, top, MID - half, MID + half], [10.8, Y + 1.5, MID]);
  const ring = [[CX, MID - half], [east, MID - half], [east, MID + half], [CX, MID + half], ...arc(R + 0.1).reverse()] as Flat[];
  b.panel(farCarpet, [0, Y, 0], [1, 0, 0], [0, 0, -1], ring.map(([x, z]) => [x, -z] as const), [], { density: 5 });
  b.panel(timber, [0, top, 0], [1, 0, 0], [0, 0, 1], ring, [], { density: 3 });
  northSide(b);
  b.wall(wall, "x", east, -1, MID - half, MID + half, Y, Y + BALCONY.under, [], { stop: null });
  b.wall(wall, "z", MID + half, -1, CX, east, Y, Y + BALCONY.under, [], { stop: null });
  balcony(b, "z", MID - half, 1, CX, east, east - deep);
  balcony(b, "z", MID + half, -1, CX, east, east - deep);
  balcony(b, "x", east, -1, MID - half + deep, MID + half - deep);
  // Split stone stands south of the bay in the undated picture. The north flank is plain in the 2015 one.
  b.wall(wall, "x", CX, 1, MID - half, MID - R, Y, top, [], { stop: null });
  b.wall(splitStone, "x", CX, 1, MID + R, MID + half, Y, top, [], { stop: null });
  // Beams run from every pier to the white wall over the third floor. [bay]
  for (let i = 0; i <= SIDES; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / SIDES, [c, s] = [Math.cos(a), Math.sin(a)], from = R + THICK;
    const to = Math.min(c > 1e-6 ? (east - deep - CX) / c : Infinity, Math.abs(s) > 1e-6 ? (half - deep) / Math.abs(s) : Infinity);
    beam(b, glulam, [CX + from * c, top - 0.55, MID + from * s], [CX + to * c, top - 0.55, MID + to * s], 0.24, 0.55);
  }
  // A skylight between each pair of beams, close to the bay, framed by joists. [bay]
  for (let i = 0; i < SIDES; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) * Math.PI) / SIDES, [c, s] = [Math.cos(a), Math.sin(a)], r = R + 2.1;
    b.lamp(skylight, [CX + r * c, top - 0.012, MID + r * s], [1.5 * c, 0, 1.5 * s], [-0.9 * s, 0, 0.9 * c], 3, [0.9, 0.95, 1]);
    for (const out of [1.2, 3]) {
      const [p, q] = [corner(i, R + out), corner(i + 1, R + out)];
      beam(b, glulam, [p[0], top - 0.28, p[1]], [q[0], top - 0.28, q[1]], 0.1, 0.28);
    }
    windowSeat(b, i);
  }
  for (const d of [-11, -7.4, -3.7, 0, 3.7, 7.4, 11]) bookcase(new Piece(b, east - 0.2, Y, MID + d, Math.PI / 2), 3, 4, 20 + d);
  // A drum light past each skylight, and more farther out where the roof reaches that far. [bay] Their distances are a [guess].
  for (const r of [R + 3.6, R + 6.3])
    for (let i = 0; i < SIDES; i++) {
      const a = -Math.PI / 2 + ((i + 0.5) * Math.PI) / SIDES, [x, d] = [CX + r * Math.cos(a), r * Math.sin(a)];
      if (x < east - deep - 0.5 && Math.abs(d) < half - deep - 0.5) drumLight(b, x, MID + d, 4.5);
    }
  shelfRow(b, 10, -11.6, 3, 40);
  shelfRow(b, 12.6, -11.6, 3, 50);
  shelfRow(b, 10.3, 3.3, 3, 60);
  shelfRow(b, 12.8, 2.9, 4, 70);
  shelfRow(b, 5.2, 9.6, 5, 90);
  // The two signs whose words can be read in the undated picture.
  b.box(rail, 5.14, 5.26, Y + 1.154, Y + 1.18, MID + 11.45, MID + 12.15);
  b.box(S.edge, 5.19, 5.21, Y + 1.18, Y + 1.42, MID + 11.5, MID + 12.1);
  for (const s of [-1, 1] as const) plate(b, "x", 5.2, s, MID + 11.8, Y + 1.3, ["General Reference", "AI 21 - AS 911"], 0.58, 0.22, { back: "#24497d" });
  b.box(S.frameWhite, 12.65, east - deep, Y + 2.72, Y + 2.98, MID + 1.99, MID + 2.01);
  plate(b, "z", MID + 2.01, 1, 13.12, Y + 2.85, ["Research Desk"], 0.9, 0.24, { back: "#24497d" });
  oakTable(b, 8, 8.2, Math.PI / 2);
  oakTable(b, 7.6, 12.2, Math.PI / 2);
  oakTable(b, 6.2, -11, 0);
  serviceDesk(b);
  // Low chairs along the window seats, and a red cube.
  for (const [deg, cloth] of [[27, cushions[0]], [-20, paleBlue], [-33, cushions[0]]] as const) {
    const a = (deg * Math.PI) / 180;
    clubChair(new Piece(b, CX + 12.6 * Math.cos(a), Y, MID + 12.6 * Math.sin(a), -Math.PI / 2 - a), cloth);
  }
  new Piece(b, 8.9, Y, MID - 7.7).box(redCloth, -0.24, 0.24, 0, 0.43, -0.24, 0.24, "d").block(-0.24, 0.24, -0.24, 0.24);
}

/** Collect every surface. The baker and the tests call this too, so it must not touch the page. */
export function* collect(b: Builder): Generator<void, void> {
  b.enter("M250", [WEST, CX + R, Y, Y + BEYOND.high, NORTH, SOUTH], [-9.5, Y + 1.45, MID]);
  const outline: Flat[] = [[WEST, SOUTH], [WEST, NORTH], ...arc()];
  const { x, half, deep } = LOUNGE;
  b.panel(carpet, [0, Y, 0], [1, 0, 0], [0, 0, -1], outline.map(([p, q]) => [p, -q] as const), [], { stop: "floor" });
  // The low ceiling ends at the gallery's edge.
  const under: Flat[] = [[WEST, SOUTH], [WEST, NORTH], corner(0), corner(1), corner(SIDES - 1), corner(SIDES)];
  b.panel(S.ceilingTile, [0, TOP, 0], [1, 0, 0], [0, 0, 1], under, [[[x - half, MID - deep], [x + half, MID - deep], [x + half, MID + deep], [x - half, MID + deep]]], { stop: "lid", density: 4 });
  entrance(b);
  sideWalls(b);
  yield;
  for (const [cx, cz] of COLUMNS) column(b, cx, cz);
  bay(b);
  gallery(b);
  yield;
  lounge(b);
  yield;
  study(b);
  yield;
  beyond(b);
}
