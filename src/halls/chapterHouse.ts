import {
  balcony, beside, block, blocks, box, chimney, facing, Frame, gable, hallSite, hip, middle, open, punched, railing, row, serviceDoor, steps, woodDoors,
  type Edges, type FaceSpec, type Finish, type Mass, type Opening, type Part, type Pt, type Sink, type Vec,
} from "../kit/index.ts";
import { coat, paint, toned, underLeaves, yardParts } from "./parts/houseYard.ts";
import { chapter } from "../hill/chapter.ts";
import { greekStrokes, greekWidth, type Stroke } from "../hill/greek.ts";
import { letters } from "./parts/south.ts";

// The party house on Pleasant Street, University Hill. Outside only. Its name comes from src/hill/chapter.ts.
// Measured: outline from OpenStreetMap, heights of the ground from USGS. Everything above the ground is read from
// photographs of 2005 to 2014 and good to about 0.5 m: docs/research/party-house.md.
// GUESS: the windows of the north and east sides behind the ivy, and the size of the sun room and the west deck.

/** Main floor and porch, eight risers above the front walk. */
const F = 10.2;
const [W, E, N, S] = [-700.5, -683.65, -120.5, -109.6];
/** Edge of the porch, front of the two gables, and middle of the front. */
const porch = -106.3, front = -108.75, X = -692.07;
/** Middle and half width of the front gables, from the middle of the house. */
const wing = 5.92, half = 2.2;
const deckAt = 3.3, brickTop = 6.02, eave = 7.75, ridge = 11.2;

const brick = blocks({ high: 0.07, long: 0.21, gap: 0.01, rough: 0.35, vary: 0.22, joint: [0.25, 0.19, 0.15], mix: [{ color: [0.25, 0.066, 0.036], share: 4 }, { color: [0.19, 0.048, 0.03], share: 3 }, { color: [0.31, 0.095, 0.05], share: 2 }] });
const rubble = blocks({ high: 0.12, long: 0.25, gap: 0.03, rough: 1.1, vary: 0.26, broken: true, joint: [0.2, 0.15, 0.11], mix: [{ color: [0.42, 0.25, 0.16], share: 4 }, { color: [0.34, 0.165, 0.11], share: 3 }, { color: [0.48, 0.34, 0.23], share: 2 }] });
const roseShingle = blocks({ high: 0.14, long: 0.3, gap: 0.006, rough: 0.3, vary: 0.2, joint: [0.12, 0.06, 0.05], mix: [{ color: [0.4, 0.19, 0.14], share: 3 }, { color: [0.31, 0.14, 0.11], share: 2 }, { color: [0.45, 0.26, 0.19], share: 2 }] });
const stucco = paint(0.27, 0.31, 0.32), white = paint(0.74, 0.735, 0.7);
const ink: Vec = [0.04, 0.04, 0.045], gold: Vec = [1.27, 0.76, 0.16], grey: Vec = [0.54, 0.62, 0.64];

const edges: Edges = { edge: white, soffit: white, gutter: white, thick: 0.24 };

// ---- Windows and doors ----

const trim = { finish: white, wide: 0.12, out: 0.05 } as const, ledge = { finish: white, high: 0.08, out: 0.08, horn: 0.06 } as const;
const sash = (w: number, h: number, lights: readonly [number, number] = [3, 4], cols = 1): Opening =>
  punched({ w, h, deep: 0.1, cols, stone: 0.13, stoneFinish: white, surround: trim, sill: ledge, fill: { kind: "sash", finish: white, frame: 0.05, bar: 0.02, lights, hung: true } });
