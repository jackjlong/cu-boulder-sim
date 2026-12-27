import {
  block, box, flat, Frame, from, hallSite, hip, paired, row, turnedShaft,
  type At, type FaceSpec, type Finish, type Mass, type Opening, type Part, type Pt, type Row, type Vec,
} from "../../kit/index.ts";

// Parts that several science halls share: concrete frames laid over stone, the two office towers of 1966 and 1971, masts
// and the observatory dome.

/** An upright on a wall line: where its middle is, in metres from the left end as seen from outside, and how wide it is. */
export type Pier = readonly [u: number, wide: number];

/** Concrete uprights laid on a wall. `line` runs from the left end of the wall to the right, as seen from outside. */
export const piers = (o: { line: readonly [x0: number, z0: number, x1: number, z1: number]; at: readonly Pier[]; from: number; to: number; out?: number; finish?: Finish }): Part => ({ sink }) => {
  const [x0, z0, x1, z1] = o.line, out = o.out ?? 0.05;
  // Right, as seen from outside, is (nz, -nx).
  const f = new Frame([x0, 0, z0], z0 - z1, x1 - x0);
  for (const [u, wide] of o.at)
    if (sink.far) {
      if (wide < 0.36) continue;
      sink.face(o.finish ?? "concrete", [f.at(u - wide / 2, o.from, 0.025), f.at(u + wide / 2, o.from, 0.025), f.at(u + wide / 2, o.to, 0.025), f.at(u - wide / 2, o.to, 0.025)]);
    } else block(sink, o.finish ?? "concrete", f, [u - wide / 2, u + wide / 2], [o.from, o.to], [0, out], { bottom: true });
};

/** The four walls of a box as lines from left to right, seen from outside: north, east, south, west. */
export const linesOf = ([w, e, n, s]: readonly [number, number, number, number]) =>
  ({ n: [e, n, w, n], e: [e, s, e, n], s: [w, s, e, s], w: [w, n, w, s] }) as const satisfies Record<string, readonly [number, number, number, number]>;

/** Glass in a concrete frame, set back, with no stone around it. */
export const framed = (w: number, h: number, more: Partial<Opening> = {}): Opening =>
  paired({ w, h, cols: 1, deep: 0.2, stoneFinish: "concrete", surround: { finish: "concrete", wide: 0.16, out: 0.05, foot: true }, fill: { kind: "sash", frame: 0.05, lights: [1, 1] }, ...more });

type Column = readonly [u: number, wide: number];
type Way = "n" | "e" | "s" | "w";
/** One side of a tower: its narrow window columns, its wide top panes and the concrete uprights that run full height. */
export type TowerSide = { columns: readonly Column[]; panes: readonly Column[]; piers: readonly Pier[] };

/**
 * An office tower on legs: concrete courses and uprights over sandstone, narrow windows with a small light above each,
 * wide panes on the top floor, a low tile roof, and a concrete house on it.
 */
