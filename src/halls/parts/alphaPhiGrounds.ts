import { houseWalks } from "../../houseWalks.ts";
import { houseHedges } from "./houseHedges.ts";
import { block, box, facing, Frame, steps, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import type { Elevation, Props } from "../../site.ts";
import { brick, brickOnEdge, chance, flags, tint, tinted } from "./alphaPhiTrim.ts";
import { door } from "./alphaPhiFront.ts";

// The red flagstone terrace, its steps, the walk between brick piers, and the garden walls, from the laser survey of the front yard.

const [walk, , , beds] = houseWalks.filter(({ house }) => house === "Alpha Phi");
export const terrace = 14.2;
const paving: readonly Pt[] = [[-284.25, 311.6], [-280.5, 311.6], [-280.5, 313.95], [-278.45, 317.8], [-276, 317.8], [-276, 320.92], [-283.13, 320.92], [-283.13, 315.25], [-284.25, 315.25]];
/** The survey's ground includes the terrace, so it is lowered under the slabs. */
export const underTerrace = (base: Elevation): Elevation => (x, z) => (x > -285 && x < -275.6 && z > 311.2 && z < 322.4 && inside(x, z) ? Math.min(base(x, z), terrace - 0.12) : base(x, z));
const inside = (x: number, z: number) => x < -280.2 || z > 317.6 || (x - -280.5) * 0.8826 - (z - 313.95) * 0.4701 < 0.15;
/** Outward from the slanted edge of the terrace, down the walk. */
const way = new Frame([-279.475, 0, 315.875], 0.8826, -0.4701);

/** Irregular red slabs laid on the ground along a line, a little darker between. */
function slabs(sink: Sink, path: readonly Pt[], half: number, ground: Elevation, seed: number) {
  // At a bend both runs share the same cut across the path, including the outside corner.
  const cuts = path.map((_, i) => {
    const normal = (k: number): Pt => {
      const dx = path[k][0] - path[k - 1][0], dz = path[k][1] - path[k - 1][1], length = Math.hypot(dx, dz);
      return [-dz / length, dx / length];
    };
    const a = normal(Math.max(1, i)), b = normal(Math.min(path.length - 1, i + 1));
    const scale = 1 + a[0] * b[0] + a[1] * b[1];
    return [(a[0] + b[0]) / scale, (a[1] + b[1]) / scale] as const;
  });
  let run = 0;
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], long = Math.hypot(bx - ax, bz - az);
    const [nx, nz] = cuts[i - 1], [mx, mz] = cuts[i];
    const put = (along: number, across: number, up: number): Vec => {
      const t = along / long;
      const x = (ax + nx * across) * (1 - t) + (bx + mx * across) * t;
      const z = (az + nz * across) * (1 - t) + (bz + mz * across) * t;
      return [x, ground(x, z) + up, z];
    };
    const rows = Math.max(1, Math.round(long / (sink.far ? 3 : 0.62))), cols = sink.far ? 1 : 3;
    // Every corner is shared by the slabs around it, so the joints stay even while the shapes differ.
    const node = (r: number, c: number): Pt => {
      const edge = c === 0 || c === cols, key = seed + (run + r) * 9 + c;
      return [(Math.max(0, Math.min(rows, r + (r > 0 && r < rows ? (chance(key) - 0.5) * 0.7 : 0))) * long) / rows, (c / cols - 0.5) * 2 * half + (edge ? (chance(key + 0.3) - 0.5) * 0.14 : (chance(key + 0.6) - 0.5) * 0.5)];
    };
    for (let r = 0; r < rows; r++) {
      if (sink.far) {
        tint(sink, [0.4, 0.2, 0.14]);
        sink.face(tinted, [put((r * long) / rows, -half, 0.03), put(((r + 1) * long) / rows, -half, 0.03), put(((r + 1) * long) / rows, half, 0.03), put((r * long) / rows, half, 0.03)], [0, 1, 0]);
        continue;
      }
      tint(sink, [0.17, 0.12, 0.09]);
      for (let c = 0; c < cols; c++) sink.face(tinted, [node(r, c), node(r + 1, c), node(r + 1, c + 1), node(r, c + 1)].map(([a, b]) => put(a, b, 0.022)), [0, 1, 0]);
      for (let c = 0; c < cols; c++) {
        const ring = [node(r, c), node(r + 1, c), node(r + 1, c + 1), node(r, c + 1)];
        const mid = ring.reduce(([a, b], [p, q]): Pt => [a + p / 4, b + q / 4], [0, 0] as Pt), key = seed + (run + r) * 31 + c;
        const [red, green, blue] = [[0.43, 0.2, 0.135], [0.5, 0.265, 0.19], [0.36, 0.165, 0.115], [0.47, 0.215, 0.13]][Math.floor(chance(key) * 4)];
        tint(sink, [red, green, blue], 0.88 + chance(key + 0.4) * 0.24);
        sink.face(tinted, ring.map(([a, b]) => { const d = Math.hypot(a - mid[0], b - mid[1]), k = 1 - 0.02 / d; return put(mid[0] + (a - mid[0]) * k, mid[1] + (b - mid[1]) * k, 0.034); }), [0, 1, 0]);
      }
    }
    run += rows;
  }
  sink.tone = [1, 1, 1];
}

