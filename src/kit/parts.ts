import type { Finish } from "./finish.ts";
import type { Base, FaceSpec, Mass, Part } from "./hall.ts";
import { arched, even, louvred, middle, punched, row, vent } from "./kinds.ts";
import { block, facing, Frame, turnedShaft, type Vec } from "./mesh.ts";
import { column, type Columns, type Opening } from "./openings.ts";
import { bearingOf, rect, type Pt } from "./plan.ts";
import { flat, gable, hip, type Edges, type Roof } from "./roof.ts";
import { lit } from "./lit.ts";

// Pieces that halls share. Some return a Mass, which goes in `masses`, and some a Part, which goes in `parts`.

/** A plain or capped stack. `style: "dovecote"` is the CU stack with arched openings under a small tile roof. */
export function chimney(o: {
  at: Pt; size: readonly [wide: number, deep: number]; top: number; foot: number; turn?: number;
  style?: "dovecote" | "plain"; walls?: Finish; /** Arched openings on the wide and narrow sides. */ openings?: readonly [number, number]; roof?: Partial<Edges>;
}): Mass {
  const { at: [x, z], size: [wide, deep], top, foot, turn = 0, style = "dovecote", walls, openings } = o;
  const outline = rect(x, z, wide, deep, turn);
  if (style === "plain") return { name: "chimney", outline, foot, walls, roof: flat({ y: top - 0.25, parapet: 0.12, wall: 0.18, copingHigh: 0.13, copingOut: 0.07 }), far: true };
  const [a, b] = openings ?? [Math.max(1, Math.round(wide / 0.85)), Math.max(1, Math.round(deep / 0.85))];
  const eave = top - 0.42;
  const hole = (count: number, length: number) => vent({ w: Math.min(0.55, (length / count) * 0.55), h: 0.95, head: "round" });
  const faces: FaceSpec[] = [];
  // Sides 0 and 2 of a rect are its wide ones.
  if (a) faces.push({ on: [0, 2], rows: [{ at: even(a, 0.12, 0.12), sill: 0, put: hole(a, wide - 0.24) }] });
  if (b) faces.push({ on: [1, 3], rows: [{ at: even(b, 0.12, 0.12), sill: 0, put: hole(b, deep - 0.24) }] });
  return liftRows({
    name: "chimney", outline, foot, walls,
    roof: gable({ eave, pitch: 24, along: wide >= deep ? 90 + turn : turn, over: 0.16, overRake: 0.12, thick: 0.1, gutter: null, edge: "limestone", ...o.roof }),
    bands: [{ y: -0.2, high: 0.14, out: 0.06 }, { y: 1.08, high: 0.12, out: 0.05 }],
    faces,
  }, eave - 1.2);
}

/** Rows and bands of these masses are written from their own base height. drawHall reads them from the hall's floor. */
const bases = new WeakMap<Mass, number>();
function liftRows(mass: Mass, y: number) {
  bases.set(mass, y);
  return mass;
}
/** Used by the hall maker to turn heights from a mass's own base into heights from the floor. */
export function settle(mass: Mass, floor: number): Mass {
  const y = bases.get(mass);
  if (y === undefined) return mass;
  const d = y - floor;
  return {
    ...mass,
    bands: mass.bands?.map((band) => ({ ...band, y: band.y + d })),
    bases: mass.bases?.map((base: Base) => ({ ...base, to: base.to + d })),
    faces: mass.faces?.map((face) => ({
      ...face,
      bands: face.bands?.map((band) => ({ ...band, y: band.y + d })),
      bases: face.bases?.map((base) => ({ ...base, to: base.to + d })),
      rows: face.rows?.map((r) => ({ ...r, sill: Array.isArray(r.sill) ? (r.sill as number[]).map((s) => s + d) : (r.sill as number) + d })),
    })),
  };
}
/** Write a small mass with its rows and bands measured from scene height `y`. */
export const from = (y: number, mass: Mass) => liftRows(mass, y);

