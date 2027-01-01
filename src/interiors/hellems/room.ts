import { LatheGeometry, Matrix4, Vector2 } from "three";
import { Builder, rect, type Flat, type Hole } from "../build.ts";
import type { P3 } from "../collider.ts";
import { beam, chair, flight, glazing, lounger, Piece, pane, postTable, rail, strip } from "../parts.ts";
import type { Skin } from "../skins.ts";
import type { GridBox } from "../surface.ts";
import { exitSign, light, plate, shutDoor, skirting } from "../../leeds/interior/common.ts";
import { S } from "../../leeds/interior/plan.ts";
import { mural } from "./mural.ts";
import { BEAM, columns, DOOR, EAST, ENTRY, FLOOR, HALL, NICHE, porches, RIDGE, roofAt, SKYLIGHT, skylights, SLAB, SOUTH, THIRD, UPPER, VOID, WEST, windows, X } from "./plan.ts";
import { H } from "./skins.ts";

// The way in from the north steps, the terrazzo cross hall and the commons under the opening. See plan.ts for the evidence.
// The gallery and the room behind the truss are only there to be seen from below.

export const grid: GridBox = { min: [-174, 5.6, 109.6], cells: [46, 26, 57], step: 0.5 };
const [vw, ve, vn, vs] = VOID;
const CEILING = { density: 6 };

/** A wall with an arched way through it, down to the floor. */
function archWall(b: Builder, skin: Skin, axis: "x" | "z", at: number, face: 1 | -1, from: number, to: number, middle: number, half: number, spring: number, rise: number) {
  const side = axis === "z" ? face : -face;
  const arc = Array.from({ length: 17 }, (_, i): Flat => [middle - Math.cos((i * Math.PI) / 16) * half, spring + Math.sin((i * Math.PI) / 16) * rise]);
  const line: Flat[] = [[from, FLOOR], [middle - half, FLOOR], ...arc, [middle + half, FLOOR], [to, FLOOR], [to, SLAB], [from, SLAB]];
  b.panel(skin, axis === "z" ? [0, 0, at] : [at, 0, 0], axis === "z" ? [side, 0, 0] : [0, 0, side], [0, 1, 0], line.map(([a, y]): Flat => [a * side, y]), [], { stop: "wall" });
}

/** The inside of an arched way, with a stone pilaster and cap on both sides of the wall. */
function archWay(b: Builder, axis: "x" | "z", at0: number, at1: number, middle: number, half: number, spring: number, rise: number) {
  const p = (s: number, y: number, d: number): P3 => (axis === "z" ? [s, y, d] : [d, y, s]);
  const line: Flat[] = [[middle - half, FLOOR], ...Array.from({ length: 17 }, (_, i): Flat => [middle - Math.cos((i * Math.PI) / 16) * half, spring + Math.sin((i * Math.PI) / 16) * rise]), [middle + half, FLOOR]];
  for (let i = 1; i < line.length; i++) {
    const [[a, y0], [c, y1]] = [line[i - 1], line[i]];
    const quad = [p(a, y0, at0), p(a, y0, at1), p(c, y1, at1), p(c, y1, at0)];
    const skin = i === 1 || i === line.length - 1 ? H.stone : H.plaster;
    // Toward the way itself, whichever the axis.
    b.face(skin, axis === "x" ? quad : [...quad].reverse());
    b.shapes.face("wall", quad);
  }
  const box = (s0: number, s1: number, y0: number, y1: number, d0: number, d1: number) => (axis === "z" ? b.box(H.stone, s0, s1, y0, y1, d0, d1) : b.box(H.stone, d0, d1, y0, y1, s0, s1));
  for (const s of [-1, 1]) {
    const post = (a: number, c: number, y0: number, y1: number, out: number) => box(Math.min(middle + s * a, middle + s * c), Math.max(middle + s * a, middle + s * c), y0, y1, at0 - out, at1 + out);
    post(half - 0.01, half + 0.42, FLOOR, spring - 0.3, 0.07);
    post(half - 0.03, half + 0.45, FLOOR, FLOOR + 0.22, 0.1);
    post(half - 0.03, half + 0.45, spring - 0.3, spring - 0.21, 0.1);
    post(half - 0.05, half + 0.48, spring - 0.21, spring - 0.08, 0.13);
    post(half - 0.08, half + 0.52, spring - 0.08, spring, 0.17);
  }
}

/** Shut double doors of dark glass, in front of a part that is not built. */
function shutPair(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, middle: number, high = 2.45, half = 0.92) {
  const box = (skin: Skin, s0: number, s1: number, y0: number, y1: number, d: number) => {
    const [a, c] = face > 0 ? [at, at + d] : [at - d, at];
    if (axis === "x") b.box(skin, a, c, FLOOR + y0, FLOOR + y1, middle + s0, middle + s1);
    else b.box(skin, middle + s0, middle + s1, FLOOR + y0, FLOOR + y1, a, c);
  };
  box(H.black, -half, half, 0, high, 0.03);
  for (const [a, c] of [[-half + 0.09, -0.06], [0.06, half - 0.09]]) box(H.shut, a, c, 0.24, high - 0.1, 0.036);
  for (const s of [-1, 1]) box(S.steel, s * 0.16 - 0.014, s * 0.16 + 0.014, 0.85, 1.2, 0.09);
}

