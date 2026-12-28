import {
  beside, block, blocks, box, chimney, facing, Frame, gable, hallSite, hip, middle, open, punched, row, scanned, serviceDoor,
  shed, steps, woodDoors, type Edges, type FaceSpec, type Finish, type Mass, type Opening, type Part, type Pt, type Sink,
} from "../kit/index.ts";
import { letters } from "./parts/south.ts";

// The four houses the chapter owns around its own. City roofprints give the eaves, so walls stand inside them by the
// overhang. Roof planes come from the 2020 USGS scan, their covering and the front steps from the 2026 county aerial, and floors from the steps in the chapter's photographs.
// Window sizes are read from those photographs. Sides that trees hide are plain guesses, marked where they occur.

type Rgb = readonly [number, number, number];
type Area = readonly [west: number, east: number, north: number, south: number];
const white = "whitePaint";
const laid = (high: number, long: number, color: Rgb, o: { gap?: number; rough?: number; vary?: number; broken?: boolean; joint?: Rgb } = {}) => {
  const shade = (k: number) => color.map((c) => c * k) as unknown as Rgb;
  return blocks({
    high, long, gap: 0.01, rough: 0.2, vary: 0.16, joint: shade(0.62), ...o,
    mix: o.vary === 0 ? [{ color, share: 1 }] : [{ color, share: 3 }, { color: shade(0.82), share: 2 }, { color: shade(1.17), share: 1 }],
  });
};
const grey: Rgb = [0.25, 0.28, 0.31];
const stucco = laid(30, 30, grey, { gap: 0, rough: 0.02, vary: 0 });
const siding = laid(0.2, 30, grey, { gap: 0.013, rough: 0.05, vary: 0 });
const shake = laid(0.17, 0.15, grey, { gap: 0.012, vary: 0.2 });
const brick = laid(0.075, 0.21, [0.33, 0.095, 0.058], { joint: [0.3, 0.2, 0.16] });
// Painted over, so the joints barely show.
const maroon = laid(0.075, 0.21, [0.17, 0.03, 0.026], { vary: 0.05, gap: 0.007 });
const rubble = laid(0.21, 0.42, [0.5, 0.33, 0.21], { gap: 0.022, rough: 1, vary: 0.27, broken: true });
const whitewash = laid(0.24, 0.45, [0.6, 0.61, 0.6], { gap: 0.02, rough: 1, vary: 0.08, broken: true });
// The 2026 county aerial shows the chapter's orange tile on all four houses, with dark sheet on the level parts.
const roll = laid(1, 6, [0.05, 0.055, 0.065], { vary: 0.1 });

const edges = (over = 0.55, overRake = 0.62, cover: Finish = "tile"): Edges =>
  ({ cover, over, overRake, edge: white, soffit: white, gutter: white, thick: 0.18, caps: null });
const trim = { finish: white, wide: 0.13, out: 0.045 } as const;
const win = (w: number, h: number, cols = 1, more: Partial<Opening> = {}) => punched({
  w, h, cols, deep: 0.11, stone: 0.12, stoneFinish: white, surround: trim, sill: { finish: white, high: 0.09, out: 0.07, horn: 0.04 },
  fill: { kind: "sash", finish: white, frame: 0.05, hung: h > 1 }, ...more,
});
const door = (finish: Finish = "wood") => woodDoors({ w: 1.02, h: 2.1, deep: 0.12, surround: trim, doors: { finish, leaves: 1 } });
const plainDoor = serviceDoor({ w: 0.92, h: 1.95, surround: trim, doors: { finish: white } });
// Along a side, by survey position: `x` for walls that face north or south, `z` for the others.
const x = (...list: number[]) => beside(...list.map((v): Pt => [v, 0]));
const z = (...list: number[]) => beside(...list.map((v): Pt => [0, v]));
const face = (on: FaceSpec["on"], ...rows: NonNullable<FaceSpec["rows"]>): FaceSpec => ({ on, rows });

// This frame reads (x, y, z) in scene metres.
const world = facing(0, 0, 0, 180);
const solid = (sink: Sink, finish: Finish, [w, e, n, s]: Area, y0: number, y1: number) =>
  block(sink, finish, world, [w, e], [y0, y1], [n, s], { back: true, bottom: y0 > 10.5 });

/** Flat boards on a wall: [u, v, u, v] in the frame. */
function boards(sink: Sink, f: Frame, lines: readonly (readonly number[])[], wide = 0.13, finish: Finish = white, out = 0.04) {
  for (const [u, v, p, q] of lines) {
    const r = wide / (2 * Math.hypot(p - u, q - v)), a = (v - q) * r, b = (p - u) * r;
    const ring: Pt[] = [[u - a, v - b], [p - a, q - b], [p + a, q + b], [u + a, v + b]];
    sink.face(finish, ring.map(([i, j]) => f.at(i, j, out)), f.out);
    if (!sink.far) ring.forEach(([i, j], k) => {
      const [m, n] = ring[(k + 1) % 4];
      sink.face(finish, [f.at(i, j), f.at(m, n), f.at(m, n, out), f.at(i, j, out)]);
    });
  }
}
const planks = (at: Pt, y: number, bearing: number, lines: readonly (readonly number[])[], wide?: number): Part => ({ sink }) =>
  boards(sink, facing(at[0], y, at[1], bearing), lines, wide);

