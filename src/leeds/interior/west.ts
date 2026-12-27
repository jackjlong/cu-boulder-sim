import type { Builder, Hole } from "../../interiors/build.ts";
import type { P3 } from "../../interiors/collider.ts";
import { glazing, pane, Piece } from "../../interiors/parts.ts";
import type { Skin } from "../../interiors/skins.ts";
import { exitSign, light, plate, shutDoor, skirting, sprinklers } from "./common.ts";
import { CEILING, L2, S } from "./plan.ts";

// The way in from the arched north-west porch. The doors, the window and the floor level are the measured ones of the
// outside model. A 2026 photo of the terrace shows, through the window, a pale lit room with two dark upright panes and
// a wall light. The library's access page says that the west entrance leads to an elevator on the south-west side of
// level 2. Everything else is a guess: the depth of the lobby, and the straight corridor from it to the atrium.

const TOP = L2 + CEILING;
/** Inner faces of the lobby. The east one stays inside the outer wall of the lean-to at x 615.45. */
export const LOBBY = { x0: 612.2, x1: 615.3, z0: 344.62, z1: 350 };
/** The corridor runs from the lobby to the west aisle of the atrium. */
export const PASSAGE = { z0: 347.5, z1: 350 };
/** The pair of doors, from the outside model. The leaves end under a row of small lights. */
export const WEST_DOOR = { x: 612.1, z: 347.4, half: 0.95, high: 2 };
const HEAD = -5.4;
/** The fixed leaf south of the pair, and the window in the north wall. */
export const SINGLE: Hole = [349.05, 349.85, L2, HEAD];
export const WINDOW: Hole = [612.225, 613.975, -7.15, -5.34];
/** Level bars of the outside doors, above the floor. */
const BARS = [0.7, 1.35];

/** A black leaf with thin bars, as the outside model draws it. */
export const barredLeaf = (frame: Skin, bar: Skin, high: number) => (b: Builder, width: number) => {
  const p = new Piece(b, 0, 0, 0);
  const [t, stile] = [0.022, 0.09];
  p.box(frame, 0.012, stile, 0.01, high, -t, t);
  p.box(frame, width - stile, width - 0.012, 0.01, high, -t, t);
  p.box(frame, stile, width - stile, 0.01, 0.2, -t, t);
  p.box(frame, stile, width - stile, high - stile, high, -t, t);
  p.box(frame, width / 2 - 0.015, width / 2 + 0.015, 0.2, high - stile, -0.014, 0.014);
  for (const y of BARS) p.box(frame, stile, width - stile, y - 0.015, y + 0.015, -0.014, 0.014);
  for (const s of [-1, 1]) p.tube(bar, [[width - 0.05, 0.85, s * t], [width - 0.05, 0.85, s * 0.075], [width - 0.05, 1.3, s * 0.075], [width - 0.05, 1.3, s * t]], 0.012, 6);
  pane(b, S.glass, "z", 0, stile, width - stile, 0.2, high - stile, false);
};

