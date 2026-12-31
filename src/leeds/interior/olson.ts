import type { Builder, Hole } from "../../interiors/build.ts";
import type { P3 } from "../../interiors/collider.ts";
import { beam, chair, flight, glazing, lounger, Piece, plant, rail, roundTable, sofa, stool, table, tube } from "../../interiors/parts.ts";
import { diffuser, exitSign, framed, led, light, plate, shutDoor, skirting, sprinklers } from "./common.ts";
import { HALL, L2, L3, S } from "./plan.ts";

// The Olson Atrium in Rustandy and the Caruso Connection lounge above its west end. Solved from the 2021 photo that
// looks east, the photo from the stair and two lounge photos, against the shell's measured windows and doors.

export const OLSON = { x0: 615.2, x1: 644.5, z0: 263.4, z1: 277 };
/** The part that is open up to the ceiling. */
const OPEN = { x0: 629.6, x1: 639.4, z0: 268.5 };
/** Edge of level 2, and the grey wall that ends it on the west. */
const EDGE = 274.8;
const GREY = 630.2;
const STAIR = { x0: 637.4, x1: 641 };
/** The upper stair: `a` and `b` are the two flights from north to south. Solved foot, common step size. */
export const UPPER = (() => {
  const rise = (L3 - L2) / 24;
  const run = 0.28;
  const turn = 643.25;
  return { rise, run, turn, land: L2 + 14 * rise, foot: turn - 13 * run, head: turn - 9 * run, a0: 275.54, a1: 276.84, b0: 274.2, b1: 275.5 };
})();
const SKY = -1.3;
/** Ceiling of the tall west part of the lounge, and where it ends. */
const LOFT = 3.2;
const LOFT_X = 621.1;
/** Middle of the glass in the tall windows and side lights, west and east. */
const PANE = [OLSON.x0 - 0.55, OLSON.x1 + 0.55] as const;
/** Tall window columns on both fronts, north to south. */
export const LIGHTS = [[265.4, 267.1], [268, 269.7], [270, 271.7], [272, 273.7], [274.65, 276.3]] as const;
/** Windows beside the doors. */
const SIDE = [[265.5, 266.9], [274.7, 276.1]] as const;
export const DOOR = { z0: 268.4, z1: 273.2, high: 2.55, leaves: [269.78, 271.82], wide: 1.08 };
/** Openings between level 2 and the cafe. */
export const PASS: Hole[] = [[630.4, 633, L2, L2 + 2.75], [634, 637.4, L2, L2 + 2.75]];

