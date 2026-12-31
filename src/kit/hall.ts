import { type Finish } from "./finish.ts";
import { Frame, type Sink, type Vec } from "./mesh.ts";
import { drawOpening, holesOf, spanOf, farSill, thinFrame, type Opening } from "./openings.ts";
import { along, inside, matches, sidesOf, type On, type Profile, type Pt, type Side } from "./plan.ts";
import { drawRoof, roofHeight, shellOf, trim, type Roof, type Shell } from "./roof.ts";
import { drawWall, onFace, solidAt, type Face, type Hole, type Region, type Zone } from "./wall.ts";

export { matches, type On };

// A hall is a list of masses: simple outlines, each with one roof. Masses may run into each other. The kit leaves out
// every wall, window and eave that ends up inside another mass.

/** Finds places along a side. `length` is the side's length and `on` measures to a point of the survey. */
export type At = number | readonly number[] | ((length: number, on: (x: number, z: number) => number) => number[]);

export type Row = {
  /** Centre of each opening in metres from the left end, as seen from outside. Below 0 counts from the right end. */
  at: At;
  /** Height of the bottom above the hall's `floor`, or several heights to repeat the row upward. */
  sill: number | readonly number[];
  put: Opening;
  /** False leaves the row out of the far version, for small windows in dark corners. An opening takes the place of `put` there. */
  far?: boolean | Opening;
  /** False draws the row in the far version only. */
  near?: boolean;
};
/** A level course that runs around the walls and stops at openings. `y` is above the hall's `floor`. */
export type Band = { y: number; high?: number; out?: number; finish?: Finish };
/** Part of a wall below a height above `floor`, with its own finish. */
export type Base = { to: number; finish: Finish; out?: number };

export type FaceSpec = {
  on: On;
  rows?: readonly Row[];
  walls?: Finish;
  /** Replaces the mass's own bases on these sides. Lowest first. */
  bases?: readonly Base[];
  bands?: readonly Band[];
  /** No wall here at all. */
  none?: boolean;
};

export type Mass = {
  name?: string;
  outline: readonly Pt[];
  roof: Roof;
  walls?: Finish;
  bases?: readonly Base[];
  bands?: readonly Band[];
  /** Each side follows the last entry that names it. */
  faces?: readonly FaceSpec[];
  /** Scene height where the walls start. They reach into the ground if left out. */
  foot?: number;
  /** Closes the underside, for a mass that hangs in the air. */
  soffit?: Finish;
  /** Draw this mass in the far view as well. True unless it is small. */
  far?: boolean;
};

export type Ring = { x: number; z: number }[];
/** What a part can use. Heights are scene heights. */
export type Site = {
  sink: Sink;
  ground: (x: number, z: number) => number;
  floor: number;
  /** Stops the walker and the camera. */
  wall: (ring: readonly Pt[]) => void;
  /** Stops only the walker. */
  low: (ring: readonly Pt[]) => void;
  /** Lifts the walker: a surface over an outline. Where that is a slope over stairs, `tread` gives the steps as drawn, for the soles. */
  step: (ring: readonly Pt[], height: (x: number, z: number) => number, tread?: (x: number, z: number) => number) => void;
};
/** Anything that is not a mass: steps, rails, lamps, roof plant. Write your own as a function. */
export type Part = (site: Site) => void;

export type HallPlan = {
  name: string;
  /** Scene height of the main floor. Openings and courses are measured from it. */
  floor: number;
  walls?: Finish;
  masses: readonly Mass[];
  parts?: readonly Part[];
};

type Built = { mass: Mass; shell: Shell; box: readonly [number, number, number, number]; size: number };
/** `problems` are mistakes, and the test of all halls fails on them. `notes` are things to look at. */
export type Drawn = { sink: Sink; problems: string[]; notes: string[]; tops: Built[] };

export function places(at: At, side: { a: Pt; b: Pt; length: number }): number[] {
  const { a, b, length } = side;
  const on = (x: number, z: number) => ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / length;
  const list = typeof at === "function" ? at(length, on) : Array.isArray(at) ? (at as readonly number[]) : [at as number];
  return list.map((u) => (u < 0 || Object.is(u, -0) ? length + u : u));
}

/** The foot of a doorway in the plane of its wall, with the way out. */
export type Doorway = { x: number; y: number; z: number; nx: number; nz: number; wide: number };