/** The gold-edged Sigma and Nu that each house wears on its gable. `gap` is from the middle to either letter. */
const greek = (at: Pt, y: number, bearing: number, high: number, gap: number): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(at[0], y, at[1], bearing), w = high * 0.78, l = -gap - w, h = high;
  const lines = [[l, h, l + w, h], [l, h, l + w * 0.55, h / 2], [l + w * 0.55, h / 2, l, 0], [l, 0, l + w, 0],
    [gap, 0, gap, h], [gap, h, gap + w, 0], [gap + w, 0, gap + w, h]];
  sink.tone = [1.2, 0.72, 0.2];
  boards(sink, f, lines, high * 0.24, white, 0.05);
  sink.tone = [1, 1, 1];
  boards(sink, f, lines, high * 0.13, "black", 0.065);
};
/** The black sign with gold capitals over a porch. */
const sign = (at: Pt, y: number, faces: number, wide = 1.3): Part => (site) => {
  if (site.sink.far) return;
  block(site.sink, "black", facing(at[0], y, at[1], faces), [-wide / 2, wide / 2], [0, 0.3], [0, 0.03]);
  const f = facing(at[0], y, at[1], faces).at(0, 0, 0.03);
  letters({ text: "SIGMA NU", at: [f[0], f[2]], faces, y: y + 0.07, high: 0.16, wide: wide * 0.82, stroke: 0.2, finish: white, out: 0.01, tone: [1.2, 0.8, 0.25] })(site);
};

const strokes: Record<string, readonly (readonly number[])[]> = {
  0: [[0, 0, 0, 1], [0, 1, 0.55, 1], [0.55, 1, 0.55, 0], [0.55, 0, 0, 0]], 1: [[0.28, 0, 0.28, 1]],
  2: [[0, 1, 0.55, 1], [0.55, 1, 0.55, 0.55], [0.55, 0.55, 0, 0], [0, 0, 0.55, 0]],
  3: [[0, 1, 0.55, 1], [0.55, 1, 0.55, 0], [0.55, 0, 0, 0], [0.12, 0.52, 0.55, 0.52]],
  5: [[0.55, 1, 0, 1], [0, 1, 0, 0.55], [0, 0.55, 0.55, 0.55], [0.55, 0.55, 0.55, 0], [0.55, 0, 0, 0]],
};
/** The house number in gold on its own small black plate. */
const plate = (number: string, at: Pt, y: number, faces: number): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(at[0], y, at[1], faces), high = 0.15;
  block(sink, "black", f, [-0.29, 0.29], [0, 0.27], [0, 0.03]);
  sink.tone = [1.2, 0.8, 0.25];
  [...number].forEach((c, i) => boards(sink, f, strokes[c].map(([u, v, p, q]) =>
    [-0.23 + i * 0.125 + u * high, 0.06 + v * high, -0.23 + i * 0.125 + p * high, 0.06 + q * high]), 0.024, white, 0.036));
  sink.tone = [1, 1, 1];
};
const mailboxes = (at: readonly Pt[], y: number, faces: number): Part => ({ sink }) => {
  if (sink.far) return;
  for (const [i, j] of at) {
    const f = facing(i, y, j, faces);
    block(sink, "black", f, [-0.17, 0.17], [0, 0.3], [0, 0.14]);
    block(sink, "black", f, [-0.19, 0.19], [0.3, 0.34], [0, 0.17]);
  }
};
/** White knee braces under a gable's overhang: [along the wall, top]. */
const braces = (at: Pt, faces: number, reach: number, list: readonly (readonly [u: number, y: number])[]): Part => ({ sink }) => {
  if (sink.far) return;
  for (const [u, y] of list) {
    const f = facing(at[0], y, at[1], faces).shift(u, 0, 0), w = 0.05;
    block(sink, white, f, [-w, w], [-0.1, 0], [0, reach]);
    block(sink, white, f, [-w, w], [-0.55, -0.1], [0, 0.09]);
    for (const s of [-1, 1]) sink.face(white, [[-0.5, 0.09], [-0.1, reach - 0.06], [-0.1, reach - 0.2], [-0.37, 0.09]].map(([v, o]) => f.at(s * w, v, o)), f.turned(s * 90).out);
    sink.face(white, [f.at(-w, -0.5, 0.09), f.at(w, -0.5, 0.09), f.at(w, -0.1, reach - 0.06), f.at(-w, -0.1, reach - 0.06)], [f.out[0], -1, f.out[2]]);
  }
};
/** White downspouts from the eave to the ground. */
const spouts = (top: number, ...at: readonly Pt[]): Part => ({ sink, ground }) => {
  if (!sink.far) for (const [i, j] of at) solid(sink, white, [i - 0.045, i + 0.045, j - 0.045, j + 0.045], ground(i, j) - 0.05, top);
};
/** A black rail down the south-facing steps. It is drawn only, so it cannot catch a walker. */
const stepRail = (at: Pt, top: number, balusters: number): Part => ({ sink, ground }) => {
  if (sink.far) return;
  const long = 1.6, fall = Math.min(0, ground(at[0], at[1] + long) - top), high = 0.88, y = (u: number) => (fall * u) / long;
  const lines = [[0, high, long, fall + high]];
  for (let i = 0; i <= balusters; i++) { const u = 0.03 + ((long - 0.06) * i) / balusters; lines.push([u, y(u) - 0.12, u, y(u) + high]); }
  if (balusters > 1) lines.push([0, 0.12, long, fall + 0.12]);
  boards(sink, facing(at[0], top, at[1], 270), lines, 0.035, "black", 0.017);
  boards(sink, facing(at[0], top, at[1], 90), lines.map(([u, v, p, q]) => [-p, q, -u, v]), 0.035, "black", 0.017);
};

