import type { Builder } from "../../interiors/build.ts";
import { chair, glazing, pane, Piece, plant, postTable, roundTable, stool, table } from "../../interiors/parts.ts";
import type { Skin } from "../../interiors/skins.ts";
import { SPINE } from "./atrium.ts";
import { exitSign, led, light, plate, skirting } from "./common.ts";
import { PASS } from "./olson.ts";
import { CEILING, L2, lettering, S } from "./plan.ts";

// The cafe between the library wing and the Olson Atrium, solved from the 2021 photo along its east lane. An article
// describes it as symmetrical, so the west lane repeats the east one. The whole cafe is slid 5 m south of the solved
// place: only there does the scanned building have the width for the team rooms.

export const CAFE = { x0: 622.5, x1: 640.7, z0: 289.5, z1: 306 };
/** The neck that joins the wing to Rustandy. */
export const NECK = { x0: 621.9, x1: 637.6, z0: 277.4 };
const MID = 631.6;
const TOP = L2 + CEILING;
/** Lines of the east lane: counter, tile, carpet, glass. */
const TILE = 636.4;
const GLASS = 637.55;
const ROOMS = [289.7, 291.9, 294.1, 296.3];
const BLOCK = [298.45, 299.75, 303.2];
/** A shallow recess between the glass rooms and the block. */
const NICHE = [296.3, 298.45, 638] as const;

const slats: Skin = { color: 0x8c8a86, joint: [0.09, 9, 0.022], seam: 0.25, vary: 0.12, rough: 0.6 };

export function cafe(b: Builder) {
  const { x0, x1, z0, z1 } = CAFE;
  const section = b.enter("cafe", [MID - 6, MID + 6, L2, TOP, NECK.z0, z1], [634.8, L2 + 1.4, 296]);
  const flip = (x: number) => 2 * MID - x;
  const both = (from: number, to: number) => [[from, to], [flip(to), flip(from)]] as const;

  // Floor: tile down the lanes, charcoal carpet in front of the glass rooms, a pale strip between them.
  b.floor(S.plankTurned, flip(TILE), TILE, NECK.z0, z1, L2);
  for (const [a, c] of both(TILE, GLASS)) b.floor(S.charcoal, a, c, z0, z1, L2);
  b.floor(S.charcoal, TILE, NECK.x1, NECK.z0, z0, L2);
  b.floor(S.charcoal, NECK.x0, flip(TILE), NECK.z0, z0, L2);
  for (const x of [TILE, flip(TILE)]) b.box(S.quartz, x - 0.012, x + 0.012, L2, L2 + 0.003, NECK.z0, z1, { skip: "dwens" });

  // White ceiling with black felt fins over the lanes.
  const fins = both(635.1, 636.25).map(([a, c]) => ({ a, c, z0: 279, z1: 305 }));
  const holes = fins.map(({ a, c, z0: p, z1: q }) => [[a, p], [c, p], [c, q], [a, q]] as const);
  b.ceiling(S.white, flip(GLASS), GLASS, z0, z1, TOP, holes.map((h) => h.map(([x, z]) => [x, Math.max(z, z0 + 0.01)] as const)));
  b.ceiling(S.white, NECK.x0, NECK.x1, NECK.z0, z0, TOP, holes.map((h) => h.map(([x, z]) => [x, Math.min(z, z0 - 0.01)] as const)));
  for (const { a, c, z0: p, z1: q } of fins) {
    b.ceiling(S.felt, a, c, p, q, TOP + 0.3);
    for (const [x, face] of [[a, 1], [c, -1]] as const) b.wall(S.felt, "x", x, face, p, q, TOP, TOP + 0.3, [], { stop: null, density: 3 });
    for (let z = p + 0.1; z < q; z += 0.26) b.box(S.felt, a + 0.01, c - 0.01, TOP - 0.03, TOP + 0.24, z, z + 0.028, { skip: "uwe" });
    let k = 0;
    for (let z = p + 0.9; z < q; z += 1.55) {
      const x = (a + c) / 2 + (k++ % 2 ? 0.2 : -0.2);
      const y = TOP - 0.09;
      new Piece(b, x, y, z).drum(S.frameWhite, 0, 0, 0, 0.13, 0.075, 16).drum(S.bulb, 0, 0, -0.004, 0, 0.06, 16);
      b.lamp(S.bulb, [x, y - 0.03, z], [0.12, 0, 0], [0, 0, 0.12], 0.75, [1, 0.93, 0.83], false);
    }
  }
  for (const [x] of both(GLASS - 0.55, 0)) for (let z = NECK.z0 + 1.2; z < z1; z += 2.1) light(b, x, TOP, z, 0.85);
  for (const [x] of both(634.5, 0)) for (let z = z0 + 1; z < 302; z += 2.4) light(b, x - Math.sign(x - MID) * 0.35, TOP, z, 0.8);
  for (const x of [MID - 1.6, MID + 1.6]) for (const z of [279.6, 282.4, 285.2, 288]) light(b, x, TOP, z, 1.2);

  // South wall, open to the corridor.
  b.wall(S.white, "z", z1, -1, flip(GLASS), GLASS, L2, TOP, [[SPINE.x0, SPINE.x1, L2, TOP]]);
  b.floor(S.charcoal, SPINE.x0, SPINE.x1, z1, z1 + 0.2, L2);
  b.ceiling(S.white, SPINE.x0, SPINE.x1, z1, z1 + 0.2, TOP);
  for (const [x, face] of [[SPINE.x0, 1], [SPINE.x1, -1]] as const) b.wall(S.white, "x", x, face, z1, z1 + 0.2, L2, TOP);
  skirting(b, "z", z1, -1, flip(GLASS), SPINE.x0, L2);
  exitSign(b, 634.8, TOP - 0.14, z1 - 0.2, "z");
  plate(b, "z", z1, -1, 631.9, L2 + 1.75, ["Atrium", "Library"], 0.9, 0.42, { back: "#2a2320", size: 0.6 });

  // The neck. Its north wall has the two openings to the Olson Atrium.
  b.wall(S.white, "z", NECK.z0, 1, NECK.x0, NECK.x1, L2, TOP, PASS);
  b.wall(S.white, "x", NECK.x1, -1, NECK.z0, z0, L2, TOP);
  b.wall(S.white, "x", NECK.x0, 1, NECK.z0, z0, L2, TOP);
  for (const [a, c] of [[GLASS, NECK.x1], [NECK.x0, flip(GLASS)]]) if (c - a > 0.02) b.wall(S.white, "z", z0, a < MID ? -1 : -1, a, c, L2, TOP);
  skirting(b, "x", NECK.x1, -1, NECK.z0, z0, L2);
  skirting(b, "x", NECK.x0, 1, NECK.z0, z0, L2);
  plate(b, "x", NECK.x0, 1, 283, L2 + 1.6, ["Rustandy Building"], 1.6, 0.26, { ink: "#33373b" }, 160);

  for (const side of [1, -1] as const) lane(b, side);
  island(b);
  b.resume(section);
  const sets: [number, number][] = [[635.45, 287.9], [635.45, 285.4], [635.45, 282.9], [635.45, 280.6]];
  for (const [x, z] of sets)
    for (const s of [x, flip(x)]) {
      postTable(new Piece(b, s, L2, z), S.tableTop, S.maple, S.steel, 0.76, 0.76);
      chair(new Piece(b, s, L2, z + 0.62), S.blue, S.steel);
      chair(new Piece(b, s, L2, z - 0.62, Math.PI), S.blue, S.steel);
      b.box(S.oak, s - 0.13, s + 0.13, L2 + 0.74, L2 + 0.82, z - 0.06, z + 0.06, { skip: "du" });
      for (const [k, d] of [-0.07, 0.07].entries()) plant(new Piece(b, s + d, L2 + 0.775, z), S.leaf, S.soil, S.soil, 0.17, 0.05, 0.1, s + z + k);
    }
  for (const [x, z] of [[NECK.x0 + 0.5, 278.2], [MID, 288.6]]) {
    const p = new Piece(b, x, L2, z);
    plant(p, S.leaf, S.pot, S.soil, 1.6, 0.5, 0.48, x);
    p.block(-0.25, 0.25, -0.25, 0.25);
  }
}

