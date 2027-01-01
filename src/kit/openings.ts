import type { Finish } from "./finish.ts";
import { block, Frame, turnedShaft, type Sink, type Vec } from "./mesh.ts";
import { drawWall, onFace, type Face, type Hole } from "./wall.ts";
import type { Profile } from "./plan.ts";
import { lit } from "./lit.ts";

// Windows, doors and porches. An Opening is plain data. `w` and `h` are the size of the hole in the wall, and `h`
// includes the arch. All other sizes have working defaults taken from the photographs of Koelbel, Hale and the VAC.

export type Head = "flat" | "round" | "segment" | "point";

/** Metal or wood frames with glass. */
export type Sash = {
  kind: "sash";
  finish?: Finish;
  glass?: Finish;
  /** Width of the outer frame. */
  frame?: number;
  /** Panes across and up. */
  lights?: readonly [number, number];
  /** A heavier bar this far down from the top, as a share of the height, with its own panes above it. */
  transom?: number;
  upper?: readonly [number, number];
  /** Width of the thin bars. */
  bar?: number;
  /** Shows the meeting rail of a sliding sash, halfway up. */
  hung?: boolean;
};
export type Doors = {
  kind: "doors";
  finish?: Finish;
  leaves?: number;
  /** "panelled" has raised wood panels under a small light, "glazed" is a metal frame with a full pane, "flush" is a plain slab. */
  style?: "panelled" | "glazed" | "flush";
  /** Height of the leaves. Glass fills the rest. */
  leaf?: number;
  upper?: readonly [number, number];
};
export type Blind = { kind: "blind"; finish?: Finish; /** Raised inner panel. */ panel?: boolean };
export type Louvre = { kind: "louvre"; finish?: Finish; pitch?: number };
/** A porch or loggia cut into the building. */
export type Room = {
  kind: "room";
  deep: number;
  walls?: Finish;
  ceiling?: Finish;
  floor?: Finish;
  /** What is on the back wall. `at` counts from the left end of the room, and `sill` from its floor. */
  back?: readonly { at: number; sill?: number; put: Opening }[];
  /** Height of the room when it is not the height of the opening. */
  high?: number;
  /** The floor rises toward the back with the ground. Without it the floor is level, above the highest ground in the room. */
  slopes?: boolean;
};
export type Fill = Sash | Doors | Blind | Louvre | Room | { kind: "void" };

export type Surround = {
  finish?: Finish;
  /** Width beside the opening, and above it if `head` is not given. */
  wide?: number;
  head?: number;
  /** Runs under the opening as well. */
  foot?: boolean;
  out?: number;
  /** Two steps instead of one flat face. */
  moulded?: boolean;
  /** Lays the arch in this many separate stones, and its sides to match. */
  stones?: number;
};
export type Sill = { finish?: Finish; high?: number; out?: number; horn?: number };
export type Columns = { finish?: Finish; radius?: number; square?: boolean; base?: number; capital?: number };

export type Opening = {
  w: number;
  h: number;
  head?: Head;
  /** Height of the curve for "segment" and "point". */
  rise?: number;
  /** How far the glass or door sits behind the wall. */
  deep?: number;
  /** Lights side by side, or their relative widths, with stone bars between them. */
  cols?: number | readonly number[];
  /** Lights above each other, from the bottom. */
  rows?: number | readonly number[];
  /** Width of the stone bars, and of the level ones where they differ. */
  stone?: number;
  cross?: number;
  /** How far these bars stand behind the wall. Left out, they are nearly flush with it. */
  barsBack?: number;
  stoneFinish?: Finish;
  surround?: Surround | null;
  sill?: Sill | null;
  /** A plain block over the opening. */
  lintel?: { finish?: Finish; high?: number; out?: number; horn?: number } | null;
  fill?: Fill;
  /** Repeats the arch this many times on columns, or on piers when `columns` is null. `w` is one clear span. */
  bays?: number;
  pier?: number;
  columns?: Columns | null;
  /** A rail across the front, this high. */
  rail?: number;
  /** Cuts no hole. Only the surround and sill are laid on the wall, as in a relieving arch around two windows. */
  relief?: boolean;
};

const TRIM: Finish = "limestone";

/** Small windows in a narrow stone frame. The far version draws only the sides of the frame. */
export const thinFrame = (o: Opening) => !!o.surround && (o.surround.wide ?? 0.2) < 0.15 && !o.surround.foot && (o.head ?? "flat") === "flat";

/** From afar the smallest of them, about a square metre, keep only a light sill this high. */
export const farSill = (o: Opening) => (thinFrame(o) && o.w * o.h < 1.1 ? (o.surround!.wide ?? 0.2) * 1.7 : 0);

/** Total width, with every bay and pier. */
export const spanOf = (o: Opening) => o.w * (o.bays ?? 1) + (o.pier ?? 0.5) * ((o.bays ?? 1) - 1);

