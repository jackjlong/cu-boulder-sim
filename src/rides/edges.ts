import type { Ring } from "../site.ts";

// Every rail, bench, planter and curb of a wall that a skateboard can grind. Nobody lists them. The plan comes from the low outlines that
// stop the walker, and the height from the triangles that are drawn there, so a board lies on what is on the screen.

type P3 = { x: number; y: number; z: number };
/** A line to slide on, from `a` to `b`, both on its top. */
export type Edge = { ax: number; ay: number; az: number; bx: number; by: number; bz: number; long: number; round: boolean };

const CELL = 4;
/** Metres between two measured heights, how far to the side something still belongs to the edge, and the shortest one. */
const GAP = 0.3, SIDE = 0.12, SHORT = 1.1;
/** Tops from the ground: lower than a curb is no obstacle, and higher than this nobody ollies onto from a hill either. */
const LOW = 0.12, HIGH = 1.25;
const key = (i: number, j: number) => i + j * 65536;
const cell = (v: number) => Math.floor(v / CELL) + 512;

type Line = { ax: number; az: number; ux: number; uz: number; long: number; thin: boolean; tops: Float32Array };

/** Long sides of the outlines. A rail is a narrow outline and gives one line along its middle. Anything wider gives its sides. */
export function linesOf(rings: readonly Ring[]): Line[] {
  const lines: Line[] = [];
  const put = (ax: number, az: number, bx: number, bz: number, thin: boolean) => {
    const long = Math.hypot(bx - ax, bz - az);
    if (long >= SHORT) lines.push({ ax, az, ux: (bx - ax) / long, uz: (bz - az) / long, long, thin, tops: new Float32Array(Math.ceil(long / GAP) + 1).fill(-Infinity) });
  };
  for (const ring of rings) {
    const n = ring.length, sides = ring.map((p, i) => { const q = ring[(i + 1) % n]; return { p, q, long: Math.hypot(q.x - p.x, q.z - p.z) }; });
    if (n === 4) {
      const wide = Math.min(sides[0].long + sides[2].long, sides[1].long + sides[3].long) / 2, k = sides[0].long + sides[2].long > sides[1].long + sides[3].long ? 0 : 1;
      if (wide < 0.42) {
        const [a, b] = [sides[k], sides[k + 2]];
        put((a.p.x + b.q.x) / 2, (a.p.z + b.q.z) / 2, (a.q.x + b.p.x) / 2, (a.q.z + b.p.z) / 2, true);
        continue;
      }
    }
    // The middle of the outline, to lay the line a little inside the edge.
    const x = ring.reduce((s, p) => s + p.x, 0) / n, z = ring.reduce((s, p) => s + p.z, 0) / n;
    for (const { p, q, long } of sides) {
      if (long < SHORT) continue;
      const nx = -(q.z - p.z) / long, nz = (q.x - p.x) / long, inward = Math.sign((x - p.x) * nx + (z - p.z) * nz) * 0.06;
      put(p.x + nx * inward, p.z + nz * inward, q.x + nx * inward, q.z + nz * inward, false);
    }
  }
  return lines;
}

