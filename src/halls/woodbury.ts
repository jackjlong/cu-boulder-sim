import {
  beside, block, blocks, box, chimney, glassDoors, hallSite, hip, middle, open, punched, row, scanned, shed, steps, turnedShaft, woodDoors,
  type Band, type Edges, type FaceSpec, type Mass, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { carved, distant, drum, hoop, own, ownWalls, standing, thin } from "./parts/quad.ts";

// Woodbury Hall, 1890: pale rock-faced sandstone with red sandstone courses, arches and a turreted north entrance.
// Roofs, dormers, chimney and the stair to the next building: laser scan, 2020.
// North front: two photographs of 2013 and 2025, cameras solved, good to 0.1 m.
// West and south sides: a photograph of 1905, camera solved, good to 0.4 m. Their doors and glass may have changed since.
// Guesses: the east half of the south side, the south door's size, the windows of the south dormer and the east wall.

const floor = 1.6; // photograph: sill of the north door, five steps above the walk
const up = (y: number) => y - floor;
const pale = blocks({ high: 0.33, long: 0.78, gap: 0.014, rough: 1.1, vary: 0.09, joint: [0.42, 0.29, 0.22], mix: [{ color: [0.52, 0.45, 0.36], share: 5 }, { color: [0.57, 0.5, 0.41], share: 3 }, { color: [0.46, 0.39, 0.31], share: 2 }, { color: [0.5, 0.41, 0.3], share: 1 }] });
const red = blocks({ high: 0.6, long: 1.05, gap: 0.01, rough: 0.8, vary: 0.09, joint: [0.24, 0.1, 0.065], mix: [{ color: [0.45, 0.19, 0.115], share: 3 }, { color: [0.49, 0.22, 0.14], share: 2 }, { color: [0.4, 0.165, 0.1], share: 1 }] });
const smooth = blocks({ high: 40, long: 40, gap: 0, rough: 0.25, vary: 0, joint: [0.24, 0.1, 0.065], mix: [{ color: [0.46, 0.195, 0.12], share: 1 }] });
const white = blocks({ high: 40, long: 40, gap: 0, rough: 0.03, vary: 0, joint: [0.5, 0.5, 0.48], mix: [{ color: [0.62, 0.63, 0.61], share: 1 }] });
const stucco = blocks({ high: 40, long: 40, gap: 0, rough: 0.1, vary: 0, joint: [0.5, 0.48, 0.45], mix: [{ color: [0.6, 0.575, 0.54], share: 1 }] });
const granite = blocks({ high: 40, long: 40, gap: 0, rough: 0.05, vary: 0, joint: [0.2, 0.13, 0.13], mix: [{ color: [0.24, 0.155, 0.155], share: 1 }] });
const roofing = "shingle", iron = "black";

const axis = -125.1;
const [west, east, north, south] = [-138.1, -112.15, -67.6, -55.15];
const half = 2.65, face = -67.85, back = -66.25; // tower: half its width, its front, and the wall behind its porch

const pane = { kind: "sash", finish: iron, frame: 0.075, hung: true, lights: [1, 2], bar: 0.045 } as const;
const redLintel = { finish: red, high: 0.42, out: 0.05, horn: 0.29 } as const, redSill = { finish: red, high: 0.14, out: 0.06, horn: 0.13 } as const;
const top3 = punched({ w: 1.06, h: 1.77, head: "round", deep: 0.24, surround: null, sill: null, fill: pane });
const mid = punched({ w: 1.06, h: 1.86, deep: 0.24, surround: null, sill: redSill, lintel: redLintel, fill: pane });
const low1 = punched({ w: 1.1, h: 2.18, deep: 0.24, surround: null, sill: null, lintel: redLintel, fill: pane });
const broad = punched({ w: 2.53, h: 2.18, deep: 0.26, surround: null, sill: null, lintel: { ...redLintel, horn: 0.1, high: 0.4 }, fill: { kind: "sash", finish: iron, frame: 0.085, bar: 0.06, lights: [2, 2], transom: 0.27, upper: [1, 1] } });
const backTop = { ...top3, w: 0.95, h: 1.85, head: "flat" as const, lintel: { ...redLintel, high: 0.36, horn: 0.2 } };
const backMid = { ...mid, w: 0.95 }, backLow = { ...low1, w: 0.95 };
const barred = punched({ w: 0.98, h: 1.05, deep: 0.24, surround: null, sill: redSill, lintel: { ...redLintel, high: 0.36, horn: 0.2 }, fill: { kind: "sash", finish: iron, frame: 0.06, bar: 0.02, lights: [4, 5] } });
const lunette = punched({ w: 0.98, h: 0.8, head: "round", deep: 0.24, surround: null, sill: redSill, fill: { kind: "sash", finish: iron, frame: 0.06 } });
const attic = punched({ w: 2.07, h: 1.2, deep: 0.08, surround: { finish: white, wide: 0.14, out: 0.03 }, sill: null, fill: { kind: "sash", finish: iron, frame: 0.06, bar: 0.06, lights: [2, 2] } });

const at = (z: number, ...list: number[]) => beside(...list.map((d): Pt => [axis + d, z]));
const plinth = [{ to: up(1.1), finish: red, out: 0.2 }, { to: up(1.37), finish: pale, out: 0.16 }, { to: up(1.68), finish: red, out: 0.16 }, { to: up(2.05), finish: pale, out: 0.09 }, { to: up(2.33), finish: red, out: 0.13 }];
const frieze: Band = { y: up(11.87), high: 0.35, out: 0.05, finish: red }, dentilBand: Band = { y: up(9.18), high: 0.15, out: 0.1, finish: red };
const courses = [frieze, dentilBand], arcade = [...courses, { y: up(10.53), high: 0.16, out: 0.03, finish: red }];
const eaves: Edges = { cover: roofing, thick: 0.34, edge: white, soffit: white, gutter: null, over: 0.45, caps: null };
const flatEdge: Edges = { cover: "gravel", thick: 0.28, edge: white, soffit: white, gutter: null, over: 0.3, overRake: 0.25, caps: null };

const front = (s: number): Pick<FaceSpec, "rows" | "bands"> => ({
  bands: arcade,
  rows: [
    thin(row(up(9.34), at(north, s * 3.57, s * 6.19, s * 7.66, s * 10.35), top3)),
    thin(row(up(6.13), at(north, s * 3.65, s * 6.24, s * 7.76, s * 10.47), mid)),
    thin(row(up(2.33), at(north, s * 3.75, s * 10.7), low1)), thin(row(up(2.33), at(north, s * 7.28), broad)),
  ],
});
const southAt = [-136.6, -132.9, -130.7, -119.9, -118.4, -115.2].map((x): Pt => [x, south]);
const bay = -125.6; // survey: the south door

const nook: [Pt[], Pt[]] = [
  [[axis - half, face], [axis - 1.52, face], [axis - 1.52, face + 0.42], [axis - 1.07, face + 0.42], [axis - 1.07, face], [axis - 0.98, face], [axis - 0.98, back + 0.05], [axis - half, back + 0.05]],
  [[axis + 0.98, face], [axis + 1.07, face], [axis + 1.07, face + 0.42], [axis + 1.52, face + 0.42], [axis + 1.52, face], [axis + half, face], [axis + half, back + 0.05], [axis + 0.98, back + 0.05]],
];

const masses: Mass[] = [
  {
    // The north side is cut out where the tower stands, so that its steps can rise inside.
    name: "hall", outline: [[west, north], [axis - half, north], [axis - half, back], [axis + half, back], [axis + half, north], [east, north], [east, south], [west, south]],
    bases: plinth, bands: courses,
    roof: scanned([[-125.04, 15.74, -62.67, 32.1, 0], [-124.32, 15.68, -59.98, 31.6, 180], [-133.75, 15.3, -61.25, 31.5, 270], [-116.75, 15.8, -61.25, 32.5, 90]], eaves),
    faces: [
      { on: 0, ...front(-1) },
      { on: 4, ...front(1) },
      { on: [1, 3], bands: [], bases: [] },
      { on: 2, bands: [], bases: [{ to: up(2.33), finish: red }], rows: [row(0, at(back, 0), woodDoors({ w: 1.16, h: 2.42, deep: 0.12, surround: null, doors: { leaves: 1, leaf: 1.98, finish: iron, style: "glazed", upper: [1, 1] } }))] },
      { on: 5, rows: [] },
      {
        on: 6,
        rows: [
          thin(row(up(9.2), beside(...southAt), backTop)), thin(row(up(6.13), beside(...southAt), backMid)), thin(row(up(2.33), beside(...southAt), backLow)),
          row(up(9.75), beside([bay, south]), punched({ w: 2.2, h: 1.35, head: "round", deep: 0.24, surround: null, sill: redSill, fill: { kind: "sash", finish: iron, lights: [3, 1] } })),
          thin(row(up(6.9), beside([bay, south]), { ...backMid, w: 1.5, h: 1.6 })), thin(row(up(4.35), beside([bay, south]), { ...backMid, w: 1.5, h: 1.1, lintel: null })),
          row(up(1.05), beside([bay, south]), glassDoors({ w: 1.6, h: 2.7, deep: 0.3, surround: null, lintel: { finish: red, high: 0.42, horn: 0.29, out: 0.05 }, doors: { leaves: 2, leaf: 2.15, finish: iron } })),
        ],
      },
      {
        on: 7,
        rows: [
          thin(row(up(10.35), beside([west, -64.75], [west, -57.8]), lunette)), thin(row(up(6.62), beside([west, -64.65], [west, -57.8]), barred)), thin(row(up(3.15), beside([west, -64.6], [west, -57.85]), barred)),
        ],
      },
    ],
  },
  ...([-1, 1] as const).flatMap((s, i): Mass[] => [
    { name: "porch foot", outline: s < 0 ? box(axis - half - 0.2, axis - 0.98, face - 0.12, back + 0.05) : box(axis + 0.98, axis + half + 0.2, face - 0.12, back + 0.05), roof: open(2.3), bases: [{ to: up(1.1), finish: red, out: 0.05 }, { to: up(1.37), finish: pale }, { to: up(1.68), finish: red, out: 0.02 }, { to: up(2.02), finish: pale }, { to: up(2.33), finish: red, out: 0.02 }] },
    { name: "porch pier", outline: nook[i], foot: 2.28, roof: open(4.6), faces: [{ on: s < 0 ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 7], walls: smooth }] },
    // Attic rooms of the last rebuilding, with nearly level roofs.
    { name: "north dormer", outline: s < 0 ? box(axis - 8.25, axis - 3.1, -66.75, -61.6) : box(axis + 3.05, axis + 8.1, -66.75, -61.6), foot: 12.3, walls: roofing, roof: shed({ eave: 14.74, pitch: 2.6, falls: "n", ...flatEdge }), faces: [{ on: 0, walls: white, rows: [thin(row(up(13.12), middle(-1.2, 1.2), attic))] }] },
  ]),
  {
    name: "tower", outline: box(axis - half, axis + half, face, -64.5), foot: 4.56, soffit: smooth, roof: open(8.9),
    faces: [{ on: 0, bands: [{ y: up(6.03), high: 0.17, out: 0.06, finish: red }], rows: [row(up(6.17), middle(), punched({ w: 2.55, h: 1.47, head: "round", deep: 0.3, surround: null, sill: null, fill: { kind: "sash", finish: iron, frame: 0.1, bar: 0.14, lights: [2, 1] } }))] }],
  },
  {
    name: "tower top", outline: box(axis - 2.3, axis + 2.3, face + 0.4, -61.4), foot: 8.8, roof: scanned([[axis, 13.55, face + 0.4, 58, 0], [axis - 1.15, 14.95, -65, 56.5, 270], [axis + 1.15, 14.95, -65, 56.5, 90], [axis, 16.52, -61.3, 0, 180]], { cover: roofing, thick: 0.1, edge: smooth, soffit: smooth, over: 0.02, overRake: 0, gutter: null, caps: "metal" }),
  },
  { name: "south dormer", outline: box(-133.1, -117.1, -60.4, south - 0.35), foot: 12.3, walls: roofing, roof: shed({ eave: 14.64, pitch: 3, falls: "s", ...flatEdge }), faces: [{ on: 2, walls: white, rows: [thin(row(up(13.12), middle(-6.25, -3.75, -1.25, 1.25, 3.75, 6.25), attic))] }] },
  { name: "west dormer", outline: box(-137.2, -132.4, -63.0, -59.4), foot: 12.3, walls: roofing, roof: shed({ eave: 14.76, pitch: 1, falls: "w", ...flatEdge, over: 0.15 }) },
  { name: "east dormer", outline: box(-117.6, -112.4, -63.1, -59.2), foot: 12.3, walls: roofing, roof: shed({ eave: 14.78, pitch: 1, falls: "e", ...flatEdge, over: 0.1 }) },
  { name: "chimney breast", outline: box(west - 0.3, west + 0.2, -62.35, -60.65), roof: open(12.2), bases: plinth, bands: courses },
  chimney({ at: [-137.1, -61.1], size: [1.7, 1.9], foot: 11.8, top: 16.4, style: "plain", walls: pale }),
  {
    // Rounded stair of a later time, between this hall and the next one.
    name: "stair", outline: [[east - 0.1, -64.6], [-111.2, -64.9], [-110.26, -64.91], [-109.2, -64.72], [-108.1, -64.4], [-108.1, -59.05], [-110.2, -58.5], [east - 0.1, -59.0]], walls: stucco,
    roof: hip({ eave: 14.9, pitch: 24, cover: "metal", thick: 0.15, edge: "metal", over: 0.08, gutter: null, caps: null }),
    faces: [{ on: 1, rows: [thin(row([up(4.5), up(8.0), up(11.3)], middle(), punched({ w: 0.6, h: 0.75, deep: 0.12, surround: null, sill: { finish: stucco, high: 0.08, out: 0.04 }, fill: { kind: "sash", finish: iron, frame: 0.05 } })))] }],
  },
];

