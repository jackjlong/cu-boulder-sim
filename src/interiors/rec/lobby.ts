import type { Builder, Flat, Hole } from "../build.ts";
import type { P3 } from "../collider.ts";
import { downlight, flight, pane, Piece, plant, roundTable, strip } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { S, lettering } from "../../leeds/interior/plan.ts";
import { diffuser, exitSign, framed, pinboard, plate, shutDoor, skirting } from "../../leeds/interior/common.ts";
import { bars, beside, hangingSign, ribbon, shelf, slotChair, spinner, tower, treadmill, window } from "./fittings.ts";
import { ARCADE, at, BACK, BAYS, C, curve, DESK, deskLine, DOOR, EAST, F, GATES, HALL, L1, L3, LIP, LOWER, POOLSIDE, R, SKY, SPINE, STAIR, STRIP, TOP, WELL } from "./plan.ts";

const back = (line: readonly Flat[]): Flat[] => line.map(([x, z]) => [x, -z]);
/** A floor or ceiling of any outline, given as x and z. */
export const ground = (b: Builder, skin: Skin, y: number, outline: readonly Flat[], holes: readonly (readonly Flat[])[] = []) =>
  b.panel(skin, [0, y, 0], [1, 0, 0], [0, 0, -1], back(outline), holes.map(back), { stop: "floor" });
export const lid = (b: Builder, skin: Skin, y: number, outline: readonly Flat[], holes: readonly (readonly Flat[])[] = []) =>
  b.panel(skin, [0, y, 0], [1, 0, 0], [0, 0, 1], outline, holes, { stop: "lid", density: 5 });
const inside = (ring: readonly Flat[], x: number, z: number) => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, c] = [ring[j], ring[i]];
    if (a[1] > z !== c[1] > z && x < a[0] + ((c[0] - a[0]) * (z - a[1])) / (c[1] - a[1])) odd = !odd;
  }
  return odd;
};
export const spot = (b: Builder, x: number, y: number, z: number, power = 1.1) => downlight(b, S.bulb, S.frameWhite, x, y, z, power, 0.085);

/** The way in: five glass doors under a flat arch, and the stone throat behind them. */
export function throat(b: Builder) {
  const { x, z, half, leaf, spring, top } = DOOR;
  const [w, e] = [104.2, 109.2];
  b.enter("entry", [w, e, F, C, STRIP.s, z], [x, F + 1.6, -100]);
  b.floor(R.clay, w, e, STRIP.s, z - 0.02, F);
  b.box(S.mat, x - 2.1, x + 2.1, F, F + 0.012, -101.4, -98.6, { skip: "d" });
  b.ceiling(R.white, w, e, STRIP.s, z, C);
  b.wall(R.white, "x", w, 1, STRIP.s, z, F, C);
  b.wall(R.white, "x", e, -1, STRIP.s, z, F, C);
  // The arch: a flat curve over the leaves, in the size of the outside model.
  const n = 14;
  const arch = Array.from({ length: n + 1 }, (_, i): Flat => {
    const u = -half + (2 * half * i) / n;
    return [u, spring + (top - spring) * (1 - (u / half) ** 2)];
  });
  const ring: Flat[] = [[-half, 0], [half, 0], ...[...arch].reverse()];
  b.panel(R.white, [x, F, z - 0.05], [-1, 0, 0], [0, 1, 0], [[x - e, 0], [x - w, 0], [x - w, C - F], [x - e, C - F]], [ring], { stop: "wall" });
  for (let i = 1; i <= n; i++) {
    const [p, q] = [arch[i - 1], arch[i]];
    const c = (u: Flat, y: number, d: number): P3 => [x + u[0], F + y, z + d];
    // Black head frame, and clear glass from the transom up to it.
    b.face(S.frameBlack, [c(p, p[1] - 0.07, 0.05), c(q, q[1] - 0.07, 0.05), c(q, q[1], 0.05), c(p, p[1], 0.05)]);
    b.face(S.frameBlack, [c(q, q[1] - 0.07, -0.05), c(p, p[1] - 0.07, -0.05), c(p, p[1], -0.05), c(q, q[1], -0.05)]);
    b.face(S.frameBlack, [c(p, p[1] - 0.07, -0.05), c(q, q[1] - 0.07, -0.05), c(q, q[1] - 0.07, 0.05), c(p, p[1] - 0.07, 0.05)]);
    b.face(S.glass, [c(p, leaf + 0.1, 0), c(q, leaf + 0.1, 0), c(q, q[1] - 0.05, 0), c(p, p[1] - 0.05, 0)], "glass");
  }
  b.box(S.frameBlack, x - half, x + half, F + leaf + 0.02, F + leaf + 0.13, z - 0.06, z + 0.06);
  b.shapes.box("wall", x - half, x + half, F + leaf + 0.02, F + top, z - 0.05, z + 0.05);
  for (let i = 0; i <= 5; i++) {
    const u = x - half + (i * 2 * half) / 5;
    const head = arch[Math.round((i / 5) * n)][1];
    b.box(S.frameBlack, u - 0.03, u + 0.03, F, F + head - 0.05, z - 0.05, z + 0.05);
    if (i === 0 || i === 5) b.shapes.box("wall", u - 0.06, u + 0.06, F, F + spring, z - 0.05, z + 0.05);
  }
  // Ground to stand on under the leaves and out to the plaza. The outside model draws it.
  b.shapes.face("floor", [[w, F, z - 0.02], [e, F, z - 0.02], [e, F, -96.9], [w, F, -96.9]]);
  for (const s of [-1, 1]) b.shapes.box("wall", x + s * half, x + s * (half + 0.45), F, F + spring, z, -97.72);
  exitSign(b, x, F + 3.1, STRIP.s - 0.02, "z");
  for (const s of [-1.2, 1.2]) spot(b, x + s, C, -100, 1.5);
}

