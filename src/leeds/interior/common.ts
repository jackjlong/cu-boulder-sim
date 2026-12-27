import type { Builder } from "../../interiors/build.ts";
import type { P3 } from "../../interiors/collider.ts";
import { downlight, pane, Piece, strip } from "../../interiors/parts.ts";
import type { Skin } from "../../interiors/skins.ts";
import { lettering, print, notices, S } from "./plan.ts";

/** Skirting along a wall. `face` is the side the room is on. */
export function skirting(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, from: number, to: number, y: number, skin: Skin = S.base, high = 0.1) {
  const t = 0.014 * face;
  if (axis === "x") b.box(skin, Math.min(at, at + t), Math.max(at, at + t), y, y + high, from, to, { skip: "d" + (face > 0 ? "w" : "e") });
  else b.box(skin, from, to, y, y + high, Math.min(at, at + t), Math.max(at, at + t), { skip: "d" + (face > 0 ? "n" : "s") });
}

export const light = (b: Builder, x: number, y: number, z: number, power = 0.55) => downlight(b, S.bulb, S.frameWhite, x, y, z, power);
export const led = (b: Builder, x: number, y: number, z: number, long: number, way: "x" | "z", power = 0.9) => strip(b, S.tube, x, y, z, long, way, power);

/** A shut wooden door with a lever, a frame and a number plate. It stands on the wall at `at`, toward `face`. */
export function shutDoor(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, middle: number, y: number, label?: string, { wide = 0.95, high = 2.13, skin = S.mapleUp as Skin, lite = false as boolean | "narrow", frame = S.frameBlack as Skin, glass = S.brightPane as Skin } = {}) {
  const box = (sk: Skin, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number) => {
    const [a, c] = face > 0 ? [at + d0, at + d1] : [at - d1, at - d0];
    if (axis === "x") b.box(sk, a, c, y0, y1, s0, s1);
    else b.box(sk, s0, s1, y0, y1, a, c);
  };
  const h = wide / 2;
  box(frame, middle - h - 0.06, middle - h, y, y + high + 0.06, 0, 0.05);
  box(frame, middle + h, middle + h + 0.06, y, y + high + 0.06, 0, 0.05);
  box(frame, middle - h, middle + h, y + high, y + high + 0.06, 0, 0.05);
  box(skin, middle - h, middle + h, y + 0.01, y + high, 0, 0.03);
  if (lite) {
    // A tall slot beside the lever on classroom doors, or a full pane. A bead holds the glass.
    const [p, q, low] = lite === "narrow" ? [middle + h - 0.36, middle + h - 0.18, y + 1.2] : [middle - h + 0.16, middle + h - 0.16, y + 0.3];
    box(frame, p - 0.02, q + 0.02, low - 0.02, y + high - 0.18, 0.03, 0.036);
    box(glass, p, q, low, y + high - 0.2, 0.036, 0.04);
  }
  // Kick plate, hinges and closer.
  box(S.edge, middle - h + 0.03, middle + h - 0.03, y + 0.03, y + 0.24, 0.03, 0.033);
  for (const t of [0.25, 1.05, high - 0.25]) box(S.steel, middle - h - 0.012, middle - h + 0.012, y + t - 0.05, y + t + 0.05, 0.03, 0.055);
  box(S.edge, middle - h + 0.06, middle - h + 0.34, y + high - 0.09, y + high - 0.03, 0.03, 0.085);
  box(S.steel, middle + h - 0.12, middle + h - 0.08, y + 0.95, y + 1.12, 0.03, 0.05);
  box(S.steel, middle + h - 0.22, middle + h - 0.08, y + 1.02, y + 1.045, 0.06, 0.08);
  if (label) plate(b, axis, at, face, middle + h + 0.3, y + 1.55, [label], 0.26, 0.16);
}

/** A sign plate on a wall. */
export function plate(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, middle: number, y: number, lines: readonly string[], wide: number, high: number, style: Parameters<typeof lettering>[1] = { back: "#2a2320" }, sharp = 260) {
  const d = at + face * 0.012;
  const side = axis === "z" ? face : -face;
  const u: P3 = axis === "z" ? [side * wide, 0, 0] : [0, 0, side * wide];
  b.picture(S.ink, axis === "z" ? [middle, y, d] : [d, y, middle], u, [0, high, 0], sharp, lettering(lines, style));
}

