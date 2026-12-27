import type { Builder } from "../build.ts";
import type { P3 } from "../collider.ts";
import { flight, glazing, pane, Piece, plant, rail, sofa, strip, tube } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { diffuser, exitSign, light, pinboard, plate, shutDoor, skirting } from "../../leeds/interior/common.ts";
import { Face, type Gap } from "./face.ts";
import { CLEAR, DRUM, entry, HALL_E, HALL_N, HALL_S, HALL_W, INNER, NORTH, PASS, S, STAIR, TOP, X, Y } from "./plan.ts";

const door = Y + 2.3;
const half = CLEAR / 2;

/** A hanging lamp of cut metal round a lit tube, as in the rotunda and the atrium. */
export function lantern(b: Builder, glow: Skin, x: number, y: number, z: number, high: number, from: number, r = 0.2) {
  const p = new Piece(b, x, 0, z);
  p.drum(S.iron, 0, 0, y + high, from, 0.008, 5).drum(glow, 0, 0, y + 0.08, y + high - 0.08, r * 0.86, 16);
  p.drum(S.iron, 0, 0, y, y + 0.12, r, 16).drum(S.iron, 0, 0, y + high - 0.12, y + high, r, 16);
  const rows = Math.round(high / 0.17);
  for (let k = 0; k < 6; k++)
    for (const s of [-1, 1])
      tube(b, S.iron, Array.from({ length: rows + 1 }, (_, i): P3 => {
        const a = (k / 6) * 2 * Math.PI + s * 0.52 * Math.sin((i / 4) * Math.PI);
        return [x + Math.cos(a) * r, y + 0.1 + ((high - 0.2) * i) / rows, z + Math.sin(a) * r];
      }), 0.009, 3);
  // The tube lights the walls round it. Lamps shine one way, so there is one for each side.
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
    b.lamp(glow, [x + dx * (r + 0.05), y + high / 2, z + dz * (r + 0.05)], [dz * 0.3, 0, -dx * 0.3], [0, high * 0.8, 0], 0.45, glow === S.lilac ? [0.78, 0.7, 1] : [1, 0.84, 0.5], false);
}

/** The tall drawing on the wall of screens: Old Main's side of campus is a photograph there, here it is plain shapes. */
const hills = (ctx: CanvasRenderingContext2D, wide: number, high: number) => {
  const shape = (color: string, points: readonly (readonly [number, number])[]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x * wide, y * high);
    ctx.fill();
  };
  shape("#6fa6dc", [[0, 0], [1, 0], [1, 1], [0, 1]]);
  shape("#a9c9e6", [[0, 0.22], [1, 0.12], [1, 1], [0, 1]]);
  shape("#54708c", [[0, 0.52], [0.12, 0.4], [0.3, 0.46], [0.45, 0.24], [0.6, 0.3], [0.78, 0.12], [1, 0.28], [1, 1], [0, 1]]);
  for (let i = 0; i < 5; i++) shape("#8d6f62", [[0.5 + i * 0.07, 0.62], [0.555 + i * 0.07, 0.3 - i * 0.02], [0.575 + i * 0.07, 0.34 - i * 0.02], [0.59 + i * 0.07, 0.62]]);
  shape("#3f6238", [[0, 0.64], [0.2, 0.56], [0.5, 0.6], [0.75, 0.5], [1, 0.54], [1, 1], [0, 1]]);
  for (let i = 0; i < 90; i++) {
    const x = ((i * 0.6180339) % 1) * wide, y = (0.68 + ((i * 0.377) % 1) * 0.36) * high;
    ctx.fillStyle = ["#4c7a38", "#6d8f3c", "#b8863a", "#365c34"][i % 4];
    ctx.beginPath();
    ctx.arc(x, y, high * (0.06 + ((i * 0.23) % 1) * 0.06), 0, 7);
    ctx.fill();
  }
  // Eight screens across and two up.
  ctx.fillStyle = "#101214";
  for (let i = 1; i < 8; i++) ctx.fillRect((i / 8) * wide - 1, 0, 2, high);
  ctx.fillRect(0, high / 2 - 1, wide, 2);
};