type Pier = readonly [x: number, z: number, foot: number, head: number];
/** An open porch: its floor, piers (half widths at foot and head) and low walls with white copings. */
const porch = (o: { deck: Area; floor: number; head: number; base: Finish; walls: Finish; piers: readonly Pier[]; low?: readonly Area[]; capital?: number }): Part =>
  ({ sink, ground, low, step }) => {
    const { deck: [w, e, n, s], floor, head } = o;
    const foot = Math.min(ground(w, n), ground(e, n), ground(w, s), ground(e, s)) - 0.4;
    solid(sink, o.base, o.deck, foot, floor - 0.1);
    solid(sink, "concrete", [w - 0.04, e + 0.04, n - 0.04, s + 0.04], floor - 0.1, floor);
    step(box(w, e, n, s), () => floor);
    for (const [px, pz, a, b] of o.piers) {
      // Not a wall: a camera held in front of a pier would climb into the porch roof.
      low(box(px - a, px + a, pz - a, pz + a));
      const ring = (r: number, y: number) => box(px - r, px + r, pz - r, pz + r).map(([i, j]) => [i, y, j] as const);
      const under = ring(a, floor), over = ring(b, head);
      under.forEach((p, i) => {
        const j = (i + 1) % 4;
        sink.face(o.walls, [under[i], under[j], over[j], over[i]], [(p[0] + under[j][0]) / 2 - px, 0, (p[2] + under[j][2]) / 2 - pz]);
      });
      if (o.capital) solid(sink, white, [px - b - 0.07, px + b + 0.07, pz - b - 0.07, pz + b + 0.07], head - o.capital, head);
    }
    for (const area of o.low ?? []) {
      const [lw, le, ln, ls] = area;
      low(box(...area));
      solid(sink, o.walls, area, floor, floor + 0.72);
      solid(sink, white, [lw - 0.04, le + 0.04, ln - 0.04, ls + 0.04], floor + 0.72, floor + 0.84);
    }
  };
const stoop = (at: Pt, faces: string, top: number, wide: number, cheek: Finish | null = rubble) => steps({
  at, faces, top, wide, landing: 0.12, tread: 0.28, riser: 0.165, rails: cheek ? null : "sides",
  cheeks: cheek && { wide: 0.45, finish: cheek, cap: "concrete", high: 0.1, level: true },
});
const ringsOf = (areas: readonly Area[]) => areas.map((area) => box(...area).map(([i, j]) => ({ x: i, z: j })));
/**
 * `solids` stop the walker. `behind` stops the camera and stands about 3.4 m back from the porch wall: with a wall any closer
 * behind the walker, the camera climbs to 3.85 m and lands in the porch roof. Walls are not drawn from inside, so it sees out.
 */
const site = (name: string, id: number, floor: number, masses: Mass[], parts: Part[], solids: readonly Area[], behind: readonly Area[]) => hallSite(
  { name, floor, masses, parts },
  { footprints: [id], ownWalls: true, rings: ringsOf(behind), low: ringsOf(solids), shade: ringsOf(solids) },
);

// North Annex, 1315 11th Street. Scan: ridge 16.65 along x -683.1, 40 degrees, with a flatter kick at both eaves.
const nf = 8.75, nHead = 11.2, nN = -136.25, nS = -127.55, nW = -689.1, nE = -677.1, nWall = -679.8;
const nRoof = edges(), nDormer = -131.2;
const nKick = (falls: "e" | "w"): Mass => ({
  name: "eave kick", outline: falls === "e" ? box(nE - 1.5, nE, nN, nS) : box(nW, nW + 1.5, nN, nS), foot: nHead, walls: stucco,
  roof: shed({ ...edges(0.68, 0.64), eave: 11.83, pitch: 28.8, falls }),
});
const upperPair = win(1.3, 1.15, 2);
export const northAnnex = site("Sigma Nu North Annex", -2000943590, nf, [
  {
    name: "ground floor", outline: box(nW, nWall, nN, nS), walls: maroon, bases: [{ to: -0.12, finish: rubble, out: 0.05 }], roof: open(11.4),
    faces: [
      face("e", row(0.75, z(-129.6), win(2.1, 1.45, 3)), row(0, z(-132), door()), row(1.15, z(-134.4), win(0.8, 0.95))),
      face("s", row(0.85, x(-687), win(2.1, 1.45, 3)), row(-1.05, x(-684.9), win(1.2, 0.7, 2))),
      face("w", row(0.95, z(-132.3), win(0.95, 1.3)), row(-1.72, z(-132.7), win(1, 1.6, 2, { sill: null })), row(-1.3, z(-129), win(0.8, 0.95))),
      face("n", row(1.62, x(-682.4), win(0.62, 0.72)), row(0.8, x(-685.2), win(0.8, 1.3))),
    ],
  },
  {
    name: "upper floor", outline: box(nW, nE, nN, nS), foot: nHead, soffit: white, walls: stucco,
    roof: gable({ ...nRoof, eave: 11.6, ridge: 16.65, along: "n", sideEaves: [["e", 0.02], ["w", 0.02]] }),
    faces: [
      face("s", row(3.4, x(-683.7), upperPair), row(3.45, x(-681.3), win(0.72, 1)), row(6.05, x(-683.1), win(0.5, 0.55))),
      face("n", row(3.45, x(-680.8), win(1.05, 1.05, 2)), row(3.45, x(-683.4), win(0.95, 0.9, 2)), row(3.45, x(-686), win(0.8, 1.1)), row(6.05, x(-683.1), win(0.5, 0.55))),
    ],
  },
  nKick("e"), nKick("w"),
  {
    name: "front dormer", outline: box(-683, -679.1, nDormer - 2.4, nDormer + 2.4), foot: 12.6, walls: stucco,
    roof: gable({ ...edges(0.62, 0.7), eave: 14.1, ridge: 15.87, along: "e" }),
    faces: [face("e", row(4.8, middle(-0.76, 0.76), win(0.85, 1.25, 1, { surround: { ...trim, wide: 0.09 }, fill: { kind: "sash", finish: white, frame: 0.05, lights: [3, 4], hung: true } })))],
  },
  {
    name: "rear dormer", outline: box(-688.65, -681.5, nDormer - 2.3, nDormer + 2.3), foot: 11.8, walls: stucco,
    roof: hip({ ...edges(0.5), eave: 14.3, pitch: 35 }), faces: [face("w", row(3.95, middle(), win(1.5, 1.4, 2)))],
  },
  {
    name: "shingled lean-to", outline: box(nW - 0.1, -686.7, -137.2, -134.2), walls: shake,
    roof: shed({ ...edges(0.35, 0.3), eave: 11.25, pitch: 11, falls: "n" }), faces: [face("w", row(1.15, middle(), win(0.72, 1.2)))],
  },
  {
    name: "south box bay", outline: box(-683.7, -681.5, -128, nS + 0.55), foot: nf + 0.5, soffit: white, walls: stucco,
    roof: shed({ ...edges(0.2, 0.12), eave: 11.3, pitch: 32, falls: "s" }), faces: [face("s", row(0.95, middle(), win(1.45, 1.25, 2)))],
  },
  {
    name: "rear box bay", outline: box(nW - 0.4, nW + 0.4, -130.1, -127.75), foot: nf + 0.05, soffit: white, walls: stucco,
    roof: open(11.3), faces: [face("w", row(0.9, middle(), win(1.9, 1.4, 3)))],
  },
], [
  porch({
    deck: [nWall, nE, nN, nS], floor: nf, head: nHead, base: rubble, walls: maroon,
    piers: [nS - 0.31, -130.4, -133, nN + 0.31].map((v) => [nE - 0.31, v, 0.3, 0.3]),
    low: [[nE - 0.45, nE - 0.1, -130.4, nS - 0.6], [nE - 0.45, nE - 0.1, nN + 0.6, -133], [nWall, nE - 0.6, nS - 0.35, nS - 0.02], [nWall, nE - 0.6, nN + 0.02, nN + 0.35]],
  }),
  stoop([nE, -131.7], "e", nf, 1.8),
  // White boards over the porch beam and between the upper windows, on both gable ends.
  ...[0, 180].map((way) => planks([-683.1, way ? nS : nN], nf, way, [[-6, 2.66, 6, 2.66], [-2.7, 2.66, -2.7, 5.4], [2.7, 2.66, 2.7, 5.4], [-1.95, 5.62, 1.95, 5.62]], 0.16)),
  planks([-679.1, nDormer], nf, 90, [[-1.62, 6.22, 1.62, 6.22], [-1.5, 6.2, -1.72, 4.62], [1.5, 6.2, 1.72, 4.62], [-2.32, 4.4, -2.32, 5.4], [2.32, 4.4, 2.32, 5.4]], 0.18),
  greek([-679.1, nDormer], nf + 6.33, 90, 0.3, 0.1),
  sign([nE, -131.7], nHead - 0.14, 90), plate("1315", [nE, -129.3], nHead - 0.14, 90),
  mailboxes([[nWall, -131.1]], nf + 1.25, 90),
  braces([-679.1, nDormer], 90, 0.55, [[0, 15.5], [-2.15, 13.92], [2.15, 13.92]]),
], [[nW - 0.1, nWall, nN, nS], [nW - 0.1, -686.7, -137.2, nN], [-683.7, -681.5, nS, nS + 0.55], [nW - 0.4, nW, -130.1, -127.75]], [[nW - 0.1, nWall - 3.4, nN, nS], [nW - 0.1, -686.7, -137.2, nN], [nW - 0.4, nW, -130.1, -127.75]]);