/** Louvred lantern on a roof. `foot` should be below the roof it stands on, and `base` where the louvres start. */
export function cupola(o: { at: Pt; size: number | readonly [number, number]; foot: number; base: number; top: number; pitch?: number; walls?: Finish; turn?: number; put?: Opening; count?: number; roof?: Partial<Edges> }): Mass {
  const [wide, deep] = typeof o.size === "number" ? [o.size, o.size] : o.size;
  const high = o.top - o.base, count = o.count ?? 1;
  const w = (Math.min(wide, deep) * 0.72) / 1;
  return liftRows({
    name: "cupola", outline: rect(o.at[0], o.at[1], wide, deep, o.turn), foot: o.foot, walls: o.walls ?? "limestone",
    roof: hip({ eave: o.top, pitch: o.pitch ?? 35, over: 0.2, gutter: null, ...o.roof }),
    bands: [{ y: -0.16, high: 0.12, out: 0.05 }, { y: high - 0.14, high: 0.14, out: 0.06 }],
    faces: [{ on: "all", rows: [{ at: count > 1 ? even(count, 0.1, 0.1) : middle(), sill: 0.08, put: o.put ?? louvred({ w: w / count, h: high - 0.32 }) }] }],
  }, o.base);
}

/** A gabled, hipped or flat dormer. `at` is the middle of its front wall and `deep` runs back into the roof. */
export function dormer(o: { at: Pt; faces: number | string; wide: number; deep: number; foot: number; sill: number; eave: number; roof?: Roof; put?: Opening; walls?: Finish; side?: Finish }): Mass {
  const way = bearingOf(o.faces), a = (way * Math.PI) / 180;
  const x = o.at[0] - (Math.sin(a) * o.deep) / 2, z = o.at[1] + (Math.cos(a) * o.deep) / 2;
  return liftRows({
    name: "dormer", outline: rect(x, z, o.wide, o.deep, way), foot: o.foot, walls: o.side ?? o.walls,
    roof: o.roof ?? gable({ eave: o.eave, pitch: 35, along: way, over: 0.15, overRake: 0.12, thick: 0.1, gutter: null }),
    // Side 0 of a rect turned to a bearing is the one that faces it.
    faces: [{ on: 0, walls: o.walls, rows: [{ at: middle(), sill: 0, put: o.put ?? punched({ w: o.wide * 0.6, h: (o.eave - o.sill) * 0.85 }) }] }],
  }, o.sill);
}

const deg = Math.PI / 180;

/** Stairs down from a door. `at` is the middle of the edge where the landing meets the wall, not the top step, and `faces` the way
 * they run down. They have rails on both sides unless `rails` is null. */