/** Top line of one bay, from its left foot at 0. */
function headLine(o: Opening, far: boolean): Profile {
  const { w, h, head = "flat" } = o;
  if (head === "flat") return [{ u: 0, v: h }, { u: w, v: h }];
  const half = w / 2;
  // From afar the little arches of a chimney are square, and as large as before.
  if (far && w < 0.6) return [{ u: 0, v: h - w * 0.11 }, { u: w, v: h - w * 0.11 }];
  // From afar a small arch keeps three straight pieces. Two would make it pointed.
  const steps = far ? (w > 1.8 ? 8 : head === "point" ? (w > 0.7 ? 4 : 2) : 3) : w > 1.8 ? 16 : 10;
  const points: Profile = [];
  if (head === "point") {
    const rise = o.rise ?? w * 0.75;
    // Each side is an arc centred on the spring line.
    const r = (rise * rise + half * half) / (2 * half);
    const most = Math.asin(Math.min(1, rise / r));
    for (let i = 0; i <= steps / 2; i++) {
      const a = (most * i) / (steps / 2);
      points.push({ u: r - r * Math.cos(a), v: h - rise + r * Math.sin(a) });
    }
    const left = points.slice();
    for (let i = left.length - 2; i >= 0; i--) points.push({ u: w - left[i].u, v: left[i].v });
    return points;
  }
  const rise = head === "round" ? half : (o.rise ?? w * 0.2);
  const r = (half * half + rise * rise) / (2 * rise);
  const most = head === "round" ? Math.PI / 2 : Math.asin(Math.min(1, half / r));
  for (let i = 0; i <= steps; i++) {
    const a = -most + (2 * most * i) / steps;
    points.push({ u: half + r * Math.sin(a), v: h - rise + r * (Math.cos(a) - Math.cos(most)) });
  }
  points[0].u = 0;
  points[steps].u = w;
  return points;
}

const shifted = (p: Profile, u: number, v: number): Profile => p.map((q) => ({ u: q.u + u, v: q.v + v }));

/** The hole or holes an opening needs, with its left end at `u` and its foot at `v`. */
export function holesOf(o: Opening, u: number, v: number, far: boolean): Hole[] {
  const bays = o.bays ?? 1, pier = o.pier ?? 0.5;
  const top = headLine(o, far);
  const flat = (a: number, b: number, y: number): Profile => [{ u: a, v: y }, { u: b, v: y }];
  if (bays === 1 || o.columns === null)
    return Array.from({ length: bays }, (_, i) => {
      const at = u + i * (o.w + pier);
      return { lo: flat(at, at + o.w, v), hi: shifted(top, at, v) };
    });
  const spring = top[0].v;
  const hi: Profile = [];
  for (let i = 0; i < bays; i++) {
    hi.push(...shifted(top, u + i * (o.w + pier), v));
    if (i < bays - 1 && spring < o.h) hi.push({ u: hi[hi.length - 1].u, v: v + spring }, { u: hi[hi.length - 1].u + pier, v: v + spring });
  }
  return [{ lo: flat(u, u + spanOf(o), v), hi }];
}

type P2 = readonly [number, number];
/** Walk around the opening: up the left side, over the head and down the right. */
const around = (hole: Hole, foot: boolean): P2[] => {
  const base = hole.lo[0].v;
  const path: P2[] = [[hole.hi[0].u, base], ...hole.hi.map(({ u, v }): P2 => [u, v]), [hole.hi[hole.hi.length - 1].u, base]];
  const clean = path.filter((p, i) => !i || Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) > 1e-5);
  return foot ? [...clean, clean[0]] : clean;
};

/** The same walk moved away from the opening by `side` beside it and `head` above it. */
function widen(path: readonly P2[], side: number, head: number, closed: boolean): P2[] {
  const n = path.length;
  const step = (a: P2, b: P2): P2 => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Left of the direction of travel is away from the opening.
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  return path.map((p, i) => {
    const before = i ? step(path[i - 1], p) : closed ? step(path[n - 2], p) : null;
    const after = i < n - 1 ? step(p, path[i + 1]) : closed ? step(p, path[1]) : null;
    const a = before ?? after!, b = after ?? before!;
    const k = 1 + a[0] * b[0] + a[1] * b[1];
    const m: P2 = [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
    return [p[0] + m[0] * side, p[1] + m[1] * (m[1] > 0 ? head : side)];
  });
}

/** Run a moulding around an opening. Each step is [how far from the opening, how far out of the wall]. */
function mould(sink: Sink, finish: Finish, face: Face, path: readonly P2[], steps: readonly P2[], head: number, closed: boolean) {
  // Steps away from the opening are above 0, and steps into it, as for a frame, are below.
  const widest = steps.reduce((most, [s]) => (Math.abs(s) > Math.abs(most) ? s : most), 0) || 1;
  const rows = steps.map(([s]) => widen(path, s, (s / widest) * head, closed));
  const at = ([u, v]: P2, out: number) => face.frame.at(u, v, out);
  for (let j = 1; j < steps.length; j++)
    for (let i = 1; i < path.length; i++) {
      const [p, q] = [rows[j - 1], rows[j]];
      if (Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]) < 1e-5) continue;
      sink.face(finish, [at(p[i - 1], steps[j - 1][1]), at(q[i - 1], steps[j][1]), at(q[i], steps[j][1]), at(p[i], steps[j - 1][1])]);
    }
}