/** Every doorway but the plain service doors. One at the back of a porch counts where its way out crosses the front. */
export function doorways(plan: HallPlan): Doorway[] {
  const found: Doorway[] = [];
  for (const mass of plan.masses)
    for (const side of sidesOf(mass.outline)) {
      const { a, b, length, nx, nz } = side;
      const spec = [...(mass.faces ?? [])].reverse().find(({ on }) => matches(on, side));
      for (const { at, sill, put } of spec?.rows ?? [])
        for (const mid of places(at, side)) {
          const foot = plan.floor + (Array.isArray(sill) ? Math.min(...sill) : (sill as number));
          for (const door of put.fill?.kind === "room" ? (put.fill.back ?? []) : [{ at: spanOf(put) / 2, put }]) {
            const { fill } = door.put, u = (mid - spanOf(put) / 2 + door.at) / length;
            if (fill?.kind !== "void" && (fill?.kind !== "doors" || fill.style === "flush")) continue;
            found.push({ x: a[0] + (b[0] - a[0]) * u, y: foot + (door.sill ?? 0), z: a[1] + (b[1] - a[1]) * u, nx, nz, wide: spanOf(door.put) });
          }
        }
    }
  return found;
}

/** Walls closer together than this count as one, so that no window ends up buried a finger deep. */
const JUST = 0.06;
/** Walls this close are in one plane. */
const PLANE = 0.003;
/** Where to look for other masses, in metres out from a wall: right in front of it, and a finger away. */
const PROBES = [PLANE, JUST];
/** A wall this far in front of another one, or behind it if below 0, leaves the drawing to it. */
const within = (front: number) => front > -0.02 && front < PLANE - 1e-6;

/** A stretch of an upright that lies inside other masses. */
type Hidden = { from: number; to: number };

/** What other masses hide along a line, lowest first. */
function buried(all: readonly Built[], me: number, a: Vec, b: Vec, nx: number, nz: number): { us: number[]; cover: (u: number) => Hidden[] } {
  const length = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const us = new Set<number>([0, length]);
  const x0 = Math.min(a[0], b[0]) - 0.1, x1 = Math.max(a[0], b[0]) + 0.1, z0 = Math.min(a[2], b[2]) - 0.1, z1 = Math.max(a[2], b[2]) + 0.1;
  const near = all.filter(({ box: [w, e, n, s] }, i) => i !== me && w < x1 && e > x0 && n < z1 && s > z0);
  const at = (u: number) => [a[0] + ((b[0] - a[0]) * u) / length, a[2] + ((b[2] - a[2]) * u) / length] as const;
  for (const { shell } of near) {
    for (const side of shell.sides) {
      // Where the line crosses the other outline.
      const [px, pz] = side.a, dx = side.b[0] - px, dz = side.b[1] - pz;
      const ex = b[0] - a[0], ez = b[2] - a[2];
      const cross = ex * dz - ez * dx;
      if (Math.abs(cross) > 1e-6) {
        // The lines that `cover` looks along, not the wall itself: on a slant they cross somewhere else.
        for (const out of PROBES) {
          const qx = px - a[0] - nx * out, qz = pz - a[2] - nz * out;
          const t = (qx * dz - qz * dx) / cross, s = (qx * ez - qz * ex) / cross;
          if (t > 0 && t < 1 && s > -0.001 && s < 1.001) us.add(t * length);
        }
      } else {
        for (const [x, z] of [side.a, side.b]) {
          const t = ((x - a[0]) * ex + (z - a[2]) * ez) / (length * length);
          if (t > 0 && t < 1) us.add(t * length);
        }
      }
    }
    const f = (p: number, u: number) => shell.planes[p].a + shell.planes[p].b * at(u)[0] + shell.planes[p].c * at(u)[1];
    for (let i = 0; i < shell.planes.length; i++)
      for (let j = 0; j < i; j++) {
        const da = f(i, 0) - f(j, 0), db = f(i, length) - f(j, length);
        if (da * db < 0) us.add((length * da) / (da - db));
      }
  }
  return {
    us: [...us].sort((p, q) => p - q),
    cover: (u) => {
      const [x, z] = at(u);
      const list: Hidden[] = [];
      for (const { shell, mass } of near) {
        // Just outside the wall. A wall flush with another mass's wall belongs to the mass listed first. One that stands
        // in front of it, if only by a finger, hides the other wall and so has to be drawn itself.
        const covered = PROBES.some((out) => inside(shell.inner, x + nx * out, z + nz * out));
        const flush = !covered && nx + nz !== 0 && all.indexOf(all.find((o) => o.shell === shell)!) < me && inside(shell.inner, x - nx * JUST, z - nz * JUST) && shell.sides.some((s) => s.nx * nx + s.nz * nz > 0.999 && within((x - s.a[0]) * s.nx + (z - s.a[1]) * s.nz));
        if (covered || flush) list.push({ from: mass.foot ?? -Infinity, to: roofHeight(shell, x, z) });
      }
      list.sort((p, q) => p.from - q.from);
      const joined: Hidden[] = [];
      for (const h of list) {
        const last = joined[joined.length - 1];
        if (last && h.from <= last.to) last.to = Math.max(last.to, h.to);
        else joined.push({ ...h });
      }
      return joined;
    },
  };
}

