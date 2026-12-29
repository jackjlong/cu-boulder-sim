import { beside, block, blocks, facing, flat, glassDoors, punched, railing, row, storefront, type Finish, type Mass, type Part, type Pt, type Row } from "../kit/index.ts";
import { step } from "./plan.ts";

// Pieces the Hill's shops share. The halls here have their floor at 0, so every sill below is a scene height.

type Colour = readonly [number, number, number];
const shade = ([r, g, b]: Colour, k: number): Colour => [r * k, g * k, b * k];
/** Common brick in three tones. */
export const brick = (color: Colour, joint: Colour = [0.4, 0.36, 0.31]): Finish =>
  blocks({ high: 0.068, long: 0.21, gap: 0.01, rough: 0, vary: 0.22, joint, mix: [{ color, share: 5 }, { color: shade(color, 0.76), share: 3 }, { color: shade(color, 1.22), share: 2 }] });
/** Stucco, painted board and other plain faces. */
export const plain = (color: Colour): Finish => blocks({ high: 40, long: 40, gap: 0, rough: 0.03, vary: 0, joint: color, mix: [{ color, share: 1 }] });

export const orange = brick([0.34, 0.145, 0.08]);
export const red = brick([0.27, 0.085, 0.055]);
export const brown = brick([0.17, 0.095, 0.065]);
export const tan = brick([0.4, 0.28, 0.17]);
export const buffBrick = brick([0.47, 0.37, 0.24]);
export const greyBrick = brick([0.42, 0.41, 0.39], [0.4, 0.39, 0.37]);
export const creamBrick = brick([0.55, 0.5, 0.41], [0.5, 0.46, 0.38]);
export const stucco = plain([0.5, 0.44, 0.35]);
export const white = plain([0.68, 0.68, 0.66]);
export const charcoal = plain([0.06, 0.06, 0.065]);
export const green = plain([0.035, 0.12, 0.065]);
export const redPaint = plain([0.28, 0.03, 0.025]);

export type Way = "n" | "e" | "s" | "w";
const bearing = { n: 0, e: 90, s: 180, w: 270 } as const;
/** A straight shop wall: the way it faces, and the x or z that all of it shares. */
export type Wall = readonly [faces: Way, line: number];
export const on = ([faces, line]: Wall, u: number): Pt => (faces === "e" || faces === "w" ? [line, u] : [u, line]);
/** A little in front of the wall, where the pavement is. */
const before = (wall: Wall, u: number, out = 0.6): Pt => {
  const [x, z] = on(wall, u), a = (bearing[wall[0]] * Math.PI) / 180;
  return [x + Math.sin(a) * out, z - Math.cos(a) * out];
};
/** Height of the pavement at a wall. */
export const level = (wall: Wall, u: number) => step(before(wall, u));

export type Shop = {
  /** Extent of the glass along the street. */
  from: number; to: number;
  /** Middles of the doors, and their width. One leaf up to 1.4 m. */
  doors?: readonly number[]; wide?: number;
  /** Heights above the pavement at the middle of the shop. */
  sill?: number; head?: number;
  frame?: Finish;
  /** Metres between the posts. */
  post?: number;
  transom?: number;
};

/** Glass with doors in it. Heads stay level while each doorstep follows the sloping pavement. */
export function shopfront(wall: Wall, { from, to, doors = [], wide = 1.05, sill = 0.5, head = 2.9, frame = "metal", post = 1.5, transom = 0.22 }: Shop): Row[] {
  const y = level(wall, (from + to) / 2), top = y + head;
  const rows: Row[] = [];
  let start = from;
  const glass = (a: number, b: number) => {
    if (b - a < 0.5) return;
    const w = b - a - 0.12;
    rows.push(row(y + sill, beside(on(wall, (a + b) / 2)), storefront({ w, h: head - sill, deep: 0.16, cols: Math.max(1, Math.round(w / post)), stone: 0.06, stoneFinish: frame, fill: { kind: "sash", finish: frame, frame: 0.045, transom } })));
  };
  for (const u of [...doors].sort((a, b) => a - b)) {
    glass(start, u - wide / 2 - 0.08);
    const foot = level(wall, u);
    rows.push(row(foot, beside(on(wall, u)), glassDoors({ w: wide, h: top - foot, deep: 0.16, surround: null, doors: { leaf: 2.15, leaves: wide > 1.4 ? 2 : 1, finish: frame } })));
    start = u + wide / 2 + 0.08;
  }
  glass(start, to);
  return rows;
}

/** Upper windows with a plain sill, by the middle of each. `y` is a scene height. */
export const windows = (wall: Wall, y: number, at: readonly number[], w = 1, h = 1.5, frame: Finish = "whitePaint"): Row =>
  row(y, beside(...at.map((u) => on(wall, u))), punched({ w, h, deep: 0.12, surround: null, sill: { high: 0.1, out: 0.05, horn: 0.06 }, fill: { kind: "sash", finish: frame, lights: [1, 1], hung: true } }));

/** A plain box of a building with a parapet. `top` is the scene height of the parapet. */
export const boxOf = (name: string, outline: readonly Pt[], top: number, walls: Finish, faces: Mass["faces"] = [], more: Partial<Mass> = {}): Mass => ({
  name, outline, walls, faces, roof: flat({ y: top - 0.6, parapet: 0.5, copingHigh: 0.1, copingOut: 0.04, coping: "limestone", cover: "gravel" }), ...more,
});

