import type { Builder } from "../build.ts";
import type { P3 } from "../collider.ts";
import { Piece, pane, rail, tube } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { plate } from "../../leeds/interior/common.ts";
import { S } from "../../leeds/interior/plan.ts";
import { honeyRail } from "./finishes.ts";
import { ATRIUM as A, UP, Y } from "./plan.ts";

// Parts of the atrium, measured from CU's photograph of 2020 (docs/research/umc-norlin.md) with a rough camera solve.
// PHOTO marks what it shows, to about 0.3 m. GUESS marks what it does not.

/** PHOTO: pale maple panels, split-face sandstone in thin uneven courses, and smooth grey stone beside it. */
export const maple: Skin = { color: 0xc4996a, wood: -0.2, joint: [1.12, 2.36, 0.008], seam: 0.58, vary: 0.05, rough: 0.46 };
export const splitStone: Skin = { color: 0xa17b65, rough: 0.95, joint: [0.71, 0.065, 0.007, 0.37], seam: 0.5, vary: 0.34, fiber: 0.6 };
export const greyStone: Skin = { color: 0xb5afa2, rough: 0.82, joint: [9, 1.52, 0.008], seam: 0.68, fiber: 0.16 };
/** PHOTO: polished red-brown slabs, about twice as long as they are deep. */
export const redSlab: Skin = { color: 0x85564a, rough: 0.2, polish: 0.1, joint: [0.92, 0.46, 0.006, 0.5], seam: 0.58, vary: 0.15, fiber: 0.16 };
export const stairTread: Skin = { color: 0x7d4d3e, rough: 0.45, fiber: 0.35 };
export const stairRiser: Skin = { color: 0x57352b, rough: 0.7, fiber: 0.35 };
const stones: Skin[] = [
  { color: 0xb58d71, rough: 0.95, fiber: 0.7 },
  { color: 0x8d6453, rough: 0.95, fiber: 0.7 },
  { color: 0xa57a68, rough: 0.95, fiber: 0.7 },
];
const plaster: Skin = { color: 0xe3d5bb, rough: 0.9 };
const dish: Skin = { color: 0xd9dcda, rough: 0.35, glow: 0.12 };
const bulb: Skin = { color: 0xf3f6ff, glow: 1.5 };
const gold: Skin = { color: 0xc6a550, fiber: 0.4, rough: 0.95 };
const charcoal: Skin = { color: 0x2a2b2e, fiber: 0.4, rough: 0.95 };