function entry(b: Builder) {
  const { west, east, north, south, top, run, steps } = ENTRY;
  const rise = (DOOR - FLOOR) / steps, foot = top + (steps - 1) * run;
  b.enter("entry", [west, east, FLOOR, SLAB, north, south], [X, DOOR + 1.5, 113.4]);
  b.floor(H.terrazzo, west, east, north, top, DOOR);
  b.floor(H.terrazzoDark, X - 0.875, X + 0.875, 109.8, north, DOOR);
  // Just outside, over the landing's own stones.
  b.shapes.face("floor", [[X - 1.2, DOOR, 108.9], [X + 1.2, DOOR, 108.9], [X + 1.2, DOOR, 109.85], [X - 1.2, DOOR, 109.85]]);
  for (const s of [-1, 1]) b.shapes.box("wall", X + s * 0.875, X + s * 1.2, DOOR - 0.5, DOOR + 3, 109.75, north);
  b.box(S.mat, X - 1.25, X + 1.25, DOOR, DOOR + 0.012, north + 0.25, top - 0.35, { skip: "d" });
  flight(b, { foot: [X, FLOOR, foot], way: "n", wide: east - west, steps, rise, run, tread: H.terrazzo, riser: H.terrazzoDark, nose: H.black });
  b.floor(H.terrazzo, west, east, foot, south, FLOOR);
  for (const s of [-1, 1]) rail(b, { line: [[X + s * 1.35, DOOR, top - 0.25], [X + s * 1.35, DOOR, top], [X + s * 1.35, FLOOR + rise, foot], [X + s * 1.35, FLOOR, foot + 0.3]], high: 0.95, post: H.black, cap: H.black, bars: 0.13, every: 1.2, capSize: [0.045, 0.04] });
  b.ceiling(H.plaster, west, east, north, south, SLAB);
  b.wall(H.plaster, "z", north, 1, west, east, DOOR - 0.3, SLAB, [[X - 0.875, X + 0.875, DOOR - 0.3, DOOR + 2.95]]);
  b.wall(H.plaster, "x", west, 1, north, south, FLOOR, SLAB);
  b.wall(H.plaster, "x", east, -1, north, south, FLOOR, SLAB);
  archWall(b, H.plaster, "z", south, -1, west, east, X, 1.55, FLOOR + 2.5, 0.95);
  // The dark panel over the leaves, and their frame. PHOTO, April 2026.
  b.box(H.black, X - 0.875, X + 0.875, DOOR + 2.42, DOOR + 2.95, north - 0.09, north + 0.02);
  for (const s of [-1, 1]) b.box(H.black, X + s * 0.85 - 0.03, X + s * 0.85 + 0.03, DOOR, DOOR + 2.42, north - 0.09, north + 0.02);
  exitSign(b, X, DOOR + 2.72, north + 0.05, "z");
  for (const s of [-1, 1]) skirting(b, "z", north, 1, s < 0 ? west : X + 0.95, s < 0 ? X - 0.95 : east, DOOR, H.skirt, 0.15);
  for (const [at, face] of [[west, 1], [east, -1]] as const) {
    skirting(b, "x", at, face, north, top, DOOR, H.skirt, 0.15);
    skirting(b, "x", at, face, foot, south, FLOOR, H.skirt, 0.15);
  }
  plate(b, "x", west, 1, 114.9, FLOOR + 1.65, ["HELLEMS", "ARTS AND SCIENCES"], 1.5, 0.42, { back: "#262523", ink: "#efe7d6" });
  for (const x of [X - 1.9, X, X + 1.9]) for (const z of [111.5, 114.7]) light(b, x, SLAB, z, 0.75);
}