/** One side of the cafe: three glass team rooms, a stretch of wall and an alcove with bins. */
function lane(b: Builder, side: 1 | -1) {
  const at = (x: number) => MID + side * (x - MID);
  const span = (p: number, q: number) => [at(p), at(q)].sort((m, n) => m - n) as [number, number];
  const face = (side > 0 ? -1 : 1) as 1 | -1;
  const deep = 640.65;
  const high = TOP - 0.02;
  for (let i = 0; i < 3; i++) {
    const [z0, z1] = [ROOMS[i], ROOMS[i + 1]];
    const [x0, x1] = span(GLASS, deep);
    b.floor(S.libraryCarpet, x0, x1, z0, z1, L2);
    b.ceiling(S.bigTile, x0, x1, z0, z1, high);
    b.wall(S.white, "x", at(deep), face, z0, z1, L2, high);
    // Shared walls between team rooms are glass, the middle one frosted, as in `team-rooms-by-cafe.jpg`.
    if (i === 0) b.wall(S.white, "z", z0 + 0.04, 1, x0, x1, L2, high);
    else glazing(b, { frame: S.frameBlack, glass: i === 1 ? S.brightPane : S.glass, axis: "z", at: z0, from: x0, to: x1, low: L2, high, size: 0.06, deep: 0.08 });
    if (i === 2) b.wall(S.white, "z", z1 - 0.04, -1, x0, x1, L2, high);
    // Doors stand in pairs, as in the photo.
    const door = i % 2 ? [z0 + 0.09, z0 + 0.95] : [z1 - 0.95, z1 - 0.09];
    glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "x", at: at(GLASS), from: z0, to: z1, low: L2, high, cuts: [i % 2 ? door[1] : door[0]], size: 0.075, deep: 0.09 });
    const d = at(GLASS) + face * 0.05;
    for (const z of door) b.box(S.frameBlack, d - 0.025, d + 0.025, L2, L2 + 2.45, z - 0.05, z + 0.05, { skip: "d" });
    b.box(S.frameBlack, d - 0.025, d + 0.025, L2 + 2.35, L2 + 2.45, door[0], door[1]);
    b.box(S.frameBlack, d - 0.025, d + 0.025, L2, L2 + 0.14, door[0], door[1], { skip: "d" });
    const lever = i % 2 ? door[1] - 0.05 : door[0] + 0.05;
    b.box(S.steel, d + face * 0.03 - 0.012, d + face * 0.03 + 0.012, L2 + 0.95, L2 + 1.15, lever - 0.018, lever + 0.018);
    const tag = i % 2 ? door[1] + 0.3 : door[0] - 0.3;
    plate(b, "x", at(GLASS) + face * 0.05, face, tag, L2 + 1.62, ["Team room"], 0.3, 0.2);
    plate(b, "x", at(GLASS) + face * 0.05, face, tag, L2 + 1.44, [String((side > 0 ? 246 : 245) - i * 2)], 0.3, 0.13);
    const zm = (z0 + z1) / 2;
    table(new Piece(b, at(639.3), L2, zm), S.maple, S.steel, 1.5, 0.9, 0.74);
    for (const [dx, dz, yaw] of [[-0.45, 0.7, 0], [0.45, 0.7, 0], [-0.45, -0.7, Math.PI], [0.45, -0.7, Math.PI]] as const)
      chair(new Piece(b, at(639.3) + dx, L2, zm + dz, yaw), S.greyShell, S.steel, false);
    b.box(S.screen, Math.min(at(deep), at(deep) + face * 0.04), Math.max(at(deep), at(deep) + face * 0.04), L2 + 1.05, L2 + 1.75, zm - 0.6, zm + 0.6);
    // A white board on the back wall, as in the team-room photos.
    const board = at(deep) + face * 0.04;
    b.box(S.quartz, Math.min(board, board + face * 0.03), Math.max(board, board + face * 0.03), L2 + 0.85, L2 + 2.05, z0 + 0.12, z0 + 0.48);
    b.box(S.steel, Math.min(board, board + face * 0.08), Math.max(board, board + face * 0.08), L2 + 0.83, L2 + 0.86, z0 + 0.12, z0 + 0.48);
    led(b, at(639.1), high, zm, 1.5, "x", 0.95);
  }
  // Wall, alcove, wall.
  b.wall(S.white, "x", at(GLASS), face, BLOCK[0], CAFE.z1, L2, TOP, [[BLOCK[1], BLOCK[2], L2, TOP]]);
  const [n0, n1] = span(GLASS, NICHE[2]);
  b.floor(S.charcoal, n0, n1, NICHE[0], NICHE[1], L2);
  b.ceiling(S.white, n0, n1, NICHE[0], NICHE[1], TOP);
  b.wall(S.white, "x", at(NICHE[2]), face, NICHE[0], NICHE[1], L2, TOP);
  b.wall(S.white, "z", NICHE[0], 1, n0, n1, L2, TOP);
  b.wall(S.white, "z", NICHE[1], -1, n0, n1, L2, TOP);
  skirting(b, "x", at(NICHE[2]), face, NICHE[0], NICHE[1], L2);
  const back = 639;
  const [a0, a1] = span(GLASS, back);
  b.floor(S.charcoal, a0, a1, BLOCK[1], BLOCK[2], L2);
  b.ceiling(S.white, a0, a1, BLOCK[1], BLOCK[2], TOP);
  b.wall(S.white, "x", at(back), face, BLOCK[1], BLOCK[2], L2, TOP);
  b.wall(S.white, "z", BLOCK[1], 1, a0, a1, L2, TOP);
  b.wall(S.white, "z", BLOCK[2], -1, a0, a1, L2, TOP);
  skirting(b, "x", at(GLASS), face, BLOCK[0], BLOCK[1], L2);
  skirting(b, "x", at(GLASS), face, BLOCK[2], CAFE.z1, L2);
  b.lamp(S.tube, [at(back) + face * 0.1, TOP - 0.006, (BLOCK[1] + BLOCK[2]) / 2], [0, 0, BLOCK[2] - BLOCK[1] - 0.2], [-0.05, 0, 0], 1.3);
  // Low white cabinets with a stone top and two bin holes.
  const [c0, c1] = span(637.72, back);
  b.box(S.dark, c0 + 0.04, c1 - 0.04, L2, L2 + 0.09, BLOCK[1], BLOCK[2], { skip: "udns" });
  b.box(S.cabinet, c0 + 0.02, c1, L2 + 0.09, L2 + 0.87, BLOCK[1], BLOCK[2], { skip: "ns" });
  b.box(S.quartz, c0 - 0.02, c1, L2 + 0.87, L2 + 0.91, BLOCK[1], BLOCK[2]);
  b.box(S.quartz, Math.min(at(back), at(back) + face * 0.02), Math.max(at(back), at(back) + face * 0.02), L2 + 0.91, L2 + 1.2, BLOCK[1], BLOCK[2]);
  b.shapes.box("block", c0, c1, L2, L2 + 1.6, BLOCK[1], BLOCK[2]);
  const front = side > 0 ? c0 + 0.02 : c1 - 0.02;
  for (let z = BLOCK[1] + 0.58; z < BLOCK[2]; z += 0.58) b.box(S.dark, front - 0.004, front + 0.004, L2 + 0.1, L2 + 0.86, z - 0.004, z + 0.004, { skip: "udns" });
  // A drawer over the first door, finger pulls under the stone.
  b.box(S.dark, front - 0.004, front + 0.004, L2 + 0.7, L2 + 0.708, BLOCK[1], BLOCK[1] + 0.58, { skip: "udns" });
  for (let z = BLOCK[1] + 0.29; z < BLOCK[2]; z += 0.58) b.box(S.bin, front - 0.012, front + 0.012, L2 + 0.835, L2 + 0.845, z - 0.06, z + 0.06);
  for (const z of [BLOCK[1] + 0.8, BLOCK[1] + 1.4]) new Piece(b, (c0 + c1) / 2, L2 + 0.905, z).drum(S.steel, 0, 0, 0, 0.012, 0.17, 24).drum(S.dark, 0, 0, 0.012, 0.014, 0.14, 24);
  // What the holes are for, and what guests need for their drinks. Both are guesses.
  const splash = at(back) + face * 0.02;
  for (const [i, word] of ["Recycle", "Landfill"].entries()) plate(b, "x", at(back), face, BLOCK[1] + 0.8 + i * 0.6, L2 + 1.38, [word], 0.34, 0.14, { back: i ? "#33373b" : "#1f4f86" });
  const shelf = new Piece(b, splash + face * 0.17, L2 + 0.91, BLOCK[1] + 2.55, side * (Math.PI / 2));
  shelf.box(S.bin, -0.11, 0.11, 0, 0.13, -0.07, 0.07, "d").box(S.frameWhite, -0.08, 0.08, 0.03, 0.1, -0.075, -0.07, "s");
  for (const x of [0.32, 0.47]) shelf.drum(S.steel, x, 0, 0, 0.22, 0.058, 16).drum(S.frameBlack, x, 0, 0.22, 0.26, 0.05, 16).box(S.frameBlack, x - 0.014, x + 0.014, 0.21, 0.235, -0.1, -0.04);
  shelf.box(S.oak, -0.52, -0.22, 0, 0.07, -0.08, 0.08, "d");
  for (const [k, x] of [-0.46, -0.37, -0.28].entries()) shelf.box([S.frameWhite, S.paleTop, S.sky][k], x - 0.032, x + 0.032, 0.07, 0.1, -0.055, 0.055, "d");
  // Counter stools along the bar.
  for (const z of [300.9, 300.2, 299.5, 297.7, 297, 295.4, 294.7, 293.1, 292.4]) stool(new Piece(b, at(635.06), L2, z, side * (Math.PI / 2)), S.sky, S.maple, S.steel);
  b.shapes.fence("block", [[at(635.2), L2, 301.2], [at(635.2), L2, 292]], 1.6);
}

