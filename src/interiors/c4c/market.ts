import type { Builder } from "../build.ts";
import type { P3 } from "../collider.ts";
import { chair, Piece, postTable, roundTable, strip, tube } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { diffuser, light, plate, skirting } from "../../leeds/interior/common.ts";
import { middle, portal, southWays } from "./atrium.ts";
import { Face, type Gap } from "./face.ts";
import { ATRIUM as A, court, MARKET as M, S, THICK, TOP, X, Y } from "./plan.ts";

const inner = { w: A.w - THICK, e: A.e + THICK, s: A.s + THICK };
/** Windows on the east court, along z. */
export const windows: readonly Gap[] = [
  ...court.arches.map((at): Gap => ({ at, w: court.w, low: court.sill, high: court.apex, round: true })),
  ...court.lights.map((at): Gap => ({ at, w: court.lw, low: court.sill, high: court.sill + court.lh })),
];

/** Tables by the windows. Each has two seats, north and south. The aisle from the atrium ends at a window, so none stands there. */
export const rounds = [467, 469.3, 475.95, 478.1, 480.25, 482.4, 484.55].map((z) => [527.35, z] as const);
const rects = [[524.55, 476.1], [524.55, 482.5], [524.55, 484.9], [520, 467.4], [522.6, 467.4], [520, 469.9], [522.6, 469.9]] as const;

function shell(b: Builder) {
  // Tile round the counters, carpet where people sit.
  b.floor(S.paver, M.w, inner.w, M.n, M.s, Y);
  b.floor(S.paver, inner.w, inner.e, inner.s, M.s, Y);
  b.floor(S.paver, inner.e, 519, M.n, M.s, Y);
  b.floor(S.paver, M.nook, 519, M.far, M.n, Y);
  b.floor(S.carpet, 519, M.e, M.far, M.s, Y);
  b.box(S.steel, 518.98, 519.02, Y, Y + 0.004, M.far, M.s);
  // Mixed ceiling tiles over the market, green over the walk behind the atrium.
  b.ceiling(S.tiles, M.w, inner.w, M.n, M.s, TOP);
  b.ceiling(S.lime, inner.w, inner.e, inner.s, M.s, TOP);
  b.ceiling(S.tiles, inner.e, M.e, M.n, M.s, TOP);
  b.ceiling(S.tiles, M.nook, M.e, M.far, M.n, TOP);

  const face = (axis: "x" | "z", at: number, f: 1 | -1) => new Face(b, axis, at, f);
  face("x", M.w, 1).wall(S.butter, M.n, M.s, Y, TOP);
  face("z", M.n, 1).wall(S.butter, M.w, inner.w, Y, TOP).wall(S.butter, inner.e, M.nook, Y, TOP);
  face("x", M.nook, 1).wall(S.butter, M.far, M.n, Y, TOP);
  face("z", M.far, 1).wall(S.butter, M.nook, M.e, Y, TOP);
  face("z", M.s, -1).wall(S.butter, M.w, M.e, Y, TOP);
  // The other side of the atrium's walls.
  for (const [wall, from, to, ways] of [
    [face("x", inner.w, -1), M.n, inner.s, [portal(middle)]],
    [face("x", inner.e, 1), M.n, inner.s, [portal(middle)]],
    [face("z", inner.s, 1), inner.w, inner.e, southWays.map((x) => portal(x))],
  ] as const) {
    wall.wall(S.butter, from, to, Y, TOP, ways);
    for (const gap of ways) wall.frame(S.timber, gap, 0.14, 0.05, 0, { foot: false });
  }
  // The passage through each wall stops people at its sides.
  for (const [a, c] of [[inner.w, A.w], [A.e, inner.e]]) for (const s of [-1.5, 1.5]) b.shapes.face("wall", [[a, Y, middle + s], [c, Y, middle + s], [c, 0.45, middle + s], [a, 0.45, middle + s]]);
  for (const x of southWays) for (const s of [-1.5, 1.5]) b.shapes.face("wall", [[x + s, Y, A.s], [x + s, Y, inner.s], [x + s, 0.45, inner.s], [x + s, 0.45, A.s]]);

  // Their heads stop the camera.
  for (const [x0, x1, z0, z1] of [[inner.w, A.w, middle - 1.5, middle + 1.5], [A.e, inner.e, middle - 1.5, middle + 1.5], ...southWays.map((x) => [x - 1.5, x + 1.5, A.s, inner.s])]) b.shapes.box("lid", x0, x1, 0.45, 0.6, z0, z1);

  // East wall: black windows over the court, set back in a white wall.
  const east = face("x", M.e, -1).wall(S.white, M.far, M.s, Y, TOP, windows);
  const deep = M.face - M.e;
  for (const gap of windows) {
    const round = !!gap.round;
    east.frame(S.white, gap, 0.02, 0.002, deep, { inset: 0 });
    // This frame covers the cut edge of the outside wall.
    east.frame(S.iron, { ...gap }, 0, -deep + 0.1, deep - 0.04, { inset: 0.1 });
    east.bars(S.iron, gap, round ? [gap.at - 0.4, gap.at, gap.at + 0.4] : [gap.at], round ? [-1.62, -0.92, -0.26] : [-1.7, -1.05], -deep + 0.07, 0.045);
    east.sheet(S.glass, gap, -deep + 0.07, "glass");
    b.shapes.box("wall", M.e + 0.1, M.face, gap.low, gap.high, gap.at - gap.w / 2, gap.at + gap.w / 2);
    if (round) east.box(S.base, gap.at - 1.1, gap.at + 1.1, -0.32, -0.2, 0, 0.05);
  }
  skirting(b, "x", M.e, -1, M.far, M.s, Y, S.base, 0.1);
  skirting(b, "z", M.s, -1, M.w, M.e, Y, S.base, 0.12);
  skirting(b, "x", M.w, 1, M.n, M.s, Y, S.base, 0.12);
  // Columns, at their places on the plan, in white ribbed panels.
  for (const [x, z] of [[524.7, 471.1], [524.7, 480.3]]) {
    b.box(S.panel, x - 0.3, x + 0.3, Y, TOP, z - 0.3, z + 0.3, { stop: "wall" });
    for (let i = 0; i < 9; i++) {
      const d = -0.26 + i * 0.065;
      b.box(S.white, x + d - 0.012, x + d + 0.012, Y + 0.12, TOP - 0.05, z - 0.318, z + 0.318);
      b.box(S.white, x - 0.318, x + 0.318, Y + 0.12, TOP - 0.05, z + d - 0.012, z + d + 0.012);
    }
  }
}