function crossHall(b: Builder) {
  const { north, south, arch, ends } = HALL;
  b.enter("cross hall", [ends[0], ends[1], FLOOR, SLAB, north, south], [X, FLOOR + 1.5, 119.6]);
  b.floor(H.terrazzoDark, WEST, EAST, north, north + 0.45, FLOOR);
  b.floor(H.terrazzo, WEST, EAST, north + 0.45, south - 0.5, FLOOR, [], 9);
  b.floor(H.terrazzoDark, WEST, EAST, south - 0.5, south, FLOOR);
  b.floor(H.terrazzoDark, X - 1.6, X + 1.6, ENTRY.south, north, FLOOR);
  b.ceiling(H.slab, WEST, EAST, north, vn - 0.4, SLAB, [], 6);
  archWall(b, H.plaster, "z", north, 1, WEST, EAST, X, 1.55, FLOOR + 2.5, 0.95);
  archWay(b, "z", ENTRY.south, north, X, 1.55, FLOOR + 2.5, 0.95);
  for (const [at, face, end] of [[WEST, 1, ends[0]], [EAST, -1, ends[1]]] as const) {
    const back = at - face * 0.4, low = Math.min(back, end), high = Math.max(back, end);
    archWall(b, H.plaster, "x", at, face, north, 120.6, arch, 1.35, FLOOR + 2.4, 0.85);
    b.wall(H.plaster, "x", at, face, 120.6, south, FLOOR, SLAB);
    archWay(b, "x", Math.min(at, back), Math.max(at, back), arch, 1.35, FLOOR + 2.4, 0.85);
    // A short piece of the corridor behind each arch, ending at shut doors. GUESS.
    b.floor(H.terrazzo, Math.min(at, end), Math.max(at, end), 116.95, 120.05, FLOOR);
    b.ceiling(H.slab, low, high, 116.95, 120.05, SLAB - 0.3);
    b.wall(H.plaster, "z", 116.95, 1, low, high, FLOOR, SLAB - 0.3);
    b.wall(H.plaster, "z", 120.05, -1, low, high, FLOOR, SLAB - 0.3);
    archWall(b, H.plaster, "x", back, -face as 1 | -1, 116.95, 120.05, arch, 1.35, FLOOR + 2.4, 0.85);
    b.wall(H.plaster, "x", end, face, 116.95, 120.05, FLOOR, SLAB - 0.3);
    shutPair(b, "x", end, face, arch);
    exitSign(b, end + face * 0.3, FLOOR + 2.85, arch, "x");
    light(b, (low + high) / 2 - 0.9, SLAB - 0.3, arch, 0.8);
    light(b, (low + high) / 2 + 0.9, SLAB - 0.3, arch, 0.8);
    // PHOTO: dark glass between the arch and the mural, on the west side.
    if (face === 1) shutPair(b, "x", at, face, 121.45, 2.5, 0.72);
    skirting(b, "z", north, 1, face > 0 ? WEST : X + 2.1, face > 0 ? X - 2.1 : EAST, FLOOR, H.skirt, 0.15);
  }
  for (let x = WEST + 1.1; x < EAST; x += 2.23) for (const z of [118.1, 120.9]) light(b, x, SLAB, z, 0.7);
}

/** One long wall of the commons, with its porch doors and the upper windows behind the gallery. */
function longWall(b: Builder, at: number, face: 1 | -1) {
  const lower = porches.flatMap((z): Hole[] => [[z - 0.6, z + 0.6, FLOOR, FLOOR + 2.3], [z - 0.8, z + 0.8, 9.25, 9.9]]);
  b.wall(H.plaster, "x", at, face, HALL.south, SOUTH, FLOOR, SLAB, lower);
  const out = at - face * 0.11;
  for (const [i, hole] of lower.entries()) {
    const [from, to, low, high] = hole, door = i % 2 === 0, middle = (from + to) / 2;
    b.reveal(H.plaster, "x", at, out, hole, !door);
    glazing(b, { frame: H.black, glass: S.glass, axis: "x", at: out, from, to, low, high, size: door ? 0.1 : 0.05, deep: 0.05, cuts: door ? [] : [-0.4, 0, 0.4].map((d) => middle + d), bars: door ? [FLOOR + 1.02] : [(low + high) / 2] });
    if (!door) continue;
    b.floor(S.mat, Math.min(at, out), Math.max(at, out), from, to, FLOOR);
    // PHOTO: a metal threshold at each porch door, IMG_0679.
    b.box(H.steel, Math.min(at, at + face * 0.08), Math.max(at, at + face * 0.08), FLOOR, FLOOR + 0.012, from, to, { skip: "d" });
    exitSign(b, at + face * 0.05, FLOOR + 2.62, middle, "x");
  }
  let from: number = HALL.south;
  for (const z of [...porches.map((z) => z - 0.6), SOUTH]) {
    skirting(b, "x", at, face, from, z, FLOOR, H.skirt, 0.15);
    from = z + 1.2;
  }
}

