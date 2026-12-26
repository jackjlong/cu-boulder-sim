import {
  beside, block, blocks, box, facing, flat, Frame, louvred, open, panel, punched, ribbon, row, scanned, turnedShaft,
  type FaceSpec, type Finish, type Mass, type Opening, type Part, type Pt, type Roof, type Row, type Vec,
} from "../../kit/index.ts";

// What the wings of the Engineering Center share, 1965. Board-marked concrete, sandstone panels between the floors, and one
// kind of window: a narrow light in a deep cast hood. Sizes: photographs west2013 and tower2025, cameras solved to 0.2 m.

export type Way = "n" | "e" | "s" | "w";
/** A straight stretch of wall. `at` is its x or z, and `from` and `to` run along it, both in scene metres. */
export type Stretch = readonly [way: Way, at: number, from: number, to: number];
const bearing = { n: 0, e: 90, s: 180, w: 270 } as const;
export const spot = (way: Way, at: number, along: number): Pt => (way === "n" || way === "s" ? [along, at] : [at, along]);

/** Tile falls one way, with a dark metal edge and hardly any overhang. */
export const tiles = (...planes: Parameters<typeof scanned>[0]): Roof =>
  scanned(planes, { over: 0.2, overRake: 0.12, thick: 0.22, edge: "metal", soffit: "metal", gutter: null, caps: null });
/** Gravel behind a low curb with a dark cap, or a bare concrete one. Newer roofs have a pale skin, drawn as `concrete`. */
export const deck = (y: number, coping: Finish = "metal", cover: Finish = "gravel"): Roof => flat({ y, parapet: 0.18, cover, wall: 0.3, coping, copingHigh: 0.1, copingOut: coping === "metal" ? 0.04 : 0 });
type Box = readonly [west: number, east: number, north: number, south: number];
/**
 * A block whose tile roof has a square court cut into it. The block itself stops at `low`, and four strips around the court
 * carry the roof. Windows above `low` go in `upper`, on the strip they are in.
 */
export function withCourt(
  mass: Omit<Mass, "roof" | "outline">, [w, e, n, s]: Box, plane: Parameters<typeof scanned>[0][number], [cw, ce, cn, cs]: Box,
  { low, court, upper = {} }: { low: number; court: number; upper?: { [strip in Way]?: readonly FaceSpec[] } },
): Mass[] {
  const strip = (way: Way, outline: readonly Pt[]): Mass => ({ name: `${mass.name}, strip ${way}`, outline, foot: low - 0.3, roof: tiles(plane), faces: upper[way] });
  return [
    { ...mass, outline: box(w, e, n, s), roof: open(low) },
    strip("n", box(w, e, n, cn)), strip("s", box(w, e, cs, s)), strip("w", box(w, cw, cn - 0.5, cs + 0.5)), strip("e", box(ce, e, cn - 0.5, cs + 0.5)),
    { name: `${mass.name}, court`, outline: box(cw - 0.3, ce + 0.3, cn - 0.3, cs + 0.3), foot: low - 0.3, roof: flat({ y: court, parapet: 0 }), faces: [{ on: "all", none: true }] },
  ];
}

const WIDE = 1.0, CHEEK = 0.13, OUT = 0.44;
/** Distance between the windows of a pair or a row. */
export const PITCH = 1.52;
type Hood = { way: Way; at: number; along: number; top: number; glass: number; foot: number };

