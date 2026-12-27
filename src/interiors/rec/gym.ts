import type { Builder, Flat, Hole } from "../build.ts";
import type { P3 } from "../collider.ts";
import { ball, beam, glazing, pane, Piece, rail, sofa, strip, tube } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { S } from "../../leeds/interior/plan.ts";
import { exitSign, framed, plate, shutDoor, skirting } from "../../leeds/interior/common.ts";
import { Matrix4 } from "three";
import { beside, elliptical, shelf, spinner, treadmill } from "./fittings.ts";
import { stepMill } from "./crossing.ts";
import { spot } from "./lobby.ts";
import { ANTE, COURT, F, GATE, GLASS, GYM, LOUNGE, R, WAY } from "./plan.ts";

// The upper gym and the room between it and the lounge. The outer walls, the eaves and the roof are those of the "north gymnasium"
// in src/halls/recCenter.ts (survey and scan). Two of the architect's photographs show the inside: one looks west along the glass, one
// looks north from the lounge. "Photo" below means those two, read by proportion with the players as the scale, to about 1 m.
// See docs/REC_CENTER.md for the photo sources. What is a guess is marked here.

/** The underside of the roof: flat in the middle, and sloping with the tile on three sides. */
const slope = Math.tan((38 * Math.PI) / 180), [sin, cos] = [Math.sin((38 * Math.PI) / 180), Math.cos((38 * Math.PI) / 180)];
const under = (fromEdge: number) => 2.72 + slope * fromEdge;
const flatAt = (GYM.top - 2.72) / slope;
const [fw, fe, fn] = [GYM.outer.w + flatAt, GYM.outer.e - flatAt, GYM.outer.n + flatAt];
/** Height of the ceiling where it meets the west, east and north walls. */
const [topW, topE, topN] = [under(GYM.w - GYM.outer.w), under(GYM.outer.e - GYM.e), under(GYM.n - GYM.outer.n)];
/** Under the trusses. */
const CHORD = 3;
/** Depth of the roof beams. They lie on the trusses (photo). */
const PURLIN = 0.3;
/** Dark infill between the concrete columns of the west wall, by eye from the photo: plain, and perforated against noise. */
const infill: Skin = { color: 0x565854, rough: 0.9 }, acoustic: Skin = { color: 0x50524f, joint: [0.4, 0.2, 0.025], seam: 0.6, rough: 0.95 };

/** A painted line, level with the floor to the eye. */
const paint = (b: Builder, skin: Skin, x0: number, x1: number, z0: number, z1: number, y = F + 0.006) => b.box(skin, x0, x1, y, y, z0, z1, { skip: "wedns" });
const outline = (b: Builder, skin: Skin, x: number, z: number, half: number, long: number, y?: number) => {
  for (const s of [-1, 1]) {
    paint(b, skin, x + s * half - 0.025, x + s * half + 0.025, z - long - 0.025, z + long + 0.025, y);
    paint(b, skin, x - half, x + half, z + s * long - 0.025, z + s * long + 0.025, y);
  }
};
const arc = (b: Builder, skin: Skin, x: number, z: number, r: number, from: number, to: number) => {
  const n = Math.ceil((Math.abs(to - from) * r) / 0.35);
  const line = Array.from({ length: n + 1 }, (_, i): Flat => [x + r * Math.cos(from + ((to - from) * i) / n), z + r * Math.sin(from + ((to - from) * i) / n)]);
  shelf(b, skin, beside(line, 0.025), beside(line, -0.025), F + 0.006, true);
};