function vestibule(b: Builder) {
  // The wall round the doors. Outside, halls/c4c.ts draws it.
  const holes = [...entry.map((x): Gap => ({ at: x, w: 1.55, low: Y, high: Y + 3.1 })), { at: 492.5, w: 1.4, low: Y, high: Y + 2.95 }];
  new Face(b, "z", HALL_N, 1).wall(S.butter, HALL_W, HALL_E, Y, TOP, holes);
  for (const gap of holes) b.reveal(S.stoneBase, "z", NORTH, HALL_N, [gap.at - gap.w / 2, gap.at + gap.w / 2, gap.low, gap.high], false);
  // Between the doors people stand in the depth of the wall.
  let from = HALL_W;
  for (const x of [492.5, ...entry]) {
    const w = x === 492.5 ? 0.7 : 0.775;
    b.shapes.box("wall", from, x - w, Y - 0.5, TOP, NORTH, HALL_N);
    from = x + w;
  }
  b.shapes.box("wall", from, HALL_E, Y - 0.5, TOP, NORTH, HALL_N);
  glazing(b, { frame: S.bronze, glass: S.glass, axis: "z", at: 447.25, from: 491.8, to: 493.2, low: Y, high: Y + 2.95, cuts: [492.5], bars: [Y + 2.2] });
  b.floor(S.stoneBase, 491.8, 493.2, NORTH, HALL_N, Y);
  for (const x of entry) {
    b.floor(S.stoneBase, x - 0.775, x + 0.775, NORTH - 0.02, HALL_N, Y);
    b.shapes.face("floor", [[x - 0.95, Y, 446.2], [x + 0.95, Y, 446.2], [x + 0.95, Y, NORTH], [x - 0.95, Y, NORTH]]);
    for (const [at, high] of [[447.2, Y + 3.1], [INNER, TOP]] as const) {
      for (const s of [-1, 1]) b.box(S.bronze, x + s * half - (s < 0 ? 0.045 : 0), x + s * half + (s > 0 ? 0.045 : 0), Y, door, at - 0.05, at + 0.05);
      if (at === INNER) continue;
      glazing(b, { frame: S.bronze, glass: S.glass, axis: "z", at, from: x - 0.775, to: x + 0.775, low: door, high, size: 0.06 });
    }
  }
  // The inner doors stand in a screen of glass.
  const cuts = [497.7, ...entry.flatMap((x) => [x - half - 0.045, x + half + 0.045]), 507.1];
  for (let i = 0; i < cuts.length; i += 2) glazing(b, { frame: S.bronze, glass: S.glass, axis: "z", at: INNER, from: cuts[i], to: cuts[i + 1], low: Y, high: door, size: 0.05 });
  glazing(b, { frame: S.bronze, glass: S.glass, axis: "z", at: INNER, from: 497.7, to: 507.1, low: door, high: TOP, cuts: [499.5, 501, 502.5, 504, 505.5], size: 0.06 });
  b.box(S.mat, 498.2, 506.6, Y, Y + 0.01, 447.8, 450.8);
  for (const [x, s] of [[497.7, 1], [507.1, -1]] as const) {
    b.wall(S.butter, "x", x, s, HALL_N, INNER, Y, TOP);
    b.wall(S.butter, "x", x - s * 0.16, -s as 1 | -1, HALL_N, INNER, Y, TOP);
    b.box(S.timberLevel, Math.min(x, x - s * 0.16), Math.max(x, x - s * 0.16), Y, TOP, INNER - 0.02, INNER + 0.06, { stop: "wall" });
  }
  for (const x of entry) light(b, x, TOP, 449.3, 1.5);
  // Two slim columns stand just inside.
  for (const x of [501, 504]) {
    new Piece(b, x, Y, 452.35).drum(S.panel, 0, 0, 0, TOP - Y, 0.17, 20).drum(S.timberLevel, 0, 0, 0, 0.16, 0.2, 20).block(-0.16, 0.16, -0.16, 0.16);
  }
}