/** From afar neighbours are drawn as one: a shared top, the two outer sides and the light front edges of the cheeks. */
function farHoods(list: readonly Hood[], sink: Parameters<Part>[0]["sink"]) {
  const left = [...list].sort((p, q) => p.along - q.along);
  while (left.length) {
    const group = [left.shift()!], { way, at, top, foot } = group[0];
    for (let i = 0; i < left.length; i++) {
      const h = left[i];
      if (h.way !== way || h.at !== at || h.top !== top || h.foot !== foot || h.along - group[group.length - 1].along > 1.65) continue;
      group.push(h);
      left.splice(i--, 1);
    }
    const from = group[0].along, to = group[group.length - 1].along, [x, z] = spot(way, at, (from + to) / 2);
    const f = facing(x, top, z, bearing[way]), a = WIDE / 2, half = (to - from) / 2, b = half + a + CHEEK;
    const p = (u: number, v: number, w: number): Vec => f.at(u, v, w), right: Vec = f.right;
    sink.face("boards", [p(-b, 0.3, 0), p(b, 0.3, 0), p(b, 0.04, OUT), p(-b, 0.04, OUT)], [0, 1, 0]);
    for (const s of [-1, 1]) sink.face("boards", [p(b * s, -foot, 0), p(b * s, 0.3, 0), p(b * s, 0.04, OUT), p(b * s, 0.1 - foot, OUT)], [right[0] * s, 0, right[2] * s]);
    const mids = group.map((h) => h.along - (from + to) / 2);
    const edges = [-b, ...mids.slice(0, -1).flatMap((m, i) => [m + a, mids[i + 1] - a]), b];
    edges.splice(1, 0, mids[0] - a);
    edges.splice(-1, 0, mids[mids.length - 1] + a);
    for (let i = 0; i < edges.length; i += 2) sink.face("boards", [p(edges[i], 0.1 - foot, OUT), p(edges[i + 1], 0.1 - foot, OUT), p(edges[i + 1], 0.04, OUT), p(edges[i], 0.04, OUT)], f.out);
  }
}

/** The cast hoods: two cheeks, a sloping top and a panel under the glass. */
const hoods = (list: readonly Hood[]): Part => ({ sink }) => {
  if (sink.far) return farHoods(list, sink);
  for (const { way, at, along, top, glass, foot } of list) {
    const [x, z] = spot(way, at, along);
    const f = facing(x, top, z, bearing[way]);
    const a = WIDE / 2, b = a + CHEEK, sill = OUT - 0.14;
    const p = (u: number, v: number, w: number): Vec => f.at(u, v, w);
    const right: Vec = f.right, left: Vec = [-right[0], 0, -right[2]];
    const finish: Finish = "boards";
    sink.face(finish, [p(-b, 0.3, 0), p(b, 0.3, 0), p(b, 0.04, OUT), p(-b, 0.04, OUT)], [0, 1, 0]);
    sink.face(finish, [p(-b, -foot, 0), p(-b, 0.3, 0), p(-b, 0.04, OUT), p(-b, 0.1 - foot, OUT)], left);
    sink.face(finish, [p(b, -foot, 0), p(b, 0.3, 0), p(b, 0.04, OUT), p(b, 0.1 - foot, OUT)], right);
    // The front edge of the top, and its underside.
    sink.face(finish, [p(-b, -0.06, OUT), p(b, -0.06, OUT), p(b, 0.04, OUT), p(-b, 0.04, OUT)]);
    sink.face(finish, [p(-a, 0, 0), p(a, 0, 0), p(a, -0.06, OUT), p(-a, -0.06, OUT)], [0, -1, 0]);
    for (const [s, way2] of [[-1, right], [1, left]] as const) {
      sink.face(finish, [p(a * s, 0, 0), p(a * s, -0.06, OUT), p(a * s, 0.1 - foot, OUT), p(a * s, -foot, 0)], way2);
      sink.face(finish, [p(a * s, 0.1 - foot, OUT), p(b * s, 0.1 - foot, OUT), p(b * s, -0.06, OUT), p(a * s, -0.06, OUT)], f.out);
      sink.face(finish, [p(a * s, -foot, 0), p(b * s, -foot, 0), p(b * s, 0.1 - foot, OUT), p(a * s, 0.1 - foot, OUT)], [0, -1, 0]);
    }
    block(sink, finish, f, [-a, a], [0.02 - foot, -glass], [-0.1, sill], { left: false, right: false });
  }
};

type Dress = {
  /** Distance from the head of the glass down to its foot, and down to the foot of the hood. */
  glass?: number;
  foot?: number;
  /** Stone panel above and below the head of the glass, or null for bare concrete. */
  stone?: readonly [up: number, down: number] | null;
  /** Concrete left at the ends of the wall. */
  ends?: number | readonly [number, number];
};