const single = sash(0.82, 1.35), pair = sash(1.75, 1.35, [2, 4], 2), cellar = sash(1.6, 0.72, [3, 2], 2), upper = sash(0.95, 1.4);
/** Tall glazed doors under a transom, in the middle of the porch. */
const french = punched({ w: 1.7, h: 2.45, deep: 0.12, cols: 2, stone: 0.1, stoneFinish: white, surround: trim, sill: null, fill: { kind: "sash", finish: white, frame: 0.09, lights: [2, 4], transom: 0.2, upper: [1, 1] } });
const sun = punched({ w: 1, h: 2.2, deep: 0.1, surround: trim, sill: ledge, fill: { kind: "sash", finish: white, frame: 0.05, bar: 0.018, lights: [2, 5] } });
const entrance = woodDoors({ w: 1.3, h: 2.4, deep: 0.14, surround: { finish: "black", wide: 0.12, out: 0.04, moulded: false }, doors: { finish: "wood", leaves: 1, leaf: 2.1 } });
const back = serviceDoor({ surround: trim, doors: { finish: white } });
const onto = (z: number, ...xs: number[]) => beside(...xs.map((x): Pt => [x, z]));
const along = (x: number, ...zs: number[]) => beside(...zs.map((z): Pt => [x, z]));

// ---- Walls and roofs ----

const stoneBase = [{ to: 0.1, finish: rubble, out: 0.08 }] as const;
const layers = [...stoneBase, { to: brickTop, finish: brick }] as const;
const main: Mass = {
  name: "house", outline: box(W, E, N, S), walls: stucco, bases: layers,
  roof: gable({ eave: F + eave, ridge: F + ridge, along: 90, cover: "tile", caps: "tiles", over: 0.5, overRake: 0.6, ...edges, pipes: [[2, 0.18]] }),
  faces: [
    { on: "s", rows: [
      row(0, onto(S, X - wing), entrance), row(0, onto(S, X + wing), french), row(0, onto(S, X - 2.4, X, X + 2.4), french),
      row(deckAt + 0.65, onto(S, X - 2.55, X, X + 2.55), pair), row(brickTop + 0.12, onto(S, X - 2.5, X, X + 2.5), single),
    ] },
    { on: "w", rows: [
      row(-1.35, along(W, -112.2), cellar), row(0.95, along(W, -111.6, -114.4), pair), row(deckAt + 0.65, along(W, -111.6, -117.5), pair),
      row(-1.95, along(W, -116.8), back), row(brickTop + 0.15, along(W, -112.9, -115.05, -117.2), upper), row(8.5, along(W, -115.05), sash(1.5, 0.9, [2, 2], 2)),
    ] },
    { on: "e", rows: [
      row(0.95, along(E, -110.15), sash(0.9, 1.6)), row(deckAt + 0.65, along(E, -110.4, -119.75), sash(0.8, 1.35)), row(deckAt + 0.1, along(E, -117.7), back),
      row(brickTop + 0.15, along(E, -113.3, -114.8, -116.9), upper), row(8.5, along(E, -115.05), sash(1.7, 0.9, [2, 2], 2)),
    ] },
    { on: "n", bases: [...stoneBase, { to: eave, finish: brick }], rows: [
      row(-1.65, onto(N, -693.2, -689.9, -686), cellar), row(0.85, onto(N, -693.2, -686), sash(1.75, 1.8, [2, 4], 2)), row(0.85, onto(N, -689.6), sash(0.9, 1.8)),
      row(deckAt + 0.65, onto(N, -693.2, -689.6, -686), single), row(brickTop + 0.12, onto(N, -693.9), pair), row(brickTop + 0.12, onto(N, -688.9), single),
    ] },
  ],
};
/** A gable across the main roof: two on the porch side, and two behind that carry on the wall below. */
const cross = (x: number, south: boolean): Mass => ({
  name: south ? "front gable" : "back gable", walls: stucco,
  outline: south ? box(x - half, x + half, -114, front) : box(x - half, x + half, N - 0.1, -116),
  foot: F + (south ? deckAt : brickTop - 0.1), soffit: white,
  roof: gable({ eave: F + 7.62, pitch: 43, along: 0, cover: roseShingle, caps: null, over: 0.18, overRake: 0.65, ...edges, gutter: null }),
  faces: [
    south ? { on: "s", rows: [row(deckAt + 0.14, middle(), sash(1.5, 1.85, [2, 4], 2)), row(brickTop + 0.12, middle(), sash(1.6, 1.35, [3, 4], 2))] }
      : { on: "n", rows: [row(brickTop + 0.12, middle(), sash(2.4, 1.35, [2, 2], 3))] },
  ],
});
const sunRoom: Mass = {
  name: "sun room", outline: box(E - 0.3, -681.04, -119.3, -111.2), walls: brick, bases: stoneBase, roof: open(F + deckAt - 0.1),
  faces: [
    { on: "e", rows: [row(0.62, along(-681.04, -118.2, -116.7, -115.25, -113.8, -112.3), sun), row(-1.95, along(-681.04, -112.4), back)] },
    { on: ["n", "s"], rows: [row(0.62, middle(0.1), sun)] },
  ],
};
const annex: Mass = {
  name: "annex", outline: box(-700.62, -695.2, -126.75, N + 0.2), walls: brick,
  roof: hip({ eave: F + 3.7, pitch: 9, cover: "gravel", caps: null, over: 0.75, ...edges, pipes: [[0, 5.2]] }),
  faces: [{ on: "w", rows: [row(0.6, middle(-0.8), sash(1, 1.7)), row(-2, middle(1.4), back)] }],
};
/** The porch stands on rubble. Its floor and everything on it are parts. */
const terrace: Mass = {
  name: "porch", outline: box(W, E, S - 0.2, porch), walls: rubble, roof: open(F - 0.12),
  faces: [{ on: "s", rows: [row(-1.02, onto(porch, X - 1.9, X + 1.9), sash(1.5, 0.68, [3, 2], 2))] }],
};