/** CU on the Run. The counter and its angle are on the plan. What stands on it is a GUESS. */
function grabAndGo(b: Builder) {
  const p = new Piece(b, 512.05, Y, 450.95, -0.26);
  p.box(S.walnut, -2.5, 2.5, 0.1, 0.92, -0.35, 0.35).box(S.base, -2.45, 2.45, 0, 0.1, -0.3, 0.3).box(S.quartz, -2.55, 2.55, 0.92, 0.97, -0.42, 0.42);
  p.box(S.amberGlow, -2.4, 2.4, 0.84, 0.86, 0.35, 0.37);
  for (let i = 0; i < 24; i++) p.box(S.timber, -2.44 + i * 0.205, -2.4 + i * 0.205, 0.12, 0.83, 0.35, 0.375);
  // A glass case, a till and stacks of cups.
  for (const x of [-2.1, -0.9, 0.3]) p.box(S.steel, x - 0.012, x + 0.012, 0.97, 1.36, 0.22, 0.244);
  p.box(S.steel, -2.12, 0.32, 1.35, 1.37, -0.12, 0.26);
  for (let i = 0; i < 9; i++) p.box([S.salad, S.amber, S.red, S.quartz][i % 4], -2 + i * 0.25, -1.82 + i * 0.25, 0.97, 1.06 + 0.03 * (i % 3), -0.05, 0.16);
  p.box(S.base, 1.1, 1.5, 0.97, 1.02, -0.15, 0.15).box(S.screen, 1.12, 1.48, 1.05, 1.32, 0, 0.03);
  for (let i = 0; i < 4; i++) p.drum(S.quartz, 1.85 + i * 0.13, -0.1, 0.97, 1.2 + 0.05 * (i % 2), 0.045, 12);
  p.block(-2.55, 2.55, -0.42, 0.42);
  const back = new Face(b, "z", HALL_N, 1);
  back.box(S.brown, 507.5, HALL_E, Y + 2.2, TOP, 0, 0.12);
  plate(b, "z", HALL_N + 0.12, 1, 511.3, Y + 2.86, ["CU ON THE RUN"], 3.6, 0.55, { ink: "#f5d27a", back: "#4a3128", weight: 700 }, 150);
  for (const y of [0.9, 1.35, 1.8]) back.box(S.timberLevel, 508, 514.4, Y + y, Y + y + 0.04, 0, 0.34);
  back.box(S.cabinet, 508, 514.4, Y, Y + 0.88, 0, 0.55, "block");
  for (let i = 0; i < 26; i++) {
    const s = 508.2 + i * 0.24, y = [0.94, 1.39, 1.84][i % 3];
    new Piece(b, s, Y, HALL_N + 0.18).drum([S.quartz, S.amber, S.leaf, S.steel][i % 4], 0, 0, y, y + 0.16 + 0.05 * (i % 3), 0.07, 10);
  }
  // The open cooler beside the way in.
  const c = new Piece(b, 509.05, Y, 453.7, -0.6);
  c.box(S.base, -0.55, 0.55, 0, 1.25, -0.36, 0.36).box(S.steel, -0.57, 0.57, 1.25, 1.29, -0.38, 0.38);
  for (let i = 0; i < 12; i++) c.box([S.leaf, S.red, S.blue, S.amber][i % 4], -0.48 + i * 0.08, -0.42 + i * 0.08, 0.72, 0.95, 0.36, 0.42);
  c.block(-0.57, 0.57, -0.4, 0.44);
  strip(b, S.tube, 511.4, TOP, 449.2, 5, "x", 1.1);
}