/** What stands in the bar, solved from the same photo. The slatted wall and the back bar are west of the middle, so the
 * staff have one wide bay behind the east counter. The photo ends at x 632.9, and what lies west of that is a guess. */
const BAR = { z0: 290.6, z1: 301.95, wall: [630, 630.4], back: 631.05, bay: 295.5, block: 632.4, open: [630.2, 632.9] } as const;
const COUNTER = L2 + 0.91;

/** The bar in the middle, with a stone counter on both sides. */
function island(b: Builder) {
  const { z0, z1 } = BAR;
  b.shapes.box("block", 2 * MID - 634.67, 634.67, L2, L2 + 1.6, z0, z1);
  for (const side of [1, -1]) {
    const at = (x: number) => MID + side * (x - MID);
    const span = (p: number, q: number) => [at(p), at(q)].sort((m, n) => m - n) as [number, number];
    const [q0, q1] = span(633.7, 634.67);
    b.box(S.quartz, q0, q1, COUNTER - 0.05, COUNTER, z0, z1);
    // The stone runs down to the floor at both ends.
    b.box(S.quartz, q0, q1, L2, COUNTER - 0.05, z1 - 0.05, z1, { skip: "ud" });
    b.box(S.quartz, q0, q1, L2, COUNTER - 0.05, z0, z0 + 0.05, { skip: "ud" });
    const [w0, w1] = span(633.72, 634.3);
    b.box(S.oak, w0, w1, L2 + 0.1, COUNTER - 0.05, z0 + 0.05, z1 - 0.05, { skip: "udns" });
    b.box(S.dark, w0 + 0.03, w1 - 0.03, L2, L2 + 0.1, z0 + 0.05, z1 - 0.05, { skip: "udns" });
    // Joints of the oak panels.
    for (let z = z0 + 1.42; z < z1 - 0.5; z += 1.36) b.box(S.dark, at(634.3) - 0.002, at(634.3) + 0.002, L2 + 0.1, COUNTER - 0.05, z - 0.002, z + 0.002, { skip: "udns" });
    // The work top on the staff side of the glass, on dark cabinets.
    const [i0, i1] = span(633.2, 633.7);
    b.box(S.quartz, i0, i1, COUNTER - 0.05, COUNTER, z0 + 0.65, z1 - 0.85);
    b.box(S.bin, i0 + 0.03, i1 - 0.03, L2, COUNTER - 0.05, z0 + 0.65, z1 - 0.85, { skip: "ud" });
    // Tall glass on the counter, in panes with green edges.
    for (let end = z1 - 0.12; end > z0 + 0.3; end -= 1.36) {
      const from = Math.max(end - 1.345, z0 + 0.12);
      pane(b, S.glass, "x", at(633.9), from, end, COUNTER, L2 + 2.45, false);
      b.box(GREEN, at(633.9) - 0.007, at(633.9) + 0.007, COUNTER, L2 + 2.45, end - 0.008, end, { skip: "ud" });
    }
    // Two thick shelves behind the glass, hung on pairs of steel rods.
    const [s0, s1] = span(633.2, 633.65);
    const [p, q] = [292.8, 300.4];
    for (const y of [1.5, 2.08]) b.box(S.frameWhite, s0, s1, L2 + y, L2 + y + 0.08, p, q);
    for (let z = p + 0.25; z < q; z += 1.775) for (const x of [s0 + 0.05, s1 - 0.05]) new Piece(b, x, L2, z).drum(S.steel, 0, 0, 1.58, 2.08, 0.012, 6).drum(S.steel, 0, 0, 2.16, CEILING, 0.012, 6);
    stock(b, (s0 + s1) / 2, p, q, side);
    // Glass tube lamps over the counter.
    for (let z = z1 - 0.6; z > z0; z -= 0.92) tubeLamp(b, at(634.15), z);
  }
  // The ends: a low walnut front with a stone top.
  const [f0, f1] = [2 * MID - 633.72, 633.72];
  for (const [z, s] of [[z1 - 0.35, 1], [z0 + 0.35, -1]] as const) {
    b.box(S.walnut, f0, f1, L2 + 0.1, COUNTER - 0.05, z - 0.03, z + 0.03, { skip: "ud" });
    b.box(S.dark, f0, f1, L2, L2 + 0.1, z - 0.02, z + 0.02, { skip: "ud" });
    b.box(S.quartz, f0, f1, COUNTER - 0.05, COUNTER, Math.min(z - s * 0.5, z + s * 0.3), Math.max(z - s * 0.5, z + s * 0.3));
    for (let x = f0 + 0.8; x < f1 - 0.2; x += 0.84) b.box(S.dark, x - 0.002, x + 0.002, L2 + 0.1, COUNTER - 0.05, z + s * 0.03 - 0.002, z + s * 0.03 + 0.002, { skip: "ud" });
  }
  // Glass closes the north end and the corners of the south end. Between them is the place to order.
  pane(b, S.glass, "z", z0 + 0.35, f0, f1, COUNTER, L2 + 2.45, false);
  for (const [a, c] of [[f0, BAR.open[0]], [BAR.open[1], f1]]) {
    pane(b, S.glass, "z", z1 - 0.35, a, c, COUNTER, L2 + 2.45, false);
    const edge = a === f0 ? c : a;
    b.box(GREEN, edge - 0.004, edge + 0.004, COUNTER, L2 + 2.45, z1 - 0.357, z1 - 0.343, { skip: "ud" });
  }
  backBar(b);
  orderPoint(b);
}

