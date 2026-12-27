import type { Builder, Flat, Hole } from "../../interiors/build.ts";
import type { P3 } from "../../interiors/collider.ts";
import { beam, chair, flight, glazing, lounger, Piece, plant, rail, roundTable, table, tube } from "../../interiors/parts.ts";
import type { Skin } from "../../interiors/skins.ts";
import { diffuser, exitSign, framed, led, light, pinboard, plate, shutDoor, skirting, sprinklers } from "./common.ts";
import { TABLES, SPINE } from "./atrium.ts";
import { wing } from "../openings.ts";
import { CEILING, L1, L2, lettering, S } from "./plan.ts";

// The William White business library on level 1, and the corridors that join it to the atrium and the cafe.
// Rooms, desk, stair and shelves stand where the library's own 2024 plan puts them, scaled on the surveyed wing.

export const LIB = { x0: 612.4, x1: 651.4, x2: 643.2, z0: 293.7, z1: 318.3, z2: 333.9 };
const TOP = L1 + 3.2;
/** Opening above the open stair. */
export const VOID = { x0: 623, x1: 632.7, z0: 314, z1: 317.4 };
/** Lower corridor from the tables to the library door. Its width is a guess. */
export const LOWER = { x0: 643.4, x1: 647.4, z0: LIB.z1 + 0.2, z1: 351 };
/** Windows in the east wall, from the outside model. The ceiling hides their top edge. */
export const DAYLIGHT: Hole[] = wing.eastBase.map(({ a, w, y0 }): Hole => [a - w / 2, a + w / 2, y0, TOP - 0.06]).filter(([from, to]) => from > LIB.z0 && to < LIB.z1);
export const LIBRARY_DOOR = { x: 644.6, z: LIB.z1 + 0.1 };

const books = (color: number): Skin => ({ color, joint: [0.042, 0.345, 0.006], seam: 0.25, vary: 0.42, rough: 0.8 });
const shelves = [books(0x8a5a44), books(0x55697a), books(0x7a7460), books(0x5c4552)];
const shelfSteel: Skin = { color: 0xcfcabd, rough: 0.5 };
const libraryDark: Skin = { color: 0x2a2d33, wood: -0.3, rough: 0.6 };

export function lowerCorridor(b: Builder) {
  const { x0, x1, z0, z1 } = LOWER;
  const top = L1 + CEILING;
  b.enter("lower", [x0, x1, L1, top, z0, z1]);
  b.floor(S.charcoal, x0, x1, z0, z1, L1);
  b.ceiling(S.ceilingTile, x0, x1, z0, z1, top);
  b.wall(S.white, "x", x0, 1, z0, z1, L1, top, [[347.2, 350.2, L1, L1 + 2.45]]);
  b.wall(S.white, "x", x1, -1, z0, z1, L1, top);
  const door = LIBRARY_DOOR;
  b.wall(S.white, "z", z0, 1, x0, x1, L1, top, [[door.x - 0.5, door.x + 0.5, L1, L1 + 2.2]]);
  b.wall(S.white, "z", z1, -1, x0, x1, L1, top);
  // Passage to the tables.
  b.floor(S.rust, TABLES.x1, x0, 347.2, 350.2, L1);
  b.ceiling(S.white, TABLES.x1, x0, 347.2, 350.2, L1 + 2.45);
  b.wall(S.creamPlain, "z", 347.2, 1, TABLES.x1, x0, L1, L1 + 2.45);
  b.wall(S.creamPlain, "z", 350.2, -1, TABLES.x1, x0, L1, L1 + 2.45);
  for (const [at, face] of [[x0, 1], [x1, -1]] as const) skirting(b, "x", at, face, z0, at === x0 ? 347.2 : z1, L1);
  shutDoor(b, "x", x0, 1, 336, L1, "Restroom", { skin: S.mapleUp });
  shutDoor(b, "x", x0, 1, 328.5, L1, "Restroom", { skin: S.mapleUp });
  // Classrooms 123, 125 and 127 are real, but their places are inferred.
  shutDoor(b, "x", x1, -1, 340, L1, "127");
  shutDoor(b, "x", x1, -1, 332, L1, "125");
  shutDoor(b, "x", x1, -1, 324, L1, "123");
  for (let z = z0 + 2; z < z1; z += 3.2) {
    led(b, (x0 + x1) / 2, top, z, 1.5, "z", 1.5);
    if (z + 2 < z1) sprinklers(b, [[(x0 + x1) / 2, z + 1.6]], top);
  }
  for (const z of [323.4, 333, 342.6]) diffuser(b, x0 + 0.9, top, z);
  // Prints and boards are a guess.
  framed(b, "x", x0, 1, 332.2, L1 + 1.6, 1.4, 0.9, 1);
  pinboard(b, "x", x0, 1, 341, L1 + 1.5, 2.2, 1.1, 2);
  framed(b, "x", x1, -1, 328, L1 + 1.6, 1.4, 0.9, 0);
  framed(b, "x", x1, -1, 336, L1 + 1.6, 1.4, 0.9, 3);
  pinboard(b, "x", x1, -1, 344.6, L1 + 1.5, 2.2, 1.1, 3);
  plate(b, "z", z0, 1, door.x + 1.45, L1 + 1.75, ["William M. White", "Business Library"], 1.2, 0.34, { back: "#2a2320" });
  plate(b, "x", x1, -1, 348.7, L1 + 1.75, ["Library", "Atrium"], 0.8, 0.4, { back: "#2a2320", size: 0.6 });
}