/** The stair to the first floor and garage. The plan shows it; the floor below is not built, so a rope closes it. */
function downstairs(b: Builder) {
  const { w, e, n, s, deep } = STAIR, low = Y - deep, mid = (n + s) / 2;
  for (const [at, face] of [[n, 1], [s, -1]] as const) b.wall(S.panel, "z", at, face, w, e, low, Y);
  b.wall(S.wainscot, "x", e, -1, n, s, low, Y);
  b.floor(S.paver, w, e, n, s, low);
  // It climbs west, from a landing at its foot.
  flight(b, { foot: [w + 0.3 * 14 + 0.02, low, mid], way: "w", wide: s - n - 0.02, steps: 15, rise: deep / 15, run: 0.3, tread: S.step, nose: S.edge });
  rail(b, { line: [[w, Y, n], [e, Y, n], [e, Y, s], [w, Y, s]], post: S.iron, cap: S.timberLevel, bars: 0.12 });
  b.shapes.fence("block", [[w, Y, n], [w, Y, s]], 1.6);
  for (const z of [n + 0.12, mid, s - 0.12]) new Piece(b, w - 0.12, Y, z).drum(S.steel, 0, 0, 0, 0.96, 0.024, 10).drum(S.steel, 0, 0, 0, 0.02, 0.15, 18).drum(S.steel, 0, 0, 0.95, 1, 0.034, 10);
  for (const [a, c] of [[n + 0.12, mid], [mid, s - 0.12]]) tube(b, S.red, Array.from({ length: 9 }, (_, i): P3 => [w - 0.12, Y + 0.9 - 0.16 * Math.sin((i / 8) * Math.PI), a + ((c - a) * i) / 8]), 0.018, 6);
  // The board that hangs on the north side of the stair.
  const board = new Face(b, "z", n - 0.12, -1);
  b.box(S.panel, w, e, Y, TOP, n - 0.12, n - 0.04, { stop: "wall" });
  board.box(S.timberLevel, w, e, Y, Y + 0.16, 0, 0.02);
  pinboard(b, "z", n - 0.12, -1, 512.1, Y + 1.55, 2.6, 1.15, 3);
  plate(b, "z", n - 0.12, -1, 512.1, Y + 2.55, ["CENTER FOR COMMUNITY"], 2.8, 0.3, { ink: "#4a3128" }, 150);
}

function hall(b: Builder) {
  const { w, e, n, s } = STAIR;
  b.floor(S.marl, HALL_W, HALL_E, HALL_N, HALL_S, Y, [[[w, n], [e, n], [e, s], [w, s]]]);
  // The ceiling opens where the drum rises through it.
  const ring = Array.from({ length: 25 }, (_, i) => [X + Math.cos((i / 24) * Math.PI) * DRUM.r, DRUM.z - Math.sin((i / 24) * Math.PI) * DRUM.r] as const);
  b.panel(S.soffit, [0, TOP, 0], [1, 0, 0], [0, 0, 1], [[HALL_W, HALL_N], [HALL_E, HALL_N], [HALL_E, HALL_S], [X + DRUM.r, HALL_S], ...ring, [X - DRUM.r, HALL_S], [HALL_W, HALL_S]], [], { stop: "lid", density: 5 });
  b.wall(S.butter, "x", HALL_W, 1, HALL_N, HALL_S, Y, TOP);
  b.wall(S.butter, "x", HALL_E, -1, HALL_N, HALL_S, Y, TOP);
  for (const [from, to] of [[HALL_W, X - DRUM.r], [X + DRUM.r, HALL_E]]) {
    b.wall(S.panel, "z", HALL_S, -1, from, to, Y, TOP);
    b.box(S.wainscot, from, to, Y, Y + 1.15, HALL_S - 0.03, HALL_S);
    b.box(S.timberLevel, from, to, Y + 1.15, Y + 1.21, HALL_S - 0.05, HALL_S);
  }
  skirting(b, "x", HALL_W, 1, HALL_N, HALL_S, Y, S.timberLevel, 0.16);
  skirting(b, "x", HALL_E, -1, 452, HALL_S, Y, S.timberLevel, 0.16);
  // Two lifts to the garage and the offices. They stay shut.
  for (const x of [491.7, 494.1]) {
    b.box(S.bronze, x - 0.72, x + 0.72, Y, Y + 2.3, HALL_S - 0.07, HALL_S);
    for (const d of [-1, 1]) b.box(S.steel, x + (d < 0 ? -0.6 : 0.006), x + (d < 0 ? -0.006 : 0.6), Y + 0.01, Y + 2.17, HALL_S - 0.085, HALL_S - 0.06);
  }
  b.box(S.steel, 492.84, 492.96, Y + 0.95, Y + 1.2, HALL_S - 0.06, HALL_S - 0.03);
  shutDoor(b, "x", HALL_W, 1, 449.6, Y, "Offices", { lite: true });
  shutDoor(b, "x", HALL_W, 1, 460.2, Y, "Restrooms", {});
  shutDoor(b, "x", HALL_E, -1, 460.2, Y, undefined, { lite: true });
  shutDoor(b, "x", HALL_E, -1, 454.2, Y, undefined, { lite: "narrow" });
  // The information desk by the west wall. The plan shows an L.
  b.box(S.wainscot, 493.1, 493.7, Y, Y + 1.06, 456.1, 459.2, { stop: "block" });
  b.box(S.wainscot, 491.6, 493.7, Y, Y + 1.06, 458.6, 459.2, { stop: "block" });
  b.box(S.quartz, 493, 493.8, Y + 1.06, Y + 1.11, 456, 459.3);
  b.box(S.quartz, 491.5, 493.8, Y + 1.06, Y + 1.11, 458.5, 459.3);
  plate(b, "x", 493.7, 1, 457.6, Y + 0.62, ["INFORMATION"], 1.9, 0.26, { ink: "#f3e6c4" }, 150);
  new Piece(b, 493.3, Y, 457.2, -Math.PI / 2).box(S.base, -0.26, 0.26, 1.2, 1.54, 0, 0.03).box(S.base, -0.03, 0.03, 1.1, 1.25, 0, 0.03);
  // A place to wait beside the window. GUESS.
  sofa(new Piece(b, 491.2, Y, 453.6, -Math.PI / 2), S.slate, S.steel, 1.9);
  sofa(new Piece(b, 494.2, Y, 453.6, Math.PI / 2), S.slate, S.steel, 1.9);
  const pot = new Piece(b, 496.9, Y, 452.2);
  plant(pot, S.leaf, S.urn, S.soil, 1.5, 0.55, 0.5, 5);
  pot.block(-0.25, 0.25, -0.25, 0.25);
  plate(b, "x", HALL_W, 1, 455.6, Y + 1.9, ["CAREER SERVICES", "INTERNATIONAL EDUCATION", "COUNSELING", "UPSTAIRS  ↑"], 2.1, 0.95, { ink: "#4a3128", back: "#efe6cf", size: 0.55 }, 150);
  for (const [x, z] of [[492.6, 450], [495.6, 450], [492.6, 453.5], [495.6, 453.5], [492.6, 457.2], [495.8, 457.4], [492.9, 460.4], [499.3, 453.6], [505.7, 453.6], [502.5, 454.3], [508.4, 456.6], [508.4, 459.9], [511.2, 454.4], [513.6, 454.4], [511.4, 460.2], [513.8, 460.2]]) light(b, x, TOP, z, 1.6);
  for (const [x, z] of [[494.1, 455.4], [510.6, 452.6]]) diffuser(b, x, TOP, z);
  exitSign(b, X, TOP - 0.16, INNER + 0.3, "z");
}

