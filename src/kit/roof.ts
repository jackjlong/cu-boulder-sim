import type { Finish } from "./finish.ts";
import { Frame, type Sink, type Vec, block } from "./mesh.ts";
import {
  apart, area, bearingOf, falling, heightOn, lowest, matches, pieces, ridgeline, rising, sideBearing, sidesOf, spread,
  type On, type Plane, type Profile, type Pt, type Side,
} from "./plan.ts";

// Roofs. Every roof is the lowest of a set of planes over an outline, so hips and ridges always close. Valleys come from
// letting two masses run into each other. Heights are scene heights, as in the scan.

/** How the edges are built. Leave everything out for a campus tile roof. */
export type Edges = {
  cover?: Finish;
  /** Overhang where water runs off, and at gable ends. */
  over?: number;
  overRake?: number;
  /** Sides with an overhang of their own: `[["s", 2.1], [3, 1.1]]`. The last entry that names a side wins. */
  sideEaves?: readonly (readonly [on: On, over: number])[];
  /** Depth of the roof edge. */
  thick?: number;
  /** Finish of that edge and of its underside. */
  edge?: Finish;
  soffit?: Finish;
  /** Half-round gutters. A finish, or null for none. */
  gutter?: Finish | null;
  /** Finish of the downpipes, where it is not that of the gutter. */
  pipe?: Finish;
  /** Rafter ends under the eave, this far apart. */
  tails?: number;
  /** Ridge and hip caps. A finish, "tiles" for clay caps, or null. */
  caps?: Finish | "tiles" | null;
  /** Lifts gable walls above the roof and caps them, as at Hale. */
  raised?: { up: number; coping?: Finish; thick?: number; high?: number; out?: number };
  /** Downpipes as [side of the outline, metres from its left end]. */
  pipes?: readonly (readonly [side: number, u: number])[];
  /** Short curved spouts under the gutter that run back into the wall, in the same form. */
  spouts?: readonly (readonly [side: number, u: number])[];
};

/** [x, y, z, slope in degrees, bearing it falls toward], straight from `centre`, `plane[0]`, `slope` and `fall` in the scan. */
export type ScanPlane = readonly [x: number, y: number, z: number, slope: number, fall: number];

export type Roof = Edges &
  (
    | { kind: "hip"; eave: number; pitch: number; /** Cut the top off level at this height. */ flatAt?: number; flatCover?: Finish }
    | { kind: "gable"; eave: number; pitch?: number; ridge?: number; /** Way the ridge runs. */ along: number | string }
    | { kind: "shed"; eave: number; pitch: number; /** Way the water runs. */ falls: number | string }
    | { kind: "planes"; planes: readonly ScanPlane[]; flatAt?: number; /** Finish of the level top, and of planes flatter than 3 degrees. */ flatCover?: Finish }
    | { kind: "flat"; y: number; parapet?: number; coping?: Finish; copingHigh?: number; copingOut?: number; wall?: number }
    | { kind: "open"; y: number }
  );

type Of<K extends Roof["kind"]> = Omit<Extract<Roof, { kind: K }>, "kind">;
export const hip = (o: Of<"hip">): Roof => ({ kind: "hip", ...o });
export const gable = (o: Of<"gable">): Roof => ({ kind: "gable", ...o });
export const shed = (o: Of<"shed">): Roof => ({ kind: "shed", ...o });
export const flat = (o: Of<"flat">): Roof => ({ kind: "flat", ...o });
/** Roof planes measured by the scan. The lowest of them wins at every point, so give one mass the planes of one hip or gable. */
export const scanned = (planes: readonly ScanPlane[], o: Omit<Of<"planes">, "planes"> = {}): Roof => ({ kind: "planes", planes, ...o });
/** Walls only, up to `y`. */
export const open = (y: number): Roof => ({ kind: "open", y });

export type Shell = {
  sides: Side[];
  planes: Plane[];
  roof: Roof;
  /** Top of the wall along every side. */
  tops: Profile[];
  /** How each side ends: water runs over an eave, a rake is a gable end. */
  ends: ("eave" | "rake")[];
  /** How far every side's wall stands above the roof. */
  lift: number[];
  inner: Pt[];
  outer: Pt[];
  /** How far the roof runs past every side. */
  over: number[];
};

