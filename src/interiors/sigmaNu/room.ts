import { empties } from "../../empties.ts";
import { mess } from "./mess.ts";
import { exitSign, plate, shutDoor } from "../../leeds/interior/common.ts";
import { lettering, S } from "../../leeds/interior/plan.ts";
import type { Builder, Hole } from "../build.ts";
import type { P3 } from "../collider.ts";
import { chair, flight, Piece } from "../parts.ts";
import type { Skin } from "../skins.ts";
import type { GridBox } from "../surface.ts";
import { audience, CEILING as C, DESK, DOOR, FLOOR as F, opening, ROOM as R, spare, STAGE, TABLE, tables, WELL } from "./plan.ts";

// Read from the chapter's photographs of 2014 to 2025: pine boards, an oak dado, black and gold trim.
const K = {
  pine: { color: 0xc68a48, wood: 0.6, joint: [2.3, 0.085, 0.003, 0.41], seam: 0.5, vary: 0.12, rough: 0.32, polish: 0.05 },
  wall: { color: 0xe9e5d8 },
  dado: { color: 0xb57d3e, wood: -0.5, joint: [0.09, 9, 0.006], seam: 0.55, rough: 0.5 },
  ceiling: { color: 0xc2bdae },
  black: { color: 0x17171b, rough: 0.4 },
  gold: { color: 0xd9a22c, rough: 0.5 },
  oak: { color: 0xa66a30, wood: 0.7, rough: 0.35 },
  chair: { color: 0xa35f2b, wood: -0.5, rough: 0.42 },
  shell: { color: 0xe6e2d5, rough: 0.55 },
  curtain: { color: 0x161a28, joint: [0.11, 9, 0.03], seam: 0.45, fiber: 0.3, rough: 1 },
  stone: { color: 0xa47a62, joint: [0.42, 0.21, 0.025, 0.5], seam: 0.45, vary: 0.24, fiber: 0.35, rough: 1 },
  mantel: { color: 0xb09a7c, fiber: 0.4, rough: 1 },
  /** Glass block by the podium, with daylight behind it. */
  block: { color: 0xd5e8ec, joint: [0.2, 0.2, 0.014], seam: 0.55, rough: 0.15, glow: 0.35, sky: true },
  pipe: { color: 0xd9d3c2, rough: 0.55 },
  step: { color: 0x57534e, rough: 0.8, fiber: 0.3 },
  steel: { color: 0x8a8d8f, rough: 0.45, metal: 0.4 },
  cake: { color: 0xd99b4e, rough: 0.9 },
  plate: { color: 0xf5f3ec, rough: 0.3 },
  tape: { color: 0xd41129, rough: 0.8 },
} satisfies Record<string, Skin>;
const DADO = F + 1.12;

export const grid: GridBox = { min: [-701.4, 6.9, -120.1], cells: [30, 7, 18], step: 0.6 };

