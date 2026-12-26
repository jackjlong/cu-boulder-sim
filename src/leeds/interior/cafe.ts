import type { Builder } from "../../interiors/build.ts";
import { chair, glazing, pane, Piece, plant, postTable, roundTable, stool } from "../../interiors/parts.ts";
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
  for (const [x] of both(GLASS - 0.55, 0)) for (let z = NECK.z0 + 1.2; z < z1; z += 2.1) light(b, x, TOP, z, 0.5);
  for (const [x] of both(634.5, 0)) for (let z = z0 + 1; z < 302; z += 2.4) light(b, x - Math.sign(x - MID) * 0.35, TOP, z, 0.45);
  for (const x of [MID - 1.6, MID + 1.6]) for (const z of [279.6, 282.4, 285.2, 288]) light(b, x, TOP, z, 0.7);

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
      b.box(S.leaf, s - 0.12, s + 0.12, L2 + 0.8, L2 + 0.86, z - 0.05, z + 0.05, { skip: "d" });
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
    b.wall(S.white, "z", z0 + 0.04, 1, x0, x1, L2, high);
    b.wall(S.white, "z", z1 - 0.04, -1, x0, x1, L2, high);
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
    roundTable(new Piece(b, at(639.3), L2, zm), S.tableTop, S.steel, 0.52, 0.74, S.maple);
    for (const t of [0.6, 2.2, 3.9, 5.3]) chair(new Piece(b, at(639.3) + Math.sin(t) * 0.78, L2, zm + Math.cos(t) * 0.78, t), S.greyShell, S.steel, false);
    b.box(S.screen, Math.min(at(deep), at(deep) + face * 0.04), Math.max(at(deep), at(deep) + face * 0.04), L2 + 1.05, L2 + 1.75, zm - 0.6, zm + 0.6);
    // A white board on one side wall.
    const [w0, w1] = span(638.2, 640.1);
    b.box(S.quartz, w0, w1, L2 + 0.85, L2 + 2.05, z1 - 0.07, z1 - 0.04);
    b.box(S.steel, w0, w1, L2 + 0.83, L2 + 0.86, z1 - 0.13, z1 - 0.04);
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
  for (const z of [BLOCK[1] + 0.8, BLOCK[1] + 1.4]) new Piece(b, (c0 + c1) / 2, L2 + 0.905, z).drum(S.steel, 0, 0, 0, 0.012, 0.17, 24).drum(S.dark, 0, 0, 0.012, 0.014, 0.14, 24);
  // Counter stools along the bar.
  for (const z of [300.9, 300.2, 299.5, 297.7, 297, 295.4, 294.7, 293.1, 292.4]) stool(new Piece(b, at(635.06), L2, z, side * (Math.PI / 2)), S.sky, S.maple, S.steel);
  b.shapes.fence("block", [[at(635.2), L2, 301.2], [at(635.2), L2, 292]], 1.6);
}