/** Draw a hall into a sink. The far version of the same plan comes from a sink made with `far`. */
export function drawHall(plan: HallPlan, sink: Sink, ground: Site["ground"], collide: Partial<Pick<Site, "wall" | "low" | "step">> = {}): Drawn {
  const problems: string[] = [], notes: string[] = [];
  const say = (mass: Mass, text: string, list = problems) => list.push(`${mass.name ?? "mass " + plan.masses.indexOf(mass)}: ${text}`);
  const all: Built[] = plan.masses.map((mass) => {
    const shell = shellOf(mass.outline, mass.roof);
    const xs = mass.outline.map(([x]) => x), zs = mass.outline.map(([, z]) => z);
    const box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] as const;
    return { mass, shell, box, size: Math.hypot(box[1] - box[0], box[3] - box[2]) };
  });
  const { far } = sink;
  all.forEach(({ shell }, m) =>
    trim(shell, (side) => {
      const top = shell.tops[side.index] ?? [], y = Math.max(...top.map(({ v }) => v));
      const { us, cover } = buried(all, m, [side.a[0], y, side.a[1]], [side.b[0], y, side.b[1]], side.nx, side.nz);
      // Buried from end to end at the height of the eave.
      return us.slice(1).every((u, i) => u - us[i] < 1e-3 || [us[i] + 1e-3, (us[i] + u) / 2, u - 1e-3].every((at) => cover(at).some(({ from, to }) => from < y && to > along(top, at) - 0.05)));
    }),
  );
  all.forEach(({ mass, shell }, m) => {
    if (far && mass.far === false) return;
    const { sides } = shell;
    const finish = mass.walls ?? plan.walls ?? "sandstone";
    sides.forEach((side, k) => {
      const spec = [...(mass.faces ?? [])].reverse().find(({ on }) => matches(on, side));
      if (spec?.none) return;
      const before = sides[(k + sides.length - 1) % sides.length], after = sides[(k + 1) % sides.length];
      const face: Face = { frame: new Frame([side.a[0], 0, side.a[1]], side.nx, side.nz), length: side.length, left: bend(before, side), right: bend(side, after) };
      const top = shell.tops[k];
      const low = mass.foot ?? lowest(ground, side) - 0.6;
      const { us, cover } = buried(all, m, [side.a[0], low, side.a[1]], [side.b[0], low, side.b[1]], side.nx, side.nz);
      const regions: Region[] = [];
      const e = 1e-4;
      for (let i = 1; i < us.length; i++) {
        const [u0, u1] = [us[i - 1], us[i]];
        if (u1 - u0 < 1e-3) continue;
        const c0 = cover(u0 + e), c1 = cover(u1 - e);
        const top0 = along(top, u0 + e), top1 = along(top, u1 - e);
        // The same masses cover both ends of a stretch. Keep a little wall behind their roofs.
        const cuts = c0.length === c1.length ? c0.map((h, n) => [h, c1[n]] as const) : [];
        let lo0 = low, lo1 = low;
        const between = (hi0: number, hi1: number, last: boolean) => {
          if (hi0 <= lo0 + 0.02 && hi1 <= lo1 + 0.02) return;
          const lo: Profile = [{ u: u0, v: lo0 }, { u: u1, v: lo1 }];
          const hi: Profile = last ? [{ u: u0, v: hi0 }, ...top.filter(({ u }) => u > u0 + e && u < u1 - e), { u: u1, v: hi1 }] : [{ u: u0, v: hi0 }, { u: u1, v: hi1 }];
          const before = regions.find((r) => r.lo[r.lo.length - 1].u === u0 && r.lo.every(({ v }) => v === low) && Math.abs(r.hi[r.hi.length - 1].v - hi0) < 1e-3);
          // Join stretches that carry on level with each other.
          if (before && lo0 === low && lo1 === low) {
            before.lo[before.lo.length - 1].u = u1;
            before.hi.push(...hi.slice(1));
          } else regions.push({ lo, hi });
        };
        for (const [p, q] of cuts) {
          between(Math.min(top0, p.from + 0.1), Math.min(top1, q.from + 0.1), false);
          lo0 = Math.max(lo0, p.to - 0.12);
          lo1 = Math.max(lo1, q.to - 0.12);
        }
        between(top0, top1, true);
      }
      if (!regions.length || regions.every(({ lo, hi }) => hi.every(({ u, v }) => v <= along(lo, u) + 0.02))) return;

      const wall = spec?.walls ?? finish;
      const zones: Zone[] = [];
      let from = -Infinity;
      for (const base of spec?.bases ?? mass.bases ?? []) {
        // The far version is one plane, or a slanted look would pass between a proud base and its flat windows.
        zones.push({ from, finish: base.finish, out: far ? 0 : (base.out ?? 0) });
        from = plan.floor + base.to;
      }
      zones.push({ from, finish: wall, out: 0 });

      const holes: Hole[] = [];
      const put: { o: Opening; u: number; v: number }[] = [], laid: typeof put = [];
      for (const row of spec?.rows ?? []) {
        if (far ? row.far === false : row.near === false) continue;
        const opening = far && typeof row.far === "object" ? row.far : row.put;
        for (const sill of Array.isArray(row.sill) ? row.sill : [row.sill as number])
          for (const mid of places(row.at, side)) {
            const u = mid - spanOf(opening) / 2, v = plan.floor + sill, end = u + spanOf(opening);
            const own = holesOf(opening, u, v, far);
            // The hole must lie in wall that can be seen.
            const half = v + opening.h * 0.5;
            const hidden = (x: number) => cover(Math.min(side.length - e, Math.max(e, x))).some(({ from, to }) => from < half && to > half);
            if (hidden(u) && hidden(end)) {
              const thin = all.find((other) => other.mass !== mass && justBehind(other.shell, side, mid, half));
              if (thin) say(mass, `${thin.mass.name ?? "another mass"} has its wall less than 0.25 m in front of the opening at side ${side.index}, ${mid.toFixed(2)} m along. Line the walls up`);
              else if (!hidden(mid)) say(mass, `both ends of the opening lie behind other masses at side ${side.index}, ${mid.toFixed(2)} m along, so it is not drawn. Make it narrower`, notes);
              continue;
            }
            const where = `side ${side.index}, ${mid.toFixed(2)} m along, sill ${sill}`;
            if (u < 0.02 || end > side.length - 0.02) {
              say(mass, `opening runs past the end of ${where} (side is ${side.length.toFixed(2)} m)`);
              continue;
            }
            if (own.some(({ hi }) => hi.some((p) => p.v > along(top, p.u) - 0.02))) {
              say(mass, `opening is taller than the wall at ${where}`);
              continue;
            }
            if (opening.relief) {
              laid.push({ o: opening, u, v });
              continue;
            }
            if (holes.some((h) => own.some((q) => h.lo[0].u < q.lo[1].u - 0.01 && q.lo[0].u < h.lo[h.lo.length - 1].u - 0.01 && h.lo[0].v < v + opening.h - 0.01 && v < Math.max(...h.hi.map((p) => p.v)) - 0.01))) {
              say(mass, `openings overlap at ${where}`);
              continue;
            }
            holes.push(...(far ? own.map((h) => widened(h, opening)) : own));
            put.push({ o: opening, u, v });
          }
      }
      drawWall(sink, face, regions, holes, zones);
      if (mass.soffit && mass.foot !== undefined && !far) {
        // A course that stands out at the foot of a hanging mass needs an underside of its own.
        const { out } = [...zones].reverse().find((z) => z.from < low + 0.01)!;
        if (out > 0) for (const [u0, u1] of solidAt(regions, holes, low)) sink.face(mass.soffit, [onFace(face, u0, low, 0), onFace(face, u1, low, 0), onFace(face, u1, low, out), onFace(face, u0, low, out)], [0, -1, 0]);
      }
      for (const { o, u, v } of [...put, ...laid]) {
        // An opening belongs to the course its middle is in, and stands out with it.
        const own = [...zones].reverse().find((z) => z.from < v + o.h * 0.5)!;
        drawOpening({ sink, face: far ? face : { ...face, frame: face.frame.shift(0, 0, own.out) }, wall: own.finish, ground }, o, u, v);
        if (!far && !o.relief) closeEnds(sink, face, holesOf(o, u, v, far), zones, own.out);
      }
      for (const band of spec?.bands ?? mass.bands ?? []) {
        const { high = 0.2, out = 0.05, finish: own = "limestone" } = band;
        if (far && high < 0.15) continue;
        const v = plan.floor + band.y;
        // A course also stops at the surround of an opening it meets.
        const wide = put.map(({ o, u, v: y }): Hole => {
          const s = o.surround, side0 = s ? (s.wide ?? 0.2) : 0, head = s ? (s.head ?? s.wide ?? 0.2) : 0;
          return { lo: [{ u: u - side0, v: y }, { u: u + spanOf(o) + side0, v: y }], hi: [{ u: u - side0, v: y + o.h + head }, { u: u + spanOf(o) + side0, v: y + o.h + head }] };
        });
        for (const [u0, u1] of solidAt(regions, wide, v, high)) {
          const p = (u: number, y: number, w: number) => onFace(face, u, y, w);
          const depth = far ? Math.max(out, 0.02) : out;
          sink.face(own, [p(u0, v, depth), p(u1, v, depth), p(u1, v + high, depth), p(u0, v + high, depth)]);
          if (far && high < 0.25) continue;
          sink.face(own, [p(u0, v + high, depth), p(u1, v + high, depth), p(u1, v + high, 0), p(u0, v + high, 0)], [0, 1, 0]);
          if (far) continue;
          sink.face(own, [p(u0, v, depth), p(u1, v, depth), p(u1, v, 0), p(u0, v, 0)], [0, -1, 0]);
          const { right } = face.frame;
          if (u0 > 1e-3) sink.face(own, [p(u0, v, 0), p(u0, v, depth), p(u0, v + high, depth), p(u0, v + high, 0)], [-right[0], 0, -right[2]]);
          if (u1 < side.length - 1e-3) sink.face(own, [p(u1, v, 0), p(u1, v, depth), p(u1, v + high, depth), p(u1, v + high, 0)], right);
        }
      }
    });
    if (mass.soffit && mass.foot !== undefined) sink.face(mass.soffit, shell.inner.map(([x, z]): Vec => [x, mass.foot!, z]), [0, -1, 0]);
    drawRoof(sink, shell, (a, b) => exposed(all, m, a, b), ground);
  });
  const site: Site = {
    sink, ground, floor: plan.floor,
    wall: collide.wall ?? (() => {}),
    low: collide.low ?? (() => {}),
    step: collide.step ?? (() => {}),
  };
  for (const part of plan.parts ?? []) part(site);
  return { sink, problems, notes, tops: all };
}