/** An arch and its sides laid in separate stones with open joints. `count` is for the arch alone. */
function laidArch(sink: Sink, finish: Finish, face: Face, hole: Hole, wide: number, head: number, out: number, back: number, count: number) {
  const path = around(hole, false), n = path.length - 1;
  const outer = widen(path, wide, head, false), behind = widen(path, 0.012, 0.012, false);
  const at = ([u, v]: P2, w: number) => face.frame.at(u, v, w);
  const on = (line: readonly P2[], t: number): P2 => {
    const i = Math.min(n - 1, Math.floor(t)), k = t - i;
    return [line[i][0] + (line[i + 1][0] - line[i][0]) * k, line[i][1] + (line[i + 1][1] - line[i][1]) * k];
  };
  const upright = (i: number) => Math.abs(path[i][0] - path[i + 1][0]) < 1e-6;
  const first = upright(0) ? 1 : 0, last = upright(n - 1) ? n - 1 : n;
  const cuts: number[] = [];
  const run = (from: number, to: number, stones: number) => { for (let i = 0; i < stones; i++) cuts.push(from + ((to - from) * i) / stones); };
  const side = (i: number) => Math.max(1, Math.round(Math.abs(path[i][1] - path[i + 1][1]) / Math.max(0.3, wide * 0.6)));
  if (first) run(0, 1, side(0));
  run(first, last, count);
  if (last < n) run(last, n, side(n - 1));
  cuts.push(n);
  // The joints: one dark ring a little behind the stones.
  sink.tone = [0.5, 0.48, 0.46];
  for (let i = 1; i <= n; i++) {
    sink.face(finish, [at(outer[i - 1], out - 0.02), at(path[i - 1], out - 0.02), at(path[i], out - 0.02), at(outer[i], out - 0.02)]);
    if (back > 0) sink.face(finish, [at(behind[i - 1], out - 0.02), at(behind[i - 1], -back), at(behind[i], -back), at(behind[i], out - 0.02)]);
  }
  for (let j = 1; j < cuts.length; j++) {
    const a = cuts[j - 1], b = cuts[j];
    const long = Math.hypot(on(path, a)[0] - on(path, b)[0], on(path, a)[1] - on(path, b)[1]) || 1;
    const gap = Math.min(0.12, 0.006 / long) * (b - a);
    const ts = [a + (j > 1 ? gap : 0), ...Array.from({ length: Math.ceil(b) - Math.floor(a) - 1 }, (_, i) => Math.floor(a) + 1 + i).filter((t) => t > a + 1e-3 && t < b - 1e-3), b - (j < cuts.length - 1 ? gap : 0)];
    const w = out + (Math.abs(Math.sin(j * 91.7) * 4375.5) % 1) * Math.min(0.02, wide * 0.04);
    sink.tone = stoneTone(j * 7 + count);
    for (let k = 1; k < ts.length; k++) {
      const [p, q, r, s] = [on(path, ts[k - 1]), on(path, ts[k]), on(outer, ts[k]), on(outer, ts[k - 1])];
      sink.face(finish, [at(s, w), at(p, w), at(q, w), at(r, w)]);
      sink.face(finish, [at(s, 0), at(s, w), at(r, w), at(r, 0)]);
      if (back > 0) sink.face(finish, [at(p, w), at(p, -back), at(q, -back), at(q, w)]);
    }
    for (const [t, other] of [[ts[0], b], [ts[ts.length - 1], a]] as const) {
      const p = on(path, t), q = on(outer, t), o = on(path, other), here = at(p, 0), away = at(o, 0);
      sink.face(finish, [at(p, w), at(q, w), at(q, out - 0.03), at(p, out - 0.03)], [here[0] - away[0], here[1] - away[1], here[2] - away[2]]);
    }
  }
  sink.tone = [1, 1, 1];
}

/** A steady small change in tone for the nth stone. */
export function stoneTone(n: number, amount = 0.14): Vec {
  const r = Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5453) % 1, g = Math.abs(Math.sin(n * 71.7 + 9.1) * 24634.6345) % 1;
  const k = 1 + (r - 0.5) * 2 * amount;
  return [k, k * (1 + (g - 0.5) * amount * 0.4), k * (1 + (g - 0.5) * amount * 0.8)];
}

/** Part of a hole between two uprights and two levels, for one light. */
type Cell = { u0: number; u1: number; v0: number; hi: Profile };

const cutProfile = (p: Profile, u0: number, u1: number, most = Infinity): Profile => {
  const read = (u: number) => {
    for (let i = 1; i < p.length; i++) if (u <= p[i].u + 1e-9 && p[i].u - p[i - 1].u > 1e-9) return p[i - 1].v + ((p[i].v - p[i - 1].v) * (u - p[i - 1].u)) / (p[i].u - p[i - 1].u);
    return p[p.length - 1].v;
  };
  const all = [{ u: u0, v: read(u0) }, ...p.filter(({ u }) => u > u0 + 1e-4 && u < u1 - 1e-4), { u: u1, v: read(u1) }];
  return all.map(({ u, v }) => ({ u, v: Math.min(v, most) }));
};
const topAt = (c: Cell, u: number) => cutProfile(c.hi, u, u + 1e-6)[0].v;

/** A flat pane that fills a cell. */
function pane(sink: Sink, finish: Finish, face: Face, c: Cell, w: number) {
  const f = face.frame;
  sink.face(finish, [f.at(c.u0, c.v0, w), f.at(c.u1, c.v0, w), ...[...c.hi].reverse().map(({ u, v }) => f.at(u, v, w))]);
}

/** The window a pane belongs to: its place on the wall, its size, and a number from 0 to 15 that says how it is furnished. */
type Behind = { u: number; v: number; w: number; h: number; own: number };

const isGlass = (finish: Finish) => finish === "glass" || finish === "glassHome" || finish === "glassOffice";
/** Painted sashes that slide belong to houses, and houses have curtains. */
const glassOf = (fill: Partial<Sash> | undefined): Finish => fill?.glass ?? (fill?.hung && fill.finish && fill.finish !== "metal" ? "glassHome" : "glass");

const roll = (...n: number[]) => { const x = Math.sin(n.reduce((sum, v, i) => sum + v * [127.1, 311.7, 74.7, 53.3][i], 0)) * 43758.5453; return x - Math.floor(x); };
/** Tall glass over several storeys has a room on each. `bare` leaves out blinds and curtains, as in a door. */
function behind(face: Face, o: Opening, hole: Hole, c: Cell, bare = false): Behind {
  const u = hole.lo[0].u, w = hole.lo[hole.lo.length - 1].u - u, foot = hole.lo[0].v;
  const storeys = o.h > 3.6 && o.rows !== undefined;
  const v = storeys ? c.v0 : foot, h = storeys ? Math.max(...c.hi.map((p) => p.v)) - v : o.h;
  // Its place along the wall, its height and the way it faces are the same in the near and the far drawing. Rounded off the
  // usual grid, so that both get one number. Neighbours on one floor are mostly lit or dark together.
  const { frame } = face, at = frame.at(u + w / 2, v), tenth = (n: number) => Math.round(n * 10 + 0.137) / 10;
  const x = tenth(at[0] * frame.right[0] + at[2] * frame.right[2]), y = tenth(at[1]), z = tenth(Math.atan2(frame.nx, frame.nz) * 3);
  const party = roll(Math.floor(x / 8), Math.floor(y / 3.2), z) > 0.56, odd = roll(x, y, z) > 0.84;
  return { u, v, w, h, own: (bare ? 0 : Math.floor(roll(z, x, y) * 8) * 2) + Number(party !== odd) };
}