/** The level 2 corridor through the 1970 wing. Its line and width are guesses, and every classroom door stays shut. */
export function spine(b: Builder) {
  const { x0, x1 } = SPINE;
  const z0 = 306.2;
  const z1 = 347.2;
  const top = L2 + CEILING;
  b.enter("spine", [x0, x1, L2, top, z0, z1]);
  b.floor(S.charcoal, x0, x1, z0, z1, L2);
  b.ceiling(S.ceilingTile, x0, x1, z0, z1, top);
  b.wall(S.white, "x", x0, 1, z0, z1, L2, top, [[VOID.z0, VOID.z1, L2, top - 0.15]]);
  b.wall(S.white, "x", x1, -1, z0, z1, L2, top);
  skirting(b, "x", x0, 1, z0, VOID.z0, L2);
  skirting(b, "x", x0, 1, VOID.z1, z1, L2);
  skirting(b, "x", x1, -1, z0, z1, L2);
  shutDoor(b, "x", x1, -1, 311, L2, "215", { lite: "narrow" });
  shutDoor(b, "x", x1, -1, 320.5, L2, "217", { lite: "narrow" });
  shutDoor(b, "x", x0, 1, 322.5, L2, "216", { lite: "narrow" });
  shutDoor(b, "x", x1, -1, 330, L2, "225", { lite: "narrow" });
  shutDoor(b, "x", x1, -1, 333, L2, "225", { lite: "narrow" });
  shutDoor(b, "x", x0, 1, 332, L2, "218", { lite: "narrow" });
  for (let z = z0 + 1.8; z < z1; z += 3) {
    led(b, (x0 + x1) / 2, top, z, 1.6, "z", 1.5);
    if (z + 2 < z1) sprinklers(b, [[(x0 + x1) / 2, z + 1.5]], top);
  }
  for (const z of [309.4, 321.4, 333.4, 342.4]) diffuser(b, x1 - 0.8, top, z);
  // Prints and boards are a guess.
  framed(b, "x", x1, -1, 326.2, L2 + 1.6, 1.4, 0.9, 2);
  framed(b, "x", x1, -1, 338.5, L2 + 1.6, 1.4, 0.9, 1);
  pinboard(b, "x", x1, -1, 343, L2 + 1.5, 2.2, 1.1, 1);
  framed(b, "x", x0, 1, 327.4, L2 + 1.6, 1.4, 0.9, 3);
  pinboard(b, "x", x0, 1, 336.4, L2 + 1.5, 2.2, 1.1, 4);
  framed(b, "x", x0, 1, 341.4, L2 + 1.6, 1.4, 0.9, 0);
  exitSign(b, (x0 + x1) / 2, top - 0.14, 345, "z");
  plate(b, "x", x1, -1, 316, L2 + 1.75, ["Library, level 1", "Cafe", "Atrium"], 1.2, 0.6, { back: "#2a2320", align: "left", size: 0.52 });
  for (const z of [326.2, 338.5]) {
    b.box(S.blueCushion, x1 - 0.5, x1 - 0.02, L2 + 0.3, L2 + 0.46, z - 0.9, z + 0.9, { stop: "block" });
    b.box(S.oakUp, x1 - 0.46, x1 - 0.04, L2, L2 + 0.3, z - 0.86, z + 0.86);
  }
}