// Ivy covers the whole wall toward the chapter's lawn, gable included, and the corner pier. Leaves stand on dark cells,
// which are all that the far version draws. Both leave the windows open.
const panes = [[-103.7, 1.76, 0.5, 0.6], [-106.8, 1.76, 0.5, 0.6], [-110, 1.5, 0.95, 0.95], [-103.7, -0.85, 0.5, 0.6], [-106.8, -0.85, 0.5, 0.6], [-110, -0.85, 0.5, 0.6], [-106.15, 4.1, 1, 1]];
const ivy: Part = ({ sink }) => {
  let seed = 1021;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const grow = (f: Frame, left: number, right: number, foot: number, top: (u: number) => number, clear: (u: number, v: number, r: number) => boolean) => {
    const cell = sink.far ? 0.4 : 0.2;
    for (let u = left; u < right - 0.01; u += cell) for (let v = foot; v < top(u + cell / 2); v += cell) {
      if (!clear(u + cell / 2, v + cell / 2, cell / 2)) continue;
      sink.tone = [0.045, 0.085, 0.03];
      sink.face(white, [f.at(u, v, 0.08), f.at(u + cell, v, 0.08), f.at(u + cell, v + cell, 0.08), f.at(u, v + cell, 0.08)], f.out);
      for (let i = 0; i < (sink.far ? 0 : 3); i++) {
        const r = 0.05 + random() * 0.05, light = 0.4 + random() * 0.8, lean = (random() - 0.5) * r;
        const leaf = f.shift(u + random() * cell, v + random() * cell, 0.1 + random() * 0.08).turned((random() - 0.5) * 80);
        sink.tone = [0.085 * light, 0.16 * light, 0.05 * light];
        sink.face(white, [leaf.at(lean, -1.5 * r, 0.6 * r), leaf.at(r, lean), leaf.at(0, 0.7 * r), leaf.at(-r, -lean)], leaf.out);
      }
    }
  };
  sink.quiet = true;
  grow(facing(wE, wf, -106.15, 90), -4.02, 5.1, -1.5, (u) => 6.75 - Math.abs(u) * 0.854, (u, v, r) =>
    panes.every(([at, y, w, h]) => Math.abs(-106.15 - u - at) > w + r * 0.6 || Math.abs(v - y) > h + r * 0.6));
  for (const way of [90, 180]) grow(facing(-723.55, wf, wFront - 0.48, way).shift(0, 0, 0.42), -0.45, 0.45, -0.7, () => 2.5, () => true);
  sink.quiet = false;
  sink.tone = [1, 1, 1];
};

