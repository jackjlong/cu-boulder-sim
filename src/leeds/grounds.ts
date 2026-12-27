import type { Elevation, Ring } from "../site.ts";
import { facing, unit, type Kit, type P2, type P3 } from "./kit.ts";
import { steps } from "./koelbel.ts";
import { axis, floors } from "./openings.ts";
import { arch, baseEast, lowWest } from "./wing.ts";

// Paving, steps, low walls and furniture. Levels come from the door sills, the 2020 scan and the 2021 to 2026
// photographs. The layout of the west court is fitted by eye.

const plaza = -8.5;
const mid = -9.4;
const court = floors.rustandy - 0.02;
const two = floors.two;
/** Just inside the lower west wall of the wing. */
const reach = lowWest + 0.1;

interface Paved {
  outline: P2[];
  y: number | ((x: number, z: number) => number);
  /** Where along x the slope changes. The floor is cut there. */
  bends?: number[];
  /** Metres over which the ground outside runs back to its own level. */
  ease?: number;
  mat?: string;
  /** Drawn elsewhere: here only for the ground and the walker. */
  drawn?: boolean;
}
const box = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const between = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));

/** A level that follows a list of positions and heights. */
const along = (list: P2[]) => (v: number) => {
  let i = 1;
  while (i < list.length - 1 && v > list[i][0]) i++;
  return between(list[i - 1][1], list[i][1], (v - list[i - 1][0]) / (list[i][0] - list[i - 1][0]));
};
const eastFall = along([[640, -10.05], [652, -10.35], [660, -10.92], [670, -11.65], [682, -12], [712, -12.2]]);
const landingFall = (x: number) => between(-8.48, two - 0.02, (x - 594.4) / 4.6);

/** The sunken plant court east of the wing. Floor and rim from the scan. */
const sunken = { x0: baseEast - 0.05, x1: 664, z0: 320.6, z1: 336, floor: -12.12, rim: -9.5 };

/** Everything one can stand on, lowest first where two meet. */
const paved: Paved[] = [
  { outline: box(598, 614.5, 262.2, 276.4), y: court, ease: 1.6 },
  // The walk from the doors climbs west to the lawn path, and the passage falls gently east.
  { outline: box(587, 598, 266.5, 273.5), y: (x) => between(-8.95, court, (x - 587) / 11), ease: 2.5 },
  { outline: box(606, 645.4, 252, 263), y: (x) => between(-9.72, -10.15, (x - 606) / 39), ease: 1.5 },
  // East side: the court before the doors, its ramp, and the walk that runs east past the playing field.
  { outline: [[657, 266.6], [657, 278.4], [645.3, 278.4], [645.3, 267.95]], y: court, ease: 0.8 },
  { outline: [[645.4, 257.9], [648.5, 258.5], [662, 258.8], [674, 258.7], [696, 259.7], [712, 260], [712, 262.3], [695, 262.9], [682, 263.1], [665.5, 266.2], [664.3, 269.6], [659.7, 268.7], [659.6, 264.1], [655.5, 263.5], [645.4, 263]], y: eastFall, bends: [652, 660, 670, 682], ease: 2.5 },
  { outline: [[665.5, 266.2], [677.2, 264], [677.2, 268.9], [664.3, 269.6]], y: (x) => eastFall(x) + 0.01, bends: [670], ease: 2, mat: "gravel" },
  { outline: [[645.4, 266], [660.2, 264.3], [660.2, 266.2], [657, 266.7], [645.4, 268]], y: (x) => between(court, -10.93, (x - 646.5) / 13.7) + 0.005, bends: [646.5], ease: 0.3 },
  { outline: box(598, reach, 278, 284.6), y: mid, ease: 1.2 },
  { outline: [[591, 286.4], [reach, 286.4], [reach, 294], [600.7, 294], [600.7, 304], [601.6, 304], [601.6, 338], [reach, 338], [reach, 339.6], [604.2, 341.7], [597.4, 347.3], [594.4, 349.7], [594.4, 350], [591, 350]], y: plaza, ease: 3.5 },
  // West canopy, with its way in between two beds.
  { outline: [[604.4, 294], [reach, 294], [reach, 303.62], [604.4, 303.62], [604.4, 299.7], [601.4, 299.7], [601.4, 297.5], [604.4, 297.5]], y: two, ease: 0.3 },
  // The landing by the arched door slopes west to the lawn walk.
  { outline: [[reach, 339.4], [reach, 338.6], [615.5, 338.6], [615.5, 350.5], [602, 350.5], [600, 352], [599, 352.1], [599, 345.97], [604.3, 341.6]], y: two - 0.02, ease: 0.8 },
  // The floor of the arched porch, drawn in wing.ts. It is flush with the lobby.
  { outline: box(arch.x - 0.1, arch.back, arch.north, arch.south), y: two, ease: 0.2, drawn: true },
  { outline: [[599, 352.1], [594.4, 352.6], [594.4, 349.8], [597.5, 347.2], [599, 345.97]], y: landingFall, ease: 0.8 },
  { outline: [[588.9, 350], [594.4, 350], [594.4, 356], [594.9, 366], [597.5, 374], [594.8, 375.4], [591.8, 367], [591, 356]], y: (_x, z) => between(-8.5, -8.42, (z - 350) / 24), ease: 2.5 },
  { outline: box(axis - 5, axis + 5, 371.4, 381.4), y: two, ease: 0.6, drawn: true },
  // The level way up to the porch from the west.
  { outline: [[627.4, 377.2], [627.6, 380.4], [623, 381.6], [619, 382.2], [615.6, 382], [611.8, 382.6], [608, 384], [603.6, 386.8], [601.4, 384.9], [606.4, 381.2], [609.9, 379.4], [613.5, 378.2], [617, 377.9], [622, 378]], y: along([[602, -8.76], [612, -8.55], [627, two - 0.01]]), bends: [612, 627], ease: 1.8 },
  { outline: box(661.7, 664.4, 358.4, 361.6), y: -12.37, ease: 2.2 },
  // The concrete apron of the service yard.
  { outline: [[648.3, 339.6], [baseEast, 339.6], [baseEast, 336.3], [657.4, 336.3], [657.6, 346.4], [661.8, 346.4], [661.8, 350.5], [648.3, 350.5]], y: (x) => between(-12.4, -12.85, (x - 648.3) / 4), bends: [652.3], ease: 2.5 },
  { outline: box(sunken.x0, sunken.x1 + 0.15, sunken.z0 - 0.15, sunken.z1 + 0.15), y: sunken.floor, ease: 0.05, mat: "cast" },
  // Planted strip between the east ramp and the passage.
  { outline: [[645.6, 263.1], [655.5, 263.6], [659.5, 264.1], [645.6, 265.7]], y: (x) => eastFall(x) + 0.05, bends: [652], ease: 0.2, mat: "mulch" },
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
  { outline: box(600.7, 601.45, 297.5, 299.7), axis: "x", from: 601.42, to: 600.7, high: two, low: plaza, count: 3 },
  { outline: box(656.95, 659.7, 266.75, 268.6), axis: "x", from: 657, to: 659.7, high: court, low: -10.92, count: 6 },
  { outline: box(axis - steps.half, axis + steps.half, steps.top - 0.02, steps.top + (steps.count - 1) * steps.tread), axis: "z", from: steps.top, to: steps.top + (steps.count - 1) * steps.tread, high: two, low: steps.foot, count: steps.count },
];