export function steps(o: {
  at: Pt; faces: number | string; wide: number; /** Scene height of the landing. */ top: number;
  /** Depth of the level part in front of the door. */ landing?: number;
  /** Scene height of the lowest ground. Read from the ground if left out. */ bottom?: number;
  tread?: number; riser?: number; finish?: Finish;
  /** Walls on both sides. */ cheeks?: { wide?: number; finish?: Finish; cap?: Finish; high?: number; /** Level cheeks stop as blocks. Sloped ones follow the stairs. */ level?: boolean } | null;
  rails?: "sides" | "middle" | "both" | null;
}): Part {
  return ({ sink, ground, low, step }) => {
    const { landing = 1.2, tread = 0.32, finish = "concrete", rails = "sides" } = o;
    const way = bearingOf(o.faces);
    const f = facing(o.at[0], 0, o.at[1], way);
    const probe = (w: number) => ground(...([f.at(0, 0, w)[0], f.at(0, 0, w)[2]] as const));
    // Walk outward until the stairs meet the ground.
    let bottom = o.bottom ?? probe(landing + 1);
    let count = Math.max(1, Math.round((o.top - bottom) / (o.riser ?? 0.16)));
    if (o.bottom === undefined) {
      bottom = probe(landing + count * tread);
      count = Math.max(0, Math.round((o.top - bottom) / (o.riser ?? 0.16)));
    }
    if (o.top - bottom < 0.05) count = 0;
    const rise = count ? (o.top - bottom) / count : 0;
    const half = o.wide / 2, run = Math.max(0, count - 1) * tread;
    const foot = Math.min(bottom, probe(0), probe(landing + run / 2), probe(landing + run)) - 0.4;
    block(sink, finish, f, [-half, half], [foot, o.top], [0, landing], { bottom: false });
    if (sink.far) {
      if (count > 1) {
        const p = (u: number, y: number, w: number) => f.at(u, y, w);
        sink.face(finish, [p(-half, bottom, landing + run), p(half, bottom, landing + run), p(half, o.top, landing), p(-half, o.top, landing)]);
      }
    } else
      for (let i = 1; i < count; i++) {
        const y = o.top - rise * i, w = landing + (i - 1) * tread;
        block(sink, finish, f, [-half, half], [foot, y], [w, w + tread], { bottom: false, left: !o.cheeks, right: !o.cheeks });
        // A thin dark line under the nosing.
        sink.quiet = true;
        block(sink, finish, f, [-half, half], [y + rise - 0.045, y + rise], [w, w + 0.022], { left: false, right: false, top: true });
        sink.quiet = false;
      }
    const outline = (u0: number, u1: number, w0: number, w1: number): Pt[] => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]].map(([u, w]) => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]]);
    step(outline(-half, half, -0.35, landing + run), (x, z) => {
      const w = (x - o.at[0]) * f.nx + (z - o.at[1]) * f.nz;
      return w <= landing ? o.top : Math.max(bottom, o.top - (rise * (w - landing)) / tread);
    }, (x, z) => {
      const w = (x - o.at[0]) * f.nx + (z - o.at[1]) * f.nz;
      return w <= landing ? o.top : o.top - rise * Math.min(count - 1, Math.floor((w - landing) / tread) + 1);
    });
    if (o.cheeks !== null) {
      const { wide = 0.4, finish: own = "sandstone", cap = "limestone", high = 0.12, level = false } = o.cheeks ?? {};
      for (const s of [-1, 1]) {
        const [u0, u1] = s < 0 ? [-half - wide, -half] : [half, half + wide];
        const line: [number, number][] = level || !count ? [[0, o.top + high], [landing + run * (level ? 1 : 0) + 0.15, o.top + high]] : [[0, o.top + high], [landing + 0.1, o.top + high], [landing + run + 0.1, bottom + rise + high], [landing + run + 0.45, bottom + rise + high]];
        for (let i = 1; i < line.length; i++) {
          const [w0, y0] = line[i - 1], [w1, y1] = line[i];
          for (const [u, d] of [[u0, -1], [u1, 1]] as const) sink.face(own, [f.at(u, foot, w0), f.at(u, foot, w1), f.at(u, y1, w1), f.at(u, y0, w0)], [f.right[0] * d, 0, f.right[2] * d]);
          const lip = 0.04, t = 0.1;
          sink.face(cap, [f.at(u0 - lip, y0 + t, w0), f.at(u1 + lip, y0 + t, w0), f.at(u1 + lip, y1 + t, w1), f.at(u0 - lip, y1 + t, w1)], [0, 1, 0]);
          for (const [u, d] of [[u0 - lip, -1], [u1 + lip, 1]] as const) sink.face(cap, [f.at(u, y0, w0), f.at(u, y1, w1), f.at(u, y1 + t, w1), f.at(u, y0 + t, w0)], [f.right[0] * d, 0, f.right[2] * d]);
          if (!sink.far) for (const [a, b] of [[u0 - lip, u0], [u1, u1 + lip]] as const) sink.face(cap, [f.at(a, y0, w0), f.at(b, y0, w0), f.at(b, y1, w1), f.at(a, y1, w1)], [0, -1, 0]);
        }
        const [w, y] = line[line.length - 1];
        block(sink, own, f, [u0, u1], [foot, y], [w - 0.01, w], { left: false, right: false, top: false, bottom: false });
        block(sink, cap, f, [u0 - 0.04, u1 + 0.04], [y, y + 0.1], [w - 0.02, w + 0.04], { bottom: true });
        low(outline(u0, u1, 0, w));
      }
    }
    if (!rails || count < 3) return;
    // Rails at the sides hold whoever is on the stairs. A narrow stair keeps room for the shoulders.
    const edge = Math.max(half, 0.75);
    if (rails !== "middle" && o.cheeks === null) for (const u of [-edge - 0.1, edge]) low(outline(u, u + 0.1, 0, landing + run));
    if (sink.far) return;
    const us = [...(rails !== "middle" ? [-half + 0.12, half - 0.12] : []), ...(rails !== "sides" ? [0] : [])];
    for (const u of us) handrail(sink, f, u, [[landing - 0.05, o.top], [landing + run + 0.3, bottom]]);
  };
}