function planesOf(roof: Roof, sides: readonly Side[]): Plane[] {
  const level = (y: number, cover?: Finish): Plane => ({ a: y, b: 0, c: 0, cover: cover as string | undefined });
  if (roof.kind === "flat" || roof.kind === "open") return [level(roof.y)];
  let planes: Plane[];
  if (roof.kind === "planes") planes = roof.planes.map(([x, y, z, slope, fall]) => ({ ...falling(x, y, z, slope, fall), ...(roof.flatCover && slope < 3 ? { cover: roof.flatCover as string } : {}) }));
  else if (roof.kind === "hip") planes = sides.map((side) => rising(side, roof.eave, roof.pitch));
  else if (roof.kind === "shed") {
    const way = bearingOf(roof.falls), a = (way * Math.PI) / 180;
    // The lowest corner carries the eave height.
    const reach = Math.max(...sides.map(({ a: [x, z] }) => x * Math.sin(a) - z * Math.cos(a)));
    planes = [falling(Math.sin(a) * reach, roof.eave, -Math.cos(a) * reach, roof.pitch, way)];
  } else {
    const way = bearingOf(roof.along);
    planes = [];
    for (const off of [90, 270]) {
      const a = ((way + off) * Math.PI) / 180;
      const far = Math.max(...sides.map(({ a: [x, z] }) => x * Math.sin(a) - z * Math.cos(a)));
      const back = Math.min(...sides.map(({ a: [x, z] }) => x * Math.sin(a) - z * Math.cos(a)));
      const pitch = roof.pitch ?? (Math.atan(((roof.ridge ?? roof.eave + 2) - roof.eave) / ((far - back) / 2)) * 180) / Math.PI;
      planes.push(falling(Math.sin(a) * far, roof.eave, -Math.cos(a) * far, pitch, way + off));
    }
  }
  // Sides in one line give the same plane twice.
  planes = planes.filter((p, i) => !planes.some((q, j) => j < i && Math.abs(p.a - q.a) < 1e-6 && Math.abs(p.b - q.b) < 1e-9 && Math.abs(p.c - q.c) < 1e-9));
  if ((roof.kind === "hip" || roof.kind === "planes") && roof.flatAt !== undefined) planes.push(level(roof.flatAt, roof.flatCover ?? "gravel"));
  return planes;
}

const ownEave = (roof: Edges, side: Side) => [...(roof.sideEaves ?? [])].reverse().find(([on]) => matches(on, side))?.[1];
const eaveOf = (roof: Edges, side: Side) => ownEave(roof, side) ?? roof.over ?? 0.4;

/** Work out the walls' top line and the roof's edges for one mass. */
export function shellOf(outline: readonly Pt[], roof: Roof): Shell {
  const sides = sidesOf(outline);
  const planes = planesOf(roof, sides);
  const flatTop = roof.kind === "flat" || roof.kind === "open";
  const ends = sides.map((side) => {
    if (flatTop) return "rake" as const;
    const x = (side.a[0] + side.b[0]) / 2, z = (side.a[1] + side.b[1]) / 2;
    const y = lowest(planes, x, z);
    const plane = planes.find((p) => Math.abs(heightOn(p, x, z) - y) < 1e-6)!;
    const fall = -(plane.b * side.nx + plane.c * side.nz), size = Math.hypot(plane.b, plane.c);
    return size > 0.01 && fall / size > 0.5 ? ("eave" as const) : ("rake" as const);
  });
  const lift = sides.map((_, i) => (roof.kind === "flat" ? (roof.parapet ?? 0) : ends[i] === "rake" ? (roof.raised?.up ?? 0) : 0));
  const tops = sides.map((side, i) => ridgeline(planes, side.a, side.b, side.length).map(({ u, v }) => ({ u, v: v + lift[i] })));
  const inner = sides.map(({ a }) => a);
  const over = (side: Side) => {
    const i = sides.indexOf(side);
    if (flatTop || lift[i]) return 0;
    return ends[i] === "eave" ? eaveOf(roof, side) : ownEave(roof, side) ?? roof.overRake ?? 0.1;
  };
  return { sides, planes, roof, tops, ends, lift, inner, outer: spread(sides, over), over: sides.map(over) };
}

