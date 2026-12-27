import type { Elevation, Ring } from "../site.ts";

// What stands in the courts and terraces of the halls and belongs to no hall: pergolas, tables, a roof over a drive, a
// raised terrace. Places and heights are read from the laser scan of 2020. Column sizes, beams and tables are guesses
// after the photographs of the pergola on the east side of the same hall.

type Pt = readonly [x: number, z: number];
/** Corner points of triangles for each material. */
export interface Heaps {
  pale: number[];
  timber: number[];
  steel: number[];
  roof: number[];
  panel: number[];
  yellow: number[];
  blue: number[];
  rubble: number[];
  floor: number[];
}

/** A block that stands at a place, turned so that `u` runs along `angle` (radians, from east to south). */
function block(to: number[], [x, z]: Pt, angle: number, [u0, u1]: Pt, [y0, y1]: Pt, [w0, w1]: Pt, lift = 0) {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  // `lift` raises the far end in `w`, for a slope.
  const at = (u: number, y: number, w: number) => [x + u * c - w * s, y + (w === w1 ? lift : 0), z + u * s + w * c];
  const quad = (a: number[], b: number[], d: number[], e: number[]) => to.push(...a, ...b, ...d, ...a, ...d, ...e);
  const [a, b, d, e] = [at(u0, y0, w0), at(u1, y0, w0), at(u1, y0, w1), at(u0, y0, w1)];
  const [A, B, D, E] = [at(u0, y1, w0), at(u1, y1, w0), at(u1, y1, w1), at(u0, y1, w1)];
  quad(A, E, D, B);
  quad(a, b, d, e);
  quad(a, A, B, b);
  quad(b, B, D, d);
  quad(d, D, E, e);
  quad(e, E, A, a);
}
function shaft(to: number[], [x, z]: Pt, rows: readonly Pt[], sides = 8) {
  for (let k = 1; k < rows.length; k++)
    for (let i = 0; i < sides; i++) {
      const p = (r: number, j: number, y: number) => [x + Math.cos((j * 2 * Math.PI) / sides) * r, y, z + Math.sin((j * 2 * Math.PI) / sides) * r];
      const [[r0, y0], [r1, y1]] = [rows[k - 1], rows[k]];
      to.push(...p(r0, i, y0), ...p(r1, i, y1), ...p(r1, i + 1, y1), ...p(r0, i, y0), ...p(r1, i + 1, y1), ...p(r0, i + 1, y0));
    }
}
const column = (heaps: Heaps, at: Pt, foot: number, top: number) =>
  shaft(heaps.pale, at, [[0.24, foot - 0.2], [0.24, foot + 0.12], [0.19, foot + 0.16], [0.165, top - 0.2], [0.23, top - 0.1], [0.23, top]]);

/** Beams over pairs of columns. `inner` and `outer` hold the two lines of columns. */
function pergola(heaps: Heaps, ground: Elevation, inner: readonly Pt[], outer: readonly Pt[], top: number, long: number) {
  inner.forEach((p, i) => {
    const q = outer[i];
    const angle = Math.atan2(q[1] - p[1], q[0] - p[0]),
      half = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
    for (const c of [p, q]) column(heaps, c, ground(...c), top - 0.48);
    for (const w of [-0.17, 0.17]) block(heaps.timber, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], angle, [-half - 0.55, half + 0.55], [top - 0.48, top - 0.18], [w - 0.05, w + 0.05]);
    if (!i) return;
    for (let k = 0; k <= long; k++) {
      // From a little inside the inner line to a little outside the outer one.
      const t = -0.18 + (1.36 * k) / long;
      const a = [inner[i - 1][0] + (outer[i - 1][0] - inner[i - 1][0]) * t, inner[i - 1][1] + (outer[i - 1][1] - inner[i - 1][1]) * t];
      const b = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      const run = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 0.06;
      block(heaps.timber, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], Math.atan2(b[1] - a[1], b[0] - a[0]), [-run, run], [top - 0.18, top], [-0.045, 0.045]);
    }
  });
}
const round = ([x, z]: Pt, r: number, from: number, to: number, n: number): Pt[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180;
    return [x + Math.cos(a) * r, z + Math.sin(a) * r] as const;
  });

// Centre for Community, west court. Scan: beams at +0.6 on a ring about (461, 475.3), open to the east, and a narrow
// screen at 0 to +0.2 with a bow in the middle.
const ring = { at: [461, 475.3] as Pt, inner: 4.6, outer: 7.7, from: -60, to: -300, count: 10, top: 0.62 };
const screen: { outer: Pt[]; inner: Pt[]; top: number } = {
  outer: [[452.4, 464.35], [448.75, 464.35], [448.75, 467.4], [448.75, 470.3], [446.5, 472.1], [445.5, 475.3], [446.5, 478.5], [448.75, 480.3], [448.75, 483.2], [448.75, 486.1], [452.4, 486.1]],
  inner: [[452.4, 465.25], [449.65, 465.25], [449.65, 467.4], [449.65, 470.75], [447.35, 472.7], [446.75, 475.3], [447.35, 477.9], [449.65, 479.8], [449.65, 483.2], [449.65, 485.2], [452.4, 485.2]],
  top: 0.12,
};
/** Tables under umbrellas: yellow in the aerial of 2019 in the west court, blue in the photographs of the east court. */
const tables: { at: Pt; colour: "yellow" | "blue" }[] = [
  ...([[459, 472.7], [462.4, 472.6], [458.8, 476], [462.5, 476.1]] as Pt[]).map((at) => ({ at, colour: "yellow" as const })),
  ...([[533.9, 469.6], [535.2, 472.1], [535.1, 478.3], [533.6, 480.5], [540.6, 477.9], [543.1, 479.1], [540, 481.2]] as Pt[]).map((at) => ({ at, colour: "blue" as const })),
];
/** The roof over the drive south of the west court: three low gables, each lower than the one before. */
const covers = [
  { x: [408.7, 427], z: [501.5, 515.4], ridge: 4.36, eave: 3.35 },
  { x: [427, 441.3], z: [501.5, 515.4], ridge: 2.86, eave: 1.85 },
  { x: [441.3, 462], z: [501.5, 514.6], ridge: 1.34, eave: 0.3 },
] as const;
/** Hallett's south door opens on this deck. Scan: level at -3.65, and a ledge at -3.8 west of it. */
const decks = [
  { x: [498.4, 506.4], z: [416.4, 421.5], y: -3.65 },
  { x: [486, 498.4], z: [418.3, 421.5], y: -3.8 },
] as const;
const deckAt = (x: number, z: number) => decks.find((d) => x > d.x[0] && x < d.x[1] && z > d.z[0] && z < d.z[1]);