/** Tables along the arcade windows, with the five drum shades of the photo. */
export function arcade(b: Builder) {
  const { w, e, n, s } = STRIP;
  b.enter("arcade", [w, e, F, C, n, s], [95, F + 1.5, -103.6]);
  const split = -103.3;
  b.floor(R.clay, w, e, split, s, F);
  b.floor(R.cream, w, e, n, split, F);
  b.ceiling(R.tile, w, e, n, s, C);
  const holes = ARCADE.map((x) => window(b, { axis: "z", inner: s, outer: -101.09, middle: x, wide: 1.95, low: F + 0.35, high: F + 2.7, bar: F + 2.1 }));
  b.wall(R.white, "z", s, -1, w, e, F, C, holes);
  b.wall(R.white, "x", w, 1, n, s, F, C, [window(b, { axis: "x", inner: w, outer: 87.05, middle: -104.1, wide: 2.4, low: F + 0.5, high: F + 2.8, cuts: 2, bar: F + 2.1 })]);
  // North side: a glazed meeting room at the west end, then wood panels (photo). What stands behind them is not known.
  b.wall(R.white, "z", n, 1, w, e, F, C);
  b.box(S.brightPane, 88, 93.4, F + 0.1, F + 2.75, n, n + 0.03);
  for (const x of [88, 89.8, 91.6, 93.4]) b.box(S.frameBlack, x - 0.03, x + 0.03, F, F + 2.8, n, n + 0.06);
  b.box(S.frameBlack, 88, 93.4, F + 2.75, F + 2.82, n, n + 0.06);
  shutDoor(b, "z", n, 1, 94.4, F, "LOBBY CONFERENCE", { skin: R.ply, lite: true });
  b.box(R.panel, 95.6, 101.9, F + 0.12, F + 3, n, n + 0.07);
  for (const [axis, line, face, from, to] of [["z", s, -1, w, e], ["z", n, 1, 95, e], ["x", w, 1, n, s]] as const) skirting(b, axis, line, face, from, to, F, R.clay, 0.13);
  ARCADE.forEach((x, i) => {
    const p = new Piece(b, x, F, -103);
    p.drum(R.shade, 0, 0, 2.5, 2.86, 0.62, 40).drum(S.steel, 0, 0, 2.86, 3.5, 0.008, 6);
    b.lamp(S.bulb, [x, F + 2.48, -103], [0.9, 0, 0], [0, 0, 0.9], 1.7, [1, 0.9, 0.7], false);
    b.lamp(S.bulb, [x, F + 2.88, -103], [0, 0, 0.9], [0.9, 0, 0], 0.8, [1, 0.9, 0.7], false);
    if (i === 0) return;
    roundTable(p, S.white, S.steel, 0.46, 0.74);
    for (const side of [1, -1]) slotChair(new Piece(b, x + side * 0.74, F, -103 + 0.05 * side, side > 0 ? Math.PI / 2 : -Math.PI / 2));
  });
  // Low chairs at the west window.
  for (const [x, z, yaw] of [[88.4, -104.9, -2.4], [88.5, -102.7, -0.7]] as const) {
    const p = new Piece(b, x, F, z, yaw);
    p.sheet(R.rust, [[-0.32, 0.4], [-0.05, 0.36], [0.2, 0.4], [0.33, 0.62], [0.42, 0.95]].map(([d, y], i): P3[] => [-1, -0.5, 0, 0.5, 1].map((k) => [k * (0.34 - i * 0.02), y + 0.1 * k * k * (i < 3 ? 1 : 0.4), d - 0.12 * k * k])), 0.04);
    p.tube(S.steel, [[-0.26, 0.36, -0.2], [-0.3, 0.012, -0.28], [-0.3, 0.012, 0.3], [-0.2, 0.38, 0.15]], 0.01, 5).tube(S.steel, [[0.26, 0.36, -0.2], [0.3, 0.012, -0.28], [0.3, 0.012, 0.3], [0.2, 0.38, 0.15]], 0.01, 5);
    p.block(-0.32, 0.32, -0.34, 0.36);
  }
}

