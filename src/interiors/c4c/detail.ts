import { Matrix4 } from "three";
import type { Builder } from "../build.ts";
import type { P3 } from "../collider.ts";
import { ball, beam, Piece, tube } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { grille } from "../../leeds/interior/common.ts";
import { hangingRing, type Face } from "./face.ts";
import { ATRIUM as A, gallery, S, TOP, Y } from "./plan.ts";

// Smaller things that the architects' photographs show. All of it is loose: it adds no walls, floors or collision.

type Draw = (ctx: CanvasRenderingContext2D, wide: number, high: number) => void;
/** Repeatable numbers from 0 to 1. */
const toss = (i: number) => (((Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;

/** The rooms behind the windows of the two floors above, seen through glass. Photographs Atrium_7592 and Atrium_2929 show
 * orange walls with slanted battens, round ceiling lights and dark carpet. How deep they are, and that all sides are alike, is a GUESS. */
export function galleries(b: Builder, wall: Face, from: number, to: number) {
  const { near, deep, floors } = gallery;
  const slab = (skin: Skin, s0: number, s1: number, y0: number, y1: number, d0: number = near, d1: number = deep) => wall.box(skin, s0, s1, y0, y1, -d1, -d0);
  floors.forEach(([low, high], level) => {
    slab(S.galleryFloor, from, to, low, low + 0.03);
    slab(S.galleryCeiling, from, to, high - 0.03, high);
    slab(level ? S.galleryCream : S.galleryOrange, from, to, low, high, deep - 0.03, deep);
    for (const s of [from, to - 0.03]) slab(S.galleryCream, s, s + 0.03, low, high);
    const count = Math.round((to - from) / 1.15);
    for (let i = 0; i < count; i++) {
      const s = from + ((i + 0.5) * (to - from)) / count;
      const [x, , z] = wall.point(s, 0, -(near + deep) / 2 - 0.12);
      new Piece(b, x, 0, z).drum(S.frameWhite, 0, 0, high - 0.045, high - 0.03, 0.15, 16).drum(S.bulb, 0, 0, high - 0.05, high - 0.045, 0.125, 16);
      if (level) continue;
      // Battens that lean one way and the other over a long bench.
      const lean = i % 2 ? 0.16 : -0.16;
      const batten = [[-lean - 0.035, low + 0.95], [-lean + 0.035, low + 0.95], [lean + 0.035, high - 0.03], [lean - 0.035, high - 0.03]].map(([d, y]) => wall.point(s + d, y, -deep + 0.04));
      b.face(S.timber, batten);
      b.face(S.timber, [...batten].reverse());
    }
    if (!level) slab(S.timberLevel, from + 0.03, to - 0.03, low + 0.03, low + 0.48, deep - 0.45, deep - 0.03);
    if (!level) slab(S.timberLevel, from + 0.03, to - 0.03, low + 0.48, low + 0.95, deep - 0.1, deep - 0.03);
  });
}

/** Two small air grilles in the white panels under an arched window. `step` is the distance between battens. */
export function grilles(b: Builder, wall: Face, from: number, step: number, middle: number) {
  const cell = Math.floor((middle - from) / step);
  for (const k of [-0.5, 0.5]) grille(b, wall.axis, wall.at, wall.face, from + (cell + k) * step, 1.5, 0.13, 0.3);
}

/** A lighting arm: two flat rails that lean out from the timber band, with three lamps between them. */
export function track(b: Builder, wall: Face, s: number) {
  const spot = (t: number, side: number, up = 0): P3 => wall.point(s + side * 0.06, 0.72 + 0.43 * t + up, 0.05 + 0.9 * t);
  wall.box(S.steel, s - 0.1, s + 0.1, 0.62, 0.8, 0.06, 0.085);
  for (const side of [-1, 1]) beam(b, S.steel, spot(0, side, -0.03), spot(1, side, -0.03), 0.014, 0.06);
  for (const t of [0.06, 0.98]) tube(b, S.steel, [spot(t, -1), spot(t, 1)], 0.012, 5);
  // A stay of thin cable from the wall above.
  tube(b, S.steel, [wall.point(s, 1.5, 0), spot(0.9, 0)], 0.004, 3);
  for (const t of [0.4, 0.65, 0.9]) {
    const [x, y, z] = spot(t, 0);
    new Piece(b, x, y, z).drum(S.steel, 0, 0, -0.075, 0.035, 0.05, 14).drum(S.bulb, 0, 0, -0.08, -0.075, 0.041, 14);
  }
}

/** Weathered board with narrow capitals. */
const board = (lines: readonly string[], seed: number): Draw => (ctx, wide, high) => {
  ctx.fillStyle = "#d8c196";
  ctx.fillRect(0, 0, wide, high);
  for (let i = 0; i < 46; i++) {
    ctx.fillStyle = ["rgba(120,78,36,.10)", "rgba(255,240,205,.16)", "rgba(88,54,24,.08)"][i % 3];
    ctx.fillRect(toss(seed + i) * wide * 0.7, toss(seed + i * 3.1) * high, wide * (0.2 + 0.5 * toss(i + 9)), 1 + 2 * toss(i));
  }
  // Darker toward the edges.
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = `rgba(92,54,22,${0.3 - i * 0.045})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(i * 2 + 1, i * 2 + 1, wide - i * 4 - 2, high - i * 4 - 2);
  }
  ctx.fillStyle = "#2a1c12";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const row = (high * 0.86) / lines.length;
  lines.forEach((line, i) => {
    const px = Math.min(row * 0.82, high * 0.42);
    ctx.save();
    ctx.translate(wide / 2, high * 0.07 + row * (i + 0.54));
    ctx.font = `600 ${px}px Helvetica, Arial, sans-serif`;
    ctx.scale(Math.min(0.66, (wide * 0.86) / ctx.measureText(line).width), 1);
    ctx.fillText(line, 0, 0);
    ctx.restore();
  });
};

/** A painted board under a bracket of scrolled iron. Names are those of the photographs. */
export function sign(b: Builder, wall: Face, s: number, lines: readonly string[]) {
  const y = 0.28;
  wall.box(S.iron, s - 0.02, s + 0.02, y - 0.12, y + 0.46, 0, 0.018);
  tube(b, S.iron, [wall.point(s, y, 0), wall.point(s, y, 1.27)], 0.015, 6);
  const [ex, ey, ez] = wall.point(s, y, 1.29);
  new Piece(b, ex, ey, ez).drum(S.iron, 0, 0, -0.025, 0.025, 0.025, 8);
  // Scrolls that get smaller away from the wall, each wound the other way, under one sweeping bar.
  let d = 0.03;
  for (let i = 0; i < 6; i++) {
    const r = 0.135 - i * 0.017, turn = i % 2 ? -1 : 1;
    const middle = d + r;
    tube(b, S.iron, Array.from({ length: 19 }, (_, k): P3 => {
      const a = (k / 18) * 3 * Math.PI, q = r * (1 - 0.8 * (k / 18));
      return wall.point(s, y + 0.012 + r - q * Math.cos(a), middle + turn * q * Math.sin(a));
    }), 0.0065, 4);
    d += r * 2 - 0.01;
  }
  tube(b, S.iron, Array.from({ length: 10 }, (_, k): P3 => wall.point(s, y + 0.02 + 0.4 * (1 - k / 9) ** 1.6, 0.01 + (k / 9) * 1.2)), 0.009, 5);
  for (const at of [0.32, 1.02]) {
    const ring = Array.from({ length: 9 }, (_, k): P3 => wall.point(s, y - 0.055 + 0.04 * Math.cos((k / 4) * Math.PI), at + 0.028 * Math.sin((k / 4) * Math.PI)));
    tube(b, S.iron, ring, 0.0055, 4);
  }
  wall.box(S.walnut, s - 0.02, s + 0.02, y - 0.54, y - 0.1, 0.19, 1.15);
  const mid = wall.at + 0.67 * wall.face;
  // Read from both sides, across the way the wall runs.
  for (const f of [-1, 1] as const) {
    const at = s + f * 0.022, across = wall.axis === "x" ? f : -f;
    b.picture(S.ink, wall.axis === "x" ? [mid, y - 0.32, at] : [at, y - 0.32, mid], wall.axis === "x" ? [across * 0.94, 0, 0] : [0, 0, across * 0.94], [0, 0.42, 0], 230, board(lines, s));
  }
}

/** A stone pedestal with ivy over its lip. */
export function urn(b: Builder, x: number, z: number, seed: number) {
  const p = new Piece(b, x, Y, z);
  const taper = (skin: Skin, h0: number, y0: number, h1: number, y1: number) => {
    const c = (h: number, y: number, i: number): P3 => [x + [-h, h, h, -h][i], Y + y, z + [h, h, -h, -h][i]];
    for (let i = 0; i < 4; i++) b.face(skin, [c(h0, y0, i), c(h0, y0, (i + 1) % 4), c(h1, y1, (i + 1) % 4), c(h1, y1, i)]);
  };
  p.box(S.urn, -0.27, 0.27, 0, 0.09, -0.27, 0.27);
  taper(S.urn, 0.25, 0.09, 0.185, 0.17);
  taper(S.urn, 0.18, 0.17, 0.215, 0.66);
  taper(S.urn, 0.215, 0.66, 0.26, 0.7);
  p.box(S.urn, -0.265, 0.265, 0.7, 0.77, -0.265, 0.265);
  b.add(S.ivy, ball, new Matrix4().makeScale(0.27, 0.2, 0.27).setPosition(x, Y + 0.83, z));
  // Leaves stand out from a low dome, and the lowest hang over the edge.
  for (let i = 0; i < 150; i++) {
    const a = i * 2.39996 + seed, up = 1 - (i + 0.5) / 105, flat = Math.sqrt(Math.max(0.1, 1 - Math.min(1, up * up)));
    const r = 0.3 + 0.13 * toss(i + seed * 7), size = 0.045 + 0.03 * toss(i * 1.7 + seed);
    const cx = x + Math.cos(a) * flat * r, cz = z + Math.sin(a) * flat * r, cy = Y + 0.87 + up * (up > 0 ? r * 0.95 : 0.34);
    const [tx, tz] = [-Math.sin(a), Math.cos(a)], tip = 0.6 + toss(i + 3), drop = 0.35 + 0.9 * toss(i * 2.3);
    const leaf: P3[] = [
      [cx - Math.cos(a) * size * 0.5, cy + size * 0.5, cz - Math.sin(a) * size * 0.5],
      [cx - tx * size * 0.75, cy, cz - tz * size * 0.75],
      [cx + Math.cos(a) * size * tip, cy - size * drop, cz + Math.sin(a) * size * tip],
      [cx + tx * size * 0.75, cy, cz + tz * size * 0.75],
    ];
    const skin = i % 3 ? S.leaf : S.ivyLight;
    b.face(skin, leaf);
    b.face(skin, [...leaf].reverse());
  }
  p.block(-0.28, 0.28, -0.28, 0.28);
}

/** Photograph Atrium_2929: a dark upright board, "Welcome", four sheets in white frames, a fork and spoon. What the sheets say is not
 * legible there, so they carry plain lines. */
const menu = (seed: number): Draw => (ctx, wide, high) => {
  ctx.fillStyle = "#25272b";
  ctx.fillRect(0, 0, wide, high);
  ctx.fillStyle = "#f2f2ee";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${wide * 0.2}px Helvetica, Arial, sans-serif`;
  ctx.fillText("Welcome", wide / 2, high * 0.055);
  for (let k = 0; k < 4; k++) {
    const x = wide * (k % 2 ? 0.53 : 0.08), y = high * (k > 1 ? 0.33 : 0.12), w = wide * 0.39, h = high * 0.185;
    ctx.fillStyle = "#f4f2ea";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#9a9b9b";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "#3a3a3a";
    ctx.fillRect(x + w * 0.22, y + h * 0.09, w * 0.56, h * 0.05);
    ctx.fillStyle = "#8b8b88";
    for (let i = 0; i < 8; i++) {
      const long = w * (0.35 + 0.4 * toss(seed + k * 9 + i));
      ctx.fillRect(x + (w - long) / 2, y + h * (0.22 + i * 0.085), long, h * 0.026);
    }
  }
  ctx.fillStyle = "#777b80";
  const [fx, sx, top, long] = [wide * 0.38, wide * 0.62, high * 0.63, high * 0.27];
  for (const d of [-0.055, 0, 0.055]) ctx.fillRect(fx + d * wide - wide * 0.012, top, wide * 0.024, long * 0.28);
  ctx.fillRect(fx - wide * 0.067, top + long * 0.26, wide * 0.134, long * 0.09);
  ctx.fillRect(fx - wide * 0.02, top + long * 0.3, wide * 0.04, long * 0.7);
  ctx.beginPath();
  ctx.ellipse(sx, top + long * 0.17, wide * 0.075, long * 0.17, 0, 0, 7);
  ctx.fill();
  ctx.fillRect(sx - wide * 0.02, top + long * 0.3, wide * 0.04, long * 0.7);
};
export function menuBoard(b: Builder, x: number, z: number) {
  const p = new Piece(b, x, Y, z);
  p.box(S.base, -0.28, 0.28, 0, 0.03, -0.16, 0.16).box(S.charcoal, -0.24, 0.24, 0.03, 1.93, -0.04, 0.04);
  // Round posts give the board its soft edges.
  for (const s of [-1, 1]) p.drum(S.steel, s * 0.245, 0, 0.03, 1.95, 0.03, 14);
  for (const f of [-1, 1] as const) b.picture(S.ink, [x, Y + 0.98, z + f * 0.043], [f * 0.45, 0, 0], [0, 1.86, 0], 190, menu(x + f));
  p.block(-0.28, 0.28, -0.16, 0.16);
}

/** Rose, green and grey ceiling tiles, as in photographs WholeField_7324 and Latin_7337. Their order is a GUESS. */
export function checker(b: Builder, x0: number, x1: number, z0: number, z1: number) {
  // The grid of the plain ceiling behind them, whose joints show between the tiles.
  const t = 0.61, gap = 0.011, y = TOP - 0.004;
  for (let i = Math.floor(x0 / t); i * t < x1; i++)
    for (let j = Math.floor(z0 / t); j * t < z1; j++) {
      const [w, e, n, s] = [Math.max(x0, i * t + gap), Math.min(x1, (i + 1) * t - gap), Math.max(z0, j * t + gap), Math.min(z1, (j + 1) * t - gap)];
      if (e - w < 0.01 || s - n < 0.01) continue;
      b.face([S.tileRose, S.tileSage, S.tileGrey][(i - j + 3000) % 3], [[w, y, n], [e, y, n], [e, y, s], [w, y, s]]);
    }
}

/** Square yellow tiles, as on the Latin backsplash in Latin_7337. */
const yellowSquares: Draw = (ctx, wide, high) => {
  ctx.fillStyle = "#c9a227";
  ctx.fillRect(0, 0, wide, high);
  const t = 18;
  for (let i = 0; i * t < wide; i++)
    for (let j = 0; j * t < high; j++) {
      ctx.fillStyle = ["#e6b41c", "#f0c43a", "#d9a514", "#efc12e"][(i * 3 + j) % 4];
      ctx.fillRect(i * t + 1.2, j * t + 1.2, t - 2.4, t - 2.4);
    }
};

/** Dark mottled hood with gold flecks, from the same photograph. */
const hood: Draw = (ctx, wide, high) => {
  ctx.fillStyle = "#2a241c";
  ctx.fillRect(0, 0, wide, high);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = ["rgba(196,154,62,.28)", "rgba(90,70,40,.35)", "rgba(18,16,14,.4)", "rgba(230,210,150,.12)"][i % 4];
    ctx.fillRect(toss(i * 1.7) * wide, toss(i * 2.3) * high, 3 + 10 * toss(i), 2 + 6 * toss(i + 4));
  }
};

/** Wedges of glazed tile in white joints. */
const wedges: Draw = (ctx, wide, high) => {
  ctx.fillStyle = "#e9e5da";
  ctx.fillRect(0, 0, wide, high);
  // About 11 cm by 5 cm each, drawn at 130 pixels a metre.
  const [w, h] = [13, 6.5];
  for (let i = 0; i * w < wide; i++)
    for (let j = -1; j * h < high; j++) {
      const k = Math.floor(toss(i * 31 + j * 7) * 6);
      if (k === 5) continue;
      ctx.fillStyle = ["#a93c25", "#d8781f", "#6f7b9e", "#5a4336", "#c9602a"][k];
      const [x, y, lean] = [i * w, j * h, (i + j) % 2 ? 2.2 : -2.2];
      ctx.beginPath();
      ctx.moveTo(x + 0.8, y + 1.2 + lean);
      ctx.lineTo(x + w - 0.8, y + 1.2 - lean);
      ctx.lineTo(x + w - 0.8, y + h + lean);
      ctx.lineTo(x + 0.8, y + h - lean);
      ctx.fill();
    }
};

const title = (lines: readonly string[], ink: string, back: string, font: string): Draw => (ctx, wide, high) => {
  if (back) {
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, wide, high);
  }
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const row = high / lines.length;
  lines.forEach((line, i) => {
    let px = row * 0.86;
    ctx.font = `${font} ${px}px Georgia, "Times New Roman", serif`;
    px *= Math.min(1, (wide * 0.94) / ctx.measureText(line).width);
    ctx.font = `${font} ${px}px Georgia, "Times New Roman", serif`;
    ctx.fillText(line, wide / 2 + (lines.length > 1 ? (i ? 0.1 : -0.03) * wide : 0), row * (i + 0.5));
  });
};

/** A round ledge with a mosaic top, standing out from a yellow wall. Photograph Latin_7337. */
function roundLedge(b: Builder, wall: Face, s: number) {
  const [x, , z] = wall.point(s, 0, 0.89);
  new Piece(b, x, Y, z).drum(S.amber, 0, 0, 0.1, 0.9, 0.42, 24).drum(S.base, 0, 0, 0, 0.1, 0.38, 20);
  b.picture(S.ink, [x, Y + 0.905, z], [0.84, 0, 0], [0, 0, -0.84], 130, (ctx, wide, high) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(wide / 2, high / 2, wide / 2, 0, Math.PI * 2);
    ctx.clip();
    wedges(ctx, wide, high);
    ctx.restore();
  });
  new Piece(b, x, Y, z).block(-0.32, 0.32, -0.38, 0.38);
}

