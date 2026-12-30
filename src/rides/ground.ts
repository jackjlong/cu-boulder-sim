import type { Point } from "./route.ts";
import type { RoadLine } from "./roads.ts";

// What lies under and around a rider: paving, roofs and treetops.

const CELL = 16;
const key = (i: number, j: number) => i + j * 8192;

/** How far a point lies inside the edge of the nearest paved strip, in metres. Negative is off the paving. */
export function pavedDepth(strips: Iterable<RoadLine>, courts: number[][][] = []) {
  type Piece = { ax: number; az: number; dx: number; dz: number; half: number };
  const grid = new Map<number, Piece[]>();
  const surveys = new Set<NonNullable<RoadLine["survey"]>>();
  const areas = new Map<number, number[][][]>();
  const put = <T>(map: Map<number, T[]>, x0: number, z0: number, x1: number, z1: number, item: T) => {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++)
      for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const list = map.get(key(i, j));
        if (list) list.push(item);
        else map.set(key(i, j), [item]);
      }
  };
  for (const { line, width, survey } of strips) {
    if (survey) {
      surveys.add(survey);
      continue;
    }
    const half = width / 2,
      r = half + 1.5;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1],
        [bx, bz] = line[i];
      const piece = { ax, az, dx: bx - ax, dz: bz - az, half };
      put(grid, Math.min(ax, bx) - r, Math.min(az, bz) - r, Math.max(ax, bx) + r, Math.max(az, bz) + r, piece);
    }
  }
  for (const ring of courts) {
    const xs = ring.map((p) => p[0]),
      zs = ring.map((p) => p[1]);
    put(areas, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), ring);
  }
  return (x: number, z: number) => {
    const cell = key(Math.floor(x / CELL), Math.floor(z / CELL));
    let best = -Infinity;
    // The measured outlines include turnarounds beyond the last centreline
    // and islands that a neighbouring street's round end cap would cover.
    for (const { ring, depthAt } of surveys) if (inside(ring, x, z)) return depthAt(x, z);
    for (const { ax, az, dx, dz, half } of grid.get(cell) ?? []) {
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.max(best, half - Math.hypot(x - ax - t * dx, z - az - t * dz));
    }
    if (best < 0.5) for (const ring of areas.get(cell) ?? []) if (inside(ring, x, z)) return 0.5;
    return best;
  };
}

function inside(ring: number[][], x: number, z: number) {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j],
      [bx, bz] = ring[i];
    if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az)) odd = !odd;
  }
  return odd;
}

/**
 * The top of everything solid, one value a square metre, for flying over
 * campus. It is filled from the drawn triangles, so a rider clears the roof
 * that is on the screen and not a guess from the survey.
 */
