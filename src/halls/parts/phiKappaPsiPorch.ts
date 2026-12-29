import { block, facing, steps, turnedShaft, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { brown, cream, creamWall, green, leaf, rail, trim, white } from "./phiKappaPsiFinishes.ts";

// The curved porch of the Phi Kappa Psi house and the entrance behind it. The laser gives the bow of the roof, the floor and
// the stairs. Columns, beam and gutter come from the front view and the 2021 view of the steps.

/** Half the width of the porch, its depth in the middle, and the radius of the bow. */
const HALF = 4.17, DEEP = 2.22, R = 7;
/** The brick on both sides of the stucco stands this far back. */
const BACK = -0.22;
/** Heights above the porch floor: column heads, top of the beam, of the crown under the gutter, and of the gutter. */
const HEAD = 2.19, BEAM = 2.49, CROWN = 2.68, TOP = 3;
const COLUMNS = [-3.57, -1.23, 1.23, 3.57], STAIR = { u: -0.07, wide: 1.86 };

/** Distance from the wall to the bow, `inset` metres inside the edge of the roof. */
const bow = (u: number, inset: number) => DEEP - R + Math.sqrt((R - inset) ** 2 - u * u);
/** The edge from wall to wall. Lines with other insets have their corners at the same places in the list. */
const edge = (inset: number, pieces: number): Pt[] => {
  const half = HALF - inset, line = Array.from({ length: pieces + 1 }, (_, i): Pt => { const u = -half + (2 * half * i) / pieces; return [u, bow(u, inset)]; });
  return [[-half, BACK], ...line, [half, BACK]];
};
/** Runs a profile of [inset, height] along the edge. */
function sweep(sink: Sink, f: Frame, finish: Finish, profile: readonly (readonly [inset: number, v: number])[], pieces: number) {
  for (let i = 1; i < profile.length; i++) {
    const [[a, v0], [b, v1]] = [profile[i - 1], profile[i]], [p, q] = [edge(a, pieces), edge(b, pieces)];
    for (let k = 1; k < p.length; k++)
      sink.face(finish, [f.at(p[k - 1][0], v0, p[k - 1][1]), f.at(p[k][0], v0, p[k][1]), f.at(q[k][0], v1, q[k][1]), f.at(q[k - 1][0], v1, q[k - 1][1])]);
  }
}
/** A level surface inside the edge, in strips from the wall outward. */
function level(sink: Sink, f: Frame, finish: Finish, inset: number, v: number, up: 1 | -1, pieces: number) {
  const line = edge(inset, pieces).slice(1, -1);
  for (let k = 1; k < line.length; k++) sink.face(finish, [[line[k - 1][0], BACK] as Pt, [line[k][0], BACK] as Pt, line[k], line[k - 1]].map(([u, w]) => f.at(u, v, w)), [0, up, 0]);
}
/** Underside of the beam: flat over the columns and a little higher between them. */
const under = (u: number) => {
  const i = COLUMNS.findIndex((c) => c > u);
  if (i < 1) return HEAD;
  const t = (u - COLUMNS[i - 1]) / (COLUMNS[i] - COLUMNS[i - 1]);
  return HEAD + 0.12 * (1 - (2 * t - 1) ** 4);
};
function beam(sink: Sink, f: Frame, pieces: number) {
  const [outer, inner] = [edge(0.32, pieces), edge(0.64, pieces)];
  const at = ([u, w]: Pt, v: number): Vec => f.at(u, v, w);
  const foot = outer.map(([u], k) => (sink.far || k < 2 || k > outer.length - 3 ? HEAD : under(u)));
  for (let k = 1; k < outer.length; k++) {
    const [a, b, c, d] = [outer[k - 1], outer[k], inner[k], inner[k - 1]], [v0, v1] = [foot[k - 1], foot[k]];
    sink.face(cream, [at(a, v0), at(b, v1), at(b, BEAM), at(a, BEAM)]);
    sink.face(cream, [at(c, v1), at(d, v0), at(d, BEAM), at(c, BEAM)]);
    sink.face(cream, [at(a, v0), at(b, v1), at(c, v1), at(d, v0)], [0, -1, 0]);
  }
}

/** The house number on the crown over the stairs. */
function number(sink: Sink, f: Frame) {
  const strokes: Record<string, readonly (readonly [u0: number, u1: number, v0: number, v1: number])[]> = {
    1: [[0.03, 0.05, 0, 0.13]], 3: [[0.055, 0.075, 0, 0.13], [0.01, 0.075, 0, 0.02], [0.02, 0.075, 0.056, 0.074], [0.01, 0.075, 0.11, 0.13]],
  };
  [..."1131"].forEach((c, i) => { for (const [a, b, v0, v1] of strokes[c]) block(sink, "black", f.shift((i - 2) * 0.095), [a, b], [v0, v1], [0, 0.012]); });
}

/** Side light, door and a narrow light in one frame, and the panels under the slit windows. `f` stands on the floor in the middle of the porch. */
function entrance(sink: Sink, f: Frame) {
  const [left, right, high, back] = [-0.96, 0.66, 2.33, -0.16], posts = [left, -0.42, 0.52, right - 0.05];
  const flat = (finish: Finish, u: readonly [number, number], v: readonly [number, number], w: number) =>
    sink.face(finish, [f.at(u[0], v[0], w), f.at(u[1], v[0], w), f.at(u[1], v[1], w), f.at(u[0], v[1], w)], f.out);
  for (const u of posts) block(sink, trim, f, [u, u + 0.05], [0, high], [back - 0.04, -0.05], { top: false, bottom: false });
  block(sink, trim, f, [left, right], [high - 0.06, high], [back - 0.04, -0.045], { top: false });
  block(sink, "concrete", f, [left, right], [-0.02, 0.03], [back - 0.04, 0.02]);
  for (const [a, b] of [[left + 0.05, -0.42], [0.57, right - 0.05]] as const) {
    flat("glass", [a, b], [0.3, high - 0.06], back);
    block(sink, trim, f, [a, b], [0.03, 0.3], [back - 0.02, back + 0.03]);
    sink.quiet = true;
    for (let i = 1; i < 4; i++) block(sink, trim, f, [a, b], [0.3 + i * 0.49 - 0.015, 0.3 + i * 0.49 + 0.015], [back, back + 0.03], { left: false, right: false });
    sink.quiet = false;
  }
  // The 2021 view shows a plain red-brown leaf.
  block(sink, leaf, f, [-0.37, 0.52], [0.03, high - 0.06], [back - 0.05, back + 0.01], { left: false, right: false, top: false, bottom: false });
  sink.quiet = true;
  for (const [v0, v1] of [[0.22, 0.95], [1.12, 2.08]]) {
    block(sink, leaf, f, [-0.22, 0.37], [v0, v1], [back, back + 0.03]);
    sink.tone = [0.8, 0.8, 0.8];
    block(sink, leaf, f, [-0.16, 0.31], [v0 + 0.06, v1 - 0.06], [back, back + 0.036]);
    sink.tone = [1, 1, 1];
  }
  block(sink, "steel", f, [0.4, 0.44], [0.92, 1.2], [back, back + 0.06]);
  sink.quiet = false;
}

/** One slim pipe beside a flight of steps, from post to post. The ends are [distance out, height of the ground]. */
export function handrail(sink: Sink, f: Frame, u: number, head: Pt, foot: Pt) {
  if (sink.far) return;
  const t = 0.022, high = 0.92;
  for (const [w, y] of [head, foot]) block(sink, rail, f, [u - t, u + t], [y - 0.1, y + high], [w - t, w + t], { back: true, bottom: false });
  const at = ([w, y]: Pt, a: number, b: number) => f.at(u + a, y + high - t + b, w), ring: Pt[] = [[-t, -t], [t, -t], [t, t], [-t, t]];
  ring.forEach(([a, b], k) => {
    const [c, d] = ring[(k + 1) % 4], side = (a + c) / (2 * t);
    sink.face(rail, [at(head, a, b), at(head, c, d), at(foot, c, d), at(foot, a, b)], [f.right[0] * side, (b + d) / (2 * t), f.right[2] * side]);
  });
}

/** `x` is the middle of the porch and `z` the stucco wall behind it. */
export const porch = (x: number, z: number, floor: number): Part => (site) => {
  const { sink, ground, wall, low, step } = site, f = facing(x, floor, z, 180), pieces = sink.far ? 8 : 28;
  const outline = (list: readonly Pt[]) => list.map(([u, w]): Pt => { const [px, , pz] = f.at(u, 0, w); return [px, pz]; });
  sweep(sink, f, green, sink.far ? [[0, CROWN], [0, TOP]] : [[0.14, CROWN], [0.08, CROWN], [0.08, 2.8], [0.03, 2.84], [-0.02, 2.92], [-0.02, TOP - 0.03], [0, TOP]], pieces);
  level(sink, f, "gravel", 0, TOP, 1, pieces);
  if (!sink.far) sweep(sink, f, cream, [[0.32, BEAM], [0.24, BEAM + 0.02], [0.2, BEAM + 0.08], [0.2, 2.62], [0.14, CROWN]], pieces);
  beam(sink, f, pieces);
  if (!sink.far) level(sink, f, cream, 0.6, BEAM - 0.02, -1, 8);
  for (const u of COLUMNS) {
    const at = f.at(u, 0, bow(u, 0.48)), r = 0.145;
    wall(outline([[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]): Pt => [u + a, bow(u, 0.48) + b])));
    if (sink.far) turnedShaft(sink, white, at, [[0, r], [HEAD, r]], 5);
    else {
      const c = f.shift(u, 0, bow(u, 0.48));
      block(sink, white, c, [-0.175, 0.175], [0, 0.035], [-0.175, 0.175], { back: true, bottom: false });
      turnedShaft(sink, white, at, [[0.035, 0.165], [0.07, 0.168], [0.09, r], [0.8, r], [HEAD - 0.12, 0.127], [HEAD - 0.105, 0.14], [HEAD - 0.085, 0.14], [HEAD - 0.07, 0.127], [HEAD - 0.035, 0.155]], 20);
      block(sink, white, c, [-0.16, 0.16], [HEAD - 0.035, HEAD], [-0.16, 0.16], { back: true, top: false });
    }
  }
  // The floor and the painted wall under its edge. The stairs stand in front of the middle.
  sweep(sink, f, creamWall, [[0.03, -0.17], [0, -0.17], [0, 0]], pieces);
  level(sink, f, "concrete", 0, 0, 1, pieces);
  const foot = Math.min(ground(x - HALF, z + 1), ground(x + HALF, z + 1)) - floor - 0.5;
  sweep(sink, f, creamWall, [[0.03, foot], [0.03, -0.17]], pieces);
  step(outline(edge(0, 28)), () => floor);
  // A kerb nobody steps over runs along the edge and stops at the stairs.
  for (const s of [-1, 1]) low(outline([[s * HALF, BACK], [s * HALF, bow(HALF, 0)], [s * (HALF - 0.1), bow(HALF, 0)], [s * (HALF - 0.1), BACK]]));
  const gap = [STAIR.u - STAIR.wide / 2, STAIR.u + STAIR.wide / 2], line = edge(0, 28).slice(1, -1);
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1][0], line[k][0]];
    for (const [p, q] of [[a, Math.min(b, gap[0])], [Math.max(a, gap[1]), b]])
      if (q - p > 0.01) low(outline([[p, bow(p, 0.1)], [q, bow(q, 0.1)], [q, bow(q, 0)], [p, bow(p, 0)]]));
  }
  // The top step reaches just past the middle of the bow.
  const landing = 0.35, front = DEEP, bottom = ground(x, z + front + 1.55) + 0.03;
  steps({
    at: [x + STAIR.u, z + front - landing], faces: 180, wide: STAIR.wide, top: floor, landing: landing + 0.02,
    bottom, tread: 0.3, riser: 0.165, cheeks: null, rails: null,
  })(site);
  for (const s of [-1, 1]) handrail(sink, f, STAIR.u + s * (STAIR.wide / 2 - 0.08), [front - 0.05, 0], [front + 1.6, bottom - floor]);
  if (sink.far) return;
  number(sink, f.shift(0, 2.5, DEEP - 0.2));
  entrance(sink, f);
  // The slit windows stand over brown panels.
  for (const s of [-1, 1]) block(sink, brown, f.shift(s * 1.8), [-0.15, 0.15], [0.02, 1.28], [-0.01, 0.015], { bottom: false });
  // A dark lamp under the beam on each side of the door.
  for (const u of [-1.3, 1.3]) turnedShaft(sink, "black", f.at(u, 0, 0.9), [[2.2, 0.03], [2.24, 0.09], [BEAM - 0.02, 0.1]], 10);
  // Joints in the stucco, a keypad, a round grille, and a plank bench.
  sink.quiet = true;
  for (const [a, b] of [[-2.18, -1.95], [-1.65, -1.11], [0.51, 1.65], [1.95, 2.18]] as const) block(sink, "dark", f, [a, b], [1.08, 1.092], [0, 0.002], { left: false, right: false });
  block(sink, "steel", f, [2.24, 2.36], [1.2, 1.42], [-0.2, -0.13]);
  sink.quiet = false;
  sink.face("black", Array.from({ length: 12 }, (_, i) => f.at(-2.8 + 0.15 * Math.cos((i * Math.PI) / 6), 1.2 + 0.15 * Math.sin((i * Math.PI) / 6), -0.17)), f.out);
  block(sink, leaf, f, [1.1, 2.9], [0.36, 0.41], [0.22, 0.52], { back: true });
  for (const u of [1.25, 2.7]) block(sink, leaf, f, [u, u + 0.06], [0, 0.36], [0.26, 0.48], { back: true, bottom: false });
};
