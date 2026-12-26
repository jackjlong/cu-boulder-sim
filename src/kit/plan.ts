// Outlines, roof planes and where they meet. All in scene metres, x east and z south.

export type Pt = readonly [x: number, z: number];

/** Signed so that a ring drawn clockwise on a north-up map, such as north-west, north-east, south-east, is positive. */
export function area(ring: readonly Pt[]) {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return sum / 2;
}

export function inside(ring: readonly Pt[], x: number, z: number) {
  let within = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) within = !within;
  }
  return within;
}

/** One side of an outline. `u` runs left to right as seen from outside. */
export type Side = {
  /** Number in the outline as written: side 0 runs from point 0 to point 1. */
  index: number;
  a: Pt;
  b: Pt;
  length: number;
  nx: number;
  nz: number;
};

/** Sides in an order where each one's right end is the next one's left end. */
export function sidesOf(outline: readonly Pt[]): Side[] {
  const n = outline.length;
  const clockwise = area(outline) > 0;
  const sides: Side[] = [];
  for (let k = 0; k < n; k++) {
    // Seen from outside, a counter-clockwise walk on the map goes left to right.
    const index = clockwise ? n - 1 - k : k;
    const p = outline[index], q = outline[(index + 1) % n];
    const [a, b] = clockwise ? [q, p] : [p, q];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Right is up x out, so out is (-dz, dx) of the walk to the right.
    sides.push({ index, a, b, length, nx: -(b[1] - a[1]) / length, nz: (b[0] - a[0]) / length });
  }
  return sides;
}

/** Corner of two sides moved out by different distances. */
export function corner(p: Side, q: Side, outP: number, outQ: number): Pt {
  const [x, z] = q.a;
  const cross = p.nx * q.nz - p.nz * q.nx;
  // Nearly straight: step out square to the wall.
  if (Math.abs(cross) < 0.05) return [x + q.nx * Math.max(outP, outQ), z + q.nz * Math.max(outP, outQ)];
  return [x + (outP * q.nz - outQ * p.nz) / cross, z + (outQ * p.nx - outP * q.nx) / cross];
}

/** Left corner of every side after moving each side out by `out`. */
export const spread = (sides: readonly Side[], out: (side: Side) => number): Pt[] =>
  sides.map((side, i) => {
    const before = sides[(i + sides.length - 1) % sides.length];
    return corner(before, side, out(before), out(side));
  });

/** y = a + b x + c z. `cover` can differ, for a flat top on a steep roof. */
export type Plane = { a: number; b: number; c: number; cover?: string };
export const heightOn = (p: Plane, x: number, z: number) => p.a + p.b * x + p.c * z;

/** Lowest plane at a point: the shape of every hip, gable and shed. */
export function lowest(planes: readonly Plane[], x: number, z: number) {
  let y = Infinity;
  for (const p of planes) y = Math.min(y, heightOn(p, x, z));
  return y;
}

/** A plane through a side at height `y`, rising inward at `pitch` degrees. */
export function rising(side: Side, y: number, pitch: number, cover?: string): Plane {
  const t = Math.tan((pitch * Math.PI) / 180);
  const b = -side.nx * t, c = -side.nz * t;
  return { a: y - b * side.a[0] - c * side.a[1], b, c, cover };
}

/** A plane that falls toward a compass bearing and passes through a point. */
export function falling(x: number, y: number, z: number, slope: number, bearing: number, cover?: string): Plane {
  const t = Math.tan((slope * Math.PI) / 180), a = (bearing * Math.PI) / 180;
  const b = -Math.sin(a) * t, c = Math.cos(a) * t;
  return { a: y - b * x - c * z, b, c, cover };
}

/** An edge of a roof piece: `side` when it lies on the outline, or `other`, the plane across a ridge or hip. */
export type Edge = { a: Pt; b: Pt; side?: number; other?: number };
export type Piece = { plane: number; ring: Pt[]; edges: Edge[] };

type Tagged = { p: Pt; tag: number };

/** Cut an outline into the pieces where each plane is the lowest. Neighbouring pieces share their edges exactly. */
export function pieces(outline: readonly Pt[], planes: readonly Plane[]): Piece[] {
  const out: Piece[] = [];
  for (let i = 0; i < planes.length; i++) {
    // Tags at or above 0 are sides of the outline. Below 0 they name the plane on the other side.
    let ring: Tagged[] = outline.map((p, k) => ({ p, tag: k }));
    for (let j = 0; j < planes.length && ring.length; j++) {
      if (j === i) continue;
      const da = planes[j].a - planes[i].a, db = planes[j].b - planes[i].b, dc = planes[j].c - planes[i].c;
      if (Math.abs(db) + Math.abs(dc) < 1e-9) {
        if (da < 0 || (da === 0 && j < i)) ring = [];
        continue;
      }
      ring = keep(ring, ([x, z]) => da + db * x + dc * z, -1 - j);
    }
    ring = ring.filter(({ p }, k) => {
      const q = ring[(k + 1) % ring.length].p;
      return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4;
    });
    if (ring.length < 3 || Math.abs(area(ring.map(({ p }) => p))) < 1e-3) continue;
    out.push({
      plane: i,
      ring: ring.map(({ p }) => p),
      edges: ring.map(({ p, tag }, k) => ({ a: p, b: ring[(k + 1) % ring.length].p, ...(tag >= 0 ? { side: tag } : { other: -1 - tag }) })),
    });
  }
  return out;
}