/** Collects the hoods of one hall, so that they can be drawn as one part. Heights are scene heights. */
export function dresser(floor: number) {
  const list: Hood[] = [];
  const light = (h: number): Opening => punched({ w: WIDE, h, deep: 0.16, surround: null, sill: null, fill: { kind: "sash", frame: 0.05, lights: [1, 1], finish: "metal", glass: "glassOffice" } });
  return {
    hoods: ((site) => hoods(list)(site)) as Part,
    /** Rows of hooded windows, with stone between them. `tops` are the heads of the glass. */
    dress([way, at, from, to]: Stretch, tops: readonly number[], windows: readonly number[], { glass = 1.95, foot = 2.42, stone = [0.29, 2.13], ends = 0.42 }: Dress = {}): Row[] {
      const rows: Row[] = [], own = [...windows].sort((p, q) => p - q);
      const [e0, e1] = typeof ends === "number" ? [ends, ends] : ends;
      const half = WIDE / 2 + CHEEK;
      for (const top of tops) {
        for (const along of own) list.push({ way, at, along, top, glass, foot });
        if (own.length) rows.push(row(top - glass - floor, beside(...own.map((u) => spot(way, at, u))), light(glass)));
        if (!stone) continue;
        let u = from + e0;
        for (const next of [...own, Infinity]) {
          const end = Math.min(next - half, to - e1);
          if (end - u > 0.35) rows.push(row(top - stone[1] - floor, beside(spot(way, at, (u + end) / 2)), slab(end - u, stone[0] + stone[1])));
          u = next + half;
        }
      }
      return rows;
    },
  };
}

/** A panel of sandstone set a little behind the concrete. */
export const slab = (w: number, h: number): Opening => panel({ w, h, deep: 0.05, fill: { kind: "blind", finish: "sandstone" } });
/** One stone panel between two places along a wall. */
export const stone = (floor: number, [way, at, from, to]: Stretch, low: number, high: number): Row => row(low - floor, beside(spot(way, at, (from + to) / 2)), slab(to - from, high - low));
/** A square of dark glass, almost flush. */
export const pane = (floor: number, [way, at, from, to]: Stretch, low: number, high: number, cols = 1): Row =>
  row(low - floor, beside(spot(way, at, (from + to) / 2)), ribbon({ w: to - from, h: high - low, cols, stone: 0.06, deep: 0.1, sill: null, fill: { kind: "sash", frame: 0.06, glass: "glassOffice" } }));
export const grille = (floor: number, [way, at, from, to]: Stretch, low: number, high: number, cols = 1, rows = 1, frame: Finish = "metal", slats: Finish = "metal"): Row =>
  row(low - floor, beside(spot(way, at, (from + to) / 2)), louvred({ w: to - from, h: high - low, cols, rows, stone: 0.07, stoneFinish: frame, fill: { kind: "louvre", finish: slats, pitch: 0.2 } }));
/** Level joints between the lifts of concrete. */
export const joints = (floor: number, ...ys: number[]) => ys.map((y) => ({ y: y - floor, high: 0.025, out: 0.015, finish: "metal" as Finish }));
/** Walls of a storey that stands back under the one above: glass between dark posts. */
export const recess = (floor: number, stretches: readonly Stretch[], low: number, high: number): FaceSpec[] =>
  stretches.map(([way, at, from, to]) => ({
    on: way,
    rows: [row(low - floor, beside(spot(way, at, (from + to) / 2)), ribbon({ w: to - from - 0.3, h: high - low, cols: Math.max(1, Math.round((to - from) / 1.5)), stone: 0.07, deep: 0.05, sill: null, fill: { kind: "sash", frame: 0.05, glass: "glassOffice" } }))],
  }));