/**
 * A pane that tells its shader where it lies in the window, so the room, the blind or the curtains behind it have the size of
 * the window. The corners keep this in their colour, which glass has no other use for. src/surfaces/glass.ts reads it.
 */
function glazing(sink: Sink, finish: Finish, face: Face, c: Cell, w: number, room: Behind, share = 1) {
  const start = sink.color.length;
  pane(sink, finish, face, c, w);
  if (!isGlass(finish)) return;
  const corners = [{ u: c.u0, v: c.v0 }, { u: c.u1, v: c.v0 }, ...[...c.hi].reverse()];
  if (sink.color.length - start !== corners.length * 4) return;
  const place = (at: number, from: number, size: number) => Math.round(Math.min(1, Math.max(0, (at - from) / size)) * 200);
  corners.forEach(({ u, v }, i) => sink.color.list.set([Math.round((share * 200 - 8) / 16) * 16 + room.own, place(u, room.u, room.w), place(v, room.v, room.h)], start + i * 4));
}

/** Split a length into relative shares with bars between. */
function split(total: number, shares: number | readonly number[] | undefined, bar: number): [number, number][] {
  const list = typeof shares === "number" ? Array<number>(shares).fill(1) : (shares ?? [1]);
  const room = total - bar * (list.length - 1), sum = list.reduce((a, b) => a + b, 0);
  let at = 0;
  return list.map((share) => {
    const from = at, to = at + (room * share) / sum;
    at = to + bar;
    return [from, to];
  });
}

export type Draw = {
  sink: Sink;
  face: Face;
  /** Finish of the wall around the opening. */
  wall: Finish;
  /** Measured ground. A porch floor is kept above it. */
  ground?: (x: number, z: number) => number;
};

