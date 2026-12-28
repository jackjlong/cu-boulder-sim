import {
  block, blocks, chimney, dormer, facing, flat, gable, glassDoors, hallSite, hip, punched, rect, row, shed, steps, storefront, woodDoors,
  type Edges, type FaceSpec, type Finish, type Frame, type HallPlan, type HallSite, type Mass, type Opening, type Part, type Pt, type Row, type Sink, type Vec,
} from "../kit/index.ts";
import { drawHall } from "../kit/hall.ts";
import { keyOf } from "../kit/finish.ts";
import { hallPlan } from "../kit/site.ts";
import { sites as districtSites } from "../districts.ts";
import { measured } from "../ground/land.ts";
import { HILL_EDGE, inHill } from "./box.ts";
import map from "./map.json" with { type: "json" };

// The neighbours of University Hill. Outlines come from OpenStreetMap. GUESS: everything above the ground. Each house
// takes one of a few plain types of the street, picked by its size and place, and none is a likeness of a real home.
// A few finishes serve all of them, and a tone gives each house its own paint, brick and roof.

const plain = (r: number, g: number, b: number): Finish => blocks({ high: 40, long: 60, gap: 0, rough: 0, vary: 0, joint: [r, g, b], mix: [{ color: [r, g, b], share: 1 }] });
const siding = blocks({ high: 0.13, long: 5, gap: 0.012, rough: 0, vary: 0.05, joint: [0.2, 0.2, 0.2], mix: [{ color: [0.6, 0.6, 0.6], share: 1 }] });
const shakes = blocks({ high: 0.19, long: 0.2, gap: 0.008, rough: 0.2, vary: 0.16, joint: [0.16, 0.16, 0.16], mix: [{ color: [0.6, 0.6, 0.6], share: 2 }, { color: [0.5, 0.5, 0.5], share: 1 }] });
const brick = blocks({ high: 0.072, long: 0.21, gap: 0.01, rough: 0.3, vary: 0.22, joint: [0.3, 0.26, 0.22], mix: [{ color: [0.33, 0.13, 0.085], share: 4 }, { color: [0.25, 0.09, 0.06], share: 3 }, { color: [0.4, 0.18, 0.115], share: 2 }] });
const roofing = blocks({ high: 0.14, long: 0.32, gap: 0.004, rough: 0.35, vary: 0.24, joint: [0.09, 0.09, 0.09], mix: [{ color: [0.19, 0.19, 0.19], share: 3 }, { color: [0.15, 0.15, 0.15], share: 2 }, { color: [0.23, 0.23, 0.23], share: 2 }] });
const trim = plain(0.68, 0.675, 0.65);
const stone: Finish = "concrete";

const paints: Vec[] = [[1.2, 1.17, 1.08], [0.95, 0.88, 0.72], [0.62, 0.7, 0.72], [0.52, 0.6, 0.48], [0.8, 0.8, 0.78], [0.4, 0.46, 0.55], [1.05, 0.92, 0.6], [0.55, 0.42, 0.33], [0.72, 0.36, 0.28], [0.36, 0.38, 0.38]];
const bricks: Vec[] = [[1, 1, 1], [0.8, 0.78, 0.8], [1.15, 1.12, 1], [1.2, 1.27, 1.27], [0.92, 0.8, 0.75]];
const roofs: Vec[] = [[1, 1, 1], [1.1, 0.95, 0.82], [0.7, 0.72, 0.76], [1.15, 0.85, 0.72], [0.85, 0.92, 0.86]];
const trims: Vec[] = [[1, 1, 1], [1, 1, 1], [0.96, 0.9, 0.78], [0.42, 0.45, 0.46], [0.36, 0.25, 0.2]];