/** Repeatable numbers from 0 to 1, so that every bake sees the same room. */
const dice = (seed: number) => {
  let s = seed * 7919 + 13;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

/** PHOTO: how far piers stand out from the wall line, and the two widths they are made of. */
export const PIER = { out: 0.45, stone: 1.5, trim: 0.4, half: 1.15 } as const;
/** PHOTO: about 5.5 m apart. GUESS: that the rhythm runs on to the north end. */
export const PIERS = [180.4, 186, 191.6, 197.2, 202.8, 208.4, 214] as const;
/** The backs of the galleries, just inside the shell, and of the shop windows, where the ground has been dug away. */
const GALLERY = -85.98,
  SHOP = A.west - 0.15;
/** PHOTO: the second floor. GUESS: the two above it. */
export const LEVELS = [UP, 11.4, 15.1] as const;
export const PIER_TOP = 18.4;

/** Stones that stand out of a split-face wall. One course holds at most one of them, so none overlap. */
export function relief(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, from: number, to: number, low: number, high: number, seed: number, share = 0.32, clear: (s: number, y: number) => boolean = () => true) {
  const random = dice(seed);
  const course = 0.065;
  for (let y = low + 0.01; y + course < high; y += course) {
    for (let s = from; s < to; s += 0.75) {
      const [pick, start, length, out, tone] = [random(), random(), random(), random(), random()];
      const end = Math.min(to, s + 0.75);
      const long = Math.min(0.16 + 0.4 * length, end - s);
      const s0 = s + (end - s - long) * start;
      if (pick > share || !clear(s0 + long / 2, y)) continue;
      const d = 0.014 + 0.04 * out;
      const skin = stones[Math.floor(tone * stones.length)];
      const [p, q] = face > 0 ? [at, at + d] : [at - d, at];
      if (axis === "x") b.box(skin, p, q, y, y + course - 0.008, s0, s0 + long, { skip: face > 0 ? "w" : "e" });
      else b.box(skin, s0, s0 + long, y, y + course - 0.008, p, q, { skip: face > 0 ? "n" : "s" });
    }
  }
}

/** A tall pier: rough stone between two smooth grey edges. A lamp on it washes the lower stone. */
export function pier(b: Builder, side: 1 | -1, z: number, back: number, seed: number) {
  const wall = side > 0 ? A.west : A.east;
  const front = wall + side * PIER.out;
  const stone = front - side * 0.12;
  const h = PIER.stone / 2;
  b.wall(splitStone, "x", stone, side, z - h, z + h, Y, PIER_TOP, [], { stop: null });
  relief(b, "x", stone, side, z - h, z + h, Y + 0.16, LEVELS[1], seed);
  for (const s of [-1, 1] as const) {
    const [a, c] = [z + s * h, z + s * PIER.half];
    b.wall(greyStone, "x", front, side, Math.min(a, c), Math.max(a, c), Y, PIER_TOP, [], { stop: null });
    b.wall(greyStone, "z", c, s, Math.min(back, front), Math.max(back, front), Y, PIER_TOP, [], { stop: null });
    b.wall(greyStone, "z", a, s > 0 ? -1 : 1, Math.min(stone, front), Math.max(stone, front), Y, PIER_TOP, [], { stop: null });
  }
  b.box(greyStone, Math.min(wall, front), Math.max(wall, front), PIER_TOP - 0.02, PIER_TOP + 0.1, z - PIER.half, z + PIER.half);
  b.box(S.stoneBase, Math.min(wall, front + side * 0.015), Math.max(wall, front + side * 0.015), Y, Y + 0.15, z - PIER.half - 0.015, z + PIER.half + 0.015, { skip: "d" });
  b.shapes.box("wall", wall, front, Y, PIER_TOP, z - PIER.half, z + PIER.half);
  // PHOTO: light falls from just under four metres. GUESS: the slim lamp that throws it.
  const y = Y + 3.95,
    x = stone + side * 0.2;
  b.box(S.frameBlack, x - 0.05, x + 0.05, y, y + 0.07, z - 0.6, z + 0.6);
  for (const s of [-0.5, 0.5]) b.box(S.frameBlack, Math.min(stone, x), Math.max(stone, x), y + 0.02, y + 0.05, z + s - 0.015, z + s + 0.015);
  b.lamp(S.tube, [x, y - 0.006, z], [0.08, 0, 0], [0, 0, 1.15], 1.5, [1, 0.95, 0.88]);
}

/** A railing between two points of a level floor: black bars under a wooden cap. */
export function balustrade(b: Builder, from: P3, to: P3) {
  rail(b, { line: [from, to], high: 1.07, post: S.frameBlack, cap: honeyRail, capSize: [0.12, 0.05], bars: 0.12, every: 1.65, foot: 0.09 });
}

/** The open galleries above one bay of the west wall. `first` is the lowest level that has one. */
export function galleries(b: Builder, z0: number, z1: number, first: number, seed: number) {
  const line = A.west + 0.3;
  const middle = (z0 + z1) / 2;
  for (let i = first; i < LEVELS.length; i++) {
    const y = LEVELS[i];
    const high = i + 1 < LEVELS.length ? LEVELS[i + 1] - 1 : PIER_TOP;
    b.wall(plaster, "x", GALLERY, 1, z0, z1, y, high, [], { stop: null });
    b.panel(plaster, [0, high, 0], [1, 0, 0], [0, 0, 1], [[GALLERY, z0], [line, z0], [line, z1], [GALLERY, z1]], [], { density: 5 });
    b.panel(charcoal, [0, y, 0], [1, 0, 0], [0, 0, -1], [[GALLERY, -z1], [line, -z1], [line, -z0], [GALLERY, -z0]], [], { density: 4 });
    // PHOTO: a wood front hides each floor, with a cap under the bars.
    b.wall(maple, "x", line, 1, z0, z1, y - 1, y, [], { stop: null });
    b.box(honeyRail, line - 0.04, line + 0.035, y - 0.01, y + 0.045, z0, z1);
    b.box(honeyRail, line - 0.01, line + 0.012, y - 1.02, y - 0.94, z0, z1);
    balustrade(b, [line - 0.05, y + 0.03, z0], [line - 0.05, y + 0.03, z1]);
    // GUESS: what stands on the back wall. A door in some bays, a plain board in the others.
    const door = (seed + i) % 2 === 0;
    const s = middle + (seed % 3 - 1) * 0.5;
    const box = (skin: Skin, a: number, c: number, low: number, top: number, d: number) => b.box(skin, GALLERY, GALLERY + d, y + low, y + top, s + a, s + c, { skip: "w" });
    if (door) {
      box(S.frameBlack, -0.53, 0.53, 0, 2.2, 0.03);
      box(S.mapleUp, -0.47, 0.47, 0.01, 2.14, 0.045);
      box(S.brightPane, 0.18, 0.34, 1.1, 1.95, 0.05);
      box(S.steel, 0.36, 0.41, 0.95, 1.12, 0.07);
    } else {
      box(S.edge, -0.85, 0.85, 0.95, 2.05, 0.02);
      box(S.grey, -0.81, 0.81, 0.99, 2.01, 0.026);
    }
    b.lamp(S.tube, [A.west - 0.05, high - 0.01, middle], [0.12, 0, 0], [0, 0, 2], 1.1, [1, 0.92, 0.8]);
  }
}

const folded: readonly Skin[] = [charcoal, gold, { color: 0x9a9c9e, fiber: 0.5, rough: 1 }, { color: 0xe7e4dc, fiber: 0.3, rough: 1 }];
export type Goods = "clothes" | "books" | "shades" | "bank";

/** PHOTO: a shop front between two piers. Dark frames, a bar at 2.55 m, panes above it and dark slats at the top. */
export function shopFront(b: Builder, z0: number, z1: number, goods: Goods, { high = 3.2, slats = 0.6, doors = false, seed = 1 } = {}) {
  const x = A.west + 0.28;
  const top = Y + high;
  const middle = (z0 + z1) / 2;
  // The lit space behind the glass.
  b.wall(plaster, "x", SHOP, 1, z0, z1, Y, top, [], { stop: null });
  b.panel(plaster, [0, top, 0], [1, 0, 0], [0, 0, 1], [[SHOP, z0], [x, z0], [x, z1], [SHOP, z1]]);
  b.panel(S.stone, [0, Y + 0.004, 0], [1, 0, 0], [0, 0, -1], [[SHOP, -z1], [x, -z1], [x, -z0], [SHOP, -z0]]);
  b.lamp(S.tube, [x - 0.14, top - 0.012, middle], [0.07, 0, 0], [0, 0, z1 - z0 - 0.5], 1.7, [1, 0.94, 0.84]);
  // Frame, posts, sill and the bar over the doors.
  const post = (z: number, wide = 0.065) => b.box(S.frameBlack, x - 0.06, x + 0.06, Y, top, z - wide / 2, z + wide / 2);
  const bar = (y: number, tall = 0.065) => b.box(S.frameBlack, x - 0.055, x + 0.055, y - tall / 2, y + tall / 2, z0, z1);
  const cuts = doors ? [middle - 0.95, middle + 0.95] : [z0 + (z1 - z0) / 3, z1 - (z1 - z0) / 3];
  for (const z of [z0 + 0.035, ...cuts, z1 - 0.035]) post(z);
  const split = Y + Math.min(2.55, high - 0.45);
  bar(split);
  bar(top - 0.035, 0.07);
  bar(Y + 0.07, 0.14);
  pane(b, S.glass, "x", x, z0, z1, Y + 0.1, top);
  if (doors)
    for (const s of [-1, 1]) {
      post(middle + s * 0.035, 0.06);
      b.box(S.frameBlack, x - 0.03, x + 0.03, Y + 0.12, Y + 0.32, middle + s * 0.06, middle + s * 0.93);
      tube(b, S.steel, [[x + 0.03, Y + 0.85, middle + s * 0.13], [x + 0.1, Y + 0.85, middle + s * 0.13], [x + 0.1, Y + 1.35, middle + s * 0.13], [x + 0.03, Y + 1.35, middle + s * 0.13]], 0.012, 6);
    }
  if (slats) {
    b.wall(S.dark, "x", x - 0.02, 1, z0, z1, top, top + slats, [], { stop: null });
    for (let y = top + 0.05; y < top + slats - 0.03; y += 0.075) b.box(S.frameBlack, x - 0.02, x + 0.05, y, y + 0.03, z0, z1);
    for (const z of [z0 + 0.02, middle, z1 - 0.02]) b.box(S.frameBlack, x, x + 0.065, top, top + slats, z - 0.02, z + 0.02);
  }
  // GUESS: what is shown. No names, marks or covers are copied.
  const random = dice(seed);
  const back = SHOP + 0.01;
  const free = (z: number, wide: number) => !doors || Math.abs(z - middle) > 0.95 + wide / 2;
  if (goods === "clothes" || goods === "books") {
    const shelves = goods === "books" ? [0.42, 0.82, 1.22, 1.62, 2.02] : [0.42, 0.86, 1.3];
    for (const h of shelves) b.box(S.oak, back, back + 0.27, Y + h - 0.03, Y + h, z0 + 0.08, z1 - 0.08, { skip: "w" });
    for (const h of shelves)
      for (let z = z0 + 0.14; z < z1 - 0.3; ) {
        if (goods === "books") {
          const thick = 0.035 + 0.045 * random();
          if (random() > 0.1) b.box(folded[Math.floor(random() * 4)], back + 0.03, back + 0.2 + 0.05 * random(), Y + h, Y + h + 0.2 + 0.1 * random(), z, z + thick, { skip: "dw" });
          z += thick + 0.004;
        } else {
          const cloth = folded[Math.floor(random() * 4)];
          const layers = 3 + Math.floor(random() * 4);
          for (let k = 0; k < layers; k++) b.box(cloth, back + 0.02, back + 0.24 + 0.012 * (k % 2), Y + h + k * 0.042, Y + h + 0.036 + k * 0.042, z, z + 0.29 - 0.008 * (k % 3), { skip: "dw" });
          z += 0.38;
        }
      }
    if (goods === "clothes") {
      // Shirts on a rail over the shelves.
      tube(b, S.steel, [[back + 0.14, Y + 2.3, z0 + 0.1], [back + 0.14, Y + 2.3, z1 - 0.1]], 0.012, 6);
      for (let z = z0 + 0.5; z < z1 - 0.4; z += 0.78) {
        if (!free(z, 0.5) && random() < 0.5) continue;
        const cloth = folded[Math.floor(random() * 4)];
        const d = back + 0.15;
        for (const [skin, out, face] of [[cloth, 0.012, 1], [cloth, -0.012, -1]] as const) {
          const outline: [number, number][] = [[-0.2, 1.52], [0.2, 1.52], [0.2, 1.95], [0.33, 1.86], [0.38, 2.0], [0.2, 2.2], [0.08, 2.23], [-0.08, 2.23], [-0.2, 2.2], [-0.38, 2.0], [-0.33, 1.86], [-0.2, 1.95]];
          // Two convex halves and the sleeves, so that a fan of triangles fills them.
          for (const part of [[0, 1, 2, 5, 6, 7, 8, 11], [2, 3, 4, 5], [8, 9, 10, 11]]) {
            const corners = part.map((i): P3 => [d + out, Y + outline[i][1], z - outline[i][0]]);
            b.face(skin, face > 0 ? corners : corners.reverse());
          }
        }
        tube(b, S.steel, [[d, Y + 2.23, z], [d, Y + 2.3, z]], 0.005, 4);
      }
    }
  } else if (goods === "shades") {
    // A closed office: roller shades, each drawn a little differently.
    const edges = [z0 + 0.07, ...cuts, z1 - 0.07];
    for (let i = 1; i < edges.length; i++) {
      const low = Y + 0.95 + 0.5 * random();
      b.box(S.cream, x - 0.13, x - 0.12, low, split, edges[i - 1] + 0.05, edges[i] - 0.05);
      b.box(S.edge, x - 0.135, x - 0.115, low - 0.025, low, edges[i - 1] + 0.05, edges[i] - 0.05);
    }
    b.box(S.oak, back, back + 0.28, Y + 0.7, Y + 0.74, z0 + 0.1, z1 - 0.1);
  } else {
    // A cash machine beside a counter.
    b.box(S.bin, back, back + 0.3, Y, Y + 1.95, z0 + 0.35, z0 + 1.05);
    b.box(S.screen, back + 0.3, back + 0.306, Y + 1.15, Y + 1.5, z0 + 0.48, z0 + 0.92);
    b.box(S.edge, back + 0.3, back + 0.33, Y + 0.9, Y + 1.05, z0 + 0.5, z0 + 0.9);
    b.box(S.mapleUp, back, back + 0.26, Y, Y + 1.02, z0 + 1.35, z1 - 0.15);
    b.box(S.quartz, back, back + 0.3, Y + 1.02, Y + 1.06, z0 + 1.3, z1 - 0.12);
  }
}

/** PHOTO: a black can over a wide pale dish with a bright bulb under it, on a cord from an arm on the wall. */
export function dishLamp(b: Builder, x: number, y: number, z: number, wall: number, arm: number) {
  new Piece(b, x, y, z)
    .drum(S.frameBlack, 0, 0, 0.13, 0.4, 0.09, 18)
    .drum(dish, 0, 0, 0.1, 0.15, 0.13, 24)
    .drum(dish, 0, 0, 0.06, 0.105, 0.23, 28)
    .drum(dish, 0, 0, 0.03, 0.065, 0.33, 32)
    .drum(bulb, 0, 0, -0.03, 0.03, 0.26, 28)
    .drum(S.steel, 0, 0, -0.08, -0.03, 0.1, 18)
    .drum(bulb, 0, 0, -0.17, -0.08, 0.08, 16);
  tube(b, S.frameBlack, [[x, y + 0.4, z], [x, arm, z]], 0.008, 5);
  tube(b, S.edge, [[wall, arm, z], [x + Math.sign(x - wall) * 0.06, arm, z]], 0.018, 8);
  b.lamp(bulb, [x, y - 0.18, z], [0.45, 0, 0], [0, 0, 0.45], 2.3, [1, 0.94, 0.85], false);
}

/** PHOTO: small weeping figs in dark tubs. */
export function fig(b: Builder, x: number, y: number, z: number, high: number, wide: number, seed: number) {
  const p = new Piece(b, x, y, z);
  const random = dice(seed);
  p.drum(S.bin, 0, 0, 0, 0.42, 0.24, 20).drum(S.soil, 0, 0, 0.4, 0.425, 0.21, 16);
  const crown = high - wide * 0.72;
  for (let i = 0; i < 3; i++) p.tube(S.walnut, [[0.05 * Math.cos(i * 2.1), 0.4, 0.05 * Math.sin(i * 2.1)], [0.03 * Math.cos(i * 2.1 + 2), crown * 0.7, 0.03 * Math.sin(i * 2.1 + 2)], [wide * 0.3 * Math.cos(i * 2.1), crown + 0.1, wide * 0.3 * Math.sin(i * 2.1)]], 0.016, 6);
  for (let i = 0; i < 420; i++) {
    const h = 2 * random() - 1,
      turn = random() * Math.PI * 2,
      r = wide * (0.55 + 0.45 * random()) * (0.85 + 0.15 * Math.sin(turn * 3 + h * 4));
    const flat = Math.sqrt(1 - h * h) * r;
    const [cx, cy, cz] = [Math.cos(turn) * flat, crown + h * r * 0.75, Math.sin(turn) * flat];
    const [lx, lz] = [Math.cos(turn + random() - 0.5), Math.sin(turn + random() - 0.5)];
    const [long, half] = [0.075 + 0.05 * random(), 0.022 + 0.014 * random()];
    const drop = 0.4 + 0.7 * random();
    const at = (s: number, t: number): P3 => [x + cx + lx * long * s - lz * half * t, y + cy - long * drop * s, z + cz + lz * long * s + lx * half * t];
    const leaf = [at(0, 0), at(0.5, 1), at(1.2, 0), at(0.5, -1)];
    b.face(S.leaf, leaf);
    b.face(S.leaf, leaf.reverse());
  }
  p.block(-0.24, 0.24, -0.24, 0.24);
}

/** PHOTO: posters in black frames on floor stands. The words here are our own. */
export function easel(b: Builder, x: number, z: number, lines: readonly string[], back: string, ink: string) {
  const p = new Piece(b, x, Y, z);
  p.box(S.frameBlack, -0.39, 0.39, 0.72, 1.86, -0.02, 0.02);
  for (const s of [-1, 1]) p.box(S.frameBlack, s * 0.33 - 0.015, s * 0.33 + 0.015, 0.03, 0.72, -0.015, 0.015).box(S.frameBlack, s * 0.33 - 0.02, s * 0.33 + 0.02, 0, 0.035, -0.26, 0.26);
  p.box(S.frameBlack, -0.33, 0.33, 0.5, 0.53, -0.012, 0.012);
  for (const s of [-1, 1] as const) plate(b, "z", z + s * 0.02, s, x, Y + 1.29, lines, 0.71, 1.07, { back, ink, size: 0.5, weight: 700 }, 170);
  p.block(-0.4, 0.4, -0.26, 0.26);
}

/** GUESS: a plain wooden bench against a pier, or along another wall with a different `turn`. */
export function bench(b: Builder, x: number, z: number, turn = Math.PI / 2) {
  const p = new Piece(b, x, Y, z, turn);
  p.box(S.oak, -0.72, 0.72, 0.41, 0.46, -0.21, 0.21);
  for (const s of [-1, 1]) p.box(S.oakUp, s * 0.62 - 0.035, s * 0.62 + 0.035, 0, 0.41, -0.19, 0.19, "ud");
  p.box(S.oak, -0.585, 0.585, 0.14, 0.19, -0.03, 0.03);
  p.block(-0.72, 0.72, -0.21, 0.21, 0.6);
}