/** Stacks of dark trays on a low cabinet, left of the Latin counter. */
function trayStacks(b: Builder, wall: Face, s: number) {
  wall.box(S.steel, s, s + 1.15, Y, Y + 0.08, 1.04, 1.52);
  wall.box(S.mosaic, s, s + 1.15, Y + 0.08, Y + 0.42, 1.06, 1.48, "block");
  for (let i = 0; i < 4; i++) {
    const tall = 0.42 + 0.08 * (i % 3);
    wall.box(S.charcoal, s + 0.08 + i * 0.26, s + 0.3 + i * 0.26, Y + 0.42, Y + 0.42 + tall, 1.12, 1.42);
  }
}

/** The Latin and Italian counters on one straight front. Finishes follow photograph Latin_7337. The straight line is
 * a GUESS that was here before: the plan sets the two at an angle. ArchDaily 5 is named in older notes and is not in the local photo set. */
export function hotCounters(b: Builder, wall: Face, from: number, to: number) {
  const mid = 511.55, soffit = TOP - 0.6, yellowEnd = mid + 1.35, serve = yellowEnd + 0.15;
  const piers = [[from, from + 0.5], [mid - 0.2, mid + 0.2]] as const;
  // Dark wood band behind the rings, then the station walls.
  wall.box(S.brown, from, to, soffit, TOP, 0, 0.95);
  wall.box(S.yellowTile, from, mid, Y + 0.95, soffit, 0, 0.04);
  b.picture(S.ink, wall.point((from + 0.5 + mid - 0.2) / 2, (Y + 0.95 + soffit) / 2, 0.043), [mid - from - 0.7, 0, 0], [0, soffit - Y - 0.95, 0], 90, yellowSquares);
  wall.box(S.amber, mid + 0.2, yellowEnd, Y, TOP, 0, 0.06);
  wall.box(S.aqua, yellowEnd, to - 0.7, Y + 0.95, soffit, 0, 0.04);
  wall.box(S.brick, to - 0.7, to, Y + 0.95, soffit, 0, 0.04);
  b.picture(S.ink, wall.point((from + mid) / 2, TOP - 0.28, 0.955), [mid - from - 0.2, 0, 0], [0, 0.5, 0], 80, hood);
  wall.box(S.base, from, to, Y, Y + 0.1, 0, 0.88);
  // Latin: dark wood with a lit strip of the same tile.
  wall.box(S.walnut, from, mid, Y + 0.1, Y + 0.92, 0, 0.95).box(S.bulb, from + 0.5, mid - 0.2, Y + 0.7, Y + 0.715, 0.95, 0.965);
  b.picture(S.ink, wall.point((from + 0.5 + mid - 0.2) / 2, Y + 0.6, 0.953), [mid - from - 0.7, 0, 0], [0, 0.18, 0], 130, wedges);
  // Second station: yellow front, as on the right of Latin_7337.
  wall.box(S.amber, serve, to, Y + 0.1, Y + 0.92, 0, 0.95).box(S.amberGlow, serve, to, Y + 0.885, Y + 0.915, 0.95, 0.962);
  wall.box(S.iron, from, mid, Y + 0.92, Y + 0.97, 0, 1.02);
  wall.box(S.iron, serve, to, Y + 0.92, Y + 0.97, 0, 1.02);
  for (const [s0, s1] of piers) {
    wall.box(S.quartz, s0, s1, Y, soffit, 0, 1.0);
    b.picture(S.ink, wall.point((s0 + s1) / 2, (Y + soffit) / 2, 1.003), [s1 - s0, 0, 0], [0, soffit - Y, 0], 130, wedges);
    const tall = soffit - Y, midY = (Y + soffit) / 2;
    b.picture(S.ink, wall.point(s0 - 0.003, midY, 0.5), [0, 0, 0.95], [0, tall, 0], 130, wedges);
    b.picture(S.ink, wall.point(s1 + 0.003, midY, 0.5), [0, 0, -0.95], [0, tall, 0], 130, wedges);
  }
  roundLedge(b, wall, mid + 0.78);
  trayStacks(b, wall, from + 0.52);
  // Mosaic bands above and below the yellow name panel.
  wall.box(S.amber, from + 0.5, mid - 0.2, Y + 1.42, Y + 1.98, 0.04, 0.07);
  b.picture(S.ink, wall.point((from + 0.5 + mid - 0.2) / 2, Y + 2.12, 0.055), [mid - from - 0.7, 0, 0], [0, 0.28, 0], 130, wedges);
  b.picture(S.ink, wall.point((from + 0.5 + mid - 0.2) / 2, Y + 1.28, 0.055), [mid - from - 0.7, 0, 0], [0, 0.26, 0], 130, wedges);
  // Glass over the food, on steel posts, with pans and plates behind it. What is served is a GUESS.
  for (const [s0, s1] of [[from + 0.65, mid - 0.35], [serve, to - 0.15]]) {
    // Warm task lighting beneath the soffit, estimated from the counter photo.
    b.lamp(S.bulb, wall.point((s0 + s1) / 2, soffit - 0.04, 0.45), [s1 - s0, 0, 0], [0, 0, 0.16], 2.2, [1, 0.91, 0.77], false);
    const posts = 4;
    for (let i = 0; i < posts; i++) {
      const [x, , z] = wall.point(s0 + (i * (s1 - s0)) / (posts - 1), 0, 0.8);
      new Piece(b, x, Y, z).drum(S.steel, 0, 0, 0.97, 1.42, 0.014, 8).drum(S.steel, 0, 0, 0.97, 0.985, 0.035, 12);
    }
    wall.box(S.steel, s0, s1, Y + 1.41, Y + 1.425, 0.45, 0.82);
    const g = (s: number, y: number, d: number) => wall.point(s, Y + y, d);
    b.face(S.glass, [g(s0, 1.1, 0.88), g(s1, 1.1, 0.88), g(s1, 1.41, 0.8), g(s0, 1.41, 0.8)], "glass");
    const pans = Math.floor((s1 - s0) / 0.36);
    for (let i = 0; i < pans; i++) {
      const s = s0 + 0.03 + i * 0.36;
      wall.box(S.steel, s, s + 0.33, Y + 0.97, Y + 0.985, 0.3, 0.72);
      wall.box([S.salad, S.amber, S.red, S.disc, S.walnut][(i * 3 + 1) % 5], s + 0.02, s + 0.31, Y + 0.985, Y + 0.995, 0.32, 0.7);
    }
  }
  b.picture(S.ink, wall.point(509.35, Y + 1.7, 0.075), [2.15, 0, 0], [0, 0.48, 0], 150, title(["Latin Comida"], "#2b1c12", "#eab71f", "italic 700"));
  b.picture(S.ink, wall.point(513.85, TOP - 0.3, 0.955), [2.2, 0, 0], [0, 0.4, 0], 150, title(["ITALIAN CIBO"], "#33291f", "#efece2", "600"));
  // Dark wood rings over each station, and the pale blue ring at the start of the line.
  const latin = wall.point(509.4, 0, 0.95), second = wall.point(513.7, 0, 0.9), blue = wall.point(508.55, 0, 1.35);
  hangingRing(b, S.brown, latin[0], latin[2], 1.28, 1.82, TOP - 0.52, TOP - 0.02, 32);
  hangingRing(b, S.walnut, latin[0], latin[2], 1.22, 1.28, TOP - 0.5, TOP - 0.08, 32);
  hangingRing(b, S.brown, second[0], second[2], 0.95, 1.42, TOP - 0.48, TOP - 0.02, 28);
  hangingRing(b, S.ringBlue, blue[0], blue[2], 0.72, 1.42, TOP - 1.08, TOP - 0.78, 32);
  for (const a of [0.4, 1.57, 2.74]) new Piece(b, blue[0] + Math.cos(a) * 1.05, 0, blue[2] + Math.sin(a) * 1.05).drum(S.steel, 0, 0, TOP - 0.78, TOP, 0.006, 5);
  // Four red cylinders: two at the left of Latin and two over the servers.
  for (const [s, d, top] of [[508.55, 1.35, TOP], [509.15, 1.22, TOP], [510.15, 0.78, soffit], [510.95, 0.78, soffit]] as const) {
    const [x, , z] = wall.point(s, 0, d);
    new Piece(b, x, 0, z).drum(S.iron, 0, 0, -0.08, top, 0.007, 5).drum(S.iron, 0, 0, -0.1, -0.07, 0.05, 12).drum(S.red, 0, 0, -0.3, -0.1, 0.115, 20).drum(S.bulb, 0, 0, -0.306, -0.3, 0.098, 20);
  }
}