// West Annex, 1021 Pleasant Street. Scan: ridge 17.2 along z -106.15, 40.5 degrees. The porch roof falls 22.5 degrees.
const wf = 10.1, wW = -733.25, wE = -722.35, wN = -111.3, wS = -102.1, wHead = 12.72, wFront = -99.65;
const small = win(0.62, 0.82), tower: Area = [-730.25, -725.5, -113.9, -104];
export const westAnnex = site("Sigma Nu West Annex", -2000942610, wf, [
  {
    name: "house", outline: box(wW, wE, wN, wS), walls: stucco, bases: [{ to: -0.35, finish: rubble, out: 0.05 }, { to: 2.7, finish: brick }],
    roof: scanned([[-728, 17.2, -106.15, 40.5, 180], [-728, 17.2, -106.15, 40.5, 0]], edges()),
    faces: [
      { ...face("s", row(0.55, x(-730.9), win(0.88, 1.72)), row(0, x(-729.05), door()), row(0.6, x(-726.1), win(2.75, 1.5, 4))), walls: brick },
      { ...face("n", row(0.6, x(-732), win(0.8, 1.5)), row(-1.95, x(-731.4), door())), walls: brick },
      face("w", row(1.45, z(-103.4), small), row(0.7, z(-109.6), win(0.75, 1.5)), row(3.1, z(-107.2), win(0.6, 1.75)), row(4.25, z(-105.9), win(0.6, 0.5))),
      face("e", row(1.35, z(-103.7, -106.8), small), row(0.75, z(-110), win(1.5, 1.5, 2)), row(-1.25, z(-103.7, -106.8, -110), win(0.7, 0.8)), row(3.3, z(-106.15), win(1.6, 1.6, 2))),
    ],
  },
  {
    name: "porch roof", outline: box(-732.35, -723.1, wS - 0.6, wFront), foot: wHead, soffit: white, walls: stucco, bases: [{ to: wHead - wf + 0.26, finish: white }],
    roof: shed({ ...edges(0.62, 0.42), eave: 13.42, pitch: 22.5, falls: "s" }),
  },
  {
    name: "front dormer", outline: box(-729.95, -725.65, -105.5, -101.5), foot: 13.4, walls: stucco,
    roof: gable({ ...edges(0.6, 0.62), eave: 15.1, ridge: 17, along: "n" }), faces: [face("s", row(4.3, middle(), win(2.55, 1.05, 3)))],
  },
  {
    name: "rear tower", outline: box(...tower), walls: stucco, roof: hip({ ...edges(0.45), eave: 14.95, pitch: 41 }),
    faces: [face("n", row(3.65, middle(), win(1.75, 0.95, 2)), row(1.4, middle(), win(1.75, 1.15, 2)))],
  },
  {
    name: "rear bay", outline: box(tower[1] - 0.1, -723.6, wN - 0.6, wN + 0.3), foot: 10.3, soffit: white, walls: stucco,
    roof: open(12.75), faces: [face("n", row(1.8, middle(-0.44, 0.44), win(0.72, 0.42)))],
  },
], [
  porch({
    deck: [-732.35, -723.1, wS, wFront], floor: wf, head: wHead, base: rubble, walls: brick,
    piers: [[-731.9, wFront - 0.48, 0.46, 0.28], [-723.55, wFront - 0.48, 0.44, 0.28]], low: [[-731.45, -729.95, wFront - 0.42, wFront - 0.06]],
  }),
  stoop([-729, wFront], "s", wf, 1.65),
  ({ sink, low }) => {
    const back = wFront - 0.18;
    solid(sink, white, [-727.86, -727.74, back - 0.06, back + 0.06], wf, wHead);
    low(box(-727.86, -724, back - 0.06, back + 0.06));
    for (const y of [0.1, 0.85]) solid(sink, white, [-727.8, -724, back - 0.04, back + 0.04], wf + y, wf + y + 0.08);
    if (!sink.far) for (let i = 1; i < 26; i++) solid(sink, white, [-727.82 + i * 0.146, -727.78 + i * 0.146, back - 0.02, back + 0.02], wf + 0.18, wf + 0.85);
  },
  planks([wW, -106.15], wf, 270, [[-4.8, 2.7, 4, 2.7], [-2.2, 2.7, -2.2, 4.9], [1.9, 2.7, 1.9, 5.2]], 0.2),
  ivy,
  planks([-727.88, tower[2]], wf, 0, [[-2.37, 0.15, 2.37, 0.15], [-2.29, -1.9, -2.29, 4.75], [2.29, -1.9, 2.29, 4.75]], 0.16),
  planks([-727.8, -101.5], wf, 180, [[0, 5.45, 0, 6.6], [-2.08, 3.7, -2.08, 5], [2.08, 3.7, 2.08, 5]]),
  greek([-727.8, -101.5], wf + 5.53, 180, 0.5, 0.2),
  plate("1021", [-727.6, wFront], wHead, 180), mailboxes([[-730, wS]], wf + 1.2, 180),
  braces([-727.8, -101.5], 180, 0.5, [[0, 16.6], [-1.95, 14.88], [1.95, 14.88]]),
  spouts(13.2, [-732.42, wFront + 0.1], [-723.03, wFront + 0.1]), stepRail([-728.3, wFront], wf, 1),
  sign([-729, wFront], wHead, 180), sign([-728, tower[2]], 11.05, 0, 1.9),
], [[wW, wE, wN, wS], [...tower.slice(0, 3), wN] as unknown as Area, [tower[1], -723.6, wN - 0.6, wN]], [[wW, wE, wN, wS - 3.4], [...tower.slice(0, 3), wN] as unknown as Area, [tower[1], -723.6, wN - 0.6, wN]]);