type Draw = (c: CanvasRenderingContext2D, wide: number, high: number) => void;
const flag: Draw = (c, w, h) => {
  ["#17171b", "#f3efe2", "#f0be2e"].forEach((color, i) => {
    c.fillStyle = color;
    c.fillRect(0, (h * i) / 3, w, h / 3 + 1);
  });
  // A coiled serpent, drawn as one thick line with a thinner one on top.
  c.translate(w / 2, h * 0.5);
  c.scale(h, h);
  c.lineCap = c.lineJoin = "round";
  for (const [color, width] of [["#2b2416", 0.085], ["#dca824", 0.066]] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(-0.11, -0.27);
    c.bezierCurveTo(0.12, -0.36, 0.04, -0.12, -0.08, -0.03);
    c.bezierCurveTo(-0.27, 0.12, -0.02, 0.33, 0.1, 0.15);
    c.bezierCurveTo(0.2, -0.02, -0.1, -0.08, -0.06, 0.09);
    c.bezierCurveTo(0, 0.2, 0.2, 0.02, 0.17, -0.24);
    c.stroke();
  }
  c.fillStyle = "#b3242a";
  c.fillRect(-0.12, -0.285, 0.016, 0.016);
};
/** The two Greek letters, black with a gold edge, on whatever is behind them. */
const greek: Draw = (c, w, h) => {
  c.scale(w / 2, h);
  c.lineJoin = "miter";
  for (const [color, width] of [["#d9a22c", 0.19], ["#17171b", 0.12]] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    for (const [x, y, start] of [
      [0.86, 0.28, 1], [0.86, 0.13], [0.2, 0.13], [0.55, 0.5], [0.2, 0.87], [0.86, 0.87], [0.86, 0.72],
      [1.16, 0.9, 1], [1.16, 0.13], [1.8, 0.87], [1.8, 0.1],
    ]) start ? c.moveTo(x, y) : c.lineTo(x, y);
    c.stroke();
  }
};
const framed: Draw = (c, w, h) => {
  c.fillStyle = "#e9dfc6";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#4b4640";
  // Rows of small portraits, too small to be anyone.
  for (let i = 0; i < 24; i++) c.fillRect(w * (0.1 + (i % 6) * 0.14), h * (0.12 + Math.floor(i / 6) * 0.2), w * 0.09, h * 0.13);
};

function shell(b: Builder) {
  const way: Hole = [WELL.n, WELL.s, F, C];
  b.floor(K.pine, R.w, R.e, R.n, R.s, F);
  b.ceiling(K.ceiling, R.w, R.e, R.n, R.s, C);
  for (const [axis, at, face, from, to, holes] of [
    ["x", R.w, 1, R.n, R.s, [way]], ["x", R.e, -1, R.n, R.s, []],
    ["z", R.n, 1, R.w, R.e, []], ["z", R.s, -1, R.w, R.e, []],
  ] as const) {
    b.wall(K.dado, axis, at, face, from, to, F, DADO, holes);
    b.wall(K.wall, axis, at, face, from, to, DADO, C, holes);
    // Skirting, dado rail, and the gold line under the ceiling. They stop at the steps.
    const spans = holes.length ? [[from, WELL.n - 0.1], [WELL.s + 0.1, to]] : [[from, to]];
    for (const [a, c] of spans)
      for (const [skin, low, high, out] of [[K.black, F, F + 0.13, 0.02], [K.black, DADO - 0.05, DADO + 0.05, 0.04], [K.black, C - 0.17, C, 0.06], [K.gold, C - 0.2, C - 0.17, 0.045]] as const) {
        const [p, q] = face > 0 ? [at, at + out] : [at - out, at];
        axis === "x" ? b.box(skin, p, q, low, high, a, c) : b.box(skin, a, c, low, high, p, q);
      }
  }
  // Black beams with a gold edge, on two posts.
  const beam = (x0: number, x1: number, z0: number, z1: number, deep: number) => {
    b.box(K.black, x0, x1, C - deep, C, z0, z1, { skip: "u", stop: "lid" });
    b.box(K.gold, x0 - 0.03, x1 + 0.03, C - 0.055, C - 0.02, z0 - 0.03, z1 + 0.03, { skip: "u" });
  };
  for (const z of [-117.5, -112.1]) {
    beam(R.w, R.e, z - 0.11, z + 0.11, 0.2);
    b.box(K.black, -690.53, -690.27, F, C, z - 0.13, z + 0.13, { skip: "ud", stop: "wall" });
  }
  for (const x of [-694, -690.4]) beam(x - 0.11, x + 0.11, R.n, R.s, 0.19);
  for (const [x, z] of [[-695.6, -114.8], [-692.2, -114.8], [-688.4, -116.3], [-688.4, -113.3], [-692.2, -118.4], [-692.2, -111.2]]) {
    b.box(K.oak, x - 0.66, x + 0.66, C - 0.1, C, z - 0.24, z + 0.24, { skip: "u" });
    b.lamp(S.tube, [x, C - 0.104, z], [1.2, 0, 0], [0, 0, 0.36], 3.6);
  }
}