/** A sloping pipe rail on posts, along the way the frame faces. Points are [distance out, floor height]. */
function handrail(sink: Parameters<Part>[0]["sink"], f: Frame, u: number, line: readonly (readonly [number, number])[]) {
  const t = 0.021;
  for (let i = 1; i < line.length; i++) {
    const [w0, y0] = line[i - 1], [w1, y1] = line[i];
    for (const h of [0.9, 0.5]) {
      const ring: Vec[][] = [[w0, y0 + h], [w1, y1 + h]].map(([w, y]) => [[-t, -t], [t, -t], [t, t], [-t, t]].map(([a, b]) => f.at(u + a, y + b, w)));
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4, d = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[k];
        sink.face("metal", [ring[0][k], ring[0][j], ring[1][j], ring[1][k]], [f.right[0] * d[0], d[1], f.right[2] * d[0]]);
      }
    }
    const n = Math.max(1, Math.round(Math.hypot(w1 - w0, y1 - y0) / 1.4));
    for (let k = 0; k <= n; k++) {
      const w = w0 + ((w1 - w0) * k) / n, y = y0 + ((y1 - y0) * k) / n;
      block(sink, "metal", f, [u - t, u + t], [y - 0.05, y + 0.9], [w - t, w + t], { back: true, top: false, bottom: false });
    }
  }
}

/** A sloped walk. `path` runs from the top to the bottom, with scene heights. */
export function ramp(o: { path: readonly (readonly [x: number, y: number, z: number])[]; wide: number; finish?: Finish; wall?: Finish; rails?: boolean }): Part {
  return ({ sink, ground, step }) => {
    for (let i = 1; i < o.path.length; i++) {
      const [x0, y0, z0] = o.path[i - 1], [x1, y1, z1] = o.path[i];
      const long = Math.hypot(x1 - x0, z1 - z0);
      const f = new Frame([x0, 0, z0], x1 - x0, z1 - z0), half = o.wide / 2;
      sink.face(o.finish ?? "concrete", [f.at(-half, y0, 0), f.at(half, y0, 0), f.at(half, y1, long), f.at(-half, y1, long)], [0, 1, 0]);
      for (const s of [-1, 1]) {
        const foot = Math.min(ground(x0, z0), ground(x1, z1)) - 0.3;
        sink.face(o.wall ?? "concrete", [f.at(half * s, foot, 0), f.at(half * s, foot, long), f.at(half * s, y1, long), f.at(half * s, y0, 0)], [f.right[0] * s, 0, f.right[2] * s]);
        if (o.rails !== false && !sink.far) handrail(sink, f, (half - 0.06) * s, [[0.05, y0], [long - 0.05, y1]]);
      }
      const corner = (u: number, w: number): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]];
      step([corner(-half, 0), corner(half, 0), corner(half, long), corner(-half, long)], (x, z) => {
        const t = Math.min(1, Math.max(0, ((x - x0) * f.nx + (z - z0) * f.nz) / long));
        return y0 + (y1 - y0) * t;
      });
    }
  };
}

/** A metal guard along a line of points at one height or several. */
export function railing(o: { path: readonly (readonly [x: number, y: number, z: number])[]; high?: number; gap?: number; finish?: Finish; stops?: boolean }): Part {
  return ({ sink, low }) => {
    const { high = 1.07, gap = 0.12, finish = "metal" } = o;
    for (let i = 1; i < o.path.length; i++) {
      const [x0, y0, z0] = o.path[i - 1], [x1, y1, z1] = o.path[i];
      const long = Math.hypot(x1 - x0, z1 - z0);
      const f = new Frame([x0, 0, z0], -(z1 - z0), x1 - x0);
      // The outlines are read from the far version, which draws no railings.
      if (o.stops !== false) low([[-0.05, -0.05], [long + 0.05, -0.05], [long + 0.05, 0.05], [-0.05, 0.05]].map(([u, w]) => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]]));
      if (sink.far) continue;
      const y = (u: number) => y0 + ((y1 - y0) * u) / long;
      const t = 0.022;
      for (const h of [high, 0.1]) {
        for (const w of [-t, t]) sink.face(finish, [f.at(0, y0 + h - t, w), f.at(long, y1 + h - t, w), f.at(long, y1 + h + t, w), f.at(0, y0 + h + t, w)], [f.nx * w, 0, f.nz * w]);
        for (const v of [-t, t]) sink.face(finish, [f.at(0, y0 + h + v, -t), f.at(long, y1 + h + v, -t), f.at(long, y1 + h + v, t), f.at(0, y0 + h + v, t)], [0, v, 0]);
      }
      const n = Math.max(1, Math.round(long / gap));
      for (let k = 0; k <= n; k++) {
        const u = (long * k) / n, post = k === 0 || k === n || k % 12 === 0, r = post ? 0.024 : 0.008;
        sink.quiet = !post;
        block(sink, finish, f, [u - r, u + r], [y(u) + (post ? 0 : 0.1), y(u) + high], [-r, r], { back: true, top: false, bottom: false });
      }
      sink.quiet = false;
    }
  };
}

