import { drawBuffalo } from "../../stadium/art.ts";
import type { Builder } from "../../interiors/build.ts";
import type { P3 } from "../../interiors/collider.ts";
import { glazing, lounger, Piece, plant, roundTable, chair, table } from "../../interiors/parts.ts";
import { exitSign, framed, light, led, plate, shutDoor, skirting } from "./common.ts";
import { AXIS, CEILING, L2, lettering, S } from "./plan.ts";

// The entry hall of the Koelbel Building, solved from the 2025 photo that looks north from just inside the doors.

/** Inner faces: the glass walls, the south wall, the piers and the edge of the atrium. */
export const HALL_W = AXIS - 2.5;
export const HALL_E = AXIS + 2.5;
const SOUTH = 371.05;
const PIER_S = 364.4;
const PIER_N = 363.1;
const TOP = L2 + CEILING;
/** The clear opening of the south doors, from the outside model. */
export const SOUTH_DOOR = { z: 371.27, half: 0.95, high: 2 };

/** Gold lines on the entry mat: the front of the building. */
function buildingMat(ctx: CanvasRenderingContext2D, wide: number, high: number) {
  ctx.fillStyle = "#131315";
  ctx.fillRect(0, 0, wide, high);
  ctx.strokeStyle = ctx.fillStyle = "#c8a24a";
  // The drawing is 2.4 m wide on a 3.5 m mat, and the top of its dome lies 1.6 m from the north edge.
  const u = (wide * 2.41) / 3.5 / 84;
  ctx.translate(wide / 2 - 50 * u, 0);
  ctx.lineWidth = u * 0.8;
  const y = high * 0.483;
  const path = (points: number[][], fill = false) => {
    ctx.beginPath();
    points.forEach(([px, py], i) => (i ? ctx.lineTo(px * u, y - py * u) : ctx.moveTo(px * u, y - py * u)));
    ctx.closePath();
    if (fill) ctx.fill();
    else ctx.stroke();
  };
  const half = (points: number[][], fill = false) => {
    path(points, fill);
    path(points.map(([px, py]) => [100 - px, py]), fill);
  };
  half([[8, 0], [8, 17], [24, 17], [24, 0]]);
  half([[24, 0], [24, 19], [38, 19], [38, 0]]);
  half([[6, 17], [12, 22], [24, 22], [24, 17]], true);
  half([[22, 19], [28, 25], [38, 25], [39, 19]], true);
  for (const x of [11, 17.5]) for (const h of [3, 10.5]) half([[x, h], [x, h + 3.4], [x + 3.8, h + 3.4], [x + 3.8, h]], true);
  for (const x of [26.5, 32.3]) for (const h of [3, 11.5]) half([[x, h], [x, h + 3.8], [x + 3.8, h + 3.8], [x + 3.8, h]], true);
  path([[38, 0], [38, 18], [62, 18], [62, 0]]);
  ctx.beginPath();
  ctx.arc(50 * u, y - 24 * u, 7 * u, Math.PI, 0);
  ctx.fill();
  path([[42, 18], [42, 23], [58, 23], [58, 18]], true);
  ctx.beginPath();
  ctx.arc(50 * u, y - 12 * u, 3 * u, Math.PI, 0);
  ctx.fill();
  for (const x of [41.5, 46, 53.2, 57.5]) path([[x, 0], [x, 8], [x + 1, 8], [x + 1, 0]], true);
  path([[46.8, 0], [46.8, 7], [53.2, 7], [53.2, 0]], true);
}
function wordsMat(ctx: CanvasRenderingContext2D, wide: number, high: number) {
  ctx.fillStyle = "#131315";
  ctx.fillRect(0, 0, wide, high);
  ctx.fillStyle = "#c8a24a";
  const line = (y: number, px: number, words: readonly (readonly [string, number])[]) => {
    const font = (weight: number) => (ctx.font = `${weight} ${px}px Helvetica, Arial, sans-serif`);
    const long = words.map(([word, weight]) => (font(weight), ctx.measureText(word).width));
    let x = (wide - long.reduce((a, c) => a + c, 0)) / 2;
    words.forEach(([word, weight], i) => {
      font(weight);
      ctx.fillText(word, x, y);
      x += long[i];
    });
  };
  ctx.textAlign = "left";
  line(high * 0.68, high * 0.19, [["Leeds ", 700], ["School of Business", 400]]);
  line(high * 0.83, high * 0.085, [["UNIVERSITY OF COLORADO ", 400], ["BOULDER", 700]]);
  // A plain plaque where the school's mark is.
  ctx.lineWidth = high * 0.02;
  ctx.strokeStyle = "#c8a24a";
  ctx.strokeRect(wide * 0.465, high * 0.06, wide * 0.07, high * 0.2);
}
/** Original landscape panels using the existing stadium buffalo. The 2025 suite photos inform the palette and extent. */
function mural(ctx: CanvasRenderingContext2D, wide: number, high: number, graduate: boolean) {
  ctx.fillStyle = graduate ? "#364f67" : "#5b85a6";
  ctx.fillRect(0, 0, wide, high);
  const hill = (color: string, base: number, tall: number, shift: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, high);
    for (let x = 0; x <= wide; x += 4) ctx.lineTo(x, high * base - tall * high * (0.5 + 0.5 * Math.sin((x / wide) * 7 + shift)) * (0.6 + 0.4 * Math.sin((x / wide) * 17 + shift * 2)));
    ctx.lineTo(wide, high);
    ctx.fill();
  };
  hill("#1d4467", 0.72, 0.34, 0.4);
  hill("#3d6c75", 0.84, 0.27, 1.2);
  hill("#17395a", 0.9, 0.3, 2.1);
  if (!graduate) {
    ctx.save();
    ctx.translate(wide * 0.49, high * 0.43);
    drawBuffalo(ctx, wide * 0.48, { body: "#b4613f", mark: "#e4cd96", horn: "#fff6d8", edge: "#e4cd96" });
    ctx.restore();
  }
  ctx.strokeStyle = "#d9d4c2";
  ctx.lineWidth = high * 0.006;
  ctx.beginPath();
  for (let x = 0; x <= wide; x += 4) ctx.lineTo(x, high * 0.7 - 0.34 * high * (0.5 + 0.5 * Math.sin((x / wide) * 7 + 0.4)) * (0.6 + 0.4 * Math.sin((x / wide) * 17 + 0.8)));
  ctx.stroke();
}