export function tower(o: {
  name: string; box: readonly [number, number, number, number];
  /** Scene heights: underside of the shaft, top of the first course, storey height, and storeys under the top one. */
  soffit: number; first: number; storey: number; count: number; eave: number; pitch: number;
  /** Heights above a course: foot of the window, its height, the bar and the small light above it. */
  window: readonly [foot: number, high: number, bar: number, small: number];
  /** Top floor: scene height of the window heads, and the feet of the narrow and the wide windows above the last course. */
  attic: readonly [head: number, narrow: number, wide: number];
  /** A second thin course at the bar. */
  thin?: boolean;
  course: number;
  sides: Record<Way, TowerSide>;
  house: { box: readonly [number, number, number, number]; top: number; screens?: boolean };
  /** Lowest point of each side that can be seen, where a neighbour hides the foot. */
  hidden?: Partial<Record<Way, number>>;
}): { masses: Mass[]; parts: Part[] } {
  const [w, e, n, s] = o.box, { first, storey, count } = o, top = first + storey * count;
  const [foot, high, bar, small] = o.window, [head, narrowFoot, wideFoot] = o.attic;
  const lines = linesOf(o.box);
  const faces = (Object.keys(lines) as Way[]).map((way): FaceSpec => {
    const side = o.sides[way], seen = o.hidden?.[way] ?? -Infinity;
    const levels = Array.from({ length: count }, (_, k) => first + storey * k + foot).filter((y) => y > seen);
    const rows: Row[] = [];
    for (const wide of [...new Set(side.columns.map(([, a]) => a))]) {
      const at = side.columns.filter(([, a]) => a === wide).map(([u]) => u);
      const glass = framed(wide, high + bar + small, {
        rows: [high, small], cross: bar, fill: { kind: "sash", frame: 0.045, lights: [wide > 0.7 ? 2 : 1, 1] },
        sill: null,
      });
      rows.push(row(levels, at, glass));
      rows.push(row(top + narrowFoot, at, framed(wide, head - top - narrowFoot, { fill: { kind: "sash", frame: 0.045, lights: [wide > 0.7 ? 2 : 1, 1] } })));
    }
    for (const [u, wide] of side.panes) rows.push(row(top + wideFoot, u, framed(wide, head - top - wideFoot, { surround: { finish: "concrete", wide: 0.1, out: 0.05, foot: true } })));
    return { on: way, rows };
  });
  const course = (y: number, tall: number) => ({ y, high: tall, out: 0.05, finish: "concrete" as const });
  const shaft: Mass = {
    name: o.name, outline: box(w, e, n, s), foot: o.soffit, soffit: "concrete",
    roof: hip({ eave: o.eave, pitch: o.pitch, over: 0.34, flatAt: o.house.top - 0.4 }),
    // Stone up to the sills of the top windows, and concrete from there to the eave.
    walls: "concrete", bases: [{ to: first, finish: "concrete", out: 0.05 }, { to: top + wideFoot - 0.12, finish: "sandstone" }],
    bands: [
      ...Array.from({ length: count }, (_, k) => course(first + storey * (k + 1) - o.course, o.course)),
      ...(o.thin ? Array.from({ length: count }, (_, k) => course(first + storey * k + foot + high, bar)) : []),
    ],
    faces,
  };
  const [hw, he, hn, hs] = o.house.box;
  const house: Mass = { name: o.name + " roof house", outline: box(hw, he, hn, hs), foot: o.eave + 0.5, walls: "concrete", roof: flat({ y: o.house.top - 0.55, parapet: 0.55, wall: 0.2, coping: "concrete", copingHigh: 0.06, copingOut: 0.02 }) };
  return {
    // The shaft's openings are written in scene heights.
    masses: [from(0, shaft), house],
    parts: (Object.keys(lines) as Way[]).map((way) => piers({ line: lines[way], at: o.sides[way].piers, from: Math.max(first, o.hidden?.[way] ?? -Infinity), to: top + wideFoot })),
  };
}

/**
 * Legs of the towers: a square column under each quarter, with beams that spread like a tent to the edge of the shaft.
 * Photograph DUAN-tower shows two pairs of beam ends on a side, with a dark hollow between the beams of a pair.
 */
export const legs = (o: { box: readonly [number, number, number, number]; soffit: number; inset: number; reach: number; foot?: number; finish?: Finish }): Part => ({ sink, ground, wall }) => {
  const [w, e, n, s] = o.box, finish = o.finish ?? "concrete", y = o.soffit;
  for (const [cx, dx] of [[w, 1], [e, -1]] as const)
    for (const [cz, dz] of [[n, 1], [s, -1]] as const) {
      const x = cx + dx * o.inset, z = cz + dz * o.inset, r = 0.42;
      const foot = o.foot ?? ground(x, z) - 0.4;
      block(sink, finish, new Frame([x, 0, z], 0, 1), [-r, r], [foot, y], [-r, r], { back: true, top: false, bottom: false });
      wall([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]);
      // Out to the corner and to a point on each side, 0.9 m deep at the edge and 1.7 m at the column.
      for (const [ax, az] of [[cx + dx * 0.25, cz + dz * 0.25], [cx + dx * o.reach, cz + dz * 0.02], [cx + dx * 0.02, cz + dz * o.reach]] as const) {
        const long = Math.hypot(ax - x, az - z), f = new Frame([x, 0, z], (ax - x) / long, (az - z) / long), h = 0.26;
        const line = (u: number): Vec[] => [f.at(u, y - 1.7, r), f.at(u, y - 0.9, long), f.at(u, y, long), f.at(u, y, r)];
        const [a, b] = [line(-h), line(h)], right = f.right;
        sink.face(finish, a, [-right[0], 0, -right[2]]);
        sink.face(finish, b, right);
        sink.face(finish, [a[0], b[0], b[1], a[1]], [0, -1, 0]);
        sink.face(finish, [a[1], b[1], b[2], a[2]], f.out);
      }
    }
};