/** A counter that follows an arc, with its middle at (x, z). Angles run from east through south, in degrees. */
function arcCounter(b: Builder, x: number, z: number, r0: number, r1: number, from: number, to: number, body: Skin, top: Skin, low?: Skin) {
  const n = Math.max(4, Math.round((to - from) / 10));
  const p = (i: number, r: number, y: number): P3 => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [x + Math.cos(a) * r, Y + y, z + Math.sin(a) * r];
  };
  const quad = (skin: Skin, c: P3[]) => b.face(skin, c);
  for (let i = 0; i < n; i++) {
    const j = i + 1;
    // Outer and inner sides, then the top with its edge.
    quad(S.base, [p(j, r1 - 0.1, 0), p(i, r1 - 0.1, 0), p(i, r1 - 0.1, 0.1), p(j, r1 - 0.1, 0.1)]);
    quad(low ?? body, [p(j, r1 - 0.05, 0.1), p(i, r1 - 0.05, 0.1), p(i, r1 - 0.05, 0.6), p(j, r1 - 0.05, 0.6)]);
    quad(S.amberGlow, [p(j, r1 - 0.045, 0.57), p(i, r1 - 0.045, 0.57), p(i, r1 - 0.045, 0.6), p(j, r1 - 0.045, 0.6)]);
    quad(body, [p(j, r1, 0.6), p(i, r1, 0.6), p(i, r1, 0.88), p(j, r1, 0.88)]);
    quad(body, [p(i, r1 - 0.05, 0.6), p(i, r1, 0.6), p(j, r1, 0.6), p(j, r1 - 0.05, 0.6)]);
    quad(S.cabinet, [p(i, r0, 0), p(j, r0, 0), p(j, r0, 0.88), p(i, r0, 0.88)]);
    quad(top, [p(j, r1 + 0.04, 0.88), p(i, r1 + 0.04, 0.88), p(i, r1 + 0.04, 0.93), p(j, r1 + 0.04, 0.93)]);
    quad(top, [p(i, r0, 0.93), p(j, r0, 0.93), p(j, r1 + 0.04, 0.93), p(i, r1 + 0.04, 0.93)]);
    quad(top, [p(i, r0, 0.88), p(j, r0, 0.88), p(j, r0, 0.93), p(i, r0, 0.93)]);
  }
  for (const [i, s] of [[0, 1], [n, -1]] as const) {
    const end = [p(i, r0, 0), p(i, r1, 0), p(i, r1, 0.93), p(i, r0, 0.93)];
    quad(body, s > 0 ? end : end.reverse());
  }
  const line = [...Array.from({ length: n + 1 }, (_, i) => p(i, r1 + 0.04, -0)), ...Array.from({ length: n + 1 }, (_, i) => p(n - i, r0, -0)), p(0, r1 + 0.04, -0)];
  b.shapes.fence("block", line, 1.6);
  return { p, n };
}