/** Bare ground that meets the lowest of the south steps. */
const southFoot: Paved = { outline: box(axis - steps.half, axis + steps.half, steps.top + (steps.count - 1) * steps.tread, 385.6), y: steps.foot + 0.04, ease: 2.5 };

/** Boxes round the outlines, since most points are far from most of them. */
const boxes = new WeakMap<P2[], [number, number, number, number]>();
function reaches(outline: P2[], x: number, z: number, by = 0) {
  let b = boxes.get(outline);
  if (!b) {
    const [xs, zs] = [outline.map((p) => p[0]), outline.map((p) => p[1])];
    boxes.set(outline, (b = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]));
  }
  return x >= b[0] - by && x <= b[1] + by && z >= b[2] - by && z <= b[3] + by;
}
function inside(outline: P2[], x: number, z: number) {
  if (!reaches(outline, x, z)) return false;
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
  [605.8, reach, 284.6, 286.6, -8.05, -9.8],
  [589, 597.6, 262.6, 266.1, -9.0, -10.4],
  [611.9, 617.1, 278.5, 282, -9.35, -10.6],
  [600.7, 604.4, 293.85, 297.5, -7.98, -8.9],
  [600.7, 604.4, 299.7, 303.65, -7.98, -8.9],
  [601.4, reach, 303.6, 337.9, -7.98, -8.9],
];
const grassBed = planters[7];

/** Outlines of everything laid or built on the ground here, for painting what lies round it. */
export const laid = {
  paving: [...paved.filter(({ mat }) => mat !== "mulch"), ...flights].map(({ outline }) => outline),
  soil: [...planters.map(([x0, x1, z0, z1]) => box(x0, x1, z0, z1)), ...paved.filter(({ mat }) => mat === "mulch").map(({ outline }) => outline)],
};
/** The middle of the walls round the plant court, where the ground drops all at once. */
export const drop = { x: sunken.x1 + 0.15, north: sunken.z0 - 0.15, south: sunken.z1 + 0.15 };
const near = (x: number, z: number) => x > 580 && x < 716 && z > 246 && z < 392;