/** A square brick pier with a cap that steps out and then in to a point. */
function pier(sink: Sink, f: Frame, foot: number, top: number) {
  const h = 0.3;
  block(sink, brick, f, [-h, h], [foot, top - 0.34], [-h, h], { back: true, bottom: false });
  const cap = sink.far ? [[0.3, 0.34]] : [[0.37, 0.085], [0.32, 0.075], [0.235, 0.075], [0.15, 0.065], [0.07, 0.04]];
  let y = top - 0.34;
  for (const [r, high] of cap) {
    block(sink, brickOnEdge, f, [-r, r], [y, y + high], [-r, r], { back: true });
    y += high;
  }
}

/** Dry-laid stones along a line, two or three courses high. */
function stones(sink: Sink, from: Pt, to: Pt, ground: Elevation, seed: number) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]), f = new Frame([from[0], 0, from[1]], -(to[1] - from[1]), to[0] - from[0]);
  for (let course = 0; course < (sink.far ? 1 : 3); course++)
    for (let u = -chance(seed + course) * 0.3, i = 0; u < long; i++) {
      const wide = sink.far ? long : 0.32 + chance(seed + course * 40 + i) * 0.4, a = Math.max(0, u), b = Math.min(long, u + wide), n = seed + course * 77 + i * 3;
      u += wide;
      if (b - a < 0.08) continue;
      const [x, , z] = f.at((a + b) / 2, 0), y = ground(x, z) - 0.05, high = sink.far ? 0.45 : 0.16;
      const k = 0.75 + chance(n) * 0.5;
      tint(sink, [[0.27, 0.17, 0.13], [0.24, 0.2, 0.17], [0.33, 0.21, 0.15]][Math.floor(chance(n + 0.2) * 3)] as unknown as Vec, k);
      block(sink, tinted, f, [a + 0.008, b - 0.008], [y + course * high, y + (course + 1) * high - 0.012], [-0.19 - chance(n + 0.6) * 0.05, 0.17 + chance(n + 0.8) * 0.07], { back: true, bottom: false });
    }
  sink.tone = [1, 1, 1];
}

const along = (t: number, across: number, w = way): Pt => { const [x, , z] = w.at(-across, 0, t); return [x, z]; };
/** Middle of the gate in the brick piers, measured down the walk from the terrace. */
const gate = 4.35;
const side = 1.42;
/** The low stone wall runs square to the walk, with the clipped hedge on its street side. */
const banks = [[along(gate + 0.55, -side - 1.9), along(gate + 0.55, -side - 5.6)], [along(gate + 0.55, side + 1.9), along(gate + 0.55, side + 8.2)]] as const;