/** Teeth under the belt course along a wall. */
const teeth = (a: Pt, b: Pt, skip: readonly (readonly [number, number])[] = []): Part => {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), way = ((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 360) % 360;
  return own([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], way, (sink, f) => {
    sink.quiet = true;
    for (let i = 0, n = Math.round(long / 0.32); i < n; i++) {
      const u = -long / 2 + ((i + 0.5) * long) / n;
      if (!skip.some(([p, q]) => u > p && u < q)) block(sink, smooth, f, [u - 0.08, u + 0.08], [9.03, 9.18], [0, 0.08], { top: false });
    }
    sink.quiet = false;
  }, false);
};

/** Red arches over the top windows, and red blocks beside the broad ones. */
const arches: Part = own([axis, north], "n", (sink, f) => {
  for (const s of [-1, 1]) {
    const y = 10.58;
    for (const [d, gap] of [[3.57, 0], [6.19, 1], [7.66, -1], [10.35, 0]]) {
      const u = -s * d, k = -s * gap, meet = 39.3;
      // Where two windows stand together their arches run into one.
      hoop(sink, red, f, [u, y], [[0.53, 0.735, 0.05]], 0, 180, 10);
      hoop(sink, red, f, [u, y], [[0.735, 0.96, 0.05]], k < 0 ? meet : 0, k > 0 ? 180 - meet : 180, 12);
    }
    block(sink, red, f, [-s * 6.925 - 0.2, -s * 6.925 + 0.2], [10.58, 11.12], [0, 0.045]);
    if (sink.far) continue;
    const u = -s * 7.28;
    for (const e of [-1, 1]) {
      for (let i = 0; i < 7; i++) { const w = i % 2 ? 0.3 : 0.52, a = u + e * 1.27, y0 = 2.33 + i * 0.31; block(sink, red, f, [Math.min(a, a + e * w), Math.max(a, a + e * w)], [y0 + 0.01, y0 + 0.3], [0, 0.04]); }
      // Cut corners at the head of the broad window.
      sink.face(smooth, [f.at(u + e * 1.27, 3.95, 0.03), f.at(u + e * 1.27, 4.52, 0.03), f.at(u + e * 0.93, 4.52, 0.03)], f.out);
      sink.face(smooth, [f.at(u + e * 1.27, 3.95, 0.03), f.at(u + e * 0.93, 4.52, 0.03), f.at(u + e * 0.93, 4.52, -0.26), f.at(u + e * 1.27, 3.95, -0.26)], [-f.right[0] * e, -0.6, -f.right[2] * e]);
    }
    hoop(sink, pale, f, [u, 4.55], [[1.1, 1.42, 0.025]], 20, 160, 12);
    // Raised corner stones of the top floor.
    const c = s * -12.4;
    block(sink, pale, f, [c - 0.6, c + 0.6], [9.34, 11.6], [0, 0.09]);
    block(sink, red, f, [c - 0.62, c + 0.62], [11.6, 11.87], [0, 0.11]);
  }
});

