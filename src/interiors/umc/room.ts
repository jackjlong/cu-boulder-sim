import { Builder } from "../build.ts";
import { Piece, chair, downlight, plant, postTable, strip } from "../parts.ts";
import type { Skin } from "../skins.ts";
import type { GridBox } from "../surface.ts";
import { diffuser, exitSign, framed, light, pinboard, plate, skirting } from "../../leeds/interior/common.ts";
import { S } from "../../leeds/interior/plan.ts";

// The doors follow the north porch in halls/umc. The dining wing is a compressed reconstruction.
export const X = -80.665,
  Y = 2.72;
const top = Y + 3.74,
  west = X - 4.76,
  east = X + 4.76,
  front = 176.35,
  rear = 194.7;
export const grid: GridBox = { min: [-86.5, 2, 175], cells: [110, 14, 52], step: 0.4 };
// The service canopy and the shelves occlude probes, but this entire volume is enclosed.
export function enclosed(x: number, y: number, z: number) {
  return x > west && y > Y && y < top && ((x < east && z > front && z < rear) || (x < end && z > north && z < south));
}
const floor: Skin = { color: 0xaa9d8e, rough: 0.27, polish: 0.105, joint: [0.91, 0.455, 0.004, 0.5], seam: 0.52, vary: 0.09, fiber: 0.24 };
const brick: Skin = { color: 0xa66c50, rough: 0.9, joint: [0.34, 0.105, 0.012, 0.5], seam: 1.85, vary: 0.32, fiber: 0.65 };
const linen: Skin = { color: 0x346059, fiber: 0.8, rough: 0.9 };
const leather: Skin = { color: 0x914e32, rough: 0.46, fiber: 0.16 };
const brass: Skin = { color: 0xc19a5a, metal: 0.65, rough: 0.3 };
const backsplash: Skin = { color: 0x36574d, joint: [0.19, 0.094, 0.005, 0.5], seam: 2, vary: 0.22, polish: 0.05, rough: 0.27 };
const shade: Skin = { color: 0xffe4b5, glow: 0.58, fiber: 0.25 };
const board: Skin = { color: 0x292723, rough: 0.72 };
const coffee: Skin = { color: 0x3a2415 };
export const booths = [179, 182.4, 185.8, 189.2];
export const offset = 3.08;
export const seatGap = 0.69;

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