// ---- Timber, letters and ivy ----

/** White boards on a wall, as strokes in metres. */
function boards(sink: Sink, f: Frame, strokes: readonly Stroke[], finish: Finish = white, out = 0.035) {
  for (const [u0, v0, u1, v1, wide = 0.12] of strokes) {
    const long = Math.hypot(u1 - u0, v1 - v0), a = (-(v1 - v0) / long) * (wide / 2), b = ((u1 - u0) / long) * (wide / 2);
    const ring = [[u0 - a, v0 - b], [u1 - a, v1 - b], [u1 + a, v1 + b], [u0 + a, v0 + b]] as const;
    sink.face(finish, ring.map(([u, v]) => f.at(u, v, out)), f.out);
    if (sink.far) continue;
    for (let i = 0; i < 4; i++) {
      const p = ring[i], q = ring[(i + 1) % 4], up = p[0] - q[0], right = q[1] - p[1];
      sink.face(finish, [f.at(...p, out), f.at(...q, out), f.at(...q, 0), f.at(...p, 0)], [f.right[0] * right, up, f.right[2] * right]);
    }
  }
}
const mirror = (list: readonly Stroke[]): Stroke[] => list.flatMap(([a, b, c, d, w]): Stroke[] => [[a, b, c, d, w], [-a, b, -c, d, w]]);
const pitch = Math.tan((43 * Math.PI) / 180);