function tubeLamp(b: Builder, x: number, z: number) {
  new Piece(b, x, L2, z).drum(S.bin, 0, 0, CEILING - 0.05, CEILING, 0.07, 16).drum(S.steel, 0, 0, 2.52, CEILING - 0.05, 0.004, 4).drum(S.steel, 0, 0, 2.32, 2.52, 0.048, 16).drum(S.bulb, 0, 0, 1.92, 2.32, 0.045, 16);
  b.lamp(S.bulb, [x, L2 + 1.9, z], [0.09, 0, 0], [0, 0, 0.09], 0.42, [1, 0.94, 0.85], false);
}

/** Cups, jars and bags in groups, with room between them. The shelves are bare in the photo, so all of it is a guess. */
function stock(b: Builder, x: number, from: number, to: number, side: number) {
  const low = L2 + 1.58;
  const high = L2 + 2.16;
  let k = side > 0 ? 0 : 2;
  for (let z = from + 0.6; z < to - 0.5; z += 0.89) {
    const p = new Piece(b, x, 0, z);
    const kind = k++ % 4;
    if (kind === 0) for (const [d, tall] of [[-0.2, 0.3], [-0.09, 0.24], [0.02, 0.3]]) p.drum(S.frameWhite, 0, d, low, low + tall, 0.043, 10).drum(S.cabinet, 0, d, low + tall, low + tall + 0.012, 0.047, 10);
    else if (kind === 1) for (const d of [-0.16, 0, 0.16]) p.drum(S.walnut, 0, d, low + 0.005, low + 0.15, 0.056, 14).drum(S.edge, 0, d, low + 0.15, low + 0.175, 0.06, 14);
    else if (kind === 2) for (const d of [-0.18, -0.05, 0.08]) {
      p.box(S.soil, -0.045, 0.045, low, low + 0.21, d - 0.055, d + 0.055, "d");
      p.box(S.paleTop, side * 0.046 - 0.001, side * 0.046 + 0.001, low + 0.06, low + 0.13, d - 0.04, d + 0.04);
    }
    else for (const d of [-0.14, 0, 0.14]) for (const y of [0, 0.085]) p.drum(S.quartz, 0, d, low + y, low + y + 0.08, 0.042, 12).tube(S.quartz, [[side * 0.04, low + y + 0.062, d], [side * 0.066, low + y + 0.055, d], [side * 0.066, low + y + 0.028, d], [side * 0.04, low + y + 0.02, d]], 0.005, 5);
    if (kind === 1) plant(new Piece(b, x, high, z), S.leaf, S.pot, S.soil, 0.32, 0.1, 0.12, z);
    if (kind === 3) p.box(S.oak, -0.13, 0.13, high, high + 0.15, -0.2, 0.2, "d");
  }
}