/** The turreted entrance. Heights and widths from the photographs. */
const entrance: Part = own([axis, face], "n", (sink, f) => {
  const w = -0.4; // the upper wall stands back between its round shafts
  const slabTop = 8.9;
  sink.face(pale, [f.at(-half, slabTop, 0), f.at(half, slabTop, 0), f.at(half, slabTop, w), f.at(-half, slabTop, w)], [0, 1, 0]);
  for (const s of [-1, 1]) {
    const p = f.at(s * 1.83, 0, -0.5), c: Pt = [p[0], p[2]], n = sink.far ? 8 : 18;
    drum(sink, pale, c, [[8.6, 0.66], [9.1, 0.57], [12.4, 0.57]], n);
    drum(sink, red, c, [[12.4, 0.6], [12.83, 0.6], [12.83, 0.68], [12.97, 0.68], [12.97, 0.58]], n);
    drum(sink, pale, c, [[12.97, 0.6], [13.5, 0.6]], n);
    drum(sink, smooth, c, [[13.5, 0.6], [13.52, 0.57], [14.4, 0.57]], n);
    // White metal cones in rings.
    const tiers: [number, number][] = [[14.36, 0.57], [14.38, 0.74], [14.52, 0.76], [14.56, 0.68]];
    const k = 7; if (!sink.far) for (let i = 0; i < k; i++) { const r = 0.64 * (1 - i / k), y = 14.56 + (i * 1.05) / k; tiers.push([y, r + 0.02], [y + 0.07, r + 0.035], [y + 0.12, r - 0.03]); }
    tiers.push([15.62, 0.03]);
    drum(sink, white, c, tiers, n);
    if (sink.far) continue;
    turnedShaft(sink, white, [c[0], 15.6, c[1]], [[0, 0.02], [0.04, 0.06], [0.09, 0.06], [0.13, 0.005]], 8);
    sink.quiet = true;
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, [sn, cs] = [Math.sin(a), -Math.cos(a)]; for (const y of [13.66, 13.9, 14.14]) sink.face("dark", [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([q, v]) => [c[0] + sn * 0.574 - cs * q * 0.085, y + v * 0.16, c[1] + cs * 0.574 + sn * q * 0.085] as const), [sn, 0, cs]); }
    sink.quiet = false;
  }
  // Corbels, cornice and pierced parapet between the turrets.
  block(sink, red, f, [-1.83, 1.83], [12.83, 12.97], [w, 0.12], { bottom: true });
  block(sink, smooth, f, [-1.42, 1.42], [12.97, 13.5], [w, 0.02]);
  for (const s of [-1, 1]) block(sink, pale, f, s < 0 ? [-1.9, -1.42] : [1.42, 1.9], [12.97, 13.5], [w, 0.02]);
  block(sink, smooth, f, [-1.83, 1.83], [13.5, 13.62], [w, 0.06], { bottom: true });
  // Arch over the great window, with a raised rim.
  hoop(sink, red, f, [0, 6.36], [[1.275, 1.98, 0.07], [1.98, 2.12, 0.15]], 0, 180, 24);
  // Sloped shoulder under the upper wall.
  const [lo, hi] = [8.8, 9.32];
  sink.face(smooth, [f.at(-1.87, lo, 0.2), f.at(1.87, lo, 0.2), f.at(1.3, hi, w + 0.02), f.at(-1.3, hi, w + 0.02)], [f.nx, 1, f.nz]);
  for (const s of [-1, 1]) sink.face(smooth, [f.at(s * 1.87, lo, 0.2), f.at(s * 1.87, lo, w), f.at(s * 1.3, hi, w + 0.02)], [f.right[0] * s, 0.8, f.right[2] * s]);
  block(sink, red, f, [-1.9, 1.9], [8.67, lo], [0, 0.22], { bottom: true });
  // Balcony below the great window.
  block(sink, smooth, f, [-1.32, 1.32], [5.42, 6.1], [0, 0.3], { bottom: true });
  block(sink, smooth, f, [-1.36, 1.36], [6.04, 6.17], [0, 0.36], { bottom: true });
  // Head of the porch: name stone and two pairs of curved corbels.
  block(sink, smooth, f, [-1.6, 1.6], [4.62, 5.06], [0, 0.05], { bottom: true });
  for (const s of [-1, 1]) {
    const line: [number, number][] = [[0.6, 4.6], [0.61, 4.42], [0.7, 4.3], [0.84, 4.26], [0.85, 4.1], [0.92, 3.98], [1.06, 3.9]], q = (u: number, y: number, d: number) => f.at(s * u, y, d);
    const deep = -0.75, end = 2.05;
    sink.face(red, [...line.map(([u, y]) => q(u, y, 0.05)), q(end - 0.25, 3.9, 0.05), q(end - 0.25, 4.26, 0.05), q(end, 4.26, 0.05), q(end, 4.6, 0.05)], f.out);
    for (let i = 1; i < line.length; i++) { const [[u0, y0], [u1, y1]] = [line[i - 1], line[i]]; sink.face(smooth, [q(u0, y0, 0.05), q(u1, y1, 0.05), q(u1, y1, deep), q(u0, y0, deep)], [f.right[0] * s * (y1 - y0), -(u1 - u0) - 0.01, f.right[2] * s * (y1 - y0)]); }
    sink.face(red, [q(1.06, 3.9, 0.05), q(end - 0.25, 3.9, 0.05), q(end - 0.25, 3.9, -0.42), q(1.06, 3.9, -0.42)], [0, -1, 0]);
    // Behind the corbels the opening is as wide as their feet.
    sink.face(smooth, [q(0.98, 3.9, deep), q(0.6, 4.6, deep), q(0.98, 4.6, deep)], [-f.out[0], 0, -f.out[2]]);
    if (sink.far) continue;
    // Granite column in its corner.
    const p = f.at(s * 1.295, 2.3, -0.2);
    turnedShaft(sink, smooth, p, [[0, 0.21], [0.07, 0.21], [0.1, 0.18], [0.15, 0.17]], 14);
    turnedShaft(sink, granite, p, [[0.13, 0.145], [1.3, 0.14]], 14);
    turnedShaft(sink, smooth, p, [[1.28, 0.16], [1.33, 0.16], [1.36, 0.14], [1.5, 0.21], [1.6, 0.22]], 14);
    for (let i = 0; i < 5; i++) { const wide = i % 2 ? 0.34 : 0.55, y = 2.33 + i * 0.315; block(sink, red, f, s < 0 ? [-1.52 - wide, -1.52] : [1.52, 1.52 + wide], [y + 0.01, y + 0.305], [0, 0.04]); }
  }
  if (sink.far) return;
  sink.quiet = true;
  for (let i = 0; i < 8; i++) {
    const u = -1.2 + (i * 2.4) / 7;
    block(sink, smooth, f, [u - 0.085, u + 0.085], [12.5, 12.83], [w, 0.06], { top: false });
    block(sink, smooth, f, [u - 0.085, u + 0.085], [12.17, 12.5], [w, -0.14], { top: false });
  }
  const hole = (u: number, y: number, d: number, a = 0.055) => sink.face("dark", [f.at(u - a, y, d), f.at(u + a, y, d), f.at(u + a, y + a * 2, d), f.at(u - a, y + a * 2, d)], f.out);
  for (let i = 0; i < 13; i++) for (const y of [13.04, 13.2, 13.36]) hole(-1.27 + (i * 2.54) / 12, y, 0.025, 0.045);
  // Basket weave of the balcony.
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) if ((i + k) % 2 === 0) block(sink, smooth, f, [-1.3 + i * 0.29, -1.3 + i * 0.29 + 0.27], [5.46 + k * 0.145, 5.46 + k * 0.145 + 0.13], [0.3, 0.37], { bottom: true });
  for (let i = 0; i < 12; i++) { const u = -1.45 + (i * 2.9) / 11; block(sink, smooth, f, [u - 0.07, u + 0.07], [8.55, 8.67], [0, 0.14], { top: false }); }
  sink.quiet = false;
  // Its rounded underside.
  for (const [y0, y1, a, b, d0, d1] of [[5.28, 5.42, 1.2, 1.3, 0.22, 0.3], [5.17, 5.28, 0.95, 1.2, 0.12, 0.22], [5.08, 5.17, 0.5, 0.95, 0.03, 0.12]]) {
    sink.face(smooth, [f.at(-a, y0, d0), f.at(a, y0, d0), f.at(b, y1, d1), f.at(-b, y1, d1)], [f.nx, -0.9, f.nz]);
    for (const s of [-1, 1]) sink.face(smooth, [f.at(s * a, y0, d0), f.at(s * b, y1, d1), f.at(s * b, y1, 0), f.at(s * a, y0, 0)], [f.right[0] * s, -1, f.right[2] * s]);
  }
  // Red tablet with the year, a stepped border and the university's shield.
  block(sink, smooth, f, [-0.7, 0.7], [10.15, 11.38], [w, w + 0.07]);
  const d = w + 0.07;
  for (const s of [-1, 1]) {
    block(sink, smooth, f, [s * 0.66 - 0.035, s * 0.66 + 0.035], [10.15, 11.38], [d, d + 0.03]);
    block(sink, smooth, f, [-0.7, 0.7], [10.765 + s * 0.58 - 0.035, 10.765 + s * 0.58 + 0.035], [d, d + 0.03], { bottom: true });
    for (let i = 0; i < 5; i++) block(sink, smooth, f, [s * 0.57 - 0.035, s * 0.57 + 0.035], [10.36 + i * 0.19, 10.45 + i * 0.19], [d, d + 0.02]);
  }
  const shield: [number, number][] = [[-0.15, 10.95], [-0.15, 10.68], [-0.09, 10.56], [0, 10.5], [0.09, 10.56], [0.15, 10.68], [0.15, 10.95]];
  sink.face(smooth, shield.map(([u, y]) => f.at(u, y, d + 0.03)), f.out);
  for (let i = 0; i < 7; i++) { const [a, b] = [shield[i], shield[(i + 1) % 7]]; sink.face(smooth, [f.at(a[0], a[1], d), f.at(b[0], b[1], d), f.at(b[0], b[1], d + 0.03), f.at(a[0], a[1], d + 0.03)], [f.right[0] * (a[1] - b[1]), b[0] - a[0], f.right[2] * (a[1] - b[1])]); }
  block(sink, smooth, f, [-0.17, 0.17], [11.0, 11.05], [d, d + 0.04], { bottom: true });
});

