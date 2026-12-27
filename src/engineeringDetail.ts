import { block, blocks, facing, type Finish, type Frame, type Part, type Pt, type Row, type Sink, type Vec } from "./kit/index.ts";

// Close detail for the halls of the Engineering Center: window metal, paving, lettering, gutters' ends and bicycles.
// Sizes come from photographs west2013, tower2025, plaza2006 and candids (a window of the 1965 wings seen straight on).
// Nothing here stops the walker. Halls that need that say so themselves.

/** One flat colour. The size is far larger than any piece, so no joint ever shows. */
const paint = (color: Vec): Finish => blocks({ high: 60, long: 90, gap: 0.001, rough: 0, vary: 0, joint: color, mix: [{ color, share: 1 }] });
/** Aged bronze sashes of the 1965 windows. */
export const bronze = paint([0.3, 0.185, 0.08]);
/** The paler frames around the lights of the stairs and the large panes. */
export const champagne = paint([0.4, 0.35, 0.27]);

/** Gives glazed rows other metal, and a light above a bar where `transom` is set. It is the share of the height above the bar. */
export const reframe = (rows: readonly Row[], finish: Finish, sash: { frame?: number; transom?: number } = {}): Row[] =>
  rows.map((row) => {
    const { fill } = row.put;
    if (fill?.kind !== "sash") return row;
    return { ...row, put: { ...row.put, ...(row.put.stoneFinish ? { stoneFinish: finish } : {}), fill: { ...fill, finish, ...sash } } };
  });
/** The hooded windows. Photo candids: a frame 8 cm wide and a bar a fifth of the way down. */
export const weathered = (rows: readonly Row[]) => reframe(rows, bronze, { frame: 0.075, transom: 0.2 });

const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => {
  const size = Math.hypot(...a);
  return [a[0] / size, a[1] / size, a[2] / size];
};