/** The slatted wall, the back bar in front of it and the block that closes the bay to the north. */
function backBar(b: Builder) {
  const { wall: [x0, x1], back, bay, block } = BAR;
  const south = 299.95;
  const north = 292.4;
  // Slats turn the corner in a curve. The rest of the block is plain white.
  const r = 0.6;
  b.box(slats, x0, x1, L2, TOP, bay, south, { skip: "dune" });
  b.box(slats, x1 - 0.01, x1, L2, TOP, bay + r, south, { skip: "duwns" });
  b.box(slats, x0, block, L2, TOP, north, bay, { skip: "dus" });
  const bend = Array.from({ length: 9 }, (_, i) => {
    const t = (i / 8) * (Math.PI / 2);
    return [x1 + r * (1 - Math.cos(t)), bay + r * (1 - Math.sin(t))];
  });
  for (let i = 1; i < bend.length; i++) {
    const [[px, pz], [qx, qz]] = [bend[i - 1], bend[i]];
    b.face(slats, [[px, L2, pz], [qx, L2, qz], [qx, TOP, qz], [px, TOP, pz]]);
  }
  b.box(slats, x1 + r, 631.7, L2, TOP, bay - 0.01, bay, { skip: "dunwe" });
  b.box(S.white, 631.7, block, L2, TOP, bay, bay + 0.2, { skip: "dun" });
  b.picture(S.ink, [MID - 0.4, L2 + 1.95, north - 0.02], [-1.1, 0, 0], [0, 0.28, 0], 200, lettering(["Cafe"], { size: 0.9, ink: "#f4efe2" }));

  // Stone top over steel under-counter fridges with cut-in grips.
  const end = bay + 0.45;
  b.box(S.quartz, x1, back, COUNTER - 0.05, COUNTER, bay + 0.02, south);
  b.box(S.white, x1, back - 0.02, L2, COUNTER - 0.05, end, end + 0.03, { skip: "ud" });
  b.box(S.white, x1, back - 0.02, L2, COUNTER - 0.05, south - 0.05, south - 0.02, { skip: "ud" });
  b.box(S.dark, x1, back - 0.12, L2, COUNTER - 0.05, end, south - 0.05, { skip: "udns" });
  for (let z = end + 0.35; z < south - 0.7; z += 0.72) {
    const f = back - 0.05;
    b.box(S.steel, f - 0.05, f, L2 + 0.12, L2 + 0.72, z, z + 0.7);
    b.box(S.steel, f - 0.05, f + 0.015, L2 + 0.735, L2 + 0.8, z, z + 0.7);
    b.box(S.dark, f - 0.001, f + 0.002, L2 + 0.5, L2 + 0.64, z + 0.2, z + 0.5, { skip: "w" });
    b.face(S.edge, [[f + 0.003, L2 + 0.51, z + 0.49], [f + 0.003, L2 + 0.51, z + 0.21], [f + 0.02, L2 + 0.6, z + 0.21], [f + 0.02, L2 + 0.6, z + 0.49]]);
  }
  // A low walnut cabinet fills the corner, with a tray of cups on it.
  b.box(S.walnut, back, 631.7, L2, COUNTER - 0.05, bay, end, { skip: "udnw" });
  b.box(S.quartz, back, 631.7, COUNTER - 0.05, COUNTER, bay, end);
  const tray = new Piece(b, 631.38, COUNTER, bay + 0.24);
  tray.box(S.bin, -0.2, 0.2, 0, 0.015, -0.14, 0.14, "d");
  for (const x of [-0.13, 0, 0.13]) for (const z of [-0.07, 0.07]) tray.drum(S.quartz, x, z, 0.015, 0.1, 0.04, 12);

  for (const z of [296.3, 297.3, 298.3, 299.3]) tubeLamp(b, 630.68, z);
  for (const z of [297.6, 299.9]) light(b, 631.9, TOP, z, 0.8);

  // Pieces face -z in their own space. A quarter turn points them east, to the bay.
  const east = -Math.PI / 2;
  espresso(new Piece(b, 630.72, COUNTER, 298.05, east));
  grinder(new Piece(b, 630.68, COUNTER, 297.35, east));
  grinder(new Piece(b, 630.68, COUNTER, 297.1, east));
  brewer(new Piece(b, 630.7, COUNTER, 299.15, east));
  brewer(new Piece(b, 630.7, COUNTER, 299.6, east));
  sink(new Piece(b, 633.46, COUNTER, 299.93, Math.PI / 2));
  // Something dark and wide stands on the far work top in the photo. A second espresso machine is a guess.
  espresso(new Piece(b, 633.42, COUNTER, 294.2, Math.PI / 2), S.bin);
}