/** A door leaf for the moving doors: steel or wood frame around glass, with a push bar. */
export const glassLeaf = (frame: Skin, bar: Skin, high = 2.4, stile = 0.11) => (b: Builder, width: number) => {
  const p = new Piece(b, 0, 0, 0);
  const t = 0.022;
  p.box(frame, 0.012, stile, 0.01, high, -t, t);
  p.box(frame, width - stile, width - 0.012, 0.01, high, -t, t);
  p.box(frame, stile, width - stile, 0.01, 0.25, -t, t);
  p.box(frame, stile, width - stile, high - stile, high, -t, t);
  for (const s of [-1, 1]) {
    p.tube(bar, [[stile * 0.6, 1.02, s * 0.075], [width - stile * 0.6, 1.02, s * 0.075]], 0.016, 8);
    p.tube(bar, [[stile * 0.6, 1.02, 0], [stile * 0.6, 1.02, s * 0.075]], 0.012, 5);
    p.tube(bar, [[width - stile * 0.6, 1.02, 0], [width - stile * 0.6, 1.02, s * 0.075]], 0.012, 5);
  }
  pane(b, S.glass, "z", 0, stile, width - stile, 0.25, high - stile, false);
};

export function exitSign(b: Builder, x: number, y: number, z: number, axis: "x" | "z") {
  const wide = 0.32;
  const u: P3 = axis === "z" ? [wide, 0, 0] : [0, 0, -wide];
  const n: P3 = axis === "z" ? [0, 0, 0.012] : [0.012, 0, 0];
  for (const s of [1, -1])
    b.picture(S.ink, [x + n[0] * s, y, z + n[2] * s], [u[0] * s, 0, u[2] * s], [0, 0.17, 0], 220, lettering(["EXIT"], { ink: "#1fd673", back: "#e9f2ea", size: 0.8, weight: 700 }));
}

/** A box on a wall, given along it, up, and out from it toward `face`. */
function onWall(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, skin: Skin, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number) {
  const [a, c] = face > 0 ? [at + d0, at + d1] : [at - d1, at - d0];
  const back = axis === "x" ? (face > 0 ? "w" : "e") : face > 0 ? "n" : "s";
  if (axis === "x") b.box(skin, a, c, y0, y1, s0, s1, { skip: back });
  else b.box(skin, s0, s1, y0, y1, a, c, { skip: back });
}

/** A square air grille on a wall: dark slats in a flat white frame. */
export function grille(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, middle: number, y: number, size = 0.34, wide = size) {
  const [w, h] = [wide / 2, size / 2];
  onWall(b, axis, at, face, S.frameWhite, middle - w - 0.035, middle + w + 0.035, y - h - 0.035, y + h + 0.035, 0, 0.01);
  onWall(b, axis, at, face, S.darkLouvre, middle - w, middle + w, y - h, y + h, 0.01, 0.014);
}

/** A square ceiling diffuser: nested white rings around dark slots. */
export function diffuser(b: Builder, x: number, y: number, z: number, size = 0.56) {
  let drop = 0.004;
  for (const [skin, share] of [[S.frameWhite, 1], [S.bin, 0.84], [S.frameWhite, 0.74], [S.bin, 0.5], [S.frameWhite, 0.4]] as const) {
    const h = (size * share) / 2;
    b.box(skin, x - h, x + h, y - (drop += 0.003), y, z - h, z + h, { skip: "u" });
  }
}

/** Fire sprinklers in a row. */
export function sprinklers(b: Builder, spots: readonly (readonly [x: number, z: number])[], y: number) {
  for (const [x, z] of spots) new Piece(b, x, y, z).drum(S.frameWhite, 0, 0, -0.008, 0, 0.04, 12).drum(S.steel, 0, 0, -0.045, -0.008, 0.011, 6).drum(S.steel, 0, 0, -0.05, -0.045, 0.024, 10);
}

/** A framed print. What hangs in the real halls is not known, so these are plain drawings of the hills. */
export function framed(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, middle: number, y: number, wide = 1.3, high = 0.85, seed = 0, frame: Skin = S.mapleUp) {
  const [w, h] = [wide / 2, high / 2];
  onWall(b, axis, at, face, frame, middle - w - 0.035, middle + w + 0.035, y - h - 0.035, y + h + 0.035, 0, 0.03);
  hang(b, axis, at + face * 0.032, face, middle, y, wide, high, print(seed));
}

/** A pin board with an aluminium edge and a few sheets on it. */
export function pinboard(b: Builder, axis: "x" | "z", at: number, face: 1 | -1, middle: number, y: number, wide = 1.8, high = 1.1, seed = 0) {
  const [w, h] = [wide / 2, high / 2];
  onWall(b, axis, at, face, S.edge, middle - w - 0.025, middle + w + 0.025, y - h - 0.025, y + h + 0.025, 0, 0.022);
  hang(b, axis, at + face * 0.024, face, middle, y, wide, high, notices(seed));
}

function hang(b: Builder, axis: "x" | "z", d: number, face: 1 | -1, middle: number, y: number, wide: number, high: number, draw: Parameters<Builder["picture"]>[5]) {
  const side = axis === "z" ? face : -face;
  b.picture(S.ink, axis === "z" ? [middle, y, d] : [d, y, middle], axis === "z" ? [side * wide, 0, 0] : [0, 0, side * wide], [0, high, 0], 130, draw);
}