/** Take the overhang off sides whose walls are hidden in other masses, so eaves do not poke through. */
export function trim(shell: Shell, hidden: (side: Side) => boolean) {
  shell.over = shell.sides.map((side, i) => (shell.over[i] && hidden(side) ? 0 : shell.over[i]));
  shell.outer = spread(shell.sides, (side) => shell.over[shell.sides.indexOf(side)]);
}

export const roofHeight = (shell: Shell, x: number, z: number) => lowest(shell.planes, x, z);

/** Says which stretches of a line are not buried in another mass. */
export type Clear = (a: Vec, b: Vec) => [number, number][];

const normalOf = (p: Plane): Vec => {
  const size = Math.hypot(p.b, 1, p.c);
  return [-p.b / size, 1 / size, -p.c / size];
};
const mixPoint = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const move = (a: Vec, d: Vec, t: number): Vec => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
const isTile = (finish: Finish) => finish === "tile" || finish === "tileMixed" || finish === "tileQuiet";
/** Asphalt roofs have no metal on the ridge. The same shingles are bent over it. */
const isAsphalt = (finish: Finish) => (typeof finish === "string" ? finish === "asphalt" : finish.lay === "lapped");

/** Tiles repeat every 0.23 m along the eave and every 0.36 m up the slope, as drawn by src/surfaces/roof.ts. */
const COVER = 0.23;
const COURSE = 0.36;