/** Numbers from 0 to 1 that never change for one house. */
function dice(seed: number) {
  let a = Math.imul(Math.round(seed) | 0, 0x9e3779b1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T>(list: readonly T[], t: number) => list[Math.floor(t * list.length)];

/** The same sink, with a tone for each finish. */
function painted(sink: Sink, tones: Map<string, Vec>): Sink {
  const own = Object.create(sink) as Sink;
  own.tone = [1, 1, 1];
  for (const name of ["face", "sheet", "skin"] as const) {
    const draw = sink[name] as (...args: unknown[]) => void;
    own[name] = ((finish: Finish, ...rest: unknown[]) => {
      const t = tones.get(keyOf(finish)), [tone, quiet] = [sink.tone, sink.quiet];
      sink.tone = t ? [own.tone[0] * t[0], own.tone[1] * t[1], own.tone[2] * t[2]] : own.tone;
      sink.quiet = own.quiet;
      draw.call(sink, finish, ...rest);
      sink.tone = tone;
      sink.quiet = quiet;
    }) as never;
  }
  return own;
}

/** A part of the outline in metres to the right of the middle and out toward the street. */
type Patch = { u0: number; u1: number; w0: number; w1: number };
const sizeOf = ({ u0, u1, w0, w1 }: Patch) => (u1 - u0) * (w1 - w0);

/** The outline as a few rectangles that may overlap, the largest first. */
export function patches(ring: readonly Pt[]): Patch[] {
  const cuts = (k: 0 | 1) => [...ring.map((p) => p[k])].sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 0.05);
  const [us, ws] = [cuts(0), cuts(1)];
  const inside = (u: number, w: number) => {
    let odd = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [[a, b], [c, d]] = [ring[i], ring[j]];
      if (b > w !== d > w && u < ((c - a) * (w - b)) / (d - b) + a) odd = !odd;
    }
    return odd;
  };
  const free = us.slice(1).map((u, i) => ws.slice(1).map((w, j) => inside((u + us[i]) / 2, (w + ws[j]) / 2)));
  const done = free.map((column) => column.map(() => false));
  const out: Patch[] = [];
  while (out.length < 6) {
    let best: { gain: number; size: number; at: number[] } = { gain: 0, size: 0, at: [] };
    for (let i = 0; i < free.length; i++)
      for (let j = 0; j < ws.length - 1; j++)
        for (let k = i, high = ws.length - 1; k < free.length; k++) {
          let n = j;
          while (n < high && free[k][n]) n++;
          high = n;
          if (n === j) break;
          let gain = 0;
          for (let a = i; a <= k; a++) for (let b = j; b < n; b++) if (!done[a][b]) gain += (us[a + 1] - us[a]) * (ws[b + 1] - ws[b]);
          const size = (us[k + 1] - us[i]) * (ws[n] - ws[j]);
          if (gain > best.gain + 0.01 || (gain > best.gain - 0.01 && size > best.size)) best = { gain, size, at: [i, k + 1, j, n] };
        }
    if (best.gain < 3) break;
    const [i, k, j, n] = best.at;
    for (let a = i; a < k; a++) for (let b = j; b < n; b++) done[a][b] = true;
    out.push({ u0: us[i], u1: us[k], w0: ws[j], w1: ws[n] });
  }
  return out;
}

const casing = { finish: trim, wide: 0.11, out: 0.04 } as const, ledge = { finish: trim, high: 0.07, out: 0.07, horn: 0.05 } as const;
const sash = (w: number, h: number, cols = 1, lights: readonly [number, number] = [1, 1]): Opening =>
  punched({ w, h, deep: 0.09, cols, stone: 0.12, stoneFinish: trim, surround: casing, sill: ledge, fill: { kind: "sash", finish: trim, frame: 0.05, bar: 0.022, lights, hung: true } });
const door = woodDoors({ w: 1.05, h: 2.25, deep: 0.12, surround: { finish: trim, wide: 0.13, out: 0.04, moulded: false }, doors: { finish: "wood", leaves: 1, leaf: 2.08 } });
const garageDoor = woodDoors({ w: 2.5, h: 2.15, deep: 0.08, surround: { finish: trim, wide: 0.1, out: 0.03, moulded: false }, doors: { finish: trim, leaves: 1, leaf: 2.15 } });