function desk(b: Builder) {
  // Photo: a bamboo front on a curve, a steel foot, dark stone on top. The south end is lower, for sales.
  const front = deskLine(DESK.r), inner = deskLine(DESK.r - 0.72), over = deskLine(DESK.r + 0.05);
  const step = 9;
  for (const [from, to, high] of [[0, step, 0.79], [step, front.length - 1, 1.07]] as const) {
    const cut = (line: readonly Flat[]) => line.slice(from, to + 1);
    ribbon(b, R.bamboo, cut(front), F + 0.18, F + high - 0.05);
    ribbon(b, R.black, cut(beside(front, 0.09)), F, F + 0.09);
    ribbon(b, S.steel, cut(deskLine(DESK.r - 0.015)), F + 0.08, F + 0.19);
    ribbon(b, S.cabinet, cut(inner), F, F + high - 0.05);
    ribbon(b, R.counter, cut(over), F + high - 0.055, F + high);
    shelf(b, R.counter, cut(over), cut(inner), F + high, true);
    for (const i of [from, to]) b.face(R.counter, [[over[i][0], F, over[i][1]], [inner[i][0], F, inner[i][1]], [inner[i][0], F + high, inner[i][1]], [over[i][0], F + high, over[i][1]]]);
    for (const i of [from, to]) b.face(R.counter, [[inner[i][0], F, inner[i][1]], [over[i][0], F, over[i][1]], [over[i][0], F + high, over[i][1]], [inner[i][0], F + high, inner[i][1]]]);
  }
  const [first, last] = [front[0], front[front.length - 1]];
  b.shapes.fence("block", [[BACK.x, F, BACK.s], [first[0], F, BACK.s], ...at(over, F), [BACK.x, F, BACK.n]], 1.6);
  // Low gates close the staff side at both ends.
  for (const [x, z, end] of [[first[0], first[1], BACK.s], [last[0], last[1], BACK.n]] as const) {
    const [p, q]: P3[] = [[BACK.x, F, end], [x, F, z]];
    b.face(R.bamboo, [p, q, [q[0], F + 0.95, q[2]], [p[0], F + 0.95, p[2]]]);
    b.face(R.bamboo, [q, p, [p[0], F + 0.95, p[2]], [q[0], F + 0.95, q[2]]]);
  }
  b.floor(R.black, BACK.x, DESK.x + DESK.r - 0.8, BACK.n + 0.7, -104.6, F + 0.006);
  // Screens, readers and a card stand.
  const radial = (a: number, r: number) => {
    const t = (a * Math.PI) / 180;
    return new Piece(b, DESK.x + r * Math.cos(t), F, DESK.z + r * Math.sin(t), -t - Math.PI / 2 + Math.PI);
  };
  for (const [a, high] of [[58, 0.79], [44, 0.79], [14, 1.07], [-12, 1.07], [-38, 1.07]] as const) {
    const p = radial(a, DESK.r - 0.42);
    p.box(R.machine, -0.28, 0.28, high + 0.1, high + 0.44, -0.02, 0.02).box(R.machine, -0.1, 0.1, high, high + 0.012, -0.09, 0.09).tube(R.machine, [[0, high, 0], [0, high + 0.2, 0]], 0.018);
  }
  for (const [a, high] of [[51, 0.79], [2, 1.07], [-26, 1.07]] as const) radial(a, DESK.r - 0.14).box(S.white, -0.09, 0.09, high + 0.12, high + 0.36, -0.01, 0.01).tube(S.steel, [[0, high, 0], [0, high + 0.14, 0]], 0.02);
  for (const [z, wide] of [[-106, 1.7], [-110.2, 2.4]] as const) {
    b.box(S.cabinet, BACK.x, BACK.x + 0.55, F, F + 0.84, z - wide / 2, z + wide / 2);
    b.box(R.counter, BACK.x, BACK.x + 0.6, F + 0.84, F + 0.88, z - wide / 2 - 0.03, z + wide / 2 + 0.03);
  }
  // Black canopy with the yellow edge, over desk and staff.
  const edge = deskLine(5.9, 70, -62, 30);
  const low = F + 2.95;
  lid(b, R.black, low, [...edge, [BACK.x, BACK.n], [BACK.x, BACK.s]]);
  ribbon(b, R.gold, edge, low, C);
  for (const [a, r] of [[50, 4.6], [28, 4.9], [6, 5], [-16, 4.9], [-38, 4.7], [20, 2.6], [-14, 2.6]] as const) {
    const t = (a * Math.PI) / 180;
    spot(b, DESK.x + r * Math.cos(t), low, DESK.z + r * Math.sin(t), 1.5);
  }
  [..."REC SERVICES"].forEach((letter, i) => {
    if (letter === " ") return;
    const t = ((44 - i * 4.1) * Math.PI) / 180, [c, s] = [Math.cos(t), Math.sin(t)];
    b.picture(S.ink, [DESK.x + 5.93 * c, F + 3.22, DESK.z + 5.93 * s], [0.4 * s, 0, -0.4 * c], [0, 0.44, 0], 120, lettering([letter], { size: 0.86, weight: 700, ink: "#ffffff" }));
  });
  for (const [text, a] of [["SALES", 50], ["ACCESS", -20]] as const) {
    const t = (a * Math.PI) / 180, [x, z] = [DESK.x + 4.9 * Math.cos(t), DESK.z + 4.9 * Math.sin(t)];
    b.picture(S.ink, [x, F + 2.35, z], [0.75 * Math.sin(t), 0, -0.75 * Math.cos(t)], [0, 0.3, 0], 170, lettering([text], { back: "#f4f3ef", ink: "#2b2a2b", size: 0.6 }));
    b.box(S.steel, x - 0.004, x + 0.004, F + 2.5, low, z - 0.004, z + 0.004);
  }
}