export function drawRoof(sink: Sink, shell: Shell, clear: Clear, ground: (x: number, z: number) => number) {
  const { sides, planes, roof, inner, outer } = shell;
  if (roof.kind === "open") return;
  if (roof.kind === "flat") return drawFlat(sink, shell, roof, clear);
  const cover = roof.cover ?? "tile", thick = roof.thick ?? 0.14, edgeFinish = roof.edge ?? "metal", soffit = roof.soffit ?? edgeFinish;
  const gutter = roof.gutter === undefined ? "metal" : roof.gutter;
  const ridge = roof.caps === undefined ? (isTile(cover) ? "tiles" : isAsphalt(cover) ? cover : "metal") : roof.caps;
  for (const piece of pieces(outer, planes)) {
    const plane = planes[piece.plane];
    const own = (plane.cover as Finish | undefined) ?? cover;
    const up = normalOf(plane);
    const lift = (p: Pt): Vec => [p[0], heightOn(plane, ...p), p[1]];
    sink.sheet(own, piece.ring.map(lift), triangulate(piece.ring), up);
    for (const edge of piece.edges) {
      const a = lift(edge.a), b = lift(edge.b);
      if (edge.other !== undefined) {
        if (edge.other > piece.plane || !ridge || sink.far) continue;
        const twin = planes[edge.other];
        // A flat top on a steep roof ends in a low metal curb, not a ridge.
        const curb = !!twin.cover !== !!plane.cover;
        if (curb) capRow(sink, a, b, up, normalOf(twin), 0.07, "metal", Infinity);
        else if (ridge === "tiles") for (const [s, e] of clear(a, b)) capRow(sink, mixPoint(a, b, s), mixPoint(a, b, e), up, normalOf(twin), 0.115, "clay", 0.5, cover);
        else for (const [s, e] of clear(a, b)) capRow(sink, mixPoint(a, b, s), mixPoint(a, b, e), up, normalOf(twin), 0.06, ridge, Infinity);
        continue;
      }
      const k = edge.side!, side = sides[k];
      if (shell.lift[k]) continue;
      // The same stretch on the wall line, for the underside.
      const o0 = outer[k], o1 = outer[(k + 1) % outer.length], i0 = inner[k], i1 = inner[(k + 1) % inner.length];
      const share = (p: Pt) => Math.hypot(p[0] - o0[0], p[1] - o0[1]) / Math.hypot(o1[0] - o0[0], o1[1] - o0[1]);
      const under = (p: Pt): Vec => {
        const t = share(p), x = i0[0] + (i1[0] - i0[0]) * t, z = i0[1] + (i1[1] - i0[1]) * t;
        return [x, heightOn(plane, x, z) - thick, z];
      };
      const [ua, ub] = [under(edge.a), under(edge.b)];
      const down = (p: Vec): Vec => [p[0], p[1] - thick, p[2]];
      const outward: Vec = [side.nx, 0, side.nz];
      for (const [s, e] of clear(a, b)) {
        const p = mixPoint(a, b, s), q = mixPoint(a, b, e);
        sink.face(edgeFinish, [down(p), down(q), q, p], outward);
        if (!sink.far) sink.face(soffit, [down(p), down(q), mixPoint(ua, ub, e), mixPoint(ua, ub, s)], [0, -1, 0]);
        if (sink.far || shell.ends[k] !== "eave") continue;
        if (isTile(own)) eaveRow(sink, own, p, q, plane, up, outward);
        if (gutter) drawGutter(sink, gutter, p, q, side, thick);
        if (roof.tails) {
          const run = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.floor(run / roof.tails);
          const over = Math.abs((p[0] - i0[0]) * side.nx + (p[2] - i0[1]) * side.nz);
          sink.quiet = true;
          for (let i = 0; i <= n; i++) {
            const at = mixPoint(p, q, (i * roof.tails + (run - n * roof.tails) / 2) / run);
            const f = new Frame([at[0], at[1] - thick, at[2]], side.nx, side.nz);
            const slope = -(plane.b * side.nx + plane.c * side.nz);
            // The end is cut back, and the beam follows the slope.
            const y = (w: number) => -w * slope;
            for (const s2 of [-1, 1]) sink.face(soffit, [f.at(s2 * 0.045, 0, 0), f.at(s2 * 0.045, y(-over), -over), f.at(s2 * 0.045, y(-over) - 0.15, -over), f.at(s2 * 0.045, -0.1, -0.07)], [f.right[0] * s2, 0, f.right[2] * s2]);
            sink.face(soffit, [f.at(-0.045, 0, 0), f.at(0.045, 0, 0), f.at(0.045, -0.1, -0.07), f.at(-0.045, -0.1, -0.07)], outward);
            sink.face(soffit, [f.at(-0.045, -0.1, -0.07), f.at(0.045, -0.1, -0.07), f.at(0.045, y(-over) - 0.15, -over), f.at(-0.045, y(-over) - 0.15, -over)], [0, -1, 0]);
          }
          sink.quiet = false;
        }
      }
    }
  }
  if (roof.raised) sides.forEach((side, k) => shell.lift[k] && cope(sink, shell, k, roof.raised!.coping ?? "limestone", roof.raised!.thick ?? 0.35, roof.raised!.high ?? 0.12, roof.raised!.out ?? 0.05, "sandstone", clear));
  if (!sink.far)
    for (const [index, u, short] of [...(roof.pipes ?? []).map(([k, u]) => [k, u, false] as const), ...(roof.spouts ?? []).map(([k, u]) => [k, u, true] as const)]) {
      const k = sides.findIndex((s) => s.index === index), side = sides[k];
      if (!side) continue;
      const over = eaveOf(roof, side);
      const at: Pt = [side.a[0] + ((side.b[0] - side.a[0]) * u) / side.length, side.a[1] + ((side.b[1] - side.a[1]) * u) / side.length];
      const top = lowest(planes, at[0] + side.nx * over, at[1] + side.nz * over) - thick;
      if (short) spout(sink, gutter ?? "metal", at, side, over, top);
      else pipe(sink, roof.pipe ?? gutter ?? "metal", at, side, over, top, ground(at[0] + side.nx * 0.2, at[1] + side.nz * 0.2));
    }
}