function espresso(p: Piece, body: Skin = S.steel) {
  for (const x of [-0.32, 0.32]) for (const z of [-0.17, 0.17]) p.drum(S.steel, x, z, 0, 0.07, 0.018, 8);
  p.box(S.frameBlack, -0.39, 0.39, 0.07, 0.13, -0.25, 0.23);
  p.box(S.edge, -0.35, 0.35, 0.13, 0.135, -0.24, 0.02, "d");
  p.box(body, -0.38, 0.38, 0.13, 0.4, 0.02, 0.23, "d");
  p.box(body, -0.38, 0.38, 0.33, 0.47, -0.2, 0.23);
  p.box(S.screen, -0.36, 0.36, 0.36, 0.44, -0.204, -0.2, "s");
  for (const x of [-0.19, 0.19]) {
    p.drum(S.steel, x, -0.12, 0.27, 0.33, 0.036, 14);
    p.tube(S.frameBlack, [[x, 0.275, -0.14], [x, 0.26, -0.3]], 0.013, 6);
    for (const k of [-0.05, 0, 0.05]) p.box(S.cabinet, x + k - 0.012, x + k + 0.012, 0.39, 0.41, -0.207, -0.204, "s");
  }
  for (const x of [-0.345, 0.345]) p.tube(S.steel, [[x, 0.36, -0.2], [x, 0.33, -0.27], [x * 0.97, 0.15, -0.25]], 0.006, 6);
  // Cups keep warm behind a low rail on top.
  for (let i = 0; i < 6; i++) for (const z of [-0.02, 0.1]) p.drum(S.quartz, -0.27 + i * 0.108, z, 0.47, 0.53, 0.038, 10);
  p.tube(S.steel, [[-0.36, 0.52, 0.2], [-0.36, 0.52, -0.17], [0.36, 0.52, -0.17], [0.36, 0.52, 0.2]], 0.005, 5);
}