function commons(b: Builder) {
  b.enter("commons", [WEST, EAST, FLOOR, SLAB, HALL.south, NICHE], [-162.4, FLOOR + 1.5, 129.2]);
  // PHOTO: pale strip floor with a darker border along the walls, IMG_0679 and First day 0120. Border about 0.34 m.
  const rim = 0.34;
  b.floor(H.border, WEST, EAST, HALL.south, HALL.south + rim, FLOOR);
  b.floor(H.border, WEST, WEST + rim, HALL.south + rim, NICHE - rim, FLOOR);
  b.floor(H.border, EAST - rim, EAST, HALL.south + rim, NICHE - rim, FLOOR);
  b.floor(H.border, WEST, EAST, NICHE - rim, NICHE, FLOOR);
  b.floor(H.oak, WEST + rim, EAST - rim, HALL.south + rim, NICHE - rim, FLOOR, [], 9);
  // Ceiling around the opening. Thin ribs run across, with deep beams from the columns to the long walls.
  b.ceiling(H.slab, WEST, EAST, vn - 0.4, NICHE, SLAB, [rect(vw, ve, vn, vs)], CEILING.density);
  for (let z = 127.6; z < 137; z += 0.62) b.box(H.slab, WEST, EAST, SLAB - 0.17, SLAB, z - 0.07, z + 0.07, { skip: "uwe" });
  // PHOTO: deep board-marked beams, IMG_0679. They stay above the walking camera.
  for (const z of [129.1, 131.6, 134.1]) {
    b.box(H.concrete, WEST, -161.35, BEAM + 0.05, SLAB, z - 0.17, z + 0.17, { skip: "u", stop: "lid" });
    b.box(H.concrete, -159.4, EAST, BEAM + 0.05, SLAB, z - 0.17, z + 0.17, { skip: "u", stop: "lid" });
  }
  b.box(H.concrete, -161.4, -161, BEAM + 0.02, SLAB, vs + 0.4, SOUTH, { skip: "u", stop: "lid" });
  // PHOTO: the opening edges read as pale gallery fascia, IMG_0741 and First day 0120.
  const edge = (x0: number, x1: number, z0: number, z1: number) => b.box(H.plaster, x0, x1, BEAM, UPPER, z0, z1, { stop: "lid" });
  edge(WEST, EAST, vs, vs + 0.4);
  edge(WEST, EAST, vn - 0.4, vn);
  edge(vw - 0.4, vw, vn, vs);
  edge(ve, ve + 0.4, vn, vs);
  for (const [x, z] of columns) {
    b.box(H.concrete, x - 0.225, x + 0.225, FLOOR, SLAB, z - 0.225, z + 0.225, { skip: "ud", stop: "wall" });
    b.box(H.skirt, x - 0.235, x + 0.235, FLOOR, FLOOR + 0.05, z - 0.235, z + 0.235, { skip: "d" });
    // PHOTO: horizontal board-form joints, IMG_0679. Spacing follows the concrete skin, about 0.31 m.
    for (let y = FLOOR + 0.31; y < SLAB - 0.08; y += 0.31) b.box(H.skirt, x - 0.228, x + 0.228, y, y + 0.01, z - 0.228, z + 0.228, { skip: "ud" });
  }
  longWall(b, WEST, 1);
  longWall(b, EAST, -1);

  // South wall: three tall windows in a shallow niche. They look out on the stage of the Mary Rippon Theatre.
  const [n0, n1] = [-166.3, -158.75];
  b.wall(H.plaster, "z", SOUTH, -1, WEST, n0, FLOOR, SLAB);
  b.wall(H.plaster, "z", SOUTH, -1, n1, EAST, FLOOR, SLAB);
  b.wall(H.plaster, "x", n0, 1, SOUTH, NICHE, FLOOR, SLAB);
  b.wall(H.plaster, "x", n1, -1, SOUTH, NICHE, FLOOR, SLAB);
  const holes = windows.map((x): Hole => [x - 0.75, x + 0.75, 7.15, 10]);
  b.wall(H.plaster, "z", NICHE, -1, n0, n1, FLOOR, SLAB, holes);
  for (const [i, hole] of holes.entries()) {
    b.reveal(H.plaster, "z", NICHE, 137.66, hole);
    sash(b, 137.66, windows[i], 7.15, 10, 8);
    // PHOTO: a pale sill under each south window, IMG_0679. The wall below stays plain.
    b.box(H.plaster, windows[i] - 0.82, windows[i] + 0.82, 7.12, 7.18, NICHE - 0.08, NICHE, { skip: "s" });
  }
  skirting(b, "z", NICHE, -1, n0, n1, FLOOR, H.skirt, 0.15);

  // West wall: the big picture. Its place and size are read off the photograph of the reopening.
  b.picture(S.ink, [WEST + 0.012, FLOOR + 1.82, 124.86], [0, 0, -4], [0, 2.9, 0], 210, mural);
  cafe(b);
}

/** Steel window: six panes across, with a heavier post in the middle. */
function sash(b: Builder, at: number, x: number, low: number, high: number, rows: number, half = 0.75) {
  glazing(b, { frame: H.black, glass: S.glass, axis: "z", at, from: x - half, to: x + half, low, high, size: 0.05, deep: 0.05, cuts: [x] });
  for (const k of [-2, -1, 1, 2]) b.box(H.black, x + (k * half) / 3 - 0.012, x + (k * half) / 3 + 0.012, low, high, at - 0.02, at, { skip: "uds" });
  for (let k = 1; k < rows; k++) b.box(H.black, x - half, x + half, low + ((high - low) * k) / rows - 0.012, low + ((high - low) * k) / rows + 0.012, at - 0.02, at, { skip: "wes" });
}

