import { block, type Finish, type Frame, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// Dressed limestone of the Tri Delta house: toothed jambs, hood moulds and four-centred arches.
export const stone: Finish = "buff";
const white: Finish = "whitePaint";

/** Half the outline of a four-centred arch, from the springing to the crown and down again. */
export const tudor = (half: number, rise: number, n = 7): Pt[] => {
  const height = (s: number) => rise * (0.6 * Math.sqrt(1 - s * s) + 0.4 * (1 - Math.abs(s)));
  return Array.from({ length: 2 * n + 1 }, (_, i) => {
    // Shorter steps near the springing, where the curve is tight.
    const s = Math.sin(((i / n - 1) * Math.PI) / 2);
    return [s * half, height(s)];
  });
};

/** A raised strip between two points of a wall. */
export function stroke(sink: Sink, f: Frame, [u, v]: Pt, [x, y]: Pt, wide: number, finish: Finish = stone, out = 0.03, back = 0) {
  const r = wide / (2 * Math.hypot(x - u, y - v)), a = (v - y) * r, b = (x - u) * r;
  const corners: Pt[] = [[u - a, v - b], [x - a, y - b], [x + a, y + b], [u + a, v + b]];
  sink.face(finish, corners.map(([i, j]) => f.at(i, j, out)), f.out);
  if (sink.far) return;
  const mid = f.at((u + x) / 2, (v + y) / 2, 0);
  corners.forEach(([i, j], k) => {
    const [m, n] = corners[(k + 1) % 4], here = f.at((i + m) / 2, (j + n) / 2, 0);
    sink.face(finish, [f.at(i, j, back), f.at(m, n, back), f.at(m, n, out), f.at(i, j, out)], [here[0] - mid[0], here[1] - mid[1], here[2] - mid[2]]);
  });
}

/** Skin between two lines with the same number of points. `front` turns each face toward the viewer. */
export function ruled(sink: Sink, finish: Finish, a: readonly Vec[], b: readonly Vec[], front: Vec) {
  for (let i = 1; i < a.length; i++) sink.face(finish, [a[i - 1], a[i], b[i], b[i - 1]], front);
}

/** Closes the corners above an arch inside a square opening, with the underside of the arch. */
export function archHead(sink: Sink, f: Frame, half: number, rise: number, top: number, front: number, back: number, finish: Finish = stone, n = 5) {
  const curve = tudor(half, rise, n).map(([u, v]): Pt => [u, top - rise + v]);
  ruled(sink, finish, curve.map(([u, v]) => f.at(u, v, front)), curve.map(([u]) => f.at(u, top + 0.002, front)), f.out);
  ruled(sink, finish, curve.map(([u, v]) => f.at(u, v, front)), curve.map(([u, v]) => f.at(u, v, back)), [0, -1, 0]);
}

type Dressed = { w: number; v: number; h: number; /** Heights of the jamb stones, as shares, from the sill up. The first one is a long one. */ teeth?: readonly number[]; head?: number; foot?: number; narrow?: number; long?: number; hood?: boolean };
/** The stones round a window. Long and short ones bond with the brick, a splayed sill sheds water and some have a hood mould. */
export function dress(sink: Sink, wall: Frame, u: number, o: Dressed) {
  const { w, v, h, teeth = [0.34, 0.3, 0.36], head = 0.24, foot = 0.17, narrow = 0.17, long = 0.3, hood = false } = o;
  const f = wall.shift(u, v), half = w / 2, out = 0.016, total = teeth.reduce((a, b) => a + b);
  for (const s of [-1, 1]) {
    let from = -foot;
    teeth.forEach((share, i) => {
      const to = i === teeth.length - 1 ? h + head : from + ((h + head + foot) * share) / total, reach = half + (i % 2 ? narrow : long);
      const span = s < 0 ? [-reach, -half] as const : [half, reach] as const;
      const k = 1 - 0.05 * ((i * 7 + Math.round(v * 3 + u * 5)) % 3 + 0.2);
      sink.tone = [k, k, k];
      block(sink, stone, f, span, [from + (i ? 0.007 : 0), to], [0, out]);
      from = to;
    });
  }
  sink.tone = [0.98, 0.98, 0.98];
  block(sink, stone, f, [-half, half], [h, h + head], [0, out]);
  // The sill runs from deep in the opening out to the wall.
  sink.face(stone, [f.at(-half, 0, out + 0.02), f.at(half, 0, out + 0.02), f.at(half, 0.1, -0.2), f.at(-half, 0.1, -0.2)], [0, 1, 0.1]);
  block(sink, stone, f, [-half, half], [-foot, 0], [0, out + 0.02]);
  sink.tone = [1, 1, 1];
  // Two sunk mouldings run round the opening.
  for (const [inset, back] of [[0.035, -0.055], [0.07, -0.125]]) {
    for (const s of [-1, 1]) block(sink, stone, f, s < 0 ? [-half, -half + inset] : [half - inset, half], [0, h], [-0.21, back], { top: false, bottom: false, left: s > 0, right: s < 0 });
    block(sink, stone, f, [-half, half], [h - inset, h], [-0.21, back], { top: false, left: false, right: false });
  }
  if (!hood) return;
  const reach = half + 0.24, y = h + 0.17;
  for (const [x, high, deep] of [[0, 0.055, 0.1], [0.055, 0.05, 0.06]]) {
    const r = reach - x;
    block(sink, stone, f, [-r, r], [y - x - high, y - x], [0, deep]);
    for (const s of [-1, 1]) {
      block(sink, stone, f, s < 0 ? [-r, -r + high] : [r - high, r], [y - 0.36 + x, y - x - high], [0, deep], { top: false });
      if (!x) block(sink, stone, f, s < 0 ? [-r - 0.12, -r] : [r, r + 0.12], [y - 0.36, y - 0.3], [0, deep]);
    }
  }
}

/** A white oriel with a sash in front, a narrow light on each cant, and a shingle cap unless a dormer covers it. */
export function oriel(sink: Sink, wall: Frame, v: number, high: number, cap: Finish | null) {
  const f = wall.shift(0, v), side = 0.72, front = 0.345, deep = 0.42;
  const plan: Pt[] = [[-side + 0.17, 0], [-front, deep], [front, deep], [side - 0.17, 0]];
  const at = ([u, w]: Pt, y: number) => f.at(u, y, w);
  if (sink.far) {
    for (let i = 1; i < 4; i++) sink.face(white, [at(plan[i - 1], 0), at(plan[i], 0), at(plan[i], high), at(plan[i - 1], high)]);
    const g = f.shift(0, 0, deep + 0.02);
    sink.face("glass", [g.at(-0.21, 0.27), g.at(0.21, 0.27), g.at(0.21, high - 0.08), g.at(-0.21, high - 0.08)]);
    if (cap) sink.face(cap, [f.at(-side, high, 0.1), f.at(-front, high, deep + 0.1), f.at(front, high, deep + 0.1), f.at(side, high, 0.1), f.at(0.3, high + 0.4, 0), f.at(-0.3, high + 0.4, 0)], f.out);
    return;
  }
  // Boards on the brick at both sides.
  for (const s of [-1, 1]) block(sink, white, f, s < 0 ? [-side, -side + 0.18] : [side - 0.18, side], [0.03, high], [0, 0.035]);
  for (let i = 1; i < 4; i++) {
    const a = plan[i - 1], b = plan[i], long = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    const n = f.shift((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2).turned(turn);
    const h = long / 2, middle = i === 2, w = middle ? 0.23 : 0.125, lo = 0.24, hi = high - 0.07;
    const cut = (x0: number, x1: number, y0: number, y1: number) => block(sink, white, n, [x0, x1], [y0, y1], [-0.05, 0], { left: false, right: false, top: false, bottom: false });
    cut(-h, h, 0, lo); cut(-h, h, hi, high); cut(-h, -w, lo, hi); cut(w, h, lo, hi);
    block(sink, "glass", n, [-w, w], [lo, hi], [-0.09, -0.06], { left: false, right: false, top: false, bottom: false });
    sink.quiet = true;
    for (const [x0, x1, y0, y1] of [[-w, -w + 0.03, lo, hi], [w - 0.03, w, lo, hi], [-w, w, lo, lo + 0.04], [-w, w, hi - 0.03, hi]]) block(sink, white, n, [x0, x1], [y0, y1], [-0.06, -0.015]);
    const cols = middle ? 3 : 2;
    for (let c = 1; c < cols; c++) block(sink, white, n, [-w + (2 * w * c) / cols - 0.008, -w + (2 * w * c) / cols + 0.008], [lo, hi], [-0.06, -0.04], { top: false, bottom: false });
    for (let r = 1; r < 6; r++) {
      const y = lo + ((hi - lo) * r) / 6, t = middle && r === 3 ? 0.022 : 0.008;
      block(sink, white, n, [-w, w], [y - t, y + t], [-0.06, t > 0.01 ? -0.025 : -0.04], { left: false, right: false });
    }
    sink.quiet = false;
    // Skirting at the foot, a little proud of the panels.
    block(sink, white, n, [-h - 0.01, h + 0.01], [-0.04, 0.12], [-0.05, 0.022], { bottom: false });
  }
  sink.face(white, plan.map((p) => at(p, -0.04)), [0, -1, 0]);
  // Two short brackets carry it.
  for (const u of [-0.26, 0.26]) {
    block(sink, white, f, [u - 0.035, u + 0.035], [-0.14, -0.04], [0, 0.3]);
    block(sink, white, f, [u - 0.035, u + 0.035], [-0.24, -0.14], [0, 0.16]);
  }
  if (!cap) return;
  // The cap: three slopes that meet the wall, over a white fascia.
  const eave: Pt[] = [[-side - 0.06, -0.02], [-side - 0.06, 0.1], [-front - 0.06, deep + 0.12], [front + 0.06, deep + 0.12], [side + 0.06, 0.1], [side + 0.06, -0.02]];
  const crown: Pt[] = [[-0.46, 0], [-0.46, 0], [-0.24, 0.06], [0.24, 0.06], [0.46, 0], [0.46, 0]];
  for (let i = 1; i < eave.length; i++) {
    const out: Vec = [f.nx, 1, f.nz];
    sink.face(cap, [at(eave[i - 1], high + 0.01), at(eave[i], high + 0.01), at(crown[i], high + 0.41), at(crown[i - 1], high + 0.41)], out);
    const p = at(eave[i - 1], high + 0.01), q = at(eave[i], high + 0.01);
    sink.face("metal", [[p[0], p[1] - 0.05, p[2]], [q[0], q[1] - 0.05, q[2]], q, p]);
  }
  sink.face(cap, [at(crown[1], high + 0.41), at(crown[2], high + 0.41), at(crown[3], high + 0.41), at(crown[4], high + 0.41)], [0, 1, 0]);
  sink.face(white, eave.map((p) => at(p, high - 0.04)), [0, -1, 0]);
}