export function entryHall(b: Builder) {
  b.enter("hall", [HALL_W, HALL_E, L2, TOP, 360.6, SOUTH], [AXIS, L2 + 1.3, 366.5]);
  const posts = [365.6, 366.75, 367.9, 369.05, 370.2];

  // Floor, two mats, ceiling with a tray of wood slats.
  b.floor(S.stone, HALL_W, HALL_E, PIER_N, SOUTH, L2);
  b.picture(S.ink, [AXIS, L2 + 0.012, 367.1], [3.5, 0, 0], [0, 0, -5.3], 150, buildingMat);
  b.picture(S.ink, [AXIS, L2 + 0.012, 362.6], [5.1, 0, 0], [0, 0, -2.33], 150, wordsMat);
  const tray = { x0: AXIS - 1.65, x1: AXIS + 1.65, z0: 364.25, z1: 370.75 };
  b.ceiling(S.white, HALL_W, HALL_E, PIER_S, SOUTH, TOP, [[[tray.x0, tray.z0], [tray.x1, tray.z0], [tray.x1, tray.z1], [tray.x0, tray.z1]].map(([x, z]) => [x, z === tray.z0 ? PIER_S + 0.02 : z] as const)]);
  const deep = TOP + 0.24;
  b.ceiling(S.slatBack, tray.x0, tray.x1, PIER_S, tray.z1, deep);
  for (const [x, face] of [[tray.x0, 1], [tray.x1, -1]] as const) b.wall(S.white, "x", x, face, PIER_S, tray.z1, TOP, deep, [], { stop: null });
  b.wall(S.white, "z", tray.z1, -1, tray.x0, tray.x1, TOP, deep, [], { stop: null });
  b.wall(S.white, "z", PIER_S + 0.02, 1, tray.x0, tray.x1, TOP, deep, [], { stop: null });
  const strips = [368.3, 367.26, 366.22, 365.2, 364.55, 369.35, 370.35];
  for (let z = PIER_S + 0.07; z < tray.z1 - 0.03; z += 0.105) b.box(S.slat, tray.x0 + 0.01, tray.x1 - 0.01, TOP + 0.035, TOP + 0.13, z, z + 0.046, { skip: "uwe" });
  strips.forEach((z, i) => led(b, AXIS + (i === 0 || i === 2 || i === 4 || i === 6 ? -0.5 : 0.5), TOP + 0.03, z, 1.5, "x", 1));

  // Glass walls with white posts, in front of the suites.
  for (const [x, side] of [[HALL_W, 1], [HALL_E, -1]] as const) {
    glazing(b, { frame: S.frameWhite, glass: S.glass, axis: "x", at: x, from: PIER_S, to: SOUTH, low: L2, high: TOP, cuts: posts, size: 0.09, deep: 0.13 });
    b.box(S.frameWhite, x - 0.07, x + 0.07, L2, L2 + 0.13, PIER_S, SOUTH);
    // Dark edges of the panes.
    for (const z of [PIER_S, ...posts, SOUTH]) for (const s of [-1, 1]) {
      const edge = z + s * 0.055;
      if (edge > PIER_S && edge < SOUTH) b.box(S.frameBlack, x - 0.014, x + 0.014, L2 + 0.13, TOP - 0.09, edge - 0.009, edge + 0.009, { skip: "ud" });
    }
    // Clamps that hold the panes to the ceiling.
    for (const z of posts) for (const s of [-1, 1]) b.box(S.rail, x + side * 0.02, x + side * 0.12, TOP - 0.16, TOP, z + s * 0.17 - 0.09, z + s * 0.17 + 0.09, { skip: "u" });
    // Piers between the hall and the atrium, with a stone foot.
    const [p0, p1] = x < AXIS ? [x - 0.1, x + 0.46] : [x - 0.46, x + 0.1];
    b.wall(S.white, "z", PIER_S, 1, p0, p1, L2, TOP);
    b.wall(S.white, "x", x < AXIS ? p1 : p0, side, PIER_N, PIER_S, L2, TOP);
    b.wall(S.white, "z", PIER_N, -1, p0, p1, L2, TOP);
    b.box(S.stoneBase, p0 - 0.02, p1 + 0.02, L2, L2 + 0.17, PIER_N - 0.02, PIER_S + 0.02, { skip: "d" });
  }
  // Housing of the folding gate, a dark band across the opening.
  b.box(S.screen, HALL_W + 0.46, HALL_E - 0.46, L2 + 2.45, TOP, PIER_N, PIER_N + 0.3, { skip: "u" });
  b.ceiling(S.white, HALL_W + 0.46, HALL_E - 0.46, PIER_N + 0.3, PIER_S, TOP);

  // South wall with one pair of doors under three small lights, as outside.
  const door = [AXIS - SOUTH_DOOR.half, AXIS + SOUTH_DOOR.half, L2, -5.4] as const;
  b.wall(S.white, "z", SOUTH, -1, HALL_W, HALL_E, L2, TOP, [door]);
  b.reveal(S.white, "z", SOUTH, 371.52, door, false);
  b.floor(S.stone, door[0], door[1], SOUTH, 371.8, L2);
  glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "z", at: SOUTH_DOOR.z, from: door[0], to: door[1], low: L2 + SOUTH_DOOR.high, high: -5.4, cuts: [AXIS - 0.32, AXIS + 0.32], stop: false });
  for (const s of [-1, 1]) skirting(b, "z", SOUTH, -1, s < 0 ? HALL_W : door[1], s < 0 ? door[0] : HALL_E, L2, S.stoneBase, 0.15);
  exitSign(b, AXIS, TOP - 0.2, 370.9, "z");

  suites(b);
}