/** The salad counter at the south-east corner of the atrium, under a ring with small shades. */
function wholesomeField(b: Builder) {
  const [x, z] = [509.6, 482.35];
  const { p, n } = arcCounter(b, x, z, 1.15, 1.95, 0, 180, S.timberLevel, S.quartz, S.mosaic);
  for (let i = 1; i < n; i++) {
    // Pans of greens under a curved sheet of glass.
    const c = [p(i, 1.3, 0.94), p(i + 1, 1.3, 0.94), p(i + 1, 1.72, 0.94), p(i, 1.72, 0.94)];
    if (i < n - 1) b.face([S.salad, S.leaf, S.salad, S.red, S.amber][i % 5], c);
    if (i % 3 === 1) tube(b, S.steel, [p(i, 1.78, 0.93), p(i, 1.78, 1.34)], 0.012, 6);
    if (i < n - 1) b.face(S.glass, [p(i + 1, 1.8, 1.05), p(i, 1.8, 1.05), p(i, 1.62, 1.36), p(i + 1, 1.62, 1.36)], "glass");
  }
  const m = 28, ring = (i: number, r: number, y: number): P3 => [x + Math.cos((i / m) * 2 * Math.PI) * r, y, z - 0.2 + Math.sin((i / m) * 2 * Math.PI) * r];
  for (let i = 0; i < m; i++) {
    b.face(S.disc, [ring(i, 0.95, 0.42), ring(i, 1.9, 0.42), ring(i + 1, 1.9, 0.42), ring(i + 1, 0.95, 0.42)]);
    for (const [r, low, top, skin] of [[1.9, 0.42, 0.5, S.timberLevel], [1.82, 0.62, 0.86, S.leaf]] as const) b.face(skin, [ring(i + 1, r, low), ring(i, r, low), ring(i, r, top), ring(i + 1, r, top)]);
    b.face(S.timberLevel, [ring(i, 0.95, 0.42), ring(i + 1, 0.95, 0.42), ring(i + 1, 0.95, 0.5), ring(i, 0.95, 0.5)]);
  }
  for (let i = 0; i < 7; i++) {
    const a = 0.2 + (i / 6) * 2.75, px = x + Math.cos(a) * 1.5, pz = z + Math.sin(a) * 1.5;
    new Piece(b, px, 0, pz).drum(S.iron, 0, 0, 0.06, 0.44, 0.007, 5).drum(S.amberLamp, 0, 0, -0.16, 0.06, 0.12, 16);
    b.lamp(S.amberLamp, [px, -0.18, pz], [0.2, 0, 0], [0, 0, 0.2], 0.75, [1, 0.9, 0.62], false);
  }
  // The name and a sheaf beside the way in from the atrium, and shelves of bread.
  const wall = new Face(b, "x", inner.e, 1);
  plate(b, "x", inner.e, 1, 478, 0.1, ["wholesome", "field"], 1.9, 0.75, { ink: "#4a3128", back: "#eadfbd", weight: 700 }, 150);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) tube(b, S.timber, [wall.point(479.25, -0.15 + k * 0.11, 0.02), wall.point(479.25 + s * 0.11, -0.03 + k * 0.11, 0.02)], 0.018, 5);
  tube(b, S.timber, [wall.point(479.25, -0.55, 0.02), wall.point(479.25, 0.4, 0.02)], 0.012, 5);
  wall.box(S.timberLevel, 477, 479.4, Y, Y + 0.86, 0, 0.5, "block").box(S.quartz, 476.95, 479.45, Y + 0.86, Y + 0.9, 0, 0.54).box(S.timberLevel, 477, 479.4, Y + 1.3, Y + 1.34, 0, 0.32);
  for (let i = 0; i < 9; i++) wall.box([S.amber, S.disc, S.walnut][i % 3], 477.1 + i * 0.25, 477.31 + i * 0.25, Y + (i % 2 ? 0.9 : 1.34), Y + (i % 2 ? 1.05 : 1.46), 0.06, 0.27);
}

