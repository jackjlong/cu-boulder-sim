import type { Builder } from "../build.ts";
import type { P3 } from "../collider.ts";
import { Piece, downlight, flight, rail, beam, tube } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { exitSign, framed, plate, shutDoor, skirting } from "../../leeds/interior/common.ts";
import { lettering, S } from "../../leeds/interior/plan.ts";
import { drawBuffalo } from "../../stadium/art.ts";
import { balconySeats, balustrade, bench, dishLamp, easel, fascia, fig, galleries, greyStone, iron, LEVELS, maple, PIER, PIER_TOP, pier, PIERS, redSlab, relief, rollUp, shopFront, splitStone, stairRiser, stairTread } from "./atriumParts.ts";
import { daylight, honeyRail, limestone } from "./finishes.ts";
import { ATRIUM as A, CORRIDOR, LANDING, PORCH, PORCH_FLOOR, ROOF_LIGHT, STAIR, UP, X, Y } from "./plan.ts";

/** PHOTO: the balcony's wood front is about 1.7 m deep, which leaves 3 m under it. */
const UNDER = UP - 1.7;
const CURB = 0.16;
/** PHOTO: the east side's wood lies nearly level with the piers' grey edges. ESTIMATE: 0.15 m behind them. */
const WOOD = A.east - 0.3;
/** PHOTO: before the pier at the foot of the stair, the lower wall is plain and cream under a wood box that stands out past
 * the grey edges, and no other pier shows. ESTIMATE: 4 m up to the box. GUESS: how far it stands out, that it runs on
 * north to the corridor, and that it ends with the wood above. */
const BOX = { north: 193.5, south: 202.8 - PIER.half, low: Y + 4, wall: A.east - 0.47, front: A.east - 0.68, pier: 197.2 } as const;
/** PHOTO: a stone wall crosses the hall behind the balcony, over a wide opening to the lounge. GUESS: z to about 2 m. */
const CROSS = { z: 219.4, low: UP + 3.2, stone: UP + 4.25 } as const;

/** A thin box on a wall, given along it, up, and out from it. */
export function slab(b: Builder, skin: Skin, axis: "x" | "z", at: number, face: 1 | -1, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number) {
  const [a, c] = face > 0 ? [at + d0, at + d1] : [at - d1, at - d0];
  if (axis === "x") b.box(skin, a, c, y0, y1, s0, s1);
  else b.box(skin, s0, s1, y0, y1, a, c);
}

const green: Skin = { color: 0x6fae3a, rough: 0.5 };
/** PHOTO: the windows over the balcony are near white, in thin green frames with a pale bar down the middle. */
const brightSky: Skin = { color: 0xe4efea, glow: 0.7, sky: true };
const greenFrame: Skin = { color: 0x5f9a80, rough: 0.5 };
const dimRoom: Skin = { color: 0x5b5348, rough: 0.8, glow: 0.05 };

/** The shut front of a room that is not built: glass in dark frames with shades drawn behind it, under a plain name. */
export function closedFront(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, from: number, to: number, y: number, title: readonly string[], high = 2.55) {
  const put = (skin: Skin, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number) => slab(b, skin, axis, at, face, s0, s1, y + y0, y + y1, d0, d1);
  put(dimRoom, from, to, 0, high, 0, 0.012);
  const count = Math.max(2, Math.round((to - from) / 1.05));
  const wide = (to - from) / count;
  const split = high - 0.42;
  for (let i = 0; i <= count; i++) put(S.frameBlack, Math.max(from, from + i * wide - 0.03), Math.min(to, from + i * wide + 0.03), 0, high, 0.012, 0.11);
  for (const [low, top] of [[0, 0.13], [split - 0.03, split + 0.03], [high - 0.06, high]]) put(S.frameBlack, from, to, low, top, 0.012, 0.1);
  for (let i = 0; i < count; i++) {
    const [a, c] = [from + i * wide + 0.05, from + (i + 1) * wide - 0.05];
    const drawn = 0.85 + 0.35 * ((i * 0.618 + from * 0.37 + 100) % 1);
    put(S.cream, a, c, drawn, split - 0.03, 0.02, 0.028);
    put(S.edge, a, c, drawn - 0.025, drawn, 0.018, 0.036);
  }
  // The middle pair are doors.
  const m = from + Math.floor(count / 2) * wide;
  for (const s of [-1, 1]) {
    put(S.steel, m + s * 0.1 - 0.012, m + s * 0.1 + 0.012, 0.8, 1.35, 0.13, 0.155);
    for (const h of [0.86, 1.29]) put(S.steel, m + s * 0.1 - 0.01, m + s * 0.1 + 0.01, h - 0.01, h + 0.01, 0.07, 0.13);
  }
  const d = at + face * 0.065;
  const side = axis === "z" ? face : -face;
  const [p, q] = side > 0 ? [from, to] : [to, from];
  const corner = (s: number, h: number): P3 => (axis === "z" ? [s, y + h, d] : [d, y + h, s]);
  b.face(S.glass, [corner(p, 0.1), corner(q, 0.1), corner(q, high), corner(p, high)], "glass");
  plate(b, axis, at, face, (from + to) / 2, y + high + 0.28, title, Math.min(3.6, to - from), 0.2 + 0.2 * title.length, { back: "#2a2320" }, 160);
}