export function olson(b: Builder) {
  const { x0, x1, z0, z1 } = OLSON;
  const section = b.enter("olson", [x0, x1, HALL, SKY, z0, z1], [634, HALL + 1.8, 270]);
  const under = L3 - 1.3;

  b.floor(S.plank, x0, x1, z0, EDGE, HALL);
  // North wall with the glass onto the passage: 8 panes, then 4, over a low sill.
  const north: Hole[] = [[624, 632.5, -8.65, -5.5], [634, 638, -8.65, -5.5]];
  b.wall(S.white, "z", z0, 1, x0, x1, HALL, under, north);
  for (const hole of north) {
    b.reveal(S.white, "z", z0, 263.02, hole);
    const count = Math.round(hole[1] - hole[0]);
    const cuts = Array.from({ length: count - 1 }, (_, i) => hole[0] + ((i + 1) * (hole[1] - hole[0])) / count);
    glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "z", at: 263.1, from: hole[0], to: hole[1], low: hole[2], high: hole[3], cuts, size: 0.065 });
    b.box(S.white, hole[0], hole[1], -6.98, -6.65, 263.06, z0 + 0.06);
  }
  plate(b, "z", z0, 1, 633.4, -7.92, ["Olson Atrium"], 1, 0.16, { ink: "#4b5157", size: 0.8 }, 170);
  b.box(S.screen, 633.55, 633.98, -8.62, -8.1, z0, z0 + 0.03);
  // Stepped piers in the west part, with a grey plaque between them. The 2021 photo gives their edges; their depth is a guess.
  for (const [p, q] of [[618.64, 619.91], [622.47, 623.93]]) b.box(S.white, p, q, HALL, under, z0, z0 + 0.3, { skip: "dun", stop: "block" });
  b.box(S.edge, 621.8, 622.4, -8.85, -7.93, z0, z0 + 0.02, { skip: "n" });

  // End walls.
  for (const [at, face, out] of [[x0, 1, PANE[0]], [x1, -1, PANE[1]]] as const) {
    const west = at === x0;
    const low: Hole[] = SIDE.map(([a, c]) => [a, c, HALL + 0.65, HALL + 4.25]);
    const door: Hole = [DOOR.z0, DOOR.z1, HALL, HALL + DOOR.high];
    b.wall(S.white, "x", at, face, z0, west ? EDGE : z1, HALL, under, west ? [low[0], door] : [...low, door]);
    for (const hole of west ? [low[0]] : low) {
      b.reveal(S.white, "x", at, out, hole);
      glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "x", at: out, from: hole[0], to: hole[1], low: hole[2], high: hole[3], cuts: [(hole[0] + hole[1]) / 2], size: 0.07 });
      b.box(S.white, Math.min(at, out), Math.max(at, out), HALL + 2.61, HALL + 2.93, hole[0], hole[1], { skip: west ? "w" : "e" });
    }
    b.reveal(S.white, "x", at, out, door, false);
    b.floor(S.plank, Math.min(at, out) - (west ? 0.5 : 0), Math.max(at, out) + (west ? 0 : 0.5), DOOR.z0, DOOR.z1, HALL);
    // Two doors with fixed glass beside and between them.
    const half = DOOR.wide / 2;
    const jambs = DOOR.leaves.flatMap((z) => [z - half - 0.03, z + half + 0.03]);
    const flat = at + face * -0.2;
    for (const [p, q] of [[DOOR.z0, jambs[0]], [jambs[1], jambs[2]], [jambs[3], DOOR.z1]]) glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "x", at: flat, from: p, to: q, low: HALL, high: HALL + DOOR.high, size: 0.06 });
    b.box(S.frameBlack, flat - 0.06, flat + 0.06, HALL + DOOR.high - 0.09, HALL + DOOR.high, DOOR.z0, DOOR.z1);
    // Dark glass above the doors. In the photo it mirrors the hall, because the entrance lobby's roof is behind it.
    b.box(S.frameBlack, Math.min(at, at + face * 0.05), Math.max(at, at + face * 0.05), HALL + DOOR.high, under - 0.03, DOOR.z0, DOOR.z1, { skip: west ? "w" : "e" });
    for (const [p, q] of [[DOOR.z0, jambs[0]], [jambs[0], jambs[1]], [jambs[1], jambs[2]], [jambs[2], jambs[3]], [jambs[3], DOOR.z1]]) b.wall(S.mirrorGlass, "x", at + face * 0.055, face, p + 0.04, q - 0.04, HALL + DOOR.high + 0.12, under - 0.13, [], { stop: null });
    exitSign(b, at + face * 0.12, under - 0.25, 270.8, "x");
    skirting(b, "x", at, face, z0, DOOR.z0, HALL);
    skirting(b, "x", at, face, DOOR.z1, west ? EDGE : z1, HALL);
  }
  skirting(b, "z", z0, 1, x0, x1, HALL);

  // Grey wall with the screen, and the wall below level 2.
  b.wall(S.grey, "z", EDGE, -1, x0, GREY, HALL, under);
  skirting(b, "z", EDGE, -1, x0, 626.3, HALL);
  b.box(S.screen, 627.7, 629.75, HALL + 1.24, HALL + 2.42, EDGE - 0.06, EDGE);
  b.box(S.frameBlack, 627.66, 629.79, HALL + 1.2, HALL + 2.46, EDGE - 0.045, EDGE - 0.004);
  for (const [x, w] of [[630.02, 0.07], [629.86, 0.05]]) b.box(S.quartz, x - w, x + w, HALL + 1.2, HALL + 1.32, EDGE - 0.015, EDGE);
  b.wall(S.white, "x", GREY, 1, EDGE, z1, HALL, L3 + 0.0);
  b.wall(S.white, "z", EDGE, -1, GREY, STAIR.x0, HALL, L2);
  b.wall(S.white, "z", EDGE, -1, STAIR.x1, x1, HALL, L2 - 0.02);

  // Ceilings: tile below the gallery and the lounge, and a high one over the middle.
  b.ceiling(S.bigTile, x0, OPEN.x0, z0, EDGE, under);
  b.wall(S.grey, "z", EDGE, -1, OPEN.x0, GREY, under, SKY);
  b.wall(S.white, "x", GREY, 1, EDGE, z1, L3, SKY);
  b.ceiling(S.bigTile, OPEN.x0, OPEN.x1, z0, OPEN.z0, under);
  b.ceiling(S.bigTile, OPEN.x1, x1, z0, UPPER.b0, under);
  b.ceiling(S.bigTile, OPEN.x1, UPPER.head, UPPER.b0, UPPER.b1, under);
  b.ceiling(S.bigTile, OPEN.x0, x1, OPEN.z0, z1, SKY);
  b.ceiling(S.bigTile, OPEN.x1, x1, z0, OPEN.z0, SKY);
  // Faces of the floor above, and its guard rails.
  const face = (axis: "x" | "z", at: number, way: 1 | -1, p: number, q: number, top = L3 + 0.12) => b.wall(S.white, axis, at, way, p, q, under, top);
  face("z", OPEN.z0, 1, OPEN.x0, OPEN.x1);
  face("x", OPEN.x0, 1, OPEN.z0, z1);
  face("x", OPEN.x1, -1, OPEN.z0, 272.1);
  const end = UPPER.b1;
  b.wall(S.white, "x", OPEN.x1 - 0.02, -1, 272.1, end, under - 0.42, L3 + 1.05);
  b.box(S.white, OPEN.x1 - 0.02, OPEN.x1 + 0.12, under - 0.42, L3 + 1.05, 272.1, end, { skip: "w" });
  b.box(S.white, OPEN.x1 + 0.12, UPPER.head, L3, L3 + 1.05, end - 0.12, end);
  b.box(S.oak, OPEN.x1 - 0.05, OPEN.x1 + 0.14, L3 + 1.05, L3 + 1.1, 272.08, end + 0.02);
  b.box(S.oak, OPEN.x1 + 0.14, UPPER.head, L3 + 1.05, L3 + 1.1, end - 0.14, end + 0.02);
  b.shapes.fence("block", [[OPEN.x1, L3, 272.1], [OPEN.x1, L3, end], [UPPER.head, L3, end]], 1.6);
  const cable = { post: S.rail, cap: S.oak, cables: 0.095, every: 1.45, high: 1.07, capSize: [0.075, 0.045] as const };
  const lift = L3 + 0.1;
  rail(b, { ...cable, high: 0.97, line: [[OPEN.x1 + 0.06, lift, 272.1], [OPEN.x1 + 0.06, lift, OPEN.z0 - 0.06], [OPEN.x0 - 0.06, lift, OPEN.z0 - 0.06], [OPEN.x0 - 0.06, lift, z1]] });

  // South wall over the openings to the cafe, with the long video wall.
  b.wall(S.white, "z", z1, -1, GREY, x1, L2 - 0.02, SKY, PASS, { density: 8 });
  for (const hole of PASS) {
    b.reveal(S.white, "z", z1, 277.4, hole, false);
    b.floor(S.plankTurned, hole[0], hole[1], z1, 277.4, L2);
    b.box(S.steel, hole[0], hole[1], hole[3] - 0.03, hole[3], z1 + 0.12, z1 + 0.28);
  }
  b.box(S.screen, GREY + 0.15, 639.2, HALL + 5.87, HALL + 8.1, z1 - 0.05, z1);

  // Level 2 in front of the cafe. A bar keeps people out of the window beside it.
  b.box(S.rail, x1 - 0.06, x1 - 0.02, L2 + 1.02, L2 + 1.06, EDGE, z1);
  b.shapes.fence("block", [[x1, L2, EDGE], [x1, L2, z1]], 1.6);
  b.floor(S.step, GREY, x1, EDGE, z1, L2);
  rail(b, { ...cable, line: [[GREY + 0.05, L2, EDGE + 0.05], [STAIR.x0, L2, EDGE + 0.05]] });
  rail(b, { ...cable, line: [[STAIR.x1, L2, EDGE + 0.05], [x1 - 0.02, L2, EDGE + 0.05]] });

  // Wide grey steps with three oak handrails.
  const steps = 12;
  const rise = (L2 - HALL) / steps;
  const run = 0.3;
  const foot = EDGE - (steps - 1) * run;
  const mid = (STAIR.x0 + STAIR.x1) / 2;
  flight(b, { foot: [mid, HALL, foot], way: "s", wide: STAIR.x1 - STAIR.x0, steps, rise, run, tread: S.step, riser: S.step, nose: S.stepDark });
  for (const x of [STAIR.x0, STAIR.x1]) {
    // Closed side of the stair.
    const p: P3[] = [[x, HALL, foot], [x, HALL, EDGE], [x, L2, EDGE], [x, HALL + rise, foot]];
    b.face(S.white, x === STAIR.x0 ? [p[0], p[1], p[2], p[3]] : [p[3], p[2], p[1], p[0]]);
    b.shapes.face("wall", p);
  }
  const hand = (x: number, low: number, posts: boolean) => {
    const y = (z: number) => HALL + rise + ((z - foot) / ((steps - 1) * run)) * (L2 - HALL - rise);
    if (posts) rail(b, { ...cable, line: [[x, y(foot + 0.6), foot + 0.6], [x, L2, EDGE]] });
    tube(b, S.oak, [[x, HALL + 0.02, foot - 0.3], [x, HALL + low, foot - 0.3], [x, y(foot) + low - 0.05, foot], [x, L2 + low - 0.05, EDGE]], 0.022, 8);
    b.shapes.fence("block", [[x, HALL, foot - 0.3], [x, HALL + rise, foot], [x, L2, EDGE]], 1.6);
    for (const t of [0.12, 0.5, 0.85]) {
      const z = foot + t * (steps - 1) * run;
      tube(b, S.rail, [[x, y(z) - 0.1, z], [x, y(z) + low - 0.05, z]], 0.012, 6);
    }
  };
  hand(STAIR.x0 + 0.06, 0.9, true);
  hand(STAIR.x1 - 0.06, 0.9, false);
  hand(mid, 0.9, false);
  // The east side has a solid half wall with an oak cap.
  const start = foot + 0.9;
  const slope = (z: number) => HALL + rise + ((z - foot) / ((steps - 1) * run)) * (L2 - HALL - rise);
  beam(b, S.white, [STAIR.x1, slope(start), start], [STAIR.x1, L2, EDGE], 0.12, 1.05, -0.1);
  beam(b, S.oak, [STAIR.x1, slope(start), start], [STAIR.x1, L2, EDGE], 0.14, 0.045, 0.95);

  seating(b);
  upperStair(b, under);
  desk(b);

  // Tall oak tables with stools, and blue chairs by the glass.
  const high = (x: number, z: number) => {
    table(new Piece(b, x, HALL, z), S.oak, S.oakUp, 2.4, 0.76, 0.95, { slab: 0.05 });
    for (const s of [-0.8, 0, 0.8]) {
      stool(new Piece(b, x + s, HALL, z + 0.52), S.blue, S.blue, S.steel);
      stool(new Piece(b, x + s, HALL, z - 0.52, Math.PI), S.blue, S.steel, S.steel);
    }
  };
  high(630.2, 266.9);
  high(634.6, 266.5);
  high(638.6, 265.6);
  high(621.3, 266.4);
  for (const [x, z] of [[636, 264.35], [628.6, 264.35], [626, 264.35]]) {
    postTable2(b, x, z);
    for (const s of [-0.62, 0.62]) chair(new Piece(b, x + s, HALL, z, s > 0 ? Math.PI / 2 : -Math.PI / 2), S.blue, S.steel);
  }
  for (const [x, z, t, skin] of [[642.7, 265.6, 2.2, S.blue], [643.3, 267.2, 0.9, S.blue], [642.4, 273.6, 2.7, S.hide], [643.3, 273.9, 3.6, S.blue], [617.7, 265.2, 0.4, S.blue], [619.1, 264.9, -0.6, S.blue], [617.1, 267, 2.4, S.hide]] as const) lounger(new Piece(b, x, HALL, z, t), skin, S.steel);
  roundTable(new Piece(b, 618.3, HALL, 266.3), S.tableTop, S.steel, 0.4, 0.42);
  new Piece(b, 644.1, HALL, 268.05).drum(S.bin, 0, 0, 0, 0.75, 0.2, 18).block(-0.2, 0.2, -0.2, 0.2);
  b.box(S.rust, x1 - 0.03, x1, HALL + 1.15, HALL + 1.27, 268.15, 268.23);

  // Long lamps, scattered as in the photo.
  for (const [x, z] of [[637.4, 270.6], [641.9, 270.6], [632.8, 270.6], [639.8, 273.1], [635.2, 273.1], [642.6, 273.2], [630.6, 273.1], [638.2, 275.7], [633.6, 275.7]]) led(b, x, SKY, z, 2.3, "x", 2.2);
  for (let i = 0; i < 9; i++) {
    const x = 617.2 + i * 3.1;
    led(b, x, under, i % 2 ? 265 : 266.9, 2.3, "x", 1.35);
    if (x < OPEN.x0 - 1) led(b, x, under, i % 2 ? 269.6 : 271.9, 2.3, "x", 1.35);
  }
  for (const [x, z] of [[641, 269.4], [643.2, 269.4], [641, 271.6], [643.2, 271.6], [641.6, 273.6], [643.6, 273.6]]) light(b, x, under, z, 0.9);
  for (const [x, z] of [[632, 268], [636, 268], [637.8, 266]]) light(b, x, under, z, 0.5);
  // Square diffusers and sprinklers between the lamps, as in the photo.
  for (const [x, z] of [[632.6, 272], [636.9, 271.9], [640.9, 274.6], [634.4, 274.4]]) diffuser(b, x, SKY, z);
  for (const [x, z] of [[618.8, 268], [622.4, 273.2], [625, 268], [628, 268.2], [635.6, 267.6], [642.1, 267.6]]) diffuser(b, x, under, z);
  sprinklers(b, [[631.6, 274.4], [635.2, 271.4], [638.8, 274.4]], SKY);
  sprinklers(b, [[617, 271], [620.6, 268.2], [623.6, 270.8], [626.8, 268.2], [633.6, 267.7], [639.4, 267.7]], under);
  // Air slots on the faces of the floor above, the projector and the hanging exit sign, from the same photo.
  for (const z of [270.85, 271.9]) b.box(S.darkLouvre, OPEN.x0, OPEN.x0 + 0.012, -5.19, -5.01, z - 0.16, z + 0.16, { skip: "w" });
  for (const x of [629.95, 633.94]) b.box(S.darkLouvre, x - 0.16, x + 0.16, -5.09, -4.88, OPEN.z0, OPEN.z0 + 0.012, { skip: "n" });
  b.box(S.frameWhite, 633.62, 634.08, -5.48, -5.3, OPEN.z0 + 0.05, OPEN.z0 + 0.4);
  b.box(S.steel, 633.82, 633.88, -5.3, -5.16, OPEN.z0, OPEN.z0 + 0.2);
  exitSign(b, 633.6, under - 0.14, 266.8, "x");
  for (const z of [269.9, 271.5]) b.box(S.bin, OPEN.x1 - 0.012, OPEN.x1, L3 - 0.75, L3 - 0.5, z - 0.16, z + 0.16, { skip: "e" });
  lounge(b);
  b.resume(section);
}