/** Draw everything that belongs to an opening except the hole itself. */
export function drawOpening({ sink, face, wall, ground }: Draw, o: Opening, u: number, v: number) {
  const far = sink.far;
  // Narrow level bars are too thin to see from afar.
  if (far && (o.cross ?? 1) < 0.25) o = { ...o, rows: undefined };
  const deep = o.deep ?? (o.fill?.kind === "doors" ? 0.35 : 0.2);
  const s = o.surround;
  const out = s ? (s.out ?? 0.045) : 0;
  const trim = s?.finish ?? TRIM;
  const f = face.frame;
  const width = spanOf(o);
  const room = o.fill?.kind === "room" ? o.fill : undefined;
  const holes = holesOf(o, u, v, far);
  const wide = s?.wide ?? 0.2, head = s?.head ?? wide;

  if (o.relief) {
    if (s)
      for (const hole of holes)
        if (s.stones && !far) laidArch(sink, trim, face, hole, wide, head, out, 0, s.stones);
        else mould(sink, trim, face, around(hole, !!s.foot), far ? [[wide, out], [0, out]] : [[wide, 0], [wide, out], [0, out], [0, 0]], head, !!s.foot);
    return;
  }

  if (far) {
    // One flat picture in the plane of the wall, so nothing can flicker at a distance. Only a porch as wide as Norlin's keeps
    // its room, or it would be a black band across the front.
    const porch = o.w > 10 ? room : undefined;
    if (porch) drawRoom({ sink, face, wall, ground }, o, porch, u, v, width, 0);
    for (const hole of holes) {
      const path = around(hole, !!s?.foot);
      const small = farSill(o);
      if (small) {
        const a = hole.lo[0].u, b = hole.lo[hole.lo.length - 1].u, y = hole.lo[0].v;
        sink.face(trim, [f.at(a, y - small, 0), f.at(b, y - small, 0), f.at(b, y, 0), f.at(a, y, 0)]);
      } else if (s && thinFrame(o)) {
        // A thin frame shrinks to its two sides, a little wider to keep the same light.
        const a = hole.lo[0].u, b = hole.lo[hole.lo.length - 1].u, side = wide * 1.35, y = hole.lo[0].v;
        for (const e of [a - side, b]) sink.face(trim, [f.at(e, y, 0), f.at(e + side, y, 0), f.at(e + side, y + o.h, 0), f.at(e, y + o.h, 0)]);
      } else if (s) mould(sink, trim, face, path, [[wide, 0], [0, 0]], head, !!s.foot);
      if (!porch) cells(o, hole).forEach((c) => {
        const fill = o.fill;
        const finish: Finish = !fill || fill.kind === "sash" ? glassOf(fill) : fill.kind === "doors" ? (fill.style === "glazed" ? "glass" : (fill.finish ?? "wood")) : fill.kind === "blind" ? (fill.finish ?? TRIM) : "dark";
        // From afar the dark frame and bars blend with the glass, so the glass gives that much less light.
        glazing(sink, finish, face, c, 0, behind(face, o, hole, c, fill?.kind === "doors"), isGlass(finish) ? glassShare(fill, c) : 1);
      });
      stoneBars(sink, o, face, hole, 0, 0);
      if (o.sill && !s?.foot && !thinFrame(o)) {
        const { finish = TRIM, high = 0.14, horn = 0.08 } = o.sill;
        const a = hole.lo[0].u - horn, b = hole.lo[hole.lo.length - 1].u + horn;
        if (high > 0.1) sink.face(finish, [f.at(a, v - high, 0.03), f.at(b, v - high, 0.03), f.at(b, v, 0.03), f.at(a, v, 0.03)]);
      }
    }
    if (o.lintel) {
      const { finish = TRIM, high = 0.3, horn = 0.15 } = o.lintel, y = v + o.h + (s ? head : 0);
      sink.face(finish, [f.at(u - horn, y, 0.03), f.at(u + width + horn, y, 0.03), f.at(u + width + horn, y + high, 0.03), f.at(u - horn, y + high, 0.03)]);
    }
    if ((o.bays ?? 1) > 1 && o.columns !== null) {
      const { finish = TRIM, radius = 0.24 } = o.columns ?? {}, pier = o.pier ?? 0.5, spring = headLine(o, far)[0].v;
      for (let i = 1; i < (o.bays ?? 1); i++) {
        const at = u + i * (o.w + pier) - pier / 2;
        sink.face(finish, [f.at(at - radius, v, 0.03), f.at(at + radius, v, 0.03), f.at(at + radius, v + spring, 0.03), f.at(at - radius, v + spring, 0.03)]);
      }
    }
    return;
  }

  const back = room ? Math.min(0.45, room.deep) : deep;
  for (const hole of holes) {
    const foot = !!s?.foot;
    const path = around(hole, foot);
    if (s) {
      const steps: P2[] = s.moulded
        ? [[wide, 0], [wide, out + 0.025], [wide * 0.72, out + 0.025], [wide * 0.6, out], [0.03, out], [0, out - 0.03]]
        : wide < 0.15 && !s.stones
          ? [[wide, 0], [wide, out], [0, out]]
          : [[wide, 0], [wide, out], [0.018, out], [0, out - 0.018]];
      // The reveal belongs to the same stones.
      if (s.stones && !foot) laidArch(sink, trim, face, hole, wide, head, out, back, s.stones);
      else mould(sink, trim, face, path, [...steps, [0, -back]], head, foot);
    } else mould(sink, wall, face, path, [[0, 0], [0, -back]], 0, false);
    const u0 = hole.lo[0].u, u1 = hole.lo[hole.lo.length - 1].u;
    if (!foot) {
      if (o.sill) {
        const { finish = TRIM, high = 0.14, out: lip = 0.07, horn = 0.08 } = o.sill;
        const a = u0 - horn, b = u1 + horn;
        const p = (uu: number, vv: number, w: number) => f.at(uu, vv, w);
        // The top slopes to shed water.
        sink.face(finish, [p(a, v - high, lip), p(b, v - high, lip), p(b, v - 0.02, lip), p(a, v - 0.02, lip)]);
        sink.face(finish, [p(a, v - 0.02, lip), p(b, v - 0.02, lip), p(b, v, 0), p(a, v, 0)]);
        sink.face(finish, [p(u0, v, 0), p(u1, v, 0), p(u1, v + 0.015, -back), p(u0, v + 0.015, -back)], [0, 1, 0]);
        sink.face(finish, [p(a, v - high, 0), p(b, v - high, 0), p(b, v - high, lip), p(a, v - high, lip)], [0, -1, 0]);
        for (const [e, d] of [[a, -1], [b, 1]] as const) sink.face(finish, [p(e, v - high, 0), p(e, v - high, lip), p(e, v - 0.02, lip), p(e, v, 0)], [f.right[0] * d, 0, f.right[2] * d]);
        // A porch has a floor of its own there, and two in one plane would flicker.
      } else if (!room) sink.face(s ? trim : wall, [f.at(u0, v, 0), f.at(u1, v, 0), f.at(u1, v, -back), f.at(u0, v, -back)], [0, 1, 0]);
    }
    if (room) continue;
    stoneBars(sink, o, face, hole, o.barsBack === undefined ? Math.min(out, 0.03) - 0.02 : -Math.min(o.barsBack, back - 0.05), -back);
    const list = cells(o, hole);
    for (const c of list) drawFill(sink, face, o.fill ?? { kind: "sash" }, c, -back, behind(face, o, hole, c, o.fill?.kind === "doors"));
  }
  if (o.lintel) {
    const { finish = TRIM, high = 0.3, out: lip = 0.03, horn = 0.15 } = o.lintel;
    const extra = s ? head : 0;
    block(sink, finish, f, [u - horn, u + width + horn], [v + o.h + extra, v + o.h + extra + high], [0, lip]);
  }
  if (room) drawRoom({ sink, face, wall, ground }, o, room, u, v, width, back);
  if ((o.bays ?? 1) > 1 && o.columns !== null) {
    const { finish = TRIM, radius = 0.24, square = false, base = 0.18, capital = 0.2 } = o.columns ?? {};
    const pier = o.pier ?? 0.5;
    const spring = headLine(o, false)[0].v;
    for (let i = 1; i < (o.bays ?? 1); i++) {
      const at = u + i * (o.w + pier) - pier / 2;
      const w = -back / 2;
      if (square) block(sink, finish, f, [at - radius, at + radius], [v, v + spring], [w - radius, w + radius], { back: true, top: false, bottom: false });
      else column(sink, finish, f.at(at, v, w), spring, radius, f, base, capital);
    }
  }
  if (o.rail) drawRail(sink, f, [u + 0.02, u + width - 0.02], v, o.rail, -0.12);
}