/** The counter with its serving opening open, as in First day 0120. That it is the café is an inference, so the sign is plain. */
function cafe(b: Builder) {
  const [z0, z1, front] = [122.75, 127.05, EAST - 0.75];
  b.box(H.walnutDark, front + 0.04, EAST, FLOOR, FLOOR + 1.02, z0, z1, { skip: "de", stop: "wall" });
  b.shapes.box("block", front + 0.04, EAST, FLOOR, FLOOR + 1.6, z0, z1);
  b.box(H.black, front + 0.07, EAST, FLOOR, FLOOR + 0.1, z0 - 0.01, z1 + 0.01, { skip: "de" });
  for (let i = 0; i < 43; i++) {
    const z = z0 + 0.05 + i * 0.1;
    b.box(H.walnut, front + 0.012 * (i % 3), front + 0.05, FLOOR + 0.1, FLOOR + 1.02, z - 0.042, z + 0.042, { skip: "ude" });
  }
  b.box(H.top, front - 0.04, EAST, FLOOR + 1.02, FLOOR + 1.07, z0 - 0.03, z1 + 0.03, { skip: "e" });
  // PHOTO: open serving recess with a walnut back, a rear counter and a dark equipment block. First day 0120.
  const [a0, a1, y0, y1] = [z0 + 0.2, z1 - 0.45, FLOOR + 1.07, FLOOR + 2.75];
  b.box(H.black, EAST - 0.06, EAST, y0, y0 + 0.04, a0, a1, { skip: "e" });
  b.box(H.black, EAST - 0.06, EAST, y1 - 0.04, y1, a0, a1, { skip: "e" });
  b.box(H.black, EAST - 0.06, EAST, y0, y1, a0, a0 + 0.04, { skip: "e" });
  b.box(H.black, EAST - 0.06, EAST, y0, y1, a1 - 0.04, a1, { skip: "e" });
  b.box(H.walnut, EAST - 0.04, EAST, y0 + 0.04, y1 - 0.04, a0 + 0.04, a1 - 0.04, { skip: "e" });
  b.box(H.walnutDark, EAST - 0.48, EAST - 0.04, FLOOR + 1.07, FLOOR + 1.12, a0 + 0.08, a1 - 0.08, { skip: "e" });
  b.box(H.black, EAST - 0.38, EAST - 0.1, FLOOR + 1.12, FLOOR + 1.52, (z0 + z1) / 2 - 0.35, (z0 + z1) / 2 + 0.35, { skip: "e" });
  b.box(H.walnut, EAST - 0.1, EAST, FLOOR + 2.6, FLOOR + 2.95, z0 + 0.15, z1 - 0.4, { skip: "e" });
  plate(b, "x", EAST - 0.1, -1, (z0 + z1) / 2 - 0.12, FLOOR + 2.77, ["CAFÉ"], 0.8, 0.22, { ink: "#f1e6d0" });
  strip(b, S.tube, EAST - 0.35, SLAB, (z0 + z1) / 2, 3, "z", 0.75);
  // PHOTO: a white door between the counter and the first porch door. First day 0120. Size is judged.
  shutDoor(b, "x", EAST, -1, 127.55, FLOOR, undefined, { skin: H.plaster, frame: H.steel, wide: 0.92, high: 2.15 });
}