/** Square concrete posts. */
export const posts = (at: readonly Pt[], foot: number, top: number, half = 0.23): Part => ({ sink, wall }) => {
  for (const [x, z] of at) {
    block(sink, "boards", facing(x, 0, z, 0), [-half, half], [foot, top], [-half, half], { back: true, bottom: false, top: false });
    wall([[x - half, z - half], [x + half, z - half], [x + half, z + half], [x - half, z + half]]);
  }
};
/** A white dish on a stand. `tilt` is how far its axis leans from straight up, toward `faces`. */
export const dish = (o: { at: Pt; y: number; foot: number; radius: number; faces: number; tilt: number }): Part => ({ sink }) => {
  const f = facing(o.at[0], o.y, o.at[1], o.faces), t = (o.tilt * Math.PI) / 180, n = sink.far ? 10 : 24, rings = sink.far ? 1 : 4;
  const point = (r: number, a: number, back: number): Vec => {
    // Across the dish, up its face, and along its axis.
    const p = r * Math.cos(a), q = r * Math.sin(a), d = 0.16 * ((r * r) / o.radius - o.radius) - back;
    return f.at(p, q * Math.sin(t) + d * Math.cos(t), d * Math.sin(t) - q * Math.cos(t));
  };
  const axis = f.at(0, Math.cos(t), Math.sin(t)).map((v, i) => v - f.origin[i]) as [number, number, number];
  const away: Vec = [-axis[0], -axis[1], -axis[2]];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI;
    for (let k = 0; k < rings; k++) {
      const r0 = (o.radius * k) / rings, r1 = (o.radius * (k + 1)) / rings;
      for (const [back, front] of [[0, axis], [0.05, away]] as const) {
        const ring = [point(r0, a, back), point(r1, a, back), point(r1, b, back), point(r0, b, back)];
        sink.face("limestone", k ? ring : ring.slice(0, 3), front);
      }
    }
  }
  const base = facing(o.at[0], 0, o.at[1], o.faces);
  block(sink, "steel", base, [-0.2, 0.2], [o.foot, o.y - 0.3], [-0.6, -0.2], { back: true, bottom: false });
  if (sink.far) return;
  // The horn in front, on three thin arms.
  const horn: Vec = f.at(0, 0, 0).map((v, i) => v + axis[i] * o.radius * 0.75) as unknown as Vec;
  for (const a of [Math.PI / 2, (Math.PI * 7) / 6, (Math.PI * 11) / 6]) {
    const p = point(o.radius * 0.97, a, 0);
    sink.quiet = true;
    for (const [dx, dy] of [[0.025, 0], [0, 0.025]]) for (const s of [-1, 1] as const)
      sink.face("steel", [[p[0] - dx, p[1] - dy, p[2]], [p[0] + dx, p[1] + dy, p[2]], [horn[0] + dx, horn[1] + dy, horn[2]], [horn[0] - dx, horn[1] - dy, horn[2]]], [s * dy * 40, s * dx * 40, 0.01 * s]);
    sink.quiet = false;
  }
  block(sink, "steel", new Frame(horn, f.nx, f.nz), [-0.14, 0.14], [-0.14, 0.14], [-0.2, 0.2], { back: true });
};
/** A plain duct or box on a roof, along x and z. */
export const duct = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, finish: Finish = "steel"): Part => ({ sink }) =>
  block(sink, finish, facing((x0 + x1) / 2, 0, z1, 180), [(x0 - x1) / 2, (x1 - x0) / 2], [y0, y1], [z0 - z1, 0], { back: true, bottom: false });