const timber: Part = ({ sink }) => {
  for (const s of [-1, 1]) {
    const f = facing(X + s * wing, F, front, 180);
    boards(sink, f, [[-half, 7.6, half, 7.6, 0.16], [-half, 5.35, half, 5.35, 0.16], [-half, deckAt + 0.08, half, deckAt + 0.08, 0.16], ...mirror([[half - 0.08, deckAt, half - 0.08, 7.55, 0.16]])]);
    if (sink.far) continue;
    // Uprights in the gable, chevrons beside the windows, and crosses between the storeys.
    const uprights = [-1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6].map((u): Stroke => [u, 7.66, u, 7.55 + (half - Math.abs(u)) * pitch - 0.1, 0.1]);
    boards(sink, f, [
      ...uprights, [-1, 5.98, 1, 5.98, 0.1],
      ...mirror([[1.02, 5.4, 1.02, 7.55, 0.1], [1.02, 3.4, 1.02, 5.3, 0.1],
        [1.08, 7.45, 1.55, 6.8, 0.1], [1.55, 6.8, 2.02, 7.45, 0.1], [1.08, 5.48, 1.55, 6.15, 0.1], [1.55, 6.15, 2.02, 5.48, 0.1],
        [1.55, 6.36, 1.55, 6.6, 0.13], [1.08, 3.45, 2.02, 5.25, 0.1], [1.08, 5.25, 2.02, 3.45, 0.1],
        [0.06, 5.45, 0.5, 5.92, 0.09], [0.06, 5.92, 0.5, 5.45, 0.09], [0.52, 5.45, 0.96, 5.92, 0.09], [0.52, 5.92, 0.96, 5.45, 0.09]]),
    ]);
  }
  const wall = facing(X, F, S, 180);
  const free = [-3.55, -3.1, -1.85, -1.5, -1.15, -0.8, 0.8, 1.15, 1.5, 1.85, 3.1, 3.55];
  boards(sink, wall, [[-3.7, brickTop + 0.02, 3.7, brickTop + 0.02, 0.14], ...(sink.far ? [] : free.map((u): Stroke => [u, brickTop + 0.08, u, eave - 0.05, 0.1]))]);
  if (sink.far) return;
  for (const [x, bearing] of [[E, 90], [W, 270]]) {
    const f = facing(x, F, -115.05, bearing), top = (u: number) => ridge - Math.abs(u) * ((ridge - eave) / 5.45) - 0.12;
    boards(sink, f, [[-5.4, brickTop + 0.04, 5.4, brickTop + 0.04, 0.14], [-3.9, 8.2, 3.9, 8.2, 0.12], ...mirror([1.35, 2.85, 3.5, 4.2].map((u): Stroke => [u, brickTop + 0.1, u, top(u), 0.11]))]);
  }
  for (const s of [-1, 1]) {
    const f = facing(X + s * wing, F, N - 0.1, 0);
    boards(sink, f, [[-half, 7.62, half, 7.62, 0.14], ...[-1.2, -0.6, 0, 0.6, 1.2].map((u): Stroke => [u, 7.68, u, 7.52 + (half - Math.abs(u)) * pitch - 0.1, 0.1])]);
  }
};

/** Turned posts on the points of the gables. */
const finials: Part = ({ sink }) => {
  const small = F + 7.62 + half * pitch + 0.1;
  const spots = [[X - wing, front + 0.62, small], [X + wing, front + 0.62, small], [X - wing, N - 0.72, small], [X + wing, N - 0.72, small], [W - 0.57, -115.05, F + ridge + 0.1], [E + 0.57, -115.05, F + ridge + 0.1]];
  for (const [x, z, y] of spots) {
    const f = facing(x, y, z, 180);
    block(sink, white, f, [-0.07, 0.07], [-0.55, 0.62], [-0.07, 0.07], { back: true });
    if (sink.far) continue;
    block(sink, white, f, [-0.1, 0.1], [0.36, 0.42], [-0.1, 0.1], { back: true });
    const tip = f.at(0, 0.84);
    for (const [a, b] of [[[-0.1, 0.1], [0.1, 0.1]], [[0.1, 0.1], [0.1, -0.1]], [[0.1, -0.1], [-0.1, -0.1]], [[-0.1, -0.1], [-0.1, 0.1]]]) sink.face(white, [f.at(a[0], 0.62, a[1]), f.at(b[0], 0.62, b[1]), tip]);
  }
};