/** A round column with a square plinth, a swelling base and a plain capital. */
export function column(sink: Sink, finish: Finish, at: Vec, high: number, radius: number, frame: Frame, base = 0.18, capital = 0.2) {
  if (sink.far) {
    turnedShaft(sink, finish, at, [[0, radius], [high, radius * 0.9]], 6);
    return;
  }
  const r = radius, top = high - capital;
  const rows: [number, number][] = [];
  if (base) rows.push([base * 0.45, r * 1.28], [base * 0.7, r * 1.28], [base * 0.7, r * 1.16], [base, r]);
  else rows.push([0, r]);
  // A slight swelling keeps the shaft from looking like pipe.
  rows.push([base + (top - base) * 0.35, r * 0.99], [top - 0.07, r * 0.86]);
  if (capital) rows.push([top - 0.07, r * 0.94], [top - 0.03, r * 0.94], [top - 0.03, r * 0.87], [top + capital * 0.15, r * 0.88], [top + capital * 0.55, r * 1.16]);
  else rows.push([high, r * 0.86]);
  turnedShaft(sink, finish, at, rows, radius > 0.3 ? 24 : 16);
  const g = { u: r * 1.32, c: r * 1.24 };
  const f = new Frame(at, frame.nx, frame.nz);
  if (base) block(sink, finish, f, [-g.u, g.u], [0, base * 0.45], [-g.u, g.u], { back: true, bottom: false });
  if (capital) block(sink, finish, f, [-g.c, g.c], [top + capital * 0.55, high], [-g.c, g.c], { back: true, top: false });
}

function cells(o: Opening, hole: Hole): Cell[] {
  const bar = o.stone ?? 0.14;
  const u0 = hole.lo[0].u, u1 = hole.lo[hole.lo.length - 1].u, v0 = hole.lo[0].v;
  const list: Cell[] = [];
  if (o.fill?.kind === "room") return [{ u0, u1, v0, hi: hole.hi }];
  const ups = split(o.h, o.rows, o.cross ?? bar);
  for (const [a, b] of split(u1 - u0, o.cols, bar))
    ups.forEach(([lo, hi], i) => list.push({ u0: u0 + a, u1: u0 + b, v0: v0 + lo, hi: cutProfile(hole.hi, u0 + a, u0 + b, i === ups.length - 1 ? Infinity : v0 + hi) }));
  return list;
}

/** Stone uprights and cross bars between the lights. */
function stoneBars(sink: Sink, o: Opening, face: Face, hole: Hole, front: number, back: number) {
  if (o.fill?.kind === "room") return;
  const bar = o.stone ?? 0.14, finish = o.stoneFinish ?? o.surround?.finish ?? TRIM, f = face.frame;
  const u0 = hole.lo[0].u, u1 = hole.lo[hole.lo.length - 1].u, v0 = hole.lo[0].v;
  const cols = split(u1 - u0, o.cols, bar), rows = split(o.h, o.rows, o.cross ?? bar);
  const flat = { left: front > back, right: front > back, top: false, bottom: false };
  for (let i = 1; i < cols.length; i++) {
    const a = u0 + cols[i - 1][1], b = u0 + cols[i][0];
    const top = Math.max(...cutProfile(hole.hi, a, b).map(({ v }) => v));
    block(sink, finish, f, [a, b], [v0, top], [back, front], flat);
  }
  for (let j = 1; j < rows.length; j++)
    for (const [a, b] of cols) block(sink, finish, f, [u0 + a, u0 + b], [v0 + rows[j - 1][1], v0 + rows[j][0]], [back, front], { left: false, right: false, top: front > back, bottom: front > back });
}

function drawFill(sink: Sink, face: Face, fill: Fill, c: Cell, w: number, room: Behind) {
  const f = face.frame;
  const wide = c.u1 - c.u0, high = Math.max(...c.hi.map(({ v }) => v)) - c.v0;
  if (fill.kind === "void" || fill.kind === "room") return;
  if (fill.kind === "blind") {
    pane(sink, fill.finish ?? TRIM, face, c, w);
    if (fill.panel) block(sink, fill.finish ?? TRIM, f, [c.u0 + 0.12, c.u1 - 0.12], [c.v0 + 0.12, c.v0 + high - 0.12], [w, w + 0.035]);
    return;
  }
  if (fill.kind === "louvre") {
    const finish = fill.finish ?? "metal", pitch = fill.pitch ?? 0.16;
    pane(sink, "dark", face, c, w - 0.05);
    sink.quiet = true;
    const n = Math.max(2, Math.floor(high / pitch));
    for (let i = 0; i < n; i++) {
      const v = c.v0 + (i * high) / n;
      const reach = (level: number) => {
        // Blades shorten under an arch.
        const inside = c.hi.filter((p) => p.v >= level - 1e-6);
        return inside.length > 1 ? [inside[0].u, inside[inside.length - 1].u] : [0, 0];
      };
      const [a, b] = reach(v + pitch * 0.9);
      if (b - a > 0.02) sink.face(finish, [f.at(a, v, w + 0.1), f.at(b, v, w + 0.1), f.at(b, v + pitch * 0.95, w), f.at(a, v + pitch * 0.95, w)]);
    }
    sink.quiet = false;
    return;
  }
  if (fill.kind === "doors") return drawDoors(sink, face, fill, c, w, room);
  sash(sink, face, fill, c, w, room);
}

/** How much of a window is glass and not frame. */
function glassShare(fill: Opening["fill"], c: Cell) {
  const { frame = 0.055, lights = [1, 1], transom, bar = 0.028, hung } = (fill?.kind === "sash" ? fill : {}) as Partial<Sash>;
  const wide = c.u1 - c.u0, high = Math.max(...c.hi.map(({ v }) => v)) - c.v0;
  const across = wide - frame * 2 - (lights[0] - 1) * bar, up = high - frame * 2 - (lights[1] - 1) * bar - (transom || hung ? 0.05 : 0);
  return Math.min(1, Math.max(0.4, (across * up) / (wide * high) + 0.05));
}