/** One row of tile ends along an eave. They sit exactly on the tiles drawn on the slope behind them. */
function eaveRow(sink: Sink, finish: Finish, a: Vec, b: Vec, plane: Plane, up: Vec, outward: Vec) {
  const flat = Math.hypot(up[2], up[0]);
  if (flat < 1e-3) return;
  const t: Vec = [up[2] / flat, 0, -up[0] / flat];
  // Up the slope: up x across.
  const s: Vec = [up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]];
  const rise = s[1] < 0 ? -1 : 1;
  const ua = a[0] * t[0] + a[2] * t[2], ub = b[0] * t[0] + b[2] * t[2];
  if (Math.abs(ub - ua) < 0.05) return;
  const from = Math.ceil(Math.min(ua, ub) / COVER - 0.5), to = Math.floor(Math.max(ua, ub) / COVER - 0.5);
  const r = 0.08, steps = 3;
  for (let k = from; k <= to; k++) {
    const foot = mixPoint(a, b, ((k + 0.5) * COVER - ua) / (ub - ua));
    const near: Vec[] = [], mouth: Vec[] = [];
    for (let i = 0; i <= steps; i++) {
      const angle = (i / steps) * Math.PI, x = Math.cos(angle) * r, y = Math.sin(angle) * r;
      near.push(move(move(move(foot, t, x), up, y + 0.004), s, -0.045 * rise));
    }
    // The dark mouth is a single triangle. It is a few centimetres wide and never nearer than a storey.
    for (const [x, y] of [[r * 0.84, 0], [0, r * 0.84], [-r * 0.84, 0]]) mouth.push(move(move(move(foot, t, x), up, y), s, -0.052 * rise));
    // The tile runs out into the slope. Its own shader draws the round, so these faces keep the normal of the slope.
    const tip = move(move(foot, up, 0.012), s, COURSE * 1.25 * rise);
    for (let i = 0; i < steps; i++) sink.face(finish, [near[i], near[i + 1], tip], up, up);
    if (finish === "tileQuiet") sink.tone = [0.77, 1, 1.27];
    sink.face("clay", near, outward);
    sink.tone = [1, 1, 1];
    sink.face("clayDark", mouth, outward);
  }
}

/** A row of half-round caps from `a` to `b`, or one long roll. */
function capRow(sink: Sink, a: Vec, b: Vec, n0: Vec, n1: Vec, radius: number, finish: Finish, piece: number, cover?: Finish) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  if (length < 0.1) return;
  // Lay the caps from the low end, so each covers the one below it.
  if (b[1] < a[1]) [a, b] = [b, a];
  const d: Vec = [(b[0] - a[0]) / length, (b[1] - a[1]) / length, (b[2] - a[2]) / length];
  let up: Vec = [n0[0] + n1[0], n0[1] + n1[1], n0[2] + n1[2]];
  const size = Math.hypot(...up);
  up = [up[0] / size, up[1] / size, up[2] / size];
  const side: Vec = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
  const count = Math.max(1, Math.round(length / piece)), steps = piece < 9 ? 3 : 4;
  // How far the slopes have dropped at the cap's edge.
  const drop = radius * Math.sqrt(Math.max(0, 1 - (n0[0] * up[0] + n0[1] * up[1] + n0[2] * up[2]) ** 2)) + 0.01;
  for (let i = 0; i < count; i++) {
    const s = (length * i) / count, e = (length * (i + 1)) / count;
    const seed = Math.round(a[0] * 13 + a[2] * 7) + i;
    const k = Math.abs(Math.sin(seed * 91.7) * 43758.5453) % 1, h = Math.abs(Math.sin(seed * 37.1) * 9631.7) % 1;
    if (cover === "tileQuiet") sink.tone = h < 0.18 ? [0.36, 0.6, 1.1] : [0.7 + k * 0.14, 0.9 + k * 0.22, 1.15 + k * 0.12];
    else if (cover === "tileMixed") sink.tone = h < 0.1 ? [0.24, 0.45, 1] : h < 0.26 ? [0.6, 0.62, 0.8] : h < 0.45 ? [1.27, 1.27, 1.27] : [0.9 + k * 0.3, 0.85 + k * 0.42, 0.9 + k * 0.35];
    else if (finish === "clay") sink.tone = h < 0.14 ? [0.42, 0.62, 0.8] : [0.8 + k * 0.42, 0.72 + k * 0.6, 0.72 + k * 0.6];
    const rowA: Vec[] = [], rowB: Vec[] = [], out: Vec[] = [];
    for (let j = 0; j <= steps; j++) {
      const angle = (j / steps) * Math.PI, c = Math.cos(angle), z = Math.sin(angle);
      const at = (t: number, r: number) => move(move(move(a, d, t), side, c * r), up, z * r * 0.85 - drop);
      rowA.push(at(s, radius * (piece < 9 ? 1.08 : 1)));
      rowB.push(at(e, radius * (piece < 9 ? 0.94 : 1)));
      out.push([side[0] * c + up[0] * z, side[1] * c + up[1] * z, side[2] * c + up[2] * z]);
    }
    sink.skin(finish, [rowA, rowB], [out, out]);
  }
  sink.tone = [1, 1, 1];
}

