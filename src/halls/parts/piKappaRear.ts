import { block, type Finish, type Part, type Pt, type Vec } from "../../kit/index.ts";
import { at, backOf, deckGrey, plot, pt, put, redwood, rust, southOf, trim, way, white, type Span } from "./piKappaFrame.ts";
import { passage } from "./piKappaRoof.ts";
import { fence } from "./piKappaTerrace.ts";
import { bar } from "./fijiShapes.ts";

type Site = Parameters<Part>[0];

// The back of the house, from two photographs of the time before the chapter and the laser scan: a glazed porch upstairs on
// thin posts, a roof deck over it, a steel stair up to both, a wooden ramp to the back door and the kitchen's own door.
export const porch = { south: -2.6, north: 6.65, back: -23.87, front: -21.31, foot: 3.9, sill: 5.34, deck: 6.77 } as const;
export const kitchen = { south: -5.62, back: -20.26, floor: 1.19 } as const;
const posts = [-2.55, -0.45, 1.77, 3.92, 6.55];
/** The steel stair: two flights in one line, with a landing at the porch door. */
export const stair = { w: [-25.05, -24.3], foot: -2.4, landing: [1.3, 2.45], y: 4.05, top: 5.7, deck: 6.72 } as const;

/** Things on the back of the porch and under it. `f` has u reversed: it runs to the south. */
function porchWall({ sink }: Site) {
  const f = backOf(porch.back), glassy = (u: Span, v: Span, w: number) => sink.face("glass", [f.at(u[0], v[0], w), f.at(u[1], v[0], w), f.at(u[1], v[1], w), f.at(u[0], v[1], w)], f.out);
  // White door with a window in two parts.
  block(sink, white, f, [-2.9, -1.98], [4.15, 6.1], [0, 0.05]);
  glassy([-2.72, -2.12], [4.95, 5.98], 0.054);
  if (sink.far) return;
  block(sink, white, f, [-2.72, -2.12], [5.43, 5.49], [0.05, 0.07]);
  sink.quiet = true;
  // Posts between the windows, and the boarded one beside the door.
  for (const u of [-6.45, -5.68, -4.96, -4.22, -3.51, -1.9, -1, -0.38, 0.35, 1.07, 1.77]) block(sink, trim, f, [u - 0.05, u + 0.05], [porch.sill, 6.2], [0, 0.045], { bottom: false });
  block(sink, trim, f, [-6.65, 2.6], [porch.sill - 0.01, porch.sill + 0.06], [0, 0.06]);
  const g = southOf(porch.south);
  block(sink, trim, g, [porch.back, porch.front], [porch.sill - 0.01, porch.sill + 0.06], [0, 0.06]);
  sink.quiet = false;
}

/** The back wall under the porch: a door and a small window in wide dark boards. */
function backDoor({ sink }: Site) {
  const f = backOf(porch.front);
  block(sink, trim, f, [-0.81, 0.62], [1.02, 3.5], [0, 0.04]);
  block(sink, white, f, [-0.47, 0.51], [1.07, 3.14], [0.04, 0.07]);
  block(sink, trim, f, [-4.64, -3], [2.39, 3.4], [0, 0.04]);
  const pane = (u: Span, v: Span, w: number) => sink.face("glass", [f.at(u[0], v[0], w), f.at(u[1], v[0], w), f.at(u[1], v[1], w), f.at(u[0], v[1], w)], f.out);
  pane([-4.2, -3.4], [2.52, 3.2], 0.045);
  if (sink.far) return;
  for (const u of [-0.32, 0.07]) for (const v of [[1.95, 2.33], [2.42, 3]] as Span[]) pane([u, u + 0.28], v, 0.074);
  for (const u of [1.55, 1.95]) block(sink, white, f, [u - 0.13, u + 0.13], [1.95, 2.25], [0, 0.12]);
}