/** What is seen through the opening: gallery, black truss, room behind it and the timber roof with its skylights. */
function above(b: Builder) {
  const back = 118.6, ridge = roofAt(RIDGE);
  b.enter("above", [WEST, EAST, UPPER, ridge, back, SOUTH], [RIDGE, UPPER + 2.2, 124.8]);
  b.floor(H.oak, WEST, EAST, back, SOUTH, UPPER, [rect(vw, ve, vn, vs)], 5);
  b.ceiling(H.plaster, WEST, EAST, back, vn - 0.25, THIRD);
  b.wall(H.plaster, "z", back, 1, WEST, EAST, UPPER, THIRD);
  // The white beam of the third level, and dark glass over it.
  b.box(H.plaster, WEST, EAST, THIRD - 0.05, THIRD + 0.8, vn - 0.25, vn, { stop: "lid" });
  const gable = (low: number): Flat[] => [[WEST, low], [EAST, low], [EAST, roofAt(EAST)], [RIDGE, ridge], [WEST, roofAt(WEST)]];
  b.panel(H.plaster, [0, 0, vn - 0.12], [1, 0, 0], [0, 1, 0], gable(THIRD + 0.8), [], { stop: "lid" });
  for (let i = 0; i < 4; i++) {
    const x = vw + i * 1.55;
    b.box(H.black, x, x + 1.55, THIRD + 0.8, THIRD + 1.95, vn - 0.12, vn - 0.07, { skip: "n" });
    b.box(H.shut, x + 0.05, x + 1.5, THIRD + 0.85, THIRD + 1.9, vn - 0.07, vn - 0.065, { skip: "n" });
  }
  // South gable with the upper half of the three windows.
  const holes = windows.map((x): Hole => [x - 0.75, x + 0.75, 11.3, 14.1]);
  b.panel(H.plaster, [0, 0, SOUTH], [-1, 0, 0], [0, 1, 0], gable(UPPER).map(([x, y]): Flat => [-x, y]), holes.map(([a, c, d, e]) => rect(-c, -a, d, e)), { stop: "lid" });
  for (const [i, hole] of holes.entries()) {
    b.reveal(H.plaster, "z", SOUTH, 137.66, hole);
    sash(b, 137.66, windows[i], 11.3, 14.1, 8);
  }
  for (const [at, face] of [[WEST, 1], [EAST, -1]] as const) {
    const sides = porches.map((z): Hole => [z - 0.65, z + 0.65, 11.5, 13.5]), out = at - face * 0.11;
    b.wall(H.plaster, "x", at, face, back, SOUTH, UPPER, roofAt(at), sides, { stop: "lid" });
    for (const hole of sides) {
      const [from, to, low, high] = hole;
      b.reveal(H.plaster, "x", at, out, hole);
      glazing(b, { frame: H.black, glass: S.glass, axis: "x", at: out, from, to, low, high, deep: 0.05, cuts: [-0.33, 0, 0.33].map((d) => (from + to) / 2 + d), bars: [0.5, 1, 1.5].map((d) => low + d) });
    }
    // PHOTO: a glass-fronted room at each end of the gallery, one in a walnut surround.
    const frame = face > 0 ? H.black : H.walnut;
    const flat = (skin: Skin, d: number, z0: number, z1: number, y0: number, y1: number) => b.box(skin, Math.min(at, at + face * d), Math.max(at, at + face * d), y0, y1, z0, z1);
    flat(frame, 0.06, 123.2, 126, UPPER, UPPER + 2.75);
    flat(H.shut, 0.07, 123.35, 125.85, UPPER + 0.08, UPPER + 2.25);
    flat(H.black, 0.08, 124.55, 124.62, UPPER, UPPER + 2.25);
  }
  // Glass guard on three sides, black at its foot and cap.
  const guard = (axis: "x" | "z", at: number, from: number, to: number) => {
    const box = (y0: number, y1: number, d: number) => (axis === "x" ? b.box(H.black, at - d, at + d, y0, y1, from, to) : b.box(H.black, from, to, y0, y1, at - d, at + d));
    box(UPPER - 0.03, UPPER + 0.2, 0.035);
    box(UPPER + 1.08, UPPER + 1.13, 0.028);
    pane(b, S.glass, axis, at, from, to, UPPER + 0.2, UPPER + 1.08, false);
    for (let s = from + 1.5; s < to - 0.5; s += 1.5) axis === "x" ? b.box(H.black, at - 0.016, at + 0.016, UPPER + 0.2, UPPER + 1.08, s - 0.014, s + 0.014) : b.box(H.black, s - 0.014, s + 0.014, UPPER + 0.2, UPPER + 1.08, at - 0.016, at + 0.016);
  };
  guard("x", vw - 0.05, vn, vs);
  guard("x", ve + 0.05, vn, vs);
  guard("z", vn - 0.05, vw, ve);
  // Black steel truss with glass, wall to wall along the south edge.
  const z = vs + 0.2, bay = (EAST - WEST) / 8, chord = 14.75;
  for (const y of [UPPER, chord]) b.box(H.navy, WEST, EAST, y, y + 0.24, z - 0.1, z + 0.1);
  for (let i = 0; i <= 8; i++) {
    const x = Math.min(EAST - 0.07, Math.max(WEST + 0.07, WEST + i * bay));
    b.box(H.navy, x - 0.07, x + 0.07, UPPER + 0.2, roofAt(x) - 0.05, z - 0.08, z + 0.08, { skip: "ud" });
    if (i === 8) continue;
    const up = i % 2 === 0, x1 = WEST + (i + 1) * bay;
    beam(b, H.navy, [x, up ? UPPER + 0.2 : chord, z], [x1, up ? chord : UPPER + 0.2, z], 0.12, 0.17, -0.08);
  }
  pane(b, S.glass, "z", z, WEST, EAST, UPPER + 0.24, chord, false);

  // Timber roof. Boards run down the slope, on white painted beams along the ridge. PHOTO: IMG_0741.
  const [r0, r1] = [vn - 0.12, SOUTH];
  for (const s of [1, -1] as const) {
    const at = s > 0 ? EAST : WEST, dx = at - RIDGE, dy = roofAt(at) - ridge, long = Math.hypot(dx, dy), down: P3 = [dx / long, dy / long, 0];
    const cut = skylights.map((m) => [SKYLIGHT.from, SKYLIGHT.to, m - SKYLIGHT.half, m + SKYLIGHT.half] as const);
    const turned = (t0: number, t1: number, a: number, c: number) => (s > 0 ? rect(t0, t1, a, c) : rect(a, c, t0, t1));
    b.panel(H.deck, [RIDGE, ridge, 0], s > 0 ? down : [0, 0, 1], s > 0 ? [0, 0, 1] : down, turned(0, long, r0, r1), cut.map(([a, c, d, e]) => turned(a, c, d, e)), { stop: "lid", density: 5 });
    const p = (t: number, m: number, up = 0): P3 => [RIDGE + down[0] * t, ridge + down[1] * t + up, m];
    for (const [a, c, d, e] of cut) {
      // Linings of the skylight, its glass, and a lid for the camera.
      const sides: [P3, P3][] = [[p(a, d), p(c, d)], [p(c, d), p(c, e)], [p(c, e), p(a, e)], [p(a, e), p(a, d)]];
      for (const [q, r] of sides) {
        const lift = (v: P3): P3 => [v[0], v[1] + 0.27, v[2]], quad = [q, r, lift(r), lift(q)];
        b.face(H.purlin, s > 0 ? quad : quad.reverse());
      }
      const hole = [p(a, d, 0.26), p(c, d, 0.26), p(c, e, 0.26), p(a, e, 0.26)];
      b.face(S.glass, hole, "glass");
      b.shapes.face("lid", hole);
    }
    for (const t of [0.28, 1.95, 3.7, 5.5]) {
      beam(b, H.purlin, p(t, r0), p(t, r1), 0.14, 0.2, -0.2);
      // PHOTO: black track and spots on the white beams, IMG_0741. Drawn only; the lamps stay on the tie bars.
      beam(b, H.black, p(t, r0 + 0.35, -0.22), p(t, r1 - 0.35, -0.22), 0.035, 0.028, 0);
      for (const m of [124.2, 126.4, 129.6, 132.4]) new Piece(b, p(t, m, -0.28)[0], 0, m).drum(H.black, 0, 0, p(t, m, -0.34)[1], p(t, m, -0.26)[1], 0.035, 10);
    }
  }
  // White tie bars across the opening. Two of them carry spots.
  for (let i = 0; i < 7; i++) {
    const x = vw + 0.25 + i * 0.95;
    b.box(H.steel, x - 0.03, x + 0.03, 15.32, 15.42, vn, z);
    if (i !== 1 && i !== 5) continue;
    for (const m of [123.7, 124.8, 125.9]) {
      new Piece(b, x, 0, m).drum(S.frameWhite, 0, 0, 15.02, 15.3, 0.05, 12);
      light(b, x, 15.02, m, 1.5);
    }
  }
  for (const x of [-167.4, -162.4, -157.6]) light(b, x, THIRD, 120.8, 1.3);
  for (const x of [-166, -159]) for (const m of [129, 133.5]) strip(b, S.tube, x, 14.3, m, 2.6, "z", 0.8);
}

