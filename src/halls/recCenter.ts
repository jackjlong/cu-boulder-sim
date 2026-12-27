import { courts, deck, fenced, halfway, inner, midway } from "./parts/recCourts.ts";
import { ShapeUtils, Vector2 } from "three";
import {
  block, blocks, box, flat, Frame, glassDoors, lamp, loggia, plant, portal, punched, railing, ribbon, row, scanned, serviceDoor, storefront, turnedShaft, wall,
  type FaceSpec, type Finish, type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane, type Sink, type Vec,
} from "../kit/index.ts";
import { arcades, capitals, framed, openHall, piers } from "./parts/science.ts";

// Student Recreation Center, 1973, rebuilt in front in 2014. Outline: survey way/46275951. Roofs: laser scan, 2020.
// The pool's outline is survey way/1355702004, and the three courts on the roof are ways 1357075108 to 1357075110.
// One solved photograph, REC-rec-2018, for the entrance (to 0.3 m). REC-rec-2015 is a stitched panorama of the pool side, read by
// proportion between measured eaves and ground (to about 0.3 m).
// Guesses: the windows of the big halls to the east and north.

const floor = -4.4; // scan: the plaza at the door
const up = (y: number) => y - floor;
const stone = "limestone" as const, concrete = "concrete" as const;
const band = (y0: number, y1: number, out = 0.05) => ({ y: up(y0), high: y1 - y0, out, finish: stone });
const edge = { over: 0.3, edge: "metal" } as const;

const pane = (w: number, h: number, more: Partial<Opening> = {}): Opening =>
  punched({ w, h, deep: 0.24, surround: { finish: stone, wide: 0.17, head: 0.38, out: 0.05, foot: true }, sill: null, fill: { kind: "sash", frame: 0.06, lights: [1, 1] }, ...more });
const twin = (w: number, h: number, more: Partial<Opening> = {}): Opening => pane(w, h, { cols: 2, stone: 0.14, ...more });
const gate = (w: number): Opening => ({ w, h: 2.8, surround: null, lintel: { finish: "sandstoneRose", high: 0.44, out: 0.05, horn: 0.3 }, fill: { kind: "room", deep: 2.9, walls: "sandstoneThin", ceiling: "boarding", floor: concrete, back: [{ at: w / 2, sill: 0.35, put: storefront({ w: w - 0.35, h: 2.3, cols: 2 }) }] } });

/** Tile sloping from all four sides up to a flat roof, as the scan shows on every hall here. */
const skirt = (w: number, e: number, n: number, s: number, eave: number, sides = "nesw"): ScanPlane[] => ([[(w + e) / 2, eave, n, 38, 0], [e, eave, (n + s) / 2, 38, 90], [(w + e) / 2, eave, s, 38, 180], [w, eave, (n + s) / 2, 38, 270]] as const).filter((_, i) => sides.includes("nesw"[i]));
const skirted = (name: string, [w, e, n, s]: readonly [number, number, number, number], eave: number, top: number, faces: FaceSpec[], sides?: string): Mass[] => {
  const deep = (top - eave) / Math.tan((38 * Math.PI) / 180), on = (side: string) => ((sides ?? "nesw").includes(side) ? deep : 0);
  return [
    { name, outline: box(w, e, n, s), roof: scanned([...skirt(w, e, n, s, eave, sides), [(w + e) / 2, top - 0.12, (n + s) / 2, 0, 0]], edge), faces },
    { name: name + " deck", outline: box(w + on("w") - 0.05, e - on("e") + 0.05, n + on("n") - 0.05, s - on("s") + 0.05), foot: eave, walls: "metal", roof: flat({ y: top, parapet: 0.12, coping: "metal", copingHigh: 0.05 }) },
  ];
};

// The entrance range. Photo: a window every 3 m over the arcade.
const south = -101.35;
const entry: Row[] = [
  row(up(1.16), [89.63, 92.7, 95.75, 98.8, 101.85].map((x) => x - 87.2), pane(0.85, 1.9)),
  row(up(1.95), [107.5 - 87.2], pane(2.9, 1.45, { cols: 3, stone: 0.06, stoneFinish: "metal", surround: { finish: stone, wide: 0.2, head: 0.85, out: 0.1, foot: true } })),
];
// Its west side over the pool. The panorama gives the heights; the places were read from it for the old version of this hall.
const pool = (z: number) => z + 144;
const tall = [-137.46, -133.58, -129.7, -125.83, -121.92].map(pool);
const pit = -7.95;