// Far West Annex, 1015 Pleasant Street. A tall brick house: a hipped middle, gables on three fronts and a sided rear corner.
const ff = 9.85, fHead = 12.12, stoneHead = { finish: white, high: 0.24, out: 0.05, horn: 0.12 } as const;
const tall = (w: number, h = 1.85, cols = 1) => win(w, h, cols, { surround: { ...trim, wide: 0.07 }, lintel: stoneHead });
const fRoof = edges(0.5, 0.55), attic = win(1.15, 1.25, 2);
const fBases = [{ to: -0.3, finish: whitewash, out: 0.05 }, { to: 6.05, finish: maroon }];
export const farWestAnnex = site("Sigma Nu Far West Annex", -2000942870, ff, [
  {
    name: "front gable", outline: box(-745.2, -740, -108, -102.7), walls: siding, bases: fBases,
    roof: gable({ ...fRoof, eave: 15.98, ridge: 18.4, along: "n" }),
    faces: [
      face("s", row(0.55, x(-742.6), tall(1.15)), row(3.35, x(-742.6), tall(1.2)), row(6.35, x(-742.6), attic)),
      face("e", row(3.35, z(-104.7), tall(0.8))),
    ],
  },
  {
    name: "cross gable", outline: box(-748.65, -738.1, -111.1, -106.7), walls: siding, bases: fBases,
    roof: gable({ ...fRoof, eave: 16.5, ridge: 18.55, along: "e" }),
    faces: [
      face("e", row(3.3, middle(), tall(1.25, 1.95, 2)), row(6.35, middle(), attic)),
      face("s", row(3.35, x(-739.05), tall(0.85)), row(0, x(-739.05), door())),
      face("w", row(3.3, middle(), tall(1.25, 1.95, 2)), row(0.55, middle(), tall(1)), row(6.35, middle(), attic)),
    ],
  },
  {
    name: "west front", outline: box(-747.5, -741, -112, -104.1), walls: maroon, bases: fBases, roof: hip({ ...fRoof, eave: 15.95, pitch: 43, flatAt: 18.45, flatCover: roll }),
    faces: [face("s", row(0, x(-746.4), door(white)), row(3.35, x(-746.4), tall(0.9))), face("w", row(0.55, z(-105.4), tall(0.85)))],
  },
  {
    name: "middle", outline: box(-747.5, -738.5, -114.7, -107), walls: maroon, bases: fBases, roof: hip({ ...fRoof, eave: 15.8, pitch: 43, flatAt: 18.4, flatCover: roll }),
    faces: [face("e", row([0.55, 3.35], z(-112.6), tall(0.85)), row(-1.05, z(-113.2, -111.9), win(0.8, 0.75)))],
  },
  {
    name: "rear gable", outline: box(-747.7, -741.8, -118.3, -110), walls: siding, bases: [fBases[0], { to: 5, finish: maroon }],
    roof: scanned([[-744.2, 18.2, -114, 43, 90], [-744.2, 18.2, -114, 43, 270]], fRoof),
    faces: [
      face("n", row(5.35, x(-744.2), serviceDoor({ w: 0.95, h: 1.9, surround: trim, doors: { finish: white } })), row(3.05, x(-744.5), win(0.85, 1.7)), row(3.05, x(-746.5), win(0.8, 1.7)), row(3.95, x(-742.7), win(0.6, 0.55)), row([0.5], x(-743.2, -746.4), tall(0.85, 1.75))),
      face("w", row([0.55, 3.15], z(-117.4), win(0.8, 1.6))),
    ],
  },
  {
    name: "sided corner", outline: box(-741.9, -738.3, -118.35, -112.9), walls: siding, bases: [fBases[0]],
    roof: shed({ ...edges(0.5, 0.45, roll), eave: 15.3, pitch: 7, falls: "e" }),
    faces: [face("n", row([0.55, 3.55], middle(), win(1.75, 1.5, 2))), face("e", row([0.55, 3.55], z(-116.2), win(1.75, 1.5, 2)), row(-1.05, z(-116), win(0.75, 0.65)))],
  },
  {
    name: "side bay", outline: [[-738.2, -110.75], [-737.2, -110.75], [-736.45, -110], [-736.45, -108.2], [-737.2, -107.45], [-738.2, -107.45]], walls: maroon, bases: [fBases[0]],
    roof: hip({ ...edges(0.2), eave: 12.5, pitch: 38 }), faces: [face(2, row(0.55, middle(), tall(1.3, 1.75, 2))), face([1, 3], row(0.55, middle(), tall(0.62, 1.75)))],
  },
  {
    name: "porch roof", outline: box(-748.05, -738, -106.2, -99.45), foot: fHead, soffit: white, walls: stucco,
    roof: hip({ ...edges(0.5), eave: 12.62, pitch: 7, flatAt: 13 }),
  },
  // Two low gabled entries to the basement flats, and the side entry on the west.
  { name: "basement entry", outline: box(-741.9, -738.6, -121.1, -118), walls: siding, roof: gable({ ...edges(0.3, 0.3), eave: 9.95, ridge: 10.65, along: "n" }), faces: [face("n", row(-1.88, x(-740.9), plainDoor))] },
  { name: "basement window", outline: box(-744.8, -742, -120.9, -118), walls: siding, roof: gable({ ...edges(0.25, 0.25), eave: 9.6, ridge: 10.15, along: "n" }), faces: [face("n", row(-1.15, middle(), win(1.4, 0.75, 2)))] },
  { name: "west entry", outline: box(-749.3, -747.5, -116.7, -112.4), walls: siding, bases: [fBases[0]], roof: shed({ ...edges(0.25, 0.25), eave: 12.1, pitch: 20, falls: "w" }), faces: [face("n", row(0, middle(), serviceDoor({ w: 0.85, surround: trim, doors: { finish: white } }))), face("w", row(0.9, middle(), win(1.4, 1.2, 2)))] },
  chimney({ at: [-742.2, -112.2], size: [0.6, 0.6], foot: 17, top: 19.6, style: "plain", walls: whitewash }),
  chimney({ at: [-745.5, -115.6], size: [0.75, 0.6], foot: 16, top: 19.5, style: "plain", walls: brick }),
], [
  porch({
    deck: [-748.05, -738, -106.65, -99.45], floor: ff, head: fHead, base: maroon, walls: maroon, capital: 0.13,
    piers: [[-747.7, -99.8, 0.32, 0.32], [-742.9, -99.8, 0.32, 0.32], [-738.35, -99.8, 0.32, 0.32], [-738.35, -103.2, 0.28, 0.28], [-747.7, -103.7, 0.28, 0.28]],
    low: [[-745.6, -743.2, -99.95, -99.6], [-742.6, -738.7, -99.95, -99.6], [-738.55, -738.2, -102.9, -100.1], [-738.55, -738.2, -106.6, -103.5], [-747.9, -747.55, -103.4, -100.1]],
  }),
  stoop([-746.6, -99.45], "s", ff, 1.6, whitewash),
  planks([-742.6, -102.7], ff, 180, [[-2.6, 6.1, 2.6, 6.1]], 0.24), planks([-738.1, -108.9], ff, 90, [[-2.2, 6.1, 2.2, 6.1]], 0.24), planks([-748.65, -108.9], ff, 270, [[-2.2, 6.1, 2.2, 6.1]], 0.24),
  planks([-740.1, -118.35], ff, 0, [[-1.72, -0.2, -1.72, 5.3], [1.72, -0.2, 1.72, 5.3]], 0.16),
  greek([-742.6, -102.7], ff + 6.45, 180, 0.52, 0.86), greek([-743, -118.3], ff + 5.15, 0, 0.42, 0.12),
  plate("1015", [-742.9, -99.45], fHead + 0.12, 180), spouts(12.5, [-737.93, -99.4]),
  sign([-746.5, -99.45], fHead + 0.1, 180), sign([-740.1, -118.35], ff + 2.75, 0, 1.9),
  // Black spiral escape, seen from the parking court. It reaches the attic door by a railed landing.
  ({ sink, ground, wall }) => {
    const [px, pz] = [-745.6, -119.25], foot = ground(px, pz), top = ff + 5.3, count = 34;
    wall(box(px - 0.3, px + 0.3, pz - 0.3, pz + 0.3));
    solid(sink, "black", [px - 0.05, px + 0.05, pz - 0.05, pz + 0.05], foot - 0.3, top + 1);
    solid(sink, "black", [px, -743.6, pz - 0.05, -118.3], top - 0.06, top);
    if (sink.far) return;
    const point = (a: number, r: number, y: number) => [px + Math.sin(a) * r, y, pz - Math.cos(a) * r] as const;
    for (let i = 0; i < count; i++) {
      const a = Math.PI / 2 - (count - i) * 0.42, y = foot + ((top - foot) * (i + 1)) / count, up = (top - foot) / count;
      for (const [d, n] of [[0, 1], [-0.04, -1]]) sink.face("black", [point(a, 0.04, y + d), point(a, 0.78, y + d), point(a + 0.42, 0.78, y + d), point(a + 0.42, 0.04, y + d)], [0, n, 0]);
      const out = [Math.sin(a), 0, -Math.cos(a)] as const;
      for (const s of [1, -1]) {
        const n = out.map((v) => v * s) as unknown as Rgb;
        sink.face("black", [point(a, 0.78, y + 0.86), point(a + 0.42, 0.78, y + 0.86 + up), point(a + 0.42, 0.78, y + 0.92 + up), point(a, 0.78, y + 0.92)], n);
        sink.face("black", [point(a, 0.78, y), point(a + 0.04, 0.78, y), point(a + 0.04, 0.78, y + 0.9), point(a, 0.78, y + 0.9)], n);
      }
    }
    const rail = facing(-744.6, top, pz - 0.05, 0);
    boards(sink, rail, [[-1, 0.95, 0.2, 0.95], [-1, 0.5, 0.2, 0.5], [-0.98, 0, -0.98, 0.95], [-0.4, 0, -0.4, 0.95], [0.18, 0, 0.18, 0.95]], 0.04, "black");
  },
], [[-745.2, -740, -106.7, -102.7], [-748.65, -738.1, -111.1, -106.7], [-747.5, -745, -106.7, -104.1], [-747.7, -738.3, -118.35, -111.1], [-738.1, -736.6, -110.6, -107.6], [-741.9, -738.6, -121.1, -118], [-744.8, -742, -120.9, -118], [-749.3, -747.5, -116.7, -112.4]], [[-748.65, -738.1, -111.1, -110.1], [-747.7, -738.3, -118.35, -111.1], [-741.9, -738.6, -121.1, -118], [-744.8, -742, -120.9, -118], [-749.3, -747.5, -116.7, -112.4]]);