function sash(sink: Sink, face: Face, fill: Sash, c: Cell, w: number, room: Behind) {
  const { finish = "metal", frame = 0.055, lights = [1, 1], transom, upper = lights, bar = 0.028, hung } = fill;
  const f = face.frame, front = w + 0.045, wide = c.u1 - c.u0;
  glazing(sink, glassOf(fill), face, c, w, room);
  sink.quiet = true;
  // Outer frame, with the thin inner edge that catches the light.
  const hole: Hole = { lo: [{ u: c.u0, v: c.v0 }, { u: c.u1, v: c.v0 }], hi: c.hi };
  // A small light has a shallow frame, drawn as its face alone.
  if (wide < 1 && frame <= 0.06) mould(sink, finish, face, around(hole, true), [[0, w + 0.03], [-frame, w + 0.03]], -frame, true);
  else mould(sink, finish, face, around(hole, true), [[0, w + 0.045], [-frame, w + 0.045], [-frame, w]], -frame, true);
  const a = c.u0 + frame, b = c.u1 - frame, v0 = c.v0 + frame;
  const top = Math.max(...c.hi.map(({ v }) => v)) - frame;
  const upright = (u: number, from: number, to: number, t: number, depth: number) => {
    const reach = Math.min(to, topAt(c, u) - frame * 0.8);
    if (reach - from > 0.03) block(sink, finish, f, [u - t / 2, u + t / 2], [from, reach], [w, w + depth], { top: false, bottom: false, left: t > 0.03, right: t > 0.03 });
  };
  const cross = (v: number, t: number, depth: number) => {
    const inside = c.hi.filter((p) => p.v >= v);
    const l = Math.max(a, inside.length ? inside[0].u : a), r = Math.min(b, inside.length ? inside[inside.length - 1].u : b);
    block(sink, finish, f, [l, r], [v - t / 2, v + t / 2], [w, w + depth], { left: false, right: false, top: t > 0.03, bottom: t > 0.03 });
  };
  const grid = ([nx, ny]: readonly [number, number], from: number, to: number) => {
    for (let i = 1; i < nx; i++) upright(a + ((b - a) * i) / nx, from, to, bar, 0.025);
    for (let j = 1; j < ny; j++) cross(from + ((to - from) * j) / ny, bar, 0.025);
  };
  if (transom) {
    const at = top - (top - v0) * transom;
    grid(lights, v0, at);
    grid(upper, at, top);
    cross(at, 0.05, 0.045);
  } else {
    grid(lights, v0, top);
    if (hung) cross((v0 + top) / 2, 0.05, front - w);
  }
  sink.quiet = false;
}

function drawDoors(sink: Sink, face: Face, door: Doors, c: Cell, w: number, room: Behind) {
  const { style = "glazed", leaves = 2, leaf } = door;
  const finish = door.finish ?? (style === "panelled" ? "wood" : "metal");
  const f = face.frame;
  const top = Math.max(...c.hi.map(({ v }) => v));
  const spring = Math.min(c.hi[0].v, c.hi[c.hi.length - 1].v);
  // Metal doors are square, with the arch glazed above them. Wood ones may follow the arch.
  const most = leaf ? c.v0 + leaf : style === "glazed" && spring < top - 0.05 ? spring : top;
  pane(sink, "dark", face, c, w - 0.004);
  if (top - most > 0.1) {
    sash(sink, face, { kind: "sash", finish, frame: 0.06, lights: door.upper ?? [leaves, 1] }, { ...c, v0: most }, w, room);
  }
  if (!sink.far && style !== "flush") {
    const [x, y, z] = f.at((c.u0 + c.u1) / 2, Math.min(top, c.v0 + 3.2) + 0.1, 1.5);
    lit.doors.push({ x, y, z, wide: c.u1 - c.u0 });
  }
  const jamb = 0.05;
  block(sink, finish, f, [c.u0, c.u0 + jamb], [c.v0, Math.min(most, spring)], [w, w + 0.07], { left: false, bottom: false });
  block(sink, finish, f, [c.u1 - jamb, c.u1], [c.v0, Math.min(most, spring)], [w, w + 0.07], { right: false, bottom: false });
  const each = (c.u1 - c.u0 - jamb * 2) / leaves;
  for (let i = 0; i < leaves; i++) {
    const a = c.u0 + jamb + i * each + 0.004, b = a + each - 0.008;
    const own: Cell = { u0: a, u1: b, v0: c.v0 + 0.01, hi: cutProfile(c.hi, a, b, most - 0.01) };
    const hinge = i % 2 ? 1 : -1;
    const grip = hinge < 0 ? b - 0.075 : a + 0.075;
    if (style === "glazed") {
      glazing(sink, "glass", face, own, w, room);
      sink.quiet = true;
      const lo = Math.max(0.09, 0.25);
      const hole: Hole = { lo: [{ u: a, v: own.v0 + lo - 0.09 }, { u: b, v: own.v0 + lo - 0.09 }], hi: own.hi };
      mould(sink, finish, face, around(hole, true), [[0, w + 0.045], [-0.09, w + 0.045], [-0.09, w]], -0.09, true);
      block(sink, finish, f, [a, b], [own.v0, own.v0 + lo - 0.09], [w, w + 0.045], { top: false, bottom: false });
      block(sink, "steel", f, [grip - 0.014, grip + 0.014], [own.v0 + 0.75, own.v0 + 1.4], [w + 0.085, w + 0.11]);
      sink.quiet = false;
      continue;
    }
    pane(sink, finish, face, own, w + 0.02);
    if (style === "panelled") {
      const h = Math.min(...own.hi.map(({ v }) => v)) - own.v0;
      sink.quiet = true;
      const panel = (v0: number, v1: number) => {
        const p: P2[] = [[a + 0.12, own.v0 + v0], [a + 0.12, own.v0 + v1], [b - 0.12, own.v0 + v1], [b - 0.12, own.v0 + v0], [a + 0.12, own.v0 + v0]];
        // A sunk edge around a raised field.
        sink.tone = [0.55, 0.52, 0.5];
        mould(sink, finish, face, p, [[0, w + 0.024], [-0.035, w + 0.024]], -0.035, true);
        sink.tone = [1.08, 1.06, 1.04];
        block(sink, finish, f, [a + 0.17, b - 0.17], [own.v0 + v0 + 0.05, own.v0 + v1 - 0.05], [w + 0.02, w + 0.038]);
        sink.tone = [1, 1, 1];
      };
      panel(0.16, h * 0.27);
      panel(h * 0.31, h * 0.44);
      const lo = own.v0 + h * 0.5;
      const light: Cell = { u0: a + 0.13, u1: b - 0.13, v0: lo, hi: cutProfile(own.hi, a + 0.13, b - 0.13).map(({ u, v }) => ({ u, v: v - 0.13 })) };
      glazing(sink, "glass", face, light, w + 0.024, room);
      mould(sink, finish, face, around({ lo: [{ u: light.u0, v: lo }, { u: light.u1, v: lo }], hi: light.hi }, true), [[0.03, w + 0.021], [0.02, w + 0.05], [0, w + 0.05], [0, w + 0.024]], 0.03, true);
      sink.quiet = false;
    }
    sink.quiet = true;
    block(sink, "steel", f, [grip - 0.02, grip + 0.02], [own.v0 + 0.92, own.v0 + 1.2], [w + 0.02, w + 0.075]);
    sink.quiet = false;
  }
}