/** Black lines of one court, 84 by 50 ft, in high school sizes. The photo shows thin black lines on bare maple and no painted lane. */
function markings(b: Builder, x: number) {
  const { z, half, long } = COURT, k = R.black;
  outline(b, k, x, z, half, long);
  paint(b, k, x - half, x + half, z - 0.025, z + 0.025);
  arc(b, k, x, z, 1.829, 0, Math.PI * 2);
  for (const d of [-1, 1]) {
    const base = z + d * long, foul = base - d * 5.79, ring = base - d * 1.6;
    for (const s of [-1, 1]) {
      paint(b, k, x + s * 1.829 - 0.025, x + s * 1.829 + 0.025, Math.min(base, foul), Math.max(base, foul));
      paint(b, k, x + s * 6.02 - 0.025, x + s * 6.02 + 0.025, Math.min(base, ring), Math.max(base, ring));
      for (const m of [2.13, 3.04, 3.95, 4.86]) paint(b, k, x + s * 1.93 - 0.08, x + s * 1.93 + 0.08, base - d * m - 0.025, base - d * m + 0.025);
    }
    paint(b, k, x - 1.829, x + 1.829, foul - 0.025, foul + 0.025);
    arc(b, k, x, foul, 1.829, 0, -d * Math.PI);
    arc(b, k, x, ring, 6.02, 0, -d * Math.PI);
  }
  // Pale blue lines of another game cross the floor in the photo. That they are a volleyball court is a guess.
  outline(b, R.lineBlue, x, z, 4.5, 9, F + 0.004);
}

/** A goal hung from the roof (photo): a white mast with two braces, a glass board in a white frame, gold pads and a red ring.
 * The ring is 3.05 m up and the board 1.22 m inside the end line, as the rules ask. `d` points out of the court. */
function goal(b: Builder, x: number, base: number, d: 1 | -1) {
  const front = base - d * 1.22, back = front + d * 0.5, y = F;
  const box = (skin: Skin, x0: number, x1: number, y0: number, y1: number, v0: number, v1: number) =>
    b.box(skin, x + x0, x + x1, y + y0, y + y1, Math.min(front + d * v0, front + d * v1), Math.max(front + d * v0, front + d * v1));
  // The board, 1.83 by 1.07 m.
  pane(b, S.glass, "z", front + d * 0.02, x - 0.915, x + 0.915, y + 2.9, y + 3.97, false);
  for (const s of [-1, 1]) {
    box(S.frameWhite, s * 0.895 - 0.02, s * 0.895 + 0.02, 2.9, 3.97, 0, 0.04);
    box(S.frameWhite, s * 0.28 - 0.025, s * 0.28 + 0.025, 3.05, 3.507, 0, 0.012);
    box(R.gold, s * 0.915 - 0.035, s * 0.915 + 0.035, 2.86, 3.24, -0.02, 0.07);
  }
  for (const [half, low] of [[0.915, 3.93], [0.305, 3.05], [0.305, 3.457]] as const) box(S.frameWhite, -half, half, low, low + 0.045, 0, half > 0.5 ? 0.04 : 0.012);
  box(R.gold, -0.95, 0.95, 2.84, 2.91, -0.02, 0.07);
  // Ring, its bracket and the net.
  const ring = front - d * 0.381, r = 0.236, n = 20;
  const round = (radius: number, high: number, turn: number): P3 => [x + radius * Math.cos(turn), y + high, ring + radius * Math.sin(turn)];
  tube(b, R.goalRed, Array.from({ length: n + 1 }, (_, i) => round(r, 3.048, (i / n) * Math.PI * 2)), 0.009, 6);
  box(R.goalRed, -0.09, 0.09, 2.97, 3.05, -0.15, 0);
  for (let i = 0; i < 10; i++)
    for (const way of [-1, 1]) {
      const a = (i / 10) * Math.PI * 2, step = (way * Math.PI) / 10;
      tube(b, S.frameWhite, [round(r, 3.04, a), round(0.175, 2.84, a + step), round(0.15, 2.62, a + step * 2)], 0.004, 3);
    }
  // Mast, braces to the trusses on either side, and the arms that hold the board.
  tube(b, S.frameWhite, [[x, CHORD + 0.05, back], [x, y + 3.1, back]], 0.075, 10);
  box(S.frameWhite, -0.1, 0.1, 3.05, 3.8, 0.38, 0.62);
  for (const s of [-1, 1]) {
    tube(b, S.frameWhite, [[x, y + 4.9, back], [x + s * COURT.brace, CHORD + 0.05, back]], 0.04, 7);
    for (const h of [3.15, 3.72]) tube(b, S.frameWhite, [[x, y + h, back], [x + s * 0.62, y + h, front + d * 0.05]], 0.025, 6);
  }
  tube(b, R.machine, [[x, y + 4.4, back], [x, CHORD + 0.05, back - d * 3.4]], 0.03, 6);
  beam(b, S.frameWhite, [x - COURT.brace, CHORD, back], [x + COURT.brace, CHORD, back], 0.1, 0.12);
}