/** Levels the ground just under the paving, and eases it back to the lawn round about. */
export const gradeLeeds = (base: Elevation): Elevation => (x, z) => {
  let own = base(x, z);
  if (!near(x, z)) return own;
  // The scan's ground runs on under the bank round the plant court. The surface scan shows the bank up to the wall.
  if (x > sunken.x1 && x < 670.5 && z > sunken.z0 - 0.4 && z < sunken.z1 + 0.2) own = Math.max(own, between(sunken.rim - 0.12, -9.85, (x - sunken.x1) / 6.5));
  // The wall south of that bank holds it up to its own line. The yard begins right behind.
  if (x > sunken.x1 && x < 681.6 && z > sunken.z1 + 0.15 && z < 338) own = Math.min(own, base(x, 338));
  let y = own;
  let covered: number | undefined;
  // The ground is a coarse net, so close to an edge it stays under the lower side as well.
  if (paved.some((p) => inside(p.outline, x, z)))
    for (const p of paved) if (inside(p.outline, x, z) || (reaches(p.outline, x, z, 0.75) && away(p.outline, x, z) < 0.75)) covered = Math.min(covered ?? Infinity, level(p, x, z) - 0.14);
  // Steps and the sloped stones beside them sit on ground that is lower than every tread.
  for (const f of flights) if (inside(f.outline, x, z)) covered = f.low - 0.14;
  for (const [x0, x1, z0, z1, , foot] of planters) if (x > x0 && x < x1 && z > z0 && z < z1) covered = Math.min(covered ?? foot, foot);
  if (covered !== undefined) return covered;
  let pull = 0;
  for (const p of [...paved, southFoot]) {
    const ease = p.ease ?? 2;
    if (!reaches(p.outline, x, z, ease)) continue;
    const d = p === southFoot && inside(p.outline, x, z) ? 0 : away(p.outline, x, z);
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

/** The part of an outline between two lines of x. */
function strip(outline: P2[], from: number, to: number) {
  const cut = (list: P2[], at: number, s: 1 | -1) =>
    list.flatMap((p, i): P2[] => {
      const q = list[(i + 1) % list.length];
      const [a, b] = [(p[0] - at) * s, (q[0] - at) * s];
      const cross: P2[] = a * b < 0 ? [[at, p[1] + ((q[1] - p[1]) * a) / (a - b)]] : [];
      return a >= 0 ? [p, ...cross] : cross;
    });
  return cut(cut(outline, from, 1), to, -1);
}

function paving(k: Kit) {
  paved.forEach((p) => {
    if (p.drawn) return;
    const edges = [-Infinity, ...(p.bends ?? []), Infinity];
    for (let i = 1; i < edges.length; i++) {
      const part = edges.length > 2 ? strip(p.outline, Math.max(500, edges[i - 1]), Math.min(800, edges[i])) : p.outline;
      if (part.length > 2) k.floor(p.mat ?? "paving", part, typeof p.y === "number" ? p.y : (x, z) => level(p, x, z));
    }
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
      const down = Math.sign(tread);
      if (!k.fine) {
        if (f.axis === "z") k.box("cast", x0, x1, f.low - 0.3, y, l, h, "d");
        else k.box("cast", l, h, f.low - 0.3, y, z0, z1, "d");
      } else if (f.axis === "z") {
        k.box("cast", x0 + 0.01, x1 - 0.01, f.low - 0.3, y - 0.05, l - 0.03 * down, h - 0.03 * down, "du");
        k.box("cast", x0, x1, y - 0.05, y, l - (down > 0 ? 0.03 : 0), h + (down > 0 ? 0 : 0.03), "");
      } else {
        k.box("cast", l - 0.03 * down, h - 0.03 * down, f.low - 0.3, y - 0.05, z0 + 0.01, z1 - 0.01, "du");
        k.box("cast", l - (down > 0 ? 0.03 : 0), h + (down > 0 ? 0 : 0.03), y - 0.05, y, z0, z1, "");
      }
    }
  }
}

/** A cast wall along any line, clockwise from above, thickness to the left. */
function wallLine(k: Kit, low: Ring[], line: P2[], top: number, foot: number, thick = 0.25) {
  k.run("cast", line, [[0, foot], [thick, foot], [thick, top - 0.02], [thick - 0.02, top], [0.02, top], [0, top - 0.02], [0, foot]]);
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1], line[i]];
    const l = Math.hypot(bx - ax, bz - az);
    const [ox, oz] = [((bz - az) / l) * thick, (-(bx - ax) / l) * thick];
    low.push([{ x: ax, z: az }, { x: bx, z: bz }, { x: bx + ox, z: bz + oz }, { x: ax + ox, z: az + oz }]);
  }
}
/** The same with a top that falls along the way. */
function slantWall(k: Kit, low: Ring[], [ax, az]: P2, [bx, bz]: P2, ya: number, yb: number, foot: number, thick: number) {
  const l = Math.hypot(bx - ax, bz - az);
  const n: P2 = [(bz - az) / l, -(bx - ax) / l];
  const at = (t: number, d: number, y: number): P3 => [ax + (bx - ax) * t + n[0] * d, y, az + (bz - az) * t + n[1] * d];
  k.quad("cast", at(0, 0, foot), at(1, 0, foot), at(1, 0, yb), at(0, 0, ya), [-n[0], 0, -n[1]]);
  k.quad("cast", at(0, thick, foot), at(1, thick, foot), at(1, thick, yb), at(0, thick, ya), [n[0], 0, n[1]]);
  k.quad("cast", at(0, 0, ya), at(1, 0, yb), at(1, thick, yb), at(0, thick, ya), [0, 1, 0]);
  k.quad("cast", at(0, 0, foot), at(0, thick, foot), at(0, thick, ya), at(0, 0, ya), [ax - bx, 0, az - bz]);
  k.quad("cast", at(1, 0, foot), at(1, thick, foot), at(1, thick, yb), at(1, 0, yb), [bx - ax, 0, bz - az]);
  low.push([at(0, 0, 0), at(1, 0, 0), at(1, thick, 0), at(0, thick, 0)].map(([x, , z]) => ({ x, z })));
}
type RingOf = (x0: number, x1: number, z0: number, z1: number) => Ring;