/** Is this point of a wall buried under another mass's parallel wall, by less than a hand? */
function justBehind(shell: Shell, side: Side, u: number, y: number) {
  const x = side.a[0] + ((side.b[0] - side.a[0]) * u) / side.length, z = side.a[1] + ((side.b[1] - side.a[1]) * u) / side.length;
  return inside(shell.inner, x + side.nx * 1e-3, z + side.nz * 1e-3) && !inside(shell.inner, x + side.nx * 0.25, z + side.nz * 0.25) && roofHeight(shell, x, z) > y;
}

/** Where an opening runs through courses that stand out by different amounts, close the ends of the prouder ones. */
function closeEnds(sink: Sink, face: Face, holes: readonly Hole[], zones: readonly Zone[], own: number) {
  zones.forEach((zone, i) => {
    if (zone.out <= own + 1e-4) return;
    for (const { lo, hi } of holes) {
      const v0 = Math.max(lo[0].v, zone.from), v1 = Math.min(hi[0].v, zones[i + 1]?.from ?? Infinity);
      if (v1 <= v0 + 1e-3) continue;
      const { right } = face.frame;
      for (const [u, d] of [[lo[0].u, 1], [lo[lo.length - 1].u, -1]] as const)
        sink.face(zone.finish, [face.frame.at(u, v0, zone.out), face.frame.at(u, v0, own), face.frame.at(u, v1, own), face.frame.at(u, v1, zone.out)], [right[0] * d, 0, right[2] * d]);
    }
  });
}