/** A thin square bar between two points. */
export function tube(sink: Sink, finish: Finish, a: Vec, b: Vec, r: number) {
  const way = unit(minus(b, a));
  const p = unit(cross(way, Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), q = cross(way, p);
  const at = (end: Vec, s: number, t: number): Vec => [0, 1, 2].map((k) => end[k] + (p[k] * s + q[k] * t) * r) as unknown as Vec;
  for (const [s0, t0, s1, t1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
    const s = (s0 + s1) / 2, t = (t0 + t1) / 2;
    sink.face(finish, [at(a, s0, t0), at(b, s0, t0), at(b, s1, t1), at(a, s1, t1)], [0, 1, 2].map((k) => p[k] * s + q[k] * t) as unknown as Vec);
  }
}

/** The short dark box that hangs from an eave and lets the water out. `eave` is the height of the roof edge. */
export const leader = (way: number, at: Pt, eave: number, drop = 0.8): Part => ({ sink }) => {
  if (!sink.far) block(sink, "metal", facing(at[0], 0, at[1], way), [-0.085, 0.085], [eave - drop, eave - 0.16], [0, 0.2]);
};

type Area = readonly [west: number, east: number, north: number, south: number];
/** How far paving lies above the ground. Grass blades are 7 cm long and grow through anything lower. */
export const OVER_GRASS = 0.08;
/**
 * Paving that follows the ground and carries the walker. `height` gives its surface from the ground there. With `joint`
 * it is cast in squares with dark joints, and the squares differ a little in tone.
 */
export const paved = ([w, e, n, s]: Area, o: { height?: (ground: number) => number; cell?: number; joint?: number; finish?: Finish; tone?: Vec; step?: boolean } = {}): Part => ({ sink, ground, step }) => {
  const { height = (y) => y + OVER_GRASS, cell = 1.5, joint = 0, finish = "concrete", tone = [1, 1, 1] } = o;
  const y = (x: number, z: number) => height(ground(x, z));
  if (o.step !== false) step([[w, n], [e, n], [e, s], [w, s]], y);
  const cols = Math.max(1, Math.round((e - w) / cell)), rows = Math.max(1, Math.round((s - n) / cell));
  const gap = sink.far ? 0 : joint / 2, up: Vec = [0, 1, 0];
  const quad = (x0: number, x1: number, z0: number, z1: number) =>
    sink.face(finish, [[x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0]], up);
  const shade = (k: number) => { sink.tone = [tone[0] * k, tone[1] * k, tone[2] * k]; };
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const [x0, x1] = [w + ((e - w) * i) / cols, w + ((e - w) * (i + 1)) / cols], [z0, z1] = [n + ((s - n) * j) / rows, n + ((s - n) * (j + 1)) / rows];
      shade(joint ? 0.95 + 0.1 * Math.abs(Math.sin(i * 12.9898 + j * 78.233)) : 1);
      quad(x0 + gap, x1 - gap, z0 + gap, z1 - gap);
      if (!gap) continue;
      // The joint lies beside the squares and never under them, so nothing flickers.
      shade(0.5);
      quad(x0, x0 + gap, z0, z1);
      quad(x1 - gap, x1, z0, z1);
      quad(x0 + gap, x1 - gap, z0, z0 + gap);
      quad(x0 + gap, x1 - gap, z1 - gap, z1);
    }
  shade(0.9);
  // The edge of the slab.
  const edge = (x0: number, z0: number, x1: number, z1: number, count: number, out: Vec) => {
    for (let i = 0; i < count; i++) {
      const [ax, az, bx, bz] = [x0 + ((x1 - x0) * i) / count, z0 + ((z1 - z0) * i) / count, x0 + ((x1 - x0) * (i + 1)) / count, z0 + ((z1 - z0) * (i + 1)) / count];
      const [ya, yb] = [y(ax, az), y(bx, bz)];
      sink.face(finish, [[ax, ya - 0.3, az], [bx, yb - 0.3, bz], [bx, yb, bz], [ax, ya, az]], out);
    }
  };
  if (!sink.far) {
    edge(w, n, e, n, cols, [0, 0, -1]);
    edge(w, s, e, s, cols, [0, 0, 1]);
    edge(w, n, w, s, rows, [-1, 0, 0]);
    edge(e, n, e, s, rows, [1, 0, 0]);
  }
  sink.tone = [1, 1, 1];
};

// Capitals on a grid of five by seven, one number for each row from the top.
const glyphs: Record<string, readonly number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], C: [15, 16, 16, 16, 16, 16, 15], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16], G: [15, 16, 16, 19, 17, 17, 15], I: [14, 4, 4, 4, 4, 4, 14], L: [16, 16, 16, 16, 16, 16, 31],
  N: [17, 25, 25, 21, 19, 19, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], W: [17, 17, 17, 21, 21, 27, 17],
};
/** White capitals on a wall, centred on the frame. `cell` is a seventh of their height and `w` how far out they stand. */
export function lettering(sink: Sink, f: Frame, lines: readonly string[], cell: number, top: number, w: number) {
  if (sink.far) return;
  sink.quiet = true;
  lines.forEach((line, l) => {
    const left = -((line.length * 6 - 1) * cell) / 2;
    [...line].forEach((letter, k) => {
      if (letter === " ") return;
      const rows = glyphs[letter];
      if (!rows) throw new Error(`No glyph for ${letter}`);
      rows.forEach((bits, r) => {
        const v = top - (l * 10.5 + r) * cell;
        for (let i = 0; i < 5; i++) {
          if (!(bits & (16 >> i))) continue;
          const from = i;
          while (i < 4 && bits & (16 >> (i + 1))) i++;
          const u0 = left + (k * 6 + from) * cell, u1 = left + (k * 6 + i + 1) * cell;
          sink.face("whitePaint", [f.at(u0, v - cell, w), f.at(u1, v - cell, w), f.at(u1, v, w), f.at(u0, v, w)], f.out);
        }
      });
    });
  });
  sink.quiet = false;
}