function grinder(p: Piece) {
  p.box(S.frameBlack, -0.08, 0.08, 0, 0.03, -0.17, 0.12, "d").box(S.bin, -0.07, 0.07, 0.03, 0.36, -0.04, 0.11, "d");
  p.box(S.steel, -0.035, 0.035, 0.24, 0.29, -0.11, -0.04).drum(S.edge, 0, 0.035, 0.36, 0.39, 0.075, 14).drum(S.soil, 0, 0.035, 0.39, 0.5, 0.07, 14).drum(S.frameBlack, 0, 0.035, 0.5, 0.515, 0.078, 14);
}

/** A drip brewer over a steel flask. */
function brewer(p: Piece) {
  p.box(S.frameBlack, -0.12, 0.12, 0, 0.04, -0.2, 0.18, "d").box(S.steel, -0.11, 0.11, 0.04, 0.6, 0.05, 0.18, "d").box(S.steel, -0.12, 0.12, 0.5, 0.68, -0.19, 0.18);
  p.box(S.screen, -0.06, 0.06, 0.57, 0.63, -0.193, -0.19, "s");
  p.drum(S.steel, 0, -0.07, 0.04, 0.36, 0.085, 18).drum(S.frameBlack, 0, -0.07, 0.36, 0.41, 0.07, 18).drum(S.bin, 0, -0.07, 0.43, 0.5, 0.075, 16);
  p.box(S.frameBlack, -0.015, 0.015, 0.09, 0.13, -0.19, -0.14);
}

/** A basin sunk in the stone and a curved tap. */
function sink(p: Piece) {
  p.box(S.steel, -0.24, 0.24, 0, 0.004, -0.17, 0.12, "d").box(S.bin, -0.22, 0.22, 0.004, 0.005, -0.15, 0.1, "dwens");
  p.drum(S.steel, 0, 0.16, 0, 0.03, 0.024, 12);
  p.tube(S.steel, [[0, 0.02, 0.16], [0, 0.22, 0.16], [0, 0.28, 0.12], [0, 0.3, 0.05], [0, 0.28, -0.02], [0, 0.22, -0.04]], 0.011, 8);
  p.tube(S.steel, [[0.02, 0.05, 0.16], [0.08, 0.08, 0.16]], 0.007, 6);
}

const MENU = [
  ["Espresso", "Drip coffee", "Americano", "Latte", "Cappuccino", "Mocha"],
  ["Hot tea", "Chai latte", "Hot chocolate", "Cold brew", "Iced tea", "Lemonade"],
  ["Bagel", "Muffin", "Croissant", "Cookie", "Fruit", "Yogurt"],
];
/** Plain names and no prices, because the real menu is not known. */
function menu(ctx: CanvasRenderingContext2D, wide: number, high: number) {
  ctx.fillStyle = "#17181a";
  ctx.fillRect(0, 0, wide, high);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const third = wide / 3;
  MENU.forEach((items, i) => {
    const x = third * (i + 0.09);
    ctx.fillStyle = "#e6bd5c";
    ctx.font = `700 ${high * 0.135}px Helvetica, Arial, sans-serif`;
    ctx.fillText(["Coffee", "Tea and cold", "To eat"][i], x, high * 0.13);
    ctx.fillRect(x, high * 0.215, third * 0.82, Math.max(1, high * 0.01));
    ctx.fillStyle = "#ffffff";
    ctx.font = `600 ${high * 0.112}px Helvetica, Arial, sans-serif`;
    items.forEach((item, k) => ctx.fillText(item, x, high * (0.3 + k * 0.125)));
  });
}

/** Where guests order: a pastry case, the till, a menu above and a place to pick up. The photo stops short of it, so this
 * whole end is a guess. */