export function createEdges(rings: readonly Ring[]) {
  const lines = linesOf(rings), near = new Map<number, Line[]>(), edges = new Map<number, Edge[]>();
  const each = (ax: number, az: number, bx: number, bz: number, more: number, run: (k: number) => void) => {
    for (let i = cell(Math.min(ax, bx) - more); i <= cell(Math.max(ax, bx) + more); i++) for (let j = cell(Math.min(az, bz) - more); j <= cell(Math.max(az, bz) + more); j++) run(key(i, j));
  };
  for (const line of lines) each(line.ax, line.az, line.ax + line.ux * line.long, line.az + line.uz * line.long, 0.3, (k) => near.set(k, [...(near.get(k) ?? []), line]));
  let count = 0;

  return {
    get count() { return count; },
    /** Take the height of a drawn triangle wherever it passes a line. */
    add(a: P3, b: P3, c: P3, ground: (x: number, z: number) => number) {
      // The two outer cells are enough to throw out almost everything: such triangles are small.
      const x0 = Math.min(a.x, b.x, c.x), x1 = Math.max(a.x, b.x, c.x), z0 = Math.min(a.z, b.z, c.z), z1 = Math.max(a.z, b.z, c.z);
      if (x1 - x0 > 60 || z1 - z0 > 60) return;
      let found: Set<Line> | undefined;
      for (let i = cell(x0); i <= cell(x1); i++) for (let j = cell(z0); j <= cell(z1); j++) for (const line of near.get(key(i, j)) ?? []) (found ??= new Set()).add(line);
      if (!found) return;
      for (const line of found) {
        const { ax, az, ux, uz, tops, long } = line;
        // The part of the triangle within SIDE of the line, as a run along it with a height at both ends.
        const at = [a, b, c].map((p) => ({ s: (p.x - ax) * ux + (p.z - az) * uz, d: (p.z - az) * ux - (p.x - ax) * uz, y: p.y }));
        const run: { s: number; y: number }[] = [];
        for (let k = 0; k < 3; k++) {
          const p = at[k], q = at[(k + 1) % 3];
          if (Math.abs(p.d) <= SIDE) run.push(p);
          for (const side of [-SIDE, SIDE]) if ((p.d - side) * (q.d - side) < 0) { const t = (side - p.d) / (q.d - p.d); run.push({ s: p.s + (q.s - p.s) * t, y: p.y + (q.y - p.y) * t }); }
        }
        if (run.length < 2) continue;
        const first = run.reduce((m, p) => (p.s < m.s ? p : m)), last = run.reduce((m, p) => (p.s > m.s ? p : m));
        for (let i = Math.max(0, Math.ceil((first.s - 0.02) / GAP)); i < tops.length && i * GAP <= last.s + 0.02; i++) {
          const s = Math.min(long, i * GAP), t = last.s - first.s > 0.01 ? Math.max(0, Math.min(1, (s - first.s) / (last.s - first.s))) : 0;
          const y = Math.max(...run.filter((p) => Math.abs(p.s - s) < 0.02).map((p) => p.y), first.y + (last.y - first.y) * t);
          if (y > tops[i] && y < ground(ax + ux * s, az + uz * s) + HIGH) tops[i] = y;
        }
      }
    },
    /** Turn the heights into straight pieces. Call it once, after the last triangle. */
    finish(ground: (x: number, z: number) => number) {
      near.clear();
      for (const { ax, az, ux, uz, long, thin, tops } of lines) {
        const point = (i: number) => { const s = Math.min(long, i * GAP); return { x: ax + ux * s, y: tops[i], z: az + uz * s }; };
        const good = (i: number) => { const p = point(i); return tops[i] > ground(p.x, p.z) + LOW; };
        for (let i = 0; i < tops.length; ) {
          if (!good(i)) { i++; continue; }
          // As far as the top runs straight, level or sloping.
          let j = i + 1, slope = NaN;
          while (j < tops.length && good(j)) {
            const step = (tops[j] - tops[j - 1]) / GAP;
            if (Math.abs(step) > 0.9 || (slope === slope && Math.abs(step - slope) > 0.12)) break;
            slope = slope === slope ? slope + (step - slope) * 0.3 : step;
            j++;
          }
          const a = point(i), b = point(j - 1), length = Math.hypot(b.x - a.x, b.z - a.z);
          if (length >= SHORT) {
            const edge: Edge = { ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z, long: length, round: thin };
            count++;
            each(a.x, a.z, b.x, b.z, 0.8, (k) => edges.set(k, [...(edges.get(k) ?? []), edge]));
          }
          i = Math.max(j, i + 1);
        }
      }
    },
    /** The edges whose lines may pass within 0.8 m of a place. */
    around: (x: number, z: number): readonly Edge[] => edges.get(key(cell(x), cell(z))) ?? [],
    /** All of them, for checks. */
    all: () => new Set([...edges.values()].flat()),
  };
}
export type Edges = ReturnType<typeof createEdges>;

/** The nearest point of an edge: how far along, how far to its right side, and the height there. */
export function along(e: Edge, x: number, z: number) {
  const ux = (e.bx - e.ax) / e.long, uz = (e.bz - e.az) / e.long, s = (x - e.ax) * ux + (z - e.az) * uz;
  const t = Math.max(0, Math.min(1, s / e.long));
  return { s, side: (z - e.az) * ux - (x - e.ax) * uz, y: e.ay + (e.by - e.ay) * t, ux, uz };
}