/** PHOTO: a pale disc low on the maple fascia, about two fifths of the fascia depth.
 * GUESS: a clock. The hands and hour marks are decorative and the time is fixed. */
function balconyClock(b: Builder) {
  const x = -82.15, y = UNDER + 0.37, z = STAIR.head;
  const rim: Skin = { color: 0xada89e, rough: 0.32 };
  const face: Skin = { color: 0xfffaf0, rough: 0.65 };
  tube(b, rim, [[x, y, z], [x, y, z - 0.08]], 0.32, 32);
  tube(b, face, [[x, y, z - 0.08], [x, y, z - 0.09]], 0.295, 32);
  // Facing south, increasing hours go toward the west from twelve.
  const point = (hour: number, radius: number, depth: number): P3 => {
    const angle = hour * Math.PI / 6;
    return [x - radius * Math.sin(angle), y + radius * Math.cos(angle), z - depth];
  };
  for (let i = 0; i < 12; i++) {
    tube(b, S.frameBlack, [point(i, i % 3 ? 0.24 : 0.21, 0.1), point(i, 0.27, 0.1)], 0.009, 4);
  }
  tube(b, S.frameBlack, [point(0, 0, 0.11), point(10 + 1 / 6, 0.15, 0.11)], 0.018);
  tube(b, S.frameBlack, [point(0, 0, 0.12), point(2, 0.21, 0.12)], 0.012);
}

/** PHOTO: under the balcony the hall ends at a bare white wall, washed with light from a tan band along its top. It
 * carries a round black sign with the buffalo in gold. A low wood bench, a plant in a dark tub and dark glass stand
 * toward the west corner. The pale marks under the sign cannot be read, so they are left out.
 * ESTIMATE: the sign is 1.1 m wide with its middle 1.95 m up. Different scalings of the photo give 0.8 to 1.7 m.
 * GUESS: the sizes of the band, the bench and the plant, and the lamp behind the band. */
const SEAL = { x: -83, y: Y + 1.95, r: 0.55 } as const;
/** GUESS: the elevator's place. CU's plan puts it at the end of this passage. The photo shows that it is not on the white wall. */
const ELEVATOR = 218.6;