/** The rotunda: a white drum with timber battens and windows of the floors above, a wall of screens, and a bridge near the top. */
function rotunda(b: Builder) {
  const { r, z, back, top } = DRUM, west = X - r, east = X + r;
  b.floor(S.marl, west, east, HALL_S, back, Y);
  for (const [x, s] of [[west, 1], [east, -1]] as const) {
    b.wall(S.panel, "x", x, s, HALL_S, back, Y, TOP);
    b.box(S.wainscot, Math.min(x, x + s * 0.03), Math.max(x, x + s * 0.03), Y, Y + 1.5, HALL_S, back);
    b.wall(S.panel, "x", x, s, z, back, TOP, top);
    // The rounded ends of the wall beside the opening.
    new Piece(b, x, Y, HALL_S + 0.1).drum(S.wainscot, 0, 0, 0, 1.5, 0.34, 20).drum(S.panel, 0, 0, 1.5, TOP - Y, 0.32, 20).block(-0.3, 0.3, -0.3, 0.3);
  }
  // Curved wall, in flat facets.
  const n = 12, at = (i: number, d: number = r) => [X + Math.cos((i / n) * Math.PI) * d, z - Math.sin((i / n) * Math.PI) * d] as const;
  for (let i = 0; i < n; i++) {
    const [ax, az] = at(i + 1), [bx, bz] = at(i), long = Math.hypot(bx - ax, bz - az);
    // The room is on the south side, so seen from there u runs from west to east.
    const u: P3 = [(bx - ax) / long, 0, (bz - az) / long];
    const lit = i % 3 === 1;
    const holes = lit ? [3.2, 7.6].map((y) => [[0.12, y], [long - 0.12, y], [long - 0.12, y + 1.9], [0.12, y + 1.9]] as const) : [];
    b.panel(S.panel, [ax, 0, az], u, [0, 1, 0], [[0, TOP], [long, TOP], [long, top], [0, top]], holes, { stop: "wall" });
    const p = (s: number, y: number, d: number): P3 => [ax + u[0] * s - u[2] * d, y, az + u[2] * s + u[0] * d];
    const bar = (skin: Skin, s0: number, s1: number, y0: number, y1: number, d: number) => {
      b.face(skin, [p(s0, y0, d), p(s1, y0, d), p(s1, y1, d), p(s0, y1, d)]);
      b.face(skin, [p(s0, y0, 0), p(s0, y0, d), p(s0, y1, d), p(s0, y1, 0)]);
      b.face(skin, [p(s1, y0, d), p(s1, y0, 0), p(s1, y1, 0), p(s1, y1, d)]);
      b.face(skin, [p(s0, y1, d), p(s1, y1, d), p(s1, y1, 0), p(s0, y1, 0)]);
      b.face(skin, [p(s0, y0, 0), p(s1, y0, 0), p(s1, y0, d), p(s0, y0, d)]);
    };
    bar(S.timber, -0.05, 0.05, TOP, top, 0.05);
    for (const y of [TOP, 2.75, 6.75, 10.5]) bar(S.timberLevel, 0, long, y, y + 0.16, 0.06);
    if (!lit) continue;
    for (const [[, y]] of holes) {
      b.face(S.office, [p(0.1, y, -0.35), p(long - 0.1, y, -0.35), p(long - 0.1, y + 1.9, -0.35), p(0.1, y + 1.9, -0.35)]);
      // The sides, sill and head of the recess.
      const [s0, s1, t] = [0.12, long - 0.12, y + 1.9];
      b.face(S.timber, [p(s0, y, 0), p(s0, y, -0.35), p(s0, t, -0.35), p(s0, t, 0)]);
      b.face(S.timber, [p(s1, y, -0.35), p(s1, y, 0), p(s1, t, 0), p(s1, t, -0.35)]);
      b.face(S.timber, [p(s0, y, 0), p(s1, y, 0), p(s1, y, -0.35), p(s0, y, -0.35)]);
      b.face(S.timber, [p(s0, t, -0.35), p(s1, t, -0.35), p(s1, t, 0), p(s0, t, 0)]);
      bar(S.timberLevel, 0.05, long - 0.05, y - 0.1, y, 0.08);
      bar(S.timberLevel, 0.05, long - 0.05, y + 1.9, y + 2, 0.08);
      bar(S.bronze, long / 2 - 0.03, long / 2 + 0.03, y, y + 1.9, 0.02);
    }
  }
  // The straight side, with the doors of the dining center under the screens.
  const south = new Face(b, "z", back, -1);
  south.wall(S.panel, west, east, Y, top, [{ at: (PASS.w + PASS.e) / 2, w: PASS.e - PASS.w, low: Y, high: Y + 2.75 }]);
  south.frame(S.timberLevel, { at: (PASS.w + PASS.e) / 2, w: PASS.e - PASS.w, low: Y, high: Y + 2.75 }, 0.14, 0.05, 0.1, { foot: false });
  for (const s of [west + 0.75, east - 0.75]) south.box(S.wainscot, s - 0.75, s + 0.75, Y, Y + 1.5, 0, 0.03);
  plate(b, "z", back, -1, X, Y + 3.14, ["C4C DINING CENTER"], 4.2, 0.34, { ink: "#4a3128" }, 150);
  b.box(S.base, X - 3.75, X + 3.75, 1.6, 3.78, back - 0.1, back);
  b.picture(S.ink, [X, 2.69, back - 0.115], [-7.4, 0, 0], [0, 2.1, 0], 100, hills);
  b.lamp(S.screen, [X, 2.69, back - 0.2], [-7.2, 0, 0], [0, 1.9, 0], 1.2, [0.8, 0.92, 1], false);
  // The bridge of the fourth floor: dark steel edge, timber underside, glass rail.
  b.box(S.walnut, west, east, 6.62, 6.7, back - 1.5, back);
  b.box(S.iron, west, east, 6.6, 6.95, back - 1.56, back - 1.48);
  b.box(S.bronze, west, east, 7.98, 8.03, back - 1.56, back - 1.5);
  pane(b, S.glass, "z", back - 1.53, west, east, 6.95, 7.98, false);
  for (const x of [X - 2.6, X, X + 2.6]) light(b, x, 6.61, back - 0.75, 0.7);
  // Daylight comes in between timber fins under the raised roof. How the light is let in is a GUESS.
  b.panel(S.panel, [0, top, 0], [1, 0, 0], [0, 0, 1], [[west, back], ...Array.from({ length: n + 1 }, (_, i) => at(n - i)), [east, back]], [], { stop: "lid", density: 4 });
  b.lamp(S.sky, [X, top - 0.05, z], [5, 0, 0], [0, 0, 4], 13, [0.9, 0.95, 1], false);
  for (let i = 1; i < n; i++) {
    const [ox, oz] = at(i), [ix, iz] = at(i, r - 0.5), dx = (iz - oz) * 0.05, dz = (ox - ix) * 0.05;
    b.face(S.timber, [[ox + dx, 11.4, oz + dz], [ix + dx, 11.8, iz + dz], [ix + dx, top, iz + dz], [ox + dx, top, oz + dz]]);
    b.face(S.timber, [[ix - dx, 11.8, iz - dz], [ox - dx, 11.4, oz - dz], [ox - dx, top, oz - dz], [ix - dx, top, iz - dz]]);
  }
  for (const [x, dz, y, high] of [[-1.9, -1.4, 4.4, 1.9], [0.2, -2.7, 5.6, 1.9], [1.9, -1.2, 3.9, 1.9], [-0.6, -0.1, 7.4, 1.6], [2.4, 0.3, 8.2, 1.6]]) lantern(b, S.amberLamp, X + x, y, z + dz, high, top);
  // The host's stand, where cards are read.
  const desk = new Piece(b, X, Y, 461.35);
  desk.box(S.wainscot, -0.62, 0.62, 0, 1.02, -0.28, 0.28).box(S.quartz, -0.68, 0.68, 1.02, 1.07, -0.34, 0.34);
  desk.box(S.base, -0.2, 0.06, 1.07, 1.1, -0.1, 0.14).box(S.screen, -0.24, 0.1, 1.14, 1.4, 0.05, 0.08).box(S.base, 0.3, 0.42, 1.07, 1.2, -0.26, -0.14);
  desk.block(-0.68, 0.68, -0.34, 0.34);
  plate(b, "z", 461.07, -1, X, Y + 0.66, ["WELCOME"], 0.95, 0.24, { ink: "#f3e6c4" }, 180);
}

