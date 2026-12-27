import { Matrix4, SphereGeometry } from "three";
import { drawBuffalo } from "../../stadium/art.ts";
import type { Builder } from "../../interiors/build.ts";
import type { P3 } from "../../interiors/collider.ts";
import { glazing, Piece, plant, chair } from "../../interiors/parts.ts";
import { exitSign, framed, light, led, plate, shutDoor, skirting } from "./common.ts";
import { AXIS, CEILING, L2, lettering, S } from "./plan.ts";

const globe = new SphereGeometry(1, 16, 12);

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
/** Maple doors in the hall glass. Place and size from `entry-hall-2025.jpg`; the camera is not solved. */
const SUITE_DOOR = { z: 367.05, half: 0.5, high: 2.38 };
/** Four panes a side, with the door taking one bay. */
const POSTS = [365.48, 366.55, 367.55, 369.3];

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
  const posts = POSTS;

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

  // Glass walls with white posts, in front of the suites. The 2025 photo shows four panes, a maple door and a vertical name on each side.
  const door0 = SUITE_DOOR.z - SUITE_DOOR.half;
  const door1 = SUITE_DOOR.z + SUITE_DOOR.half;
  for (const [x, side] of [[HALL_W, 1], [HALL_E, -1]] as const) {
    glazing(b, { frame: S.frameWhite, glass: S.glass, axis: "x", at: x, from: PIER_S, to: door0, low: L2, high: TOP, cuts: [POSTS[0]], size: 0.09, deep: 0.13 });
    glazing(b, { frame: S.frameWhite, glass: S.glass, axis: "x", at: x, from: door1, to: SOUTH, low: L2, high: TOP, cuts: [POSTS[3]], size: 0.09, deep: 0.13 });
    b.box(S.frameWhite, x - 0.07, x + 0.07, L2, L2 + 0.13, PIER_S, SOUTH);
    b.box(S.frameWhite, x - 0.07, x + 0.07, L2 + SUITE_DOOR.high, TOP, door0, door1, { skip: "u" });
    shutDoor(b, "x", x, side, SUITE_DOOR.z, L2, undefined, { wide: SUITE_DOOR.half * 2 - 0.04, high: SUITE_DOOR.high, lite: true, skin: S.mapleUp, frame: S.mapleUp, glass: S.glass });
    b.shapes.box("wall", x - 0.05, x + 0.05, L2, L2 + SUITE_DOOR.high, door0, door1);
    hallSign(b, x, side, x < AXIS);
    // Dark edges of the panes.
    for (const z of [PIER_S, POSTS[0], door0, door1, POSTS[3], SOUTH]) for (const s of [-1, 1]) {
      const edge = z + s * 0.055;
      if (edge > PIER_S && edge < SOUTH && (edge < door0 - 0.02 || edge > door1 + 0.02)) b.box(S.frameBlack, x - 0.014, x + 0.014, L2 + 0.13, TOP - 0.09, edge - 0.009, edge + 0.009, { skip: "ud" });
    }
    // Clamps that hold the panes to the ceiling.
    for (const z of posts) for (const s of [-1, 1]) b.box(S.rail, x + side * 0.02, x + side * 0.12, TOP - 0.16, TOP, z + s * 0.17 - 0.09, z + s * 0.17 + 0.09, { skip: "u" });
    // Benches sit on the suite side of the glass in the 2025 hall photograph.
    const seat = new Piece(b, x - side * 0.36, L2, 370.1);
    seat.box(S.blue, -0.24, 0.24, 0.38, 0.46, -0.55, 0.55);
    const back = side * 0.19;
    seat.box(S.blueCushion, back - 0.05, back + 0.05, 0.46, 0.78, -0.55, 0.55);
    for (const z of [-0.48, 0.48]) seat.box(S.steel, -0.2, 0.2, 0, 0.38, z - 0.03, z + 0.03);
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

/** Vertical suite name on the hall glass, read from inside the hall. */
function hallSign(b: Builder, at: number, face: 1 | -1, undergraduate: boolean) {
  const z = 368.42;
  const words = (ctx: CanvasRenderingContext2D, wide: number, high: number) => {
    ctx.fillStyle = "#d8c48a";
    ctx.fillRect(0, 0, wide, high);
    ctx.fillStyle = "#1b1a17";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.save();
    ctx.translate(wide / 2, high / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = `700 ${wide * 0.42}px Helvetica, Arial, sans-serif`;
    ctx.fillText(undergraduate ? "UNDERGRADUATE" : "GRADUATE", 0, -wide * 0.16);
    ctx.font = `300 ${wide * 0.28}px Helvetica, Arial, sans-serif`;
    ctx.fillText("PROGRAMS", 0, wide * 0.22);
    ctx.restore();
  };
  const d = at + face * 0.02;
  b.picture(S.ink, [d, L2 + 1.28, z], [0, 0, -face * 0.28], [0, 2.15, 0], 180, words);
}

function globeLamp(b: Builder, x: number, y: number, z: number) {
  new Piece(b, x, y, z).drum(S.steel, 0, 0, 0.14, TOP - y - 0.02, 0.006, 6);
  b.add(S.bowl, globe, new Matrix4().makeScale(0.14, 0.14, 0.14).setPosition(x, y, z));
  b.lamp(S.bowl, [x, y - 0.02, z], [0.16, 0, 0], [0, 0, 0.16], 0.7, [1, 0.92, 0.8], false);
}

function mossWall(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, middle: number, y: number) {
  const wide = 1.35;
  const high = 2.35;
  const [w, h] = [wide / 2, high / 2];
  const box = (skin: typeof S.moss | typeof S.mapleUp, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number) => {
    const [a, c] = face > 0 ? [at + d0, at + d1] : [at - d1, at - d0];
    if (axis === "x") b.box(skin, a, c, y0, y1, s0, s1);
    else b.box(skin, s0, s1, y0, y1, a, c);
  };
  box(S.mapleUp, middle - w - 0.05, middle + w + 0.05, y - h - 0.05, y + h + 0.05, 0, 0.04);
  box(S.moss, middle - w, middle + w, y - h, y + h, 0.04, 0.1);
  for (const [s, t, r] of [[-0.4, 0.6, 0.16], [0.35, 0.2, 0.18], [-0.15, -0.5, 0.14], [0.42, -0.7, 0.15], [-0.38, -0.15, 0.13]] as const)
    box(S.mossDark, middle + s - r, middle + s + r, y + t - r, y + t + r, 0.1, 0.14);
  const draw = (ctx: CanvasRenderingContext2D, pw: number, ph: number) => {
    ctx.clearRect(0, 0, pw, ph);
    ctx.fillStyle = "#d8d2c4";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.save();
    ctx.translate(pw * 0.28, ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = `700 ${pw * 0.22}px Helvetica, Arial, sans-serif`;
    ctx.fillText("GRADUATE", 0, 0);
    ctx.restore();
    ctx.save();
    ctx.translate(pw * 0.72, ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = `300 ${pw * 0.16}px Helvetica, Arial, sans-serif`;
    ctx.fillText("PROGRAMS", 0, 0);
    ctx.restore();
  };
  const d = at + face * 0.145;
  const side = axis === "z" ? face : -face;
  b.picture(S.ink, axis === "z" ? [middle, y, d] : [d, y, middle], axis === "z" ? [side * wide * 0.9, 0, 0] : [0, 0, side * wide * 0.9], [0, high * 0.9, 0], 140, draw);
}

/** What can be seen of the undergraduate and graduate suites through the glass. The rooms go on, but their plan is not
 * published: the depth of 6.5 m and the furniture places are guesses. The 2025 photos fix the distinctive pieces. */
function suites(b: Builder) {
  for (const side of [-1, 1] as const) {
    const graduate = side > 0;
    b.enter(graduate ? "graduate" : "undergraduate", [0, 1, 0, 1, 0, 1]);
    const near = AXIS + side * 2.5;
    const far = AXIS + side * 9;
    const [x0, x1] = near < far ? [near, far] : [far, near];
    const at = (s: number) => AXIS + side * s;
    b.floor(S.charcoal, x0, x1, PIER_S, SOUTH, L2);
    b.ceiling(S.white, x0, x1, PIER_S, SOUTH, TOP, graduate ? [[[at(3.1), 365.3], [at(7.4), 365.3], [at(7.4), 369.6], [at(3.1), 369.6]]] : []);
    b.wall(S.white, "z", SOUTH, -1, x0, x1, L2, TOP);
    b.wall(graduate ? S.white : S.navy, "x", far, side < 0 ? 1 : -1, PIER_S, SOUTH, L2, TOP);
    // North wall: a maple door with glass and a tall sign beside it.
    b.wall(S.white, "z", PIER_S, 1, x0, x1, L2, TOP);
    shutDoor(b, "z", PIER_S, 1, at(3.35), L2, undefined, { wide: 0.95, high: 2.41, lite: true, skin: S.mapleUp, frame: S.mapleUp, glass: S.brightPane });
    suiteSign(b, side, PIER_S, 1);
    skirting(b, "z", PIER_S, 1, x0, x1, L2);
    for (const x of [4.2, 6.1, 8]) for (const z of [365.6, 367.9, 370]) light(b, at(x), TOP, z, 0.7);
    if (graduate) graduateSuite(b, at, far);
    else undergradSuite(b, at, far);
  }
}

/** Reception, slat wall, moss wall and slat ceiling, from `graduate-reception-2025.jpg`. Places are estimates. */
function graduateSuite(b: Builder, at: (s: number) => number, far: number) {
  const tray0 = Math.min(at(3.1), at(7.4));
  const tray1 = Math.max(at(3.1), at(7.4));
  b.ceiling(S.slatBack, tray0, tray1, 365.3, 369.6, TOP + 0.18);
  for (const x of [tray0, tray1]) b.wall(S.white, "x", x, x === tray0 ? 1 : -1, 365.3, 369.6, TOP, TOP + 0.18, [], { stop: null });
  for (const z of [365.3, 369.6]) b.wall(S.white, "z", z, z === 365.3 ? 1 : -1, tray0, tray1, TOP, TOP + 0.18, [], { stop: null });
  for (let z = 365.38; z < 369.55; z += 0.11) b.box(S.slat, tray0 + 0.02, tray1 - 0.02, TOP + 0.02, TOP + 0.1, z, z + 0.045, { skip: "uwe" });
  for (const z of [366.1, 367.3, 368.5]) led(b, at(5.2), TOP + 0.02, z, 1.6, "x", 0.95);
  // Vertical slats behind the desk.
  const slatX = at(7.55);
  for (let z = 365.5; z < 368.6; z += 0.09) b.box(S.maple, slatX - 0.03, slatX + 0.03, L2, TOP - 0.05, z, z + 0.045, { skip: "we" });
  // Reception desk: quartz top, wood front, white plinth.
  const [d0, d1] = [Math.min(at(4.3), at(6.7)), Math.max(at(4.3), at(6.7))];
  b.box(S.white, d0, d1, L2, L2 + 0.72, 366.55, 367.35, { stop: "block" });
  b.box(S.maple, d0, d1, L2 + 0.72, L2 + 1.02, 366.55, 366.72);
  b.box(S.quartz, d0 - 0.04, d1 + 0.04, L2 + 1.02, L2 + 1.07, 366.48, 367.42);
  plant(new Piece(b, at(5.1), L2 + 1.07, 366.9), S.leaf, S.pot, S.soil, 0.38, 0.12, 0.16);
  b.box(S.screen, slatX - 0.08, slatX - 0.03, L2 + 1.45, L2 + 2.05, 366.7, 367.7);
  mossWall(b, "z", SOUTH, -1, at(5.6), L2 + 1.22);
  b.box(S.mapleUp, far - 0.04, far + 0.04, L2, L2 + 2.15, 368.9, 369.85);
  framed(b, "x", far, -1, 366.2, L2 + 1.55, 1.1, 0.7, 3);
}

/** Navy mural wall, quartz counters, globe pendants and tile, from the 2025 undergraduate photos. */
function undergradSuite(b: Builder, at: (s: number) => number, far: number) {
  b.picture(S.ink, [far + 0.02, L2 + 1.35, 367.7], [0, 0, 4.4], [0, 2.5, 0], 120, (ctx, wide, high) => mural(ctx, wide, high, false));
  b.box(S.navyTile, far, far + 0.04, L2, L2 + 0.92, 365.1, 370.4, { skip: "w" });
  // Two quartz counters with globe lamps, as in the kitchen and counter photos.
  for (const z of [366.3, 369.1]) {
    const [c0, c1] = [Math.min(at(6.3), at(8.5)), Math.max(at(6.3), at(8.5))];
    b.box(S.quartz, c0, c1, L2, L2 + 0.9, z - 0.38, z + 0.38, { stop: "block" });
    b.box(S.navyTile, c0, c0 + 0.04, L2, L2 + 0.86, z - 0.38, z + 0.38);
    globeLamp(b, at(7.3), L2 + 1.85, z);
    for (const s of [-0.28, 0.28]) chair(new Piece(b, at(5.91), L2, z + s, Math.PI / 2), S.blue, S.steel);
  }
  // Patterned bench close to the glass, as in the hall photo.
  b.box(S.weave, at(4.6), at(3.5), L2 + 0.05, L2 + 0.78, 367.4, 368.2, { stop: "block" });
  b.box(S.taupe, at(4.1), at(3.2), L2 + 0.05, L2 + 0.42, 366.1, 367.2, { stop: "block" });
  plant(new Piece(b, at(8.5), L2, 365), S.leaf, S.pot, S.soil, 1.5, 0.45, 0.42, 1);
}
export { plate };