function entry(b: Builder) {
  const { w, e, n, s, top } = WELL;
  b.wall(K.wall, "x", w, 1, n, s, DOOR.y, top, [opening]);
  b.wall(K.wall, "z", n, 1, w, e, F, top);
  b.wall(K.wall, "z", s, -1, w, e, F, top);
  b.wall(K.wall, "x", e, -1, n, s, C, top);
  b.ceiling(K.wall, w, e, n, s, top);
  b.reveal(K.black, "x", -700.58, w, opening, false);
  const foot = R.w, run = 0.27;
  b.floor(K.step, w, foot - 7 * run, n, s, DOOR.y);
  b.floor(K.step, -700.62, w, opening[0], opening[1], DOOR.y);
  flight(b, { foot: [foot, F, DOOR.z], way: "w", wide: s - n, steps: 8, rise: (DOOR.y - F) / 8, run, tread: K.step, nose: K.gold });
  // The ground outside is level with the sill. The wall beside the door has to stop the walker here.
  b.shapes.face("floor", [[-701.4, DOOR.y, n], [-700.6, DOOR.y, n], [-700.6, DOOR.y, s], [-701.4, DOOR.y, s]]);
  for (const [from, to] of [[n - 0.4, opening[0]], [opening[1], s + 0.4]]) b.shapes.box("wall", -700.72, w, DOOR.y - 0.4, top, from, to);
  for (const z of [n + 0.07, s - 0.07]) {
    const line: P3[] = [[-699.2, DOOR.y + 0.9, z], [foot + 0.05, F + 0.98, z]];
    new Piece(b, 0, 0, 0).tube(K.black, line, 0.022, 8);
  }
  for (const z of [n, s]) b.box(K.black, e - 0.02, e + 0.05, F, C, z - 0.09, z + 0.09);
  exitSign(b, R.w + 0.03, C - 0.31, WELL.n - 0.4, "x");
  b.lamp(S.tube, [-698.9, top - 0.02, DOOR.z], [0.9, 0, 0], [0, 0, 0.2], 1.3);
}

