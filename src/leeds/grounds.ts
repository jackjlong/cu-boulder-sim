import type { Elevation, Ring } from "../site.ts";
import { facing, rect, type Kit, type P2, type P3 } from "./kit.ts";
import { steps } from "./koelbel.ts";
import { axis, floors } from "./openings.ts";

// Paving, steps, low walls and furniture. Levels come from the door sills, the 2020 scan and the 2021 to 2026
// photographs. The layout of the west court is fitted by eye.

const plaza = -8.5;
const mid = -9.4;
const court = floors.rustandy - 0.02;
const two = floors.two;

interface Paved {
  outline: P2[];
  y: number | ((x: number, z: number) => number);
  /** Metres over which the ground outside runs back to its own level. */
  ease?: number;
}
const box = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const between = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));

/** Everything one can stand on, lowest first where two meet. */
const paved: Paved[] = [
  { outline: box(598, 612.7, 262.2, 276.4), y: court, ease: 1.6 },
  // The walk from the doors climbs west to the lawn path, and the passage falls gently east.
  { outline: box(587, 598, 266.5, 273.5), y: (x) => between(-8.95, court, (x - 587) / 11), ease: 2.5 },
  { outline: box(606, 652, 252, 263), y: (x) => between(-9.72, -10.35, (x - 606) / 46), ease: 1.5 },
  { outline: box(645.3, 652, 263, 278.4), y: (x) => between(court, -10.35, (x - 647) / 5), ease: 2.5 },
  { outline: box(598, 611.9, 278, 284.6), y: mid, ease: 1.2 },
  { outline: [[591, 286.4], [611.9, 286.4], [611.9, 304], [600.6, 304], [600.6, 337.4], [599.5, 337.4], [599.5, 350.6], [591, 350.6]], y: plaza, ease: 3.5 },
  { outline: box(591, 598.8, 350.6, 371), y: (_x, z) => between(plaza, -8.62, (z - 350.6) / 20), ease: 3 },
  { outline: box(603.4, 611.9, 293, 302), y: two, ease: 0.3 },
  { outline: [[599.7, 337.6], [615.5, 337.6], [615.5, 350.6], [601.9, 350.6], [601.9, 371], [599, 371], [599, 350.6], [599.7, 350.6]], y: (_x, z) => between(two - 0.02, -8.6, (z - 350.6) / 20), ease: 0.4 },
  { outline: box(axis - 5, axis + 5, 371.4, 381.4), y: two, ease: 0.6 },
  { outline: box(661.7, 664.4, 358.4, 361.6), y: -12.37, ease: 0.8 },
  { outline: box(648.3, 652.6, 340.2, 350), y: -12.38, ease: 1.5 },
];

interface Flight {
  outline: P2[];
  /** Treads run along this axis, from the high end to the low end. */
  axis: "x" | "z";
  from: number;
  to: number;
  high: number;
  low: number;
  count: number;
}
/** Every stair outdoors. `count` is the number of risers. */
const flights: Flight[] = [
  { outline: box(598.6, 605.6, 284.4, 286.5), axis: "z", from: 286.4, to: 284.4, high: plaza, low: mid, count: 6 },
  { outline: box(600.4, 604.4, 276.3, 278.1), axis: "z", from: 278, to: 276.3, high: mid, low: court, count: 4 },
  { outline: box(607.7, 611.5, 291.7, 293.1), axis: "z", from: 293, to: 291.7, high: two, low: plaza, count: 3 },
  { outline: box(598.2, 599.7, 345.3, 349), axis: "x", from: 599.7, to: 598.2, high: two - 0.02, low: plaza, count: 3 },
  { outline: box(axis - steps.half, axis + steps.half, steps.top - 0.02, steps.top + (steps.count - 1) * steps.tread), axis: "z", from: steps.top, to: steps.top + (steps.count - 1) * steps.tread, high: two, low: steps.foot, count: steps.count },
];