type House = { ring: Pt[]; levels: number; door?: Pt; faces: number; shop: boolean };
export const houses: readonly House[] = map.houses.map(({ ring: flatRing, levels, door, faces, shop }: { ring: number[]; levels: number; door?: number[]; faces?: number; shop?: number }) => {
  const ring: Pt[] = [];
  for (let i = 0; i < flatRing.length; i += 2) ring.push([flatRing[i] / 100, flatRing[i + 1] / 100]);
  let way = faces;
  if (way === undefined) {
    // No door is known, so the longest wall is the front.
    let long = 0;
    ring.forEach(([x, z], i) => {
      const [a, b] = ring[(i + 1) % ring.length], l = Math.hypot(a - x, b - z);
      if (l > long) (long = l), (way = (Math.atan2(b - z, a - x) * 180) / Math.PI);
    });
  }
  return { ring, levels, faces: way!, shop: !!shop, ...(door && { door: [door[0] / 100, door[1] / 100] as Pt }) };
});

/** One house: its own small plan, the tones of its paint, and the porch as a part. */
export function houseOf(house: House, ground: (x: number, z: number) => number): { plan: HallPlan; tones: Map<string, Vec>; low: Pt[][] } {
  const { ring, faces: way, levels } = house;
  const [x0, z0] = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
  const roll = dice(x0 * 73 + z0 * 179);
  const f = facing(x0, 0, z0, way);
  const local = ([x, z]: Pt): Pt => [(x - x0) * f.nz - (z - z0) * f.nx, (x - x0) * f.nx + (z - z0) * f.nz];
  const world = (u: number, w: number): Pt => { const p = f.at(u, 0, w); return [p[0], p[2]]; };
  const parts = patches(ring.map(local));
  const main = parts[0] ?? { u0: -3, u1: 3, w0: -3, w1: 3 };
  const heights = ring.map(([x, z]) => ground(x, z));
  const [lowest, highest] = [Math.min(...heights), Math.max(...heights)];
  const size = parts.reduce((s, p) => s + sizeOf(p), 0);
  const kind = size < 75 && !house.door ? "garage" : levels > 2 || size > 480 ? "flats" : "house";
  const floor = kind === "garage" ? highest + 0.08 : highest + (kind === "flats" ? 0.25 : 0.35 + roll() * 0.3);
  const outline = (p: Patch) => rect(...world((p.u0 + p.u1) / 2, (p.w0 + p.w1) / 2), p.u1 - p.u0, p.w1 - p.w0, way);
  const tones = new Map<string, Vec>([[keyOf(siding), pick(paints, roll())], [keyOf(shakes), pick(paints, roll())], [keyOf(brick), pick(bricks, roll())], [keyOf(roofing), pick(roofs, roll())], [keyOf(trim), pick(trims, roll())]]);
  const masses: Mass[] = [], extra: Part[] = [], low: Pt[][] = [];
  const at = house.door && local(house.door);

  /** Places for windows along a wall, clear of the ends and of the door. */
  const spread = (length: number, gap: number, skip: readonly number[] = []) => {
    const n = Math.max(1, Math.floor((length - 0.7) / gap));
    return Array.from({ length: n }, (_, i) => (length * (i + 0.5)) / n).filter((u) => length > 1.7 && skip.every((s) => Math.abs(s - u) > 1.25));
  };
  const lengths = (p: Patch) => [p.u1 - p.u0, p.w1 - p.w0, p.u1 - p.u0, p.w1 - p.w0];
  const isFront = (p: Patch) => !!at && Math.abs(p.w1 - at[1]) < 0.5 && at[0] > p.u0 && at[0] < p.u1;

  if (kind === "garage") {
    for (const p of parts) masses.push({
      name: "garage", outline: outline(p), walls: siding,
      roof: gable({ eave: floor + 2.5, pitch: 26, along: lengths(p)[0] >= lengths(p)[1] ? way + 90 : way, cover: roofing, caps: null, over: 0.25, overRake: 0.25, edge: trim, soffit: trim, gutter: null, thick: 0.12 }),
      faces: p === main && lengths(p)[0] > 3 ? [{ on: 0, rows: [row(0, spread(lengths(p)[0], 3.1), garageDoor)] }] : [],
    });
  } else if (kind === "flats") {
    // One mass on the whole outline, so that the parapet runs round it once.
    const storey = 3, top = floor + levels * storey, window = sash(1.5, 1.45, 2);
    const lines = ring.map(([x, z], i): FaceSpec => {
      const [a, b] = ring[(i + 1) % ring.length], l = Math.hypot(a - x, b - z);
      const [nx, nz] = [(b - z) / l, -(a - x) / l], front = nx * f.nx + nz * f.nz > 0.7;
      const d = house.door, u = d ? ((d[0] - x) * (a - x) + (d[1] - z) * (b - z)) / l : -1, off = d ? Math.abs((d[0] - x) * nx + (d[1] - z) * nz) : 9;
      // Windows are placed from the left as seen from outside, which is the far end of the side.
      const doorAt = front && off < 0.5 && u > 0 && u < l ? [l - u] : [];
      const rows: Row[] = Array.from({ length: levels }, (_, k) => house.shop && front && k === 0
        ? row(0.35, spread(l, 3.4, doorAt), storefront({ w: 2.7, h: 2.2, deep: 0.12, cols: 2, stone: 0.07, stoneFinish: "metal", fill: { kind: "sash", finish: "metal", frame: 0.05 } }))
        : row(k * storey + 0.85, spread(l, front ? 3.1 : 3.6, k ? [] : doorAt), window));
      if (doorAt.length) rows.push(row(0, doorAt, glassDoors({ w: 1.7, h: 2.4, deep: 0.2, surround: null, doors: { leaf: 2.15, leaves: 2, finish: "metal" } })));
      return { on: i, rows };
    });
    masses.push({ name: "flats", outline: ring, walls: brick, bases: [{ to: 0.05, finish: stone, out: 0.04 }], roof: flat({ y: top + 0.25, parapet: 0.6, copingHigh: 0.12, copingOut: 0.05, coping: stone, cover: "gravel" }), bands: [{ y: top - floor + 0.1, high: 0.16, out: 0.05, finish: stone }], faces: lines });
    if (at) extra.push(steps({ at: house.door!, faces: way, wide: 2.2, top: floor, landing: 1.3, rails: null }));
  } else {
    const [wide, deep] = [main.u1 - main.u0, main.w1 - main.w0];
    const small = size < 150 && roll() < 0.55;
    const form = roll(), storeys = small ? 1 : 2, storey = 2.85;
    const eave = floor + (small ? 3.05 : 5.75);
    const wallKind = roll();
    const lower = wallKind < 0.55 ? brick : wallKind < 0.82 ? siding : shakes, upper = wallKind < 0.3 ? brick : wallKind < 0.45 ? shakes : siding;
    const edges: Edges = { cover: roofing, caps: null, over: 0.45, overRake: 0.4, edge: trim, soffit: trim, gutter: trim, thick: 0.18 };
    const lights = pick([[1, 1], [2, 2], [3, 1]] as const, roll());
    const tall = sash(0.95, 1.55, 1, lights), pair = sash(1.9, 1.5, 2, lights), upstairs = sash(0.9, 1.4, 1, lights), attic = sash(0.8, 1, 1, lights);
    const steepness = (span: number) => Math.min(small ? 38 : 40, Math.max(20, (Math.atan(4.4 / (span / 2)) * 180) / Math.PI));
    const ridge = form < 0.34 ? "hip" : form < 0.68 ? "front" : "side";
    /** Is a place on side `i` of a patch, `t` from its left end, clear of the other patches? */
    const open = (p: Patch, i: number, t: number) => {
      const [u, w] = [[p.u0 + t, p.w1 + 0.3], [p.u0 - 0.3, p.w0 + t], [p.u1 - t, p.w0 - 0.3], [p.u1 + 0.3, p.w1 - t]][i];
      return !parts.some((q) => q !== p && u > q.u0 - 0.75 && u < q.u1 + 0.75 && w > q.w0 - 0.75 && w < q.w1 + 0.75);
    };
    const walls = (p: Patch, high: number): FaceSpec[] => lengths(p).map((l, i) => {
      const free = (list: number[]) => list.filter((t) => open(p, i, t));
      const doorAt = i === 0 && isFront(p) ? [at![0] - p.u0] : [];
      const rows: Row[] = [];
      for (let k = 0; k < high; k++) rows.push(row(k * storey + (k ? 0.75 : 0.8), free(spread(l, i % 2 ? 3.6 : k ? 2.5 : 3.1, k ? [] : doorAt)), k ? upstairs : l > 5 && i === 0 ? pair : tall));
      if (doorAt.length) rows.push(row(0, doorAt, door));
      // A window under the gable.
      const gabled = p === main && ((ridge === "front" && i % 2 === 0) || (ridge === "side" && i % 2 === 1));
      if (gabled && l > 6) rows.push(row(eave - floor + 0.45, [l / 2], attic));
      return { on: i, rows };
    });
    parts.forEach((p, n) => {
      const [w, d] = lengths(p), big = n === 0 || (sizeOf(p) > sizeOf(main) * 0.45 && Math.min(w, d) > 4.5);
      const high = big ? eave : floor + 2.75;
      const along = n === 0 ? (ridge === "front" ? way : way + 90) : p.w1 > main.w1 - 0.3 || p.w0 < main.w0 + 0.3 ? way : way + 90;
      const roof = !big ? hip({ eave: high, pitch: 16, ...edges, over: 0.3 })
        : n === 0 && ridge === "hip" ? hip({ eave, pitch: Math.min(32, steepness(Math.min(wide, deep))), ...edges, over: 0.6 })
        : gable({ eave: high, pitch: steepness(along === way ? w : d), along, ...edges });
      masses.push({ name: "house", outline: outline(p), walls: big && storeys > 1 ? upper : lower, bases: [{ to: -0.12, finish: stone, out: 0.03 }, ...(big && storeys > 1 ? [{ to: 2.75, finish: lower }] : [])], bands: big && storeys > 1 && lower !== upper ? [{ y: 2.68, high: 0.17, out: 0.045, finish: trim }] : [], roof, faces: walls(p, big ? storeys : 1) });
    });
    if (ridge !== "front" && wide > 6.5) {
      // Dormers over the front, half way up the slope.
      const span = ridge === "hip" ? Math.min(wide, deep) : deep, pitch = (ridge === "hip" ? Math.min(32, steepness(span)) : steepness(span)) * (Math.PI / 180);
      const back = Math.min(1.5, span * 0.16), base = eave + back * Math.tan(pitch);
      const spots = wide > 11 && ridge === "side" ? [-wide * 0.24, wide * 0.24] : [0];
      for (const u of spots) masses.push(dormer({
        at: world((main.u0 + main.u1) / 2 + u, main.w1 - back), faces: way, wide: 1.9, deep: Math.max(1.2, span / 2 - back - 0.3), foot: base - 0.3, sill: base + 0.22, eave: base + 1.45,
        walls: upper === brick ? siding : upper, put: sash(1, 1.05, 1, lights), roof: gable({ eave: base + 1.45, pitch: 32, along: way, ...edges, over: 0.2, overRake: 0.22, gutter: null, thick: 0.1 }),
      }));
    }
    if (roll() < 0.8) masses.push(chimney({ at: world(roll() < 0.5 ? main.u0 + 0.5 : main.u1 - 0.5, (main.w0 + main.w1) / 2 + (roll() - 0.5) * deep * 0.3), size: [0.75, 0.95], foot: eave - 1, top: eave + Math.tan((steepness(Math.min(wide, deep)) * Math.PI) / 180) * Math.min(wide, deep) * 0.5 + 0.5, turn: way, style: "plain", walls: brick }));
    const host = parts.find(isFront);
    if (at && host && host.u1 - host.u0 > 3) {
      const span = host.u1 - host.u0, full = span < 9.5 && roll() < 0.7, out = 2.2;
      const a = full ? host.u0 + 0.05 : Math.max(host.u0, at[0] - 1.9), b = full ? host.u1 - 0.05 : Math.min(host.u1, at[0] + 1.9);
      const [u, w] = [(a + b) / 2, host.w1 + out / 2];
      const under = floor + 2.55;
      masses.push({
        name: "porch roof", outline: rect(...world(u, w - 0.05), b - a, out + 0.1, way), foot: under - 0.28, soffit: trim, walls: trim,
        roof: full || b - a > 5 ? shed({ eave: under, pitch: 13, falls: way, ...edges, over: 0.3, overRake: 0.25 }) : gable({ eave: under, pitch: 30, along: way, ...edges, over: 0.25, overRake: 0.3 }),
      });
      masses.push({ name: "porch", outline: rect(...world(u, w - 0.1), b - a, out + 0.2, way), walls: lower === brick ? brick : stone, foot: lowest - 1, roof: flat({ y: floor - 0.03, parapet: 0, cover: stone }) });
      extra.push(porch(f, a, b, host.w1 + out, floor, under - 0.28, at[0], roll() < 0.5, lower === brick));
      extra.push(steps({ at: world(at[0], host.w1 + out), faces: way, wide: 1.5, top: floor, landing: 0.25, tread: 0.28, riser: 0.17, rails: null }));
      low.push(rect(...world(u, w), b - a, out, way));
    } else if (at) extra.push(steps({ at: house.door!, faces: way, wide: 1.6, top: floor, landing: 1, rails: null }));
  }
  return { plan: hallPlan({ name: "Hill house", floor, walls: siding, masses, parts: extra }), tones, low };
}