/** Waist-high steel gates with glass wings. They stand open here. */
function gates(b: Builder) {
  for (const x of [111.5, 112.7, 113.65]) {
    for (const d of [-0.62, 0.62]) new Piece(b, x, F, GATES + d).drum(S.steel, 0, 0, 0, 0.98, 0.075, 18);
    b.box(S.steel, x - 0.1, x + 0.1, F + 0.94, F + 1.0, GATES - 0.7, GATES + 0.7);
    b.box(R.black, x - 0.07, x + 0.07, F + 1.0, F + 1.012, GATES - 0.6, GATES + 0.6);
    b.box(S.exit, x - 0.03, x + 0.03, F + 1.012, F + 1.016, GATES + 0.46, GATES + 0.54);
    pane(b, S.glass, "x", x, GATES - 0.5, GATES + 0.5, F + 0.12, F + 0.9, false);
    b.shapes.box("block", x - 0.1, x + 0.1, F, F + 1.5, GATES - 0.7, GATES + 0.7);
  }
  pane(b, S.glass, "z", GATES, 113.75, HALL.e - 0.02, F + 0.08, F + 1.05, false);
  b.box(S.steel, 113.7, HALL.e, F + 1.05, F + 1.09, GATES - 0.02, GATES + 0.02);
  b.shapes.box("block", 113.7, HALL.e, F, F + 1.5, GATES - 0.04, GATES + 0.04);
}