/** Work on a wall seen from in front: `u` runs to the right from the first point. */
const face = (wall: Wall, from: number, to: number) => {
  // Facing east or north, the right hand end has the smaller number.
  const start = wall[0] === "e" || wall[0] === "n" ? Math.max(from, to) : Math.min(from, to);
  const [x, z] = on(wall, start);
  return { f: facing(x, 0, z, bearing[wall[0]]), long: Math.abs(to - from) };
};

/** A sloped cloth awning, plain or in stripes. `up` is the height of its top above the pavement. */
export const awning = (wall: Wall, from: number, to: number, o: { up?: number; drop?: number; out?: number; cloth: Finish; stripe?: Finish }): Part => ({ sink }) => {
  const { f, long } = face(wall, from, to), { up = 3.3, drop = 0.7, out = 1.1, cloth, stripe } = o;
  const y = level(wall, (from + to) / 2) + up, n = stripe && !sink.far ? Math.max(2, Math.round(long / 0.3)) : 1;
  for (let i = 0; i < n; i++) {
    const a = (long * i) / n, b = (long * (i + 1)) / n, own = i % 2 && stripe ? stripe : cloth;
    sink.face(own, [f.at(a, y - drop, out), f.at(b, y - drop, out), f.at(b, y, 0.02), f.at(a, y, 0.02)], [0, 1, 0]);
    sink.face(own, [f.at(a, y - drop - 0.03, out - 0.02), f.at(b, y - drop - 0.03, out - 0.02), f.at(b, y - 0.03, 0.02), f.at(a, y - 0.03, 0.02)], [0, -1, 0]);
    sink.face(own, [f.at(a, y - drop - 0.22, out), f.at(b, y - drop - 0.22, out), f.at(b, y - drop, out), f.at(a, y - drop, out)], f.out);
  }
  for (const [u, s] of [[0, -1], [long, 1]] as const)
    sink.face(cloth, [f.at(u, y - drop - 0.22, out), f.at(u, y - drop, out), f.at(u, y, 0.02), f.at(u, y - drop - 0.22, 0.02)], [f.right[0] * s, 0, f.right[2] * s]);
};

/** A box on the wall: a flat hood, a sign band, a cornice. Heights above the pavement at its middle. */
export const band = (wall: Wall, from: number, to: number, low: number, high: number, out: number, finish: Finish): Part => ({ sink }) => {
  const { f, long } = face(wall, from, to), y = level(wall, (from + to) / 2);
  block(sink, finish, f, [0, long], [y + low, y + high], [0, out]);
};

/** A black patio rail through these places, with its foot on the pavement. Leave a gap in the path to walk in. */
export const patio = (...paths: (readonly Pt[])[]): Part => (site) => {
  for (const path of paths) {
    // hallOutlines uses the distant model, where the kit omits fine ironwork.
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1], [u, v] = path[i];
      const scale = 0.05 / Math.hypot(u - x, v - z), dx = (v - z) * scale, dz = (x - u) * scale;
      site.low([[x + dx, z + dz], [u + dx, v + dz], [u - dx, v - dz], [x - dx, z - dz]]);
    }
    railing({ path: path.map((p) => [p[0], step(p), p[1]] as const), high: 1.05, gap: 0.14, finish: "black", stops: false })(site);
  }
};

/** Stone or brick piers from the ground to a height above the pavement, standing `out` from the wall. */
export const piers = (wall: Wall, at: readonly number[], wide: number, up: number, out: number, finish: Finish): Part => ({ sink }) => {
  for (const u of at) {
    const { f, long } = face(wall, u - wide / 2, u + wide / 2), y = level(wall, u);
    block(sink, finish, f, [0, long], [y - 0.4, y + up], [0, out], { bottom: false });
  }
};

/** A raised parapet over part of a front: steps, a curve or a broken pediment, by [place, scene height]. */
export const crest = (wall: Wall, line: readonly (readonly [u: number, y: number])[], foot: number, finish: Finish, thick = 0.3): Part => ({ sink }) => {
  const us = line.map(([u]) => u), { f, long } = face(wall, Math.min(...us), Math.max(...us));
  const flip = wall[0] === "e" || wall[0] === "n";
  const points = line.map(([u, y]) => [flip ? Math.max(...us) - u : u - Math.min(...us), y] as const).sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < points.length; i++) {
    const [[a, ya], [b, yb]] = [points[i - 1], points[i]];
    if (b - a < 1e-4) continue;
    sink.face(finish, [f.at(a, foot, 0.03), f.at(b, foot, 0.03), f.at(b, yb, 0.03), f.at(a, ya, 0.03)], f.out);
    sink.face(finish, [f.at(a, foot, -thick), f.at(b, foot, -thick), f.at(b, yb, -thick), f.at(a, ya, -thick)], [-f.nx, 0, -f.nz]);
    sink.face("limestone", [f.at(a, ya, 0.06), f.at(b, yb, 0.06), f.at(b, yb, -thick), f.at(a, ya, -thick)], [0, 1, 0]);
  }
  for (const [u, s, y] of [[0, -1, points[0][1]], [long, 1, points[points.length - 1][1]]] as const)
    sink.face(finish, [f.at(u, foot, -thick), f.at(u, foot, 0.03), f.at(u, y, 0.03), f.at(u, y, -thick)], [f.right[0] * s, 0, f.right[2] * s]);
};
