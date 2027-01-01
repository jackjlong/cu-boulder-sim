import { counters } from "./counters.ts";
export { counters };
import { Builder } from "../build.ts";
import type { Flat } from "../build.ts";
import type { P3 } from "../collider.ts";
import { Piece, chair, downlight, plant, postTable, strip } from "../parts.ts";
import type { Skin } from "../skins.ts";
import type { GridBox } from "../surface.ts";
import { exitSign, framed, light, pinboard, plate, shutDoor, skirting } from "../../leeds/interior/common.ts";
import { S } from "../../leeds/interior/plan.ts";
import { atrium, closedFront } from "./atrium.ts";
import { daylight, ledgestone, lime, limestone, orange, plank } from "./finishes.ts";
import {
  AISLE, ARCHES, ATRIUM, BOOTH_X, booths, CORRIDOR, COUNTER, DOOR_HALF, GRILL, NORTH, NORTH_DOORS, ROOF_LIGHT, ROWS, seatGap, top, windowX, X, Y,
} from "./plan.ts";

// The first floor at full size. plan.ts holds every dimension and says which ones are estimates.
// The counters follow umc-grill-ref.jpg. Booths, tables and the stage still have no photograph behind their places.

/** The light grid covers the atrium up to its roof light, and the dining rooms. */
export const grid: GridBox = { min: [-86.2, 2, 175.6], cells: [89, 30, 68], step: 0.7 };
const spaces = [
  [ATRIUM.west, ATRIUM.east, ATRIUM.top, ATRIUM.north, ATRIUM.south],
  [ROOF_LIGHT.west, ROOF_LIGHT.east, ROOF_LIGHT.top, ROOF_LIGHT.north, ROOF_LIGHT.south],
  [CORRIDOR.west, CORRIDOR.east, CORRIDOR.top, NORTH.south, GRILL.north],
  [NORTH.west, NORTH.east, top, NORTH.north, NORTH.south],
  [GRILL.west, GRILL.east, top, GRILL.north, GRILL.south],
] as const;
// Furniture and shelves occlude probes, but these rooms are closed.
export function enclosed(x: number, y: number, z: number) {
  return y > Y && spaces.some(([w, e, high, n, s]) => x > w && x < e && y < high && z > n && z < s);
}
const floor: Skin = { color: 0xaa9d8e, rough: 0.27, polish: 0.105, joint: [0.91, 0.455, 0.004, 0.5], seam: 0.52, vary: 0.09, fiber: 0.24 };
const linen: Skin = { color: 0x346059, fiber: 0.8, rough: 0.9 };
const brass: Skin = { color: 0xc19a5a, metal: 0.65, rough: 0.3 };
const shade: Skin = { color: 0xffe4b5, glow: 0.58, fiber: 0.25 };
const board: Skin = { color: 0x292723, rough: 0.72 };
const coffee: Skin = { color: 0x3a2415 };

function pendant(b: Builder, x: number, z: number) {
  const p = new Piece(b, x, Y, z);
  p.drum(S.frameBlack, 0, 0, 3.67, 3.74, 0.09)
    .drum(S.frameBlack, 0, 0, 2.74, 3.68, 0.009, 8)
    .drum(brass, 0, 0, 2.62, 2.79, 0.043)
    .drum(S.frameBlack, 0, 0, 2.57, 2.64, 0.16, 32)
    .drum(shade, 0, 0, 2.33, 2.58, 0.245, 36)
    .drum(brass, 0, 0, 2.31, 2.335, 0.25, 36)
    .drum(S.frameBlack, 0, 0, 2.57, 2.59, 0.25, 36);
  downlight(b, S.bulb, brass, x, Y + 2.31, z, 0.87, 0.196);
}

function mug(p: Piece, x: number, z: number) {
  p.drum(S.quartz, x, z, 0.74, 0.835, 0.043)
    .drum(coffee, x, z, 0.835, 0.836, 0.038)
    .tube(
      S.quartz,
      [
        [x + 0.038, 0.812, z],
        [x + 0.066, 0.81, z],
        [x + 0.066, 0.766, z],
        [x + 0.038, 0.765, z],
      ],
      0.005,
    );
}