/** No tree here: the scan's tree finder took the beams and umbrellas for crowns. */
export const courtRooms = [
  { x: ring.at[0], z: ring.at[1], r: 9.6 },
  [444.5, 453.5, 463.5, 487],
  [531.5, 545, 467.5, 483],
  [408, 462.5, 501, 516],
  [485.5, 507, 416, 423.2],
] as const;

/** Lifts the walker onto the decks. */
export const walkCourts =
  (base: Elevation): Elevation =>
  (x, z) => {
    if (z < 416 || z > 422 || x < 485 || x > 507) return base(x, z);
    const deck = deckAt(x, z);
    return deck ? Math.max(base(x, z), deck.y) : base(x, z);
  };
/** From the deck down to the street side. */
export const courtSteps = [[502.4, 421.5, 502.4, 423, -3.65, -4.38, 3.4]];

const post = ([x, z]: Pt, r = 0.2): Ring => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => ({ x: x + a, z: z + b }));
const posts = covers.flatMap(({ x: [w, e], z: [n, s] }) => {
  const count = Math.round((e - w) / 6);
  return Array.from({ length: count + 1 }, (_, i) => w + 0.35 + ((e - w - 0.7) * i) / count).flatMap((x) => [[x, n + 0.4] as Pt, [x, s - 0.4] as Pt]);
});
const ringOuter = round(ring.at, ring.outer, ring.from, ring.to, ring.count),
  ringInner = round(ring.at, ring.inner, ring.from, ring.to, ring.count);
export const courtStops: Ring[] = [
  ...[...ringOuter, ...ringInner, ...screen.outer, ...screen.inner, ...posts].map((p) => post(p)),
  ...tables.map(({ at }) => post(at, 0.5)),
];

export function buildCourts(heaps: Heaps, ground: Elevation) {
  pergola(heaps, ground, ringInner, ringOuter, ring.top, 6);
  pergola(heaps, ground, screen.inner, screen.outer, screen.top, 3);
  for (const { at, colour } of tables) {
    const y = ground(...at);
    shaft(heaps.steel, at, [[0.3, y], [0.3, y + 0.04], [0.035, y + 0.05], [0.03, y + 2.3]], 6);
    shaft(heaps.steel, at, [[0.001, y + 0.7], [0.55, y + 0.7], [0.55, y + 0.74], [0.001, y + 0.74]], 10);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      const seat: Pt = [at[0] + Math.cos(a) * 0.95, at[1] + Math.sin(a) * 0.95];
      shaft(heaps.steel, seat, [[0.03, y], [0.03, y + 0.43], [0.19, y + 0.43], [0.19, y + 0.47], [0.001, y + 0.47]], 8);
    }
    shaft(heaps[colour], at, [[1.32, y + 1.93], [1.36, y + 2.04], [0.05, y + 2.45]], 8);
  }
  for (const { x: [w, e], z: [n, s], ridge, eave } of covers) {
    const [cx, cz] = [(w + e) / 2, (n + s) / 2];
    const half = (s - n) / 2,
      up = ridge - eave;
    for (const turn of [0, Math.PI]) {
      // Each slope from the eave up to the ridge. Panels lie on the south side.
      block(heaps.roof, [cx, cz], turn, [-(e - w) / 2, (e - w) / 2], [eave - 0.22, eave], [-half, 0], up);
      if (turn) for (let x = -(e - w) / 2 + 0.6; x + 5.6 < (e - w) / 2; x += 6) block(heaps.panel, [cx, cz], turn, [x, x + 5.5], [eave + 0.08, eave + 0.12], [-half + 0.4, -0.5], up * ((half - 0.9) / half));
    }
    for (const z of [n + 0.4, s - 0.4]) block(heaps.steel, [cx, z], 0, [-(e - w) / 2, (e - w) / 2], [eave - 0.5, eave - 0.18], [-0.1, 0.1]);
  }
  for (const [x, z] of posts) {
    const cover = covers.find((c) => x >= c.x[0] && x <= c.x[1])!;
    block(heaps.steel, [x, z], 0, [-0.11, 0.11], [ground(x, z) - 0.2, cover.eave - 0.3], [-0.11, 0.11]);
  }
  for (const { x: [w, e], z: [n, s], y } of decks) {
    const mid: Pt = [(w + e) / 2, (n + s) / 2];
    block(heaps.rubble, mid, 0, [-(e - w) / 2, (e - w) / 2], [-5.9, y - 0.12], [-(s - n) / 2, (s - n) / 2]);
    block(heaps.floor, mid, 0, [-(e - w) / 2 - 0.04, (e - w) / 2 + 0.04], [y - 0.12, y], [-(s - n) / 2 - 0.04, (s - n) / 2 + 0.04]);
  }
}
