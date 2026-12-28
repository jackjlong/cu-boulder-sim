import { isBrick, type Finish } from "./finish.ts";
import { Frame, type Sink, type Vec } from "./mesh.ts";
import { along, type Profile } from "./plan.ts";

// A wall is what is left of a flat region after its openings are taken out. It is cut into upright strips at every
// corner of every opening, so doors at the ground, arches and touching openings all work.

/** A part of a wall between two lines. */
export type Region = { lo: Profile; hi: Profile };
/** An opening. Its outline must not fold back on itself: one bottom and one top at every point across. */
export type Hole = Region;

/** A level part of a wall with its own finish, standing `out` in front of the wall. */
export type Zone = { from: number; finish: Finish; out: number };

export type Face = {
  frame: Frame;
  length: number;
  /** How far the ends run on for every metre the face stands out, so projecting courses meet at corners. */
  left: number;
  right: number;
};

/** Where a point goes when its course stands out from the wall. */
export function onFace(face: Face, u: number, v: number, out: number): Vec {
  const w = u < 1e-4 ? u - face.left * out : u > face.length - 1e-4 ? u + face.right * out : u;
  return face.frame.at(w, v, out);
}

const EPS = 1e-4;
type Span = { la: number; lb: number; ha: number; hb: number };

/** Solid stretches between two uprights, bottom to top. */
function spans(regions: readonly Region[], holes: readonly Hole[], ua: number, ub: number): Span[] {
  const mid = (ua + ub) / 2;
  const covers = ({ lo }: Region) => lo[0].u < mid && lo[lo.length - 1].u > mid;
  const lines = ({ lo, hi }: Region): Span => {
    // Read just inside the strip, because a line can jump at an upright.
    const e = Math.min(1e-6, (ub - ua) / 4);
    return { la: along(lo, ua + e), lb: along(lo, ub - e), ha: along(hi, ua + e), hb: along(hi, ub - e) };
  };
  const middle = (s: Span) => [(s.la + s.lb) / 2, (s.ha + s.hb) / 2];
  let solid = regions.filter(covers).map(lines);
  for (const hole of holes.filter(covers).map(lines)) {
    const [h0, h1] = middle(hole);
    solid = solid.flatMap((s) => {
      const [s0, s1] = middle(s);
      if (h1 <= s0 + EPS || h0 >= s1 - EPS) return [s];
      const left: Span[] = [];
      if (h0 > s0 + EPS) left.push({ la: s.la, lb: s.lb, ha: Math.max(s.la, hole.la), hb: Math.max(s.lb, hole.lb) });
      if (h1 < s1 - EPS) left.push({ la: Math.min(s.ha, hole.ha), lb: Math.min(s.hb, hole.hb), ha: s.ha, hb: s.hb });
      return left;
    });
  }
  return solid.filter((s) => s.ha - s.la > EPS || s.hb - s.lb > EPS).sort((p, q) => p.la + p.lb - q.la - q.lb);
}

/** All the uprights where something starts, ends or bends. */
function uprights(regions: readonly Region[], holes: readonly Hole[], levels: readonly number[]) {
  const us: number[] = [];
  const line = (p: Profile) => {
    for (const { u } of p) us.push(u);
    for (let i = 1; i < p.length; i++)
      for (const y of levels) {
        const a = p[i - 1], b = p[i];
        if ((a.v - y) * (b.v - y) < 0) us.push(a.u + ((b.u - a.u) * (y - a.v)) / (b.v - a.v));
      }
  };
  for (const { lo, hi } of [...regions, ...holes]) {
    line(lo);
    line(hi);
    // Where the two lines cross, as at the foot of a gable.
    const all = [...new Set([...lo, ...hi].map(({ u }) => u))].sort((a, b) => a - b);
    for (let i = 1; i < all.length; i++) {
      const e = 1e-7;
      const a = along(hi, all[i - 1] + e) - along(lo, all[i - 1] + e), b = along(hi, all[i] - e) - along(lo, all[i] - e);
      if (a * b < 0) us.push(all[i - 1] + ((all[i] - all[i - 1]) * a) / (a - b));
    }
  }
  us.sort((a, b) => a - b);
  return us.filter((u, i) => !i || u - us[i - 1] > 5e-4);
}