/** Far windows take their surround with them, all in the plane of the wall. */
function widened(h: Hole, o: Opening): Hole {
  if (!o.surround) return h;
  const small = farSill(o);
  if (small) return { lo: h.lo.map(({ u, v }) => ({ u, v: v - small })), hi: h.hi };
  if (thinFrame(o)) {
    const side = (o.surround.wide ?? 0.2) * 1.35;
    return { lo: h.lo.map(({ u, v }, i) => ({ u: u + (i ? side : -side), v })), hi: h.hi.map(({ u, v }, i) => ({ u: u + (i ? side : -side), v })) };
  }
  const side = o.surround.wide ?? 0.2, head = o.surround.head ?? side, foot = o.surround.foot ? side : 0;
  const u0 = h.lo[0].u, u1 = h.lo[h.lo.length - 1].u, mid = (u0 + u1) / 2, half = (u1 - u0) / 2;
  const flat = (o.head ?? "flat") === "flat";
  const v0 = h.lo[0].v - foot;
  if (flat) return { lo: [{ u: u0 - side, v: v0 }, { u: u1 + side, v: v0 }], hi: [{ u: u0 - side, v: h.hi[0].v + head }, { u: u1 + side, v: h.hi[0].v + head }] };
  const spring = h.hi[0].v;
  return {
    lo: [{ u: u0 - side, v: v0 }, { u: u1 + side, v: v0 }],
    hi: h.hi.map(({ u, v }) => ({ u: mid + ((u - mid) * (half + side)) / half, v: v + (head * (v - spring)) / Math.max(0.01, o.h + h.lo[0].v - spring) })),
  };
}