/** A cast wall with a level top and small chamfers. */
function lowWall(k: Kit, x0: number, x1: number, z0: number, z1: number, top: number, foot: number) {
  k.box("cast", x0, x1, foot, top - 0.02, z0, z1, "d");
  const c = k.fine ? 0.02 : 0;
  k.box("cast", x0 + c, x1 - c, top - 0.02, top, z0 + c, z1 - c, "d");
  if (!k.fine) return;
  // Form joints.
  const long = x1 - x0 > z1 - z0;
  const [a, b] = long ? [x0, x1] : [z0, z1];
  for (let s = a + 2.4; s < b - 0.6; s += 2.4)
    if (long) k.box("joint", s, s + 0.008, foot, top + 0.001, z0 - 0.001, z1 + 0.001, "d");
    else k.box("joint", x0 - 0.001, x1 + 0.001, foot, top + 0.001, s, s + 0.008, "d");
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
    if (k.fine) for (let x = 606.9; x < 611.4; x += 2.3) k.box("joint", x, x + 0.008, y - 0.4, y + 0.001, z - 0.001, z + 0.76, "d");
  }
  low.push(ring(604.6, 611.6, 276.35, 278.6));
  // Planters step up with the stairs on the west side.
  for (const [x0, x1, z0, z1, top, foot] of planters.slice(0, 7)) planter(k, x0, x1, z0, z1, top, foot, low, ring);
  shrubs(k, 591.8, 599.8, 274.8, 277.6, -9.1, 9, 3);
  shrubs(k, 591.8, 598, 282, 286, -8.18, 10, 4);
  shrubs(k, 606.1, 611.4, 284.9, 286.3, -8.13, 7, 5);
  shrubs(k, 589.3, 597.3, 262.9, 265.8, -9.08, 11, 6);
  shrubs(k, 612.3, 616.7, 278.9, 281.6, -9.43, 7, 7);
  shrubs(k, 601.1, 604, 294.2, 297.1, -8.06, 9, 8);
  shrubs(k, 601.1, 604, 300, 303.3, -8.06, 9, 9);
  // The high wall along the north side of the canopy.
  lowWall(k, 599.2, reach, 293.6, 293.86, -7.64, plaza - 0.4);
  low.push(ring(599.2, reach, 293.6, 293.86));
  // Steel rails beside each flight.
  const down = (x: number, z0: number, y0: number, z1: number, y1: number) => {
    k.handrail([[x, y0, z0 + 0.35], [x, y0, z0], [x, y1, z1], [x, y1, z1 - 0.35]]);
  };
  for (const x of [598.8, 602.1, 605.4]) down(x, 286.4, plaza, 284.4, mid);
  for (const x of [600.55, 604.3]) down(x, 278, mid, 276.3, court);
  // Rail along the north side of the passage walk.
  const line: P3[] = [[587.4, -9.0, 262.2], [597.4, -9.55, 262.2], [606, -9.72, 260.4]];
  k.handrail(line, { mid: true });
  for (let i = 1; i < line.length; i++) low.push([{ x: line[i - 1][0], z: line[i - 1][2] }, { x: line[i][0], z: line[i][2] }, { x: line[i][0], z: line[i][2] + 0.06 }]);
  // The bench in the passage.
  k.box("cast", 640.5, 643.4, -10.6, -9.7, 262.3, 262.8, "d");
  low.push(ring(640.5, 643.4, 262.3, 262.8));
  eastCourt(k, low);
}