export function drawWall(sink: Sink, face: Face, regions: readonly Region[], holes: readonly Hole[], zones: readonly Zone[], indoors = false) {
  const levels = zones.slice(1).map(({ from }) => from);
  const us = uprights(regions, holes, levels);
  // Cut every solid stretch at the zone lines first.
  const strips = us.slice(1).map((ub, i) => {
    const ua = us[i];
    const cut: (Span & { zone: number })[] = [];
    for (const s of spans(regions, holes, ua, ub)) {
      zones.forEach((zone, z) => {
        const lo = z ? zone.from : -Infinity, hi = zones[z + 1]?.from ?? Infinity;
        const la = Math.max(s.la, lo), lb = Math.max(s.lb, lo), ha = Math.min(s.ha, hi), hb = Math.min(s.hb, hi);
        if (ha - la > EPS || hb - lb > EPS) if (ha > la - EPS && hb > lb - EPS) cut.push({ la, lb, ha, hb, zone: z });
      });
    }
    return cut;
  });
  if (sink.far) {
    // From afar, join level stretches across strips. A small overlap hides the seams.
    const open: (Span & { zone: number; ua: number; ub: number })[] = [];
    const level = (s: Span) => Math.abs(s.la - s.lb) < EPS && Math.abs(s.ha - s.hb) < EPS;
    strips.forEach((strip, i) => {
      for (const s of strip) {
        const before = level(s) && open.find((o) => o.ub === us[i] && o.zone === s.zone && level(o) && Math.abs(o.la - s.la) < EPS && Math.abs(o.ha - s.ha) < EPS);
        if (before) before.ub = us[i + 1];
        else open.push({ ...s, ua: us[i], ub: us[i + 1] });
      }
    });
    for (const s of open) {
      const { finish, out } = zones[s.zone];
      const lap = (u: number, d: number) => (u < 1e-3 || u > face.length - 1e-3 ? u : u + d);
      const ring = [onFace(face, lap(s.ua, -0.004), s.la, out), onFace(face, lap(s.ub, 0.004), s.lb, out), onFace(face, lap(s.ub, 0.004), s.hb, out), onFace(face, lap(s.ua, -0.004), s.ha, out)];
      sink.sheet(finish, ring, s.ha - s.la < EPS ? [0, 1, 2] : s.hb - s.lb < EPS ? [0, 1, 3] : [0, 1, 2, 0, 2, 3], face.frame.out);
    }
    return;
  }
  // Neighbours share every point on their common upright, so no hairline gaps open between them.
  const marks = us.map((_, i) => {
    const vs: number[] = [];
    for (const s of strips[i - 1] ?? []) vs.push(s.lb, s.hb);
    for (const s of strips[i] ?? []) vs.push(s.la, s.ha);
    return vs.sort((a, b) => a - b);
  });
  const { out: facing } = face.frame;
  strips.forEach((strip, i) => {
    const ua = us[i], ub = us[i + 1];
    strip.forEach((s, k) => {
      const { finish, out } = zones[s.zone];
      const p = (u: number, v: number) => onFace(face, u, v, out);
      const between = (vs: number[], lo: number, hi: number) => {
        const list = [lo];
        for (const v of vs) if (v > list[list.length - 1] + 1e-3 && v < hi - 1e-3) list.push(v);
        if (hi > lo + EPS) list.push(hi);
        return list;
      };
      const right = between(marks[i + 1], s.lb, s.hb), left = between(marks[i], s.la, s.ha);
      const points = [...left.map((v) => p(ua, v)), ...right.map((v) => p(ub, v))];
      // Zip the two sides together, always taking the lower next point.
      const triangles: number[] = [];
      let a = 0, b = 0;
      while (a < left.length - 1 || b < right.length - 1) {
        const goLeft = b === right.length - 1 || (a < left.length - 1 && left[a + 1] < right[b + 1]);
        triangles.push(a, left.length + b, goLeft ? a + 1 : left.length + b + 1);
        if (goLeft) a++;
        else b++;
      }
      sink.sheet(finish, points, triangles, facing);
      // The ledge on top of a course that stands out, or under one that hangs over.
      const over = strip[k + 1];
      if (over && over.zone === s.zone + 1 && Math.abs(over.la - s.ha) < EPS && zones[over.zone].out !== out) {
        const w = zones[over.zone].out;
        sink.face(out > w ? finish : zones[over.zone].finish, [p(ua, s.ha), p(ub, s.hb), onFace(face, ub, s.hb, w), onFace(face, ua, s.ha, w)], [0, out > w ? 1 : -1, 0]);
      }
    });
  });
  if (!indoors) drawRuns(sink, face, regions, holes, zones);
}