function postTable2(b: Builder, x: number, z: number) {
  const p = new Piece(b, x, HALL, z);
  p.box(S.oak, -0.35, 0.35, 0.71, 0.74, -0.35, 0.35).drum(S.steel, 0, 0, 0.02, 0.71, 0.04, 12).box(S.steel, -0.25, 0.25, 0, 0.02, -0.25, 0.25, "d").block(-0.35, 0.35, -0.35, 0.35);
}

/** Stepped oak seating beside the stair. */
function seating(b: Builder) {
  const [x0, x1] = [630.45, 637.34];
  const front = 271.95;
  const second = 272.95;
  const [low, high] = [HALL + 0.45, HALL + 0.85];
  // First bench.
  b.box(S.oakDeck, x0, x1, low - 0.05, low, front, second);
  b.box(S.oak, x0, x1, HALL, low - 0.05, front + 0.02, front + 0.05, { skip: "dus" });
  b.box(S.oakUp, x1 - 0.03, x1, HALL, high, front + 0.02, EDGE - 0.01, { skip: "dw" });
  b.box(S.oakUp, x0, x0 + 0.03, HALL, high, front + 0.02, EDGE - 0.01, { skip: "de" });
  // Second level.
  b.box(S.oakDeck, x0, x1, high - 0.05, high, second, EDGE - 0.005, { skip: "s" });
  b.box(S.oak, x0, x1, low, high - 0.05, second + 0.02, second + 0.05, { skip: "dus" });
  // Leaning cushions: blue on the first bench, grey-brown on the second.
  const cushions = (skin: typeof S.taupe, from: number, to: number, count: number, y: number, z: number, tall: number) => {
    const w = (to - from) / count;
    for (let i = 0; i < count; i++) b.box(skin, from + i * w + 0.012, from + (i + 1) * w - 0.012, y, y + tall, z - 0.09, z + 0.05);
  };
  cushions(S.blueCushion, x0 + 0.35, x1 - 0.15, 6, low, second - 0.02, 0.5);
  cushions(S.taupe, x0 + 0.1, 633.6, 3, high, 273.95, 0.44);
  b.box(S.oakDeck, x0, 633.7, high, high + 0.36, 274.02, EDGE - 0.006, { skip: "ds" });
  // Bench along the wall under level 2.
  b.box(S.oak, 634.1, 637.1, high + 0.3, high + 0.36, 274.35, EDGE - 0.006);
  cushions(S.slate, 634.12, 637.08, 4, high + 0.36, EDGE - 0.08, 0.36);
  for (const x of [631.4, 633.2, 635, 636.6]) {
    const p = new Piece(b, x, HALL, front - 0.28);
    p.drum(S.tableTop, 0, 0, 0.66, 0.685, 0.2, 20).drum(S.steel, 0, 0, 0.012, 0.66, 0.017, 8).drum(S.steel, 0, 0, 0, 0.012, 0.17, 20);
  }
  // It can be climbed: a ramp for the first bench, then the deck.
  b.shapes.box("block", x0, x1, HALL, HALL + 1.6, front, EDGE);
}