/** One flight between two heights: stringers, treads and double white pipe rails. */
function flight({ sink, low }: Site, a: Pt, b: Pt, w: Span, n: number, high = 0.95) {
  const [[u0, y0], [u1, y1]] = [a, b];
  for (const e of w) bar(sink, white, at(u0, y0 - 0.06, e), at(u1, y1 - 0.06, e), 0.05, 0.28);
  for (const e of w) for (const h of sink.far ? [high] : [high, high * 0.55]) bar(sink, white, at(u0, y0 + h, e), at(u1, y1 + h, e), 0.04);
  for (const [i, e] of w.entries()) {
    const out = i ? 0.08 : -0.08;
    low(plot([Math.min(u0, u1), Math.max(u0, u1)], out > 0 ? [e + 0.04, e + out] : [e + out, e - 0.04]));
  }
  if (sink.far) return;
  for (let i = 1; i < n; i++) {
    const u = u0 + ((u1 - u0) * (i - 0.5)) / n, y = y0 + ((y1 - y0) * i) / n, r = Math.abs(u1 - u0) / n / 2 + 0.02;
    put(sink, rust, [u - r, u + r], [y - 0.035, y], [w[0], w[1]], { left: true, right: true, back: false, front: false });
  }
  for (const e of w) for (const t of [0.02, 0.34, 0.67, 0.98]) {
    const u = u0 + (u1 - u0) * t, y = y0 + (y1 - y0) * t;
    put(sink, white, [u - 0.02, u + 0.02], [y - 0.1, y + high], [e - 0.02, e + 0.02], { top: false, bottom: false });
  }
}

function steelStair(site: Site) {
  const { sink, step, low, ground } = site, { w, foot, landing: [l0, l1], y, top, deck } = stair, mid = (w[0] + w[1]) / 2;
  const start = ground(...pt(foot, mid)) + 0.02;
  flight(site, [foot, start], [l0, y], [w[0], w[1]], 17);
  flight(site, [l1, y], [top, deck], [w[0], w[1]], 13);
  // Landing at the porch door, on brackets from two of the posts.
  put(sink, rust, [l0, l1], [y - 0.05, y], [w[0], porch.back]);
  put(sink, white, [l0, l1], [y - 0.27, y - 0.05], [w[0] - 0.02, w[0] + 0.03]);
  for (const h of sink.far ? [0.95] : [0.95, 0.5]) bar(sink, white, at(l0, y + h, w[0]), at(l1, y + h, w[0]), 0.04);
  const along = (from: number, to: number, y0: number, y1: number) => (px: number, pz: number) => {
    const [ox, oz] = pt(from, mid), [ex, , ez] = way(1, 0, 0);
    return y0 + (y1 - y0) * Math.min(1, Math.max(0, ((px - ox) * ex + (pz - oz) * ez) / (to - from)));
  };
  step(plot([foot, l0], [w[0] - 0.05, w[1] + 0.05]), along(foot, l0, start, y));
  step(plot([l0, l1], [w[0] - 0.05, porch.back]), () => y);
  step(plot([l1, top], [w[0] - 0.05, w[1] + 0.05]), along(l1, top, y, deck));
  // Rails and the porch wall keep the walker on the landing, and the way onto the deck is shut.
  low(plot([l0, l1], [w[0] - 0.09, w[0] - 0.04]));
  low(plot([l0 - 0.1, l1 + 0.1], [porch.back, porch.back + 0.05]));
  for (const u of [l0, l1]) low(plot([u - 0.02, u + 0.02], [w[1] + 0.04, porch.back]));
  low(plot([top, top + 0.05], [w[0] - 0.1, w[1] + 0.1]));
  if (sink.far) return;
  for (const u of [1.77, 3.92]) {
    bar(sink, white, at(u, 3.35, porch.back - 0.06), at(u, y - 0.2, w[0] + 0.1), 0.06);
    bar(sink, white, at(u, 3.1, porch.back - 0.06), at(u, 3.1, w[0] + 0.25), 0.07);
  }
}

function porchPosts({ sink, ground, wall }: Site) {
  for (const u of posts) {
    const w = porch.back - 0.02, foot = ground(...pt(u, w));
    put(sink, white, [u - 0.05, u + 0.05], [foot - 0.2, porch.foot], [w - 0.05, w + 0.05], { top: false, bottom: false });
    if (sink.far) continue;
    put(sink, "concrete", [u - 0.16, u + 0.16], [foot - 0.1, foot + 0.06], [w - 0.16, w + 0.16], { bottom: false });
    wall(plot([u - 0.07, u + 0.07], [w - 0.07, w + 0.07]));
  }
}