/** Threads of small curved porcelain pieces: a plain stand-in for Jamie Bardsley's "Present Reflections" of 2025.
 * CU gives its size as 25 by 10 by 9 feet. Every piece here is placed by a formula, not copied. */
function threads(b: Builder) {
  b.enter("threads", [vw, ve, FLOOR, 17, vn, vs]);
  const [wide, deep, top] = [3.05, 2.75, 16.6], middle = [-162.5, 124.8];
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 10; j++) {
      const n = i * 10 + j, wave = (k: number) => Math.sin(n * k + k);
      const x = middle[0] + (i / 10 - 0.5) * wide + 0.06 * wave(2.1), z = middle[1] + (j / 9 - 0.5) * deep + 0.06 * wave(3.7);
      const low = 8.98 + 0.75 * (1 + wave(1.3)) * (0.3 + Math.hypot(i / 10 - 0.5, j / 9 - 0.5));
      b.box(H.thread, x - 0.0016, x + 0.0016, low, top, z - 0.0016, z + 0.0016, { skip: "ud" });
      for (let y = low, k = 0; y < top - 0.5; y += 0.4 + 0.12 * Math.sin(n + k * 1.7), k++) {
        const a = n * 1.9 + k * 2.4, [c, s] = [Math.cos(a), Math.sin(a)], r = 0.05 + 0.012 * Math.sin(n + k), w = 0.013;
        // A slice of a cup, like the paring of a nail, hung by its middle.
        const at = (t: number, side: number): P3 => {
          const [u, v] = [Math.sin(t) * r, side * w * Math.cos(t * 1.1)];
          return [x + u * c - v * s, y - (1 - Math.cos(t)) * r * 1.3, z + u * s + v * c];
        };
        for (const [p, q] of [[-1.25, -0.45], [-0.45, 0.45], [0.45, 1.25]]) {
          const quad = [at(p, -1), at(q, -1), at(q, 1), at(p, 1)];
          b.face(H.porcelain, quad);
          b.face(H.porcelain, quad.reverse());
        }
      }
    }
}

/** Middle of the long sofa under the opening. */
export const sofaAt = { x: -162.5, z: 124.6 } as const;
/** Long tables, each with two chairs on both sides. */
export const tables = [[-164.7, 130.6], [-164.7, 133.45], [-159.3, 130.6], [-159.3, 133.45]] as const;
export const chairOut = 0.72;

/** Back-to-back sofa: brown hide seats, a long green roll between them, a half-round table at each end.
 * PHOTO: its two colors and back-to-back form, as noted in docs/research/historic-core.md. DESIGN: the upright channels sewn into
 * seats and roll. GUESS: ten of them, and every size. */
function sofaBody(b: Builder) {
  const s = new Piece(b, sofaAt.x, FLOOR, sofaAt.z), half = 2.3, count = 10, each = (half * 2) / count;
  s.box(H.black, -half, half, 0.01, 0.14, -0.72, 0.72, "d");
  // Side lines, out from the middle and up from the floor.
  const seat: Flat[] = [[0.79, 0.075], [0.855, 0.1], [0.88, 0.17], [0.885, 0.27], [0.875, 0.37], [0.845, 0.425], [0.77, 0.45], [0.46, 0.453], [0.16, 0.445]];
  const arch = Array.from({ length: 11 }, (_, i): Flat => [-Math.cos((i * Math.PI) / 10) * 0.2, 0.665 + Math.sin((i * Math.PI) / 10) * 0.195]);
  const roll: Flat[] = [[-0.19, 0.41], [-0.205, 0.54], ...arch, [0.205, 0.54], [0.19, 0.41]];
  /** One stuffed length after another. Each is full in its middle and drawn in at its seams, toward `core`. */
  const channels = (skin: Skin, line: readonly Flat[], core: Flat, pull: number, side: number) => {
    const at = (u: number, [d, y]: Flat, keep: number): P3 => [u, core[1] + (y - core[1]) * keep, side * (core[0] + (d - core[0]) * keep)];
    for (let i = 0; i < count; i++)
      s.sheet(skin, line.map((point) => [0, 0.05, 0.18, 0.5, 0.82, 0.95, 1].map((t) => at(-half + (i + t) * each, point, 1 - pull * Math.abs(2 * t - 1) ** 5))), 0.004);
    for (const e of [-1, 1]) s.sheet(skin, [1 - pull, 0.01].map((keep) => line.map((point) => at(e * half, point, keep))), 0.004);
  };
  for (const side of [-1, 1]) channels(H.hide, seat, [0.5, 0.28], 0.055, side);
  channels(H.moss, roll, [0, 0.6], 0.07, 1);
  for (const e of [-1, 1]) {
    const fan = Array.from({ length: 25 }, (_, i) => -Math.PI / 2 + (i * Math.PI) / 24);
    const ring = (r: number, y: number) => fan.map((t): P3 => [e * (half + 0.004 + Math.cos(t) * r), y, Math.sin(t) * r]);
    s.sheet(H.black, [ring(0.74, 0.005), ring(0.74, 0.08)], 0.01);
    s.sheet(H.walnutDark, [ring(0.8, 0.06), ring(0.8, 0.39)], 0.02);
    s.sheet(H.tableTop, [ring(0.88, 0.395), ring(0.88, 0.445)], 0.01);
    s.sheet(H.tableTop, [ring(0.88, 0.445), ring(0.001, 0.445)], 0.008);
  }
}