/** The stair from level 2 to level 3: along the south wall to a landing at the east windows, then back behind the white
 * box. The photo from its foot fixes where it starts, and the photo that looks east shows the slope and the box. The
 * second flight is hidden there, so its place is worked out from the height that is left. */
function upperStair(b: Builder, under: number) {
  const { x1, z1 } = OLSON;
  const { turn, land, foot, head, a0, a1, b0, b1, rise, run } = UPPER;
  const wide = a1 - a0;
  const steps = { wide, rise, run, tread: S.stepDark, riser: S.stepDark, body: S.white, deep: 0.3 };
  flight(b, { ...steps, foot: [foot, L2, (a0 + a1) / 2], way: "e", steps: 14 });
  flight(b, { ...steps, foot: [turn, land, (b0 + b1) / 2], way: "w", steps: 10 });
  b.floor(S.stepDark, turn, x1, b0, z1, land);
  b.box(S.white, turn, x1, land - 0.3, land - 0.002, b0, z1, { skip: "ue" });
  // Walls around the opening in level 3.
  b.wall(S.white, "x", x1, -1, b0, z1, under, L3);
  b.wall(S.white, "z", b0, 1, head, x1, under, L3);
  b.box(S.white, turn, x1, land - 0.3, under, b0 - 0.1, b0, { skip: "ue" });
  b.wall(S.white, "x", head, 1, b0, b1, under, L3 - rise);
  b.wall(S.white, "z", b1, 1, OPEN.x1, head, under, L3);
  // The half wall with an oak cap on the south side, with a handrail on it.
  const cap = { post: S.rail, cap: S.oak, cables: 0.095, every: 1.4, capSize: [0.075, 0.045] as const };
  beam(b, S.white, [foot, L2 + rise, z1 - 0.08], [turn, land, z1 - 0.08], 0.14, 1, -0.05);
  beam(b, S.oak, [foot, L2 + rise, z1 - 0.08], [turn, land, z1 - 0.08], 0.16, 0.05, 0.95);
  tube(b, S.oak, [[foot - 0.3, L2 + 0.86, a1 - 0.05], [foot, L2 + 0.86 + rise, a1 - 0.05], [turn, land + 0.86, a1 - 0.05], [turn + 0.3, land + 0.86, a1 - 0.05]], 0.022, 8);
  // Stringer and guard toward the hall, then the guard of the second flight.
  beam(b, S.white, [foot, L2 + rise, a0], [turn, land, a0], 0.07, 0.4, -0.3);
  rail(b, { ...cap, line: [[foot, L2 + rise, a0], [turn, land, a0]], high: 1, grip: { skin: S.oak, high: 0.86, side: 1 } });
  rail(b, { ...cap, line: [[turn, land + rise, b1 - 0.02], [head, L3, b1 - 0.02]], high: 1 });
  rail(b, { ...cap, line: [[head, L3, b0 - 0.05], [x1, L3, b0 - 0.05]], high: 1.07 });
  // Nobody walks in under the stair.
  b.shapes.fence("block", [[foot + 2.2, L2, z1], [foot + 2.2, L2, a0], [x1, L2, a0]], 1.2);
  // A round column carries the corner of the box above.
  new Piece(b, 640.2, HALL, 274.2).drum(S.frameWhite, 0, 0, 0, under - HALL, 0.11, 18).block(-0.1, 0.1, -0.1, 0.1);
}