/** The words stand on glass and are read from its other side, so they are mirrored. */
const through = (draw: (ctx: CanvasRenderingContext2D, wide: number, high: number) => void) => (ctx: CanvasRenderingContext2D, wide: number, high: number) => {
  ctx.translate(0, high);
  ctx.scale(1, -1);
  draw(ctx, wide, high);
};

/** The tall pane beside a suite's door, with the name of the suite on it. `side` is -1 for the undergraduate suite.
 * Letters read the right way from the atrium, `face` -1, and in mirror writing from the entry hall. Solved from the 2025 photo. */
export function suiteSign(b: Builder, side: number, at: number, face: 1 | -1) {
  const [s0, s1] = [AXIS + side * 3.87, AXIS + side * 4.46].sort((p, q) => p - q);
  const [y0, y1] = [L2 + 0.16, L2 + 2.41];
  const box = (skin: typeof S.white, x0: number, x1: number, low: number, high: number, d: number) => b.box(skin, x0, x1, low, high, Math.min(at, at + face * d), Math.max(at, at + face * d), { skip: face > 0 ? "n" : "s" });
  box(S.frameBlack, s0, s1, y0, y1, 0.02);
  box(S.brightPane, s0 + 0.05, s1 - 0.05, y0 + 0.05, y1 - 0.05, 0.026);
  const words = (ctx: CanvasRenderingContext2D, wide: number, high: number) => {
    ctx.fillStyle = "#cfc6a6";
    ctx.fillRect(0, 0, wide, high);
    ctx.fillStyle = "#1b1a17";
    ctx.textBaseline = "middle";
    let x = wide * 0.03;
    for (const [word, weight] of [[side > 0 ? "GRADUATE" : "UNDERGRADUATE", 700], ["PROGRAMS", 300]] as const) {
      ctx.font = `${weight} ${high * 0.6}px Helvetica, Arial, sans-serif`;
      ctx.fillText(word, x, high * 0.53);
      x += ctx.measureText(word).width + high * 0.25;
    }
  };
  b.picture(S.ink, [AXIS + side * 4.29, (y0 + y1) / 2, at + face * 0.03], [0, 2.05, 0], [-0.24 * face, 0, 0], 200, face > 0 ? through(words) : words);
}

