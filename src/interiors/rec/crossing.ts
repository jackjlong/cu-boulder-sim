import type { Builder } from "../build.ts";
import { flight, Piece } from "../parts.ts";
import { S } from "../../leeds/interior/plan.ts";
import { framed, plate, shutDoor, skirting } from "../../leeds/interior/common.ts";
import { bars } from "./fittings.ts";
import { spot } from "./lobby.ts";
import { ANTE, CROSS, F, L3, R, UP } from "./plan.ts";

// Facing the court from cardio, the stair rises left and a hallway continues right.
// Their directions are from a visitor. Lengths, finishes and the upper landing are estimates.
export function gymHall(b: Builder) {
  const { n, s, e, top } = CROSS;
  const w = ANTE.e;
  b.enter("court hallway", [w, e, F, top, n, s], [w + 2, F + 1.6, (n + s) / 2]);
  b.floor(R.plank, w, e, n, s, F);
  b.ceiling(R.tile, w, e, n, s, top);
  b.wall(R.white, "z", n, 1, w, e, F, top);
  b.wall(R.panel, "z", s, -1, w, e, F, top);
  b.wall(R.white, "x", e, -1, n, s, F, top);
  skirting(b, "z", n, 1, w, e, F);
  skirting(b, "z", s, -1, w, e, F);
  shutDoor(b, "x", e, -1, (n + s) / 2, F, undefined, { skin: R.ply, lite: "narrow" });
  for (let x = w + 1.4; x < e; x += 2.8) spot(b, x, top, (n + s) / 2, 2.5);
  for (const x of [135, 144]) shutDoor(b, "z", n, 1, x, F, undefined, { skin: R.ply, lite: true });
  for (let i = 0; i < 4; i++) framed(b, "z", s, -1, 135 + 3.6 * i, F + 1.6, 1.4, 1, i, S.frameBlack);
  plate(b, "z", n, 1, 132.3, F + 1.7, ["◄ UPPER GYM"], 1.7, 0.3, { back: "#282829" });
}

export function cardioStair(b: Builder) {
  const { x, z, wide, steps, run, west } = UP;
  const [end] = flight(b, { foot: [x, F, z], way: "w", wide, steps, run, rise: (L3 - F) / steps,
    tread: S.step, riser: R.black, nose: S.edge, body: R.white });
  const n = z - wide / 2, s = z + wide / 2;
  b.floor(R.plank, west, end, n, s, L3);
  b.box(R.white, west, end, L3 - 0.3, L3, n, s, { skip: "u", stop: "lid" });
  bars(b, [[end, L3, n], [west, L3, n], [west, L3, s], [end, L3, s]]);
  for (const side of [n, s]) {
    bars(b, [[x, F, side], [end, L3, side]], 1.3, { skin: S.steel, high: 0.9, side: side === n ? 1 : -1 });
  }
  // Close the low wedge under the stair but leave the route under the landing open.
  const back = x - 4.2;
  const rise = (L3 - F) * (x - back) / (x - end) - 0.39;
  for (const side of [n, s]) {
    const face = [[x, F, side], [back, F, side], [back, F + rise, side]] as const;
    b.face(R.panel, side === n ? face : [...face].reverse());
    b.shapes.face("wall", face);
  }
  b.wall(R.panel, "x", back, -1, n, s, F, F + rise);
  for (const x of [west + 0.2, end - 0.2])
    new Piece(b, x, F, n + 0.15).drum(R.band, 0, 0, 0, L3 - F - 0.3, 0.12, 16).block(-0.12, 0.12, -0.12, 0.12);
}

/** Revolving stair, side rails and a raised console, facing north. Read from the lounge view. */
export function stepMill(p: Piece) {
  p.box(R.machine, -0.46, 0.46, 0, 0.12, -0.82, 0.8).box(R.black, -0.4, 0.4, 0.12, 0.16, -0.78, 0.76);
  for (let i = 0; i < 7; i++) {
    const z = 0.72 - 0.2 * i, h = 0.2 + i * 0.16;
    p.box(R.black, -0.36, 0.36, 0.16, h, z - 0.2, z).box(R.silver, -0.34, 0.34, h, h + 0.014, z - 0.03, z);
  }
  for (const x of [-0.42, 0.42]) {
    p.tube(R.silver, [[x, 0.12, 0.52], [x, 1.22, 0.52], [x, 1.78, -0.28], [x, 1.78, -0.62], [x, 0.12, -0.7]], 0.032, 8);
    p.box(R.black, x - 0.03, x + 0.03, 1.18, 1.28, 0.18, 0.42);
  }
  p.box(R.machine, -0.42, 0.42, 0.12, 1.08, -0.8, -0.58)
    .box(R.silver, -0.05, 0.05, 1.08, 1.78, -0.7, -0.6)
    .box(R.machine, -0.18, 0.18, 1.62, 1.8, -0.7, -0.56)
    .box(R.black, -0.26, 0.26, 1.76, 2.1, -0.64, -0.5)
    .box(S.screen, -0.22, 0.22, 1.81, 2.05, -0.5, -0.496);
  p.box(R.black, -0.3, 0.3, 1.08, 1.14, -0.78, -0.58);
  p.block(-0.46, 0.46, -0.82, 0.8);
}