function passageEnd(b: Builder) {
  const wall = A.south;
  const west = A.west + 0.28;
  b.wall(S.white, "z", wall, -1, A.west, STAIR.west, Y, UNDER);
  b.box(honeyRail, west, STAIR.west - 0.06, UNDER - 0.14, UNDER, wall - 0.42, wall - 0.35);
  b.lamp(S.tube, [(west + STAIR.west) / 2, UNDER - 0.03, wall - 0.24], [STAIR.west - west - 0.5, 0, 0], [0, 0, 0.08], 3, [1, 0.97, 0.92]);
  skirting(b, "z", wall, -1, west, STAIR.west, Y, S.stoneBase, 0.12);

  // Drawn from the same outline as the stadium's buffalo.
  const { x, y, r } = SEAL;
  tube(b, S.frameBlack, [[x, y, wall], [x, y, wall - 0.035]], r, 48);
  b.picture(S.ink, [x, y, wall - 0.039], [-2 * r, 0, 0], [0, 2 * r, 0], 300, (g, wide, high) => {
    g.save();
    g.beginPath();
    g.arc(wide / 2, high / 2, wide * 0.492, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = "#111214";
    g.fillRect(0, 0, wide, high);
    g.translate(wide / 2, high * 0.47);
    drawBuffalo(g, wide * 0.84, { body: "#111214", mark: "#cfb87c", horn: "#ffffff", edge: "#cfb87c", edgeWidth: 1 });
    g.restore();
  });
  bench(b, -83.7, wall - 0.34, 0);
  fig(b, -84.78, Y, wall - 0.6, 2.1, 0.38, 9);

  // PLAN: The Connection fills the southwest. PHOTO: dark glass in the west corner. GUESS: that the two belong together.
  closedFront(b, "x", west, 1, CROSS.z + 0.1, wall - 1.05, Y, ["THE CONNECTION"], 2.3);
  // The elevator faces the passage from the stair's side, in a smooth stone surround.
  for (const [a, c, low, high] of [[-0.8, -0.61, 0, 2.45], [0.61, 0.8, 0, 2.45], [-0.61, 0.61, 2.26, 2.45]]) slab(b, greyStone, "x", STAIR.west, -1, ELEVATOR + a, ELEVATOR + c, Y + low, Y + high, 0, 0.06);
  shutDoor(b, "x", STAIR.west, -1, ELEVATOR, Y, undefined, { wide: 1.1, high: 2.2, skin: S.steel, frame: S.edge });
  plate(b, "x", STAIR.west - 0.045, -1, ELEVATOR, Y + 2.63, ["ELEVATOR"], 1.2, 0.26);
  // GUESS: a small direction sign, since neither front can be read from the hall.
  plate(b, "z", wall, -1, -81.2, Y + 1.65, ["←  ELEVATOR", "THE CONNECTION  →"], 1, 0.36);
}

function stair(b: Builder) {
  const { west, east, foot, head, steps, run, rise } = STAIR;
  const inner = west + CURB;
  const x = (inner + east) / 2;
  const each = { way: "s", wide: east - inner, steps, rise, run, tread: stairTread, riser: stairRiser } as const;
  flight(b, { foot: [x, Y, foot], ...each });
  b.floor(stairTread, inner, east, LANDING.north, LANDING.south, LANDING.y);
  flight(b, { foot: [x, LANDING.y, LANDING.south], ...each });
  // PHOTO: each step reads as a pale slab edge over a dark gap. ESTIMATE: 5 cm deep. GUESS: how far it stands out.
  // Keep the walk slope and the flat surfaces used for foot contact unchanged.
  const lip: Skin = { color: 0xab8475, rough: 0.4, fiber: 0.4 };
  for (const [z, y] of [[foot, Y], [LANDING.south, LANDING.y]]) {
    for (let i = 0; i < steps; i++) {
      const level = y + (i + 1) * rise;
      const front = z + i * run;
      b.box(lip, inner, east - PIER.out, level - 0.05, level + 0.002, front - 0.026, front + 0.022, { skip: "wes" });
    }
  }
  // The closed side toward the passage. It follows the step edges.
  const edge: [number, number][] = [
    [foot, Y + rise],
    [LANDING.north, LANDING.y],
    [LANDING.south, LANDING.y + rise],
    [head, UP],
  ];
  b.panel(splitStone, [west, 0, 0], [0, 0, 1], [0, 1, 0], [[foot, Y], ...edge.slice(0, 2), [LANDING.south, LANDING.y], ...edge.slice(2), [head, Y]], [], { stop: "wall" });
  // PHOTO: solid dark metal along both sides, then a gap under a deep wooden cap. A second wooden rail runs inside it.
  const along = (at: number) => [edge[0], edge[1], [LANDING.south, LANDING.y], edge[3]].map(([z, y]): P3 => [at, y, z]);
  for (const [at, side] of [[west + CURB / 2, -1], [east - PIER.out - 0.06, 1]] as const) {
    const line = along(at);
    const inside = line.map(([x, y, z]): P3 => [x - side * 0.085, y, z]);
    for (let i = 1; i < line.length; i++) {
      beam(b, iron, line[i - 1], line[i], side < 0 ? CURB + 0.05 : 0.07, 0.42, -0.3);
      beam(b, iron, line[i - 1], line[i], 0.022, 0.64, 0.12);
      beam(b, honeyRail, inside[i - 1], inside[i], 0.05, 0.06, 0.79);
    }
    rail(b, { line, high: 1.07, post: S.frameBlack, cap: honeyRail, capSize: [0.11, 0.08], every: 1.4, grip: { skin: honeyRail, high: 0.82, side } });
  }
  b.box(S.frameBlack, west - 0.02, inner + 0.02, Y, Y + rise + 0.1, foot - 0.12, foot, { stop: "wall" });
}

/** The west side: shops below and open galleries above, between the piers. */
function westSide(b: Builder) {
  for (const [i, z] of PIERS.entries()) pier(b, 1, z, -85.98, 11 + i);
  // One plain sheet stops the walker and the camera short of every recess.
  b.shapes.face("wall", [[A.west, Y, A.north], [A.west, Y, A.south], [A.west, A.top, A.south], [A.west, A.top, A.north]]);
  b.wall(maple, "x", A.west, 1, A.north, PIERS[0] - PIER.half, Y, UP, [], { stop: null });
  b.wall(S.creamPlain, "x", A.west, 1, A.north, PIERS[0] - PIER.half, UP, A.lobbyTop, [], { stop: null });
  b.wall(S.creamPlain, "x", A.west, 1, A.lobby, PIERS[0] - PIER.half, A.lobbyTop, A.top, [], { stop: null, density: 4 });
  // GUESS: plain wall over the last gallery.
  b.wall(S.creamPlain, "x", A.west, 1, PIERS[0] - PIER.half, A.south, PIER_TOP, A.top, [], { stop: null, density: 4 });
  // PLAN: from the north, the Book Store, Elevations beside the stair, then student government. GUESS: which bay has doors.
  const bays = [
    { goods: "clothes", doors: true, sign: "BOOK STORE" },
    { goods: "clothes" },
    { goods: "books", sign: "BOOK STORE" },
    { goods: "books" },
    // PHOTO: blue letters on a near-black board with a green end. The lettering is plain, not the bank's own.
    { goods: "bank", doors: true, sign: "ELEVATIONS CREDIT UNION", back: "#121a24", ink: "#4a9fe0" },
    { goods: "shades", sign: "STUDENT GOVERNMENT" },
  ] as const;
  for (const [i, bay] of bays.entries()) {
    const [z0, z1] = [PIERS[i] + PIER.half, PIERS[i + 1] - PIER.half];
    shopFront(b, z0, z1, bay.goods, { doors: "doors" in bay, seed: 51 + i });
    galleries(b, z0, z1, 0, i);
    if ("sign" in bay) plate(b, "x", A.west + 0.315, 1, (z0 + z1) / 2, UP - 0.5, [bay.sign], bay.sign.length > 12 ? 2.9 : 2.2, 0.38, "ink" in bay ? { back: bay.back, ink: bay.ink } : { back: "#2a2320" }, 170);
    if (bay.goods === "bank") slab(b, green, "x", A.west + 0.3, 1, (z0 + z1) / 2 + 1.46, (z0 + z1) / 2 + 1.6, UP - 0.69, UP - 0.31, 0, 0.03);
  }
  // The last bay is cut in two by the balcony.
  const [z0, z1] = [PIERS[6] + PIER.half, 218.45];
  shopFront(b, z0, z1, "shades", { high: 2.8, slats: 0, seed: 58 });
  b.wall(maple, "x", A.west + 0.28, 1, z0, z1, Y + 2.8, UP + 3.4);
  closedFront(b, "x", A.west + 0.28, 1, z0 + 0.15, z1 - 0.15, UP, ["MEETING ROOMS"], 2.4);
  b.wall(maple, "x", A.west + 0.28, 1, z0, z1, UP + 3.4, LEVELS[1] - 1);
  galleries(b, z0, z1, 1, 6);
  b.wall(greyStone, "x", A.west + 0.28, 1, z1, CROSS.z, Y, A.top);
  b.wall(greyStone, "z", z1, -1, -85.98, A.west + 0.28, Y, A.top, [], { stop: null });
  b.wall(maple, "x", A.west + 0.28, 1, CROSS.z, A.south, Y, CROSS.low);
}

/** The east side: wood panels between the piers, up to the ballroom's roof, and windows over it. */
function eastSide(b: Builder) {
  const gap = [CORRIDOR.north, CORRIDOR.south, Y, CORRIDOR.top] as const;
  b.wall(maple, "x", WOOD, -1, A.north, A.south, Y, UP, [gap]);
  b.wall(maple, "x", WOOD, -1, A.north, A.lobby, UP, A.lobbyTop);
  b.wall(maple, "x", WOOD, -1, A.lobby, A.south, UP, LEVELS[1]);
  // The opening's sides and head, through the depth of the wood.
  const [north, south, , head] = gap;
  for (const [z0, z1, low] of [[north - 0.07, north, Y], [south, south + 0.07, Y], [north, south, head]]) b.shapes.box("wall", WOOD, A.east, low, head + 0.07, z0, z1);
  b.wall(S.creamPlain, "x", A.east, -1, A.lobby, A.south, LEVELS[1], A.top, [], { density: 4 });
  slab(b, greyStone, "x", A.east, -1, A.lobby, CROSS.z, LEVELS[1] - 0.15, LEVELS[1] + 0.15, 0, 0.36);
  // The corridor takes the place of one pier.
  const piers = PIERS.filter((z) => z !== 191.6);
  for (const [i, z] of piers.entries()) pier(b, -1, z, A.east, 31 + i, z === BOX.pier);
  b.box(S.creamPlain, BOX.wall, WOOD, Y, BOX.low, BOX.north, BOX.south, { skip: "eud", stop: "wall" });
  b.box(maple, BOX.front, WOOD, BOX.low, LEVELS[1], BOX.north, BOX.south, { skip: "e", stop: "wall" });
  skirting(b, "x", BOX.wall, -1, BOX.north, BOX.south, Y, S.stoneBase, 0.16);
  // GUESS: the windows. Nothing shows this wall above the wood.
  for (const z of [183.2, 189.3, 193.9, 200, 205.6, 211.2])
    for (const y of [LEVELS[1] + 0.95, LEVELS[2] + 0.75]) {
      const [w, h] = [1.15, 1.9];
      slab(b, greyStone, "x", A.east, -1, z - w - 0.14, z + w + 0.14, y - 0.14, y + h + 0.14, 0, 0.07);
      slab(b, daylight, "x", A.east, -1, z - w, z + w, y, y + h, 0.07, 0.075);
      for (const s of [-w, 0, w]) slab(b, S.frameBlack, "x", A.east, -1, z + s - 0.03, z + s + 0.03, y, y + h, 0.075, 0.12);
      for (const t of [0, 1.3, h]) slab(b, S.frameBlack, "x", A.east, -1, z - w, z + w, y + t - 0.03, y + t + 0.03, 0.075, 0.12);
      b.lamp(daylight, [A.east - 0.2, y + h / 2, z], [0, 0, 2 * w], [0, h, 0], 2.2, [0.84, 0.92, 1], false);
    }
}

/** The north lobby, the tall hall, the grand stair and the second-floor balcony. */
export function* atrium(b: Builder) {
  b.enter("UMC atrium", [A.west, A.east, Y, A.top, A.north, A.south], [X - 1.4, Y + 1.6, 193]);
  b.floor(redSlab, A.west - 0.05, A.east, 176.08, A.south, Y);
  b.box(S.mat, X - 1.33, X + 1.33, Y, Y + 0.012, 176.42, 178.12);

  // The surveyed doors. Outside is halls/umc.
  b.wall(limestone, "z", A.north, 1, A.west, A.east, Y, A.lobbyTop, [[X - 1.015, X + 1.015, Y, Y + 2.38]]);
  // The porch is drawn by halls/umc. These shapes hold the walker and the camera to it as drawn.
  for (let i = 1; i < PORCH_FLOOR.length; i++) {
    const [[z0, y0], [z1, y1]] = [PORCH_FLOOR[i - 1], PORCH_FLOOR[i]];
    b.shapes.face("floor", [[PORCH.west - 0.05, y0, z0], [PORCH.east + 0.05, y0, z0], [PORCH.east + 0.05, y1, z1], [PORCH.west - 0.05, y1, z1]]);
  }
  const low = Y - 0.7;
  b.shapes.box("wall", -86.08, PORCH.west, low, PORCH.high, PORCH.front, 176.3);
  b.shapes.box("wall", PORCH.east, -74.6, low, PORCH.high, PORCH.front, 176.3);
  b.shapes.box("wall", X - 1.015, X + 1.015, Y + 2.38, PORCH.high, PORCH.back, 176.3);
  for (const s of [-1, 1]) {
    b.shapes.box("wall", X + s, s < 0 ? PORCH.west : PORCH.east, low, PORCH.high, PORCH.back, 176.5);
    b.box(S.frameBlack, X + s * 1.015 - 0.045, X + s * 1.015 + 0.045, Y, Y + 2.4, 176.07, 176.39);
  }
  b.box(S.frameBlack, X - 1.05, X + 1.05, Y + 2.35, Y + 2.41, 176.07, 176.39);
  exitSign(b, X, Y + 2.63, 176.52, "z");
  plate(b, "z", A.north, 1, X - 2.95, Y + 1.63, ["UNIVERSITY MEMORIAL CENTER", "TRUMBO COURT   ↑"], 2.18, 0.46);
  plate(b, "z", A.north, 1, X + 2.95, Y + 1.63, ["NORTH EXIT", "NORLIN QUAD   ↑"], 2.18, 0.46);
  // MODEL: five by five lights above the doors, 4.1 m wide.
  const [w0, w1, h0, h1] = [-82.5, -78.4, 5.7, 9.5];
  slab(b, daylight, "z", A.north, 1, w0, w1, h0, h1, 0.02, 0.04);
  b.lamp(daylight, [(w0 + w1) / 2, (h0 + h1) / 2, A.north + 0.3], [w1 - w0, 0, 0], [0, h1 - h0, 0], 7, [0.82, 0.91, 1], false);
  for (let i = 0; i <= 5; i++) {
    const x = w0 + ((w1 - w0) * i) / 5,
      y = h0 + ((h1 - h0) * i) / 5;
    slab(b, S.frameBlack, "z", A.north, 1, x - 0.035, x + 0.035, h0, h1, 0.03, 0.1);
    slab(b, S.frameBlack, "z", A.north, 1, w0, w1, y - 0.035, y + 0.035, 0.03, 0.1);
  }
  b.ceiling(S.white, A.west, A.east, A.north, A.lobby, A.lobbyTop);
  b.wall(S.creamPlain, "z", A.lobby, 1, A.west, A.east, A.lobbyTop, A.top, [], { density: 4 });
  yield;

  westSide(b);
  yield;
  eastSide(b);
  skirting(b, "x", A.west, 1, A.north, PIERS[0] - PIER.half, Y, S.stoneBase, 0.16);
  for (const [z0, z1] of [[A.north, CORRIDOR.north], [CORRIDOR.south, STAIR.foot]]) skirting(b, "x", WOOD, -1, z0, z1, Y, S.stoneBase, 0.16);
  plate(b, "x", WOOD, -1, (CORRIDOR.north + CORRIDOR.south) / 2, CORRIDOR.top + 0.34, ["DINING"], 2.6, 0.44, { back: "#2a2320" }, 160);
  // PHOTO: a wooden edge runs round the corridor's opening.
  slab(b, honeyRail, "x", A.east, -1, CORRIDOR.north - 0.07, CORRIDOR.south + 0.07, CORRIDOR.top, CORRIDOR.top + 0.07, 0, 0.33);
  for (const z of [CORRIDOR.north - 0.035, CORRIDOR.south + 0.035]) slab(b, honeyRail, "x", A.east, -1, z - 0.035, z + 0.035, Y, CORRIDOR.top, 0, 0.33);
  framed(b, "x", A.west, 1, 177.8, Y + 1.85, 1.9, 1.35, 1, S.frameBlack);
  yield;

  stair(b);
  // The second floor starts at the head of the stair. PHOTO: a deep wood front under black bars.
  b.floor(redSlab, A.west, A.east, STAIR.head, A.south, UP);
  b.ceiling(S.white, A.west, STAIR.west, STAIR.head, A.south, UNDER);
  balconyClock(b);
  b.wall(fascia, "z", STAIR.head, -1, A.west, STAIR.west, UNDER, UP);
  // PHOTO: a deeper band along its top and another along its foot.
  b.box(honeyRail, A.west + PIER.out, STAIR.west, UP - 0.145, UP + 0.035, STAIR.head - 0.04, STAIR.head + 0.1);
  b.box(honeyRail, A.west + PIER.out, STAIR.west, UNDER - 0.015, UNDER + 0.15, STAIR.head - 0.03, STAIR.head);
  b.wall(splitStone, "x", STAIR.west, -1, STAIR.head, A.south, Y, UNDER);
  relief(b, "x", STAIR.west, -1, STAIR.head, A.south - 0.1, Y + 0.16, UNDER, 71, 0.4, (z, y) => Math.abs(z - ELEVATOR) > 1.1 || y > Y + 2.85);
  skirting(b, "x", STAIR.west, -1, STAIR.foot, A.south, Y, S.stoneBase, 0.16);
  passageEnd(b);
  b.wall(S.creamPlain, "z", A.south, -1, A.west, A.east, UP, CROSS.low);
  b.ceiling(S.white, A.west, A.east, CROSS.z, A.south, CROSS.low);
  // PHOTO: smooth grey stone over the opening, then rough stone with two windows left of the middle.
  const windows = [-80.25, -78.2].map((x) => [x - 0.7, x + 0.7, UP + 5.2, UP + 6.9] as const);
  b.wall(greyStone, "z", CROSS.z, -1, A.west, A.east, CROSS.low, CROSS.stone);
  b.wall(splitStone, "z", CROSS.z, -1, A.west, A.east, CROSS.stone, PIER_TOP, windows);
  b.wall(S.creamPlain, "z", CROSS.z, -1, A.west, A.east, PIER_TOP, A.top, [], { density: 4 });
  slab(b, greyStone, "z", CROSS.z, -1, A.west, A.east, PIER_TOP - 0.15, PIER_TOP + 0.1, 0, 0.1);
  slab(b, greyStone, "z", CROSS.z, -1, A.west, A.east, CROSS.stone - 0.06, CROSS.stone + 0.03, 0, 0.06);
  relief(b, "z", CROSS.z, -1, A.west + 0.3, A.east, CROSS.stone + 0.05, PIER_TOP - 0.2, 83, 0.3, (s, y) => !windows.some(([a, c, low, high]) => s > a - 0.65 && s < c + 0.65 && y > low - 0.3 && y < high + 0.3));
  for (const [a, c, low, high] of windows) {
    b.reveal(greyStone, "z", CROSS.z, CROSS.z + 0.25, [a, c, low, high]);
    b.wall(brightSky, "z", CROSS.z + 0.24, -1, a, c, low, high);
    for (const [p, q, y0, y1] of [[a - 0.16, a, low - 0.16, high + 0.16], [c, c + 0.16, low - 0.16, high + 0.16], [a, c, low - 0.16, low], [a, c, high, high + 0.16]]) slab(b, greyStone, "z", CROSS.z, -1, p, q, y0, y1, 0, 0.06);
    for (const x of [a + 0.02, c - 0.02]) b.box(greenFrame, x - 0.02, x + 0.02, low, high, CROSS.z + 0.15, CROSS.z + 0.23);
    for (const y of [low + 0.02, high - 0.02]) b.box(greenFrame, a, c, y - 0.02, y + 0.02, CROSS.z + 0.15, CROSS.z + 0.23);
    b.box(S.frameWhite, (a + c) / 2 - 0.018, (a + c) / 2 + 0.018, low, high, CROSS.z + 0.17, CROSS.z + 0.23);
  }
  balustrade(b, [A.west + PIER.out, UP + 0.02, STAIR.head + 0.05], [STAIR.west + CURB / 2, UP + 0.02, STAIR.head + 0.05]);
  b.shapes.fence("block", [[A.west, UP, STAIR.head + 0.05], [STAIR.west + CURB / 2, UP, STAIR.head + 0.05]], 1.6);
  // PHOTO: a sunset-coloured banner about 2 by 0.7 m hangs from the balcony's cap. CU's rules allow 0.9 by 2.4 m. The words
  // and the plain hills are our own.
  b.picture(S.ink, [-82.7, UP + 0.72, STAIR.head - 0.042], [-2.1, 0, 0], [0, 0.72, 0], 150, (g, wide, high) => {
    const sky = g.createLinearGradient(0, 0, 0, high);
    for (const [at, color] of [[0, "#d8489f"], [0.4, "#ee8a62"], [0.58, "#7a4a9c"], [1, "#3c2f6e"]] as const) sky.addColorStop(at, color);
    g.fillStyle = sky;
    g.fillRect(0, 0, wide, high);
    g.fillStyle = "#56654a";
    g.beginPath();
    for (const [x, y] of [[0, 1], [0, 0.84], [0.25, 0.76], [0.55, 0.85], [0.8, 0.78], [1, 0.83], [1, 1]]) g.lineTo(x * wide, y * high);
    g.fill();
    g.translate(0, high * 0.1);
    lettering(["WELCOME", "TO THE UMC"], { ink: "#ffffff", size: 0.78, weight: 700 })(g, wide, high * 0.66);
  });
  balconySeats(b, UP, STAIR.head + 0.85);
  // Places the plan names but this pass leaves shut.
  closedFront(b, "z", A.south, -1, -83.4, -78, UP, ["GLENN MILLER LOUNGE"], 2.5);
  closedFront(b, "x", WOOD, -1, 216.2, 219.8, UP, ["GLENN MILLER BALLROOM"], 2.4);
  // PHOTO: the space under the balcony is bright.
  for (const z of [215.5, 218, 220.6]) for (const x of [-83.9, -81.3]) downlight(b, S.bulb, S.frameWhite, x, UNDER, z, 1.4, 0.1);
  for (const x of [-83.6, -80.7, -77.8]) downlight(b, S.bulb, S.frameWhite, x, CROSS.low, 220.8, 1.5, 0.1);
  yield;

  // SURVEY: the place and size of the roof light. GUESS: a pale panel stands in for its glass, since the scan shows only a flat top.
  const { west, east, north, south, top } = ROOF_LIGHT;
  b.ceiling(S.white, A.west, A.east, A.lobby, A.south, A.top, [[[west, north], [east, north], [east, south], [west, south]]]);
  b.wall(S.white, "x", west, 1, north, south, A.top, top, [], { density: 4 });
  b.wall(S.white, "x", east, -1, north, south, A.top, top, [], { density: 4 });
  b.wall(S.white, "z", north, 1, west, east, A.top, top, [], { density: 4 });
  b.wall(S.white, "z", south, -1, west, east, A.top, top, [], { density: 4 });
  b.ceiling(daylight, west, east, north, south, top);
  const bays = 6,
    long = (south - north) / bays;
  for (let i = 0; i < bays; i++) {
    const z = north + (i + 0.5) * long;
    b.lamp(daylight, [(west + east) / 2, top - 0.1, z], [east - west, 0, 0], [0, 0, long], 26, [0.9, 0.95, 1], false);
    if (i) b.box(S.frameBlack, west, east, top - 0.3, top, z - long / 2 - 0.06, z - long / 2 + 0.06);
  }
  // Thinner bars between the beams. GUESS, like the beams.
  for (let i = 0; i < bays * 3; i++) if (i % 3) b.box(S.frameBlack, west, east, top - 0.09, top, north + (i * long) / 3 - 0.02, north + (i * long) / 3 + 0.02);
  b.box(S.frameBlack, (west + east) / 2 - 0.025, (west + east) / 2 + 0.025, top - 0.09, top, north, south);

  // PHOTO: lamps hang close to the walls, about four metres up, and higher over the balcony. GUESS: one in every bay.
  for (const z of [183.2, 188.8, 194.4, 200, 205.6, 211.2]) dishLamp(b, A.west + 1.15, Y + 4.1, z, A.west + 0.3, 10.9);
  for (const z of [183.2, 194.8, 200, 205.6]) dishLamp(b, A.east - 1.15, Y + 4.1, z, A.east, 10.9);
  dishLamp(b, A.east - 1.15, Y + 8, 211.2, A.east, 14.6);
  dishLamp(b, A.west + 1.15, Y + 8, 214.5, A.west + 0.33, 14.6);
  dishLamp(b, A.east - 1.15, Y + 8, 214.5, A.east - 0.33, 14.6);

  // PHOTO: figs on the balcony and beside the west piers, and posters near the foot of the stair. GUESS: the benches.
  fig(b, -83.4, UP, 214.75, 2.6, 0.85, 5, 680);
  fig(b, -84.55, Y, 208.4, 2.25, 0.6, 6);
  fig(b, -84.55, Y, 214, 2.1, 0.55, 7);
  fig(b, -84.55, Y, 186, 2.25, 0.6, 8);
  for (const z of [191.6, 197.2]) bench(b, -84.7, z);
  easel(b, -76.95, 199.3, ["STUDENT", "EVENTS", "THIS WEEK"], "#f1ead9", "#7a4a1d");
  rollUp(b, -84.3, 202.8, [["GOOD TO", "SEE YOU"], ["BOOK STORE", "COURSE MATERIALS"], ["UNIVERSITY", "MEMORIAL CENTER"]]);
}