function podium(b: Builder) {
  const { w, e, z, half, high } = DESK, top = F + high;
  // Fireplace, mantel and the framed flag.
  b.box(K.stone, R.e - 0.24, R.e, F, C - 0.2, z - 1.45, z + 1.45, { stop: "wall" });
  b.box(K.black, R.e - 0.25, R.e - 0.2, F, F + 0.72, z - 0.55, z + 0.55);
  b.box(K.mantel, R.e - 0.42, R.e, F + 1.1, F + 1.2, z - 1.6, z + 1.6);
  b.box(K.black, R.e - 0.29, R.e - 0.23, F + 1.26, F + 2.4, z - 1, z + 1);
  b.picture(S.ink, [R.e - 0.295, F + 1.83, z], [0, 0, 1.9], [0, 1.05, 0], 230, flag);
  for (const side of [-1, 1]) {
    const m = z + side * 2.95;
    b.box(K.black, R.e - 0.07, R.e, F + 0.98, F + 2.38, m - 0.88, m + 0.88);
    for (const d of [-0.42, 0.42]) b.box(K.block, R.e - 0.085, R.e - 0.06, F + 1.06, F + 2.3, m + d - 0.36, m + d + 0.36);
    for (const d of [-0.98, 0.98]) b.box(K.curtain, R.e - 0.17, R.e - 0.05, F + 0.75, F + 2.42, m + d - 0.2, m + d + 0.2);
    // Radiator under the glass, and a speaker in the corner.
    for (let i = -5; i <= 5; i++) b.box(K.shell, R.e - 0.2, R.e - 0.05, F + 0.1, F + 0.72, m + i * 0.11 - 0.04, m + i * 0.11 + 0.04);
  }
  b.box(K.black, R.e - 0.5, R.e, F, F + 1.1, R.n, R.n + 0.45, { stop: "block" });
  new Piece(b, 0, 0, 0).tube(K.pipe, [[R.e - 0.35, C - 0.3, R.n], [R.e - 0.35, C - 0.3, R.s]], 0.055, 10);
  // A long oak desk in three parts. The middle one stands forward and carries the letters.
  for (const [a, c, out] of [[-half, -1.55, 0], [-1.55, 1.55, 0.08], [1.55, half, 0]]) {
    b.box(K.oak, w - out, e, F + 0.07, top - 0.04, z + a, z + c);
    b.box(K.oak, w - out - 0.04, e + 0.03, top - 0.04, top, z + a - 0.02, z + c + 0.02);
  }
  b.shapes.box("block", w - 0.1, e, F, F + 1.6, z - half, z + half);
  b.picture(S.ink, [w - 0.09, F + 0.52, z], [0, 0, 1.5], [0, 0.72, 0], 230, greek);
  // The emcee's lectern, on the desk.
  b.box(K.chair, w + 0.12, e - 0.1, top, top + 0.2, z - 0.27, z + 0.27);
  b.box(K.black, w + 0.09, e - 0.07, top + 0.2, top + 0.225, z - 0.3, z + 0.3);
  // High-backed officers' chairs.
  for (const d of [-2.8, -2.1, -1.2, 1.2, 2.1, 2.8]) {
    const p = new Piece(b, -685.4, F, z + d, Math.PI / 2);
    p.box(K.chair, -0.23, 0.23, 0.4, 0.46, -0.22, 0.22).block(-0.24, 0.24, -0.22, 0.26);
    for (const s of [-1, 1]) {
      p.box(K.chair, s * 0.21 - 0.025, s * 0.21 + 0.025, 0, 1.24, 0.2, 0.25);
      p.box(K.chair, s * 0.21 - 0.025, s * 0.21 + 0.025, 0, 0.4, -0.22, -0.17);
    }
    for (const u of [-0.1, 0, 0.1]) p.box(K.chair, u - 0.025, u + 0.025, 0.46, 0.94, 0.21, 0.235);
    p.box(K.chair, -0.19, 0.19, 0.92, 1.18, 0.205, 0.245).box(K.black, -0.09, 0.09, 1.02, 1.1, 0.245, 0.25);
  }
  // Pancakes for everyone, at both ends of the desk.
  for (const side of [-1, 1]) for (const [d, tall] of [[1.95, 7], [2.45, 11], [2.95, 5]]) {
    const p = new Piece(b, w + 0.34, top, z + side * d);
    p.drum(K.plate, 0, 0, 0, 0.014, 0.17, 20);
    for (let i = 0; i < tall; i++) p.drum(K.cake, 0.008 * Math.sin(i * 2.4), 0.008 * Math.cos(i * 3.1), 0.015 + i * 0.019, 0.032 + i * 0.019, 0.128, 16);
  }
}

function furniture(b: Builder) {
  const [w, d] = [TABLE.long / 2, TABLE.deep / 2];
  tables.forEach(([x, z], i) => {
    const p = new Piece(b, x, F, z);
    p.box(K.oak, -w, w, 0.68, 0.75, -d, d).block(-w, w, -d, d);
    for (const s of [-0.85, 0.85]) p.box(K.black, s - 0.05, s + 0.05, 0.06, 0.68, -0.3, 0.3, "ud").box(K.black, s - 0.06, s + 0.06, 0, 0.07, -0.4, 0.4);
    // The judges' cards stand at the ends by the show, and read the same from both sides.
    if (i % 2) {
      p.box(K.plate, 1, 1.02, 0.75, 1.01, -0.15, 0.15);
      for (const s of [-1, 1]) b.picture(S.ink, [x + 1.01 + s * 0.013, F + 0.88, z], [0, 0, -s * 0.28], [0, 0.24, 0], 260, lettering([i === 1 ? "10" : "9¾"], { ink: "#b3142a", size: 0.8, weight: 800 }));
    }
    p.drum(K.plate, -0.5, 0.05, 0.75, 0.762, 0.12, 18).drum(K.cake, -0.5, 0.05, 0.763, 0.8, 0.09, 14);
  });
  for (const { x, z, yaw } of [...audience, ...spare]) chair(new Piece(b, x, F, z, yaw), K.shell, K.black);
  // The performers keep behind a line of red tape, and the walker keeps out of their way.
  const reach = STAGE.step * 2 + 0.5;
  b.box(K.tape, STAGE.x - 0.62, STAGE.x - 0.57, F + 0.001, F + 0.004, STAGE.z - reach, STAGE.z + reach, { skip: "d" });
  b.shapes.box("block", STAGE.x - 0.4, STAGE.x + 0.4, F, F + 1.6, STAGE.z - reach, STAGE.z + reach);
}