/** The deck on the porch roof: grey boards and square balusters. */
function roofDeck(site: Site) {
  const { sink } = site, y = porch.deck, [s, n] = passage.u, look = { high: 0.86, gap: 0.14, thin: 0.035, post: 0.1, top: 0.09, foot: 0.13, stop: false };
  put(sink, deckGrey, [1.22, 6.95], [y - 0.05, y], [-23.8, -22.27], { bottom: false });
  put(sink, trim, [1.22, 6.95], [y - 0.32, y - 0.05], [-23.78, -22.3], { top: false, bottom: false });
  fence(site, deckGrey, [[1.28, y, -21.4], [1.28, y, -23.75], [2.27, y, -23.75], [3.29, y, -23.75], [4.31, y, -23.75], [5.33, y, -23.75]], look);
  fence(site, deckGrey, [[6.9, y, -23.75], [6.9, y, -22.32], [4.9, y, -22.32], [n + 0.05, y, -22.32], [n + 0.05, y + 0.13, -20.95]], look);
  if (!sink.far) put(sink, deckGrey, [s, n], [y - 0.02, y + 0.065], [-22.5, -22.2]);
}

/** Level boards between posts, along points on the floor. */
function boards({ sink, low }: Site, path: readonly Vec[], rows = 6) {
  path.slice(1).forEach((b, i) => {
    const a = path[i], long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / 1.45)), lift = (p: Vec, y: number) => at(p[0], p[1] + y, p[2]);
    const [nu, nw] = [-((b[2] - a[2]) / long) * 0.04, ((b[0] - a[0]) / long) * 0.04];
    low([pt(a[0] + nu, a[2] + nw), pt(b[0] + nu, b[2] + nw), pt(b[0] - nu, b[2] - nw), pt(a[0] - nu, a[2] - nw)]);
    const list = sink.far ? [0.75] : Array.from({ length: rows }, (_, k) => 0.93 - k * 0.17);
    for (const y of list) bar(sink, redwood, lift(a, y), lift(b, y), 0.035, 0.115);
    if (sink.far) return;
    for (let k = 0; k <= n; k++) {
      const [u, y, w] = a.map((v, j) => v + ((b[j] - v) * k) / n);
      put(sink, redwood, [u - 0.045, u + 0.045], [y - 0.6, y + 1], [w - 0.045, w + 0.045], { bottom: false });
    }
  });
}

/** The ramp climbs to the north along the posts, turns, and comes back to the door. Three steps lead up from the kitchen side. */
export const ramp = { outer: [-23.75, -22.6], inner: [-22.5, -21.33], turn: [4.4, 5.8], start: -2.8, door: 1.06, low: 0.64, high: 0.72 } as const;
function woodenRamp(site: Site) {
  const { sink, step, ground } = site, { outer, inner, turn: [t0, t1], start, door, low, high } = ramp;
  const slope = (u0: number, u1: number, y0: number, y1: number, w: Span) => {
    const height = (px: number, pz: number) => {
      const [ox, oz] = pt(u0, 0), [ex, , ez] = way(1, 0, 0);
      return y0 + (y1 - y0) * Math.min(1, Math.max(0, ((px - ox) * ex + (pz - oz) * ez) / (u1 - u0)));
    };
    step(plot([u0, u1], w), height);
    sink.face(redwood, [at(u0, y0, w[0]), at(u1, y1, w[0]), at(u1, y1, w[1]), at(u0, y0, w[1])], [0, 1, 0]);
    for (const [e, s] of [[w[0], -1], [w[1], 1]])
      sink.face(redwood, [at(u0, y0, e), at(u1, y1, e), at(u1, y1 - 0.15, e), at(u0, y0 - 0.15, e)], way(0, 0, s));
  };
  slope(start, t0, low, high, outer);
  slope(t0, t1, high, high, [outer[0], inner[1]]);
  slope(1.1, t0, door, high, inner);
  slope(-1.55, 1.1, door, door, inner);
  // Steps on the south side of the door.
  const foot = ground(...pt(-2.95, -21.9)), rise = (door - foot) / 3;
  for (let i = 1; i < 3; i++) put(sink, redwood, [-1.55 - 0.47 * i, -1.55 - 0.47 * (i - 1)], [foot - 0.1, door - rise * i], [inner[0], inner[1]], { bottom: false });
  const height = (px: number, pz: number) => {
    const [ox, oz] = pt(-1.55, 0), [ex, , ez] = way(-1, 0, 0);
    return door - rise * Math.min(3, Math.max(0, ((px - ox) * ex + (pz - oz) * ez) / 0.47));
  };
  step(plot([-2.96, -1.55], inner), height);
  const o = outer[0] + 0.03, m = inner[0] - 0.04;
  boards(site, [[start - 1.2, low, o], [start, low, o], [0.6, (low + high) / 2, o], [t0, high, o], [t1, high, o], [t1, high, inner[1] - 0.05]]);
  boards(site, [[t0, high, m], [1.1, door, m]], 5);
  boards(site, [[1.1, door, m], [-1.55, door, m], [-2.95, foot + 0.05, m]], 4);
}