/** A half-round trough hung on the edge. It runs on at both ends so corners meet. */
function drawGutter(sink: Sink, finish: Finish, a: Vec, b: Vec, side: Side, thick: number) {
  const length = Math.hypot(b[0] - a[0], b[2] - a[2]);
  if (length < 0.3) return;
  const flip = (b[0] - a[0]) * side.nz - (b[2] - a[2]) * side.nx < 0;
  if (flip) [a, b] = [b, a];
  const f = new Frame(a, side.nx, side.nz), slope = (b[1] - a[1]) / length;
  if (Math.abs(slope) > 0.05) return;
  const r = 0.075, steps = 4, y = -Math.min(thick * 0.35, 0.05);
  const ring = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = Math.PI + (i / steps) * Math.PI;
    return [Math.cos(angle) * r + r + 0.012, Math.sin(angle) * r * 1.1] as const;
  });
  const at = (u: number, w: number, v: number) => f.at(u, y + v + slope * u, w);
  const [s, e] = [-0.03, length + 0.03];
  for (let i = 0; i < steps; i++) {
    const [w0, v0] = ring[i], [w1, v1] = ring[i + 1];
    const normal: Vec = [side.nx * (w0 + w1 - 2 * r), v0 + v1, side.nz * (w0 + w1 - 2 * r)];
    sink.face(finish, [at(s, w0, v0), at(e, w0, v0), at(e, w1, v1), at(s, w1, v1)], normal);
  }
  // Rolled front lip, the dark inside, and closed ends.
  const lip = 2 * r + 0.012;
  block(sink, finish, f.shift(0, y), [s, e], [-0.012, 0.012], [lip - 0.012, lip + 0.012], { back: true });
  sink.face("dark", [at(s, 0, -0.02), at(e, 0, -0.02), at(e, lip, -0.02), at(s, lip, -0.02)], [0, 1, 0]);
  for (const u of [s, e]) sink.face(finish, ring.map(([w, v]) => at(u, w, v)), move([0, 0, 0], f.right, u === s ? -1 : 1));
}

function pipe(sink: Sink, finish: Finish, [x, z]: Pt, side: Side, over: number, top: number, foot: number) {
  const f = new Frame([x, 0, z], side.nx, side.nz), r = 0.045;
  const neck = top - Math.max(0.35, over * 0.8);
  // Elbow back to the wall, then straight down.
  for (const s of [-1, 1]) sink.face(finish, [f.at(s * r, top, over + 0.05), f.at(s * r, top, over + 0.14), f.at(s * r, neck, 0.13), f.at(s * r, neck, 0.04)], [f.right[0] * s, 0, f.right[2] * s]);
  sink.face(finish, [f.at(-r, top, over + 0.14), f.at(r, top, over + 0.14), f.at(r, neck, 0.13), f.at(-r, neck, 0.13)], [side.nx, 0.4, side.nz]);
  sink.face(finish, [f.at(-r, top, over + 0.05), f.at(r, top, over + 0.05), f.at(r, neck, 0.04), f.at(-r, neck, 0.04)], [-side.nx, -0.4, -side.nz]);
  block(sink, finish, f, [-r, r], [foot + 0.12, neck], [0.04, 0.13], { back: false, top: false });
  for (let y = foot + 1.2; y < neck; y += 2.6) block(sink, finish, f, [-r - 0.025, r + 0.025], [y, y + 0.05], [0, 0.142]);
}