function walls(b: Builder) {
  const door = { wide: 0.92, high: 2.08, skin: K.chair, frame: K.black };
  // Doors to the kitchen and the hall. Neither room is built.
  shutDoor(b, "z", R.s, -1, -691.6, F, undefined, door);
  shutDoor(b, "x", R.w, 1, -112.1, F, undefined, door);
  const mural = { ink: "#17171b", size: 0.86, weight: 900 };
  plate(b, "z", R.s, -1, -688.6, F + 1.98, ["SIGMA NU"], 1.7, 0.36, mural, 200);
  plate(b, "z", R.s, -1, -688.6, F + 1.7, ["FRATERNITY"], 0.95, 0.16, mural, 200);
  plate(b, "z", R.s, -1, -694.6, F + 1.85, ["TRUTH · LOVE · HONOR"], 2.7, 0.32, mural, 200);
  plate(b, "z", R.n, 1, -692.2, F + 1.86, ["PLEDGE NIGHT", "PANCAKE BALLET"], 2.5, 0.82, { ink: "#fff6df", back: "#b3142a", size: 0.8, weight: 900 }, 200);
  for (const [x, z, face] of [[-695.4, R.n, 1], [-696.3, R.n, 1], [-689.1, R.n, 1], [-688, R.n, 1], [-686.6, R.s, -1]] as const) {
    b.box(K.black, x - 0.36, x + 0.36, F + 1.4, F + 1.94, Math.min(z, z + face * 0.03), Math.max(z, z + face * 0.03));
    b.picture(S.ink, [x, F + 1.67, z + face * 0.035], [face * 0.62, 0, 0], [0, 0.44, 0], 130, framed);
  }
  // Beside the steps, before anyone reaches the show.
  plate(b, "x", R.w, 1, WELL.n - 1.35, F + 1.72, ["TONIGHT", "Volunteers only", "Pancakes for all"], 1, 0.66, { ink: "#17171b", back: "#f3c74a", size: 0.68, weight: 800 }, 240);
}

/** The service door: painted steel, with the chapter's round plate on both sides. */
export function serviceLeaf(b: Builder, width: number) {
  const p = new Piece(b, 0, 0, 0);
  p.box(K.steel, 0.01, width - 0.01, 0.01, 2.03, -0.022, 0.022);
  for (const s of [-1, 1]) {
    const face = (d: number) => [s * d, s * (d + 0.01)].sort((a, c) => a - c);
    const [a, c] = face(0.022), [u, v] = face(0.032);
    p.box(K.gold, width / 2 - 0.13, width / 2 + 0.13, 1.42, 1.68, a, c).box(K.black, width / 2 - 0.115, width / 2 + 0.115, 1.435, 1.665, u, v);
    p.tube(S.steel, [[width - 0.09, 1.02, 0], [width - 0.09, 1.02, s * 0.07], [width - 0.22, 1.02, s * 0.07]], 0.012, 6);
  }
}

export function* collect(b: Builder) {
  b.enter("chapter room", [R.w, R.e, F, C, R.n, R.s], [-691, F + 1.5, STAGE.z]);
  shell(b);
  yield;
  podium(b);
  furniture(b);
  walls(b);
  mess(b, empties((skin, points) => b.face(skin, points), 1043));
  yield;
  b.enter("west steps", [WELL.w, WELL.e, F, WELL.top, WELL.n, WELL.s]);
  entry(b);
}
