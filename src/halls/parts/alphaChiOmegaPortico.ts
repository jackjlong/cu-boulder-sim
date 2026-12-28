import { block, type Finish, type Frame, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// The two-storey portico of Alpha Chi Omega. Its roof and depth come from the 2020 laser scan. Mouldings, flutes and the
// letter panel follow the chapter's 2019 magazine photographs, scaled from the 0.4 m columns.

const white: Finish = "paintedWood";
/** Half the frieze, from the wall to its face, and the foot of the beam above the porch floor. */
export const HALF = 4.08, DEEP = 1.58, BEAM = 5.88;
/** Half a column. */
export const SHAFT = 0.2;
/** Middles of the four front columns. Flat ones stand on the wall behind the outer two. */
export const columnOffsets: readonly number[] = [-3.88, -1.79, 1.79, 3.88];
export const columnMiddle = DEEP - SHAFT;
const PILASTER = 0.19;
const SOFFIT = BEAM + 0.53;
// Scan: eaves 9.3 m apart at 19.68, ridge at 20.63.
const EAVE = { half: 4.65, out: 1.93, side: 4.55, front: 1.85 };
const RIDGE = 7.69, SLOPE = 0.206;
/** Shingles and drip edge over the white crown. */
const EDGE = 0.045;
const roofAt = (u: number) => RIDGE - SLOPE * Math.abs(u);

type Step = readonly [out: number, up: number];

/** Carries a side outline around a post: up each step, along every wall of the plan. An open plan leaves its back out. */
function around(sink: Sink, f: Frame, plan: (out: number) => readonly Pt[], steps: readonly Step[], closed: boolean) {
  const rows = steps.map(([out, up]) => plan(out).map(([u, w]) => f.at(u, up, w)));
  for (let i = 1; i < rows.length; i++)
    for (let k = 0; k < rows[i].length - (closed ? 0 : 1); k++) {
      const j = (k + 1) % rows[i].length;
      sink.face(white, [rows[i - 1][k], rows[i - 1][j], rows[i][j], rows[i][k]]);
    }
}
const post = (half: number, w0: number, w1: number) => (out: number): Pt[] => [[half + out, w0 - out], [-half - out, w0 - out], [-half - out, w1 + out], [half + out, w1 + out]];
const bracketed = (half: number, w: number) => (out: number): Pt[] => [[-half - out, 0], [-half - out, w + out], [half + out, w + out], [half + out, 0]];

const FLUTES = 7;
/** One face of a shaft with seven round-headed flutes. The frame lies on the face, and `wide` is half of it. */
function flutedFace(sink: Sink, f: Frame, wide: number, [low, v0, v1, high]: readonly [number, number, number, number]) {
  const plain = (a: number, b: number, c: number, d: number) => sink.face(white, [f.at(a, c), f.at(b, c), f.at(b, d), f.at(a, d)]);
  const pitch = (wide * 2 - 0.04) / FLUTES, r = pitch * 0.33, deep = -0.015, top = v1 + r;
  sink.quiet = true;
  plain(-wide, wide, low, v0);
  plain(-wide, wide, top, high);
  let last = -wide;
  for (let i = 0; i < FLUTES; i++) {
    const u = (i - (FLUTES - 1) / 2) * pitch, a = u - r, b = u + r;
    plain(last, a, v0, top);
    last = b;
    const line: Pt[] = [[a, 0], [u - r * 0.55, deep], [u + r * 0.55, deep], [b, 0]];
    // The hollows see less sky.
    sink.tone = [0.86, 0.86, 0.87];
    for (let k = 1; k < 4; k++) sink.face(white, [f.at(line[k - 1][0], v0, line[k - 1][1]), f.at(line[k][0], v0, line[k][1]), f.at(line[k][0], v1, line[k][1]), f.at(line[k - 1][0], v1, line[k - 1][1])]);
    sink.tone = [1, 1, 1];
    const arc = (k: number): Pt => [u - r * Math.cos((k * Math.PI) / 6), v1 + r * Math.sin((k * Math.PI) / 6)];
    for (let k = 1; k <= 6; k++) {
      const [x0, y0] = arc(k - 1), [x1, y1] = arc(k);
      plainFace(sink, [f.at(x0, y0), f.at(x1, y1), f.at(x1, top), f.at(x0, top)], f.out);
      plainFace(sink, [f.at(x0, y0), f.at(x1, y1), f.at(u, v1, deep)], f.out);
    }
  }
  plain(last, wide, v0, top);
  sink.quiet = false;
}
const plainFace = (sink: Sink, points: readonly Vec[], front: Vec) => sink.face(white, points, front);

const capital: readonly Step[] = [
  [0, -0.35], [0.03, -0.345], [0.036, -0.325], [0.014, -0.305], [0, -0.3], [0, -0.165], [0.014, -0.15], [0.03, -0.12], [0.06, -0.09],
  [0.076, -0.055], [0.078, -0.045], [0.1, -0.04], [0.1, 0],
];
const base: readonly Step[] = [[0.045, 0], [0.045, 0.1], [0.03, 0.115], [0.03, 0.15], [0, 0.17]];

function column(sink: Sink, f: Frame, flat: boolean) {
  const [w0, w1] = flat ? [0, PILASTER] : [-SHAFT, SHAFT];
  if (sink.far) {
    block(sink, white, f, [-SHAFT, SHAFT], [0, BEAM], [w0, w1], { back: !flat, top: false, bottom: false });
    return;
  }
  const plan = flat ? bracketed(SHAFT, w1) : post(SHAFT, w0, w1);
  around(sink, f, plan, base, !flat);
  around(sink, f, plan, capital.map(([out, up]): Step => [out, up + BEAM]), !flat);
  // A plain core throws the shadow. Shadows of the flutes themselves would only flicker.
  block(sink, white, f, [-SHAFT + 0.02, SHAFT - 0.02], [0.17, BEAM - 0.35], [flat ? 0 : w0 + 0.02, w1 - 0.02], { back: !flat, top: false, bottom: false });
  const rows = [0.17, 0.3, BEAM - 0.55, BEAM - 0.35] as const;
  flutedFace(sink, f.shift(0, 0, w1), SHAFT, rows);
  if (!flat) for (const a of [90, 180, 270]) flutedFace(sink, f.turned(a).shift(0, 0, SHAFT), SHAFT, rows);
  else for (const s of [-1, 1]) block(sink, white, f, [-SHAFT, SHAFT], [0.17, BEAM - 0.35], [0, w1], { front: false, top: false, bottom: false, left: s < 0, right: s > 0 });
}

const beam: readonly Step[] = [[0, 0], [0, 0.155], [0.024, 0.165], [0.028, 0.19], [0, 0.2], [0, 0.465], [0.025, 0.48], [0.028, 0.5], [0.05, 0.53]];

function entablature(sink: Sink, f: Frame) {
  const level = (v: number, front: Vec, ...corners: Pt[]) => sink.face(white, corners.map(([u, w]) => f.at(u, v, w)), front);
  const down: Vec = [0, -1, 0], up: Vec = [0, 1, 0];
  around(sink, f, bracketed(HALF, DEEP), (sink.far ? [[0, 0], [0, 0.53]] : beam).map(([out, v]): Step => [out, v + BEAM]), false);
  // Beam from below, its inner faces, and the ceiling behind it.
  const u = HALF - SHAFT * 2, w = DEEP - SHAFT * 2, ceiling = SOFFIT - 0.05;
  level(BEAM, down, [-HALF, w], [HALF, w], [HALF, DEEP], [-HALF, DEEP]);
  for (const s of [-1, 1]) level(BEAM, down, [s * HALF, 0], [s * u, 0], [s * u, w], [s * HALF, w]);
  level(ceiling, down, [-u, 0], [u, 0], [u, w], [-u, w]);
  block(sink, white, f, [-u, u], [BEAM, ceiling], [w, DEEP], { front: false, back: true, left: false, right: false, top: false, bottom: false });
  for (const s of [-1, 1]) sink.face(white, [f.at(s * u, BEAM, 0), f.at(s * u, BEAM, w), f.at(s * u, ceiling, w), f.at(s * u, ceiling, 0)], [-s * f.right[0], 0, -s * f.right[2]]);
  // The board against the brick, with a bead at its foot and halfway up.
  if (!sink.far) for (const [v0, v1, out] of [[0, 0.46, 0.05], [-0.03, 0.02, 0.08], [0.2, 0.235, 0.075], [0.42, 0.47, 0.09]] as const)
    block(sink, white, f, [-u, u], [BEAM + v0, BEAM + v1], [0, out], { left: false, right: false });

  // Broad soffit to the eaves.
  const { side, front } = EAVE;
  level(SOFFIT, down, [-side, DEEP], [side, DEEP], [side, front], [-side, front]);
  for (const s of [-1, 1]) level(SOFFIT, down, [s * side, 0], [s * HALF, 0], [s * HALF, DEEP], [s * side, DEEP]);
  // Level cornice across the front, with a shelf that sheds water back to front.
  const shelf = SOFFIT + 0.15;
  sink.face(white, [f.at(-side, SOFFIT, front), f.at(side, SOFFIT, front), f.at(side, shelf, front), f.at(-side, shelf, front)]);
  sink.face(white, [f.at(-side, shelf, front), f.at(side, shelf, front), f.at(side, shelf + 0.05, DEEP), f.at(-side, shelf + 0.05, DEEP)], up);
  if (!sink.far) block(sink, "steel", f, [-side + 0.1, side - 0.1], [shelf, shelf + 0.012], [front - 0.02, front + 0.012], { left: false, right: false });

  // Gable: a deep raking cornice over a flat white field.
  const rake = (v: number) => (x: number) => roofAt(x) - v;
  // Where the mouldings step out in front they grow as much to the sides, so that they meet those of the eaves at the corner.
  const strip = (a: (x: number) => number, w0: number, b: (x: number) => number, w1: number, facing?: Vec, short = 0) => {
    const [p, q] = [w0, w1].map((w) => side - short + Math.max(0, w - front));
    for (const s of [-1, 1]) sink.face(white, [f.at(s * p, a(p), w0), f.at(0, a(0), w0), f.at(0, b(0), w1), f.at(s * q, b(q), w1)], facing);
  };
  const foot = rake(0.29), crown = rake(0.125), lip = rake(EDGE - 0.005);
  strip(foot, front, crown, front, f.out);
  if (sink.far) strip(crown, front, lip, front, f.out);
  else {
    strip(crown, front, rake(0.115), front + 0.02, [f.nx, -1, f.nz]);
    strip(rake(0.115), front + 0.02, rake(0.095), front + 0.02, f.out);
    strip(rake(0.095), front + 0.02, rake(0.05), front + 0.05, [f.nx, -1, f.nz]);
    strip(rake(0.05), front + 0.05, lip, front + 0.05, f.out);
  }
  strip(foot, front, foot, DEEP, down);
  sink.face(white, [f.at(-side, shelf, DEEP), f.at(side, shelf, DEEP), f.at(side, foot(side), DEEP), f.at(0, foot(0), DEEP), f.at(-side, foot(side), DEEP)], f.out);
  if (!sink.far) {
    strip(rake(0.35), DEEP + 0.025, foot, DEEP + 0.025, f.out, 0.6);
    strip(rake(0.35), DEEP + 0.025, rake(0.35), DEEP, down, 0.6);
  }

  // Eaves back to the brick, then the shingles.
  const eaveTop = roofAt(EAVE.half) - EDGE + 0.005;
  for (const s of [-1, 1]) {
    const out: Vec = [s * f.right[0], 0, s * f.right[2]];
    const run = (u0: number, v0: number, u1: number, v1: number) => sink.face(white, [f.at(s * u0, v0, 0), f.at(s * u0, v0, front + u0 - side), f.at(s * u1, v1, front + u1 - side), f.at(s * u1, v1, 0)], out);
    if (sink.far) run(side, SOFFIT, side, eaveTop);
    else {
      const [a, b] = [side + 0.02, side + 0.05];
      run(side, SOFFIT, side, crown(side));
      run(side, crown(side), a, rake(0.115)(a));
      run(a, rake(0.115)(a), a, rake(0.095)(a));
      run(a, rake(0.095)(a), b, rake(0.05)(b));
      run(b, rake(0.05)(b), b, lip(b));
    }
  }
}

/** Dark shingles over the gable, back to the parapet. */
function roof(sink: Sink, f: Frame, cover: Finish) {
  const { half, out } = EAVE;
  for (const s of [-1, 1]) {
    const n: Vec = [s * f.right[0] * SLOPE, 1, s * f.right[2] * SLOPE];
    sink.face(cover, [f.at(0, RIDGE, 0), f.at(0, RIDGE, out), f.at(s * half, roofAt(half), out), f.at(s * half, roofAt(half), 0)], n);
    const low = roofAt(half) - EDGE, far = half - 0.1, back = out - 0.1;
    sink.face("black", [f.at(0, RIDGE, out), f.at(0, RIDGE - EDGE, out), f.at(s * half, low, out), f.at(s * half, roofAt(half), out)], f.out);
    sink.face("black", [f.at(s * half, roofAt(half), 0), f.at(s * half, roofAt(half), out), f.at(s * half, low, out), f.at(s * half, low, 0)], [s * f.right[0], 0, s * f.right[2]]);
    if (sink.far) continue;
    sink.face("black", [f.at(0, RIDGE - EDGE, out), f.at(0, RIDGE - EDGE, back), f.at(s * half, low, back), f.at(s * half, low, out)], [0, -1, 0]);
    sink.face("black", [f.at(s * half, low, 0), f.at(s * half, low, out), f.at(s * far, low, out), f.at(s * far, low, 0)], [0, -1, 0]);
  }
}

/** A board with a sunk field and a mitred moulding around it. The frame stands in the middle of its foot. */
function panel(sink: Sink, f: Frame, half: number, high: number, deep: number) {
  if (sink.far) return block(sink, white, f, [-half, half], [0, high], [-deep, 0], { back: true });
  const ring = (inset: number, w: number) => [[-half + inset, inset], [half - inset, inset], [half - inset, high - inset * 0.85], [-half + inset, high - inset * 0.85]].map(([u, v]) => f.at(u, v, w));
  const rows = [ring(0, 0), ring(0.15, 0), ring(0.165, -0.012), ring(0.185, -0.012), ring(0.205, -0.03)];
  for (let i = 1; i < rows.length; i++) for (let k = 0; k < 4; k++) sink.face(white, [rows[i - 1][k], rows[i - 1][(k + 1) % 4], rows[i][(k + 1) % 4], rows[i][k]]);
  sink.face(white, rows[rows.length - 1]);
  block(sink, white, f, [-half, half], [0, high], [-deep, 0], { front: false, back: true });
  block(sink, white, f, [-half, half], [high - 0.03, high + 0.012], [-deep - 0.015, 0.018], { back: true, left: false, right: false });
}

/** The balcony between the middle columns: a white beam, an open slot, then the lettered panel. */
function balcony(sink: Sink, f: Frame) {
  const half = 1.79 - SHAFT, front = DEEP - 0.05, deck = 2.78, foot = 2.61, high = 0.92, side = half - 0.1;
  panel(sink, f.shift(0, foot, front), half, high, 0.06);
  block(sink, white, f, [-half, half], [2.36, 2.52], [front - 0.26, front], { back: true, left: false, right: false });
  block(sink, white, f, [-half, half], [deck - 0.1, deck], [0, front - 0.06], { left: false, right: false });
  for (const s of [-1, 1]) {
    const g = f.shift(s * side, 0, 0).turned(-90 * s), long = DEEP - SHAFT * 2;
    panel(sink, g.shift((-s * long) / 2, foot), long / 2, high, 0.06);
    block(sink, white, f, [Math.min(s * half, s * (half - 0.14)), Math.max(s * half, s * (half - 0.14))], [2.36, 2.52], [0, front - 0.26], { back: true });
    if (!sink.far) for (const w of [0.05, long - 0.05]) block(sink, white, f, [s * side - 0.04, s * side + 0.04], [2.52, foot], [w - 0.04, w + 0.04], { back: true });
  }
  if (sink.far) return;
  letters(sink, f.shift(0, foot + 0.21, front - 0.03));
}

/** Alpha, Chi and Omega in black, with thick and thin strokes. They stand just clear of the panel. */
function letters(sink: Sink, f: Frame) {
  const black: Finish = "black", high = 0.62;
  sink.quiet = true;
  const shape = (points: readonly Pt[]) => {
    const front = points.map(([u, v]) => f.at(u, v, 0.05)), back = points.map(([u, v]) => f.at(u, v, 0.03));
    sink.face(black, front, f.out);
    points.forEach(([u, v], i) => {
      const j = (i + 1) % points.length, [x, y] = points[j];
      sink.face(black, [front[i], front[j], back[j], back[i]], [(y - v) * f.right[0], u - x, (y - v) * f.right[2]]);
    });
  };
  const bar = (u: number, v: number, x: number, y: number, wide: number) => shape([[u - wide / 2, v], [u + wide / 2, v], [x + wide / 2, y], [x - wide / 2, y]]);
  const foot = (u: number, v: number, wide = 0.17) => shape([[u - wide / 2, v], [u + wide / 2, v], [u + wide / 2, v + 0.03], [u - wide / 2, v + 0.03]]);
  const a = -1.03;
  bar(a - 0.19, 0, a + 0.005, high, 0.036);
  bar(a + 0.18, 0, a - 0.012, high, 0.082);
  shape([[a - 0.125, 0.195], [a + 0.13, 0.195], [a + 0.118, 0.232], [a - 0.113, 0.232]]);
  foot(a - 0.19, 0, 0.185);
  foot(a + 0.19, 0, 0.19);
  bar(0.185, 0, -0.18, high, 0.088);
  bar(-0.19, 0, 0.18, high, 0.036);
  for (const [u, v] of [[-0.19, 0], [0.19, 0], [-0.18, high - 0.03], [0.185, high - 0.03]]) foot(u, v);
  // Omega: a ring that swells at both sides, open at the foot.
  const o = 1.0, n = 22;
  const ring = (i: number): [Pt, Pt] => {
    const t = ((-52 + (284 * i) / n) * Math.PI) / 180, thick = 0.028 + 0.056 * Math.cos(t) ** 2;
    const at = (k: number): Pt => [o + Math.cos(t) * (0.262 - k), 0.355 + Math.sin(t) * (0.27 - k)];
    return [at(0), at(thick)];
  };
  for (let i = 0; i < n; i++) {
    const [p, q] = ring(i), [r, s] = ring(i + 1);
    shape([p, r, s, q]);
  }
  for (const s of [-1, 1]) {
    shape([[o + s * 0.075, 0], [o + s * 0.26, 0], [o + s * 0.26, 0.042], [o + s * 0.075, 0.042]]);
    shape([[o + s * 0.118, 0.04], [o + s * 0.152, 0.04], [o + s * 0.161, 0.143], [o + s * 0.131, 0.181]]);
  }
  sink.quiet = false;
}

/** `f` faces the street from the brick, with its origin on the porch floor in the middle of the door. */
export function portico(sink: Sink, f: Frame, cover: Finish) {
  for (const u of columnOffsets) column(sink, f.shift(u, 0, columnMiddle), false);
  for (const u of [columnOffsets[0], columnOffsets[3]]) column(sink, f.shift(u), true);
  entablature(sink, f);
  roof(sink, f, cover);
  balcony(sink, f);
}