/** `aisle` is the west wall of the atrium's aisle, where the corridor ends. */
export function westArrival(b: Builder, aisle: number) {
  const { x0, x1, z0, z1 } = LOBBY;
  b.enter("west", [x0, aisle, L2, TOP, z0, z1], [x1, L2 + 1.4, 348.7]);
  const pair: Hole = [WEST_DOOR.z - WEST_DOOR.half, WEST_DOOR.z + WEST_DOOR.half, L2, HEAD];

  b.floor(S.stone, x0, x1, z0, z1, L2);
  b.floor(S.stone, x1, aisle, PASSAGE.z0, z1, L2);
  b.ceiling(S.ceilingTile, x0, x1, z0, z1, TOP);
  b.ceiling(S.ceilingTile, x1, aisle, PASSAGE.z0, z1, TOP);

  // West wall. The jambs reach the outer face, because the walker is held only by these shapes here.
  b.wall(S.white, "x", x0, 1, z0, z1, L2, TOP, [pair, SINGLE]);
  for (const hole of [pair, SINGLE]) {
    b.reveal(S.white, "x", 612, x0, hole, false);
    b.floor(S.stone, 612, x0, hole[0], hole[1], L2);
  }
  // The outer face of this wall, for a camera that looks in from the porch.
  for (const [from, to] of [[z0, pair[0]], [pair[1], SINGLE[0]], [SINGLE[1], z1]]) b.shapes.face("wall", [[612, L2, from], [612, L2, to], [612, TOP, to], [612, TOP, from]]);
  b.shapes.face("wall", [[612, HEAD, z0], [612, HEAD, z1], [612, TOP, z1], [612, TOP, z0]]);
  // The north wall of the porch, with its open doorway, as drawn in wing.ts. It stops the camera only: the outline stops the walker.
  for (const [from, to, low] of [[608.15, 609.425, L2], [609.425, 611.275, -5.27], [611.275, 612, L2]] as const) b.shapes.box("lid", from, to, low, TOP, 344.2, 344.7);
  // The porch outside has its own drawn floor. This one only carries the walker up to the edge of the plan.
  const step: P3[] = [[611.2, L2, pair[1]], [612, L2, pair[1]], [612, L2, pair[0]], [611.2, L2, pair[0]]];
  b.shapes.face("floor", step);
  const { x, high } = WEST_DOOR;
  const middle = WEST_DOOR.z;
  glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "x", at: x, from: pair[0], to: pair[1], low: L2 + high, high: HEAD, cuts: [middle - 0.475, middle, middle + 0.475], size: 0.06, deep: 0.08, stop: false });
  glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "x", at: x, from: SINGLE[0], to: SINGLE[1], low: L2, high: HEAD, cuts: [(SINGLE[0] + SINGLE[1]) / 2], bars: [...BARS.map((h) => L2 + h), L2 + high], size: 0.06, deep: 0.08 });

  // North wall with the window onto the terrace.
  b.wall(S.white, "z", z0, 1, x0, x1, L2, TOP, [WINDOW]);
  b.reveal(S.white, "z", z0, 344.4, WINDOW);
  const third = (WINDOW[1] - WINDOW[0]) / 3;
  const row = (WINDOW[3] - WINDOW[2]) / 3;
  glazing(b, { frame: S.frameBlack, glass: S.glass, axis: "z", at: 344.4, from: WINDOW[0], to: WINDOW[1], low: WINDOW[2], high: WINDOW[3], cuts: [WINDOW[0] + third, WINDOW[1] - third], bars: [WINDOW[2] + row, WINDOW[3] - row], size: 0.05, deep: 0.08 });

  // East wall north of the corridor, the corridor's own walls, and the long south wall.
  b.wall(S.white, "x", x1, -1, z0, PASSAGE.z0, L2, TOP);
  b.wall(S.white, "z", PASSAGE.z0, 1, x1, aisle, L2, TOP);
  b.wall(S.white, "z", z1, -1, x0, aisle, L2, TOP);
  for (const [axis, at, face, from, to] of [
    ["x", x0, 1, z0, pair[0]], ["x", x0, 1, pair[1], SINGLE[0]], ["x", x0, 1, SINGLE[1], z1],
    ["z", z0, 1, x0, x1], ["x", x1, -1, z0, PASSAGE.z0], ["z", PASSAGE.z0, 1, x1, aisle], ["z", z1, -1, x0, aisle],
  ] as const) skirting(b, axis, at, face, from, to, L2, S.stoneBase, 0.15);

  // The photo's two dark panes and wall light. Which wall they are on is a guess.
  for (const s of [-0.46, 0.46]) shutDoor(b, "z", z1, -1, 614.3 + s, L2, undefined, { wide: 0.86, lite: "narrow", skin: S.mapleUp, glass: S.mirrorGlass });
  b.box(S.steel, 613.11, 613.19, L2 + 1.65, L2 + 1.95, z1 - 0.03, z1, { skip: "s" });
  b.box(S.bowl, 613.09, 613.21, L2 + 1.6, L2 + 2, z1 - 0.1, z1 - 0.03, { skip: "s" });
  b.lamp(S.bowl, [613.15, L2 + 1.8, z1 - 0.11], [-0.12, 0, 0], [0, 0.4, 0], 0.5, [1, 0.88, 0.7], false);

  // The elevator stays shut. The access page puts it on this side of the building; its exact place is a guess.
  const lift = 618.6;
  b.box(S.edge, lift - 0.62, lift + 0.62, L2, L2 + 2.22, z1 - 0.03, z1, { skip: "ds" });
  for (const s of [-1, 1]) b.box(S.steel, lift + (s < 0 ? -0.53 : 0.004), lift + (s < 0 ? -0.004 : 0.53), L2 + 0.01, L2 + 2.13, z1 - 0.04, z1 - 0.03, { skip: "ds" });
  b.box(S.edge, lift + 0.85, lift + 0.95, L2 + 0.98, L2 + 1.22, z1 - 0.015, z1, { skip: "s" });
  b.box(S.bulb, lift + 0.885, lift + 0.915, L2 + 1.09, L2 + 1.12, z1 - 0.02, z1 - 0.015, { skip: "s" });
  plate(b, "z", z1, -1, lift + 1.35, L2 + 1.65, ["Elevator", "Library, level 1"], 0.62, 0.26, { back: "#2a2320" });
  plate(b, "z", PASSAGE.z0, 1, 621.6, L2 + 1.75, ["Atrium", "Cafe"], 0.7, 0.36, { back: "#2a2320", size: 0.56 });

  b.box(S.mat, x0 + 0.15, x0 + 2.15, L2, L2 + 0.012, middle - 0.85, middle + 0.85, { skip: "d" });
  exitSign(b, x0 + 0.5, TOP - 0.16, middle, "x");
  for (const [px, pz] of [[613, 345.7], [614.4, 345.7], [613, 348.6], [614.4, 348.6]]) light(b, px, TOP, pz, 1.4);
  for (const px of [616.4, 618.4, 620.4, 622.4]) light(b, px, TOP, 348.75, 1.4);
  sprinklers(b, [[613.7, 347.1], [617.4, 348.75], [621.4, 348.75]], TOP);
}