export function library(b: Builder) {
  const { x0, x1, x2, z0, z1, z2 } = LIB;
  b.enter("library", [x0, x1, L1, TOP, z0, z2], [634, L1 + 1.5, 311]);
  const well: Flat[] = [[VOID.x0, VOID.z0], [VOID.x1, VOID.z0], [VOID.x1, VOID.z1], [VOID.x0, VOID.z1]];
  b.floor(S.libraryCarpet, x0, x1, z0, z1, L1);
  b.floor(S.libraryCarpet, x0, x2, z1, z2, L1);
  b.ceiling(S.ceilingTile, x0, x1, z0, z1, TOP, [well]);
  b.ceiling(S.ceilingTile, x0, x2, z1, z2, TOP);
  b.wall(S.white, "x", x0, 1, z0, z2, L1, TOP);
  b.wall(S.white, "x", x1, -1, z0, z1, L1, TOP, DAYLIGHT);
  for (const hole of DAYLIGHT) {
    const [from, to, low, high] = hole;
    b.reveal(S.white, "x", x1, x1 + 0.2, hole);
    glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "x", at: x1 + 0.17, from, to, low, high, cuts: to - from > 1 ? [(from + to) / 2] : [], size: 0.06, stop: false });
  }
  b.wall(S.white, "x", x2, -1, z1, z2, L1, TOP);
  b.wall(S.white, "z", z0, 1, x0, x1, L1, TOP);
  b.wall(S.white, "z", z2, -1, x0, x2, L1, TOP);
  const door = LIBRARY_DOOR;
  b.wall(S.white, "z", z1, -1, x2, x1, L1, TOP, [[door.x - 0.5, door.x + 0.5, L1, L1 + 2.2]]);
  b.reveal(S.white, "z", z1, z1 + 0.2, [door.x - 0.5, door.x + 0.5, L1, L1 + 2.2], false);
  b.floor(S.libraryCarpet, door.x - 0.5, door.x + 0.5, z1, z1 + 0.2, L1);
  for (const [axis, at, face, from, to] of [["x", x0, 1, z0, z2], ["x", x1, -1, z0, z1], ["x", x2, -1, z1, z2], ["z", z0, 1, x0, x1], ["z", z2, -1, x0, x2], ["z", z1, -1, x2, door.x - 0.5], ["z", z1, -1, door.x + 0.5, x1]] as const) skirting(b, axis, at, face, from, to, L1);
  shutDoor(b, "z", z0, 1, 631.4, L1, "142", { lite: true });
  shutDoor(b, "x", x0, 1, 298.6, L1, "Restroom");
  shutDoor(b, "x", x0, 1, 302.6, L1, "Restroom");
  exitSign(b, door.x, L1 + 2.4, z1 - 0.06, "z");

  // Closed blocks from the plan: staff rooms, lifts and one office.
  const block = (a: number, c: number, d: number, e: number, skin: Skin = S.white) => {
    b.wall(skin, "x", a, -1, d, e, L1, TOP);
    b.wall(skin, "x", c, 1, d, e, L1, TOP);
    b.wall(skin, "z", d, -1, a, c, L1, TOP);
    b.wall(skin, "z", e, 1, a, c, L1, TOP);
    skirting(b, "x", a, -1, d, e, L1);
    skirting(b, "x", c, 1, d, e, L1);
    skirting(b, "z", d, -1, a, c, L1);
    skirting(b, "z", e, 1, a, c, L1);
  };
  block(620.4, 629.4, 296.3, 305.3);
  block(616.3, 620, 300.6, 307.3);
  block(637, 641, 298, 304.8);
  block(635.8, 642, 305.2, 310);
  block(616.3, 620.4, 317.7, 332.3);
  shutDoor(b, "x", 641, 1, 300.2, L1, "Elevator", { skin: S.steel, wide: 1.1 });
  shutDoor(b, "z", 310, 1, 639.6, L1, "Office");
  shutDoor(b, "x", 620.4, 1, 320, L1);
  shutDoor(b, "x", 620.4, 1, 325.2, L1, "Team room");
  shutDoor(b, "x", 620.4, 1, 330.4, L1, "Team room");

  // The desk in front of a dark wall with the library's name.
  b.box(libraryDark, 620.4, 629.4, L1, TOP, 305.3, 305.36, { skip: "dun" });
  b.picture(S.ink, [626.2, L1 + 2.35, 305.385], [5.6, 0, 0], [0, 0.42, 0], 130, lettering(["William White Library"], { size: 0.86, ink: "#f0eee8" }));
  b.box(S.oak, 622.9, 627.9, L1, L1 + 1.02, 309.6, 310.1, { stop: "block" });
  b.box(S.oak, 622.9, 623.5, L1, L1 + 1.02, 307, 309.6, { stop: "block" });
  b.box(S.quartz, 622.82, 627.98, L1 + 1.02, L1 + 1.06, 309.5, 310.18);
  b.box(S.quartz, 622.82, 623.58, L1 + 1.02, L1 + 1.06, 306.95, 309.5);
  for (const x of [624.8, 626.6]) {
    b.box(S.screen, x - 0.27, x + 0.27, L1 + 1.2, L1 + 1.52, 309.68, 309.71);
    b.box(S.steel, x - 0.03, x + 0.03, L1 + 1.06, L1 + 1.24, 309.71, 309.74);
    chair(new Piece(b, x, L1, 308.8, Math.PI), S.mesh, S.steel);
  }
  // Self checkout and book return.
  b.box(S.bin, 617.6, 618.5, L1, L1 + 1.05, 307.4, 307.9, { stop: "block" });
  b.box(S.screen, 617.8, 618.3, L1 + 1.1, L1 + 1.45, 307.6, 307.64);
  b.box(S.bin, 620.9, 621.7, L1, L1 + 1.15, 306.2, 306.9, { stop: "block" });
  plate(b, "z", 306.9, 1, 621.3, L1 + 0.95, ["Book return"], 0.6, 0.14, { back: "#7c2b1c" });

  // Rolling shelves.
  for (const [i, x] of [623.1, 625.6, 628.5, 631, 633.4, 635.9, 638.5, 641].entries()) {
    const [a, c, d, e] = [x, x + 1, 323.9, 331.8];
    b.box(shelfSteel, a, c, L1, L1 + 0.1, d, e, { skip: "d" });
    b.box(shelfSteel, a, c, L1 + 2.1, L1 + 2.13, d, e);
    b.box(shelfSteel, a, c, L1 + 0.1, L1 + 2.1, d, d + 0.03);
    b.box(shelfSteel, a, c, L1 + 0.1, L1 + 2.1, e - 0.03, e);
    b.box(shelves[i % 4], a + 0.06, c - 0.06, L1 + 0.1, L1 + 2.06, d + 0.03, e - 0.03, { skip: "udns" });
    for (let k = 0; k <= 5; k++) b.box(shelfSteel, a + 0.005, c - 0.005, L1 + 0.1 + k * 0.345, L1 + 0.125 + k * 0.345, d + 0.03, e - 0.03, { skip: "ns" });
    for (let k = 1; k < 9; k++) {
      const z = d + (k * (e - d)) / 9;
      b.box(shelfSteel, a, c, L1 + 0.1, L1 + 2.1, z - 0.012, z + 0.012, { skip: "ud" });
    }
    b.shapes.box("wall", a, c, L1, L1 + 2.13, d, e);
    // Wood end panels and three-spoke cranks, from `library-shelving-2007.jpg`. The stacks stay where the plan puts them.
    b.box(S.honey, a, c, L1, L1 + 2.13, d - 0.025, d + 0.01, { skip: "n" });
    b.box(S.honey, a, c, L1, L1 + 2.13, e - 0.01, e + 0.025, { skip: "s" });
    crank(b, x + 0.5, L1 + 1.05, d - 0.04, -1);
    crank(b, x + 0.5, L1 + 1.05, e + 0.04, 1);
    plate(b, "z", d - 0.03, -1, x + 0.28, L1 + 1.55, ["HD " + (28 + i * 9)], 0.22, 0.1, { back: "#e9e6dc", ink: "#222" });
    plate(b, "z", d - 0.03, -1, x + 0.72, L1 + 1.55, ["HD " + (28 + i * 9)], 0.22, 0.1, { back: "#e9e6dc", ink: "#222" });
  }
  teamRooms(b);
  // Places to sit. Real, but their spots are guesses.
  const work = (x: number, z: number, lamps = true) => {
    table(new Piece(b, x, L1, z), S.paleTop, S.steel, 2.4, 1.1, 0.74, { edge: S.oak });
    for (const s of [-0.6, 0.6]) {
      chair(new Piece(b, x + s, L1, z + 0.75), S.blue, S.steel);
      chair(new Piece(b, x + s, L1, z - 0.75, Math.PI), S.blue, S.steel);
    }
    if (!lamps) return;
    const p = new Piece(b, x, L1 + 0.74, z);
    p.drum(S.steel, 0, 0, 0, 0.02, 0.09, 14).drum(S.steel, 0, 0, 0.02, 0.34, 0.012, 6).drum(S.bowl, 0, 0, 0.32, 0.46, 0.13, 18);
    b.lamp(S.bowl, [x, L1 + 1.05, z], [0.2, 0, 0], [0, 0, 0.2], 0.25, [1, 0.85, 0.66], false);
  };
  for (const z of [296.6, 301.2, 312.4]) work(647.6, z);
  work(633, 297);
  work(633, 301.4);
  work(615.8, 311, false);
  work(638.8, 313.6, false);
  for (const [x, z, t] of [[614, 313.8, 0.5], [616.4, 314.6, -0.7], [615.2, 316.4, 3.1], [648.8, 306.2, 1.6], [646.4, 306.8, -1.4]]) lounger(new Piece(b, x, L1, z, t), S.slate, S.steel);
  roundTable(new Piece(b, 615.2, L1, 315), S.tableTop, S.steel, 0.4, 0.42);
  roundTable(new Piece(b, 647.6, L1, 306.5), S.tableTop, S.steel, 0.36, 0.42);
  for (const [x, z] of [[613, 317], [650.7, 315.2], [650.9, 294.4], [630.4, 305]]) {
    const p = new Piece(b, x, L1, z);
    plant(p, S.leaf, S.pot, S.soil, 1.6, 0.48, 0.46, z);
    p.block(-0.24, 0.24, -0.24, 0.24);
  }
  for (let x = x0 + 2.4; x < x1; x += 3.6)
    for (let z = z0 + 1.6; z < z2; z += 3.1) {
      const covered = [[620.4, 629.4, 296, 305.4], [616, 620.2, 300.4, 307.4], [636.8, 642.2, 297.8, 310.1], [616.2, 620.5, 317.6, 332.4], [622.8, 642.2, 313.4, 322.4], [x2 - 0.4, x1, z1 - 0.3, z2]].some(([p, q, r, s]) => x > p - 0.8 && x < q + 0.8 && z > r - 0.3 && z < s + 0.3);
      if (covered) continue;
      led(b, x, TOP, z, 1.5, "x", 1.65);
      if (Math.round((x - x0) / 3.6) % 2) diffuser(b, x, TOP, z + 1.2);
      else sprinklers(b, [[x, z + 1.2]], TOP);
    }
  // Low shelves along the north wall, with prints above them. Real libraries fill this wall; what this one keeps there is a guess.
  for (let i = 0; i < 9; i++) {
    const a = 634.4 + i * 1.5;
    b.box(shelves[(i * 3) % 4], a + 0.03, a + 1.47, L1 + 0.1, L1 + 1.14, z0 + 0.02, z0 + 0.3, { skip: "udnwe" });
    for (const y of [0.1, 0.445, 0.79, 1.135]) b.box(S.oak, a, a + 1.5, L1 + y - 0.025, L1 + y, z0, z0 + 0.34, { skip: "n" });
    b.box(S.oakUp, a - 0.015, a + 0.015, L1, L1 + 1.135, z0, z0 + 0.34, { skip: "nd" });
  }
  b.box(S.oakUp, 647.885, 647.915, L1, L1 + 1.135, z0, z0 + 0.34, { skip: "nd" });
  b.shapes.box("block", 634.4, 647.9, L1, L1 + 1.6, z0, z0 + 0.34);
  for (const [i, x] of [636.6, 641.1, 645.7].entries()) framed(b, "z", z0, 1, x, L1 + 1.85, 1.5, 0.85, i);
  pinboard(b, "x", x0, 1, 308, L1 + 1.5, 2.2, 1.1, 6);
  framed(b, "x", x0, 1, 325, L1 + 1.6, 1.5, 0.9, 3);
  openStair(b);
}