/** Free-standing columns from `foot` up to `top`. */
export const columns = (o: { at: readonly Pt[]; foot: number; top: number; solid?: boolean } & Columns): Part => ({ sink, wall }) => {
  for (const [x, z] of o.at) {
    const r = o.radius ?? 0.28;
    if (o.square) block(sink, o.finish ?? "limestone", facing(x, 0, z, 0), [-r, r], [o.foot, o.top], [-r, r], { back: true, bottom: false });
    else column(sink, o.finish ?? "limestone", [x, o.foot, z], o.top - o.foot, r, facing(0, 0, 0, 0), o.base, o.capital);
    if (o.solid !== false) wall(rect(x, z, r * 2, r * 2));
  }
};

/** A square stone pier with upright rounds, as at the corners of Hale. `flutes` counts the rounds on each side. */
export const pier = (o: { at: readonly Pt[]; size: number; foot: number; top: number; flutes?: number; finish?: Finish; turn?: number }): Part => ({ sink }) => {
  const { size, foot, top, flutes = 3, finish = "limestone" } = o, half = size / 2;
  for (const [x, z] of o.at) {
    const f = facing(x, 0, z, o.turn ?? 0);
    if (sink.far) {
      block(sink, finish, f, [-half, half], [foot, top], [-half, half], { back: true, bottom: false });
      continue;
    }
    const r = size / flutes / 2, deep = r * 0.7;
    block(sink, finish, f, [-half, half], [foot, foot + 0.18], [-half, half], { back: true });
    block(sink, finish, f, [-half, half], [top - 0.1, top], [-half, half], { back: true });
    for (let s = 0; s < 4; s++) {
      const g = f.turned(s * 90).shift(0, 0, half - deep);
      for (let i = 0; i < flutes; i++) {
        const mid = -half + r * (2 * i + 1);
        // Half a round in four facets.
        for (let k = 0; k < 4; k++) {
          const p = (n: number) => { const a = (n / 4) * Math.PI; return [mid - r * Math.cos(a), deep * Math.sin(a)] as const; };
          const [u0, w0] = p(k), [u1, w1] = p(k + 1), a = ((k + 0.5) / 4) * Math.PI, out: Vec = [-Math.cos(a) * g.right[0] + Math.sin(a) * g.nx, 0, -Math.cos(a) * g.right[2] + Math.sin(a) * g.nz];
          sink.face(finish, [g.at(u0, foot + 0.18, w0), g.at(u1, foot + 0.18, w1), g.at(u1, top - 0.1, w1), g.at(u0, top - 0.1, w0)], out);
        }
      }
    }
  }
};

/** A balcony on a wall. `at` is the middle of its back edge. */
export function balcony(o: { at: Pt; faces: number | string; y: number; wide: number; deep: number; finish?: Finish; guard?: "rail" | "wall"; high?: number; brackets?: number }): Part {
  return ({ sink }) => {
    const f = facing(o.at[0], 0, o.at[1], bearingOf(o.faces)), half = o.wide / 2, high = o.high ?? 1.05, finish = o.finish ?? "limestone";
    block(sink, finish, f, [-half, half], [o.y - 0.18, o.y], [0, o.deep]);
    block(sink, finish, f, [-half - 0.05, half + 0.05], [o.y - 0.06, o.y + 0.02], [0, o.deep + 0.05]);
    for (let i = 0; i < (o.brackets ?? 0); i++) {
      const u = -half + 0.25 + ((o.wide - 0.5) * i) / Math.max(1, (o.brackets ?? 1) - 1);
      const p = (w: number, y: number, s: number) => f.at(u + 0.11 * s, y, w);
      const top = o.y - 0.18, out = o.deep * 0.75, drop = Math.min(0.7, o.deep * 0.8);
      for (const s of [-1, 1]) sink.face(finish, [p(0, top, s), p(out, top, s), p(out, top - 0.15, s), p(out * 0.45, top - drop * 0.55, s), p(0, top - drop, s)], [f.right[0] * s, 0, f.right[2] * s]);
      for (const [[w0, y0], [w1, y1]] of [[[out, top], [out, top - 0.15]], [[out, top - 0.15], [out * 0.45, top - drop * 0.55]], [[out * 0.45, top - drop * 0.55], [0, top - drop]]] as const) sink.face(finish, [p(w0, y0, -1), p(w0, y0, 1), p(w1, y1, 1), p(w1, y1, -1)], [f.nx, -0.5, f.nz]);
    }
    const corners = [[-half + 0.06, 0], [-half + 0.06, o.deep - 0.06], [half - 0.06, o.deep - 0.06], [half - 0.06, 0]].map(([u, w]) => f.at(u, o.y, w));
    if (o.guard === "wall") {
      block(sink, finish, f, [-half, half], [o.y, o.y + high], [o.deep - 0.18, o.deep], { back: true });
      for (const [a, b] of [[-half, -half + 0.18], [half - 0.18, half]] as const) block(sink, finish, f, [a, b], [o.y, o.y + high], [0, o.deep - 0.18], { front: false });
    } else railing({ path: corners.map((p) => [...p] as [number, number, number]), high, stops: false })({ sink, low: () => {} } as never);
  };
}