export function createRoofs(area: { left: number; top: number; right: number; bottom: number }) {
  const wide = Math.ceil(area.right - area.left),
    deep = Math.ceil(area.bottom - area.top);
  // Steps of 2 cm in 16 bits, because the campus is nine million cells.
  const EMPTY = -32768,
    STEP = 0.02;
  const tops = new Int16Array(wide * deep).fill(EMPTY);
  /** Tops below this height are forgotten. Set by `keepAbove`. */
  let least: ((x: number, z: number) => number) | undefined;
  /** One bit for each cell that has been held against it. */
  const sifted = new Uint8Array(Math.ceil(tops.length / 8));

  /** Mark every cell a triangle touches with its height there. */
  function add(a: Vec, b: Vec, c: Vec) {
    const x0 = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x) - area.left)),
      x1 = Math.min(wide - 1, Math.floor(Math.max(a.x, b.x, c.x) - area.left)),
      z0 = Math.max(0, Math.floor(Math.min(a.z, b.z, c.z) - area.top)),
      z1 = Math.min(deep - 1, Math.floor(Math.max(a.z, b.z, c.z) - area.top));
    if (x1 < x0 || z1 < z0) return;
    const high = Math.max(a.y, b.y, c.y);
    // Small and upright pieces: their highest corner is close enough.
    const ux = b.x - a.x,
      uz = b.z - a.z,
      vx = c.x - a.x,
      vz = c.z - a.z;
    const area2 = ux * vz - uz * vx;
    const large = x1 - x0 > 1 || z1 - z0 > 1;
    const flat = large && Math.abs(area2) > 0.5;
    // These terms depend on the triangle, not the cell. Large diagonal
    // faces can cover thousands of cells in the roof survey.
    const slack = flat ? 0.75 * (Math.abs(vx) + Math.abs(vz) + Math.abs(ux) + Math.abs(uz)) / Math.abs(area2) : 0;
    const slope = flat
      ? (Math.abs((b.y - a.y) * vz - (c.y - a.y) * uz) + Math.abs((c.y - a.y) * ux - (b.y - a.y) * vx)) / Math.abs(area2)
      : 0;
    let dx = ux, dz = uz, ox = 0, oz = 0, length = 0;
    if (large && !flat) {
      // An upright face projects onto its longest edge.
      const u = Math.hypot(ux, uz), v = Math.hypot(vx, vz), w = Math.hypot(vx - ux, vz - uz);
      length = Math.max(u, v, w);
      if (length !== u) {
        if (length !== v) { ox = ux; oz = uz; }
        dx = vx - ox;
        dz = vz - oz;
      }
    }
    for (let j = z0; j <= z1; j++)
      for (let i = x0; i <= x1; i++) {
        let y = high;
        const px = i + 0.5 + area.left - a.x,
          pz = j + 0.5 + area.top - a.z;
        if (flat) {
          const s = (px * vz - pz * vx) / area2,
            t = (ux * pz - uz * px) / area2;
          // Half a diagonal of slack, so thin slivers and edges still count.
          if (s < -slack || t < -slack || s + t > 1 + slack) continue;
          y = Math.min(high, a.y + s * (b.y - a.y) + t * (c.y - a.y) + slope / 2);
        } else if (large && Math.abs((px - ox) * dz - (pz - oz) * dx) / length > 1.2) continue;
        const k = j * wide + i;
        const level = Math.min(32767, Math.ceil(y / STEP));
        if (level > tops[k]) tops[k] = level;
      }
  }

  /** The top of one cell. The first look drops it if it is too low, and later ones only read. */
  function topOf(i: number, j: number) {
    const k = j * wide + i;
    const bit = 1 << (k & 7);
    if (least && tops[k] !== EMPTY && !(sifted[k >> 3] & bit)) {
      sifted[k >> 3] |= bit;
      if (tops[k] * STEP < least(area.left + i + 0.5, area.top + j + 0.5)) tops[k] = EMPTY;
    }
    return tops[k];
  }

  return {
    add,
    /** Highest solid within `reach` metres, or -Infinity over open ground. */
    topAt(x: number, z: number, reach = 0) {
      const x0 = Math.max(0, Math.floor(x - reach - area.left)),
        x1 = Math.min(wide - 1, Math.floor(x + reach - area.left)),
        z0 = Math.max(0, Math.floor(z - reach - area.top)),
        z1 = Math.min(deep - 1, Math.floor(z + reach - area.top));
      let top = EMPTY;
      for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) top = Math.max(top, topOf(i, j));
      return top === EMPTY ? -Infinity : top * STEP;
    },
    /** Height of the surface itself at a point, for feet on a roof, or -Infinity over open ground. A cell holds the top
     * of its square, so on a slope the lower half of it comes off again. */
    standAt(x: number, z: number) {
      const i = Math.floor(x - area.left),
        j = Math.floor(z - area.top);
      if (i < 1 || j < 1 || i > wide - 2 || j > deep - 2) return -Infinity;
      const here = topOf(i, j);
      if (here === EMPTY) return -Infinity;
      const slope = (a: number, b: number) => {
        const back = a === EMPTY ? Infinity : (here - a) * STEP,
          on = b === EMPTY ? Infinity : (b - here) * STEP;
        const s = Math.abs(back - on) < 0.15 ? (back + on) / 2 : Math.abs(back) < Math.abs(on) ? back : on;
        // Steeper than this is the side of something.
        return Math.abs(s) < 1.3 ? s : 0;
      };
      const sx = slope(topOf(i - 1, j), topOf(i + 1, j)),
        sz = slope(topOf(i, j - 1), topOf(i, j + 1));
      return here * STEP - (Math.abs(sx) + Math.abs(sz)) / 2 + sx * (x - area.left - i - 0.5) + sz * (z - area.top - j - 0.5);
    },
    /** Forget whatever is low enough to stand on or step over, such as paths, steps and kerbs. Call it after the last
     * `add`. The map has nine million cells and `ground` is slow, so each cell waits until something reads it. */
    keepAbove(ground: (x: number, z: number) => number, height: number) {
      least = (x, z) => ground(x, z) + height;
    },
  };
}
export type Roofs = ReturnType<typeof createRoofs>;
type Vec = Point & { y: number };

/** A tree as the flying board sees it: an egg of leaves. */
export type Crown = { x: number; z: number; y: number; wide: number; tall: number };
export const crownOf = (tree: { x: number; z: number; height: number; crown: number }, ground: number): Crown => ({
  x: tree.x,
  z: tree.z,
  y: ground + tree.height * 0.6,
  wide: tree.crown,
  tall: tree.height * 0.42,
});

/** Push a body of radius `r` out of a crown. Returns the outward direction, or nothing if it is clear. */
export function leaveCrown(p: Vec, crown: Crown, r: number) {
  const dx = p.x - crown.x,
    dy = p.y - crown.y,
    dz = p.z - crown.z;
  const wide = crown.wide + r,
    tall = crown.tall + r;
  if (Math.abs(dy) >= tall || Math.hypot(dx, dz) >= wide) return;
  const far = Math.sqrt((dx * dx + dz * dz) / wide ** 2 + (dy / tall) ** 2);
  if (far >= 1) return;
  if (far < 0.001) {
    p.y = crown.y + tall;
    return { x: 0, y: 1, z: 0 };
  }
  p.x = crown.x + dx / far;
  p.y = crown.y + dy / far;
  p.z = crown.z + dz / far;
  const nx = dx / wide ** 2,
    ny = dy / tall ** 2,
    nz = dz / wide ** 2,
    l = Math.hypot(nx, ny, nz);
  return { x: nx / l, y: ny / l, z: nz / l };
}