function inside(outline: P2[], x: number, z: number) {
  let odd = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, az] = outline[i];
    const [bx, bz] = outline[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
  }
  return odd;
}
function away(outline: P2[], x: number, z: number) {
  let best = Infinity;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, az] = outline[j];
    const [dx, dz] = [outline[i][0] - ax, outline[i][1] - az];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return best;
}
const level = (p: Paved, x: number, z: number) => (typeof p.y === "number" ? p.y : p.y(x, z));
const treadAt = (f: Flight, x: number, z: number) => {
  const t = ((f.axis === "x" ? x : z) - f.from) / (f.to - f.from);
  const n = Math.min(f.count - 1, Math.max(0, Math.floor(t * (f.count - 1)) + 1));
  return f.high - ((f.high - f.low) * n) / f.count;
};
/** Walls round soil: west, east, north and south edges, the top and the foot. */
const planters: [number, number, number, number, number, number][] = [
  [591.4, 600.2, 274.4, 278, -9.02, -10.4],
  [591.4, 598.4, 281.6, 286.4, -8.1, -9.9],
  [605.8, 611.7, 284.6, 286.6, -8.05, -9.8],
  [589, 597.6, 262.6, 266.1, -9.0, -10.4],
  [600.4, 611.75, 303.6, 336.8, -7.98, -8.9],
];
const near = (x: number, z: number) => x > 580 && x < 670 && z > 246 && z < 390;

/** Levels the ground just under the paving, and eases it back to the lawn round about. */
export const gradeLeeds = (base: Elevation): Elevation => (x, z) => {
  const own = base(x, z);
  if (!near(x, z)) return own;
  let y = own;
  let covered: number | undefined;
  for (const p of paved) if (inside(p.outline, x, z)) covered = Math.max(covered ?? -Infinity, level(p, x, z) - 0.14);
  // Steps and the sloped stones beside them sit on ground that is lower than every tread.
  for (const f of flights) if (inside(f.outline, x, z)) covered = f.low - 0.14;
  for (const [x0, x1, z0, z1, top] of planters) if (x > x0 && x < x1 && z > z0 && z < z1) covered = Math.min(covered ?? top, top - 0.6);
  if (covered !== undefined) return covered;
  let pull = 0;
  for (const p of paved) {
    const ease = p.ease ?? 2;
    const d = away(p.outline, x, z);
    if (d >= ease) continue;
    const t = 1 - d / ease;
    const w = t * t * (3 - 2 * t);
    if (w <= pull) continue;
    pull = w;
    y = own + (level(p, x, z) - 0.06 - own) * w;
  }
  return y;
};

/** The walker stands on the paving and on each tread. */
export const walkLeeds = (base: Elevation): Elevation => (x, z) => {
  const under = base(x, z);
  if (!near(x, z)) return under;
  let y = -Infinity;
  for (const p of paved) if (inside(p.outline, x, z)) y = Math.max(y, level(p, x, z));
  for (const f of flights) if (inside(f.outline, x, z)) y = treadAt(f, x, z);
  return y === -Infinity ? under : y;
};

export function buildGrounds(k: Kit, ground: Elevation) {
  const low: Ring[] = [];
  const high: Ring[] = [];
  const ring = (x0: number, x1: number, z0: number, z1: number): Ring => box(x0, x1, z0, z1).map(([x, z]) => ({ x, z }));
  const surface = walkLeeds(ground);

  paving(k);
  court_(k, low, ring);
  bed(k, low, ring);
  landing(k, low);
  yard(k, low, ring, ground);
  furniture(k, low, high, ring, surface);
  return { low, high };
}