/** Greek letters in black with a gold edge. `u` is the left end. */
function greek(sink: Sink, f: Frame, word: string, u: number, v: number, high: number) {
  const strokes = greekStrokes(word);
  for (const [tone, wide, out] of [[gold, 0.24, 0.05], [ink, 0.13, 0.062]] as const)
    toned(sink, tone, () => boards(sink, f, strokes.map(([a, b, c, d]): Stroke => [u + a * high, v + b * high, u + c * high, v + d * high, wide * high]), coat, out));
}
/** About how wide a line of capitals 24 cm tall is, at most as wide as the annex. */
const long = (text: string) => Math.min(4.6, text.length * 0.19);
const signs: Part = ({ sink }) => {
  if (sink.far) return;
  sink.quiet = true;
  const f = facing(X, F, S, 180);
  const [left, right] = chapter.letters, both = left + right;
  greek(sink, f, left, -0.92 - greekWidth(left) * 0.72, 5.2, 0.72);
  greek(sink, f, right, 0.92, 5.2, 0.72);
  // The badge between them: white arms on black, with a gold ring in the middle.
  const star = f.shift(0, 5.56, 0.04), at = (r: number, a: number, w: number) => star.at(Math.sin(a) * r, Math.cos(a) * r, w);
  const disc = (r: number, w: number, tone: Vec) => toned(sink, tone, () => sink.face(coat, Array.from({ length: 16 }, (_, i) => at(r, (i / 8) * Math.PI, w)), f.out));
  const spread = 2.1 / chapter.arms;
  for (let i = 0; i < chapter.arms; i++) {
    const a = (i / chapter.arms) * Math.PI * 2;
    toned(sink, ink, () => sink.face(coat, [at(0.1, a - 0.6, 0), at(0.1, a + 0.6, 0), at(0.46, a + spread, 0), at(0.46, a - spread, 0)], f.out));
    toned(sink, [1.27, 1.27, 1.27], () => sink.face(coat, [at(0.1, a - 0.5, 0.01), at(0.1, a + 0.5, 0.01), at(0.42, a + spread * 0.8, 0.01), at(0.42, a - spread * 0.8, 0.01)], f.out));
  }
  disc(0.19, 0.02, gold);
  disc(0.16, 0.03, ink);
  // The same letters on the rail of the sun deck and on the annex.
  const rail = facing(-680.8, F + deckAt, -115.2, 90);
  greek(sink, rail, both, (-greekWidth(both) * 0.75) / 2, 0.2, 0.75);
  const north = facing(-697.9, F, -126.75, 0);
  greek(sink, north, both, (-greekWidth(both) * 0.72) / 2, 1.35, 0.72);
  for (const [v, wide] of [[2.75, long(chapter.name) + 0.4], [2.25, 2.5]]) {
    toned(sink, ink, () => block(sink, coat, north, [-wide / 2, wide / 2], [v, v + 0.36], [0, 0.03]));
    toned(sink, gold, () => sink.face(coat, [north.at(-wide / 2 + 0.04, v + 0.04, 0.036), north.at(wide / 2 - 0.04, v + 0.04, 0.036), north.at(wide / 2 - 0.04, v + 0.32, 0.036), north.at(-wide / 2 + 0.04, v + 0.32, 0.036)], north.out));
  }
  sink.quiet = false;
};
const names: readonly Part[] = [
  letters({ text: chapter.name, at: [X - wing + 0.2, porch + 0.3], faces: "s", y: F + 2.735, high: Math.min(0.19, 4.4 / chapter.name.length), stroke: 0.2, finish: coat, tone: ink }),
  letters({ text: chapter.name, at: [-697.9, -126.75], faces: "n", y: F + 2.81, high: Math.min(0.24, 5.4 / chapter.name.length), stroke: 0.2, finish: coat, tone: ink, out: 0.045 }),
  letters({ text: "FRATERNITY", at: [-697.9, -126.75], faces: "n", y: F + 2.31, high: 0.24, stroke: 0.2, finish: coat, tone: ink, out: 0.045 }),
];