const water = blocks({ high: 0.3, long: 0.3, mix: [{ color: [0.035, 0.24, 0.34], share: 2 }, { color: [0.045, 0.29, 0.39], share: 1 }], joint: [0.05, 0.3, 0.4], gap: 0.008, rough: 0, vary: 0.05 });
const court = (color: readonly [number, number, number]) => blocks({ high: 3, long: 6, mix: [{ color, share: 1 }], joint: color, gap: 0.001, rough: 0, vary: 0 });
const basin: readonly Pt[] = [
  [73, -142.6], [71, -141.7], [69.4, -139.7], [69, -137.3], [66.6, -134.7], [65.4, -131], [66.5, -127], [69.8, -123.8], [70.9, -120.9], [72.5, -119.5], [75.7, -119.1], [77.6, -117.5], [81.7, -116],
  [84.5, -117.4], [82.8, -119.3], [79.2, -120.2], [79.8, -123.6], [79.1, -126.9], [79.5, -129.2], [82.6, -129.2], [83.2, -130.5], [82.6, -132.2], [79.5, -135.7], [80.5, -136.7], [79.4, -139.1], [75.9, -142.2],
];
/** The pool, in the shape of a buffalo: water and a stone rim. */
const buffalo: Part = ({ sink, wall: stop }) => {
  const y = pit + 0.21, round = [...basin, basin[0]];
  for (const [a, b, c] of ShapeUtils.triangulateShape(basin.map(([x, z]) => new Vector2(x, z)), [])) sink.face(water, [a, b, c].map((i): Vec => [basin[i][0], y, basin[i][1]]), [0, 1, 0]);
  for (let i = 1; i < round.length; i++) {
    const [a, b] = [round[i - 1], round[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / long, nz = -(b[0] - a[0]) / long;
    // The outline runs so that this points out of the water.
    const s = signed ? 1 : -1, o = 0.38 * s;
    const p = (q: Pt, k: number, h: number): Vec => [q[0] + nx * k, h, q[1] + nz * k];
    sink.face(stone, [p(a, 0, y + 0.05), p(b, 0, y + 0.05), p(b, o, y + 0.05), p(a, o, y + 0.05)], [0, 1, 0]);
    if (!sink.far) sink.face(stone, [p(a, o, y - 0.3), p(b, o, y - 0.3), p(b, o, y + 0.05), p(a, o, y + 0.05)], [nx * s, 0, nz * s]);
  }
  stop(basin.map(([x, z]) => [x, z] as const));
};
const signed = basin.reduce((sum, [x, z], i) => { const [u, v] = basin[(i + 1) % basin.length]; return sum + x * v - u * z; }, 0) > 0;

/** The concrete court round the pool, with its sunshades and hoop. The places are those of the older build, from aerial photographs. */
const bank0 = [[60.3, -149.7, -7.2], [63.1, -146, -7], [63.1, -134, -7], [62.9, -128, -6.8], [63.8, -123, -6.7], [66.2, -118.4, -6.5], [69.6, -113.6, -6.8], [74, -110.2, -7], [79, -108.7, -7.2], [83.3, -108.5, -7.3]] as const;
const court0: readonly Pt[] = [[87.15, -149.75], [87.15, -111.2], ...[...bank0].reverse().map(([x, z]) => [x, z] as const)];
/** For the map: the water, and the fenced court round it. */
export const buffPool = basin.map(([x, z]) => [x, z]), poolYard = court0.map(([x, z]) => [x, z]);
const poolCourt: Part = ({ sink, step }) => {
  const y = pit + 0.16, ring = court0.map(([x, z]) => new Vector2(x, z)), hole = basin.map(([x, z]) => new Vector2(x, z)), all = [...court0, ...basin];
  for (const ids of ShapeUtils.triangulateShape(ring, [hole])) sink.face(concrete, ids.map((i): Vec => [all[i][0], y, all[i][1]]), [0, 1, 0]);
  step(court0, () => y);
  const slab = (x: number, z: number, wide: number, deep: number, from: number, to: number, finish: Parameters<typeof sink.face>[0]) => {
    const [w, e, n, s] = [x - wide / 2, x + wide / 2, z - deep / 2, z + deep / 2];
    sink.face(finish, [[w, to, n], [w, to, s], [e, to, s], [e, to, n]], [0, 1, 0]); sink.face(finish, [[w, from, n], [e, from, n], [e, from, s], [w, from, s]], [0, -1, 0]);
    sink.face(finish, [[w, from, s], [e, from, s], [e, to, s], [w, to, s]], [0, 0, 1]); sink.face(finish, [[e, from, n], [w, from, n], [w, to, n], [e, to, n]], [0, 0, -1]);
    sink.face(finish, [[e, from, s], [e, from, n], [e, to, n], [e, to, s]], [1, 0, 0]); sink.face(finish, [[w, from, n], [w, from, s], [w, to, s], [w, to, n]], [-1, 0, 0]);
  };
  for (const [x, z] of [[65.6, -122.4], [64.9, -139], [69, -146], [82, -145], [72, -115]] as const) {
    const n = sink.far ? 5 : 10, at = (i: number): Vec => [x + 1.77 * Math.cos((i / n) * Math.PI * 2), y + 2.3, z + 1.77 * Math.sin((i / n) * Math.PI * 2)];
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      sink.face(yellow, [at(i), at(i + 1), [x, y + 2.8, z]], [Math.cos(a) * 0.28, 1, Math.sin(a) * 0.28]);
      if (!sink.far) sink.face(yellow, [at(i), at(i + 1), [x, y + 2.79, z]], [-Math.cos(a) * 0.28, -1, -Math.sin(a) * 0.28]);
    }
    if (sink.far) continue;
    slab(x, z, 0.07, 0.07, y, y + 2.75, "metal"); slab(x, z, 1.4, 1.4, y + 0.68, y + 0.77, stone);
  }
  if (sink.far) return;
  slab(64.25, -131, 0.12, 0.12, y, y + 2.7, "metal"); slab(64.95, -131, 1.5, 0.11, y + 2.58, y + 2.69, "metal"); slab(65.7, -131, 0.07, 1.88, y + 2.2, y + 3.3, stone);
  for (const s of [-1, 1]) slab(66.02, -131 + s * 0.23, 0.46, 0.03, y + 2.44, y + 2.47, "sandstoneRose");
  slab(66.25, -131, 0.03, 0.46, y + 2.44, y + 2.47, "sandstoneRose");
};
const yellow = blocks({ high: 3, long: 3, mix: [{ color: [0.78, 0.42, 0.04], share: 1 }], joint: [0.78, 0.42, 0.04], gap: 0.001, rough: 0, vary: 0 });

/** Two tall wall lamps: a pale glass between black caps, 1.2 m high. */
const sconces: Part = ({ sink }) => {
  if (sink.far) return;
  for (const x of [103.08, 109.95]) {
    const f = new Frame([x, 0, -97.85], 0, 1);
    block(sink, "whitePaint", f, [-0.08, 0.08], [-2.5, -1.4], [0, 0.14]);
    for (const y of [-2.6, -2.15, -1.8, -1.42]) { const cap = y === -2.6 || y === -1.42; block(sink, "black", f, [-0.1, 0.1], [y, y + (cap ? 0.1 : 0.02)], [0, 0.16], { bottom: true }); }
  }
};

// The courts on the roof. Read from CU's photograph of the portable nets: a grey-green court in a muted green surround, white tennis
// lines, light blue pickleball lines that break where they meet the white ones, black wheeled nets parallel to the tennis net, a low
// painted wall with a tall black fence on it, a second such wall between two courts, and black poles with flat lights.
// Pickleball sizes are regulation: 6.10 by 13.41 m, no-volley lines 2.13 m from a net 0.91 m high at the posts and 0.86 m in the middle.
// Unverified: that all three courts are marked alike, `halfway`, which gap the inner wall stands in and where it opens, the height of the
// walls, and the number, height and places of the lights. No wire is drawn in the fence, because it would shimmer from the air.
const surround = court([0.12, 0.2, 0.14]), playing = court([0.165, 0.195, 0.175]), blue = court([0.27, 0.46, 0.76]), painted = court([0.24, 0.3, 0.27]);

const level = new Frame([0, 0, 0], 0, 1);
/** An upright box between two corners in plan. */
const solid = (sink: Sink, finish: Finish, w: number, e: number, n: number, s: number, y0: number, y1: number, bottom = false) =>
  block(sink, finish, level, [w, e], [y0, y1], [n, s], { back: true, bottom });
const pad = (sink: Sink, finish: Finish, w: number, e: number, n: number, s: number, y: number) => sink.face(finish, [[w, y, n], [w, y, s], [e, y, s], [e, y, n]], [0, 1, 0]);

/** The surfaces and lines. Surfaces lie side by side and never over each other, and the far view lifts its lines, so nothing flickers from the air. */
const markings: Part = ({ sink }) => {
  const y = sink.far ? deck + 0.06 : deck, top = y + (sink.far ? 0.12 : 0.024), half = sink.far ? 0.05 : 0.025;
  const n = midway - 11.89, s = midway + 11.89;
  pad(sink, surround, fenced.w, fenced.e, fenced.n, n, y); pad(sink, surround, fenced.w, fenced.e, s, fenced.s, y);
  const edges = [fenced.w, ...courts.flatMap((x) => [x - 5.49, x + 5.49]), fenced.e];
  for (let i = 1; i < edges.length; i++) pad(sink, i % 2 ? surround : playing, edges[i - 1], edges[i], n, s, y);
  /** A line along x or z, measured from the middle of a court, with a gap at each cut. */
  const line = (finish: Finish, x: number, way: "x" | "z", off: number, from: number, to: number, cuts: readonly number[] = []) => {
    const [a, b] = from < to ? [from, to] : [to, from], stops = [a - half, ...[...cuts].sort((p, q) => p - q).flatMap((c) => [c - 0.1, c + 0.1]), b + half];
    for (let i = 0; i < stops.length; i += 2)
      if (way === "z") pad(sink, finish, x + off - half, x + off + half, midway + stops[i], midway + stops[i + 1], top);
      else pad(sink, finish, x + stops[i], x + stops[i + 1], midway + off - half, midway + off + half, top);
  };
  for (const x of courts) {
    for (const u of [-5.49, -4.115, 4.115, 5.49]) line("whitePaint", x, "z", u, -11.89, 11.89);
    for (const v of [-11.89, 11.89]) line("whitePaint", x, "x", v, -5.49, 5.49);
    for (const v of [-6.4, 6.4]) line("whitePaint", x, "x", v, -4.115, 4.115);
    line("whitePaint", x, "z", 0, -6.4, 6.4);
    for (const d of [-1, 1]) {
      const near = halfway - 6.705, far = halfway + 6.705, volley = [halfway - 2.134, halfway + 2.134];
      for (const u of [-3.05, 3.05]) line(blue, x, "z", u, d * near, d * far, [d * 6.4, d * 11.89]);
      line(blue, x, "x", d * near, -3.05, 3.05, [0]); line(blue, x, "x", d * far, -3.05, 3.05);
      line(blue, x, "x", d * volley[0], -3.05, 3.05, [0]); line(blue, x, "x", d * volley[1], -3.05, 3.05);
      // The centre line toward the tennis net falls on the white one, which serves for both.
      line(blue, x, "z", 0, d * volley[1], d * far, [d * 11.89]);
    }
  }
};

/** An open net along x: strands, a white tape that sags to the middle, and a white strap there. */
const net = (sink: Sink, x: number, z: number, o: { half: number; ends: number; middle: number; foot: number; mesh: number; rows: number }) => {
  const high = (u: number) => o.middle + ((o.ends - o.middle) * Math.abs(u)) / o.half, y = deck;
  const both = (finish: Finish, points: readonly Vec[]) => { sink.face(finish, points, [0, 0, 1]); sink.face(finish, points, [0, 0, -1]); };
  const strip = (finish: Finish, u0: number, u1: number, v: (u: number) => number, thick: number) => both(finish, [[x + u0, y + v(u0), z], [x + u1, y + v(u1), z], [x + u1, y + v(u1) + thick, z], [x + u0, y + v(u0) + thick, z]]);
  for (const [a, b] of [[-o.half, 0], [0, o.half]] as const) {
    // The tape, folded over the cord.
    const at = (u: number, down: number, w: number): Vec => [x + u, y + high(u) - down, z + w], t = 0.02;
    sink.face("whitePaint", [at(a, 0, -t), at(b, 0, -t), at(b, 0, t), at(a, 0, t)], [0, 1, 0]);
    for (const w of [-t, t]) sink.face("whitePaint", [at(a, 0, w), at(b, 0, w), at(b, 0.06, w), at(a, 0.06, w)], [0, 0, w]);
    if (sink.far) continue;
    strip("black", a, b, () => o.foot, 0.035);
    sink.quiet = true;
    for (let i = 1; i < o.rows; i++) strip("black", a, b, (u) => o.foot + ((high(u) - o.foot) * i) / o.rows, 0.007);
    sink.quiet = false;
  }
  if (sink.far) return;
  sink.quiet = true;
  const count = Math.round((o.half * 2) / o.mesh);
  for (let i = 1; i < count; i++) {
    const u = -o.half + (i * o.half * 2) / count, t = 0.0035;
    both("black", [[x + u - t, y + o.foot, z], [x + u + t, y + o.foot, z], [x + u + t, y + high(u) - 0.05, z], [x + u - t, y + high(u) - 0.05, z]]);
  }
  sink.quiet = false;
  solid(sink, "whitePaint", x - 0.025, x + 0.025, z - 0.012, z + 0.012, y + o.foot, y + o.middle - 0.03);
};

/** A caster that rolls along z. */
const caster = (sink: Sink, x: number, z: number) => {
  const r = 0.05, t = 0.016, at = (i: number, u: number): Vec => [x + u, deck + r + r * Math.sin((i / 8) * Math.PI * 2), z + r * Math.cos((i / 8) * Math.PI * 2)];
  for (const u of [-t, t]) sink.face("steel", Array.from({ length: 8 }, (_, i) => at(i, u)), [u, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * Math.PI * 2; sink.face("black", [at(i, -t), at(i + 1, -t), at(i + 1, t), at(i, t)], [0, Math.sin(a), Math.cos(a)]); }
};

const nets: Part = ({ sink }) => {
  for (const x of courts) {
    net(sink, x, midway, { half: 6.4, ends: 1.07, middle: 0.914, foot: 0.04, mesh: 0.16, rows: 7 });
    for (const u of [-6.4, 6.4]) solid(sink, "black", x + u - 0.04, x + u + 0.04, midway - 0.04, midway + 0.04, deck, deck + 1.1);
    for (const d of [-1, 1]) {
      const z = midway + d * halfway;
      net(sink, x, z, { half: 3.35, ends: 0.914, middle: 0.864, foot: 0.2, mesh: 0.1, rows: 8 });
      solid(sink, "black", x - 3.35, x + 3.35, z - 0.025, z + 0.025, deck + 0.11, deck + 0.16, !sink.far);
      if (sink.far) continue;
      for (const u of [-3.35, 3.35]) {
        solid(sink, "black", x + u - 0.03, x + u + 0.03, z - 0.5, z + 0.5, deck + 0.1, deck + 0.16, true);
        solid(sink, "black", x + u - 0.035, x + u + 0.035, z - 0.03, z + 0.03, deck + 0.16, deck + 0.93);
        // The black sleeve that holds each end of the net.
        const w = u < 0 ? u : u - 0.16;
        solid(sink, "black", x + w, x + w + 0.16, z - 0.008, z + 0.008, deck + 0.2, deck + 0.85, true);
        for (const v of [-0.45, 0.45]) caster(sink, x + u, z + v);
      }
      caster(sink, x, z);
    }
  }
};

/** The low painted wall round the courts and between two of them, with posts and rails on it. */
const cage: Part = ({ sink }) => {
  const { w, e, n, s } = fenced, sill = deck + 0.6, top = 6.2, t = 0.1;
  const run = (way: "x" | "z", at: number, from: number, to: number) => {
    const bar = (finish: Finish, half: number, y0: number, y1: number, a = from, b = to, bottom = false) =>
      way === "x" ? solid(sink, finish, a, b, at - half, at + half, y0, y1, bottom) : solid(sink, finish, at - half, at + half, a, b, y0, y1, bottom);
    bar(painted, t, 2.6, sill);
    for (const y of sink.far ? [top - 0.06] : [sill + 0.08, (sill + top) / 2, top - 0.06]) bar("black", 0.025, y, y + 0.05, from, to, !sink.far);
    const bays = Math.max(1, Math.round((to - from) / (sink.far ? 6 : 3)));
    for (let i = 0; i <= bays; i++) { const u = from + ((to - from) * i) / bays; bar("black", 0.05, sill, top + 0.04, u - 0.05, u + 0.05); }
  };
  // The stair house closes the north-east corner, and its door opens onto the east court.
  run("x", n, w, e + 0.3); run("x", s, w, e); run("z", w, n, s); run("z", e, -170.5, s);
  // A way through at the south end of the inner wall, since the stair reaches only the east court.
  run("z", inner, n, s - 2.6); run("z", inner, s - 1.3, s);
  solid(sink, "black", inner - 0.025, inner + 0.025, s - 2.6, s - 1.3, top - 0.06, top - 0.01, true);
};

/** Black poles with flat heads: four in a cross over the inner wall, and one on an arm at each side. */
const floodlights: Part = ({ sink }) => {
  const high = 10.6;
  const pole = (x: number, z: number, turns: readonly number[]) => {
    if (sink.far) solid(sink, "black", x - 0.07, x + 0.07, z - 0.07, z + 0.07, deck, high);
    else turnedShaft(sink, "black", [x, deck, z], [[0, 0.16], [0.05, 0.16], [0.05, 0.085], [high - deck, 0.065]], 8);
    for (const turn of turns) {
      const f = new Frame([x, high, z], 0, 1).turned(turn);
      block(sink, "black", f, [-0.03, 0.03], [-0.08, -0.02], [0, 0.3]);
      block(sink, "black", f, [-0.2, 0.2], [-0.07, 0], [0.24, 1], { back: true });
      if (sink.far) continue;
      sink.quiet = true;
      sink.face("whitePaint", [f.at(-0.15, -0.075, 0.32), f.at(0.15, -0.075, 0.32), f.at(0.15, -0.075, 0.94), f.at(-0.15, -0.075, 0.94)], [0, -1, 0]);
      sink.quiet = false;
    }
  };
  for (const z of [midway - 9, midway + 9]) {
    pole(inner + 0.3, z, [45, 135, 225, 315]);
    pole(fenced.w + 0.3, z, [270]); pole(fenced.e - 0.3, z, [90]);
  }
};
const bank = (long: number, gap: number, from = 2.6) => Array.from({ length: Math.floor((long - from * 2) / gap) + 1 }, (_, i) => from + i * gap);
const wide = (h: number): Opening => framed(2.9, h, { cols: 2, stone: 0.1, stoneFinish: "metal", surround: { finish: concrete, wide: 0.18, out: 0.05, foot: true } });

const arcade = arcades({ box: [87.05, 114, -106.3, -98.19], on: "s", runs: [{ mid: 95.12, w: 1.8, bays: 5, pier: 1.25, deep: 2.9, sill: floor + 0.02 }] });
const entrance = arcades({ box: [103.56, 109.36, -101.8, -97.72], on: "s", runs: [{ mid: 106.7, w: 4.6, deep: 0.5, sill: floor }] });

export const recCenter = openHall(
  {
    name: "Student Recreation Center", floor, walls: "sandstoneThin",
    masses: [
      // The rebuilt front: an arcade, a lettered portal and a hall above under a deep tile roof.
      {
        name: "arcade", outline: box(87.05, 114, -106.3, -98.19), roof: flat({ y: 0.1, parapet: 0.35, coping: stone, copingHigh: 0.16, copingOut: 0.06 }),
        bases: [{ to: up(-3.95), finish: stone, out: 0.07 }],
        faces: [
          {
            on: "s",
            rows: [
              row(0.02, [95.12 - 87.05], loggia({
                w: 1.8, h: 2.8, bays: 5, pier: 1.25, columns: null, deep: 2.9, surround: null, lintel: { finish: "sandstoneRose", high: 0.44, out: 0.05, horn: 0.3 },
                room: { walls: "sandstoneThin", ceiling: "boarding", floor: concrete, back: [0.95, 3.95, 7, 10.05, 13.05].map((at) => ({ at, sill: 0.35, put: storefront({ w: 1.95, h: 2.35, cols: 2 }) })) },
              })),
              row(0.35, [112.35 - 87.05], { ...gate(2.15), h: 2.5, fill: { kind: "sash", frame: 0.06, lights: [2, 1] }, deep: 0.7 }),
            ],
          },
          { on: "w", rows: [row(0.5, [2.2], pane(2.4, 2.3))] },
          { on: "e", rows: [row(0.4, [3, 6.2], pane(1.4, 2.5))] },
        ],
      },
      // The portal. Photo: a square stone frame round a flat arch, between piers of the wall.
      ...([[102.5, 103.62], [109.3, 110.6]] as const).map(([w, e], i): Mass => ({ name: "portal pier " + (i + 1), outline: box(w, e, -101.9, -97.85), roof: flat({ y: 1.4, parapet: 0.3, coping: stone, copingHigh: 0.18, copingOut: 0.07 }), bases: [{ to: up(-3.95), finish: stone, out: 0.07 }] })),
      { name: "portal head", outline: box(103.55, 109.37, -101.9, -97.85), foot: 0.5, roof: flat({ y: 1.4, parapet: 0.3, coping: stone, copingHigh: 0.18, copingOut: 0.07 }) },
      {
        name: "portal frame", outline: box(103.56, 109.36, -101.8, -97.72), walls: stone, roof: flat({ y: 0.6 }), bands: [band(-0.33, -0.27, 0.04), { ...band(0.42, 0.6, 0.1) }],
        faces: [{ on: "s", rows: [row(0, [3.14], portal({ w: 4.6, h: 3.43, head: "segment", rise: 0.4, surround: null, room: { deep: 0.5, walls: stone, ceiling: stone, floor: concrete, back: [{ at: 2.3, put: glassDoors({ w: 4.55, h: 3.38, surround: null, deep: 0.05, head: "segment", rise: 0.38, doors: { leaves: 5, leaf: 2.2 } }) }] } }))] }],
      },
      ...skirted("entrance range", [87.2, 111.55, -144, south], 5.65, 8.9, [
        { on: "s", rows: entry },
        {
          on: "w",
          rows: [
            row(up(-3.95), tall, twin(1.9, 2.5)), row(up(1.1), tall, twin(1.9, 2.3)),
            row([up(-3.55), up(1.65)], [pool(-141.31)], twin(1.35, 1.95)),
            row(up(1.2), [-109.4, -105.2].map(pool), twin(2.3, 1.85)),
            row(up(-7.75), [-141.31, -133.58, -129.7, -125.83].map(pool), twin(1.8, 1.95)), row(up(-7.9), [-137.46, -121.92].map(pool), glassDoors({ w: 1.7, h: 2.35 })),
            row(up(-3.9), [pool(-109)], pane(3, 2.3, { cols: 2, stone: 0.08 })),
          ],
          bands: [band(-5, -4.3)],
        },
        { on: "e", rows: [row([up(-4), up(1.2)], bank(42, 4), pane(1.6, 2.2))] },
      ]),
      ...skirted("entrance range, north", [93.4, 111.55, -155.2, -144], 5.65, 8.9, [], "e"),
      { name: "entrance range, low corner", outline: box(87.2, 94, -149.85, -143.8), roof: scanned([[92.4, 3.47, -149.27, 37.7, 270]], edge), faces: [{ on: "w", rows: [row(up(-3.6), [3], twin(1.35, 1.9))] }] },
      {
        name: "stair tower", outline: box(86.5, 92.2, -116.25, -110.8), roof: scanned([[90.76, 11.07, -113.13, 22.3, 90], [87.17, 11.59, -113.24, 18.1, 270]], { over: 0.3, overRake: 0.15, edge: "metal", spouts: [[3, 0.3]] }),
        faces: [
          { on: "w", rows: [row(up(7.5), [2.72], twin(2.2, 2.3)), row(up(0.65), [2.72], twin(2.2, 4.3, { rows: 2, cross: 0.08 })), row(up(-4.05), [2.72], twin(2.2, 2.35)), row(up(-7.75), [2.72], twin(1.2, 2))], bands: [band(-5, -4.4)] },
          { on: "s", rows: [row(up(7.8), [1.7], pane(0.6, 1.6))] },
        ],
      },
      { name: "pool terrace", outline: box(83.2, 87.25, -110.85, -98.6), roof: flat({ y: -4.32 }), bases: [{ to: up(-4.75), finish: "sandstoneThin" }], walls: stone },
      { name: "east annex", outline: box(111.4, 116.1, -135.8, -106.24), roof: flat({ y: 5.25, parapet: 0.25, coping: stone }), faces: [{ on: "s", rows: [row(up(1.55), [1.9], pane(0.85, 1.55))] }, { on: "e", rows: [row(up(-3.6), bank(29.5, 4), pane(2.6, 2.4, { cols: 2, stone: 0.08 })), row(up(1), bank(29.5, 4), pane(2.6, 2.2, { cols: 2, stone: 0.08 }))], bands: [band(-0.4, 0.05)] }] },
      // The west wing along the pool. Photo: two storeys of glass in a concrete frame under tile.
      ...skirted("west wing", [58, 108.75, -184.92, -149.81], -0.35, 2.45, [
        {
          on: "s", walls: concrete,
          rows: [
            row(up(-3.75), Array.from({ length: 6 }, (_, i) => 2.42 + i * 4.83), ribbon({ w: 4.42, h: 2.75, cols: 3, deep: 0.6, sill: null })),
            row(up(-7.88), Array.from({ length: 5 }, (_, i) => 2.42 + i * 4.83), storefront({ w: 4.42, h: 3.3, cols: 6, deep: 1.6 })), row(up(-7.88), [26.57], glassDoors({ w: 3.6, h: 3.3, deep: 1.6, surround: null, doors: { leaves: 4 } })),
          ],
        },
        { on: "w", rows: [row(up(-3.9), bank(35, 5), wide(2.3))] }, { on: "n", rows: [row(up(-3.9), bank(50.75, 5, 4.95), wide(2.3)), row(up(-5.2), [42.35], serviceDoor())] }, { on: "e", rows: [] },
      ], "nsw"),
      { name: "west wing plant", outline: box(81.7, 87.6, -178.6, -168.4), foot: 2.4, walls: "metal", roof: flat({ y: 4.75, parapet: 0.15 }) },
    ],
    parts: [
      buffalo, poolCourt, ...arcade.floors, ...entrance.floors,
      // The terrace over the pool, with its rail.
      ({ step, low }) => { step(box(83.2, 87.25, -110.85, -98.6), () => -4.32); low(box(83.2, 87.2, -110.75, -110.65)); low(box(83.25, 83.35, -110.7, -98.7)); },
      // Photo: dark letters over the arch, a tall lamp on either side of it, and two lamp posts on the plaza.
      capitals({ text: "STUDENT RECREATION CENTER", at: [106.46, -97.72], faces: 180, y: -0.21, high: 0.3, wide: 4.95 }), sconces,
      lamp({ at: [97.35, -90.1], high: 5.4 }), lamp({ at: [110.7, -94.1], high: 5.4 }),
      piers({ line: [58, -149.81, 87.1, -149.81], at: Array.from({ length: 7 }, (_, i) => [0.15 + i * 4.8, 0.34] as const), from: -8.1, to: -0.55, out: 0.16 }),
      // Photo: a curved concrete wall holds the bank back from the court, with the fence standing on it.
      ...bank0.slice(1).map(([x, z, y], i) => wall({ from: [bank0[i][0], bank0[i][1]], to: [x, z], thick: 0.35, top: y, finish: concrete })),
      railing({ path: bank0.map(([x, z], i) => [x, Math.max(bank0[i][2], bank0[Math.min(i + 1, bank0.length - 1)][2]), z] as const), high: 1.9, gap: 0.16, finish: "black" }),
      // Photo: a dark metal panel joins the upper and lower light of each tall bay.
      piers({ line: [87.2, -144, 87.2, south], at: tall.map((u) => [u, 1.9] as const), from: -1.28, to: 0.95, out: 0.04, finish: "metal" }),
      railing({ path: [[87, -4.32, -110.7], [83.3, -4.32, -110.7], [83.3, -4.32, -98.7]], high: 1.0, finish: "black" }),
      // Photo: low stone walls either side of the plaza steps.
      wall({ from: [109.9, -86.9], to: [119, -86.2], thick: 0.5, top: -3.75, finish: "sandstoneThin", cap: "panels" }), wall({ from: [94, -84.6], to: [100.6, -85.3], thick: 0.5, top: -3.75, finish: "sandstoneThin", cap: "panels" }),
      plant({ at: [100, -135], y: 8.9, size: [3, 1.4, 2.4], kind: "unit" }),
    ],
  },
  { footprints: ["CU Student Recreation Center"], clear: [[86, 120, -99, -74], [62, 88, -150, -107]] },
  { arcade: arcade.walls, "portal frame": entrance.walls, "pool terrace": [] },
);

/** The gymnasiums, the ice rink and the courts on the roof, which stand behind the entrance range. */
export const recHalls = openHall(
  {
    name: "Student Recreation Center, halls", floor, walls: "sandstoneThin",
    masses: [
      // The gymnasiums: two halls, the south one narrower. Scan: tile on their outer sides only.
      ...skirted("north gymnasium", [121.4, 186.6, -216.4, -186], 3.1, 6.35, [{ on: "n", rows: [row([up(0), up(-4.4)], bank(63, 4.9), wide(2.4)), row(up(-8.15), [29.65], serviceDoor({ w: 2, doors: { leaves: 2 } }))], bands: [{ ...band(-0.9, -0.3), finish: concrete }] }], "new"),
      ...skirted("middle gymnasium", [131.1, 186.6, -186, -164.4], 3.1, 6.35, [], "es"),
      ...skirted("south gymnasium", [131.1, 180.47, -165.5, -138.3], 3.4, 6.35, [{ on: "s", rows: [row(up(-0.4), bank(49, 4.9), wide(2.4)), row(up(-4.1), bank(49, 4.9), wide(2.4))], bands: [{ ...band(-1.3, -0.7), finish: concrete }] }], "es"),
      ...([[-164, -153.6], [-151.8, -144.4]] as const).map(([n, s], i): Mass => ({ name: "roof over the link " + (i + 1), outline: box(180.4, 185.6, n, s), foot: 2.4, roof: scanned([[183.95, 4.48, -158.64, 19.6, 90], [182, 4.71, -158.36, 11, 270]], edge) })),
      { name: "gymnasium plant floor", outline: box(133.6, 179, -177.6, -163.2), foot: 6.2, walls: "metal", roof: flat({ y: 7.9, parapet: 0.12, coping: "metal" }) },
      { name: "gymnasium units", outline: box(134.2, 147, -174, -170), foot: 7.8, walls: "steel", roof: flat({ y: 9.05 }) }, { name: "gymnasium units, south", outline: box(134.2, 147, -167.4, -163.8), foot: 7.8, walls: "steel", roof: flat({ y: 8.6 }) },
      { name: "west link", outline: [[108.65, -184.95], [110.9, -184.95], [110.9, -214.6], [123.6, -214.6], [123.6, -186], [131.2, -186], [131.2, -138.9], [126.44, -138.9], [126.44, -135.66], [111.5, -135.66], [111.5, -149], [108.65, -149]], roof: flat({ y: 4.85, parapet: 0.3, coping: stone, copingHigh: 0.12 }), faces: [{ on: 2, rows: [row(up(-3), [5.5], wide(2.3))] }, { on: 1, rows: [row([up(-4), up(0.4)], [4, 9, 14, 19, 24], wide(2.4))] }, { on: 8, rows: [row(up(-4.5), [7.1, 12.1], wide(2.8)), row(up(0.3), [7.1, 12.1], wide(2.4))] }] },
      // The roof with three tennis courts, each marked for two of pickleball as well.
      {
        name: "court building", outline: box(189.61, 254.22, -177.5, -139.65), roof: flat({ y: 2.6, parapet: 0.45, coping: stone, copingHigh: 0.12 }), bands: [{ ...band(-0.6, 0), finish: concrete }],
        faces: [{ on: "s", rows: [row(up(-4.2), bank(64, 4.9), wide(2.5))] }, { on: "e", rows: [row(up(-3.2), bank(39, 4.9), wide(2.5)), row(up(-8), [34], serviceDoor({ w: 2.2, doors: { leaves: 2 } }))] }],
      },
      { name: "court link", outline: box(180.47, 189.7, -177.5, -143.15), roof: flat({ y: 2.5, parapet: 0.25, coping: stone }), faces: [{ on: "s", rows: [row(up(-6.35), [4.6], glassDoors({ w: 2.8, h: 2.8, doors: { leaves: 2 } })), row(up(-1.6), [4.6], wide(2.3))] }] },
      { name: "court stair", outline: box(247.9, 254.2, -178.4, -170.6), foot: 2.4, roof: scanned([[250.59, 7.87, -172.74, 22.3, 180], [250.53, 8.35, -176.29, 20.1, 0]], { over: 0.25, overRake: 0.12, edge: "metal" }), faces: [{ on: "w", rows: [row(up(2.7), [4.5], serviceDoor())] }] },
      // The ice rink.
      ...skirted("ice rink", [195.2, 254.22, -228.6, -176], -0.35, 2.95, [
        { on: "n", rows: [row(up(-4.8), bank(59, 4.9), wide(2.5)), row(up(-9.35), [12], serviceDoor({ w: 2.6, h: 2.6, doors: { leaves: 2 } })), row(up(-9.1), [50], serviceDoor({ w: 2.6, h: 2.6, doors: { leaves: 2 } }))], bands: [{ ...band(-1.6, -1.1), finish: concrete }] },
        { on: "e", rows: [row(up(-4.8), bank(50, 4.9), wide(2.5)), row(up(-9.9), [25], glassDoors({ w: 2.6, h: 2.7 }))], bands: [{ ...band(-1.6, -1.1), finish: concrete }] },
        { on: "w", rows: [] }, { on: "s", rows: [] },
      ], "nesw"),
      // Scan: the rink's south-west corner is cut back, with tile on both sides of the notch and a low roof in it.
      ...skirted("ice rink, west", [188.89, 199.3, -228.65, -182.6], -0.35, 2.95, [{ on: "n", rows: [row(up(-4.8), [2.6, 7.4], wide(2.5))], bands: [{ ...band(-1.6, -1.1), finish: concrete }] }], "nsw"),
      { name: "rink notch", outline: box(188.1, 195.3, -182.7, -177.4), roof: flat({ y: -0.55 }) },
      { name: "rink lift house", outline: box(220.9, 227.9, -203, -189.7), foot: 2.8, walls: "metal", roof: flat({ y: 7.1, parapet: 0.15, coping: "metal" }) },
      ...[200.6, 239.4].map((x) => ({ name: "rink vent " + x, outline: box(x, x + 8.7, -193.6, -189.6), foot: 2.8, walls: "metal" as const, roof: flat({ y: 7.1, parapet: 0.15, coping: "metal" }) })),
    ],
    parts: [markings, nets, cage, floodlights, plant({ at: [170, -205], y: 6.35, size: [3.4, 1.6, 2.4], kind: "unit" }), plant({ at: [140, -205], y: 6.35, size: [3.4, 1.6, 2.4], kind: "unit" }), plant({ at: [230, -215], y: 2.95, size: [3, 1.3, 2.4], kind: "unit" })],
  },
);
