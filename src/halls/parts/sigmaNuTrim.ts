import { block, blocks, facing, turnedShaft, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// White carpentry on the Sigma Nu house: raised boards, bargeboards, bell-cast gable eaves and finials.
// Every size comes from the chapter's photographs with their cameras solved, and roof heights from the 2020 scan.

export const white = "whitePaint";
// The kit is getting real plaster: stucco([0.262, 0.293, 0.303]) takes the place of these plain blocks once it is on main.
export const plaster = blocks({
  high: 30, long: 30, rough: 0.02, gap: 0, vary: 0,
  joint: [0.262, 0.293, 0.303], mix: [{ color: [0.262, 0.293, 0.303], share: 1 }],
});
/** Purple-red asphalt shingles with pale patches, on the four gables only. The kit's own come later: asphaltShingles([0.235, 0.135, 0.13]). */
export const shingles = blocks({
  high: 0.14, long: 0.32, gap: 0.008, rough: 0.02, vary: 0.12, joint: [0.09, 0.035, 0.04],
  mix: [{ color: [0.205, 0.072, 0.078], share: 5 }, { color: [0.27, 0.12, 0.12], share: 2 }, { color: [0.38, 0.25, 0.235], share: 1 }, { color: [0.15, 0.052, 0.06], share: 2 }],
});
export const gold: Vec = [0.95, 0.6, 0.12];

/** A tone for as long as `draw` takes. */
export function toned(sink: Sink, tone: Vec, draw: () => void) {
  const before = sink.tone;
  sink.tone = tone;
  draw();
  sink.tone = before;
}

/** A raised board from one point to another, cut square, with a shallow return to the wall. */
export function board(sink: Sink, f: Frame, u: number, v: number, x: number, y: number, wide = 0.115, finish: Finish = white, out = 0.045) {
  const r = wide / (2 * Math.hypot(x - u, y - v)), a = (v - y) * r, b = (x - u) * r;
  const corners: Pt[] = [[u - a, v - b], [x - a, y - b], [x + a, y + b], [u + a, v + b]];
  sink.face(finish, corners.map(([i, j]) => f.at(i, j, out)), f.out);
  if (sink.far) return;
  corners.forEach(([i, j], k) => {
    const [m, n] = corners[(k + 1) % 4];
    sink.face(finish, [f.at(i, j), f.at(m, n), f.at(m, n, out), f.at(i, j, out)]);
  });
}

export type Line = readonly (readonly [u: number, top: number, foot: number])[];
/** A flat board between two lines, with its underside and both ends. */
export function plank(sink: Sink, f: Frame, line: Line, w: number, thick: number, finish: Finish = white) {
  for (let i = 1; i < line.length; i++) {
    const [u0, t0, b0] = line[i - 1], [u1, t1, b1] = line[i];
    sink.face(finish, [f.at(u0, b0, w), f.at(u1, b1, w), f.at(u1, t1, w), f.at(u0, t0, w)], f.out);
    if (sink.far) continue;
    sink.face(finish, [f.at(u0, b0, w), f.at(u1, b1, w), f.at(u1, b1, w - thick), f.at(u0, b0, w - thick)], [0, -1, 0]);
    sink.face(finish, [f.at(u0, t0, w), f.at(u1, t1, w), f.at(u1, t1, w - thick), f.at(u0, t0, w - thick)], [0, 1, 0]);
  }
  if (sink.far) return;
  const ends = [line[0], line[line.length - 1]], way = Math.sign(ends[1][0] - ends[0][0]);
  ends.forEach(([u, t, b], i) => sink.face(finish, [f.at(u, b, w), f.at(u, t, w), f.at(u, t, w - thick), f.at(u, b, w - thick)], f.right.map((x) => x * way * (i ? 1 : -1)) as unknown as Vec));
}

/** Outline of the gable eave beside a bay: metres out from the ridge, the roof there, and the foot of its bargeboard. */
export type Flare = { half: number; line: Line; thick: number };

/** The bell-cast eaves of one gable. `back` gives how far a line at this height runs back before it meets the roof behind. */
export const flaredGable = (o: { x: number; front: number; faces: "s" | "n"; flare: Flare; back: (side: number, y: number) => number }): Part => ({ sink }) => {
  const f = facing(o.x, 0, o.front, o.faces === "s" ? 180 : 0), { line, thick } = o.flare;
  const outer = line.filter(([u]) => u >= o.flare.half - 1e-6);
  for (const side of [-1, 1]) {
    // The frame's right is east on the south front and west on the north.
    const east = side * f.right[0];
    const depth = (y: number) => -Math.max(0.05, Math.abs(o.back(east, y) - o.front));
    for (let i = 1; i < outer.length; i++) {
      const [u0, y0] = outer[i - 1], [u1, y1] = outer[i], w0 = depth(y0), w1 = depth(y1);
      sink.face(shingles, [f.at(side * u0, y0, 0), f.at(side * u1, y1, 0), f.at(side * u1, y1, w1), f.at(side * u0, y0, w0)], [0, 1, 0]);
      if (!sink.far) sink.face(white, [f.at(side * u0, y0 - thick, 0), f.at(side * u1, y1 - thick, 0), f.at(side * u1, y1 - thick, w1), f.at(side * u0, y0 - thick, w0)], [0, -1, 0]);
    }
    const [tip, y] = outer[outer.length - 1], long = -depth(y);
    // Outer edge with a white gutter along it.
    const g = f.shift(side * tip, y, 0).turned(side * -90), [a, b] = side > 0 ? [0, long] : [-long, 0];
    sink.face(white, [g.at(a, -thick, 0), g.at(b, -thick, 0), g.at(b, 0, 0), g.at(a, 0, 0)], g.out);
    if (!sink.far && long > 0.4) block(sink, white, g, [a, b], [-0.13, -0.015], [0, 0.11], {});
    // A narrow upper board stands in front of the wide one.
    plank(sink, f, line.map(([u, t, foot]) => [side * u, t - 0.015, foot]), 0.035, 0.05);
    if (!sink.far) plank(sink, f, line.map(([u, t]) => [side * u, t, t - 0.105]), 0.07, 0.04);
  }
};

/** Bargeboards on both slopes of a main gable, with swallow-tail feet. `tiles` lays the rake tiles along the top. */
export const rakeBoards = (o: { x: number; z: number; faces: "w" | "e"; ridge: number; foot: number; reach: number; deep: number }): Part => ({ sink }) => {
  const f = facing(o.x, 0, o.z, o.faces === "w" ? 270 : 90), slope = (o.ridge - o.foot) / o.reach;
  for (const s of [-1, 1]) {
    const top = (u: number) => o.ridge - u * slope - 0.02;
    const end = o.reach + 0.05, notch = o.reach - 0.12;
    // Two halves share the middle line, so the end can be cut to a point at each corner.
    plank(sink, f, [[0, top(0), top(0) - o.deep / 2], [s * notch, top(notch), top(notch) - o.deep / 2]], 0.03, 0.05);
    plank(sink, f, [[0, top(0) - o.deep / 2, top(0) - o.deep], [s * notch, top(notch) - o.deep / 2, top(notch) - o.deep]], 0.03, 0.05);
    for (const [a, b] of [[0, 0.5], [1, 0.5]]) {
      const mid = top(notch) - o.deep * b;
      sink.face(white, [f.at(s * notch, top(notch) - o.deep * a, 0.03), f.at(s * notch, mid, 0.03), f.at(s * end, top(end) - o.deep * a, 0.03)], f.out);
    }
    if (sink.far) continue;
    const n = Math.round(o.reach / 0.36);
    for (let i = 0; i < n; i++) {
      const u0 = (o.reach * i) / n, u1 = (o.reach * (i + 1)) / n, k = Math.abs(Math.sin(i * 91.7 + s * 3 + o.x) * 4375.5) % 1;
      toned(sink, [0.5 + k * 0.32, 0.46 + k * 0.4, 0.5 + k * 0.4], () => {
        const p = (u: number, v: number, w: number) => f.at(s * u, top(u) + v, w);
        sink.face("clay", [p(u0, 0, 0.09), p(u1, -0.02, 0.09), p(u1, 0.085, 0.09), p(u0, 0.105, 0.09)], f.out);
        sink.face("clay", [p(u0, 0.105, 0.09), p(u1, 0.085, 0.09), p(u1, 0.09, -0.06), p(u0, 0.11, -0.06)], [0, 1, 0]);
      });
    }
  }
};

/** A square post through the gable's peak, with two collars and a ball, and a turned drop below. */
export const finial = (x: number, y: number, z: number, bearing: number): Part => ({ sink }) => {
  const f = facing(x, y, z, bearing);
  block(sink, white, f, [-0.075, 0.075], [-0.42, 0.55], [-0.075, 0.075], { back: true });
  if (sink.far) return;
  for (const v of [0.26, 0.5]) block(sink, white, f, [-0.105, 0.105], [v, v + 0.035], [-0.105, 0.105], { back: true });
  turnedShaft(sink, white, f.origin, [[0.535, 0.02], [0.565, 0.058], [0.61, 0.062], [0.655, 0]], 8);
  turnedShaft(sink, white, f.origin, [[-0.78, 0], [-0.68, 0.045], [-0.56, 0.08], [-0.48, 0.05], [-0.42, 0.075]], 8);
};

/** White downpipe on a wall: from a gutter at `from` back to the wall, then down to `foot`. Heights are scene heights. */
export const downpipe = (o: { x: number; z: number; bearing: number; top: number; foot: number; from?: readonly [u: number, w: number, v: number] }): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(o.x, 0, o.z, o.bearing), r = 0.042;
  sink.quiet = true;
  block(sink, white, f, [-r, r], [o.foot, o.top], [0.02, 0.02 + 2 * r], { bottom: false });
  if (o.from) {
    const [u, w, v] = o.from, a = [0, 0.02 + r, o.top - 0.03] as const, b = [u, w, v] as const;
    // One slanting square tube between the gutter and the head of the pipe.
    for (const [p, q, n] of [[[-r, 0], [r, 0], [0, 0, 1]], [[-r, 0], [r, 0], [0, 0, -1]]] as const) {
      const d = n[2] * r;
      sink.face(white, [f.at(a[0] + p[0], a[2] + r, a[1] + d), f.at(a[0] + q[0], a[2] - r, a[1] + d), f.at(b[0] + q[0], b[2] - r, b[1] + d), f.at(b[0] + p[0], b[2] + r, b[1] + d)], [f.nx * n[2], 0, f.nz * n[2]]);
    }
    for (const d of [-1, 1]) sink.face(white, [f.at(a[0] + r * d, a[2] - d * r, a[1] - r), f.at(a[0] + r * d, a[2] - d * r, a[1] + r), f.at(b[0] + r * d, b[2] - d * r, b[1] + r), f.at(b[0] + r * d, b[2] - d * r, b[1] - r)], [0, -d, 0]);
  }
  for (let y = o.foot + 0.9; y < o.top; y += 1.9) block(sink, white, f, [-r - 0.02, r + 0.02], [y, y + 0.045], [0, 0.03 + 2 * r]);
  sink.quiet = false;
};