function tables(b: Builder, side: 1 | -1) {
  const x = X + side * offset;
  for (const [i, z] of booths.entries()) {
    if (side === 1 && (i === 1 || i === 2)) continue;
    const table = new Piece(b, x, Y, z);
    const booth = side === -1 || i === 2;
    postTable(table, S.oak, S.walnut, S.frameBlack, booth ? 1.65 : 1.15, 0.76);
    for (const end of [-1, 1]) {
      const p = new Piece(b, x, Y, z + end * seatGap, end > 0 ? 0 : Math.PI);
      if (!booth) {
        chair(p, S.walnut, S.frameBlack);
        continue;
      }
      // Curved seat and lumbar pad with separately piped seams.
      p.box(S.walnut, -0.88, 0.88, 0.055, 0.34, -0.24, 0.27)
        .box(S.base, -0.83, 0.83, 0, 0.06, -0.21, 0.23)
        .box(S.oakUp, -0.88, 0.88, 0.34, 1.015, 0.255, 0.305)
        .box(S.walnut, -0.89, 0.89, 1.01, 1.04, 0.18, 0.315);
      const fabric = side < 0 ? linen : leather;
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
    if (i !== 0 || side === 1) {
      mug(table, -0.24, 0.17);
      if (i % 2 === 0) mug(table, 0.24, -0.17);
      table.box(S.edge, -0.16, 0.1, 0.741, 0.757, -0.17, 0.04).box(S.white, -0.156, 0.096, 0.758, 0.761, -0.167, 0.038);
      if (i === 1) table.box(S.frameBlack, 0.12, 0.2, 0.741, 0.752, -0.13, 0.025).box(S.screen, 0.125, 0.195, 0.752, 0.754, -0.122, 0.015);
    }
    pendant(b, x, z);
    if (i < 3) {
      const pot = new Piece(b, x + side * 0.96, Y, z + 1.7);
      plant(pot, S.leaf, S.pot, S.soil, 1.32, 0.42, 0.44, 100 + i + side * 9);
      pot.block(-0.23, 0.23, -0.23, 0.23);
    }
  }
}

function counter(b: Builder) {
  b.wall(backsplash, "z", rear, -1, west, east, Y, top);
  b.wall(S.walnut, "z", 192.16, -1, west, east, Y, Y + 0.98);
  b.box(S.quartz, west, east, Y + 0.98, Y + 1.05, 192.05, 193.06, { stop: "wall" });
  b.box(S.frameBlack, west, east, Y, Y + 0.09, 192.12, 192.2);
  b.box(S.walnut, west, east, Y + 2.48, top, 192.03, 194.65);
  b.box(brass, west, east, Y + 2.45, Y + 2.49, 192, 192.3);
  for (let x = west + 0.04; x < east; x += 0.078) b.box(S.oakUp, x, x + 0.032, Y + 0.095, Y + 0.97, 192.12, 192.17);
  const menus = [
    ["BABY DOE’S", "Espresso    /    Latte    /    Cold brew"],
    ["ALFERD PACKER GRILL", "Roasted squash    /    Greens    /    Rice"],
    ["SANDWICHES", "Turkey melt    /    Garden sandwich"],
  ];
  for (const [i, [title, items]] of menus.entries()) {
    const x = X + (i - 1) * 3.12,
      p = new Piece(b, x, Y, 192.5);
    b.box(board, x - 1.48, x + 1.48, Y + 2.57, Y + 3.55, 191.97, 192.05);
    plate(b, "z", 191.97, -1, x, Y + 3.18, [title], 2.67, 0.45, { back: "#23221e", ink: "#fff1ce", size: i === 1 ? 0.49 : 0.62 }, 225);
    plate(b, "z", 191.97, -1, x, Y + 2.8, [items], 2.68, 0.21, { back: "#23221e", ink: "#ffdeb0", weight: 450, size: 0.53 }, 225);
    strip(b, S.tube, x, Y + 2.43, 192.75, 2.65, "x", 1.4);
    b.lamp(S.tube, [x, Y + 2.33, 192.24], [2.32, 0, 0], [0, 0.12, 0], 0.52, [1, 0.91, 0.83], false);
    b.lamp(S.tube, [x, Y + 3.58, 191.65], [2.7, 0, 0], [0, -0.26, 0], 0.42, [1, 0.88, 0.72], false);
    p.box(S.frameBlack, 0.41, 0.65, 1.05, 1.08, -0.04, 0.13)
      .drum(S.steel, 0.53, 0.06, 1.08, 1.26, 0.035)
      .box(S.base, 0.34, 0.72, 1.18, 1.43, -0.045, 0.012)
      .box(S.screen, 0.354, 0.706, 1.2, 1.41, -0.051, -0.045);
    for (const y of [1.27, 1.86]) {
      p.box(S.oak, -1.43, 1.43, y - 0.05, y, 1.79, 2.18);
      for (let k = 0; k < 10; k++) {
        const d = -1.22 + k * 0.27,
          h = 0.14 + 0.05 * ((k + i) % 3);
        if ((k + 2 * i + (y > 1.5 ? 3 : 0)) % 7 === 1) continue;
        if ((k < 4 && y < 1.5) || (k > 6 && i === 2)) {
          for (let n = 0; n < 4 + ((k + i) % 4); n++) p.drum(S.quartz, d, 1.96, y + n * 0.026, y + n * 0.026 + 0.021, 0.116, 16);
          continue;
        }
        p.drum([S.white, leather, S.maple, linen][(k + i) % 4], d, 1.96, y, y + h, 0.084, 12).drum(
          S.frameBlack,
          d,
          1.96,
          y + h,
          y + h + 0.022,
          0.087,
          12,
        );
      }
    }
    if (i === 0) {
      p.box(S.steel, -1.32, -0.48, 1.05, 1.52, -0.1, 0.47).box(S.frameBlack, -1.35, -0.45, 1.26, 1.42, -0.13, 0.45);
      for (let j = 0; j < 5; j++) p.drum(S.white, -1.22 + j * 0.16, 0.04, 1.52, 1.63, 0.06);
    } else {
      for (const d of [-1.24, -0.88, -0.52]) p.drum(S.steel, d, 0, 1.05, 1.18, 0.158).drum(i === 1 ? S.leaf : leather, d, 0, 1.18, 1.19, 0.148);
      for (const d of [-1.45, -0.33]) p.drum(S.steel, d, -0.29, 1.05, 1.54, 0.016);
      b.box(S.glass, x - 1.45, x - 0.33, Y + 1.23, Y + 1.53, 192.19, 192.2, { into: "glass" });
    }
  }
}

// CU's first-floor map places the stage at the east end of North Dining.
// The bay spacing follows the exterior arcade. Furnishings and distances are estimates.
const end = -44,
  north = 178.45,
  south = 188.65;
const daylight: Skin = { color: 0x93abc4, glow: 0.48, fiber: 0.28 };
const drape: Skin = { color: 0x352328, fiber: 0.76 };
function northDining(b: Builder) {
  b.enter("North Dining", [east, end, Y, top, north, south], [-60, Y + 1.45, 183]);
  b.floor(floor, east, end, north, south, Y, [], 10);
  b.ceiling(S.ceilingTile, east, end, north, south, top, [], 7);
  b.wall(S.creamPlain, "z", north, 1, east, end, Y, top);
  b.wall(S.creamPlain, "z", south, -1, east, end, Y, top);
  b.wall(S.walnut, "x", end, -1, north, south, Y, top);
  skirting(b, "z", south, -1, east, end, Y, S.walnut, 0.18);
  for (let i = 0; i < 6; i++) {
    const x = -69.9 + i * 4.8;
    // Recessed light wells and translucent roller shades under the shaded arcade.
    b.box(S.cream, x - 1.22, x + 1.22, Y + 0.42, Y + 3.22, north, north + 0.19);
    b.box(daylight, x - 1.04, x + 1.04, Y + 0.58, Y + 3.06, north + 0.19, north + 0.21);
    b.lamp(daylight, [x, Y + 1.85, north + 0.41], [2, 0, 0], [0, 2.35, 0], 1.45, [0.82, 0.91, 1], false);
    for (const d of [-1, 0, 1]) b.box(S.frameBlack, x + d - 0.033, x + d + 0.033, Y + 0.56, Y + 3.1, north + 0.21, north + 0.27);
    for (const h of [0.57, 2.36, 3.06]) b.box(S.frameBlack, x - 1.03, x + 1.03, Y + h - 0.032, Y + h + 0.032, north + 0.21, north + 0.27);
    b.box(S.quartz, x - 1.26, x + 1.26, Y + 0.43, Y + 0.56, north, north + 0.48, { stop: "wall" });
    const beam = x - 2.4;
    b.box(S.creamPlain, beam - 0.19, beam + 0.19, top - 0.4, top, north, south);
    for (const z of [181.2, 186.2]) {
      b.box(S.cream, beam - 0.24, beam + 0.24, Y, top, z - 0.24, z + 0.24, { stop: "wall" });
      b.box(S.walnut, beam - 0.27, beam + 0.27, Y, Y + 0.24, z - 0.27, z + 0.27);
      strip(b, S.tube, x, top - 0.065, z, 2.55, "x", 1.8, 0.18);
      if (i === 5) continue;
      const t = new Piece(b, x, Y, z);
      postTable(t, S.maple, S.walnut, S.base, 1.48, 0.85);
      for (const side of [-1, 1])
        for (const d of [-0.39, 0.39]) {
          if (i === 1 && d > 0 && side < 0) continue;
          chair(
            new Piece(b, x + d, Y, z + side * (0.71 + 0.08 * Math.sin(i + side + d)), (side > 0 ? 0 : Math.PI) + 0.12 * Math.sin(i * 4 + d + z)),
            i % 2 ? S.oak : board,
            S.steel,
          );
        }
      if (i % 2 === 0) mug(t, 0.34, -0.2);
      if (i === 1 || i === 4) t.box(S.walnut, -0.48, -0.14, 0.741, 0.777, 0.04, 0.28).box(S.white, -0.475, -0.15, 0.748, 0.77, 0.035, 0.28);
    }
    light(b, x, top, 183.65, 1.14);
    if (i % 2 === 0) pinboard(b, "z", south, -1, x, Y + 1.58);
    else framed(b, "z", south, -1, x, Y + 1.71, 2.25, 1.32, i + 2, S.frameBlack);
  }
  const mid = 183.55;
  b.box(S.walnut, end - 3.8, end, Y, Y + 0.34, mid - 3.2, mid + 3.2, { stop: "wall" });
  b.box(S.oak, end - 3.84, end, Y + 0.34, Y + 0.4, mid - 3.22, mid + 3.22);
  for (let j = 0; j < 48; j++) new Piece(b, end - 0.26, Y, mid - 3.055 + j * 0.13).drum(drape, 0, 0, 0.4, 3.6, 0.09, 10);
  b.box(board, end - 0.5, end - 0.35, Y + 1.4, Y + 2.87, mid - 1.94, mid + 1.94);
  plate(b, "x", end - 0.5, -1, mid, Y + 2.14, ["NORTH DINING", "STAGE"], 3.75, 1.26, { back: "#212224", ink: "#e6c77f", size: 0.65 }, 160);
  for (const side of [-1, 1]) {
    const p = new Piece(b, end - 2, Y + 0.4, mid + side * 2.48);
    p.drum(S.base, 0, 0, 0, 1.21, 0.032).drum(S.base, 0, 0, 0, 0.04, 0.27).box(S.base, -0.25, 0.25, 1.18, 1.94, -0.25, 0.25);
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
  b.enter("UMC dining hall", [west, east, Y, top, front, rear], [X, Y + 1.55, 184]);
  b.floor(floor, west, east, 176.08, rear, Y, [], 14);
  b.box(S.mat, X - 1.33, X + 1.33, Y, Y + 0.012, 176.42, 178.12);
  b.ceiling(S.ceilingTile, west, east, front, rear, top, [], 8);
  b.wall(S.white, "z", front, 1, west, east, Y, top, [[X - 1.015, X + 1.015, Y, Y + 2.38]]);
  b.shapes.face("floor", [
    [X - 1, 2.29, 169.6],
    [X + 1, 2.29, 169.6],
    [X + 1, Y, 176.12],
    [X - 1, Y, 176.12],
  ]);
  for (const s of [-1, 1] as const) {
    b.shapes.box("wall", X + s, X + s * 1.2, Y - 0.6, Y + 3, 170.7, 176.5);
    const at = X + s * 4.76,
      face = s === 1 ? -1 : 1;
    if (s === 1) {
      b.box(S.frameBlack, X + 0.97, X + 1.06, Y, Y + 2.4, 176.07, 176.39);
      for (let z = 177.3; z < 192; z += 2.15) light(b, X + 1.1, top, z, 0.95);
      b.wall(brick, "x", east, -1, front, north, Y, top);
      b.wall(brick, "x", east, -1, south, rear, Y, top);
      b.box(S.walnut, east - 0.15, east + 0.15, Y + 3.08, top, north, south);
      plate(b, "x", east - 0.15, -1, 183.55, Y + 3.4, ["NORTH DINING    •    STAGE"], 3.9, 0.44);
      continue;
    }
    b.wall(brick, "x", at, face, front, rear, Y, top);
    skirting(b, "x", at, face, front, rear, Y, S.walnut, 0.18);
    for (const [j, z] of booths.entries()) {
      framed(b, "x", at, face, z, Y + 1.88, 1.68, 1.06, j + 4, S.frameBlack);
      light(b, at + face * 0.64, top, z, 0.79);
    }
    for (let z = 177.3; z < 192; z += 2.15) light(b, X + s * 1.1, top, z, 0.95);
    b.box(S.walnut, Math.min(at, X + s * 1.83), Math.max(at, X + s * 1.83), Y + 3.39, top, front, front + 0.18);
    const beam = X + s * 1.88;
    b.box(S.walnut, beam - 0.12, beam + 0.12, Y + 3.39, top, front, 192.03);
    b.box(brass, beam - 0.124, beam + 0.124, Y + 3.39, Y + 3.41, front, 192.03);
    for (let z = 178; z < 192; z += 3.4) strip(b, S.tube, beam, Y + 3.38, z, 3.23, "z", 0.68, 0.035);
    b.box(S.frameBlack, X + s * 1.015 - 0.045, X + s * 1.015 + 0.045, Y, Y + 2.4, 176.07, 176.39);
  }
  b.box(S.frameBlack, X - 1.05, X + 1.05, Y + 2.35, Y + 2.41, 176.07, 176.39);
  exitSign(b, X, Y + 2.63, 176.52, "z");
  pinboard(b, "z", front, 1, X + 2.95, Y + 1.55);
  plate(b, "z", front, 1, X - 2.95, Y + 1.63, ["UNIVERSITY MEMORIAL CENTER", "TRUMBO COURT   ↑"], 2.18, 0.46);
  for (const z of [179, 185.8, 189.2]) diffuser(b, X, top, z);
  yield;
  tables(b, -1);
  yield;
  tables(b, 1);
  yield;
  counter(b);
  yield;
  northDining(b);
}