/** Three-spoke handle of a compact stack. Size from the 2007 photo, about 0.18 m across. */
function crank(b: Builder, x: number, y: number, z: number, face: 1 | -1) {
  const hub = z + face * 0.03;
  b.box(S.frameBlack, x - 0.025, x + 0.025, y - 0.025, y + 0.025, Math.min(z, hub), Math.max(z, hub));
  for (const t of [0.4, 2.5, 4.6]) {
    const dx = Math.cos(t) * 0.09;
    const dy = Math.sin(t) * 0.09;
    tube(b, S.frameBlack, [[x, y, hub], [x + dx, y + dy, hub + face * 0.01]], 0.012, 6);
    tube(b, S.frameBlack, [[x + dx, y + dy, hub + face * 0.01], [x + dx * 1.15, y + dy * 1.15, hub + face * 0.05]], 0.016, 6);
  }
}

/** Four small rooms behind glass, south of the stair. */
function teamRooms(b: Builder) {
  const [z0, z1] = [317.7, 322.3];
  const x0 = 622.9;
  const x1 = 642;
  const top = L1 + 2.7;
  b.wall(S.white, "z", z0, -1, x0, x1, L1, TOP);
  b.wall(S.white, "x", x0, -1, z0, z1, L1, TOP);
  b.wall(S.white, "x", x1, 1, z0, z1, L1, TOP);
  b.wall(S.white, "z", z1, 1, x0, x1, L1, TOP, [[627.6, x1 - 0.2, L1, top]]);
  skirting(b, "z", z0, -1, x0, x1, L1);
  shutDoor(b, "z", z1, 1, 624, L1, "Staff");
  const edges = [627.6, 631.2, 634.8, 638.4, 641.8];
  for (let i = 0; i < 4; i++) {
    const [a, c] = [edges[i], edges[i + 1]];
    b.ceiling(S.ceilingTile, a, c, z0, z1, top);
    b.wall(S.white, "x", a, 1, z0, z1, L1, top);
    b.wall(S.white, "x", c, -1, z0, z1, L1, top);
    b.wall(S.white, "z", z0 + 0.05, 1, a, c, L1, top);
    glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "z", at: z1, from: a, to: c, low: L1, high: top, cuts: [c - 1.05], size: 0.06 });
    plate(b, "z", z1 + 0.06, 1, c - 1.35, L1 + 1.55, ["Team room"], 0.36, 0.14);
    const x = (a + c) / 2;
    table(new Piece(b, x - 0.3, L1, 319.8), S.tableTop, S.steel, 1.5, 0.9, 0.74);
    for (const s of [-0.7, 0.1]) {
      chair(new Piece(b, x + s, L1, 320.5), S.greyShell, S.steel, false);
      chair(new Piece(b, x + s, L1, 319.1, Math.PI), S.greyShell, S.steel, false);
    }
    b.box(S.screen, x - 0.95, x + 0.35, L1 + 1.1, L1 + 1.85, z0 + 0.06, z0 + 0.1);
    led(b, x, top, 320, 1.2, "x", 0.8);
  }
}