export const grounds: Part = (site) => {
  const { sink, ground, step, low } = site;
  // Terrace.
  sink.sheet(flags, paving.map(([x, z]): Vec => [x, terrace, z]), [0, 1, 2, 0, 2, 7, 0, 7, 8, 2, 3, 7, 3, 6, 7, 3, 5, 6, 3, 4, 5], [0, 1, 0]);
  step(paving, () => terrace);
  for (let i = 0; i < 5; i++) {
    const [a, b] = [paving[i], paving[i + 1]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const f = new Frame([b[0], 0, b[1]], b[1] - a[1], a[0] - b[0]);
    sink.tone = [0.72, 0.68, 0.66];
    block(sink, flags, f, [0, long], [13, terrace - 0.07], [-0.1, 0], { top: false, bottom: false });
    sink.tone = [1, 1, 1];
    block(sink, flags, f, [-0.03, long + 0.03], [terrace - 0.07, terrace], [-0.1, 0.045]);
  }
  // The brick sill of the front door, one more step up.
  block(sink, brickOnEdge, facing(door.x, 0, door.z, 90), [-0.72, 0.72], [terrace, 14.38], [0, 0.5], { bottom: false });
  step(box(door.x - 0.4, door.x + 0.5, door.z - 0.72, door.z + 0.72), () => 14.38);
  block(sink, brickOnEdge, facing(-284.25, 0, 312.78, 90), [-0.62, 0.62], [terrace, terrace + 0.03], [0, 0.4], { bottom: false });
  steps({ at: [way.origin[0], way.origin[2]], faces: 61.96, wide: 3.5, top: terrace, bottom: 13.58, landing: 0.12, tread: 0.42, riser: 0.16, finish: flags, cheeks: null, rails: null })(site);
  steps({ at: [-276, 319.5], faces: "e", wide: 2.2, top: terrace, bottom: 13.72, landing: 0.06, tread: 0.36, riser: 0.16, finish: flags, cheeks: null, rails: null })(site);
  slabs(sink, walk.path, walk.half, ground, 17);
  slabs(sink, beds.path, beds.half, ground, 901);
  // Piers in pairs, joined by a low wall beside the walk. A lower wall runs out from each front pier to the bank.
  for (const s of [-1, 1]) {
    const piers = [gate - 0.8, gate + 0.8].map((t) => along(t, s * side));
    const foot = Math.min(...piers.map(([x, z]) => ground(x, z))) - 0.4, top = Math.max(...piers.map(([x, z]) => ground(x, z))) + 1.02;
    const [a, b] = piers, f = new Frame([a[0], 0, a[1]], way.nx, way.nz).turned(90);
    for (const [x, z] of piers) pier(sink, new Frame([x, 0, z], way.nx, way.nz), foot, top);
    const beside = new Frame([(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], f.nx, f.nz);
    block(sink, brick, beside, [-0.5, 0.5], [foot, top - 0.52], [-0.15, 0.15], { back: true, bottom: false });
    block(sink, brickOnEdge, beside, [-0.5, 0.5], [top - 0.52, top - 0.44], [-0.18, 0.18], { back: true });
    const out = new Frame([b[0], 0, b[1]], way.nx, way.nz);
    const span: Pt = s > 0 ? [-1.75, -0.3] : [0.3, 1.75];
    // It drops in two steps toward the stone bank.
    if (!sink.far) for (const [k0, k1, drop] of [[0.3, 0.95, 0.58], [0.95, 1.75, 0.76]]) {
      const run: Pt = s > 0 ? [-k1, -k0] : [k0, k1];
      block(sink, brick, out, run, [foot, top - drop], [-0.15, 0.15], { back: true, bottom: false });
      block(sink, brickOnEdge, out, run, [top - drop, top - drop + 0.08], [-0.18, 0.18], { back: true });
    }
    const ring = (g: Frame, [u0, u1]: Pt, r: number) => low([[u0, -r], [u1, -r], [u1, r], [u0, r]].map(([u, w]): Pt => { const [x, , z] = g.at(u, 0, w); return [x, z]; }));
    ring(new Frame([a[0], 0, a[1]], beside.nx, beside.nz), [-0.32, 0.32], 0.32);
    ring(beside, [-1.1, 1.1], 0.32);
    ring(out, span, 0.18);
  }
  banks.forEach(([from, to], i) => {
    stones(sink, from, to, ground, 300 + i * 500);
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]], long = Math.hypot(dx, dz), nx = (-dz / long) * 0.25, nz = (dx / long) * 0.25;
    low([[from[0] + nx, from[1] + nz], [to[0] + nx, to[1] + nz], [to[0] - nx, to[1] - nz], [from[0] - nx, from[1] - nz]]);
  });
  // The brick garden wall by the parking.
  for (const [[x0, z0], [x1, z1], high] of [[[-265, 331], [-262.5, 335], 1.15], [[-262.5, 335], [-262.5, 344], 1.15], [[-262.5, 344], [-268, 344], 1.15]] as const) {
    const long = Math.hypot(x1 - x0, z1 - z0), f = new Frame([x0, 0, z0], -(z1 - z0), x1 - x0), n = Math.ceil(long / 2.2);
    for (let i = 0; i < n; i++) {
      // It steps down with the ground, a length at a time.
      const u0 = (long * i) / n, u1 = (long * (i + 1)) / n, [x, , z] = f.at((u0 + u1) / 2, 0), y = ground(x, z);
      block(sink, brick, f, [u0, u1], [y - 0.5, y + high], [-0.16, 0.16], { back: true, bottom: false });
      block(sink, brickOnEdge, f, [u0 - 0.02, u1 + 0.02], [y + high, y + high + 0.085], [-0.2, 0.2], { back: true });
    }
    low([[0, -0.18], [long, -0.18], [long, 0.18], [0, 0.18]].map(([u, w]): Pt => { const [x, , z] = f.at(u, 0, w); return [x, z]; }));
  }
};

/** Clipped hedges in front of the stone banks, and round shrubs at the foot of the wing. */
export function planting(ground: Elevation): Props {
  const boxes: Parameters<typeof houseHedges>[1][number][] = [];
  // From a distance the clipped outlines run parallel to the stone banks.
  const yaw = Math.atan2(-way.nz, way.nx);
  const put = (x: number, z: number, r: number, high: number, rounded = false) => boxes.push({
    west: x - r, east: x + r, north: z - r, south: z + r, foot: ground(x, z) - 0.1, top: ground(x, z) + high,
    rounded, yaw: rounded ? 0 : yaw,
  });
  for (const [from, to] of banks) {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.round(long / 0.62);
    for (let i = 0; i <= n; i++) put(from[0] + ((to[0] - from[0]) * i) / n + way.nx * 0.72, from[1] + ((to[1] - from[1]) * i) / n + way.nz * 0.72, 0.42, 0.62);
  }
  for (const [x, z, r, high] of [[-274.35, 322.1, 0.5, 0.8], [-274.2, 326.6, 0.45, 0.7], [-279.6, 312.6, 0.4, 0.6], [-277.4, 317, 0.38, 0.5]]) put(x, z, r, high, true);
  return { group: houseHedges(boxes, boxes, 42) };
}