/** Walls, rails, bed and bicycle racks east of the doors, traced from the aerial. */
function eastCourt(k: Kit, low: Ring[]) {
  // Between the court and its ramp, then down the outside of the ramp.
  wallLine(k, low, [[656.9, 266.55], [646.6, 267.75]], court + 0.12, -11.4, 0.22);
  const outer: P2[] = [[660, 264.1], [646, 265.75]];
  const y = (x: number) => between(court, -10.93, (x - 646.5) / 13.7);
  slantWall(k, low, outer[0], outer[1], y(outer[0][0]) + 0.2, y(outer[1][0]) + 0.2, -11.6, 0.22);
  k.handrail([[646.8, y(646.8), 267.55], [656.8, y(656.8), 266.45], [659.6, y(659.6), 266.1]], { mid: true });
  k.handrail([[656.7, court, 268.75], [657, court, 268.75], [659.7, -10.92, 268.75], [660, -10.92, 268.75]]);
  // The edge of the court above the slope to the field.
  wallLine(k, low, [[657, 268.9], [657.2, 268.9], [657.2, 278.4], [646, 278.4]].reverse() as P2[], court + 0.45, -11.6, 0.3);
  // Shrubs between the ramp and the passage.
  const random = dice(21);
  for (let i = 0; i < 9; i++) {
    const x = 646.4 + i * 1.15;
    const z = 263.35 + (264.95 - (x - 645.6) * 0.115 - 263.35) * (0.3 + random() * 0.55);
    shrubs(k, x, x + 0.05, z, z + 0.05, eastFall(x) + 0.05, 1, 40 + i);
  }
  // Four black racks on the gravel.
  for (const x of [666.9, 669.6, 672.3, 675]) {
    const g = eastFall(x);
    const [z0, z1] = [265.6, 268.6];
    for (const h of [0.42, 0.95]) k.bar("iron", [x + (h - 0.4) * 0.6, g + h, z0], [x + (h - 0.4) * 0.6, g + h, z1], 0.05, 0.05);
    for (const z of [z0 + 0.3, z1 - 0.3]) k.rod("iron", [[x - 0.35, g, z], [x - 0.02, g + 0.42, z], [x + 0.33, g + 0.95, z], [x + 0.75, g + 1.0, z]], 0.03, k.fine ? 7 : 3);
    if (k.fine) for (let z = z0; z <= z1; z += 0.2) k.bar("iron", [x + 0.01, g + 0.42, z], [x + 0.33, g + 0.95, z], 0.018, 0.018, false);
    low.push([{ x: x - 0.35, z: z0 }, { x: x + 0.75, z: z0 }, { x: x + 0.75, z: z1 }, { x: x - 0.35, z: z1 }]);
  }
}