/** A radio mast: three legs with cross bars and a few aerials. */
export const mast = (o: { at: Pt; foot: number; top: number; wide?: number }): Part => ({ sink }) => {
  const [x, z] = o.at, r = (o.wide ?? 0.45) / 2, high = o.top - o.foot;
  sink.quiet = true;
  if (sink.far) turnedShaft(sink, "steel", [x, o.foot, z], [[0, 0.09], [high, 0.05]], 3);
  else {
    const legs = [0, 1, 2].map((i): Pt => [x + Math.cos((i * Math.PI * 2) / 3) * r, z + Math.sin((i * Math.PI * 2) / 3) * r]);
    for (const [lx, lz] of legs) turnedShaft(sink, "steel", [lx, o.foot, lz], [[0, 0.025], [high * 0.75, 0.025]], 4);
    for (let y = 0.5, i = 0; y < high * 0.75; y += 0.55, i++) {
      const [a, b] = [legs[i % 3], legs[(i + 1) % 3]], t = 0.012;
      sink.face("steel", [[a[0], o.foot + y - t, a[1]], [b[0], o.foot + y + 0.4, b[1]], [b[0], o.foot + y + 0.4 + t * 2, b[1]], [a[0], o.foot + y + t, a[1]]]);
      sink.face("steel", [[b[0], o.foot + y + 0.4, b[1]], [a[0], o.foot + y - t, a[1]], [a[0], o.foot + y + t, a[1]], [b[0], o.foot + y + 0.4 + t * 2, b[1]]]);
    }
    turnedShaft(sink, "steel", [x, o.foot + high * 0.7, z], [[0, 0.03], [high * 0.3, 0.015]], 5);
    for (const [k, turn] of [[0.45, 0.4], [0.6, 2.2], [0.78, 1.1]] as const) {
      const f = new Frame([x, o.foot + high * k, z], Math.cos(turn), Math.sin(turn));
      block(sink, "steel", f, [-0.02, 0.02], [-0.02, 0.02], [0, 0.9], { bottom: true });
      block(sink, "steel", f, [-0.018, 0.018], [-0.5, 0.7], [0.88, 0.92], { back: true });
    }
  }
  sink.quiet = false;
};