/** Two benches and a table under a pendant. Its open side faces east. `set` leaves cups on the table. */
export function booth(b: Builder, x: number, z: number, set = true) {
  const table = new Piece(b, x, Y, z);
  postTable(table, S.oak, S.walnut, S.frameBlack, 1.65, 0.76);
  const fabric = linen;
  for (const end of [-1, 1]) {
    const p = new Piece(b, x, Y, z + end * seatGap, end > 0 ? 0 : Math.PI);
    // Curved seat and lumbar pad with separately piped seams.
    p.box(S.walnut, -0.88, 0.88, 0.055, 0.34, -0.24, 0.27)
      .box(S.base, -0.83, 0.83, 0, 0.06, -0.21, 0.23)
      .box(S.oakUp, -0.88, 0.88, 0.34, 1.015, 0.255, 0.305)
      .box(S.walnut, -0.89, 0.89, 1.01, 1.04, 0.18, 0.315);
    p.box(fabric, -0.865, 0.865, 0.33, 0.44, -0.247, 0.22).box(fabric, -0.865, 0.865, 0.4, 0.98, 0.19, 0.255);
    for (let j = 0; j < 4; j++) {
      const a = -0.87 + j * 0.435;
      p.sheet(
        fabric,
        [
          [-0.25, 0.35],
          [-0.29, 0.415],
          [-0.255, 0.45],
          [0.13, 0.45],
          [0.135, 0.53],
          [0.19, 0.977],
          [0.25, 1.0],
        ].map(([d, h]) => [0, 0.04, 0.39, 0.43].map((v, k) => [a + v, h + (k === 1 || k === 2 ? 0.01 : 0), d] as const)),
        0.045,
      );
    }
    p.block(-0.88, 0.88, -0.29, 0.31, 1.05);
  }
  if (set) {
    mug(table, -0.24, 0.17);
    mug(table, 0.24, -0.17);
    table.box(S.edge, -0.16, 0.1, 0.741, 0.757, -0.17, 0.04).box(S.white, -0.156, 0.096, 0.758, 0.761, -0.167, 0.038);
  }
  pendant(b, x, z);
}

const DOOR_TOP = Y + 2.7;
const doorways = NORTH_DOORS.map((x) => [x - DOOR_HALF, x + DOOR_HALF, Y, DOOR_TOP] as const);

/** The outline of a wall with arched ways through it, and the points of each arch. */
function arched(from: number, to: number, high: number) {
  const { at, half, spring, rise } = ARCHES;
  const curves = at.map((x) => Array.from({ length: 17 }, (_, i): Flat => [x - half * Math.cos((Math.PI * i) / 16), Y + spring + rise * Math.sin((Math.PI * i) / 16)]));
  const outline: Flat[] = [[from, Y], ...curves.flatMap((curve): Flat[] => [[curve[0][0], Y], ...curve, [curve[16][0], Y]]), [to, Y], [to, high], [from, high]];
  return { outline, curves };
}