/** A square tube that drops from the gutter and bends back into the wall. */
function spout(sink: Sink, finish: Finish, [x, z]: Pt, side: Side, over: number, top: number) {
  const f = new Frame([x, 0, z], side.nx, side.nz), r = 0.045, w = over + 0.085;
  const line: [number, number][] = [[w, top + 0.02], [w, top - 0.3], [w * 0.75, top - 0.44], [-0.02, top - 0.5]];
  for (let i = 1; i < line.length; i++) {
    const [[w0, v0], [w1, v1]] = [line[i - 1], line[i]];
    const l = Math.hypot(w1 - w0, v1 - v0), a: [number, number] = [(-(v1 - v0) / l) * r, ((w1 - w0) / l) * r];
    for (const d of [-1, 1]) {
      sink.face(finish, [f.at(-r, v0 + a[1] * d, w0 + a[0] * d), f.at(r, v0 + a[1] * d, w0 + a[0] * d), f.at(r, v1 + a[1] * d, w1 + a[0] * d), f.at(-r, v1 + a[1] * d, w1 + a[0] * d)], [side.nx * a[0] * d, a[1] * d, side.nz * a[0] * d]);
      sink.face(finish, [f.at(r * d, v0 + a[1], w0 + a[0]), f.at(r * d, v0 - a[1], w0 - a[0]), f.at(r * d, v1 - a[1], w1 - a[0]), f.at(r * d, v1 + a[1], w1 + a[0])], [f.right[0] * d, 0, f.right[2] * d]);
    }
  }
}

/** Cap a raised wall, and close the back of it down to the roof. */
function cope(sink: Sink, shell: Shell, k: number, finish: Finish, thick: number, high: number, out: number, back: Finish, clear: Clear) {
  const side = shell.sides[k], top = shell.tops[k];
  const n = shell.sides.length;
  const before = shell.sides[(k + n - 1) % n], after = shell.sides[(k + 1) % n];
  const joined = (other: number) => shell.lift[(other + n) % n] > 0;
  const bend = (p: Side, q: Side) => {
    const cos = p.nx * q.nx + p.nz * q.nz, sin = p.nx * q.nz - p.nz * q.nx;
    return Math.abs(sin) < 0.05 ? 0 : (1 - cos) / -sin;
  };
  const left = joined(k - 1) ? bend(before, side) : 0, right = joined(k + 1) ? bend(side, after) : 0;
  const f = new Frame([side.a[0], 0, side.a[1]], side.nx, side.nz);
  const slope = shell.lift[k];
  // The ends run on past a corner, along the slope they have there.
  const pitchAt = (i: number, j: number) => (top[j].v - top[i].v) / Math.max(1e-6, top[j].u - top[i].u);
  const start = pitchAt(0, 1), end = pitchAt(top.length - 2, top.length - 1);
  const at = (u: number, v: number, w: number) => {
    const d = u <= 1e-4 ? -left * w - (joined(k - 1) ? 0 : out) : u >= side.length - 1e-4 ? right * w + (joined(k + 1) ? 0 : out) : 0;
    return f.at(u + d, v + d * (d < 0 ? start : end), w);
  };
  for (let i = 1; i < top.length; i++) {
    const p = top[i - 1], q = top[i];
    if (q.u - p.u < 1e-4) continue;
    for (const [s, e] of clear(f.at(p.u, p.v + high, 0), f.at(q.u, q.v + high, 0))) {
      const u0 = p.u + (q.u - p.u) * s, u1 = p.u + (q.u - p.u) * e, v0 = p.v + (q.v - p.v) * s, v1 = p.v + (q.v - p.v) * e;
      const wOut = out, wIn = -thick - out;
      sink.face(finish, [at(u0, v0, wOut), at(u1, v1, wOut), at(u1, v1 + high, wOut), at(u0, v0 + high, wOut)], f.out);
      sink.face(finish, [at(u0, v0 + high, wOut), at(u1, v1 + high, wOut), at(u1, v1 + high, wIn), at(u0, v0 + high, wIn)], [0, 1, 0]);
      sink.face(back, [at(u0, v0 - slope - 0.1, -thick), at(u1, v1 - slope - 0.1, -thick), at(u1, v1, -thick), at(u0, v0, -thick)], [-side.nx, 0, -side.nz]);
      if (sink.far) continue;
      sink.face(finish, [at(u0, v0, wIn), at(u1, v1, wIn), at(u1, v1 + high, wIn), at(u0, v0 + high, wIn)], [-side.nx, 0, -side.nz]);
      sink.face(finish, [at(u0, v0, 0), at(u1, v1, 0), at(u1, v1, wOut), at(u0, v0, wOut)], [0, -1, 0]);
      sink.face(finish, [at(u0, v0, -thick), at(u1, v1, -thick), at(u1, v1, wIn), at(u0, v0, wIn)], [0, -1, 0]);
    }
  }
  if (sink.far) return;
  for (const [u, there, d] of [[0, joined(k - 1), -1], [side.length, joined(k + 1), 1]] as const) {
    if (there) continue;
    const v = d < 0 ? top[0].v : top[top.length - 1].v;
    sink.face(finish, [at(u, v, out), at(u, v, -thick - out), at(u, v + high, -thick - out), at(u, v + high, out)], [f.right[0] * d, 0, f.right[2] * d]);
  }
}