/** Two grey steel leaves, as in the photo. They stay shut. */
const doubleDoor = (b: Builder, axis: "x" | "z", at: number, face: 1 | -1, middle: number) => {
  for (const s of [-0.5, 0.5]) shutDoor(b, axis, at, face, middle + s, F, undefined, { skin: R.doorGrey, frame: S.edge });
};

function ballRack(p: Piece) {
  for (const s of [-1, 1]) for (const d of [-0.2, 0.2]) p.tube(S.steel, [[s * 0.62, 0.06, d], [s * 0.62, 1.15, d * 0.8]], 0.016, 6);
  for (const y of [0.24, 0.62, 1]) {
    for (const d of [-0.09, 0.09]) p.tube(S.steel, [[-0.62, y, d], [0.62, y, d]], 0.011, 5);
    // Every fourth place is empty.
    for (let i = 0; i < 5; i++) if ((i + Math.round(y * 5)) % 4) p.b.add(R.ball, ball, new Matrix4().makeScale(0.121, 0.121, 0.121).setPosition(-0.5 + i * 0.25, y + 0.09, 0).premultiply(p.place));
  }
  p.block(-0.66, 0.66, -0.24, 0.24);
}
function bench(p: Piece, long = 2.4) {
  p.box(R.ply, -long / 2, long / 2, 0.4, 0.45, -0.17, 0.17);
  for (const s of [-1, 1]) p.box(R.machine, s * (long / 2 - 0.3) - 0.03, s * (long / 2 - 0.3) + 0.03, 0, 0.4, -0.15, 0.15);
  p.block(-long / 2, long / 2, -0.17, 0.17);
}
/** A ceiling fan with eight pale blades and gold tips (photo). The architect's text names large ceiling fans. Their places are guesses. */
function fan(b: Builder, x: number, z: number) {
  const p = new Piece(b, x, 2.45, z);
  p.drum(S.frameWhite, 0, 0, 0.1, GYM.top - 2.45, 0.04, 8).drum(R.silver, 0, 0, -0.1, 0.12, 0.2, 18);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (r: number, w: number, y: number): P3 => [c * r - s * w, y, s * r + c * w];
    for (const [skin, from, to] of [[S.frameWhite, 0.18, 1.78], [R.gold, 1.78, 2.1]] as const)
      p.sheet(skin, [[at(from, -0.08, 0.02), at(from, 0.08, -0.02)], [at(to, -0.08, 0.02), at(to, 0.08, -0.02)]], 0.012);
  }
}

/** The room between the lounge and the gym: cardio machines behind the glass and wood closets beside them (photo).
 * Its walls are guesses inside the surveyed link. In the photo it is one space with the lounge. */