function passage(b: Builder) {
  const { w, e, s } = PASS, n = DRUM.back;
  b.floor(S.marl, w, e, n, s, Y);
  b.ceiling(S.soffit, w, e, n, s, Y + 2.75);
  b.wall(S.panel, "x", w, 1, n, s, Y, Y + 2.75);
  b.wall(S.panel, "x", e, -1, n, s, Y, Y + 2.75);
  // Glass beside and above the two pairs of doors.
  const z = 464.45;
  const cuts = [w, ...hostDoors.flatMap((x) => [x - 0.95, x + 0.95]), e];
  for (let i = 0; i < cuts.length; i += 2) glazing(b, { frame: S.bronze, glass: S.glass, axis: "z", at: z, from: cuts[i], to: cuts[i + 1], low: Y, high: Y + 2.35, size: 0.05 });
  glazing(b, { frame: S.bronze, glass: S.glass, axis: "z", at: z, from: w, to: e, low: Y + 2.35, high: Y + 2.75, size: 0.06 });
  for (const x of [501.2, 504]) light(b, x, Y + 2.75, 465.4, 1.3);
}
export const hostDoors = [501.3, 503.95] as const;

export function* lobby(b: Builder) {
  b.enter("lobby", [HALL_W, HALL_E, Y, TOP, HALL_N, HALL_S], [X, Y + 1.5, 454.5]);
  hall(b);
  yield;
  vestibule(b);
  yield;
  grabAndGo(b);
  downstairs(b);
  yield;
  b.enter("rotunda", [X - DRUM.r, X + DRUM.r, Y, DRUM.top, DRUM.z - DRUM.r, DRUM.back], [X, Y + 1.5, 460.2]);
  rotunda(b);
  passage(b);
}