/** Stone gable with an arched opening, on the slope of the tower roof. */
const gablet: Part = own([axis, face + 0.35], "n", (sink, f) => {
  const [a, y0, y1] = [0.88, 13.6, 14.62];
  const side = (s: number, y: readonly [number, number], out: number, finish: typeof red) => block(sink, finish, f, s < 0 ? [-a, -0.38] : [0.38, a], y, [-1.6, out]);
  for (const s of [-1, 1]) { side(s, [y0, 14.05], 0.08, red); side(s, [14.05, 14.5], 0.04, pale); }
  block(sink, smooth, f, [-1.0, 1.0], [14.5, y1], [-1.6, 0.12], { bottom: true });
  const p = (u: number, y: number, d: number) => f.at(u, y, d), peak = 15.78, foot = 14.62;
  sink.face(pale, [p(-0.92, foot, 0.02), p(0.92, foot, 0.02), p(0, peak - 0.12, 0.02)], f.out);
  hoop(sink, red, f, [0, foot], [[0.36, 0.64, 0.07]], 0, 180, 12);
  sink.face("dark", [[-0.36, 0], [0.36, 0], ...Array.from({ length: 7 }, (_, i): [number, number] => [Math.cos((i * Math.PI) / 6) * 0.36, Math.sin((i * Math.PI) / 6) * 0.36])].map(([u, v]) => p(u, foot + v, 0.03)), f.out);
  sink.face("glass", [p(-0.38, y0, -0.15), p(0.38, y0, -0.15), p(0.38, 14.5, -0.15), p(-0.38, 14.5, -0.15)], f.out);
  for (const s of [-1, 1]) {
    // Raked copings and the roof behind them.
    sink.face(smooth, [p(s * 1.02, foot, 0.12), p(0, peak + 0.06, 0.12), p(0, peak - 0.12, 0.12), p(s * 0.86, foot, 0.12)], f.out);
    sink.face(smooth, [p(s * 1.02, foot, 0.12), p(0, peak + 0.06, 0.12), p(0, peak + 0.06, -0.12), p(s * 1.02, foot, -0.12)], [f.right[0] * s, 0.9, f.right[2] * s]);
    sink.face(smooth, [p(s * 0.86, foot, 0.12), p(0, peak - 0.12, 0.12), p(0, peak - 0.12, 0.02), p(s * 0.86, foot, 0.02)], [-f.right[0] * s, -0.9, -f.right[2] * s]);
    sink.face(roofing, [p(s * 0.98, foot, -0.1), p(0, peak, -0.1), p(0, peak, -1.7), p(s * 0.98, foot, -1.7)], [f.right[0] * s, 0.9, f.right[2] * s]);
    if (!sink.far) for (const [q, v] of [[0.38, -1], [0.0, 0]]) block(sink, iron, f, [s * q - 0.03, s * q + 0.03], [y0, 14.5], [-0.15, -0.09 + v * 0]);
  }
});