/** An observatory dome with its shutter, on a low drum. `faces` is the way the shutter looks. */
export const observatory = (o: { at: Pt; foot: number; radius: number; drum: number; faces: number; finish?: Finish }): Part => ({ sink }) => {
  const { radius: r, drum, foot } = o, [x, z] = o.at, finish = o.finish ?? "steel", n = sink.far ? 4 : 9;
  const rows: [number, number][] = [[0, r], [drum, r]];
  turnedShaft(sink, finish, [x, foot, z], rows, sink.far ? 10 : 32);
  const skin: Vec[][] = [], out: Vec[][] = [], sides = sink.far ? 10 : 32;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * (Math.PI / 2) * 0.995, c = Math.cos(a), h = Math.sin(a);
    const points: Vec[] = [], normals: Vec[] = [];
    for (let j = 0; j <= sides; j++) {
      const b = (-j / sides) * Math.PI * 2;
      points.push([x + Math.cos(b) * c * r, foot + drum + h * r, z + Math.sin(b) * c * r]);
      normals.push([Math.cos(b) * c, h, Math.sin(b) * c]);
    }
    skin.push(points);
    out.push(normals);
  }
  sink.skin(finish, skin, out);
  if (sink.far) return;
  // The shutter: a curved strip a little proud of the dome, from the rim over the top.
  const way = (o.faces * Math.PI) / 180, f = new Frame([x, foot + drum, z], Math.sin(way), -Math.cos(way)), half = r * 0.3;
  const arc = (k: number, lift: number, u: number): Vec => {
    const a = (k / 10) * Math.PI * 0.62, d = Math.sqrt(Math.max(0, r * r - u * u)) + lift;
    return f.at(u, Math.sin(a) * d, Math.cos(a) * d);
  };
  for (let k = 0; k < 10; k++) {
    sink.face(finish, [arc(k, 0.09, -half), arc(k, 0.09, half), arc(k + 1, 0.09, half), arc(k + 1, 0.09, -half)], f.at(0, k < 7 ? 1 : 2, 1).map((v, i) => v - f.at(0, 0, 0)[i]) as unknown as Vec);
    for (const u of [-half, half]) sink.face(finish, [arc(k, 0, u), arc(k, 0.09, u), arc(k + 1, 0.09, u), arc(k + 1, 0, u)], [f.right[0] * Math.sign(u), 0, f.right[2] * Math.sign(u)]);
  }
};

/**
 * Windows in one concrete frame: slabs fill everything between `u0` and `u1` from `y0` to `y1` except the lights.
 * `cols` are middles and widths, `rows` feet and heads in scene heights. The openings themselves go in the mass.
 */
export const grid = (o: { line: readonly [number, number, number, number]; u: readonly [number, number]; y: readonly [number, number]; cols: readonly Column[]; rows: readonly (readonly [foot: number, head: number])[]; out?: number }): Part => (site) => {
  const slab = (u0: number, u1: number, y0: number, y1: number) => {
    if (u1 - u0 > 0.02 && y1 - y0 > 0.02) piers({ line: o.line, at: [[(u0 + u1) / 2, u1 - u0]], from: y0, to: y1, out: o.out ?? 0.05 })(site);
  };
  let y = o.y[0];
  for (const [foot, head] of o.rows) {
    slab(o.u[0], o.u[1], y, foot);
    let u = o.u[0];
    for (const [mid, wide] of o.cols) {
      slab(u, mid - wide / 2, foot, head);
      u = mid + wide / 2;
    }
    slab(u, o.u[1], foot, head);
    y = head;
  }
  slab(o.u[0], o.u[1], y, o.y[1]);
};
/** Glass for a `grid`, without a frame of its own. */
export const bare = (w: number, h: number, more: Partial<Opening> = {}): Opening =>
  framed(w, h, { surround: null, sill: null, deep: 0.18, fill: { kind: "sash", frame: 0.055, lights: [w > 1.4 ? 2 : 1, 1] }, ...more });
/** The openings of a `grid`, with heights above `floor`. */
export const gridRows = (cols: readonly Column[], rows: readonly (readonly [number, number])[], floor: number): Row[] =>
  rows.flatMap(([foot, head]) => cols.map(([u, wide]) => row(foot - floor, u, bare(wide, head - foot))));

/** A square post. It stops the walker. */
export const post = (o: { at: readonly Pt[]; size: number; from: number; to: number; finish?: Finish; solid?: boolean }): Part => ({ sink, wall }) => {
  const r = o.size / 2;
  for (const [x, z] of o.at) {
    block(sink, o.finish ?? "concrete", new Frame([x, 0, z], 0, 1), [-r, r], [o.from, o.to], [-r, r], { back: true, top: false, bottom: false });
    if (o.solid !== false) wall([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]);
  }
};

/** Places the same distance either side of the middle of a wall `long` metres long. */
export const both = (long: number, ...from: number[]) => from.flatMap((u) => (Math.abs(u - long / 2) < 1e-6 ? [u] : [u, long - u])).sort((a, b) => a - b);
export type { At };