/** Several parts as one. */
export const parts = (...list: readonly Part[]): Part => (site) => list.forEach((part) => part(site));
/** Translucent glazing over a workshop: a ridge along x, or one slope when `flat` is set. */
export const skylight = (x0: number, x1: number, z0: number, z1: number, eave: number, ridge: number, bays: number, flat = false): Part => ({ sink }) => {
  const mid = flat ? z0 : (z0 + z1) / 2, tone: Vec = [0.82, 0.9, 0.84];
  const planes: (readonly [number, number, number, number])[] = flat ? [[z0, ridge, z1, eave]] : [[mid, ridge, z1, eave], [mid, ridge, z0, eave]];
  for (const [za, ya, zb, yb] of planes) {
    const up: Vec = [0, Math.abs(zb - za), (ya - yb) * Math.sign(zb - za)];
    sink.tone = tone;
    sink.face("limestone", [[x0, yb, zb], [x1, yb, zb], [x1, ya, za], [x0, ya, za]], up);
    sink.tone = [1, 1, 1];
    if (sink.far) continue;
    sink.quiet = true;
    for (let i = 0; i <= bays; i++) {
      const x = x0 + ((x1 - x0) * i) / bays;
      sink.face("metal", [[x - 0.03, yb + 0.03, zb], [x + 0.03, yb + 0.03, zb], [x + 0.03, ya + 0.03, za], [x - 0.03, ya + 0.03, za]], up);
    }
    sink.quiet = false;
  }
  for (const [x, d] of [[x0, -1], [x1, 1]] as const) sink.face("boards", flat ? [[x, eave - 0.4, z0], [x, eave - 0.4, z1], [x, eave, z1], [x, ridge, z0]] : [[x, eave - 0.4, z0], [x, eave - 0.4, z1], [x, eave, z1], [x, ridge, mid], [x, eave, z0]], [d, 0, 0]);
  for (const [z, d] of [[z0, -1], [z1, 1]] as const) sink.face("boards", [[x0, eave - 0.4, z], [x1, eave - 0.4, z], [x1, flat && d < 0 ? ridge : eave, z], [x0, flat && d < 0 ? ridge : eave, z]], [0, 0, d]);
};
/** An upright exhaust stack on a roof. */
export const stack = (x: number, z: number, foot: number, top: number, radius: number, finish: Finish = "limestone"): Part => ({ sink }) => turnedShaft(sink, finish, [x, foot, z], [[0, radius], [top - foot, radius]], sink.far ? 6 : 14, true);
/** `count` windows side by side, the first centred at `from`. */
export const run = (from: number, count: number, pitch = PITCH) => Array.from({ length: count }, (_, i) => from + pitch * i);
/** A deep concrete grid in front of a wall. `at` is its front face, `deep` how far back it runs, `posts` along the wall, `levels` the tops of its slabs. */
export const frame = ([way, at, from, to]: Stretch, deep: number, count: number, foot: number, levels: readonly number[], thick = 0.34): Part => ({ sink }) => {
  const f = facing(...((([x, z]) => [x, 0, z]) (spot(way, at, (from + to) / 2)) as [number, number, number]), bearing[way]), half = (to - from) / 2, top = Math.max(...levels);
  for (let i = 0; i < count; i++) {
    const u = -half + thick / 2 + ((2 * half - thick) * i) / (count - 1);
    block(sink, "boards", f, [u - thick / 2, u + thick / 2], [foot, top], [-deep, 0], { back: !sink.far, bottom: false });
  }
  // The slabs stand a little behind the posts, so that no two faces share a plane.
  for (const y of levels) block(sink, "boards", f, [-half + 0.03, half - 0.03], [y - 0.32, y - 0.01], [-deep + 0.03, -0.03], { back: !sink.far });
};

/** Solar panels: dark blue with pale frames. */
const cells = blocks({ high: 1.0, long: 1.68, mix: [{ color: [0.012, 0.02, 0.055], share: 1 }], joint: [0.3, 0.32, 0.34], gap: 0.05, rough: 0, vary: 0.12 });
/** Rows of solar panels on a flat roof at `y`, leaning a little to the south. Areas are [west, east, north, south]; `holes` stay free. */
export const solar = (y: number, areas: readonly Box[], holes: readonly Box[] = []): Part => ({ sink }) => {
  const ROW = 2.05;
  for (const [w, e, n, s] of areas) {
    const count = sink.far ? 1 : Math.max(1, Math.round((s - n) / ROW)), step = (s - n) / count;
    for (let i = 0; i < count; i++) {
      const z0 = n + i * step, z1 = z0 + step - (sink.far ? 0 : 0.16), high = sink.far ? 0.3 : 0.42, low = sink.far ? 0.3 : 0.2;
      let spans: [number, number][] = [[w, e]];
      if (!sink.far) for (const [hw, he, hn, hs] of holes) if (hn < (z0 + z1) / 2 && hs > (z0 + z1) / 2) spans = spans.flatMap(([a, b]): [number, number][] => (he <= a || hw >= b ? [[a, b]] : [[a, hw], [he, b]])).filter(([a, b]) => b - a > 0.5) as [number, number][];
      for (const [a, b] of spans) {
        sink.face(cells, [[a, y + low, z1], [b, y + low, z1], [b, y + high, z0], [a, y + high, z0]], [0, 1, 0]);
        if (sink.far) continue;
        sink.face("steel", [[b, y, z0], [a, y, z0], [a, y + high, z0], [b, y + high, z0]], [0, 0, -1]);
        sink.face("steel", [[a, y, z1], [b, y, z1], [b, y + low, z1], [a, y + low, z1]], [0, 0, 1]);
        for (const [x, side] of [[a, -1], [b, 1]] as const) sink.face("steel", [[x, y, z0], [x, y, z1], [x, y + low, z1], [x, y + high, z0]], [side, 0, 0]);
      }
    }
  }
};