/** White downpipes with square heads beside the tower. */
const pipes: Part = own([axis, north], "n", (sink, f) => {
  for (const u of [-2.9, 2.9]) {
    block(sink, white, f, [u - 0.16, u + 0.16], [11.95, 12.3], [0.02, 0.26], { bottom: true });
    block(sink, white, f, [u - 0.06, u + 0.06], [2.35, 11.95], [0.05, 0.17]);
    for (const y of [3.4, 5.4, 8.6, 11.3]) block(sink, white, f, [u - 0.08, u + 0.08], [y, y + 0.09], [0, 0.19], { bottom: true });
  }
}, false);

/** Two wide pilasters beside the south stair, with small grids of blocks. */
const pilasters: Part = own([bay, south], "s", (sink, f) => {
  for (const u of [-2.8, 2.8]) {
    block(sink, pale, f, [u - 0.5, u + 0.5], [2.33, 12.15], [0, 0.25]);
    if (sink.far) continue;
    block(sink, red, f, [u - 0.52, u + 0.52], [9.18, 9.34], [0, 0.3], { bottom: true });
    let foot = 0.4;
    for (const { to, finish, out } of plinth) { block(sink, finish, f, [u - 0.5 - out, u + 0.5 + out], [foot, to + floor], [0, 0.25 + out], { bottom: true }); foot = to + floor; }
    sink.quiet = true;
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) block(sink, smooth, f, [u - 0.33 + i * 0.17, u - 0.21 + i * 0.17], [8.3 + k * 0.17, 8.42 + k * 0.17], [0.25, 0.29], { bottom: true });
    sink.quiet = false;
  }
  hoop(sink, red, f, [0, 10.0], [[1.12, 1.55, 0.05]], 0, 180, 14);
});