/** East from the atrium. North Dining is on the left, the grill on the right. */
function corridor(b: Builder) {
  const { west, east, north, south, top: high } = CORRIDOR;
  b.enter("UMC dining corridor", [west, east, Y, high, north, south], [-50, Y + 1.5, (north + south) / 2]);
  // The floor runs on through the doorways and the arches.
  b.floor(floor, west, east, NORTH.south, GRILL.north, Y, [], 6);
  b.ceiling(S.ceilingTile, west, east, north, south, high);
  b.wall(S.creamPlain, "z", north, 1, west, east, Y, high, doorways);
  for (const way of doorways) b.reveal(limestone, "z", NORTH.south, north, way, false);
  b.wall(S.creamPlain, "z", south, -1, west, GRILL.west - 1, Y, high);
  b.wall(S.creamPlain, "x", east, -1, north, south, Y, high);
  const { outline, curves } = arched(GRILL.west - 1, east, high);
  b.panel(ledgestone, [0, 0, south], [-1, 0, 0], [0, 1, 0], outline.map(([x, y]) => [-x, y] as const), [], { stop: "wall" });
  for (const curve of curves) {
    const [left, right] = [curve[0][0], curve[16][0]];
    b.wall(limestone, "x", left, 1, south, GRILL.north, Y, curve[0][1]);
    b.wall(limestone, "x", right, -1, south, GRILL.north, Y, curve[0][1]);
    for (let i = 1; i < curve.length; i++) {
      const [p, q] = [curve[i - 1], curve[i]];
      const out = ([x, y]: Flat, k: number): P3 => [x - 0.26 * Math.cos((Math.PI * k) / 16), y + 0.26 * Math.sin((Math.PI * k) / 16), south - 0.012];
      b.face(limestone, [[p[0], p[1], south], [q[0], q[1], south], [q[0], q[1], GRILL.north], [p[0], p[1], GRILL.north]]);
      b.face(limestone, [[q[0], q[1], south - 0.012], [p[0], p[1], south - 0.012], out(p, i - 1), out(q, i)]);
    }
    b.shapes.face("lid", [[left, curve[0][1], south], [right, curve[0][1], south], [right, curve[0][1], GRILL.north], [left, curve[0][1], GRILL.north]]);
    for (const x of [left - 0.13, right + 0.13]) b.box(limestone, x - 0.13, x + 0.13, Y, curve[0][1], south - 0.012, south);
  }
  // GUESS: how wide each closed front is. CU's plan gives their order from the atrium.
  shutDoor(b, "z", north, 1, -73, Y);
  shutDoor(b, "z", north, 1, -70, Y);
  plate(b, "z", north, 1, -71.5, Y + 2.52, ["RESTROOMS"], 1.8, 0.3);
  closedFront(b, "z", south, -1, -74, -65, Y, ["WEST DINING"]);
  closedFront(b, "z", south, -1, -61.6, -55, Y, ["BABY DOE’S", "OPENING SPRING 2027"], 2.4);
  plate(b, "z", south, -1, COUNTER.x, Y + 3.05, ["ALFERD PACKER GRILL"], 4.6, 0.26, { back: "#2a2320" }, 200);
  for (const x of NORTH_DOORS) plate(b, "z", north, 1, x, Y + 2.95, [x === NORTH_DOORS[0] ? "NORTH DINING" : "NORTH DINING    •    STAGE"], 3, 0.28);
  shutDoor(b, "x", east, -1, 190.2, Y, undefined, { lite: true, wide: 1.1 });
  shutDoor(b, "x", east, -1, 191.8, Y, undefined, { lite: true, wide: 1.1 });
  plate(b, "x", east, -1, 191, Y + 2.62, ["EAST DINING", "NORTHEAST PATIO"], 2.4, 0.5);
  exitSign(b, west + 0.6, high - 0.16, (north + south) / 2, "x");
  for (let x = -74; x < east; x += 3.4) strip(b, S.tube, x, high, 191.1, 2.2, "x", 1.5, 0.16);
}

/** The public side of the grill. Its counters close the south end. */
function grill(b: Builder) {
  const { west, east, north, south } = GRILL;
  b.enter("Alferd Packer Grill", [west, east, Y, top, north, south], [COUNTER.x, Y + 1.5, 199.5]);
  b.floor(plank, west, east, north, south, Y, [], 6);
  b.ceiling(S.ceilingTile, west, east, north, south, top);
  b.panel(lime, [0, 0, north], [1, 0, 0], [0, 1, 0], arched(west, east, top).outline, [], { stop: "wall" });
  b.wall(lime, "x", west, 1, north, south, Y, top);
  b.wall(lime, "x", east, -1, north, south, Y, top);
  // Lime walls stand on both sides of the counters, so nobody walks behind them.
  const line = COUNTER.z + 0.11;
  for (const s of [-1, 1] as const) {
    const at = COUNTER.x + s * 4.76;
    const [from, to] = s < 0 ? [west, at] : [at, east];
    b.wall(lime, "z", line, -1, from, to, Y, top);
    b.wall(lime, "x", at, s < 0 ? 1 : -1, line, south, Y, top);
    b.box(orange, from, to, Y + 2.95, top, line - 1.1, line, { stop: "lid" });
    // GUESS: round columns and a few tables. A photograph shows one column like these near the entrance.
    const column = new Piece(b, COUNTER.x + s * 4, Y, 199.6);
    column.drum(limestone, 0, 0, 0, top - Y, 0.33, 28).drum(ledgestone, 0, 0, 0, 0.9, 0.36, 28);
    b.shapes.box("wall", COUNTER.x + s * 4 - 0.3, COUNTER.x + s * 4 + 0.3, Y, top, 199.3, 199.9);
    for (const z of [196.6, 200.4]) {
      const x = COUNTER.x + s * 10.6;
      postTable(new Piece(b, x, Y, z), S.paleTop, S.oak, S.frameBlack, 1.3, 0.8);
      for (const side of [-1, 1]) for (const d of [-0.34, 0.34]) chair(new Piece(b, x + d, Y, z + side * 0.72, side > 0 ? 0 : Math.PI), S.oak, S.steel);
    }
  }
  // PHOTO: square recessed panels in the white ceiling tile, not long strips.
  for (let x = west + 2.4; x < east; x += 3.6) for (const z of [196.2, 199.8, 203.4]) b.lamp(S.cool, [x, top - 0.012, z], [0.58, 0, 0], [0, 0, 0.58], 0.92, [1, 0.96, 0.9]);
  counters(b, COUNTER);
}