function drawFlat(sink: Sink, shell: Shell, roof: Extract<Roof, { kind: "flat" }>, clear: Clear) {
  const ring = shell.inner, y = roof.y;
  sink.sheet(roof.cover ?? "gravel", ring.map(([x, z]): Vec => [x, y, z]), triangulate(ring), [0, 1, 0]);
  if (!roof.parapet) {
    // A plain metal edge.
    shell.sides.forEach((side) => {
      const f = new Frame([side.a[0], 0, side.a[1]], side.nx, side.nz);
      for (const [s, e] of clear(f.at(0, y, 0), f.at(side.length, y, 0))) block(sink, roof.coping ?? "metal", f, [side.length * s - 0.03, side.length * e + 0.03], [y - 0.16, y + 0.05], [-0.1, 0.04], { back: true });
    });
    return;
  }
  shell.sides.forEach((_, k) => cope(sink, shell, k, roof.coping ?? "limestone", roof.wall ?? 0.3, roof.copingHigh ?? 0.1, roof.copingOut ?? 0.04, "concrete", clear));
}

/** Triangles for a simple outline, by cutting off ears. */
export function triangulate(ring: readonly Pt[]): number[] {
  const n = ring.length;
  const positive = area(ring) > 0;
  const turn = (a: Pt, b: Pt, c: Pt) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * (positive ? 1 : -1);
  const left = ring.map((_, i) => i), out: number[] = [];
  let guard = n * n;
  while (left.length > 3 && guard-- > 0) {
    let cut = -1, best = -Infinity;
    for (let i = 0; i < left.length; i++) {
      const [ia, ib, ic] = [left[(i + left.length - 1) % left.length], left[i], left[(i + 1) % left.length]];
      const [a, b, c] = [ring[ia], ring[ib], ring[ic]];
      const size = turn(a, b, c);
      if (size < -1e-9) continue;
      if (left.some((j) => j !== ia && j !== ib && j !== ic && turn(a, b, ring[j]) > 1e-9 && turn(b, c, ring[j]) > 1e-9 && turn(c, a, ring[j]) > 1e-9)) continue;
      // Prefer ears with a good shape over slivers.
      const shape = size / (Math.hypot(b[0] - a[0], b[1] - a[1]) ** 2 + Math.hypot(c[0] - b[0], c[1] - b[1]) ** 2);
      if (shape > best) {
        best = shape;
        cut = i;
      }
    }
    if (cut < 0) break;
    out.push(left[(cut + left.length - 1) % left.length], left[cut], left[(cut + 1) % left.length]);
    left.splice(cut, 1);
  }
  if (left.length === 3) out.push(left[0], left[1], left[2]);
  return out;
}

export { apart, sideBearing };