/** Small round shrubs built of many leaves. Guessed kinds, placed by eye. */
function shrubs(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, count: number, seed: number) {
  const random = dice(seed);
  if (!k.fine) return;
  for (let i = 0; i < count; i++) {
    const [x, z] = [x0 + (x1 - x0) * random(), z0 + (z1 - z0) * random()];
    const size = 0.2 + random() * 0.16;
    // A dark heart keeps the soil from showing through.
    for (let j = 0; j < 2; j++)
      for (let n = 0; n < 7; n++) {
        const p = (m: number, h: number): P3 => {
          const [t, v] = [((n + m) * Math.PI * 2) / 7, ((j + h) * Math.PI) / 4];
          return [x + Math.sin(t) * Math.cos(v) * size * 0.55, y + Math.sin(v) * size * 0.8, z + Math.cos(t) * Math.cos(v) * size * 0.55];
        };
        const out = (v: P3): P3 => unit([v[0] - x, v[1] - y + 0.1, v[2] - z]);
        const corners: [P3, P3, P3, P3] = [p(0, 0), p(1, 0), p(1, 1), p(0, 1)];
        k.soft("shade", corners, corners.map(out) as [P3, P3, P3, P3]);
      }
    for (let n = 0; n < 210; n++) {
      const t = random() * Math.PI * 2;
      const lift = Math.asin(random());
      const c: P3 = [Math.sin(t) * Math.cos(lift), Math.sin(lift), Math.cos(t) * Math.cos(lift)];
      const r = size * (0.45 + random() * 0.6);
      const p: P3 = [x + c[0] * r, y + c[1] * r * 1.35, z + c[2] * r];
      const s = 0.018 + random() * 0.014;
      const u = random() * Math.PI * 2;
      const side: P3 = [Math.cos(u) * s, (random() - 0.5) * s, Math.sin(u) * s];
      const tip: P3 = [p[0] + (c[0] * 1.6 - Math.sin(u)) * s, p[1] + s * 2, p[2] + (c[2] * 1.6 + Math.cos(u)) * s];
      k.blade("leaf", [p[0] - side[0], p[1] - side[1], p[2] - side[2]], [p[0] + side[0], p[1] + side[1], p[2] + side[2]], tip, [c[0], c[1] + 0.5, c[2]]);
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
/** Bunch grass: low soft cushions that run into each other, covered in fine blades that hang outward. */
function clumps(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, seed: number, height: (z: number) => number) {
  const random = dice(seed);
  // One cushion for each cell of a loose grid.
  const gap = 0.86;
  const [nx, nz] = [Math.ceil((x1 - x0) / gap), Math.ceil((z1 - z0) / gap)];
  const cushions = Array.from({ length: nx * nz }, (_, n) => ({
    x: x0 + ((n % nx) + 0.5 + (random() - 0.5) * 0.7) * gap,
    z: z0 + (Math.floor(n / nx) + 0.5 + (random() - 0.5) * 0.7) * gap,
    r: gap * (0.8 + random() * 0.35),
    tall: 0.62 + random() * 0.38,
    hue: random(),
  }));
  const top = (x: number, z: number) => {
    const [i, j] = [Math.floor((x - x0) / gap), Math.floor((z - z0) / gap)];
    let [best, own] = [0.06, cushions[0]];
    for (let a = Math.max(0, i - 1); a <= Math.min(nx - 1, i + 1); a++)
      for (let b = Math.max(0, j - 1); b <= Math.min(nz - 1, j + 1); b++) {
        const c = cushions[b * nx + a];
        const d = ((x - c.x) ** 2 + (z - c.z) ** 2) / (c.r * c.r);
        const h = d < 1 ? c.tall * (1 - d) ** 0.62 : 0;
        if (h > best) [best, own] = [h, c];
      }
    // The bed falls to the soil at its edges, inside the walls.
    const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z);
    return { h: best * height(z) * 0.86 * Math.sqrt(between(0.1, 1, edge / 0.3)), own };
  };
  const step = k.fine ? 0.24 : 1.1;
  const [cx, cz] = [Math.round((x1 - x0) / step), Math.round((z1 - z0) / step)];
  const at = (i: number, j: number): P3 => {
    const [x, z] = [x0 + ((x1 - x0) * i) / cx, z0 + ((z1 - z0) * j) / cz];
    return [x, y - 0.02 + top(x, z).h * (k.fine ? 1 : 1.25), z];
  };
  const lean = (x: number, z: number): P3 => {
    const d = 0.1;
    return unit([top(x - d, z).h - top(x + d, z).h, 2 * d, top(x, z - d).h - top(x, z + d).h]);
  };
  const net = Array.from({ length: cx + 1 }, (_, i) => Array.from({ length: cz + 1 }, (_, j) => at(i, j)));
  const normals = net.map((row) => row.map((p) => lean(p[0], p[2])));
  for (let i = 0; i < cx; i++)
    for (let j = 0; j < cz; j++) {
      const corners = (list: P3[][]): [P3, P3, P3, P3] => [list[i][j], list[i + 1][j], list[i + 1][j + 1], list[i][j + 1]];
      const [px, , pz] = net[i][j];
      const deep = k.fine && Math.min(px - x0, x1 - px, pz - z0, z1 - pz) > 0.4 && net[i][j][1] + net[i + 1][j + 1][1] < 2 * y + height(net[i][j][2]) * 0.55;
      k.soft(k.fine ? (deep ? "hollow" : "thatch") : (i * 7 + j * 3) % 5 ? "straw" : "husk", corners(net), corners(normals));
    }
  if (!k.fine) return;
  // Thickest along the west side, where people sit and walk.
  const blades = Math.round((x1 - x0) * (z1 - z0) * 265);
  for (let i = 0; i < blades; i++) {
    const x = x0 + 0.04 + (x1 - x0 - 0.08) * random() ** 1.35;
    const z = z0 + 0.04 + (z1 - z0 - 0.08) * random();
    const { h, own } = top(x, z);
    const n = lean(x, z);
    const long = Math.min(0.34, height(z) * (0.46 + random() * 0.32));
    const t = random() * Math.PI * 2;
    // Outward and down the cushion, a little with the wind, a little anyhow.
    const way = unit([n[0] * 1.5 + 0.25 + Math.sin(t) * 0.5, 0.62 + random() * 0.4, n[2] * 1.5 - 0.15 + Math.cos(t) * 0.5]);
    const side = unit([way[2], 0, -way[0]]);
    const w = 0.0055 + random() * 0.0045;
    const foot: P3 = [x, y + h - 0.05, z];
    // Blades stay behind the coping.
    const tip = way.map((v, c) => foot[c] + v * long) as P3;
    tip[0] = Math.max(x0 - 0.12, tip[0]);
    tip[2] = Math.min(z1 + 0.12, Math.max(z0 - 0.12, tip[2]));
    const pick = own.hue * 0.55 + random() * 0.45;
    const mat = h < height(z) * 0.3 && random() < 0.3 ? "leaf" : pick < 0.42 ? "straw" : pick < 0.72 ? "husk" : "amber";
    k.blade(mat, [foot[0] - side[0] * w, foot[1], foot[2] - side[2] * w], [foot[0] + side[0] * w, foot[1], foot[2] + side[2] * w], tip, [n[0] * 0.8 + way[0] * 0.3, 1, n[2] * 0.8 + way[2] * 0.3]);
  }
}

/** The grass bed along the wing and the long timber bench on its west side. */
function bed(k: Kit, low: Ring[], ring: RingOf) {
  const [x0, x1, z0, z1, top, foot] = grassBed;
  planter(k, x0, x1, z0, z1, top, foot, low, ring, 0.3);
  // Tall by the canopy and knee high toward the south, as in the photographs.
  clumps(k, x0 + 0.34, x1 - 1.6, z0 + 0.34, z1 - 0.34, top - 0.09, 11, (z) => between(0.78, 0.42, (z - 310) / 14));
  shrubs(k, x1 - 1.3, x1 - 0.5, z0 + 0.8, z1 - 0.8, top - 0.09, 22, 12);
  // Bench: a charcoal steel box, a boarded seat and a leaning boarded back that is cut down at each end.
  const [b0, b1] = [309, 326.9];
  const y = plaza;
  k.box("charcoal", 599.95, 601.84, y, y + 0.39, b0, b1, "d");
  const tallness = (z: number) => between(0.3, 1, Math.min(z - b0, b1 - z) / 1.15);
  const back = (z: number, d = 0): P3 => [601 + tallness(z) * 0.36 + d, y + 0.46 + tallness(z) * 0.52, z];
  const wide = k.fine ? 0.14 : (b1 - b0) / 8;
  const count = Math.round((b1 - b0) / wide);
  // Weathered boards, no two neighbors quite alike, over a dark frame that shows in the joints.
  const random = dice(77);
  const tone = (list: string[]) => list[Math.floor(random() * list.length)];
  for (let i = 0; i < count; i++) {
    const [p, q] = [b0 + i * wide, b0 + (i + 1) * wide - (k.fine ? 0.006 : 0)];
    k.box(k.fine ? tone(["timber", "walnut", "walnut", "umber"]) : "walnut", 599.85, 601.02, y + 0.4, y + 0.455, p, q, "");
    const face = k.fine ? tone(["board", "board", "plank", "ash"]) : "board";
    if (k.fine) {
      const under = (v: P3): P3 => [v[0] + 0.012, v[1] - 0.012, v[2]];
      const [e, f] = [p, Math.min(q + 0.03, b1)];
      k.quad("mouth", under([601, y + 0.455, e]), under([601, y + 0.455, f]), under(back(f)), under(back(e)), [-1, 0.6, 0]);
      k.quad("mouth", under(back(e)), under(back(f)), under(back(f, 0.345)), under(back(e, 0.345)), [0, 1, 0]);
    }
    k.quad(face, [601, y + 0.455, p], [601, y + 0.455, q], back(q), back(p), [-1, 0.6, 0]);
    k.quad(face, back(p), back(q), back(q, 0.36), back(p, 0.36), [0, 1, 0]);
    k.quad("charcoal", back(p, 0.36), back(q, 0.36), [601.84, y, q], [601.84, y, p], [1, 0, 0]);
  }
  for (const [face, z] of [[facing.N(b0), b0], [facing.S(b1), b1]] as const) k.sheet("charcoal", face, [[601, y + 0.39], [601.84, y + 0.39], [back(z, 0.36)[0], back(z)[1]], [back(z)[0], back(z)[1]]]);
  low.push(ring(599.85, 601.85, b0, b1));
}

/** The raised landing by the arched door. A low wall holds it, with the black rail on the terrace side. */
function landing(k: Kit, low: Ring[]) {
  const line: P2[] = [[594.4, 349.75], [597.5, 347.15], [604.2, 341.6], [reach, 339.35]];
  wallLine(k, low, line, two + 0.1, plaza - 0.4, 0.28);
  // The rail stands on brackets just off the face of the wall.
  const rail = line.map(([x, z], i): P3 => {
    const [p, q] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [x + ((q[1] - p[1]) / l) * 0.34, two, z - ((q[0] - p[0]) / l) * 0.34];
  });
  k.rail(rail, { high: 1.0, post: 1.6, drop: 0.3 });
  // The rail on the north side of the way up to the porch.
  const way: P2[] = [[602.9, 384.2], [606.5, 381.35], [609.9, 379.55], [613.5, 378.35], [617, 378.05]];
  const high = walkLeeds(() => -8.6);
  k.rail(way.map(([x, z]): P3 => [x, high(x + 0.3, z + 0.5), z]), { high: 0.98, post: 1.7, drop: 0 });
  for (let i = 1; i < way.length; i++) low.push([{ x: way[i - 1][0], z: way[i - 1][1] }, { x: way[i][0], z: way[i][1] }, { x: way[i][0], z: way[i][1] - 0.06 }]);
}

/** The fenced service yard east of the link. */
function yard(k: Kit, low: Ring[], ring: RingOf, ground: Elevation) {
  // The board fence along the field and its short return, traced from the aerial. The boards face the field.
  const fence = (ax: number, az: number, bx: number, bz: number) => {
    const long = Math.hypot(bx - ax, bz - az);
    const [ux, uz] = [(bx - ax) / long, (bz - az) / long];
    const y = (x: number, z: number) => ground(x, z);
    if (!k.fine) k.bar("cedar", [ax, y(ax, az) + 0.9, az], [bx, y(bx, bz) + 0.9, bz], 0.06, 1.8);
    else {
      for (let s = 0; s < long; s += 0.15) {
        const [x, z] = [ax + ux * s, az + uz * s];
        const h = y(x, z);
        k.bar("cedar", [x, h + 0.04, z], [x, h + 1.82, z], 0.025 + Math.abs(ux) * 0.12, 0.025 + Math.abs(uz) * 0.12);
      }
      for (let s = 0; s <= long + 0.01; s += long / Math.round(long / 2.4)) {
        const [x, z] = [ax + ux * s + uz * 0.07, az + uz * s - ux * 0.07];
        k.box("cedar", x - 0.05, x + 0.05, y(x, z) - 0.2, y(x, z) + 1.86, z - 0.05, z + 0.05, "d");
      }
    }
    low.push([{ x: ax, z: az }, { x: bx, z: bz }, { x: bx + uz * 0.12, z: bz + ux * 0.12 }, { x: ax + uz * 0.12, z: az + ux * 0.12 }]);
  };
  fence(681.7, 335.3, 681.4, 352.2);
  fence(681.4, 352.2, 674.3, 351.7);
  plantCourt(k, low, ring);
  // Rail along the base of the east terrace.
  const at = (x: number, z: number): P3 => [x, ground(x, z), z];
  if (k.fine) k.handrail([at(664.6, 362), at(664.6, 366), at(664.6, 370)], { mid: true });
}

/** The sunken court for the cooling plant, open to the sky beside the base of the wing. */
function plantCourt(k: Kit, low: Ring[], ring: RingOf) {
  const { x0, x1, z0, z1, floor, rim } = sunken;
  const t = 0.3;
  lowWall(k, x0, x1 + t, z0 - t, z0, rim, floor - 0.6);
  lowWall(k, x1, x1 + t, z0, z1, rim, floor - 0.6);
  lowWall(k, x0, x1 + t, z1, z1 + t, rim, -13.6);
  // The bank beside the yard is held by a wall that falls with it.
  slantWall(k, low, [681.4, z1 + t], [x1 + t, z1 + t], -11.1, rim, -13.4, t);
  k.handrail([[x0 + 0.1, rim, z0 - 0.15], [x1 + 0.15, rim, z0 - 0.15], [x1 + 0.15, rim, z1 + 0.15], [x0 + 0.1, rim, z1 + 0.15]], { high: 1.05, mid: true });
  low.push(ring(x0, x1 + t, z0 - t, z1 + t));
  // Two cooling units and a transformer, sized by the scan.
  for (const [a, b, c, d, h] of [[660.9, 663.3, 328.7, 331.2, 2.1], [660.9, 663.3, 331.9, 335.1, 2.1], [654, 657.8, 332.2, 335, 2.3]] as const) {
    k.box("plant", a, b, floor + 0.12, floor + h, c, d, "d");
    k.box("cast", a - 0.1, b + 0.1, floor, floor + 0.12, c - 0.1, d + 0.1, "d");
    if (!k.fine) continue;
    for (let y = floor + 0.5; y < floor + h - 0.35; y += 0.11) {
      k.box("louvre", a - 0.012, b + 0.012, y, y + 0.06, c + 0.15, d - 0.15, "ud");
      k.box("louvre", a + 0.15, b - 0.15, y, y + 0.06, c - 0.012, d + 0.012, "ud");
    }
    for (const z of [c + (d - c) * 0.28, c + (d - c) * 0.72]) k.turn("louvre", (a + b) / 2, z, [[0.55, floor + h], [0.55, floor + h + 0.12], [0.5, floor + h + 0.12], [0.48, floor + h + 0.03], [0, floor + h + 0.03]], 18);
  }
}

function furniture(k: Kit, low: Ring[], high: Ring[], ring: RingOf, surface: Elevation) {
  // Round steel tables and slatted chairs on the terrace.
  const tables: [number, number, number][] = [[598.4, 305.8, 4], [596.4, 311, 3], [596.7, 316.6, 4], [597.4, 328.9, 4], [597.9, 335, 4], [607.4, 342, 4], [607.4, 296.4, 3], [606.6, 300.2, 3]];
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
  for (const [x, z] of [[600.8, 289.9], [605, 291.2], [595.4, 290.8], [595.6, 296]] as const) {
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
  for (const [x, z, h, turn] of [[606.5, 279.2, 6.2, -1.57], [598.6, 280.9, 6.2, -1.57], [590.4, 262, 6.2, 2.4], [589.6, 397.6, 3.7, 0.6], [600.2, 384.8, 4.4, 0.6], [590.2, 332.6, 6.2, -1.57], [650.3, 389.4, 7.6, 0], [658.4, 274.3, 6.2, -1.57], [675.4, 258.1, 6.2, 3.14], [694, 258.9, 6.2, 3.14]] as const) {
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
  for (const [x, z] of [[613.3, 275.4], [612.6, 275.4], [633.9 + 0.75, 372.6], [646.4, 265.1], [610.6, 302.9]] as const) {
    const y = surface(x, z);
    k.turn("iron", x, z, [[0.24, y], [0.28, y + 0.05], [0.28, y + 0.8], [0.31, y + 0.83], [0.31, y + 0.88], [0.16, y + 0.93], [0.16, y + 0.86]], k.fine ? 18 : 6);
    if (k.fine) for (let i = 0; i < 18; i++) {
      const t = (i * Math.PI) / 9;
      k.bar("iron", [x + Math.sin(t) * 0.29, y + 0.06, z + Math.cos(t) * 0.29], [x + Math.sin(t) * 0.29, y + 0.8, z + Math.cos(t) * 0.29], 0.03, 0.02, false);
    }
    low.push(ring(x - 0.29, x + 0.29, z - 0.29, z + 0.29));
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