/** Lobby and the main hall: desk, gates, the round opening, the window bays and the cardio floor. */
export function hall(b: Builder) {
  const { w, e, n, s } = HALL;
  b.enter("hall", [BACK.x, e, F, C, n, STRIP.s], [111.4, F + 1.6, -112]);
  // Bands of brown and cream tile run across the lobby and up the window side (photo).
  const skins = [R.clay, R.cream];
  b.floor(skins[0], STRIP.e, EAST, BACK.s, STRIP.s, F);
  b.floor(skins[1], BACK.x, EAST, -105.4, BACK.s, F);
  b.floor(skins[0], BACK.x, EAST, s, -105.4, F);
  const rows = [s, -108.2, -110.7, -111.2, -112.6, STAIR.top];
  for (let i = 1; i < rows.length; i++) b.floor(skins[i % 2], i === rows.length - 1 ? 101 : BACK.x, e, rows[i], rows[i - 1], F, i === rows.length - 1 ? [[[101, BACK.n + 0.01], [BACK.x, BACK.n + 0.01], [BACK.x, -112.59], [101, -112.59]]] : []);
  for (let z = STAIR.top, i = 1; z > n + 0.01; z -= 3.06, i++) b.floor(skins[i % 2], 112.72, e, Math.max(n, z - 3.06), z, F);
  const well: Flat[] = [...WELL, [112.6, STAIR.top + 1e-3]];
  // The opening starts right at the stair's top edge.
  ground(b, R.plank, F, [[101, STAIR.top], [WELL[0][0], STAIR.top], ...WELL.slice(1), [112.6, STAIR.top], [112.72, STAIR.top], [112.72, n], [101, n]]);
  b.floor(R.rubber, w, 101, n, -116.4, F);
  b.floor(R.rubber, 92.4, 101, -116.4, BACK.n, F);

  // Walls round the lobby.
  for (const [x0, x1] of [[STRIP.e, 104.2], [109.2, 110.7]]) b.wall(R.white, "z", STRIP.s, -1, x0, x1, F, C);
  b.wall(R.white, "x", 110.7, 1, STRIP.s, -99, F, C);
  b.wall(R.white, "z", -99, -1, 110.7, EAST, F, C, [window(b, { axis: "z", inner: -99, outer: -98.19, middle: 112.35, wide: 2.15, low: F + 0.35, high: F + 2.85, bar: F + 2.2 })]);
  b.floor(R.clay, 110.7, EAST, STRIP.s, -99, F);
  b.ceiling(R.tile, 110.7, EAST, STRIP.s, -99, C);
  b.wall(R.white, "x", EAST, -1, s, -99, F, C, [-101.19, -104.39].map((z) => window(b, { axis: "x", inner: EAST, outer: 114, middle: z, wide: 1.4, low: F + 0.4, high: F + 2.9, bar: F + 2.2, cuts: 0 })));
  b.wall(R.white, "z", s, -1, EAST, e, F, C);
  // Behind the desk: old barn boards (photo, 2022), cut by a staff door.
  b.wall(R.barn, "x", BACK.x, 1, BACK.n, BACK.s, F, C);
  shutDoor(b, "x", BACK.x, 1, -112.2, F, undefined, { skin: R.ply });
  b.picture(S.ink, [BACK.x + 0.02, F + 1.95, -108.1], [0, 0, -3], [0, 0.95, 0], 170, (ctx, wide, high) => {
    const line = (text: string, y: number, px: number, ink = "#eceae4") => {
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 ${px}px Helvetica, Arial, sans-serif`;
      ctx.fillText(text, wide / 2, y * high, wide * 0.96);
    };
    line("welcome to the", 0.18, high * 0.2);
    line("CU REC CENTER", 0.52, high * 0.36);
    line("A SERVICE OF CU STUDENT GOVERNMENT", 0.84, high * 0.13);
    ctx.fillStyle = "#c99a2e";
    for (const x of [0.02, 0.76]) ctx.fillRect(x * wide, high * 0.17, wide * 0.22, high * 0.02);
  });
  b.box(R.machine, BACK.x, BACK.x + 0.05, F + 1.5, F + 2.2, -106.4, -105.2);
  b.box(S.screen, BACK.x + 0.05, BACK.x + 0.053, F + 1.53, F + 2.17, -106.37, -105.23);
  b.wall(R.white, "z", BACK.s, 1, STRIP.e, BACK.x, F, C);
  pinboard(b, "z", BACK.s, 1, 103.95, F + 1.55, 1.7, 1.1, 3);
  b.wall(R.white, "x", STRIP.e, -1, STRIP.n, BACK.s, F, C);
  b.wall(R.white, "z", BACK.n, -1, 92.4, BACK.x, F, C);
  b.wall(R.white, "x", 92.4, 1, -116.4, BACK.n, F, C);
  b.wall(R.white, "z", -116.4, -1, w, 92.4, F, C);
  framed(b, "z", BACK.n, -1, 98.5, F + 1.7, 2.6, 1.3, 1, S.frameBlack);

  // The window side: deep bays between wood piers up to 2.9 m, white above (photo). The windows are the outside model's.
  const holes = BAYS.map((z) => window(b, { axis: "x", inner: e, outer: 116.1, middle: z, wide: 2.6, low: -3.6, high: -1.2, bar: -1.9 }));
  b.wall(R.white, "x", e, -1, n, s, F, C, holes);
  for (let i = 0; i <= BAYS.length; i++) {
    const north = i === BAYS.length ? n : BAYS[i] + 1.32;
    const south = i === 0 ? s : BAYS[i - 1] - 1.32;
    b.box(R.panel, e - 0.55, e, F, F + 2.9, north, south, { skip: "de", stop: "wall" });
    b.box(R.white, e - 0.55, e, F + 2.9, C, north, south, { skip: "ude" });
  }
  b.wall(R.white, "x", w, 1, n, -116.4, F, C, POOLSIDE.map((z) => window(b, { axis: "x", inner: w, outer: 87.2, middle: z, wide: 1.9, low: -3.95, high: -1.45, bar: -2.1 })));
  b.wall(R.white, "z", n, 1, w, e, F, C, [[SPINE.w, SPINE.e, F, SPINE.top]]);
  // The mirrored studio wall and its door (photo), then the orange drum. Its outline is a guess.
  for (let x = 88.4; x < 102; x += 2.3) b.box(R.mirror, x, x + 2.24, F + 0.45, F + 2.5, n, n + 0.02);
  shutDoor(b, "z", n, 1, 102.95, F, "MIND BODY STUDIO", { skin: R.ply, lite: true });
  const drum = curve([[104.4, n], [104.7, -132.3], [106.4, -130.3], [108.7, -130], [110.5, -131.6], [111, n]], 7);
  ribbon(b, R.orange, drum, F, C);
  b.shapes.fence("wall", at(drum, F), C - F);

  // The stair, its opening and its railings.
  const { x, wide, top, steps, run } = STAIR, rise = (F - L1) / steps, foot = top - (steps - 1) * run;
  flight(b, { foot: [x, L1, foot], way: "s", wide, steps, rise, run, tread: S.step, riser: R.black, nose: S.edge, body: R.white });
  ribbon(b, R.white, WELL, LOWER.top, F);
  ribbon(b, R.white, [[112.6, WELL[WELL.length - 1][1]], [112.6, top]], LOWER.top, F);
  b.box(R.white, WELL[0][0], x - wide / 2, LOWER.top, F - 0.001, top, top + 0.02);
  bars(b, [[x - wide / 2, F, top], [WELL[0][0], F, top], ...at(WELL.slice(1), F), [112.6, F, top]]);
  const side = x - wide / 2;
  bars(b, [[side, F, top], [side, L1, foot]], 1.2, { skin: S.steel, high: 0.9, side: -1 });
  b.shapes.fence("block", [[112.6, F, top], [112.6, L1, foot]], 1.6);
  for (const u of [side, 112.6]) b.shapes.face("wall", [[u, L1, foot], [u, L1, top], [u, F - 0.12, top]]);
  // Steel columns: one stands through the opening, the rest hold its edge.
  new Piece(b, 109.45, L1, -117.2).drum(R.column, 0, 0, 0, L3 - L1, 0.31, 32).block(-0.3, 0.3, -0.3, 0.3);
  for (const [cx, cz] of [[102.6, -117.6], [102.6, -127], [94.6, -121.6], [94.6, -129.6]]) new Piece(b, cx, F, cz).drum(R.column, 0, 0, 0, C - F, 0.26, 28).block(-0.25, 0.25, -0.25, 0.25);

  // Ceiling, with the opening cut from its east side, and the white band that lines it.
  lid(b, R.tile, C, [[STRIP.e, STRIP.s], [EAST, STRIP.s], [EAST, s], [BACK.x, s], [BACK.x, BACK.s], [STRIP.e, BACK.s]]);
  lid(b, R.tile, C, [[BACK.x, s], ...SKY.length ? ([[e, s], ...SKY, [e, n]] as Flat[]) : [], [101, n], [101, BACK.n], [BACK.x, BACK.n]]);
  b.ceiling(R.tile, w, 101, n, -116.4, C);
  b.ceiling(R.tile, 92.4, 101, -116.4, BACK.n, C);
  const near = beside(SKY, 0.24)[20], far = beside(SKY, -0.24)[20];
  const away = Math.hypot(near[0] - 113, near[1] + 119) > Math.hypot(far[0] - 113, far[1] + 119) ? 0.24 : -0.24;
  const rim = beside(SKY, away);
  ribbon(b, R.band, SKY, LIP, L3 + 0.12);
  ribbon(b, R.band, rim, LIP, C);
  shelf(b, R.band, SKY, rim, LIP, false);

  const open = [...SKY] as Flat[];
  for (let lx = 89.5; lx < e; lx += 2.6)
    for (let lz = -134; lz < -106.8; lz += 2.7) {
      if (inside([...open, [e + 1, -130.2], [e + 1, -109.3]], lx, lz) || (lx < BACK.x + 6 && lz > BACK.n) || (lx < 92.6 && lz > -116.6) || (Math.hypot(lx - DESK.x, lz - DESK.z) < 6.4) || (lx > 104 && lx < 111.2 && lz < -129.6)) continue;
      if (lx < 101) strip(b, S.tube, lx, C, lz, 1.4, "x", 1.7);
      else spot(b, lx, C, lz, 1.7);
    }
  for (const [lx, lz] of [[104, -102.8], [106.7, -102.8], [110.6, -102.6], [112.6, -105], [111.8, -100.3], [112.6, -102.4]]) spot(b, lx, C, lz, 1.6);
  diffuser(b, 109, C, -102.6);
  desk(b);
  gates(b);
  b.box(S.mat, 110.6, 112.6, F, F + 0.01, -107, -105.2, { skip: "d" });
  hangingSign(b, 107.6, -113.2, C, ["◄ MIND BODY STUDIO   ▼ LOCKER ROOMS", "◄ WEIGHTS / FITNESS   ▼ NATATORIUM", "► CLIMBING   ► UPPER GYM"], ["▲ REC SERVICES", "▲ MAIN ENTRANCE"]);
  // Cardio floor: rows of machines that look out over the pool or toward the stair (photo). Numbers and places are guesses.
  for (let i = 0; i < 7; i++) treadmill(new Piece(b, 90.6, F, -133.6 + i * 1.35, Math.PI / 2));
  for (let i = 0; i < 6; i++) spinner(new Piece(b, 97.4, F, -132.6 + i * 1.5, -Math.PI / 2 + 0.15));
  for (let i = 0; i < 4; i++) treadmill(new Piece(b, 98.2, F, -121.4 + i * 1.5, -Math.PI / 2));
  plant(new Piece(b, 102.05, F, -115), S.leaf, R.machine, S.soil, 1.6, 0.45, 0.5, 4);
  new Piece(b, 102.05, F, -115).block(-0.25, 0.25, -0.25, 0.25);
}

/** What the opening shows overhead: the edge of the upper floor, its machines, and the upper windows. */
export function upper(b: Builder) {
  const [w, e, n, s] = [99, HALL.e, -133, -107.4];
  b.enter("upper", [w, e, L3, TOP, n, s], [112, 1.6, -119]);
  ground(b, R.rubber, L3, [[w, s], [e, s], ...SKY, [e, n], [w, n]]);
  b.ceiling(R.tile, w, e, n, s, TOP);
  b.wall(R.white, "x", w, 1, n, s, L3, TOP);
  b.wall(R.white, "z", n, 1, w, e, L3, TOP);
  b.wall(R.white, "z", s, -1, w, e, L3, TOP);
  const holes: Hole[] = BAYS.slice(0, 6).map((z) => window(b, { axis: "x", inner: e, outer: 116.1, middle: z, wide: 2.6, low: 1.0, high: 3.2 }));
  b.wall(R.white, "x", e, -1, n, s, C, TOP, holes);
  const rail = SKY.filter(([, z], i) => i > 8 && z < -111 && z > -129);
  bars(b, at(rail, L3 + 0.1));
  for (let i = 0; i < 4; i++) treadmill(new Piece(b, 104.4 + i * 0.75, L3, -114.4 - i * 2.7, -Math.PI / 2 - 0.25));
  for (let lx = 100.5; lx < e; lx += 2.4) for (let lz = -132; lz < s; lz += 2.4) spot(b, lx, TOP, lz, 1.9);
  for (let lz = -130.8; lz < s; lz += 2.4) for (const lx of [109.3, 114.1]) b.box(S.grille, lx - 0.3, lx + 0.3, TOP - 0.006, TOP, lz - 0.15, lz + 0.15, { skip: "u" });
}

/** The foot of the stair: weights in front of a yellow wall (photo), with shut doors to the rest of the lower floor. */
export function lower(b: Builder) {
  const { w, e, n, s, top } = LOWER;
  b.enter("lower", [w, e, L1, top, n, s], [106, L1 + 1.6, -122]);
  b.floor(R.plank, w, e, n, s, L1);
  lid(b, R.tile, top, [[w, s], [WELL[0][0], s], [WELL[0][0], STAIR.top], ...WELL.slice(1), [112.6, STAIR.top], [112.6, s], [e, s], [e, n], [w, n]]);
  b.box(R.white, WELL[0][0], 112.6, top, F - 0.01, s - 0.02, s);
  b.ceiling(R.white, WELL[0][0], 112.6, STAIR.top, s, top);
  b.wall(R.gold, "z", n, 1, w, e, L1, top);
  b.wall(R.white, "z", s, -1, w, e, L1, top);
  b.wall(R.white, "x", w, 1, n, s, L1, top);
  b.wall(R.white, "x", e, -1, n, s, L1, top);
  shutDoor(b, "x", w, 1, -117, L1, "LOCKER ROOMS", { skin: R.ply, lite: "narrow" });
  shutDoor(b, "x", w, 1, -122, L1, "NATATORIUM", { skin: R.ply, lite: true });
  shutDoor(b, "z", n, 1, 111.4, L1, "ICE ARENA", { skin: R.ply, lite: true });
  plate(b, "x", w, 1, -119.5, L1 + 2.4, ["LOCKER ROOMS  ·  POOLS"], 2.8, 0.3, { back: "#2b2a2b" });
  for (let i = 0; i < 4; i++) tower(new Piece(b, 103.2 + i * 1.75, L1, -129.9));
  for (const [x, z] of [[103, -115.6], [103, -119.5], [103, -123.4], [103, -127.4], [106.4, -129.2], [110, -129.2], [112.9, -128.6], [106.6, -114.6]]) spot(b, x, top, z, 2);
}