const lowest = (ground: Site["ground"], side: Side) => {
  let y = Infinity;
  const n = Math.max(2, Math.ceil(side.length / 3));
  for (let i = 0; i <= n; i++) y = Math.min(y, ground(side.a[0] + ((side.b[0] - side.a[0]) * i) / n, side.a[1] + ((side.b[1] - side.a[1]) * i) / n));
  return y;
};

function bend(p: Side, q: Side) {
  const cos = p.nx * q.nx + p.nz * q.nz, sin = p.nx * q.nz - p.nz * q.nx;
  return Math.abs(sin) < 0.05 ? 0 : (1 - cos) / -sin;
}

/** The shares of a line that are not inside another mass. */
function exposed(all: readonly Built[], me: number, a: Vec, b: Vec): [number, number][] {
  const length = Math.hypot(b[0] - a[0], b[2] - a[2]);
  if (length < 1e-3) return [];
  const { us, cover } = buried(all, me, a, b, 0, 0);
  const runs: [number, number][] = [];
  for (let i = 1; i < us.length; i++) {
    const [u0, u1] = [us[i - 1], us[i]];
    if (u1 - u0 < 1e-3) continue;
    // The line may dive under a sloping roof part way.
    const above = (u: number) => {
      const y = a[1] + ((b[1] - a[1]) * u) / length;
      return cover(u).reduce((least, { from, to }) => (from < y - 0.02 ? Math.min(least, y - to + 0.02) : least), Infinity);
    };
    const o0 = above(u0 + 1e-3), o1 = above(u1 - 1e-3);
    let s = u0, e = u1;
    if (o0 < 0 && o1 < 0) continue;
    if (Number.isFinite(o0) && Number.isFinite(o1) && o0 * o1 < 0) {
      const cut = u0 + ((u1 - u0) * o0) / (o0 - o1);
      if (o0 < 0) s = cut;
      else e = cut;
    }
    const last = runs[runs.length - 1];
    if (last && s / length - last[1] < 1e-4) last[1] = e / length;
    else runs.push([s / length, e / length]);
  }
  return runs;
}