/** Virginia creeper in patches that miss the windows: a frame, metres along and up, and how far it stands out. */
const pier = facing(X - 3.75, F, porch - 0.35, 180);
export const ivyPatches: readonly (readonly [f: Frame, u0: number, u1: number, v0: number, v1: number, out: number])[] = (() => {
  const east = facing(-681.04, F, -115.25, 90), north = facing(X, F, N, 0), eastWall = facing(E, F, -115.05, 90);
  return [
    [east, -4, 4, -0.35, 0.4, 0.1], ...[-2.2, -0.72, 0.72, 2.2].map((u) => [east, u - 0.18, u + 0.18, 0.45, 2.85, 0.1] as const), [east, -4, 4, 2.98, 3.12, 0.1], [east, 3.5, 4, 0.45, 2.95, 0.1],
    [eastWall, -5.4, -3, brickTop - 0.3, 7.6, 0.1], [eastWall, 3, 5.4, brickTop - 0.3, 7.6, 0.1],
    // On the north wall u runs west from the middle. Every gap is a window.
    ...([[-8.3, -7.25], [-4.9, -3.15], [-1.75, 0.1], [2.3, 3]] as const).map(([a, b]) => [north, a, b, -2, 5.7, 0.1] as const), [north, -4.9, -3.15, 5.7, 7.3, 0.1], [north, -0.9, 0.7, 5.6, 7.3, 0.1],
    // Around the pier beside the west stairs, and hanging from the beam next to it.
    [pier, -0.36, 0.36, 0.95, 2.7, 0.32], [facing(X, F, porch + 0.3, 180), -3.6, -0.6, 2.5, 2.72, 0.06],
  ];
})();
const ivy: Part = ({ sink }) => {
  for (const [f, u0, u1, v0, v1, out] of ivyPatches) if (v1 - v0 > 0.3) toned(sink, underLeaves, () => block(sink, coat, f, [u0 + 0.1, u1 - 0.1], [v0 + 0.1, v1 - 0.1], [0, out * 0.4], { bottom: true }));
};

// ---- Porch and decks ----

/** White rail with square balusters between panelled posts. `posts` are metres from the first point. */
const balustrade = (path: readonly Pt[], y: number, posts: readonly (readonly number[])[]): Part => ({ sink }) => {
  path.slice(1).forEach((to, i) => {
    const from = path[i], long = Math.hypot(to[0] - from[0], to[1] - from[1]), f = new Frame([from[0], y, from[1]], -(to[1] - from[1]), to[0] - from[0]);
    block(sink, white, f, [0, long], [0.94, 1.04], [-0.07, 0.07], { back: true });
    block(sink, white, f, [0, long], [0.1, 0.18], [-0.03, 0.03], { back: true });
    if (sink.far) toned(sink, [0.75, 0.75, 0.75], () => block(sink, white, f, [0, long], [0.18, 0.94], [-0.01, 0.01], { back: true, top: false, bottom: false }));
    else {
      sink.quiet = true;
      const n = Math.round(long / 0.15);
      for (let k = 1; k < n; k++) block(sink, white, f, [(long * k) / n - 0.022, (long * k) / n + 0.022], [0.18, 0.94], [-0.022, 0.022], { back: true, top: false, bottom: false });
      sink.quiet = false;
    }
    for (const u of posts[i] ?? []) {
      block(sink, white, f, [u - 0.17, u + 0.17], [0, 1.16], [-0.17, 0.17], { back: true });
      block(sink, white, f, [u - 0.21, u + 0.21], [1.16, 1.23], [-0.21, 0.21], { back: true });
      if (sink.far) continue;
      toned(sink, grey, () => {
        for (const w of [-0.172, 0.172]) sink.face(coat, [f.at(u - 0.1, 0.12, w), f.at(u + 0.1, 0.12, w), f.at(u + 0.1, 1, w), f.at(u - 0.1, 1, w)], [f.nx * w, 0, f.nz * w]);
      });
    }
  });
};
/** A wooden deck with a white edge. */
const platform = ([w, e, n, s]: readonly [number, number, number, number], y: number, edge = 0.34): Part => ({ sink }) => {
  const f = facing((w + e) / 2, y, (n + s) / 2, 180), a = (e - w) / 2, b = (s - n) / 2;
  block(sink, white, f, [-a, a], [-edge, -0.05], [-b, b], { back: true, top: false });
  // Planks along the longer side, with dark gaps between them.
  toned(sink, sink.far ? [0.5, 0.29, 0.23] : [0.06, 0.04, 0.035], () => block(sink, coat, f, [-a, a], [-0.05, 0], [-b, b], { back: true, bottom: false }));
  if (sink.far) return;
  sink.quiet = true;
  const across = a < b, [half, long] = across ? [a, b] : [b, a], planks = Math.round((half * 2) / 0.14);
  for (let i = 0; i < planks; i++) {
    const p = -half + (i * half * 2) / planks + 0.005, q = -half + ((i + 1) * half * 2) / planks - 0.005, age = 0.86 + ((i * 7) % 5) * 0.07;
    const at = (u: number, w: number) => (across ? f.at(u, 0.004, w) : f.at(w, 0.004, u));
    toned(sink, [0.5 * age, 0.29 * age, 0.23 * age], () => sink.face(coat, [at(p, -long), at(q, -long), at(q, long), at(p, long)], [0, 1, 0]));
  }
  sink.quiet = false;
};
const railLine = porch + 0.1;
const westDeck = [-704.7, W, -120.4, -114.4] as const;