/** The bar in the middle, with a stone counter on both sides. */
function island(b: Builder) {
  const [z0, z1] = [290.6, 301.95];
  const counter = L2 + 0.91;
  b.shapes.box("block", 2 * MID - 634.67, 634.67, L2, L2 + 1.6, z0, z1);
  for (const side of [1, -1]) {
    const at = (x: number) => MID + side * (x - MID);
    const span = (p: number, q: number) => [at(p), at(q)].sort((m, n) => m - n) as [number, number];
    const [q0, q1] = span(633.7, 634.67);
    b.box(S.quartz, q0, q1, counter - 0.05, counter, z0, z1);
    // The stone runs down to the floor at both ends.
    b.box(S.quartz, q0, q1, L2, counter - 0.05, z1 - 0.05, z1, { skip: "ud" });
    b.box(S.quartz, q0, q1, L2, counter - 0.05, z0, z0 + 0.05, { skip: "ud" });
    const [w0, w1] = span(633.72, 634.3);
    b.box(S.oak, w0, w1, L2 + 0.1, counter - 0.05, z0 + 0.05, z1 - 0.05, { skip: "udns" });
    b.box(S.dark, w0 + 0.03, w1 - 0.03, L2, L2 + 0.1, z0 + 0.05, z1 - 0.05, { skip: "udns" });
    // Tall glass on the counter, in panes about 1.1 m wide with green edges.
    const edge: Skin = GREEN;
    for (let z = z0 + 0.1; z < z1 - 0.2; z += 1.12) {
      const end = Math.min(z + 1.1, z1 - 0.12);
      pane(b, S.glass, "x", at(633.9), z, end, counter, L2 + 2.45, false);
      b.box(edge, at(633.9) - 0.007, at(633.9) + 0.007, counter, L2 + 2.45, end - 0.008, end, { skip: "ud" });
    }
    // Shelves on steel rods behind the glass.
    const [s0, s1] = span(633.05, 633.4);
    for (const y of [1.38, 1.78, 2.18]) b.box(S.frameWhite, s0, s1, L2 + y, L2 + y + 0.05, z0 + 1.2, z1 - 1);
    for (let z = z0 + 1.5; z < z1 - 1; z += 1.9) new Piece(b, (s0 + s1) / 2, L2, z).drum(S.steel, 0, 0, 0.9, CEILING, 0.014, 6);
    let k = 0;
    for (let z = z0 + 1.4; z < z1 - 1.2; z += 0.33) {
      const y = [1.43, 1.83][k % 2];
      const wide = [0.05, 0.06, 0.045][k % 3];
      new Piece(b, (s0 + s1) / 2, L2 + y, z).drum([S.quartz, S.blue, S.rust][k % 3], 0, 0, 0, 0.1 + 0.06 * ((k * 7) % 3), wide, 10);
      k++;
    }
    // Work top behind.
    const [t0, t1] = span(632.35, 633);
    b.box(S.steel, t0, t1, L2 + 0.86, L2 + 0.9, z0 + 0.8, z1 - 0.8);
    b.box(S.bin, t0, t1, L2, L2 + 0.86, z0 + 0.8, z1 - 0.8, { skip: "ud" });
    // Glass tube lamps over the counter.
    for (let z = z1 - 0.6; z > z0; z -= 0.92) {
      const p = new Piece(b, at(634.15), L2, z);
      p.drum(S.bin, 0, 0, CEILING - 0.05, CEILING, 0.07, 16).drum(S.steel, 0, 0, 2.52, CEILING - 0.05, 0.004, 4).drum(S.steel, 0, 0, 2.32, 2.52, 0.048, 16).drum(S.bulb, 0, 0, 1.92, 2.32, 0.045, 16);
      b.lamp(S.bulb, [at(634.15), L2 + 1.9, z], [0.09, 0, 0], [0, 0, 0.09], 0.42, [1, 0.94, 0.85], false);
    }
    // Two coffee machines.
    for (const z of [298.6, 294.4]) {
      const x = at(632.7);
      b.box(S.steel, x - 0.24, x + 0.24, L2 + 0.93, L2 + 1.32, z - 0.42, z + 0.42);
      b.box(S.bin, x - 0.2, x + 0.2, L2 + 1.32, L2 + 1.4, z - 0.36, z + 0.36);
    }
  }
  // Wood fronts between the two counters, and a slatted core.
  for (const [z, s] of [[z1 - 0.35, 1], [z0 + 0.35, -1]] as const) {
    b.box(S.walnut, 2 * MID - 633.72, 633.72, L2, L2 + 0.86, z - 0.03, z + 0.03);
    b.box(S.quartz, 2 * MID - 633.72, 633.72, L2 + 0.86, L2 + 0.91, Math.min(z, z + s * 0.3), Math.max(z, z + s * 0.3));
    pane(b, S.glass, "z", z, 2 * MID - 633.7, 633.7, L2 + 0.91, L2 + 2.45, false);
  }
  b.box(slats, MID - 0.7, MID + 0.7, L2, TOP, z0 + 1.6, z1 - 2.2, { skip: "du" });
  b.picture(S.ink, [MID, L2 + 1.95, z1 - 2.18], [1.1, 0, 0], [0, 0.28, 0], 200, lettering(["Cafe"], { size: 0.9, ink: "#f4efe2" }));
  b.picture(S.ink, [MID, L2 + 1.95, z0 + 1.58], [-1.1, 0, 0], [0, 0.28, 0], 200, lettering(["Cafe"], { size: 0.9, ink: "#f4efe2" }));
}
const GREEN: Skin = { color: 0x3f8f72, rough: 0.2 };