/** The welcome desk in oak, with a lower table inside. */
function desk(b: Builder) {
  const [x0, x1, z0, z1] = [626.45, 630.3, 271.45, 273.7];
  const top = HALL + 0.88;
  b.box(S.oak, x0, x1, HALL + 0.09, top - 0.05, z0, z0 + 0.09, { skip: "u" });
  b.box(S.oakUp, x0, x0 + 0.09, HALL + 0.09, top - 0.05, z0 + 0.09, z1, { skip: "u" });
  b.box(S.oakUp, x1 - 0.09, x1, HALL + 0.09, top - 0.05, z0 + 0.09, z1, { skip: "u" });
  b.box(S.oak, x0 - 0.01, x1 + 0.01, HALL, HALL + 0.08, z0 - 0.01, z0 + 0.09, { skip: "du" });
  b.box(S.dark, x0 + 0.01, x1 - 0.01, top - 0.05, top - 0.035, z0 + 0.01, z0 + 0.09, { skip: "du" });
  b.box(S.oak, x0, x1, top - 0.035, top, z0 - 0.005, z0 + 0.32);
  b.box(S.oak, x0, x0 + 0.32, top - 0.035, top, z0 + 0.32, z1);
  b.box(S.oak, x1 - 0.32, x1, top - 0.035, top, z0 + 0.32, z1);
  b.box(S.oak, x0 + 0.09, x1 - 0.09, HALL + 0.7, HALL + 0.73, z0 + 0.09, z0 + 0.75);
  for (const x of [627.7, 629.2]) {
    chair(new Piece(b, x, HALL, z0 + 1.35, 0.2), S.mesh, S.steel, false);
    b.box(S.screen, x - 0.26, x + 0.26, HALL + 0.85, HALL + 1.16, z0 + 0.42, z0 + 0.45);
    b.box(S.steel, x - 0.03, x + 0.03, HALL + 0.73, HALL + 0.87, z0 + 0.44, z0 + 0.46);
  }
  b.shapes.box("block", x0, x1, HALL, HALL + 1.6, z0, z1);
}