const porchParts: Part = ({ sink, wall, low, step }) => {
  const f = facing(X, F, porch, 180), long = (E - W) / 2, at = (W + E) / 2 - X;
  // Floor, and the ceiling under the deck.
  block(sink, "concrete", f, [at - long, at + long], [-0.12, 0], [S - porch, 0.05], { back: false, bottom: false });
  step(box(W, E, S, porch), () => F);
  // White fascia over brick piers on stone.
  for (const [u0, u1, w0, w1] of [[at - long - 0.2, at + long + 0.2, -0.05, 0.3], [at - long - 0.2, at - long + 0.15, S - porch, -0.05], [at + long - 0.15, at + long + 0.2, S - porch, -0.05]])
    block(sink, white, f, [u0, u1], [2.7, deckAt - 0.34], [w0, w1], { back: true });
  for (const u of [-8.02, -3.75, 3.75, 8.02]) {
    const [x, , z] = f.at(u, 0, -0.38);
    wall(box(x - 0.37, x + 0.37, z - 0.37, z + 0.37));
    block(sink, rubble, f, [u - 0.37, u + 0.37], [0, 0.9], [-0.75, -0.01], { back: true, bottom: false });
    block(sink, brick, f, [u - 0.4, u + 0.4], [0.9, 0.98], [-0.78, 0.02], { back: true });
    block(sink, brick, f, [u - 0.3, u + 0.3], [0.98, 2.7], [-0.68, -0.08], { back: true, bottom: false, top: false });
  }
  // Stone parapet with a brick cap. The stairs and the east steps leave gaps.
  const parapet = (u0: number, u1: number, w0: number, w1: number) => {
    block(sink, rubble, f, [u0, u1], [0, 0.66], [w0, w1], { back: true, bottom: false });
    block(sink, brick, f, [u0 - 0.03, u1 + 0.03], [0.66, 0.75], [w0 - 0.03, w1 + 0.03], { back: true });
    low([[u0, w0], [u1, w0], [u1, w1], [u0, w1]].map(([u, w]): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]]));
  };
  parapet(-3.38, 3.38, -0.42, -0.04);
  parapet(at - long, at - long + 0.36, S - porch, -0.76);
  parapet(at + long - 0.36, at + long, S - porch, -2.5);
  if (sink.far) return;
  // Lamp over the front door.
  toned(sink, [1.27, 1.15, 0.85], () => block(sink, coat, facing(X - wing, F + 2.45, S, 180), [-0.1, 0.1], [0.12, 0.34], [0.02, 0.2]));
};