// West Coast Annex, 1001 Pleasant Street. Scan: ridge 15.93 along z -104.05, 29.5 degrees, and a hipped rear at the same height.
const cf = 10.05, cW = -762.5, cE = -753.1, cN = -117.7, cWall = -101.9, cFront = -99.1, cHead = 12.5, cRidge = -104.05;
const cRoof = edges(0.58, 0.6), slit = win(0.32, 1);
export const westCoastAnnex = site("Sigma Nu West Coast Annex", -2000943110, cf, [
  {
    name: "house", outline: box(cW, cE, cN, cWall), walls: brick, bases: [{ to: -0.55, finish: rubble, out: 0.05 }], roof: open(12.8),
    faces: [
      face("s", row(0.6, x(-759.6), win(2.4, 1.6, 3)), row(0, x(-754.7), door())),
      face("e", row(0.55, z(-103), win(0.9, 1.7)), row(1.15, z(-104.9, -105.9), slit), row(0.75, z(-108.5), win(1.2, 1.4, 2)), row(1, z(-111.2, -114.5), win(0.6, 1.1)), row(-1.3, z(-107.3), win(0.9, 0.7))),
      face("n", row(0.75, x(-755), win(0.8, 1.35)), row(0.75, x(-758.6), win(2.3, 1.35, 3)), row(0, x(-761.2), door()), row(-1.95, x(-759.3), plainDoor), row(-1.4, x(-757.4), win(0.9, 0.85))),
      // Trees hide most of the west wall north of the bay.
      face("w", row(0.7, z(-103), win(0.85, 1.6)), row(0.75, z(-111, -114.5), win(1.1, 1.35, 2))),
    ],
  },
  {
    name: "main gable", outline: box(cW, cE, -109, cFront), foot: cHead, soffit: white, walls: stucco, bases: [{ to: 2.85, finish: white, out: 0.03 }],
    roof: gable({ ...cRoof, eave: 13.13, ridge: 15.93, along: "e", sideEaves: [["n", 0.02]] }),
    faces: [face(["e", "w"], row(3.35, z(cRidge), win(0.8, 0.62, 1, { fill: { kind: "sash", finish: white, frame: 0.05, lights: [4, 1] } })))],
  },
  {
    // The south end follows the valley, so the two roofs meet without an eave across the gable.
    name: "hipped rear", outline: [[cW, cN], [cE, cN], [cE, -108.7], [-757.8, -103.95], [cW, -108.7]], foot: 12.6, walls: brick,
    roof: scanned([[cW, 13.2, -112, 30, 270], [cE, 13.2, -112, 30, 90], [-757.8, 13.2, cN, 30, 0]], { ...cRoof, sideEaves: [[2, 0.01], [3, 0.01]] }),
  },
  {
    // Its face stands just past the main eave, which would otherwise cross it. The back follows the valleys, so that no
    // tiles lie hidden under the main roof, where a camera close behind the walker can end up.
    name: "porch gable", outline: [[-758.2, cFront + 0.62], [-758.2, cFront], [-755.675, -101.95], [cE - 0.05, cFront], [cE - 0.05, cFront + 0.62]],
    foot: cHead, soffit: white, walls: stucco, bases: [{ to: 2.95, finish: white, out: 0.03 }],
    roof: scanned([[-755.675, 14.52, cFront, 30.7, 270], [-755.675, 14.52, cFront, 30.7, 90]], { ...edges(0.4, 0.5), sideEaves: [[1, 0.01], [2, 0.01]] }),
    faces: [{ on: [1, 2], none: true }],
  },
  {
    name: "west bay", outline: box(cW - 0.6, cW + 0.2, -108.4, -105.8), foot: cf + 0.2, soffit: white, walls: stucco,
    roof: shed({ ...edges(0.2, 0.12, white), eave: 12.35, pitch: 14, falls: "w" }), faces: [face("w", row(0.85, middle(), win(2.1, 1.3, 3)))],
  },
  {
    name: "stone shed", outline: box(-757.35, -753.1, -124.15, -118.55), walls: siding, bases: [], roof: gable({ ...edges(0.3, 0.3), eave: 10.25, ridge: 11.2, along: "n" }),
    faces: [face("n", row(-1.15, middle(), win(1.3, 1.25, 2)))],
  },
  chimney({ at: [cW - 0.22, -104.95], size: [0.5, 0.85], foot: 8.2, top: 17.1, style: "plain", walls: brick }),
], [
  porch({
    deck: [cW, cE, cWall, cFront], floor: cf, head: cHead, base: rubble, walls: brick,
    piers: [-762.05, -757.9, -753.55].map((v) => [v, cFront - 0.45, 0.45, 0.28]),
    low: [[-761.6, -758.35, cFront - 0.4, cFront - 0.05], [-757.45, -756.45, cFront - 0.4, cFront - 0.05], [cW + 0.02, cW + 0.36, cWall, cFront - 0.9], [cE - 0.36, cE - 0.02, cWall, cFront - 0.9]],
  }),
  stoop([-755.1, cFront], "s", cf, 1.7), stoop([-761.2, cN], "n", cf, 1.4, null),
  planks([cE, cRidge], cf, 90, [[-2.4, 2.9, -2.4, 4.25], [-0.52, 2.9, -0.52, 5.3], [0.52, 2.9, 0.52, 5.3], [2.4, 2.9, 2.4, 4.25]]),
  planks([cW, cRidge], cf, 270, [[-2.4, 2.9, -2.4, 4.25], [2.4, 2.9, 2.4, 4.25]]),
  // Rough stone corners on the shed, and a bracketed hood over the rear door.
  ({ sink }) => {
    for (const [w, e] of [[-757.39, -756.35], [-754.1, -753.06]]) solid(sink, rubble, [w, e, -124.19, -123.6], 7.4, 10.2);
    solid(sink, white, [-762.2, -760.2, cN - 1, cN], cf + 2.36, cf + 2.46);
    solid(sink, "clay", [-762.25, -760.15, cN - 1.05, cN], cf + 2.46, cf + 2.53);
    if (!sink.far) for (const u of [-762.1, -760.3]) boards(sink, facing(u, cf, cN, 90), [[0.04, 1.5, 0.9, 2.36]], 0.09, white, 0.05);
  },
  // The white board between the letters, and what hangs beside the door.
  ({ sink }) => { if (!sink.far) block(sink, white, facing(-755.65, cf, cFront + 0.62, 180), [-0.42, 0.42], [2.95, 3.72], [0, 0.04]); },
  plate("1001", [-757.1, cFront + 0.65], cHead + 0.08, 180), mailboxes([[-757, cWall], [-756.45, cWall], [-755.9, cWall]], cf + 1.25, 180),
  spouts(12.95, [cW - 0.08, cFront + 0.1], [cE + 0.08, cFront - 0.45]), stepRail([-754.35, cFront], cf, 9),
  greek([-755.65, cFront + 0.62], cf + 3.12, 180, 0.42, 0.5), sign([-754.9, cFront + 0.65], cHead + 0.06, 180),
], [[cW, cE, cN, cWall], [cW - 0.6, cW, -108.4, -105.8], [-757.35, -753.1, -124.15, -118.55], [cW - 0.47, cW, -105.4, -104.5]], [[cW, cE, cN, cWall - 3.4], [cW - 0.6, cW, -108.4, -105.8], [-757.35, -753.1, -124.15, -118.55]]);