function drawRoom({ sink, face, wall, ground }: Draw, o: Opening, room: Room, u: number, sill: number, width: number, thick: number) {
  const f = face.frame, deep = room.deep;
  const depths = room.slopes ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1];
  const tops = depths.map((b) => {
    let top = sill;
    if (ground)
      for (const a of [0, 0.5, 1]) {
        const p = f.at(u + width * a, 0, -deep * b), y = ground(p[0], p[2]) + 0.03;
        // Only a little: a floor far below ground is a mistake in the hall file, or a basement.
        if (y > top && y < sill + 0.6) top = y;
      }
    return top;
  });
  const v = Math.max(...tops);
  /** The floor from the front to the back: how deep, and how high from `v`. */
  const floor = room.slopes ? depths.map((b, i) => [deep * b, tops[i] - v]) : [[0, 0], [deep, 0]];
  const edge = floor[0][1], low = room.slopes ? sill - v : 0;
  const high = (room.high ?? o.h) - (v - sill);
  const inner = room.walls ?? wall;
  const [a, b] = [u, u + width];
  const at = (uu: number, vv: number, w: number) => f.at(uu, v + vv, w);
  // The raised floor's edge ends where the wall under the opening starts, or the two would flicker in one plane.
  if (v + edge > sill) sink.face(room.floor ?? "concrete", [at(a, edge, 0), at(b, edge, 0), at(b, sill - v, 0), at(a, sill - v, 0)], f.out);
  for (let i = 1; i < floor.length; i++) {
    const [[w0, y0], [w1, y1]] = [floor[i - 1], floor[i]];
    sink.face(room.floor ?? "concrete", [at(a, y0, -w0), at(b, y0, -w0), at(b, y1, -w1), at(a, y1, -w1)], [0, 1, 0]);
  }
  sink.face(room.ceiling ?? "boarding", [at(a, high, -thick), at(b, high, -thick), at(b, high, -deep), at(a, high, -deep)], [0, -1, 0]);
  sink.face(inner, [at(a, low, -thick), at(a, low, -deep), at(a, high, -deep), at(a, high, -thick)], f.right);
  sink.face(inner, [at(b, low, -thick), at(b, low, -deep), at(b, high, -deep), at(b, high, -thick)], [-f.right[0], 0, -f.right[2]]);
  const behind: Face = { frame: f.shift(a, 0, -deep), length: width, left: 0, right: 0 };
  const holes = (room.back ?? []).flatMap(({ at: x, sill = 0, put }) => holesOf(put, x - spanOf(put) / 2, v + sill, sink.far));
  const flat = (y: number): Profile => [{ u: 0, v: y }, { u: width, v: y }];
  drawWall(sink, behind, [{ lo: flat(v), hi: flat(v + high) }], holes, [{ from: -Infinity, finish: inner, out: 0 }], true);
  for (const { at: x, sill = 0, put } of room.back ?? []) drawOpening({ sink, face: behind, wall: inner }, put, x - spanOf(put) / 2, v + sill);
}

/** A rail between two points along a frame. */
export function drawRail(sink: Sink, f: Frame, [a, b]: readonly [number, number], v: number, high: number, w: number, finish: Finish = "metal", gap = 0.115) {
  if (sink.far) return;
  const t = 0.022;
  for (const y of [v + high - 0.03, v + 0.1]) block(sink, finish, f, [a, b], [y - t, y + t], [w - t, w + t], { back: true, left: false, right: false });
  const n = Math.max(1, Math.round((b - a) / gap));
  sink.quiet = true;
  for (let i = 0; i <= n; i++) {
    const u = a + ((b - a) * i) / n;
    const post = i === 0 || i === n;
    const r = post ? 0.022 : 0.008;
    block(sink, finish, f, [u - r, u + r], [v + (post ? 0 : 0.1), v + high - 0.03], [w - r, w + r], { back: true, top: false, bottom: false });
  }
  sink.quiet = false;
}

export { onFace };