function orderPoint(b: Builder) {
  const z = BAR.z1 - 0.3;
  const [m0, m1] = BAR.open;
  const mid = (m0 + m1) / 2;
  const hang = BAR.z1 - 0.4;
  b.box(S.frameBlack, m0 + 0.1, m1 - 0.1, L2 + 2.02, L2 + 2.58, hang - 0.02, hang + 0.02);
  for (const x of [m0 + 0.4, m1 - 0.4]) new Piece(b, x, L2, hang).drum(S.steel, 0, 0, 2.58, CEILING, 0.008, 6);
  b.picture(S.ink, [mid, L2 + 2.3, hang + 0.022], [m1 - m0 - 0.24, 0, 0], [0, 0.52, 0], 300, menu);

  // Two rows of lights over the queue. They also light the menu.
  for (const x of [mid - 1.2, mid, mid + 1.2]) for (const d of [302.5, 304.4]) light(b, x, TOP, d, 0.9);

  // The pastry case: a dark foot, two levels and clear glass.
  const [c0, c1] = [m0 + 0.08, m0 + 1.13];
  const [n, s] = [z - 0.28, z + 0.16];
  b.box(S.frameBlack, c0, c1, COUNTER, COUNTER + 0.05, n, s, { skip: "d" });
  b.box(S.edge, c0 + 0.015, c1 - 0.015, COUNTER + 0.25, COUNTER + 0.258, n + 0.02, s - 0.1);
  b.box(S.frameBlack, c0, c1, COUNTER + 0.45, COUNTER + 0.47, n, s);
  for (const x of [c0, c1 - 0.014]) for (const d of [n, s - 0.014]) b.box(S.frameBlack, x, x + 0.014, COUNTER + 0.05, COUNTER + 0.45, d, d + 0.014, { skip: "ud" });
  pane(b, S.glass, "z", s - 0.006, c0 + 0.014, c1 - 0.014, COUNTER + 0.05, COUNTER + 0.45, false);
  for (const x of [c0 + 0.006, c1 - 0.006]) pane(b, S.glass, "x", x, n + 0.014, s - 0.014, COUNTER + 0.05, COUNTER + 0.45, false);
  for (const [y, back] of [[COUNTER + 0.05, 0], [COUNTER + 0.258, 0.06]])
    for (let i = 0; i < 3; i++) {
      const p = new Piece(b, c0 + 0.19 + i * 0.335, y, z - 0.07 - back);
      p.box(S.quartz, -0.145, 0.145, 0, 0.012, -0.12, 0.12, "d");
      const kind = (i + (back ? 1 : 0)) % 3;
      for (const x of [-0.09, 0, 0.09])
        for (const d of [-0.055, 0.055]) {
          if (kind === 0) p.drum(S.oak, x, d, 0.012, 0.05, 0.026, 10).drum(S.walnut, x, d, 0.05, 0.075, 0.035, 10);
          else if (kind === 1) p.drum(S.maple, x, d, 0.012, 0.028, 0.041, 14);
          else p.tube(S.oak, [[x - 0.035, 0.03, d + 0.02], [x - 0.015, 0.04, d - 0.012], [x + 0.015, 0.04, d - 0.012], [x + 0.035, 0.03, d + 0.02]], 0.019, 7);
        }
    }

  // The till faces the staff, the card reader faces the guest.
  const till = new Piece(b, m0 + 1.55, COUNTER, z - 0.1);
  till.box(S.frameWhite, -0.09, 0.09, 0, 0.012, -0.08, 0.08, "d").box(S.frameWhite, -0.02, 0.02, 0.012, 0.16, -0.01, 0.02, "d");
  const slab = new Piece(b, m0 + 1.55, COUNTER, z - 0.1);
  slab.sheet(S.frameWhite, [[[-0.14, 0.1, -0.05], [0.14, 0.1, -0.05]], [[-0.14, 0.27, 0.05], [0.14, 0.27, 0.05]]], 0.014);
  slab.sheet(S.screen, [[[-0.128, 0.113, -0.052], [0.128, 0.113, -0.052]], [[-0.128, 0.268, 0.039], [0.128, 0.268, 0.039]]], 0.004);
  new Piece(b, m0 + 1.8, COUNTER, z + 0.06).box(S.frameBlack, -0.038, 0.038, 0, 0.035, -0.075, 0.075, "d").box(S.screen, -0.03, 0.03, 0.035, 0.037, -0.065, -0.005, "d").box(S.edge, -0.03, 0.03, 0.035, 0.037, 0.005, 0.06, "d");

  // Two small signs that stand on the stone, a cup of straws and two drinks to collect.
  const sign = (x: number, d: number, words: string) => {
    b.box(S.frameBlack, x - 0.12, x + 0.12, COUNTER, COUNTER + 0.13, d - 0.012, d, { skip: "d" });
    b.picture(S.ink, [x, COUNTER + 0.068, d + 0.002], [0.22, 0, 0], [0, 0.105, 0], 420, lettering([words], { back: "#17181a", size: 0.6 }));
  };
  sign(m0 + 1.38, z + 0.2, "Order here");
  sign(m1 - 0.4, z + 0.2, "Pick up");
  for (const [x, d] of [[m1 - 0.52, z + 0.02], [m1 - 0.33, z - 0.04]]) cup(new Piece(b, x, COUNTER, d));
  const jar = new Piece(b, m1 - 0.12, COUNTER, z);
  jar.drum(S.steel, 0, 0, 0, 0.11, 0.04, 12);
  for (let i = 0; i < 7; i++) jar.tube(S.frameWhite, [[Math.cos(i * 2.4) * 0.018, 0.05, Math.sin(i * 2.4) * 0.018], [Math.cos(i * 2.4) * 0.034, 0.2, Math.sin(i * 2.4) * 0.034]], 0.003, 4);
}

function cup(p: Piece) {
  p.drum(S.frameWhite, 0, 0, 0, 0.11, 0.038, 14).drum(S.walnut, 0, 0, 0.035, 0.085, 0.0395, 14).drum(S.bin, 0, 0, 0.11, 0.122, 0.041, 14);
}

const GREEN: Skin = { color: 0x3f8f72, rough: 0.2 };