export function ante(b: Builder) {
  const { w, e, n, s, top } = ANTE;
  b.enter("ante", [w, e, F, top, n, s], [126.4, F + 1.6, -176]);
  // The way in from the lounge, and the glass screen beside it.
  b.reveal(R.white, "x", LOUNGE.e, w, WAY.lounge, false);
  b.floor(R.plank, LOUNGE.e, w, WAY.lounge[0], WAY.lounge[1], F);
  b.reveal(R.white, "x", LOUNGE.e, w, WAY.screen);
  b.wall(R.white, "x", w, 1, n, s, F, top, [WAY.lounge, WAY.screen, WAY.stair]);
  b.reveal(R.white, "x", LOUNGE.e, w, WAY.stair, false);
  b.floor(R.plank, LOUNGE.e, w, WAY.stair[0], WAY.stair[1], F);
  const mat = [127.7, -172.4] as const;
  b.floor(R.plank, w, mat[0], n, s, F);
  b.floor(R.plank, mat[0], e, mat[1], s, F);
  b.floor(R.rubber, mat[0], e, n, mat[1], F);
  b.wall(R.white, "x", e, -1, n, s, F, top, [WAY.hall]);
  b.wall(R.white, "z", s, -1, w, e, F, top);
  b.wall(R.white, "z", n, 1, w, e, F, top, [WAY.gym]);
  b.ceiling(R.tile, w, e, n, s, top);
  b.box(R.panel, e - 0.12, e, F + 0.1, F + 3, -172.8, s);
  for (const [z, i] of [[-166.6, 4], [-168.4, 5], [-170.2, 6]] as const) framed(b, "x", e - 0.12, -1, z, F + 1.65, 0.7, 1.05, i, S.frameBlack);
  shutDoor(b, "z", s, -1, 127.7, F, undefined, { skin: R.ply, lite: "narrow" });
  skirting(b, "x", w, 1, WAY.lounge[1], s, F);
  skirting(b, "x", w, 1, n, WAY.stair[0], F);
  for (const x of [128.45, 129.75]) {
    stepMill(new Piece(b, x, F, -180.45));
    treadmill(new Piece(b, x, F, -178.4));
  }
  // Face the glass across the bike row, clear of the cross-hall and gym lane.
  for (let i = 0; i < 3; i++) elliptical(new Piece(b, 128, F, -176.6 + i * 1.45, Math.PI / 2));
  for (let i = 0; i < 3; i++) spinner(new Piece(b, 129.8, F, -176.6 + i * 1.45, Math.PI / 2));
  for (const x of [126.2, 129.2]) for (let z = -184.4; z < s; z += 2.9) spot(b, x, top, z, 3.4);
  // The end toward the gym: an open way, a concrete column, and glass on a wood base (photo).
  const [x0, x1, low, high] = WAY.gym, middle = (GYM.s + n) / 2;
  b.reveal(R.concrete, "z", GYM.s, n, WAY.gym, false);
  b.floor(R.plank, x0, x1, GYM.s, n, F);
  b.box(R.concrete, GATE.w, GATE.e, low, high, GYM.s, n, { skip: "ud", stop: "wall" });
  b.box(R.panel, GATE.e, x1, F, F + 0.45, GYM.s, n, { skip: "d", stop: "wall" });
  glazing(b, { frame: R.silver, glass: S.glass, axis: "z", at: middle, from: GATE.e, to: x1, low: F + 0.45, high, cuts: [(GATE.e + x1) / 2], bars: [F + 2.6], size: 0.05, deep: 0.09 });
  plate(b, "z", n, 1, 129.2, F + 6.48, ["UPPER GYM"], 2.6, 0.36, { back: "#2b2a2b", ink: "#e6c77f" });
}