/** The sushi bar. The plan turns it to face the windows. */
function sushi(b: Builder) {
  const p = new Piece(b, 516.8, Y, 479.9, -0.607);
  p.box(S.oak, -2.75, 2.75, 0.08, 0.98, -0.85, -0.35).box(S.base, -2.7, 2.7, 0, 0.08, -0.8, -0.4).box(S.oak, -2.8, 2.8, 0.98, 1.04, -0.95, -0.25);
  p.box(S.blueGlow, -1.7, 1.7, 0.2, 0.82, -0.865, -0.85);
  // Glass case with trays.
  p.box(S.steel, -2.1, 1.9, 1.04, 1.08, -0.82, -0.36);
  for (let i = 0; i < 16; i++) p.box([S.quartz, S.red, S.salad, S.walnut][i % 4], -2 + i * 0.24, -1.84 + i * 0.24, 1.08, 1.12, -0.7, -0.45);
  for (const x of [-2.1, -0.77, 0.57, 1.9]) p.box(S.steel, x - 0.01, x + 0.01, 1.08, 1.32, -0.82, -0.36);
  p.box(S.steel, -2.1, 1.9, 1.32, 1.335, -0.72, -0.36);
  // Back wall, ends and a canopy with a timber edge.
  p.box(S.silver, -2.8, 2.8, 0, 3.0, 1.75, 1.95).box(S.white, -2.95, -2.75, 0, TOP - Y, 0.6, 2).box(S.white, 2.75, 2.95, 0, TOP - Y, 0.6, 2);
  p.box(S.cabinet, -2.7, 2.7, 0, 0.9, 1.15, 1.75).box(S.steel, -2.7, 2.7, 0.9, 0.93, 1.12, 1.75);
  p.box(S.oak, -2.95, 2.95, 2.55, 2.68, -0.7, -0.62).box(S.steel, -2.95, 2.95, 2.62, 2.65, -0.62, 1.75).box(S.oak, -2.95, 2.95, 2.84, 2.9, -0.4, 1.95);
  for (const x of [-2.4, -0.8, 0.8, 2.4]) p.box(S.steel, x - 0.01, x + 0.01, 2.65, TOP - Y, -0.4, -0.38);
  p.block(-2.95, 2.95, -0.95, 2);
  // Letters over the counter. `picture` takes any two directions.
  const at = (x: number, y: number, z: number): P3 => {
    const m = p.place.elements;
    return [m[0] * x + m[8] * z + m[12], Y + y, m[2] * x + m[10] * z + m[14]];
  };
  const [a, c] = [at(-0.75, 2.4, -0.72), at(0.75, 2.4, -0.72)];
  b.picture(S.ink, at(0, 2.4, -0.72), [a[0] - c[0], 0, a[2] - c[2]], [0, 0.3, 0], 170, (ctx, wide, high) => {
    ctx.fillStyle = "#7b8a8c";
    ctx.fillRect(0, 0, wide, high);
    ctx.fillStyle = "#ffffff";
    ctx.font = `600 ${high * 0.86}px Helvetica, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("S U S H I", wide / 2, high * 0.54);
  });
  for (const x of [-1.9, -0.6, 0.6, 1.9]) {
    const [lx, ly, lz] = at(x, 2.5, 0.4);
    b.lamp(S.bulb, [lx, ly, lz], [0.4, 0, 0], [0, 0, 0.4], 1.2, [1, 0.95, 0.85], false);
  }
}

/** The curved amber wall that faces people as they leave the atrium. Trays go back behind it. */
function amberWall(b: Builder) {
  // An arc of 5.2 m that bulges north.
  const r = 6.2, z0 = 485.5 + r, n = 14, half = 0.43;
  const p = (i: number, d: number, y: number): P3 => {
    const a = -half + (2 * half * i) / n;
    return [X + Math.sin(a) * (r + d), y, z0 - Math.cos(a) * (r + d)];
  };
  for (let i = 0; i < n; i++) {
    const j = i + 1;
    b.face(S.amber, [p(j, 0, Y), p(i, 0, Y), p(i, 0, TOP), p(j, 0, TOP)]);
    b.face(S.amberGlow, [p(j, 0.02, Y + 1.72), p(i, 0.02, Y + 1.72), p(i, 0.02, Y + 1.92), p(j, 0.02, Y + 1.92)]);
    b.face(S.amber, [p(i, -0.25, Y), p(j, -0.25, Y), p(j, -0.25, TOP), p(i, -0.25, TOP)]);
  }
  for (const [i, s] of [[0, 1], [n, -1]] as const) {
    const end = [p(i, -0.25, Y), p(i, 0, Y), p(i, 0, TOP), p(i, -0.25, TOP)];
    b.face(S.timber, s > 0 ? end : end.reverse());
  }
  const line = [...Array.from({ length: n + 1 }, (_, i) => p(i, 0.01, Y)), p(n, -0.25, Y), p(0, -0.25, Y), p(0, 0.01, Y)];
  b.shapes.fence("wall", line, TOP - Y);
  // Nothing is modeled behind it.
  for (const x of [X - 2.45, X + 2.45]) b.box(S.butter, x - 0.05, x + 0.05, Y, TOP, 486, M.s, { stop: "wall" });
  b.lamp(S.amberGlow, [X, Y + 1.82, 485.2], [-4.4, 0, 0], [0, 0.25, 0], 1.6, [1, 0.72, 0.25], false);
  // Oval lights in the green ceiling.
  for (const x of southWays) {
    const oval = (k: number, y: number) => Array.from({ length: 24 }, (_, i): P3 => [x + Math.cos((i / 24) * 2 * Math.PI) * 1.2 * k, y, 483 + Math.sin((i / 24) * 2 * Math.PI) * 0.8 * k]);
    b.face(S.disc, oval(1.08, TOP - 0.012));
    b.face(S.bulb, oval(0.92, TOP - 0.02));
    b.lamp(S.bulb, [x, TOP - 0.03, 483], [2, 0, 0], [0, 0, 1.2], 2.4, [1, 0.94, 0.8], false);
  }
}

/** A straight counter on the west side with a lit wall behind it. */
function westCounters(b: Builder) {
  const wall = new Face(b, "x", M.w, 1);
  for (const [from, to, glow, name, ink] of [[470.7, 475.1, S.tealGlow, "desserts", "#ffffff"], [475.5, 480.4, S.brown, "BLACK COATS", "#e9c98a"]] as const) {
    const mid = (from + to) / 2;
    wall.box(glow, from, to, Y + 0.9, TOP - 0.55, 0, 0.04).box(S.brown, from, to, TOP - 0.55, TOP, 0, 0.9);
    wall.box(S.cabinet, from, to, Y, Y + 0.9, 0, 0.6);
    wall.box(S.timberLevel, from, to, Y + 0.1, Y + 0.95, 1.35, 1.85).box(S.quartz, from - 0.03, to + 0.03, Y + 0.95, Y + 1, 1.28, 1.95).box(S.base, from, to, Y, Y + 0.1, 1.4, 1.8);
    b.shapes.box("block", M.w, M.w + 1.95, Y, Y + 1.6, from, to);
    plate(b, "x", M.w + 0.9, 1, mid, TOP - 0.27, [name], 2.4, 0.36, { ink, back: "#3b2a22", size: 0.75 }, 150);
    for (let i = 0; i < 12; i++) new Piece(b, M.w + 1.6, Y, from + 0.3 + i * 0.36).drum([S.quartz, S.steel, S.quartz, S.walnut][i % 4], 0, 0, 1, 1.05 + 0.05 * (i % 3), 0.13, 14);
    for (const d of [-1.5, -0.5, 0.5, 1.5]) light(b, M.w + 1.5, TOP - 0.55, mid + d, 0.6);
  }
  // A red counter at the south end, for the food of Asia. Behind it are kitchens.
  const south = new Face(b, "z", M.s, -1);
  south.box(S.brown, M.w, 499.4, TOP - 0.6, TOP, 0, 0.8).box(S.silver, M.w, 499.4, Y + 0.9, TOP - 0.6, 0, 0.04);
  south.box(S.walnut, 494.9, 499.4, Y + 0.1, Y + 0.9, 0.9, 1.4).box(S.red, 494.85, 499.45, Y + 0.9, Y + 0.96, 0.82, 1.5).box(S.base, 494.9, 499.4, Y, Y + 0.1, 0.95, 1.35);
  b.shapes.box("block", M.w, 499.45, Y, Y + 1.6, M.s - 1.5, M.s);
  plate(b, "z", M.s - 0.8, -1, 497, TOP - 0.3, ["ASIAN SHI PIN"], 2.4, 0.4, { ink: "#e2432f", back: "#33231d" }, 150);
  for (const x of [495.6, 497.1, 498.6]) {
    new Piece(b, x, 0, 486.3).drum(S.iron, 0, 0, 0, TOP, 0.008, 5).drum(S.red, 0, 0, -0.28, 0, 0.36, 24).drum(S.bulb, 0, 0, -0.285, -0.27, 0.32, 24);
    b.lamp(S.bulb, [x, -0.3, 486.3], [0.5, 0, 0], [0, 0, 0.5], 1.4, [1, 0.88, 0.7], false);
  }
}

/** One seat: a pale blue shell, as in the photograph. It faces a table to its north when `yaw` is 0. */
const seat = (b: Builder, x: number, z: number, yaw: number) => chair(new Piece(b, x, Y, z, yaw), S.aqua, S.steel);

function dining(b: Builder) {
  for (const [x, z] of rounds) {
    roundTable(new Piece(b, x, Y, z), S.tableTop, S.steel, 0.46, 0.74);
    seat(b, x, z + 0.72, 0);
    seat(b, x, z - 0.72, Math.PI);
    new Piece(b, x, Y, z).box(S.steel, 0.12, 0.26, 0.74, 0.86, -0.08, 0.08);
  }
  for (const [x, z] of rects) {
    const t = new Piece(b, x, Y, z);
    postTable(t, S.tableTop, S.white, S.steel, 1.5, 0.76);
    t.box(S.steel, -0.08, 0.08, 0.74, 0.86, -0.06, 0.06);
    // Benches of bent maple.
    for (const s of [-1, 1]) {
      const p = new Piece(b, x, Y, z + s * 0.68, s > 0 ? 0 : Math.PI);
      const wave = (i: number) => 0.025 * Math.sin((i / 12) * 4 * Math.PI);
      p.sheet(S.maple, [[-0.2, 0.44], [0.12, 0.45], [0.2, 0.54], [0.25, 0.82]].map(([d, y], k) => Array.from({ length: 13 }, (_, i): P3 => [-0.74 + (i * 1.48) / 12, y + (k > 1 ? wave(i) : 0), d])), 0.02);
      for (const e of [-0.6, 0.6]) p.box(S.steel, e - 0.015, e + 0.015, 0, 0.44, -0.16, -0.13).box(S.steel, e - 0.015, e + 0.015, 0, 0.44, 0.13, 0.16);
      p.block(-0.74, 0.74, -0.2, 0.25);
    }
  }
  // Pale discs with round lamps, and curved sheets between them.
  for (const [x, z, r] of [[526.6, 468.2, 1.15], [526.7, 474.6, 1.1], [526.6, 479.4, 1.2], [526.6, 484, 1.15], [521.3, 468.6, 1.3], [523.6, 477.4, 0.95], [523.4, 484, 1.1], [523.2, 473.2, 0.9]]) {
    const y = 0.58 - 0.1 * ((Math.round(x + z) % 3) / 2);
    const p = new Piece(b, x, 0, z);
    p.drum(S.disc, 0, 0, y, y + 0.03, r, 36).drum(S.frameWhite, 0, 0, y - 0.1, y, 0.36, 28).drum(S.cool, 0, 0, y - 0.105, y - 0.1, 0.33, 28);
    for (let i = 0; i < 3; i++) p.drum(S.steel, Math.cos(i * 2.1) * r * 0.75, Math.sin(i * 2.1) * r * 0.75, y, TOP, 0.004, 4);
    b.lamp(S.cool, [x, y - 0.12, z], [0.6, 0, 0], [0, 0, 0.6], 3.2, [1, 0.97, 0.9], false);
  }
  for (const [x, z, yaw, skin] of [[525.2, 471.6, 0.3, S.wave], [525.1, 477, -0.25, S.waveLilac], [525, 481.8, 0.2, S.wave], [521.6, 475, 0.5, S.waveLilac], [521.7, 471.6, -0.2, S.wave]] as const)
    new Piece(b, x, 0, z, yaw).sheet(skin, Array.from({ length: 9 }, (_, i) => [-1, -0.5, 0, 0.5, 1].map((t): P3 => [-1.5 + (i * 3) / 8, 0.8 + 0.11 * Math.sin((i / 8) * 2 * Math.PI) + 0.03 * t, t * 0.62])), 0.02);
  // Yellow panels with leaves on the south wall. The photograph shows prints there; these are plain shapes.
  const south = new Face(b, "z", M.s, -1);
  for (let i = 0; i < 6; i++) {
    const x = 520.2 + i * 1.35;
    south.box(S.edge, x - 0.62, x + 0.62, Y + 1.1, Y + 2.8, 0, 0.03);
    b.picture(S.ink, [x, Y + 1.95, M.s - 0.035], [-1.2, 0, 0], [0, 1.64, 0], 90, (ctx, wide, high) => {
      ctx.fillStyle = "#e3b32e";
      ctx.fillRect(0, 0, wide, high);
      ctx.fillStyle = "#2c2a22";
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(wide * (0.5 + 0.05 * ((k + i) % 2)), high * (0.8 - k * 0.09), wide * (0.24 - k * 0.05), high * 0.05, 0, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = "#4d6b2b";
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        ctx.ellipse(wide * (0.5 + 0.16 * Math.cos(k * 1.2 + i)), high * (0.42 + 0.09 * Math.sin(k * 1.2 + i)), wide * 0.13, high * 0.035, k * 1.2 + i, 0, 7);
        ctx.fill();
      }
    });
  }
  south.box(S.aqua, 519, M.e, Y + 0.1, Y + 0.95, 0, 0.03);
}

export function* market(b: Builder) {
  b.enter("market", [M.w, M.e, Y, TOP, M.far, M.s], [521.9, Y + 1.5, 474]);
  shell(b);
  yield;
  wholesomeField(b);
  amberWall(b);
  yield;
  sushi(b);
  westCounters(b);
  yield;
  dining(b);
  // The wall of the kitchens north of the way in. The plan has counters set at an angle here. GUESS: one long front.
  const north = new Face(b, "z", M.n, 1);
  north.box(S.brown, inner.e, 515.6, TOP - 0.6, TOP, 0, 0.95).box(S.amber, inner.e, 515.6, Y + 0.95, TOP - 0.6, 0, 0.04);
  north.box(S.walnut, inner.e, 515.6, Y, Y + 0.92, 0, 0.95).box(S.iron, inner.e, 515.6, Y + 0.92, Y + 0.97, 0, 1.02);
  b.shapes.box("block", inner.e, 515.6, Y, Y + 1.6, M.n, M.n + 1.02);
  plate(b, "z", M.n + 0.95, 1, 509.7, TOP - 0.3, ["LATIN COMIDA"], 2.6, 0.38, { ink: "#f0b429", back: "#3b2a22" }, 150);
  plate(b, "z", M.n + 0.95, 1, 513.6, TOP - 0.3, ["ITALIAN CIBO"], 2.6, 0.38, { ink: "#f3ead6", back: "#3b2a22" }, 150);
  for (let i = 0; i < 16; i++) new Piece(b, 507.8 + i * 0.49, Y, M.n + 0.5).drum([S.steel, S.quartz, S.red, S.steel][i % 4], 0, 0, 0.97, 1.03 + 0.06 * (i % 3), 0.15, 14);
  for (let x = 508.4; x < 515.4; x += 1.4) light(b, x, TOP - 0.6, M.n + 0.6, 0.6);
  for (const [x, z] of [[509, 473.6], [511.5, 473.6], [514, 473.6], [516.8, 473.6], [519.4, 473.6], [512, 477], [518, 470.6], [517.6, 467.6], [513.6, 485.8], [517, 485.8], [520.3, 485.8], [507, 486.2], [521.6, 480.2], [496.4, 472], [496.4, 474.6], [496.4, 477.2], [496.4, 480], [496.4, 483.4], [494.4, 483.2]]) light(b, x, TOP, z, 1.7);
  for (const [x, z] of [[511.6, 475.6], [520.4, 477.8], [496.3, 482]]) diffuser(b, x, TOP, z);
  strip(b, S.tube, 511.4, TOP, 475, 3, "x", 0.7);
}