const washed = new Set<Finish>(["brick", "clapboard", "wallShingles", "stucco", "paintedWood", "whitePaint"]);
/** Finishes on which a trace of water shows. Rough stone hides it. */
const showsWater = (finish: Finish) => (typeof finish === "string" ? washed.has(finish) : finish.lay === "lapped" || finish.lay === "coat" || isBrick(finish));

/**
 * Water leaves a sill at its ends and draws a faint grey line down the wall under them. The line is the same wall in a darker
 * tone, a few millimetres in front, and fades to nothing at its edges.
 */
function drawRuns(sink: Sink, face: Face, regions: readonly Region[], holes: readonly Hole[], zones: readonly Zone[]) {
  for (const hole of holes) {
    const v = hole.lo[0].v, ends = [hole.lo[0].u, hole.lo[hole.lo.length - 1].u] as const;
    ends.forEach((end, i) => {
      const [x, y, z] = face.frame.at(end, v), roll = (n: number) => Math.abs(Math.sin(Math.round(x * 20) * 12.9898 + Math.round(y * 20) * 78.233 + Math.round(z * 20) * 37.719 + n * 4.1) * 43758.5453) % 1;
      if (roll(0) > 0.65) return;
      // The first decimetre is behind the sill.
      const half = 0.022 + roll(1) * 0.025, foot = v - 0.28 - roll(2) * 0.35, u = end + (i ? 0.03 : -0.03), a = u - half, b = u + half;
      const zone = [...zones].reverse().find((each) => each.from <= foot);
      if (!zone || !showsWater(zone.finish) || zones.some((each) => each.from > foot && each.from < v) || a < 0.05 || b > face.length - 0.05) return;
      if (!spans(regions, holes, a, b).some((s) => Math.max(s.la, s.lb) < foot && Math.min(s.ha, s.hb) > v - EPS)) return;
      if (holes.some((other) => other !== hole && other.lo[0].u < b && other.lo[other.lo.length - 1].u > a && other.lo[0].v < v && Math.max(...other.hi.map((p) => p.v)) > foot)) return;
      const mid = v - (v - foot) * 0.5, p = (at: number, up: number) => onFace(face, at, up, zone.out + 0.003), start = sink.color.length;
      sink.sheet(zone.finish, [p(a, v), p(u, v), p(b, v), p(u, mid), p(u, foot)], [0, 1, 3, 1, 2, 3, 0, 3, 4, 2, 4, 3], face.frame.out);
      for (const [corner, tone] of [[1, 0.8], [3, 0.88]] as const) for (let k = 0; k < 3; k++) sink.color.list[start + corner * 4 + k] = Math.round(200 * (tone - k * 0.006));
    });
  }
}

/** The stretches of a level line that run over solid wall. */
export function solidAt(regions: readonly Region[], holes: readonly Hole[], v: number, high = 0): [number, number][] {
  const us = uprights(regions, holes, [v, v + high]);
  const runs: [number, number][] = [];
  for (let i = 1; i < us.length; i++) {
    const mid = (us[i - 1] + us[i]) / 2;
    const solid = spans(regions, holes, us[i - 1], us[i]).some((s) => (s.la + s.lb) / 2 < v + 0.01 && (s.ha + s.hb) / 2 > v + high - 0.01);
    if (!solid || !mid) continue;
    const last = runs[runs.length - 1];
    if (last && us[i - 1] - last[1] < 1e-3) last[1] = us[i];
    else runs.push([us[i - 1], us[i]]);
  }
  return runs;
}