export const woodbury = hallSite(
  {
    name: "Woodbury Arts and Sciences", floor, walls: pale, masses,
    parts: [
      distant(masses), arches, entrance, gablet, pipes, pilasters,
      own([west, 0], "w", (sink, f) => { for (const z of [-64.75, -57.8]) hoop(sink, red, f, [z, 10.66], [[0.49, 0.8, 0.05]], 0, 180, 8); }),
      teeth([west, north], [axis - half, north]), teeth([axis + half, north], [east, north]), teeth([east, south], [west, south], [[-3.0 - (bay - axis) + 0.5, -1.9]]), teeth([west, south], [west, north], [[-0.9, 1.0]]),
      carved({ text: "WOODBURY HALL", at: [axis, face - 0.052], y: 4.72, high: 0.25, wide: 2.5, faces: "n", finish: smooth, stroke: 0.2, tone: [0.55, 0.5, 0.5] }),
      carved({ text: "18", at: [axis + 0.33, face + 0.4 - 0.1], y: 10.66, high: 0.2, wide: 0.2, faces: "n", finish: smooth, stroke: 0.2, tone: [0.55, 0.5, 0.5] }),
      carved({ text: "90", at: [axis - 0.33, face + 0.4 - 0.1], y: 10.66, high: 0.2, wide: 0.26, faces: "n", finish: smooth, stroke: 0.2, tone: [0.55, 0.5, 0.5] }),
      steps({ at: [axis, back], faces: "n", wide: 1.94, top: floor, landing: 0.45, bottom: 0.9, tread: 0.3, riser: 0.145, finish: "concrete", cheeks: null, rails: null }),
    ],
  },
  { footprints: ["Woodbury Arts and Sciences"], clearPlanted: [[-135, -116, -52, -28]],
    // The walk to the north door is open in the photographs of 2013 and 2025.
    clear: [[-128, -121, -82, -67]], ...ownWalls, rings: standing(masses) },
);