/** Posts, on brick piers or without, and a rail that leaves room for the steps. */
const porch = (f: Frame, a: number, b: number, w: number, floor: number, top: number, door: number, piers: boolean, brickwork: boolean): Part => ({ sink }) => {
  const g = f.shift(0, floor, w - 0.2), n = Math.max(1, Math.round((b - a) / 2.9));
  const posts = Array.from({ length: n + 1 }, (_, i) => a + 0.18 + ((b - a - 0.36) * i) / n).filter((u, i) => i === 0 || i === n || Math.abs(u - door) > 1);
  const high = top - floor;
  for (const u of posts) {
    if (piers) {
      block(sink, brickwork ? brick : stone, g, [u - 0.22, u + 0.22], [0, 0.95], [-0.22, 0.22], { back: true, bottom: false });
      block(sink, stone, g, [u - 0.25, u + 0.25], [0.95, 1.02], [-0.25, 0.25], { back: true });
    }
    block(sink, trim, g, [u - 0.11, u + 0.11], [piers ? 1.02 : 0, high], [-0.11, 0.11], { back: true, bottom: false, top: false });
    if (!sink.far) block(sink, trim, g, [u - 0.16, u + 0.16], [high - 0.12, high], [-0.16, 0.16], { back: true });
  }
  if (sink.far) return;
  sink.quiet = true;
  posts.slice(1).forEach((v, i) => {
    const u = posts[i];
    if (door > u && door < v) return;
    for (const y of [0.12, 0.86]) block(sink, trim, g, [u, v], [y, y + 0.07], [-0.035, 0.035], { back: true });
    const count = Math.round((v - u) / 0.16);
    for (let k = 1; k < count; k++) block(sink, trim, g, [u + ((v - u) * k) / count - 0.02, u + ((v - u) * k) / count + 0.02], [0.19, 0.86], [-0.02, 0.02], { back: true, top: false, bottom: false });
  });
  sink.quiet = false;
};