function paving(k: Kit) {
  // The portico draws its own landing.
  paved.forEach((p, i) => {
    if (i === 9) return;
    k.floor("paving", p.outline, typeof p.y === "number" ? p.y : (x, z) => level(p, x, z));
    // A skirt hides the gap where the ground outside is lower.
    if (!k.fine) return;
    p.outline.forEach(([ax, az], n) => {
      const [bx, bz] = p.outline[(n + 1) % p.outline.length];
      const [ya, yb] = [level(p, ax, az), level(p, bx, bz)];
      const mx = (ax + bx) / 2;
      const mz = (az + bz) / 2;
      const l = Math.hypot(bx - ax, bz - az);
      const s = inside(p.outline, mx + ((bz - az) / l) * 0.02, mz - ((bx - ax) / l) * 0.02) ? -1 : 1;
      k.quad("cast", [ax, ya, az], [bx, yb, bz], [bx, yb - 0.45, bz], [ax, ya - 0.45, az], [((bz - az) / l) * s, 0, (-(bx - ax) / l) * s]);
    });
  });
  for (const f of flights.slice(0, 4)) {
    const [x0, z0] = f.outline[0];
    const [x1, z1] = f.outline[2];
    const rise = (f.high - f.low) / f.count;
    const tread = (f.to - f.from) / (f.count - 1);
    for (let i = 1; i < f.count; i++) {
      const [a, b] = [f.from + (i - 1) * tread, f.from + i * tread];
      const y = f.high - rise * i;
      const [l, h] = [Math.min(a, b), Math.max(a, b)];
      // A small nosing throws a line of shade on each riser.
      if (f.axis === "z") k.box("cast", x0, x1, f.low - 0.3, y, l, h, "d");
      else k.box("cast", l, h, f.low - 0.3, y, z0, z1, "d");
    }
  }
}

type RingOf = (x0: number, x1: number, z0: number, z1: number) => Ring;

/** A cast wall with a level top and small chamfers. */
function lowWall(k: Kit, x0: number, x1: number, z0: number, z1: number, top: number, foot: number) {
  k.box("cast", x0, x1, foot, top - 0.02, z0, z1, "du");
  const c = k.fine ? 0.02 : 0;
  k.box("cast", x0 + c, x1 - c, top - 0.02, top, z0 + c, z1 - c, "d");
  if (!k.fine) return;
  // Form joints.
  const long = x1 - x0 > z1 - z0;
  const [a, b] = long ? [x0, x1] : [z0, z1];
  for (let s = a + 2.4; s < b - 0.6; s += 2.4)
    if (long) k.box("mouth", s, s + 0.012, foot, top + 0.001, z0 - 0.002, z1 + 0.002, "d");
    else k.box("mouth", x0 - 0.002, x1 + 0.002, foot, top + 0.001, s, s + 0.012, "d");
}
/** Four walls round a planting bed, with soil inside. */
function planter(k: Kit, x0: number, x1: number, z0: number, z1: number, top: number, foot: number, low: Ring[], ring: RingOf, thick = 0.25) {
  lowWall(k, x0, x1, z0, z0 + thick, top, foot);
  lowWall(k, x0, x1, z1 - thick, z1, top, foot);
  lowWall(k, x0, x0 + thick, z0 + thick, z1 - thick, top, foot);
  lowWall(k, x1 - thick, x1, z0 + thick, z1 - thick, top, foot);
  k.floor("mulch", box(x0 + thick, x1 - thick, z0 + thick, z1 - thick), top - 0.09);
  low.push(ring(x0, x1, z0, z1));
}

/** The stepped court before the Rustandy doors. */
function court_(k: Kit, low: Ring[], ring: RingOf) {
  // Seat blocks in three tiers beside the lower stair.
  for (const [i, y] of [[0, court + 0.42], [1, mid + 0.02], [2, mid + 0.4]] as const) {
    const z = 276.35 + i * 0.75;
    k.box("cast", 604.6, 611.6, court - 0.4, y, z, z + 0.76, "d");
    if (k.fine) for (let x = 606.9; x < 611.4; x += 2.3) k.box("mouth", x, x + 0.012, y - 0.4, y + 0.001, z - 0.002, z + 0.76, "d");
  }
  low.push(ring(604.6, 611.6, 276.35, 278.6));
  // Planters step up with the stairs on the west side.
  for (const [x0, x1, z0, z1, top, foot] of planters.slice(0, 4)) planter(k, x0, x1, z0, z1, top, foot, low, ring);
  shrubs(k, 591.8, 599.8, 274.8, 277.6, -9.1, 9, 3);
  shrubs(k, 591.8, 598, 282, 286, -8.18, 10, 4);
  shrubs(k, 606.1, 611.4, 284.9, 286.3, -8.13, 7, 5);
  shrubs(k, 589.3, 597.3, 262.9, 265.8, -9.08, 11, 6);
  // Steel rails beside each flight.
  const down = (x: number, z0: number, y0: number, z1: number, y1: number) => {
    k.handrail([[x, y0, z0 + 0.35], [x, y0, z0], [x, y1, z1], [x, y1, z1 - 0.35]]);
  };
  for (const x of [598.8, 602.1, 605.4]) down(x, 286.4, plaza, 284.4, mid);
  for (const x of [600.55, 604.3]) down(x, 278, mid, 276.3, court);
  down(607.8, 293, two, 291.7, plaza);
  // Rail along the north side of the passage walk.
  const line: P3[] = [[587.4, -9.0, 262.2], [597.4, -9.55, 262.2], [606, -9.72, 260.4]];
  k.handrail(line, { mid: true });
  for (let i = 1; i < line.length; i++) low.push([{ x: line[i - 1][0], z: line[i - 1][2] }, { x: line[i][0], z: line[i][2] }, { x: line[i][0], z: line[i][2] + 0.06 }]);
  // The bench in the passage.
  k.box("cast", 640.5, 643.4, -10.6, -9.75, 262.3, 262.8, "d");
  low.push(ring(640.5, 643.4, 262.3, 262.8));
}