/** Level 3: the lounge behind the tall west windows, the gallery along the north side and the east balcony. */
function lounge(b: Builder) {
  const { x0, x1, z0, z1 } = OLSON;
  b.enter("lounge", [x0, x1, L3, LOFT, z0, z1], [622, L3 + 1.6, 270]);
  b.floor(S.lounge, x0, OPEN.x0, z0, z1, L3);
  b.floor(S.lounge, OPEN.x0, OPEN.x1, z0, OPEN.z0, L3);
  b.floor(S.lounge, OPEN.x1, x1, z0, UPPER.b0, L3);
  b.floor(S.lounge, OPEN.x1, UPPER.head, UPPER.b0, UPPER.b1, L3);
  b.ceiling(S.bigTile, x0, LOFT_X, z0, z1, LOFT);
  b.ceiling(S.bigTile, LOFT_X, OPEN.x0, z0, z1, SKY);
  b.ceiling(S.bigTile, OPEN.x0, OPEN.x1, z0, OPEN.z0, SKY);
  b.wall(S.white, "x", LOFT_X, -1, z0, z1, SKY, LOFT);
  // West wall: five columns of glass in two rows, with a beam between them.
  const rows = [[-3.92, -1.05], [-0.53, 2.95]] as const;
  const tall: Hole[] = LIGHTS.flatMap(([a, c]) => rows.map(([y0, y1]): Hole => [a, c, y0, y1]));
  b.wall(S.white, "x", x0, 1, z0, z1, L3, LOFT, tall, { density: 8 });
  for (const [i, hole] of tall.entries()) {
    b.reveal(S.white, "x", x0, PANE[0], hole);
    const upper = i % 2 === 1;
    glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "x", at: PANE[0], from: hole[0], to: hole[1], low: hole[2], high: hole[3], cuts: [(hole[0] + hole[1]) / 2], bars: [upper ? 0.45 : -3.38], size: 0.085, deep: 0.12 });
    // Grey roller blinds, partly down.
    b.box(S.bin, PANE[0] + 0.07, PANE[0] + 0.15, hole[3] - 0.09, hole[3], hole[0] + 0.02, hole[1] - 0.02);
    b.box({ ...BLIND }, PANE[0] + 0.09, PANE[0] + 0.1, hole[3] - (upper ? 0.62 : 0.5), hole[3] - 0.09, hole[0] + 0.05, hole[1] - 0.05);
  }
  b.box(S.dark, x0, x0 + 0.14, L3, L3 + 0.24, 264.6, 276.6, { skip: "dw" });
  b.shapes.box("block", x0, x0 + 0.14, L3, L3 + 1.6, 264.6, 276.6);
  // East wall over the doors.
  b.shapes.fence("block", [[x1, L3, 264.6], [x1, L3, 276.6]], 1.6);
  const east: Hole[] = LIGHTS.map(([a, c]) => [a, c, -3.92, SKY - 0.05]);
  b.wall(S.white, "x", x1, -1, z0, z1, L3, SKY, east);
  for (const hole of east) {
    b.reveal(S.white, "x", x1, PANE[1], hole);
    glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "x", at: PANE[1], from: hole[0], to: hole[1], low: hole[2], high: hole[3], cuts: [(hole[0] + hole[1]) / 2], bars: [-3.38], size: 0.085, deep: 0.12 });
  }
  b.wall(S.white, "z", z0, 1, x0, LOFT_X, L3, LOFT);
  b.wall(S.white, "z", z0, 1, LOFT_X, x1, L3, SKY);
  b.wall(S.white, "z", z1, -1, x0, LOFT_X, L3, LOFT);
  b.wall(S.white, "z", z1, -1, LOFT_X, GREY, L3, SKY);
  for (const [axis, at, face, from, to] of [["z", z0, 1, x0, x1], ["z", z1, -1, x0, OPEN.x0], ["x", x1, -1, z0, z1]] as const) skirting(b, axis, at, face, from, to, L3);
  // The bridge to Engineering lies behind these doors. It stays shut, because its inside is not in any photo.
  shutDoor(b, "z", z0, 1, 629.2, L3, undefined, { lite: true, skin: S.frameBlack });
  shutDoor(b, "z", z0, 1, 630.2, L3, undefined, { lite: true, skin: S.frameBlack });
  // The photo shows a black-framed glass screen with a pale shade along this wall. What is behind it is not known.
  const screen = (from: number, to: number, low: number) => {
    const count = Math.round((to - from) / 1.25);
    b.box(S.frameBlack, from, to, low, SKY - 0.05, z0, z0 + 0.02, { skip: "n" });
    for (let i = 0; i < count; i++) {
      const [p, q] = [from + (i * (to - from)) / count + 0.03, from + ((i + 1) * (to - from)) / count - 0.03];
      if (low < L3 + 1) b.box(S.mirrorGlass, p, q, low + 0.06, L3 + 2.2, z0 + 0.02, z0 + 0.024, { skip: "nwedu" });
      b.box(S.frameWhite, p, q, L3 + 2.26, SKY - 0.1, z0 + 0.02, z0 + 0.024, { skip: "nwedu" });
    }
  };
  screen(LOFT_X + 0.08, 628.6, L3 + 0.1);
  screen(628.6, 630.8, L3 + 2.2);
  screen(630.8, 632.1, L3 + 0.1);
  plate(b, "z", z0, 1, 632.75, L3 + 1.65, ["Engineering"], 0.9, 0.24, { back: "#2a2320" });
  plate(b, "z", z1, -1, 624.8, L3 + 1.75, ["Caruso Connection"], 2.4, 0.3, { ink: "#3a3f44" }, 150);

  // Furniture placed from the photo that looks south-west.
  table(new Piece(b, 617.2, L3, 276.2), S.oak, S.oakUp, 2.6, 0.7, 0.95, { slab: 0.05 });
  for (const s of [-0.75, 0, 0.75]) stool(new Piece(b, 617.2 + s, L3, 275.6, Math.PI), S.hide, S.oak, S.steel);
  for (const s of [-0.35, 0.25]) plant(new Piece(b, 617.0 + s, L3 + 0.95, 276.3), S.leaf, S.oakUp, S.soil, 0.26, 0.1, 0.22, s * 9);
  sofa(new Piece(b, 616.8, L3, 272.9, 0.35), S.tealHide, S.steel, 1.6);
  const low = new Piece(b, 617.1, L3, 270.9);
  low.drum(S.tableTop, 0, 0, 0.36, 0.385, 0.55, 32).drum(S.steel, 0, 0, 0.02, 0.36, 0.05, 12).drum(S.steel, 0, 0, 0, 0.02, 0.38, 28).block(-0.4, 0.4, -0.4, 0.4);
  lounger(new Piece(b, 616.2, L3, 269.6, 3.6), S.hide, S.steel);
  lounger(new Piece(b, 617.8, L3, 268.9, 4), S.hide, S.steel);
  for (const [x, z, t] of [[616.7, 266.2, -1.2], [618.6, 264.9, 0.3], [619.1, 266.8, 1.9]]) lounger(new Piece(b, x, L3, z, t), S.hide, S.steel);
  const other = new Piece(b, 617.5, L3, 266.4);
  other.drum(S.tableTop, 0, 0, 0.36, 0.385, 0.45, 28).drum(S.steel, 0, 0, 0, 0.36, 0.05, 12).block(-0.33, 0.33, -0.33, 0.33);
  table(new Piece(b, 622.1, L3, 265.2, 0), S.oak, S.oakUp, 2.6, 0.9, 0.95, { slab: 0.05 });
  for (const s of [-0.75, 0, 0.75]) {
    stool(new Piece(b, 622.1 + s, L3, 265.85), S.hide, S.oak, S.steel);
    stool(new Piece(b, 622.1 + s, L3, 264.55, Math.PI), S.hide, S.oak, S.steel);
  }
  for (const [x, z, t] of [[624.8, 266, 0.5], [626.2, 265.4, -0.9], [625, 274.6, 2.4], [626.6, 275, 3.7], [641.6, 265.8, 2.2], [643.2, 266.6, 1.2], [643, 271.6, 1.4]]) lounger(new Piece(b, x, L3, z, t), S.slate, S.steel);
  for (const [x, z] of [[616.0, 263.9], [643.9, 264], [624.0, 276.4]]) {
    const p = new Piece(b, x, L3, z);
    plant(p, S.leaf, S.pot, S.soil, 1.7, 0.5, 0.48, x);
    p.block(-0.25, 0.25, -0.25, 0.25);
  }
  for (const [x, z] of [[617.1, 275.6], [621.3, 274.2], [617.7, 271.2], [621.6, 269.6], [617.1, 267], [621.3, 265.2]]) led(b, x, LOFT, z, 2.3, "x", 2.1);
  for (const [x, z] of [[624.2, 275.2], [626, 272.4], [624.2, 269.6], [626, 266.6], [624.2, 264.8], [631.4, 266], [635.4, 265.4], [641.8, 265.6], [642.2, 268.4], [641.8, 272.4]]) led(b, x, SKY, z, 2.3, "x", 1.4);
  for (const [x, z] of [[625.1, 273.8], [625.1, 268.1], [633.4, 266.6], [642, 270.3]]) diffuser(b, x, SKY, z);
  sprinklers(b, [[623, 271], [627.6, 268.2], [637.6, 266.6]], SKY);
  for (const [x, z] of [[619.4, 272.8], [619.4, 267.2]]) diffuser(b, x, LOFT, z);
  // Prints on the long north wall are a guess.
  framed(b, "z", z0, 1, 635.4, L3 + 1.6, 1.6, 0.95, 3, S.oakUp);
  framed(b, "z", z0, 1, 638.4, L3 + 1.6, 1.6, 0.95, 1, S.oakUp);
}
const BLIND = { color: 0x77787b, fiber: 0.15, rough: 0.9 };