/** An oval stone shield on a wall, as over the doors of Carlson and Clare Small. `at` is its middle. */
export const shield = (o: { at: Vec; faces: number; w: number; h: number; finish?: Finish }): Part => ({ sink }) => {
  const a = (o.faces * Math.PI) / 180, f = new Frame([o.at[0], o.at[1], o.at[2]], Math.sin(a), -Math.cos(a)), n = sink.far ? 6 : 16, finish = o.finish ?? "limestone";
  const ring = (k: number, out: number): Vec[] => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, v = Math.sin(t);
    // Broad at the top and drawn in towards the foot.
    return f.at((Math.cos(t) * o.w * k * (v < 0 ? 1 - v * v * 0.18 : 1)) / 2, (v * o.h * k) / 2, out);
  });
  const rings = sink.far ? [ring(1, 0.04)] : [ring(1, 0), ring(0.96, 0.09), ring(0.8, 0.1), ring(0.74, 0.05), ring(0.4, 0.13)];
  for (let r = 1; r < rings.length; r++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      sink.face(finish, [rings[r - 1][i], rings[r - 1][j], rings[r][j], rings[r][i]]);
    }
  sink.face(finish, rings[rings.length - 1]);
};

type Box = readonly [w: number, e: number, n: number, s: number];
/** An arcade or recess in one side of a box. `mid` is its middle along that side, as a survey x or z. */
type Run = { mid: number; w: number; bays?: number; pier?: number; deep: number; sill: number };

/**
 * What people meet at arcades they can walk into: the solid pieces behind and between them, and their floors, which drawRoom
 * lifts just clear of the ground. `proud` is how far the piers stand before the wall.
 */
export function arcades(o: { box: Box; on: Way; runs: readonly Run[]; proud?: number }) {
  const [w, e, n, s] = o.box, level = o.on === "n" || o.on === "s", proud = o.proud ?? 0;
  const [t0, t1] = level ? [w, e] : [n, s], front = { n, e, s, w }[o.on], inward = o.on === "n" || o.on === "w" ? 1 : -1;
  const piece = (a: number, b: number, d0: number, d1: number): Pt[] => {
    const [p, q] = [front + inward * d0, front + inward * d1].sort((x, y) => x - y);
    return [...(level ? box(a, b, p, q) : box(p, q, a, b))];
  };
  const back = Math.max(...o.runs.map(({ deep }) => deep)), walls = [piece(t0, t1, back, level ? s - n : e - w)], floors: Part[] = [];
  let from = t0;
  for (const { mid, w: wide, bays = 1, pier = 0, deep, sill } of [...o.runs].sort((a, b) => a.mid - b.mid)) {
    const long = bays * wide + (bays - 1) * pier, a = mid - long / 2, b = mid + long / 2;
    if (a - from > 0.02) walls.push(piece(from, a, -proud, back));
    if (back - deep > 0.02) walls.push(piece(a, b, deep, back));
    for (let i = 1; i < bays; i++) walls.push(piece(a + i * wide + (i - 1) * pier, a + i * (wide + pier), -proud, 0.45));
    const room = piece(a, b, 0, deep), at = (i: number, j: number): Pt => { const [p, , q] = room; return [p[0] + ((q[0] - p[0]) * i) / 2, p[1] + ((q[1] - p[1]) * j) / 2]; };
    floors.push(({ ground, step }) => {
      let y = sill;
      for (const i of [0, 1, 2]) for (const j of [0, 1, 2]) y = Math.max(y, ground(...at(i, j)) + 0.03);
      step(room, () => y);
    });
    from = b;
  }
  if (t1 - from > 0.02) walls.push(piece(from, t1, -proud, back));
  return { walls, floors };
}

/**
 * A hall whose walls stop people only where they stand on the ground, so that porches and passages under it are open.
 * `instead` gives other outlines for a mass by its name: the pieces beside an arcade, or none for a deck people walk on.
 */