/** The kitchen wing's back door with its landing, a wide vent and a window on the south. */
function kitchenWing(site: Site) {
  const { sink, step, low, ground } = site, f = backOf(kitchen.back), y = kitchen.floor, out = -21.3;
  // Frame `f` has u reversed: the door hangs to the south, a dark side light to the north.
  block(sink, trim, f, [3.29, 4.75], [y, 3.4], [0, 0.05]);
  sink.face("glass", [f.at(3.4, y + 0.1, 0.055), f.at(3.76, y + 0.1, 0.055), f.at(3.76, 3.24, 0.055), f.at(3.4, 3.24, 0.055)], f.out);
  block(sink, white, f, [3.79, 4.64], [y + 0.02, 3.24], [0.05, 0.085]);
  for (const v of [[1.86, 2.32], [2.4, 3.06]] as Span[]) sink.face("glass", [f.at(3.96, v[0], 0.09), f.at(4.48, v[0], 0.09), f.at(4.48, v[1], 0.09), f.at(3.96, v[1], 0.09)], f.out);
  put(sink, rust, [-4.72, -2.81], [y - 0.14, y], [out, kitchen.back]);
  step(plot([-4.72, -2.81], [out, kitchen.back]), () => y);
  const foot = ground(...pt(-5.6, -20.8)) + 0.02, rise = (y - foot) / 3;
  for (let i = 1; i < 3; i++) put(sink, "concrete", [-4.72 - 0.28 * i, -4.72 - 0.28 * (i - 1)], [y - rise * i - 0.05, y - rise * i], [out, kitchen.back]);
  const height = (px: number, pz: number) => {
    const [ox, oz] = pt(-4.72, 0), [ex, , ez] = way(-1, 0, 0);
    return y - rise * Math.min(3, Math.max(0, ((px - ox) * ex + (pz - oz) * ez) / 0.28));
  };
  step(plot([-5.56, -4.72], [out, kitchen.back]), height);
  low(plot([-5.56, -2.81], [out - 0.03, out + 0.03]));
  low(plot([-2.84, -2.78], [out, kitchen.back]));
  // White pipe rails.
  const rail = (a: Vec, b: Vec) => { for (const h of sink.far ? [0.86] : [0.86, 0.43]) bar(sink, white, at(a[0], a[1] + h, a[2]), at(b[0], b[1] + h, b[2]), 0.04); };
  rail([-2.81, y, out], [-4.72, y, out]);
  rail([-4.72, y, out], [-5.95, foot - 0.08, out]);
  rail([-2.81, y, out], [-2.81, y, kitchen.back]);
  if (sink.far) return;
  for (const [u, low0] of [[-2.81, 0.5], [-3.76, y], [-4.72, 0.5], [-5.53, 0.4]]) put(sink, white, [u - 0.022, u + 0.022], [low0, (u < -5 ? foot + 0.05 : y) + 0.86], [out - 0.022, out + 0.022], { top: false, bottom: false });
  bar(sink, white, at(-4.74, y - 0.02, out), at(-5.56, foot + 0.12, out), 0.04, 0.24);
  // Extractor: a wide steel pipe with a smaller collar.
  const c: Pt = [-13.4, 3.08], n = 14, tube = (r0: number, r1: number, u0: number, u1: number, finish: Finish = "steel") => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / n) * 2 * Math.PI), p = (t: number, r: number, u: number) => at(u, c[1] + r * Math.sin(t), c[0] + r * Math.cos(t)), t = (a + b) / 2;
      sink.face(finish, [p(a, r0, u0), p(b, r0, u0), p(b, r1, u1), p(a, r1, u1)], way(u0 === u1 ? -1 : 0, Math.sin(t), Math.cos(t)));
    }
  };
  tube(0.24, 0.24, kitchen.south, -5.75);
  tube(0.24, 0.37, -5.75, -5.8);
  tube(0.37, 0.37, -5.8, -6.1);
  tube(0.37, 0.26, -6.1, -6.14);
  tube(0.26, 0.26, -6.14, -6.32);
  tube(0.26, 0, -6.31, -6.31, "dark");
}

export const rear: Part = (site) => {
  porchWall(site);
  backDoor(site);
  porchPosts(site);
  steelStair(site);
  roofDeck(site);
  woodenRamp(site);
  kitchenWing(site);
};