/** The name on the wall by the salad counter, in raised brown letters beside two ears of wheat. Photograph WholeField_7324. */
export function wholesomeName(b: Builder, wall: Face) {
  const [x, y, z] = wall.point(477.95, 0.1, 0.012);
  b.picture(S.ink, [x, y, z], [0, 0, -1.95], [0, 0.78, 0], 170, title(["wholesome", "field"], "#40291b", "", "italic 700"));
  // Seen from the counter, south is on the left.
  const s = 479.2, stem = (t: number): P3 => wall.point(s, -0.55 + 0.45 * t, 0.025);
  tube(b, S.stalk, [stem(0), stem(1)], 0.018, 6);
  for (const side of [-1, 1]) {
    const ear = (t: number, off = 0, up = 0): P3 => wall.point(s + side * 0.17 * t ** 0.8 + off, -0.12 + 0.52 * t + up, 0.025);
    tube(b, S.stalk, [0, 0.25, 0.5, 0.75, 1].map((t) => ear(t)), 0.012, 5);
    for (let k = 0; k < 5; k++) for (const e of [-1, 1]) tube(b, S.stalk, [ear(0.45 + k * 0.12), ear(0.45 + k * 0.12, e * 0.05, 0.065)], 0.016, 5);
  }
}

/** Flat timber trees on the wall south of the salad counter. The photograph shows two beside it; their exact place is a GUESS. */
export function timberTrees(b: Builder, wall: Face) {
  const branch = (s0: number, y0: number, s1: number, y1: number) => beam(b, S.timberLevel, wall.point(s0, Y + y0, 0.045), wall.point(s1, Y + y1, 0.045), 0.05, 0.11);
  for (const [s, flip] of [[514.6, 1], [516, -1]]) {
    wall.box(S.timber, s - 0.075, s + 0.075, Y, TOP - 0.02, 0, 0.08);
    for (const [y, long, up, side] of [[0.75, 0.5, 0.5, 1], [1.15, 0.55, 0.45, -1], [1.65, 0.6, 0.4, 1], [2.05, 0.5, 0.5, -1], [2.5, 0.55, 0.45, 1]]) branch(s, y, s + side * flip * long, y + up);
  }
}

/** The openings that `galleries` needs in the outside model. */
export const galleryHollow = gallery.floors.flatMap(([low, high]) => {
  const [n, f] = [gallery.near - 0.06, gallery.deep + 0.05], [y0, y1] = [low - 0.05, high + 0.05];
  return [
    [A.w - f, A.w - n, y0, y1, A.n, A.s],
    [A.e + n, A.e + f, y0, y1, A.n, A.s],
    [A.w, A.e, y0, y1, A.n - f, A.n - n],
    [A.w, A.e, y0, y1, A.s + n, A.s + f],
  ] as const;
});