/** What can be seen of the undergraduate and graduate suites through the glass. The rooms go on, but their plan is not
 * published: the depth of 6.5 m and the furniture places are guesses. */
function suites(b: Builder) {
  for (const side of [-1, 1] as const) {
    const graduate = side > 0;
    b.enter(graduate ? "graduate" : "undergraduate", [0, 1, 0, 1, 0, 1]);
    const near = AXIS + side * 2.5;
    const far = AXIS + side * 9;
    const [x0, x1] = near < far ? [near, far] : [far, near];
    const at = (s: number) => AXIS + side * s;
    b.floor(S.charcoal, x0, x1, PIER_S, SOUTH, L2);
    b.ceiling(S.white, x0, x1, PIER_S, SOUTH, TOP);
    b.wall(S.white, "z", SOUTH, -1, x0, x1, L2, TOP);
    b.wall(S.white, "x", far, side < 0 ? 1 : -1, PIER_S, SOUTH, L2, TOP);
    // North wall: a maple door with glass and a tall sign beside it.
    b.wall(S.white, "z", PIER_S, 1, x0, x1, L2, TOP);
    shutDoor(b, "z", PIER_S, 1, at(3.35), L2, undefined, { wide: 0.95, high: 2.41, lite: true, skin: S.mapleUp, frame: S.mapleUp, glass: S.brightPane });
    suiteSign(b, side, PIER_S, 1);
    skirting(b, "z", PIER_S, 1, x0, x1, L2);
    // Estimated visible extent behind the glass. The actual suites extend farther back.
    b.picture(S.ink, [at(7.335), L2 + 1.2, PIER_S + 0.015], [3.27, 0, 0], [0, 2.2, 0], 130,
      (ctx, wide, high) => mural(ctx, wide, high, graduate));
    for (const x of [4.2, 6.1, 8]) for (const z of [365.6, 367.9, 370]) light(b, at(x), TOP, z, 0.7);
    framed(b, "x", far, side < 0 ? 1 : -1, 367.7, L2 + 1.55, 1.6, 0.95, graduate ? 3 : 1);
    framed(b, "z", SOUTH, -1, at(6), L2 + 1.55, 1.6, 0.95, graduate ? 0 : 2);
    led(b, at(6.3), TOP, 366.8, 1.5, "x", 0.8);
    led(b, at(5.4), TOP, 368.9, 1.5, "x", 0.8);
    const seat = (s: number, z: number, yaw: number) => lounger(new Piece(b, at(s), L2, z, yaw), graduate ? S.slate : S.taupe, S.steel);
    if (graduate) {
      seat(3.5, 367.2, -0.5);
      seat(4.6, 366.2, 1.9);
      roundTable(new Piece(b, at(3.75), L2, 368.35), S.tableTop, S.steel, 0.32, 0.6);
      plant(new Piece(b, at(3.75), L2 + 0.6, 368.35), S.leaf, S.pot, S.soil, 0.42, 0.13, 0.17);
      table(new Piece(b, at(7.6), L2, 366.6), S.tableTop, S.steel, 1.6, 0.8, 0.74);
      for (const s of [-0.45, 0.45]) chair(new Piece(b, at(7.6) + s, L2, 367.25, 0), S.greyShell, S.steel);
    } else {
      // A patterned bench seat close to the glass, as in the photo.
      b.box(S.weave, at(4.6), at(3.5), L2 + 0.05, L2 + 0.78, 367.4, 368.2, { stop: "block" });
      b.box(S.taupe, at(4.1), at(3.2), L2 + 0.05, L2 + 0.42, 366.1, 367.2, { stop: "block" });
      seat(6.4, 366.4, 0.6);
      table(new Piece(b, at(7.4), L2, 369.2), S.tableTop, S.steel, 1.4, 0.7, 0.74);
      for (const s of [-0.4, 0.4]) chair(new Piece(b, at(7.4) + s, L2, 368.6, Math.PI), S.greyShell, S.steel);
      plant(new Piece(b, at(8.5), L2, 365), S.leaf, S.pot, S.soil, 1.5, 0.45, 0.42, 1);
    }
  }
}
export { plate };