const middleOf = (ring: readonly Pt[]): Pt => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
/** Streets and alleys part the houses into rows. Each row is one model. */
const columns = [-772, -667, -561], rows = [-262, -203, -141, -87, -43, -1, 75, 152];
const groups = new Map<string, House[]>();
for (const house of houses) {
  const [x, z] = middleOf(house.ring);
  const key = `${columns.filter((c) => x > c).length} ${rows.filter((r) => z > r).length}`;
  (groups.get(key) ?? groups.set(key, []).get(key)!).push(house);
}

/** Buildings of the district map that are drawn here now. */
const claimed = districtSites.filter(({ ring, name }) => {
  const [x, z] = middleOf(ring.map(([a, b]): Pt => [a, b]));
  return inHill(x, z) && x < HILL_EDGE && !/Moxy/i.test(name ?? "");
}).map(({ id }) => id);

export const houseSites: readonly HallSite[] = [...groups].map(([key, list], i) => {
  const built = list.map((house) => houseOf(house, measured));
  return hallSite({
    name: "Hill houses " + key, floor: 0, walls: siding, masses: [],
    parts: built.map(({ plan, tones }): Part => (site) => { drawHall(plan, painted(site.sink, tones), site.ground); }),
  }, {
    rings: list.map(({ ring }) => ring.map(([x, z]) => ({ x, z }))),
    low: built.flatMap(({ low }) => low.map((ring) => ring.map(([x, z]) => ({ x, z })))),
    ...(i === 0 && { footprints: claimed, ownWalls: true }),
  });
});