/** A lamp on a pole, a wall lantern, or the globe on a short post seen by older doors. */
export function lamp(o: { at: Pt; style?: "pole" | "gooseneck" | "globe" | "wall"; faces?: number | string; high?: number; y?: number; finish?: Finish }): Part {
  return ({ sink, ground, low }) => {
    const { style = "pole", finish = "black" } = o, [x, z] = o.at;
    if (sink.far) return;
    const y = o.y ?? ground(x, z);
    const f = facing(x, 0, z, bearingOf(o.faces ?? 180));
    const shines = (u: number, v: number, w: number) => { const [px, py, pz] = f.at(u, v, w); lit.lamps.push({ x: px, y: py, z: pz, style }); };
    if (style === "wall") {
      shines(0, y - 0.05, 0.3);
      block(sink, finish, f, [-0.09, 0.09], [y, y + 0.42], [0, 0.17]);
      sink.quiet = true;
      block(sink, "limestone", f, [-0.07, 0.07], [y - 0.01, y], [0.02, 0.15], { top: false });
      sink.quiet = false;
      return;
    }
    const high = o.high ?? (style === "pole" ? 4.6 : style === "gooseneck" ? 3.6 : 2.6);
    turnedShaft(sink, finish, [x, y, z], [[0, 0.11], [0.35, 0.1], [0.4, 0.06], [high, 0.045]], 10);
    low(rect(x, z, 0.24, 0.24));
    if (style === "pole") block(sink, finish, f, [-0.16, 0.16], [y + high - 0.05, y + high + 0.1], [-0.2, 0.55], { back: true });
    const ball = (at: Vec, r: number, own: Finish) => {
      const rows: [number, number][] = Array.from({ length: 9 }, (_, i) => [r - r * Math.cos((i / 8) * Math.PI), Math.max(0.001, r * Math.sin((i / 8) * Math.PI))]);
      turnedShaft(sink, own, [at[0], at[1] - r, at[2]], rows, 14);
    };
    if (style === "pole") shines(0, y + high - 0.1, 0.2);
    if (style === "globe") {
      shines(0, y + high + 0.2, 0);
      ball([x, y + high + 0.2, z], 0.2, "limestone");
      turnedShaft(sink, finish, [x, y + high, z], [[0, 0.05], [0.03, 0.12], [0.08, 0.1]], 12);
    }
    if (style === "gooseneck") {
      // Half a hoop, a cone shade and a bowl of glass, as in front of Hale.
      const r = 0.42;
      let last: Vec = f.at(0, y + high, 0);
      for (let i = 1; i <= 10; i++) {
        const a = Math.PI - (i / 10) * Math.PI * 1.02;
        const next = f.at(0, y + high + Math.sin(a) * r, r + Math.cos(a) * r);
        const t = 0.03, up: Vec = [0, 1, 0];
        for (const s of [-1, 1]) {
          sink.face(finish, [last, next].flatMap((p, k) => { const q = [-t, t].map((d): Vec => [p[0] + f.right[0] * s * t, p[1] + d, p[2] + f.right[2] * s * t]); return k ? q.reverse() : q; }), [f.right[0] * s, 0, f.right[2] * s]);
          sink.face(finish, [last, next].flatMap((p, k) => { const q = [-t, t].map((d): Vec => [p[0] + f.right[0] * d, p[1] + t * s, p[2] + f.right[2] * d]); return k ? q.reverse() : q; }), [0, up[1] * s, 0]);
        }
        last = next;
      }
      const head = f.at(0, y + high - 0.38, 2 * r);
      shines(0, y + high - 0.45, 2 * r);
      turnedShaft(sink, finish, [head[0], head[1], head[2]], [[0, 0.21], [0.1, 0.17], [0.22, 0.06], [0.4, 0.05]], 14);
      ball([head[0], head[1] - 0.02, head[2]], 0.17, "limestone");
    }
  };
}