/** A parked bicycle on a frame: `u` runs from the back wheel to the front one, and the ground is at 0. */
function bicycle(sink: Sink, f: Frame, colour: Vec) {
  const R = 0.34, front = 1.03;
  const p = (u: number, v: number, w = 0) => f.at(u, v, w);
  const bar = (a: Vec, b: Vec, r: number, finish: Finish = "whitePaint") => tube(sink, finish, a, b, r);
  for (const hub of [0, front]) {
    const n = 18;
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI];
      const rim = (t: number, r: number, w: number) => p(hub + Math.cos(t) * r, R + Math.sin(t) * r, w);
      sink.face("black", [rim(a, R, -0.018), rim(b, R, -0.018), rim(b, R, 0.018), rim(a, R, 0.018)], minus(rim((a + b) / 2, R, 0), p(hub, R)));
      for (const s of [-1, 1]) sink.face("black", [rim(a, R - 0.04, 0.018 * s), rim(b, R - 0.04, 0.018 * s), rim(b, R, 0.018 * s), rim(a, R, 0.018 * s)], [f.nx * s, 0, f.nz * s]);
      if (i % 3 === 0 && i < n / 2) bar(rim(a, R - 0.04, 0), rim(a + Math.PI, R - 0.04, 0), 0.0025, "steel");
    }
  }
  const [back, fore, crank, seat, head, neck] = [p(0, R), p(front, R), p(0.43, 0.28), p(0.29, 0.82), p(0.81, 0.82), p(0.85, 0.68)];
  sink.tone = colour;
  for (const [a, b] of [[crank, seat], [seat, head], [crank, neck], [head, neck], [back, crank], [back, seat], [neck, fore]] as const) bar(a, b, 0.016);
  sink.tone = [1, 1, 1];
  bar(seat, p(0.27, 0.92), 0.013, "steel");
  bar(head, p(0.79, 0.97), 0.013, "steel");
  bar(p(0.8, 0.98, -0.25), p(0.8, 0.98, 0.25), 0.012, "black");
  bar(p(0.14, 0.94), p(0.4, 0.95), 0.035, "black");
  bar(p(0.43, 0.28, -0.09), p(0.43, 0.28, 0.09), 0.05, "steel");
}

const colours: readonly Vec[] = [[0.12, 0.2, 0.85], [0.5, 0.5, 0.52], [0.38, 0.05, 0.16], [0.08, 0.09, 0.1], [0.75, 0.18, 0.08]];
/**
 * A tube rack against a wall that runs north and south, with bicycles along it. `x` is the face of the wall and `side` is
 * -1 for the west of it. All of it stays within 0.7 m of the wall.
 */
export const wallRack = (x: number, side: -1 | 1, from: number, to: number, bikes: readonly number[]): Part => ({ sink, ground, floor }) => {
  if (sink.far) return;
  const foot = (z: number) => Math.max(ground(x + side * 0.4, z) + OVER_GRASS, floor + 0.02);
  const at = x + side * 0.17, p = (z: number, v: number): Vec => [at, foot(z) + v, z];
  // One bent tube, as in plaza2006: up, along the top, and down again.
  const line = [p(from - 0.12, 0), p(from, 0.72), p(from + 0.1, 0.82), p(to - 0.1, 0.82), p(to, 0.72), p(to + 0.12, 0)];
  for (let i = 1; i < line.length; i++) tube(sink, "black", line[i - 1], line[i], 0.024);
  for (let z = from + 0.35; z < to - 0.2; z += 0.4) {
    tube(sink, "black", p(z - 0.1, 0.82), p(z, 0.42), 0.009);
    tube(sink, "black", p(z, 0.42), p(z + 0.1, 0.82), 0.009);
  }
  bikes.forEach((z, i) => {
    // `u` of a frame that faces east runs north, and of one that faces west south.
    const way = i % 2 ? 90 : 270;
    bicycle(sink, facing(x + side * (0.4 + 0.03 * (i % 2)), foot(z), z, way), colours[(i + Math.floor(from)) % colours.length]);
  });
};