/** The gym: three wood courts side by side in front of a wall of glass, under white trusses. */
export function gym(b: Builder) {
  const { w, e, n, s, top } = GYM;
  b.enter("gym", [w, e, F, top, n, s], [155, F + 2, -201]);
  b.floor(R.maple, w, e, n, s, F, [], 6);
  COURT.x.forEach((x) => markings(b, x));

  // Ceiling: pale metal deck.
  const lid = { stop: "lid", density: 4 } as const;
  b.panel(R.deck, [0, top, 0], [1, 0, 0], [0, 0, 1], [[fw, fn], [fe, fn], [fe, s], [fw, s]], [], lid);
  const rise = (y: number) => (top - y) / sin;
  const inset = (y: number) => (top - y) / slope;
  b.panel(R.deck, [0, top, fn], [1, 0, 0], [0, sin, cos], [[fw, 0], [fe, 0], [fe + inset(topE), -rise(topN)], [fw - inset(topW), -rise(topN)], [fw - inset(topW), -rise(topW)]], [], lid);
  b.panel(R.deck, [fe, top, 0], [0, 0, 1], [-cos, sin, 0], [[s, 0], [fn, 0], [fn - inset(topE), -rise(topE)], [s, -rise(topE)]], [], lid);
  b.panel(R.deck, [fw, top, 0], [0, 0, -1], [cos, sin, 0], [[-s, 0], [-fn, 0], [-(fn - inset(topW)), -rise(topW)], [-s, -rise(topW)]], [], lid);

  // North: concrete columns with glass between them, from the floor to 6.3 m. In the photo each bay has four lights in two rows. The
  // outside model has two rows of small windows here, marked as guesses. shell.ts opens them up, bay by bay, where the glass is.
  const bays = GLASS.x.map((x): Hole => [x - GLASS.half, x + GLASS.half, F + 0.08, GLASS.high]);
  b.wall(R.concrete, "z", n, 1, w, e, F, topN, bays, { density: 5 });
  for (const bay of bays) {
    const [x0, x1, low, high] = bay, out = GYM.outer.n;
    b.reveal(R.concrete, "z", n, out, bay);
    // The camera may swing into the recess. The rail keeps the walker out of it.
    b.shapes.face("floor", [[x0, low, out], [x1, low, out], [x1, low, n], [x0, low, n]]);
    glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "z", at: out + 0.18, from: x0, to: x1, low, high, cuts: [1, 2, 3].map((i) => x0 + (i * (x1 - x0)) / 4), bars: [F + 2.7], size: 0.07, deep: 0.12 });
    // What is left of the opening over the glass, seen from outside.
    b.box(R.concrete, x0, x1, high, GLASS.cut, out - 0.03, out + 0.06);
  }
  // Columns with grey pads as high as a player, and a rail from one to the next (photo).
  for (const x of GLASS.x) {
    const column = x - 2.45;
    b.box(R.concrete, column - 0.3, column + 0.3, F, topN, n, n + 0.22, { skip: "nud", stop: "wall" });
    b.box(R.pads, column - 0.33, column + 0.33, F + 0.1, F + 1.95, n, n + 0.28, { skip: "n", stop: "block" });
    rail(b, { line: [[column + 0.3, F, n + 0.12], [Math.min(e, column + 4.6), F, n + 0.12]], post: R.bars, cap: R.bars, cables: 0.19, every: 1.1, capSize: [0.045, 0.045] });
  }

  // The other walls. What is on the south and east ones is a guess: no photo shows them.
  const wall = { stop: "wall", density: 5 } as const;
  const [x0, x1, low, high] = WAY.gym;
  b.panel(R.white, [0, 0, s], [-1, 0, 0], [0, 1, 0], [[-w, F], [-e, F], [-e, topE], [-fe, top], [-fw, top], [-w, topW]], [[[-x0, low], [-x1, low], [-x1, high], [-x0, high]]], wall);
  b.wall(R.white, "x", e, -1, n, s, F, topE, [], { density: 5 });
  const corner = fn - inset(topW);
  b.panel(R.concrete, [w, 0, 0], [0, 0, -1], [0, 1, 0], [[-s, F], [-n, F], [-n, topN], [-corner, topW], [-s, topW]], [], wall);
  // West: a white block with grey doors and a gallery on top (photo). The deck's dark edge is 0.5 m deep and the bars hang down over it.
  // Scaled by the doors, the deck is 3.7 m up. Its depth is a guess. The stair up to it is left out.
  const block = GYM.block, deck = F + 3.7, edge = deck - 0.5;
  b.wall(R.white, "x", block.e, 1, n, block.s, F, edge);
  b.wall(R.white, "z", block.s, 1, w, block.e, F, edge);
  b.box(infill, w, block.e + 0.12, edge, deck, n, block.s + 0.12, { stop: "lid" });
  rail(b, { line: [[block.e + 0.16, deck, n + 0.3], [block.e + 0.16, deck, block.s + 0.16], [w, deck, block.s + 0.16]], post: R.bars, cap: R.bars, bars: 0.11, every: 1.8, capSize: [0.06, 0.05], foot: -0.48 });
  // The wall behind the gallery is cream up to about 6 m, not concrete (photo).
  b.box(R.white, w, w + 0.04, deck, F + 6, n, block.s, { skip: "wd" });
  skirting(b, "x", block.e, 1, n, block.s, F, R.black, 0.12);
  // The brown door round the corner of the block (photo).
  shutDoor(b, "z", block.s, 1, 124.95, F, undefined, { skin: R.ply });
  // The rest of this wall: concrete columns and beams with dark infill between (photo). In the photo it stands behind the glass screen,
  // so that it is this wall, the bay of 5 m and the heights of the infill are guesses.
  const posts = [block.s + 0.3, (block.s + s) / 2, s - 0.3];
  for (const z of posts) b.box(R.concrete, w, w + 0.14, F, topW, z - 0.25, z + 0.25, { skip: "wud" });
  const fill = (skin: Skin, bay: number, y0: number, y1: number) => b.box(skin, w, w + 0.03, y0, y1, posts[bay] + 0.25, posts[bay + 1] - 0.25, { skip: "w" });
  fill(infill, 0, F, F + 3.5);
  fill(acoustic, 0, F + 3.5, F + 5.7);
  fill(infill, 1, F, F + 2.7);
  fill(acoustic, 1, F + 3.5, F + 5.7);
  for (const z of [-200.4, -209.6]) doubleDoor(b, "x", block.e, 1, z);
  exitSign(b, block.e + 0.03, F + 2.5, -200.4, "x");
  for (const x of [146.8, 166.4]) doubleDoor(b, "z", s, -1, x);
  doubleDoor(b, "x", e, -1, -201.2);
  exitSign(b, e - 0.03, F + 2.5, -201.2, "x");
  skirting(b, "z", s, -1, x1, e, F, R.black, 0.12);
  skirting(b, "x", e, -1, n, s, F, R.black, 0.12);
  skirting(b, "x", w, 1, block.s, s, F, R.black, 0.12);
  // Open wooden boxes for bags, under the glass (photo).
  b.box(R.panel, GATE.e, x1, F, F + 0.45, s - 0.42, s, { skip: "sd", stop: "block" });
  for (let i = 0; i < 6; i++) {
    const long = (x1 - GATE.e - 0.04) / 6, a = GATE.e + 0.04 + i * long;
    b.box(S.slatBack, a, a + long - 0.04, F + 0.07, F + 0.4, s - 0.423, s - 0.42, { skip: "wedus" });
  }
  // A scoreboard. The photo has one with HOME and GUEST in front of the screen. Here it hangs where all three courts see it.
  b.box(R.machine, 153.2, 156, F + 4.1, F + 5.3, s - 0.12, s);
  plate(b, "z", s - 0.12, -1, 154.6, F + 4.95, ["HOME          GUEST"], 2.5, 0.36, { back: "#1d1d1f" }, 150);
  plate(b, "z", s - 0.12, -1, 154.6, F + 4.45, ["00    00:00    00"], 2.5, 0.46, { back: "#1d1d1f", ink: "#f0a52c", size: 0.8 }, 150);

  // Goals, and the grey panels that keep players off the glass and the wall behind them (photo, north side).
  for (const x of COURT.x) {
    for (const d of [-1, 1] as const) goal(b, x, COURT.z + d * COURT.long, d);
    b.box(R.pads, x - 1.8, x + 1.8, F + 0.08, F + 1.95, n + 0.5, n + 0.62, { stop: "block" });
    b.box(R.pads, x - 1.8, x + 1.8, F + 0.08, F + 1.95, s - 0.07, s, { skip: "s", stop: "block" });
  }

  // The roof (photo). White trusses stand over the columns, with uprights at even steps and diagonals that rise outward from the middle.
  // Deep beams cross on top of them, one at each upright. On the slopes two rafters stand between every pair of trusses.
  // Twelve steps is a guess, because the photo does not show the south end.
  const white = S.frameWhite, end = s - 0.05, steps = 12;
  const slant = (z: number) => under(z - GYM.outer.n) - 0.12, flat = top - PURLIN - 0.12, bend = fn - PURLIN / slope;
  const roof = (z: number) => Math.min(flat, slant(z));
  const stations = Array.from({ length: steps + 1 }, (_, i) => n + ((end - n) * i) / steps);
  for (const middle of GLASS.x) {
    const x = middle - 2.45;
    beam(b, white, [x, CHORD, n], [x, CHORD, end], 0.2, 0.14);
    beam(b, white, [x, flat, bend], [x, flat, end], 0.18, 0.12);
    beam(b, white, [x, slant(n) - 0.02, n], [x, slant(fn) - 0.02, fn], 0.18, 0.12);
    for (let i = 1; i <= steps; i++) {
      const [p, q] = [stations[i - 1], stations[i]];
      tube(b, white, [[x, CHORD + 0.12, q], [x, roof(q), q]], 0.045, 5);
      // The first step is the slope itself.
      if (i > 1) tube(b, white, i <= steps / 2 ? [[x, roof(p), p], [x, CHORD + 0.12, q]] : [[x, CHORD + 0.12, p], [x, roof(q), q]], 0.04, 5);
    }
  }
  const beams = stations.filter((z) => z > fn && z < end - 0.1);
  for (const z of beams) b.box(white, fw, fe, top - PURLIN, top, z - 0.08, z + 0.08, { skip: "uwe" });
  // Rafters. The north ones are in the photo. Those on the east and west slopes and along the two corners follow the same pattern as a guess.
  const rafter = (from: P3, to: P3) => beam(b, white, from, to, 0.12, 0.2, -0.21);
  for (const middle of GLASS.x) for (const k of [1, 2]) {
    const x = middle - 2.45 + (4.9 * k) / 3;
    if (x > fw && x < fe) rafter([x, topN, n], [x, top, fn]);
  }
  for (const z of beams) {
    rafter([e, topE, z], [fe, top, z]);
    rafter([w, topW, z], [fw, top, z]);
  }
  rafter([e, topE, fn - inset(topE)], [fe, top, fn]);
  rafter([w, topW, corner], [fw, top, fn]);
  // Round ducts (photo): two side by side along the trusses, and one across them near the glass, through the low half of the webs.
  // The photo shows the pair in one bay. Which bay, and a second pair in the other bay with a fan, are guesses.
  const trunk = stations[2] + 0.75;
  tube(b, white, [[fw, 3.85, trunk], [fe, 3.85, trunk]], 0.22, 14);
  for (const x of COURT.between) for (const d of [-1.35, 1.35]) {
    tube(b, white, [[x + d, 4.6, end], [x + d, 4.6, trunk + 1], [x + d, 3.85, trunk]], 0.19, 12);
    for (const z of beams.filter((_, i) => i % 2)) if (z > trunk + 1) tube(b, S.steel, [[x + d, 4.78, z], [x + d, top - PURLIN, z]], 0.008, 3);
  }
  for (const [i, x] of GLASS.x.entries()) {
    for (const z of [-211, -204.9, -198.4, -190.4]) {
      b.box(white, x - 0.62, x + 0.62, 3.5, 3.62, z - 0.32, z + 0.32);
      for (const u of [-0.5, 0.5]) tube(b, S.steel, [[x + u, 3.62, z], [x + u, top, z]], 0.006, 3);
      strip(b, S.cool, x, 3.5, z, 1.16, "x", 6.6, 0.56);
    }
    // Roof lights sit between two beams (photo). They shine as lamps, because the outside model has no openings for them.
    if (x > fw + 1 && x < fe - 1) for (const k of i % 2 ? [3, 6] : [4, 9]) strip(b, S.cool, x, top - 0.005, (stations[k] + stations[k + 1]) / 2, 1.2, "x", 3.4, 2);
  }
  for (const x of COURT.between) {
    fan(b, x, COURT.z);
    // Benches and ball racks stand between the courts, clear of the walk. Number and place are guesses.
    bench(new Piece(b, x - 1.5, F, -193, Math.PI / 2));
    bench(new Piece(b, x - 1.5, F, -208.4, Math.PI / 2));
    ballRack(new Piece(b, x - 0.6, F, -187.2));
  }
  sofa(new Piece(b, w + 0.45, F, (posts[1] + posts[2]) / 2, -Math.PI / 2), R.taupe, S.steel, 1.8);
}