/** Slab treads on white steel with cable rails, from level 1 up to the corridor. Which end is the foot is a guess. */
function openStair(b: Builder) {
  const { x0, x1, z0, z1 } = VOID;
  const top = L2 + CEILING;
  b.enter("stairwell", [x0, x1, L1, top, z0, z1], [628, L2, 315.7]);
  const glassRoom = [625, 631, L2 + 0.12, L2 + 2.6] as const;
  b.wall(S.white, "z", z0, 1, x0, SPINE.x0, TOP, top, [glassRoom]);
  b.wall(S.white, "z", z1, -1, x0, SPINE.x0, TOP, top);
  b.wall(S.white, "x", x0, 1, z0, z1, TOP, top);
  b.wall(S.white, "x", x1, -1, z0, z1, TOP, L2);
  b.ceiling(S.ceilingTile, x0, SPINE.x0, z0, z1, top);
  b.floor(S.charcoal, x1, SPINE.x0, z0, z1, L2);
  const rise = (L2 - L1) / 24;
  const run = 0.29;
  const mid = 315.7;
  const wide = 2;
  const second = x1 - 11 * run;
  const first = second - 1.2 - 11 * run;
  const half = L1 + 12 * rise;
  const look = { tread: S.oak, slab: 0.06, rise, run, steps: 12, wide, way: "e" as const };
  flight(b, { ...look, foot: [first, L1, mid] });
  flight(b, { ...look, foot: [second, half, mid] });
  b.box(S.oak, second - 1.2 - 0.02, second + 0.02, half - 0.06, half, mid - wide / 2, mid + wide / 2);
  b.shapes.face("floor", [[second - 1.2, half, mid - wide / 2], [second, half, mid - wide / 2], [second, half, mid + wide / 2], [second - 1.2, half, mid + wide / 2]]);
  b.box(S.charcoal, x1 - 0.02, x1 + 0.02, L2 - 0.2, L2, z0, z1, { skip: "u" });
  for (const s of [-1, 1]) {
    const z = mid + s * (wide / 2 + 0.04);
    const line: P3[] = [[first, L1 + rise, z], [second - 1.2, half, z], [second, half, z], [x1, L2, z]];
    for (let i = 1; i < line.length; i++) beam(b, S.frameWhite, line[i - 1], line[i], 0.05, 0.26, i === 2 ? -0.26 : -0.24);
    const cable = { post: S.rail, cap: S.oak, cables: 0.1, every: 1.1, high: 1 };
    rail(b, { ...cable, line: line.slice(0, 2), grip: { skin: S.oak, high: 0.86, side: -s } });
    rail(b, { ...cable, line: line.slice(1, 3) });
    rail(b, { ...cable, line: [[second, half + rise, z], [x1, L2 + 0.02, z]], grip: { skin: S.oak, high: 0.86, side: -s } });
    // From the stair to the wall on level 2.
    rail(b, { ...cable, line: [[x1 + 0.12, L2, z], [x1 + 0.12, L2, s < 0 ? z0 : z1]] });
  }
  // Nobody walks in under the low end.
  b.shapes.fence("block", [[first + 2.6, L1, mid - wide / 2], [first + 2.6, L1, mid + wide / 2]], 1.6);
  for (const x of [624.6, 627.2, 629.8, 632]) light(b, x, top, mid, 2.2);
  framed(b, "z", z1, -1, 628, L2 + 1.4, 2.4, 1.3, 2, S.oakUp);
  // The glass meeting room that looks down into the well. Its depth is a guess.
  const [a, c, low, high] = glassRoom;
  glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "z", at: z0 + 0.02, from: a, to: c, low, high, cuts: [627, 629], size: 0.07 });
  b.floor(S.charcoal, a, c, 310.6, z0 - 0.02, L2);
  b.ceiling(S.ceilingTile, a, c, 310.6, z0 - 0.02, high);
  b.wall(S.white, "z", 310.6, 1, a, c, L2, high);
  b.wall(S.white, "x", a, 1, 310.6, z0, L2, high);
  b.wall(S.white, "x", c, -1, 310.6, z0, L2, high);
  table(new Piece(b, 628, L2, 312.3), S.tableTop, S.steel, 3, 1.1, 0.74);
  for (const s of [-1, 0, 1]) for (const t of [0, 1]) chair(new Piece(b, 628 + s, L2, 312.3 + (t ? -0.75 : 0.75), t ? Math.PI : 0), S.greyShell, S.steel, false);
  led(b, 626.8, high, 312.3, 1.5, "x", 0.9);
  led(b, 629.2, high, 312.3, 1.5, "x", 0.9);
}