/** Small round shrubs built of many leaves. Guessed kinds, placed by eye. */
function shrubs(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, count: number, seed: number) {
  const random = dice(seed);
  if (!k.fine) return;
  for (let i = 0; i < count; i++) {
    const [x, z] = [x0 + (x1 - x0) * random(), z0 + (z1 - z0) * random()];
    const size = 0.2 + random() * 0.16;
    for (let n = 0; n < 150; n++) {
      const t = random() * Math.PI * 2;
      const lift = Math.asin(random());
      const c: P3 = [Math.sin(t) * Math.cos(lift), Math.sin(lift), Math.cos(t) * Math.cos(lift)];
      const r = size * (0.55 + random() * 0.5);
      const p: P3 = [x + c[0] * r, y + c[1] * r * 1.35, z + c[2] * r];
      const s = 0.022 + random() * 0.016;
      const u = random() * Math.PI * 2;
      const side: P3 = [Math.cos(u) * s, 0, Math.sin(u) * s];
      const tip: P3 = [p[0] + (c[0] * 1.4 - Math.sin(u)) * s, p[1] + s * 1.5, p[2] + (c[2] * 1.4 + Math.cos(u)) * s];
      k.tri("leaf", [p[0] - side[0], p[1], p[2] - side[2]], [p[0] + side[0], p[1], p[2] + side[2]], tip, [c[0], c[1] + 0.4, c[2]]);
    }
  }
}
/** Repeatable random numbers. */
function dice(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Clumps of blue grama: arching blades from one root. */
function clumps(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, gap: number, seed: number) {
  const random = dice(seed);
  for (let x = x0; x < x1; x += gap)
    for (let z = z0; z < z1; z += gap) {
      const [cx, cz] = [x + random() * gap * 0.8, z + random() * gap * 0.8];
      const tall = 0.34 + random() * 0.3;
      const blades = k.fine ? 13 : 3;
      for (let i = 0; i < blades; i++) {
        const t = random() * Math.PI * 2;
        const lean = 0.12 + random() * 0.3;
        const h = tall * (0.7 + random() * 0.4);
        const w = k.fine ? 0.016 : 0.09;
        const [sx, sz] = [Math.cos(t) * w, -Math.sin(t) * w];
        const [dx, dz] = [Math.sin(t) * lean, Math.cos(t) * lean];
        const root: P3 = [cx + dx * 0.15, y, cz + dz * 0.15];
        const bend: P3 = [cx + dx * 0.5, y + h * 0.75, cz + dz * 0.5];
        const mat = random() < 0.72 ? "straw" : "leaf";
        const up: P3 = [dx, 0.6, dz];
        if (k.fine) k.quad(mat, [root[0] - sx, root[1], root[2] - sz], [root[0] + sx, root[1], root[2] + sz], [bend[0] + sx, bend[1], bend[2] + sz], [bend[0] - sx, bend[1], bend[2] - sz], up);
        k.tri(mat, [bend[0] - sx, bend[1], bend[2] - sz], [bend[0] + sx, bend[1], bend[2] + sz], [cx + dx * 1.15, y + h, cz + dz * 1.15], up);
      }
    }
}

/** The grass bed along the wing and the long timber bench on its west side. */
function bed(k: Kit, low: Ring[], ring: RingOf) {
  const [x0, x1, z0, z1, top, foot] = planters[4];
  planter(k, x0, x1, z0, z1, top, foot, low, ring, 0.3);
  clumps(k, x0 + 0.5, x1 - 0.9, z0 + 0.5, z1 - 0.6, top - 0.09, 0.62, 11);
  shrubs(k, x1 - 1.3, x1 - 0.5, z0 + 0.8, z1 - 0.8, top - 0.09, 22, 12);
  // Bench: dark steel box, slatted seat and a leaning slatted back.
  const [b0, b1] = [308, 324];
  const y = plaza;
  k.box("frame", 599.05, 600.42, y, y + 0.38, b0, b1, "d");
  const back = (s: number, h: number): P3 => [600.1 + s * 0.42, y + 0.46 + h * 0.52, 0];
  for (let z = b0 - 0.02; z < b1; z += 0.115) {
    const w = 0.103;
    if (!k.fine) break;
    k.box("timber", 598.95, 600.1, y + 0.4, y + 0.45, z, z + w, "");
    const [p, q] = [back(0, 0), back(1, 1)];
    k.quad("timber", [p[0], p[1], z], [p[0], p[1], z + w], [q[0], q[1], z + w], [q[0], q[1], z], [-1, 0.6, 0]);
    k.quad("timber", [q[0], q[1], z], [q[0], q[1], z + w], [q[0] + 0.42, q[1], z + w], [q[0] + 0.42, q[1], z], [0, 1, 0]);
  }
  if (!k.fine) k.box("timber", 598.95, 600.1, y + 0.38, y + 0.45, b0, b1, "d");
  for (const face of [facing.N(b0), facing.S(b1)]) {
    k.sheet("frame", face, [[600.1, y], [600.94, y], [600.94, y + 0.97], [600.52, y + 0.97], [600.1, y + 0.44]]);
  }
  k.sheet("frame", facing.E(600.94), rect(b0, b1, y, y + 0.97));
  low.push(ring(598.95, 600.95, b0, b1));
}

/** The raised landing by the arched door, held by a low wall with the black rail on its face. */
function landing(k: Kit, low: Ring[]) {
  const top = two + 0.12;
  const wall = (x0: number, x1: number, z0: number, z1: number, h = top) => {
    lowWall(k, x0, x1, z0, z1, h, plaza - 0.4);
    low.push([{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]);
  };
  wall(599.4, 611.75, 337.35, 337.65);
  wall(599.4, 599.7, 337.65, 345.3);
  wall(599.4, 599.7, 349, 350.6);
  wall(598.75, 599.05, 350.6, 369, top - 0.04);
  k.rail([[611.6, two, 337.28], [599.33, two, 337.28], [599.33, two, 345.25]], { high: 1.0, post: 1.6, drop: 0.3 });
  k.rail([[599.33, two, 349.05], [599.33, two, 350.6]], { high: 1.0, post: 1.6, drop: 0.3 });
  k.rail([[598.68, two, 350.6], [598.68, two - 0.12, 369]], { high: 1.0, post: 1.6, drop: 0.3 });
}

/** The fenced service yard east of the link. */
function yard(k: Kit, low: Ring[], _ring: RingOf, ground: Elevation) {
  const fence = (ax: number, az: number, bx: number, bz: number) => {
    const long = Math.hypot(bx - ax, bz - az);
    const [ux, uz] = [(bx - ax) / long, (bz - az) / long];
    const y = (x: number, z: number) => ground(x, z);
    if (!k.fine) {
      const [ya, yb] = [y(ax, az), y(bx, bz)];
      k.bar("timber", [ax, ya + 1.1, az], [bx, yb + 1.1, bz], 0.06, 2);
    } else {
      for (let s = 0; s < long; s += 0.15) {
        const [x, z] = [ax + ux * s, az + uz * s];
        const h = y(x, z);
        k.bar("timber", [x, h + 0.08, z], [x, h + 2.12, z], 0.03 + Math.abs(ux) * 0.1, 0.03 + Math.abs(uz) * 0.1);
      }
      for (let s = 0; s <= long + 0.01; s += long / Math.round(long / 2.4)) {
        const [x, z] = [ax + ux * s, az + uz * s];
        k.box("steel", x - 0.04, x + 0.04, y(x, z) - 0.2, y(x, z) + 2.1, z - 0.04, z + 0.04, "d");
      }
      for (const h of [0.5, 1.7]) k.bar("steel", [ax, y(ax, az) + h, az], [bx, y(bx, bz) + h, bz], 0.05, 0.04);
    }
    low.push([{ x: ax, z: az }, { x: bx, z: bz }, { x: bx + uz * 0.12, z: bz + ux * 0.12 }, { x: ax + uz * 0.12, z: az + ux * 0.12 }]);
  };
  fence(653.6, 339.7, 662, 339.7);
  fence(662, 339.7, 662, 344.4);
  // Rail along the base of the east terrace.
  const at = (x: number, z: number): P3 => [x, ground(x, z), z];
  if (k.fine) k.handrail([at(664.6, 362), at(664.6, 366), at(664.6, 370)], { mid: true });
}

function furniture(k: Kit, low: Ring[], high: Ring[], ring: RingOf, surface: Elevation) {
  // Round steel tables and slatted chairs on the terrace.
  const tables: [number, number, number][] = [[596.6, 305.5, 4], [596.4, 311, 3], [596.7, 316.6, 4], [596.3, 327.6, 4], [597, 332.5, 3], [604.6, 340.8, 3], [607.2, 295.3, 3], [606.6, 299.4, 4]];
  tables.forEach(([x, z, seats], i) => {
    const y = surface(x, z);
    table(k, x, y, z);
    low.push(ring(x - 0.42, x + 0.42, z - 0.42, z + 0.42));
    for (let n = 0; n < seats; n++) {
      const t = i * 1.3 + (n * Math.PI * 2) / seats;
      chair(k, x + Math.sin(t) * 0.86, y, z + Math.cos(t) * 0.86, t);
    }
  });
  // Long timber tables near the canopy.
  for (const [x, z] of [[600.8, 289.6], [600.8, 294.4], [595, 291.8], [595, 297]] as const) {
    const y = surface(x, z);
    const [w, d] = [1.95, 0.42];
    if (k.fine) for (let s = 0; s < 7; s++) k.box("timber", x - w / 2, x + w / 2, y + 0.7, y + 0.74, z - d + s * 0.122, z - d + s * 0.122 + 0.11, "");
    else k.box("timber", x - w / 2, x + w / 2, y + 0.7, y + 0.74, z - d, z + d, "d");
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box("steel", x + sx * (w / 2 - 0.12) - 0.025, x + sx * (w / 2 - 0.12) + 0.025, y, y + 0.7, z + sz * (d - 0.07) - 0.025, z + sz * (d - 0.07) + 0.025, "ud");
    for (const s of [-0.5, 0.5]) for (const side of [-1, 1]) chair(k, x + s, y, z + side * 0.72, side > 0 ? 0 : Math.PI);
    low.push(ring(x - w / 2, x + w / 2, z - d, z + d));
  }
  // Black lit posts round the court.
  for (const [x, z] of [[599, 263.3], [606.2, 262.6], [599.2, 275.6], [596.4, 280], [604.9, 279.4], [606.9, 287.4], [592.2, 285.2], [592, 300], [592, 318], [592, 336], [588, 273.9]] as const) {
    const y = surface(x, z) - 0.05;
    k.box("iron", x - 0.09, x + 0.09, y, y + 0.94, z - 0.09, z + 0.09, "ud");
    k.box("lamp", x - 0.075, x + 0.075, y + 0.94, y + 1.0, z - 0.075, z + 0.075, "ud");
    k.box("iron", x - 0.09, x + 0.09, y + 1.0, y + 1.05, z - 0.09, z + 0.09, "");
    low.push(ring(x - 0.1, x + 0.1, z - 0.1, z + 0.1));
  }
  // Round bollards at the south drop-off.
  for (const [x, z] of [[624.55, 402.35], [630.02, 401.2], [615.4, 390.2], [642.6, 390.6], [650.4, 390.3], [622.1, 390]] as const) {
    const y = surface(x, z) - 0.05;
    k.turn("iron", x, z, [[0.1, y], [0.1, y + 0.05], [0.085, y + 0.06], [0.085, y + 0.98], [0.07, y + 1.02], [0, y + 1.03]], k.fine ? 16 : 6);
    low.push(ring(x - 0.09, x + 0.09, z - 0.09, z + 0.09));
  }
  // Strap benches on the south lawn.
  for (const [x, z] of [[614.6, 387.3], [625.2, 385.7], [644.3, 385.6]] as const) bench(k, low, ring, x, surface(x, z), z);
  // Area lights with flat heads.
  for (const [x, z, h, turn] of [[606.5, 279.2, 6.2, -1.57], [598.6, 280.9, 6.2, -1.57], [590.4, 262, 6.2, 2.4], [592.4, 339.4, 6.2, -1.57], [650.3, 389.4, 7.6, 0], [610.4, 389.2, 7.6, 0], [656.6, 268.4, 6.2, 1.57], [658.4, 300, 6.2, 1.57]] as const) {
    const y = surface(x, z);
    k.turn("cast", x, z, [[0.3, y - 0.3], [0.3, y + 0.12], [0.28, y + 0.14], [0, y + 0.14]], k.fine ? 18 : 6);
    k.box("iron", x - 0.065, x + 0.065, y + 0.14, y + h, z - 0.065, z + 0.065, "d");
    const [sx, sz] = [Math.sin(turn), Math.cos(turn)];
    k.bar("iron", [x, y + h - 0.05, z], [x + sx * 0.95, y + h - 0.02, z + sz * 0.95], 0.34, 0.07);
    k.bar("lamp", [x + sx * 0.35, y + h - 0.085, z + sz * 0.35], [x + sx * 0.88, y + h - 0.06, z + sz * 0.88], 0.24, 0.012);
    low.push(ring(x - 0.28, x + 0.28, z - 0.28, z + 0.28));
    high.push(ring(x - 0.07, x + 0.07, z - 0.07, z + 0.07));
  }
  // Bins by the doors.
  for (const [x, z] of [[611.4, 275.3], [610.7, 275.3], [633.9 + 0.75, 372.6], [646.4, 265.1], [610.6, 302.9]] as const) {
    const y = surface(x, z);
    k.turn("iron", x, z, [[0.24, y], [0.28, y + 0.05], [0.28, y + 0.8], [0.31, y + 0.83], [0.31, y + 0.88], [0.16, y + 0.93], [0.16, y + 0.86]], k.fine ? 18 : 6);
    if (k.fine) for (let i = 0; i < 18; i++) {
      const t = (i * Math.PI) / 9;
      k.bar("iron", [x + Math.sin(t) * 0.29, y + 0.06, z + Math.cos(t) * 0.29], [x + Math.sin(t) * 0.29, y + 0.8, z + Math.cos(t) * 0.29], 0.03, 0.02, false);
    }
    low.push(ring(x - 0.29, x + 0.29, z - 0.29, z + 0.29));
  }
  // Bicycle hoops by the east door.
  for (let i = 0; i < 7; i++) {
    const [x, z] = [648.6 + i * 0.85, 281];
    const y = Math.min(surface(x, z), surface(x, z + 0.8));
    const loop = Array.from({ length: 9 }, (_, n): P3 => [x, y + 0.6 + Math.sin((Math.PI * n) / 8) * 0.28, z + 0.4 - Math.cos((Math.PI * n) / 8) * 0.38]);
    k.rod("steel", [[x, y - 0.1, z + 0.02], ...loop, [x, y - 0.1, z + 0.78]], 0.024, k.fine ? 7 : 3);
    low.push(ring(x - 0.05, x + 0.05, z, z + 0.8));
  }
  // Plain posted signs, with nothing copied on them.
  for (const [x, z] of [[620.6, 389.2], [655, 389.6]] as const) {
    const y = surface(x, z);
    k.box("steel", x - 0.025, x + 0.025, y - 0.1, y + 2.5, z - 0.02, z + 0.02, "d");
    for (const h of [1.65, 2.1]) k.box("sign", x - 0.155, x + 0.155, y + h, y + h + 0.42, z + 0.02, z + 0.026, "");
    low.push(ring(x - 0.05, x + 0.05, z - 0.05, z + 0.05));
  }
}

function table(k: Kit, x: number, y: number, z: number) {
  k.turn("steel", x, z, [[0, y + 0.7], [0.5, y + 0.7], [0.53, y + 0.72], [0.53, y + 0.735], [0.5, y + 0.745], [0.48, y + 0.738], [0, y + 0.738]], k.fine ? 28 : 8);
  k.turn("steel", x, z, [[0.05, y + 0.1], [0.04, y + 0.4], [0.055, y + 0.7]], k.fine ? 12 : 4);
  for (let i = 0; i < 4; i++) {
    const t = (i * Math.PI) / 2 + 0.4;
    k.bar("steel", [x, y + 0.13, z], [x + Math.sin(t) * 0.42, y + 0.02, z + Math.cos(t) * 0.42], 0.05, 0.035);
  }
}
/** Slatted aluminium chair. `turn` points from the table to the chair back. */
function chair(k: Kit, x: number, y: number, z: number, turn: number) {
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  const at = (a: number, h: number, d: number): P3 => [x + c * a + s * d, y + h, z - s * a + c * d];
  const w = 0.22;
  if (!k.fine) {
    k.bar("steel", at(0, 0.44, -0.2), at(0, 0.44, 0.2), 0.42, 0.03);
    k.bar("steel", at(-w, 0.65, 0.24), at(w, 0.65, 0.24), 0.02, 0.35);
    return;
  }
  for (let i = 0; i < 8; i++) k.bar("steel", at(-w, 0.45, -0.2 + i * 0.056), at(w, 0.45, -0.2 + i * 0.056), 0.036, 0.012, false);
  for (let i = 0; i < 7; i++) k.bar("steel", at(-w, 0.54 + i * 0.05, 0.225 + i * 0.014), at(w, 0.54 + i * 0.05, 0.225 + i * 0.014), 0.012, 0.03, false);
  for (const e of [-1, 1]) {
    k.bar("steel", at(e * w, 0, 0.27), at(e * w, 0.45, 0.2), 0.026, 0.026, false);
    k.bar("steel", at(e * w, 0.45, 0.2), at(e * w, 0.88, 0.33), 0.026, 0.026);
    k.bar("steel", at(e * w, 0, -0.23), at(e * w, 0.45, -0.21), 0.026, 0.026, false);
    k.bar("steel", at(e * w, 0.445, -0.21), at(e * w, 0.445, 0.2), 0.026, 0.03);
  }
}
/** Steel strap bench, 1.8 m long, facing south. */
function bench(k: Kit, low: Ring[], ring: RingOf, x: number, y: number, z: number) {
  low.push(ring(x - 0.95, x + 0.95, z - 0.3, z + 0.3));
  if (!k.fine) {
    k.box("iron", x - 0.9, x + 0.9, y + 0.42, y + 0.46, z - 0.2, z + 0.26, "");
    k.box("iron", x - 0.9, x + 0.9, y + 0.46, y + 0.88, z - 0.25, z - 0.22, "");
    return;
  }
  for (let i = 0; i < 30; i++) {
    const a = x - 0.87 + i * 0.06;
    k.bar("iron", [a, y + 0.45, z - 0.17], [a, y + 0.88, z - 0.26], 0.036, 0.01);
    k.bar("iron", [a, y + 0.44, z - 0.17], [a, y + 0.44, z + 0.25], 0.036, 0.01);
  }
  k.rod("iron", [[x - 0.92, y + 0.89, z - 0.26], [x + 0.92, y + 0.89, z - 0.26]], 0.026, 7, true);
  k.rod("iron", [[x - 0.92, y + 0.43, z + 0.26], [x + 0.92, y + 0.43, z + 0.26]], 0.026, 7, true);
  for (const s of [-0.92, 0.92]) {
    k.bar("iron", [x + s, y - 0.05, z + 0.24], [x + s, y + 0.65, z + 0.24], 0.045);
    k.bar("iron", [x + s, y - 0.05, z - 0.2], [x + s, y + 0.9, z - 0.27], 0.045);
    k.bar("iron", [x + s, y + 0.65, z - 0.25], [x + s, y + 0.65, z + 0.28], 0.05, 0.035);
  }
}