/** Boxes, fans and pipes on a flat roof. */
export const plant = (o: { at: Pt; y: number; size: readonly [wide: number, high: number, deep: number]; turn?: number; kind?: "unit" | "screen" | "house"; finish?: Finish }): Part => ({ sink }) => {
  const [wide, high, deep] = o.size, f = facing(o.at[0], 0, o.at[1], o.turn ?? 0), finish = o.finish ?? (o.kind === "house" ? "concrete" : "steel");
  block(sink, finish, f, [-wide / 2, wide / 2], [o.y - 0.02, o.y + high], [-deep / 2, deep / 2], { back: true, bottom: false });
  if (sink.far || o.kind === "house") return;
  const slats = Math.floor(high / 0.18);
  sink.quiet = true;
  for (const [turn, w, d] of [[0, wide, deep], [90, deep, wide], [180, wide, deep], [270, deep, wide]] as const) {
    const g = f.turned(turn).shift(0, 0, d / 2);
    for (let i = 1; i < slats; i++) block(sink, finish, g, [-w / 2 + 0.06, w / 2 - 0.06], [o.y + i * 0.18, o.y + i * 0.18 + 0.05], [0, 0.03], { left: false, right: false });
  }
  sink.quiet = false;
  if (o.kind !== "screen")
    for (let i = 0; i < Math.max(1, Math.round(wide / 1.8)); i++) {
      const u = -wide / 2 + (wide * (i + 0.5)) / Math.max(1, Math.round(wide / 1.8));
      turnedShaft(sink, "dark", f.at(u, o.y + high, 0), [[0, Math.min(0.55, deep * 0.35)], [0.12, Math.min(0.55, deep * 0.35)]], 14, true);
    }
};

/** Vent pipes with caps. */
export const vents = (o: { at: readonly Pt[]; y: number; high?: number; radius?: number; finish?: Finish }): Part => ({ sink }) => {
  if (sink.far) return;
  const { high = 0.7, radius = 0.08, finish = "steel" } = o;
  for (const [x, z] of o.at) {
    turnedShaft(sink, finish, [x, o.y - 0.3, z], [[0, radius], [high + 0.3, radius]], 8, true);
    if (radius > 0.1) turnedShaft(sink, finish, [x, o.y + high, z], [[0, radius], [0.05, radius * 1.6], [0.16, radius * 1.6], [0.26, radius * 0.4]], 10, true);
  }
};

/** A plain block set on the map, for low walls, planters and plinths. It stops the walker. */
export const wall = (o: { from: Pt; to: Pt; thick: number; top: number; foot?: number; finish?: Finish; cap?: Finish | null; solid?: boolean }): Part => ({ sink, ground, low }) => {
  const [x0, z0] = o.from, [x1, z1] = o.to, long = Math.hypot(x1 - x0, z1 - z0), half = o.thick / 2;
  const f = new Frame([x0, 0, z0], -(z1 - z0), x1 - x0);
  const foot = o.foot ?? Math.min(ground(x0, z0), ground(x1, z1)) - 0.4;
  const cap = o.cap === undefined ? "limestone" : o.cap;
  block(sink, o.finish ?? "sandstone", f, [0, long], [foot, o.top - (cap ? 0.09 : 0)], [-half, half], { back: true, bottom: false });
  if (cap) block(sink, cap, f, [-0.04, long + 0.04], [o.top - 0.09, o.top], [-half - 0.04, half + 0.04], { back: true });
  if (o.solid !== false) low([[0, -half], [long, -half], [long, half], [0, half]].map(([u, w]) => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]]));
};

export { arched, deg, row };