/** Posts of the west deck, and the black fire stair above the sun deck. */
const outworks: Part = ({ sink, wall }) => {
  const [w, , n, s] = westDeck;
  for (const z of [n + 0.25, s - 0.25]) {
    const f = facing(w + 0.25, 0, z, 180);
    wall(box(w + 0.05, w + 0.45, z - 0.2, z + 0.2));
    block(sink, brick, f, [-0.2, 0.2], [F - 3, F + 2.7], [-0.2, 0.2], { back: true, top: false, bottom: false });
  }
  if (sink.far) return;
  const g = facing(E + 0.55, F, -115.1, 90);
  toned(sink, ink, () => {
    for (let i = 0; i < 12; i++) {
      // Down to the north, which is to the right from outside.
      const u = 0.2 + i * 0.25, y = 5.75 - i * 0.2;
      block(sink, coat, g, [u, u + 0.26], [y - 0.03, y], [-0.4, 0.4], { back: true });
    }
    for (const side of [-0.42, 0.42]) boards(sink, g.shift(0, 0, side), [[0.1, 5.85, 3.2, 3.37, 0.2], [0.1, 6.75, 3.2, 4.27, 0.04], ...[0.2, 1.2, 2.2, 3.1].map((u): Stroke => [u, 5.77 - u * 0.8, u, 6.67 - u * 0.8, 0.035])], coat, 0.02);
  });
};

const [west, east] = [X - wing, X + wing];
const frontStairs = (x: number) => steps({ at: [x, porch], faces: "s", wide: 2.4, top: F, landing: 0.3, tread: 0.3, riser: 0.165, cheeks: { wide: 0.45, finish: rubble, cap: "concrete", high: 0.35, level: true }, rails: "middle" });

export const chapterHouse = hallSite(
  {
    name: chapter.place,
    floor: F,
    walls: brick,
    masses: [
      main, cross(west, true), cross(east, true), cross(west, false), cross(east, false), sunRoom, annex, terrace,
      chimney({ at: [-690.6, -119.7], size: [1.05, 0.75], foot: F + eave - 0.6, top: F + 12.7, style: "plain", walls: brick }),
      chimney({ at: [-685.1, -113.2], size: [0.7, 0.9], foot: F + eave, top: F + 11.9, style: "plain", walls: brick }),
      chimney({ at: [-699.2, -117], size: [0.6, 0.6], foot: F + eave, top: F + 11.3, style: "plain", walls: brick }),
    ],
    parts: [
      porchParts, platform([W - 0.35, E + 0.35, S + 0.01, porch + 0.35], F + deckAt), platform([E + 0.01, -680.75, -119.6, -110.9], F + deckAt), platform(westDeck, F + deckAt - 0.25),
      balustrade([[W - 0.15, S + 0.05], [W - 0.15, railLine], [E + 0.15, railLine], [E + 0.15, S + 0.05]], F + deckAt, [[], [0.02, 5.6, 11.6, 17.13], []]),
      balustrade([[E, -111.1], [-680.95, -111.1], [-680.95, -119.4], [E, -119.4]], F + deckAt, [[], [0.02, 8.28], []]),
      balustrade([[W, -114.6], [-704.5, -114.6], [-704.5, -120.2], [W, -120.2]], F + deckAt - 0.25, [[], [0.02, 5.58], []]),
      frontStairs(west), frontStairs(east),
      steps({ at: [E, -108.05], faces: "e", wide: 1.3, top: F, landing: 0.2, tread: 0.28, riser: 0.17, cheeks: { wide: 0.35, finish: rubble, cap: "concrete", high: 0.3 }, rails: null }),
      balcony({ at: [E, -114.2], faces: "e", y: F + 5.85, wide: 2.2, deep: 1.05, finish: "black", brackets: 2 }),
      timber, finials, signs, ...names, ivy, outworks, ...yardParts,
    ],
  },
  {
    // Walls down to the ground. The porch and its piers have outlines of their own.
    rings: [box(W, E, N, S), box(E - 0.2, -681.04, -119.3, -111.2), box(-700.62, -695.2, -126.75, N + 0.2)].map((ring) => ring.map(([x, z]) => ({ x, z }))),
    ownWalls: true,
  },
);