/** Shade of the hanging lamps. DESIGN: about as tall as wide, with full shoulders and a flattened top and foot. */
const LANTERN = { radius: 0.25, half: 0.23 } as const;
const lantern = new LatheGeometry(Array.from({ length: 25 }, (_, i) => {
  const t = -Math.PI / 2 + (i * Math.PI) / 24, round = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62;
  return new Vector2(i % 24 ? LANTERN.radius * round(Math.cos(t)) : 0, LANTERN.half * round(Math.sin(t)));
}), 32);

function furniture(b: Builder) {
  b.enter("furniture", [WEST, EAST, FLOOR, SLAB, HALL.south, NICHE], [-162.4, FLOOR + 1.5, 129.2]);
  const { x, z } = sofaAt;
  b.box(H.rug, x - 3.75, x + 3.75, FLOOR, FLOOR + 0.012, 123.05, 126.2, { skip: "d" });
  sofaBody(b);
  const s = new Piece(b, x, FLOOR, z);
  s.block(-2.3, 2.3, -0.88, 0.88, 1);
  for (const e of [-1, 1]) s.block(e * 2.3, e * 3.1, -0.62, 0.62, 1);
  // Small side tables that reach over the seats.
  for (const [dx, side] of [[-1.7, -1], [0.75, -1], [-0.6, 1], [1.65, 1]]) {
    const t = new Piece(b, x + dx, FLOOR, z + side * 1.17);
    t.drum(H.tableTop, 0, 0, 0.655, 0.68, 0.23, 24, 1.35).drum(H.black, 0.2, 0, 0.02, 0.655, 0.016, 8).drum(H.black, 0.02, 0, 0, 0.02, 0.2, 20, 1.2);
    t.block(-0.24, 0.24, -0.18, 0.18, 0.8);
  }
  for (const [tx, tz] of tables) {
    const t = new Piece(b, tx, FLOOR, tz);
    t.box(H.tableTop, -0.42, 0.42, 0.71, 0.745, -1.08, 1.08);
    for (const a of [-1, 1]) for (const c of [-1, 1]) t.box(H.black, a * 0.36 - 0.025, a * 0.36 + 0.025, 0, 0.71, c * 0.98 - 0.025, c * 0.98 + 0.025, "ud");
    t.block(-0.42, 0.42, -1.08, 1.08);
    for (const side of [-1, 1]) for (const d of [-0.52, 0.52]) chair(new Piece(b, tx + side * chairOut, FLOOR, tz + d, (side * Math.PI) / 2 + 0.07 * Math.sin(tx + tz * 3 + d)), H.shell, H.black);
  }
  for (const [lx, skin, yaw] of [[-168.2, H.rose, 2.5], [-164.0, H.sage, 2.9], [-161.0, H.rose, 3.4], [-156.9, H.sage, 3.8]] as const) lounger(new Piece(b, lx, FLOOR, 136.55, yaw), skin, H.black);
  postTable(new Piece(b, -162.5, FLOOR, 136.7), H.tableTop, H.walnut, H.black, 0.6, 0.6, 0.5);
  // White lanterns in the south half. Their feet stay just above the lamps that light the room.
  for (const gx of [-167, -164.7, -159.3, -157.2]) for (const gz of [130.4, 133.4]) {
    const y = 8.85 + 0.12 * Math.sin(gx * 3 + gz), top = y - 0.2 + LANTERN.half * 2;
    b.add(H.globe, lantern, new Matrix4().makeTranslation(gx, top - LANTERN.half, gz));
    new Piece(b, gx, 0, gz).drum(H.black, 0, 0, top - 0.008, top + 0.022, 0.045, 16).drum(H.black, 0, 0, top + 0.022, SLAB, 0.006, 6).drum(S.frameWhite, 0, 0, SLAB - 0.025, SLAB, 0.06, 16);
    b.lamp(H.globe, [gx, y - 0.21, gz], [0.42, 0, 0], [0, 0, 0.42], 0.8, [1, 0.9, 0.76], false);
  }
  for (const lx of [-168, -165, -159.8, -156.9]) for (const lz of [128.1, 136]) light(b, lx, SLAB, lz, 0.6);
  for (const lx of [-168, -156.9]) for (const lz of [123.8, 125.8]) light(b, lx, SLAB, lz, 0.75);
}

export function* collect(b: Builder) {
  entry(b);
  yield;
  crossHall(b);
  yield;
  commons(b);
  yield;
  above(b);
  yield;
  furniture(b);
  yield;
  threads(b);
}