const drape: Skin = { color: 0x352328, fiber: 0.76 };
// CU's first-floor map places the stage at the east end of North Dining. The windows follow the exterior arcade.
function northDining(b: Builder) {
  const { west, east: end, north, south } = NORTH;
  b.enter("North Dining", [west, end, Y, top, north, south], [-48, Y + 1.45, AISLE]);
  b.floor(floor, west, end, north, south, Y, [], 6);
  b.ceiling(S.ceilingTile, west, end, north, south, top);
  b.wall(S.creamPlain, "z", north, 1, west, end, Y, top);
  b.wall(S.creamPlain, "z", south, -1, west, end, Y, top, doorways);
  b.wall(S.creamPlain, "x", west, 1, north, south, Y, top);
  b.wall(S.walnut, "x", end, -1, north, south, Y, top);
  for (const [i, z] of booths.entries()) {
    booth(b, BOOTH_X, z, i < booths.length - 1);
    framed(b, "x", west, 1, z, Y + 1.88, 1.68, 1.06, i + 4, S.frameBlack);
    if (!i) continue;
    const pot = new Piece(b, BOOTH_X - 0.96, Y, z - 1.7);
    plant(pot, S.leaf, S.pot, S.soil, 1.32, 0.42, 0.44, 100 + i);
    pot.block(-0.23, 0.23, -0.23, 0.23);
  }
  for (let i = 0; i < 8; i++) {
    const x = windowX(i);
    // Translucent roller shades under the shaded arcade.
    b.box(S.cream, x - 1.22, x + 1.22, Y + 0.42, Y + 3.22, north, north + 0.19);
    b.box(daylight, x - 1.04, x + 1.04, Y + 0.58, Y + 3.06, north + 0.19, north + 0.21);
    b.lamp(daylight, [x, Y + 1.85, north + 0.41], [2, 0, 0], [0, 2.35, 0], 1.45, [0.82, 0.91, 1], false);
    for (const d of [-1, 0, 1]) b.box(S.frameBlack, x + d - 0.033, x + d + 0.033, Y + 0.56, Y + 3.1, north + 0.21, north + 0.27);
    for (const h of [0.57, 2.36, 3.06]) b.box(S.frameBlack, x - 1.03, x + 1.03, Y + h - 0.032, Y + h + 0.032, north + 0.21, north + 0.27);
    b.box(S.quartz, x - 1.26, x + 1.26, Y + 0.43, Y + 0.56, north, north + 0.48, { stop: "wall" });
    b.shapes.box("block", x - 1.26, x + 1.26, Y, Y + 1.6, north, north + 0.48);
    light(b, x, top, AISLE, 1.14);
    light(b, x, top, 187.6, 0.9);
    for (const z of ROWS) strip(b, S.tube, x, top - 0.065, z, 2.55, "x", 1.8, 0.18);
    if (!i) continue;
    // Beams and columns between the windows.
    const beam = x - 2.4;
    b.box(S.creamPlain, beam - 0.19, beam + 0.19, top - 0.4, top, north, south);
    for (const z of ROWS) {
      b.box(S.cream, beam - 0.24, beam + 0.24, Y, top, z - 0.24, z + 0.24, { stop: "wall" });
      b.box(S.walnut, beam - 0.27, beam + 0.27, Y, Y + 0.24, z - 0.27, z + 0.27);
    }
    if (i === 7) continue;
    for (const z of ROWS) {
      const t = new Piece(b, x, Y, z);
      postTable(t, S.maple, S.walnut, S.base, 1.48, 0.85);
      for (const side of [-1, 1])
        for (const d of [-0.39, 0.39]) {
          if (i === 2 && d > 0 && side < 0) continue;
          chair(
            new Piece(b, x + d, Y, z + side * (0.71 + 0.08 * Math.sin(i + side + d)), (side > 0 ? 0 : Math.PI) + 0.12 * Math.sin(i * 4 + d + z)),
            i % 2 ? S.oak : board,
            S.steel,
          );
        }
      if (i % 2 === 0) mug(t, 0.34, -0.2);
      if (i === 2 || i === 5) t.box(S.walnut, -0.48, -0.14, 0.741, 0.777, 0.04, 0.28).box(S.white, -0.475, -0.15, 0.748, 0.77, 0.035, 0.28);
    }
    if (i < 2 || i > 4) continue;
    if (i % 2 === 0) pinboard(b, "z", south, -1, x, Y + 1.58);
    else framed(b, "z", south, -1, x, Y + 1.71, 2.25, 1.32, i + 2, S.frameBlack);
  }
  const mid = AISLE;
  b.box(S.walnut, end - 3.8, end, Y, Y + 0.34, mid - 3.2, mid + 3.2, { stop: "wall" });
  b.box(S.oak, end - 3.84, end, Y + 0.34, Y + 0.4, mid - 3.22, mid + 3.22);
  // Walk up on it from its three open sides, as far as the sign in front of the curtain.
  const [front, left, right, up] = [end - 3.84, mid - 3.22, mid + 3.22, Y + 0.4];
  b.shapes.face("floor", [[front, up, left], [end, up, left], [end, up, right], [front, up, right]]);
  b.shapes.face("floor", [[front - 0.4, Y, left - 0.4], [front, up, left], [front, up, right], [front - 0.4, Y, right + 0.4]]);
  for (const [z, out] of [[left, left - 0.4], [right, right + 0.4]]) b.shapes.face("floor", [[front - 0.4, Y, out], [end, Y, out], [end, up, z], [front, up, z]]);
  b.shapes.box("block", end - 0.5, end, up, Y + 3, left, right);
  for (let j = 0; j < 48; j++) new Piece(b, end - 0.26, Y, mid - 3.055 + j * 0.13).drum(drape, 0, 0, 0.4, 3.6, 0.09, 10);
  b.box(board, end - 0.5, end - 0.35, Y + 1.4, Y + 2.87, mid - 1.94, mid + 1.94);
  plate(b, "x", end - 0.5, -1, mid, Y + 2.14, ["NORTH DINING", "STAGE"], 3.75, 1.26, { back: "#212224", ink: "#e6c77f", size: 0.65 }, 160);
  for (const side of [-1, 1]) {
    const p = new Piece(b, end - 2, Y + 0.4, mid + side * 2.48);
    p.drum(S.base, 0, 0, 0, 1.21, 0.032).drum(S.base, 0, 0, 0, 0.04, 0.27).box(S.base, -0.25, 0.25, 1.18, 1.94, -0.25, 0.25);
    b.shapes.box("block", end - 2.25, end - 1.75, Y + 0.4, Y + 2.34, mid + side * 2.48 - 0.25, mid + side * 2.48 + 0.25);
    light(b, end - 2.6, top, mid + side * 1.5, 1.3);
  }
  const mic = new Piece(b, end - 2.83, Y + 0.4, mid);
  mic
    .drum(S.base, 0, 0, 0, 0.035, 0.18)
    .drum(S.steel, 0, 0, 0.035, 1.53, 0.012)
    .tube(
      S.base,
      [
        [-0.11, 1.5, 0],
        [0.1, 1.55, 0],
      ],
      0.026,
    );
}

export function* collect(b: Builder) {
  yield* atrium(b);
  corridor(b);
  yield;
  northDining(b);
  yield;
  grill(b);
}