export const openHall = (plan: Parameters<typeof hallSite>[0], rest: Parameters<typeof hallSite>[1] = {}, instead: Record<string, readonly (readonly Pt[])[]> = {}) => {
  for (const name of Object.keys(instead)) if (!plan.masses.some((mass) => mass.name === name)) throw new Error(`${plan.name} has no mass "${name}"`);
  const walls = plan.masses.filter(({ foot }) => foot === undefined).flatMap(({ name, outline }) => instead[name ?? ""] ?? [outline]);
  return hallSite(plan, { ...rest, ownWalls: true, rings: [...walls.map((ring) => ring.map(([x, z]) => ({ x, z }))), ...(rest.rings ?? [])] });
};

/** Strokes of plain capitals, one tall and starting at 0. Only the letters needed so far. */
const CAPITALS: Record<string, readonly (readonly [number, number])[][]> = {
  A: [[[0, 0], [0.34, 1], [0.68, 0]], [[0.13, 0.36], [0.55, 0.36]]],
  C: [[[0.7, 0.72], [0.55, 0.94], [0.34, 1], [0.1, 0.82], [0, 0.5], [0.1, 0.18], [0.34, 0], [0.55, 0.06], [0.7, 0.28]]],
  D: [[[0, 0], [0, 1], [0.32, 1], [0.56, 0.84], [0.66, 0.5], [0.56, 0.16], [0.32, 0], [0, 0]]],
  E: [[[0.54, 1], [0, 1], [0, 0], [0.56, 0]], [[0, 0.52], [0.5, 0.52]]],
  I: [[[0, 0], [0, 1]]],
  N: [[[0, 0], [0, 1], [0.58, 0], [0.58, 1]]],
  O: [[[0.37, 0], [0.1, 0.16], [0, 0.5], [0.1, 0.84], [0.37, 1], [0.64, 0.84], [0.74, 0.5], [0.64, 0.16], [0.37, 0]]],
  R: [[[0, 0], [0, 1], [0.38, 1], [0.56, 0.88], [0.56, 0.62], [0.38, 0.49], [0, 0.49]], [[0.36, 0.49], [0.56, 0.3], [0.6, 0]]],
  S: [[[0.57, 0.74], [0.48, 0.95], [0.29, 1], [0.07, 0.9], [0.05, 0.68], [0.18, 0.56], [0.44, 0.45], [0.58, 0.29], [0.5, 0.07], [0.29, 0], [0.09, 0.06], [0, 0.27]]],
  T: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]],
  U: [[[0, 1], [0, 0.28], [0.1, 0.06], [0.29, 0], [0.48, 0.06], [0.58, 0.28], [0.58, 1]]],
};
/** Dark metal letters on a wall. `at` is the middle of the line, `y` its foot, and `wide` how long the line is. */
export const capitals = (o: { text: string; at: Pt; faces: number; y: number; high: number; wide: number; out?: number }): Part => ({ sink }) => {
  if (sink.far) return;
  const a = (o.faces * Math.PI) / 180, f = new Frame([o.at[0], 0, o.at[1]], Math.sin(a), -Math.cos(a)), out = o.out ?? 0.02, half = 0.065 * o.high;
  const own = [...o.text].map((c) => (c === " " ? 0.2 : Math.max(0.02, ...CAPITALS[c].flat().map(([u]) => u))));
  const gap = (o.wide / o.high - own.reduce((sum, w) => sum + w, 0)) / (own.length - 1);
  let u = -o.wide / 2;
  sink.quiet = true;
  [...o.text].forEach((c, i) => {
    for (const line of CAPITALS[c] ?? [])
      for (let k = 1; k < line.length; k++) {
        const [p, q] = [line[k - 1], line[k]].map(([x, v]) => [u + x * o.high, o.y + v * o.high]);
        const long = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = ((q[0] - p[0]) / long) * half, dy = ((q[1] - p[1]) / long) * half;
        // Each stroke runs on a little, so that corners close.
        const e = 0.7;
        sink.face("black", [f.at(p[0] - dx * e + dy, p[1] - dy * e - dx, out), f.at(q[0] + dx * e + dy, q[1] + dy * e - dx, out), f.at(q[0] + dx * e - dy, q[1] + dy * e + dx, out), f.at(p[0] - dx * e - dy, p[1] - dy * e + dx, out)], f.out);
      }
    u += (own[i] + gap) * o.high;
  });
  sink.quiet = false;
};