/** Part of a ring where `f` is not negative. New edges take the tag. */
function keep(ring: Tagged[], f: (p: Pt) => number, tag: number) {
  const out: Tagged[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const fa = f(a.p), fb = f(b.p);
    const cut = (): Pt => {
      const t = fa / (fa - fb);
      return [a.p[0] + (b.p[0] - a.p[0]) * t, a.p[1] + (b.p[1] - a.p[1]) * t];
    };
    if (fa >= 0) {
      out.push(a);
      if (fb < 0) out.push({ p: cut(), tag });
    } else if (fb >= 0) out.push({ p: cut(), tag: a.tag });
  }
  return out;
}

/** A height that changes along a wall: straight between the listed points. */
export type Profile = { u: number; v: number }[];
export function along(profile: Profile, u: number) {
  if (u <= profile[0].u) return profile[0].v;
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1], b = profile[i];
    if (u <= b.u) return b.u - a.u < 1e-9 ? b.v : a.v + ((b.v - a.v) * (u - a.u)) / (b.u - a.u);
  }
  return profile[profile.length - 1].v;
}

/** The lowest plane along a line from `a` to `b`, with a point wherever another plane takes over. */
export function ridgeline(planes: readonly Plane[], a: Pt, b: Pt, length: number): Profile {
  const at = (u: number): Pt => [a[0] + ((b[0] - a[0]) * u) / length, a[1] + ((b[1] - a[1]) * u) / length];
  const us = [0, length];
  for (let i = 0; i < planes.length; i++)
    for (let j = 0; j < i; j++) {
      const f = (p: Pt) => heightOn(planes[i], ...p) - heightOn(planes[j], ...p);
      const fa = f(a), fb = f(b);
      if (fa * fb < 0) us.push((length * fa) / (fa - fb));
    }
  us.sort((p, q) => p - q);
  const all = us.map((u) => ({ u, v: lowest(planes, ...at(u)) }));
  // Drop points that change nothing.
  return all.filter((p, i) => {
    if (!i || i === all.length - 1) return true;
    const q = all[i - 1], r = all[i + 1];
    return r.u - q.u > 1e-9 && p.u - q.u > 1e-6 && Math.abs(q.v + ((r.v - q.v) * (p.u - q.u)) / (r.u - q.u) - p.v) > 1e-4;
  });
}

const compass: Record<string, number> = { n: 0, ne: 45, e: 90, se: 135, s: 180, sw: 225, w: 270, nw: 315 };
/** Degrees clockwise from north, from a number or a compass letter. */
export const bearingOf = (way: number | string) => {
  const found = typeof way === "number" ? way : compass[way.toLowerCase()];
  if (found === undefined) throw new Error("Unknown bearing " + way);
  return found;
};
export const sideBearing = (side: Side) => (((Math.atan2(side.nx, -side.nz) * 180) / Math.PI) + 360) % 360;
export const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** Which sides: a side number, a compass letter for all sides that face that way, "all", or a list. */
export type On = number | string | readonly (number | string)[];
const listed = (spec: On) => (Array.isArray(spec) ? (spec as readonly (number | string)[]) : [spec as number | string]);
export const matches = (on: On, side: Side) =>
  listed(on).some((way) => (typeof way === "number" ? side.index === way : way === "all" || apart(bearingOf(way), sideBearing(side)) <= 45.001));

/** A rectangle: centre, size and how far it is turned clockwise on the map, in degrees. Points start at the north-west. */
export function rect(x: number, z: number, wide: number, deep: number, turn = 0): Pt[] {
  const c = Math.cos((turn * Math.PI) / 180), s = Math.sin((turn * Math.PI) / 180);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => {
    const p = (i * wide) / 2, q = (j * deep) / 2;
    return [x + p * c - q * s, z + p * s + q * c];
  });
}
/** A rectangle from its west, east, north and south edges. */
export const box = (west: number, east: number, north: number, south: number): Pt[] => [[west, north], [east, north], [east, south], [west, south]];

/** Points on an arc, for apses and drums. Bearings in degrees from the centre. */
export const arc = (x: number, z: number, radius: number, from: number, to: number, steps: number): Pt[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + Math.sin(a) * radius, z - Math.cos(a) * radius];
  });
