import {
  beside, block, blocks, box, facing, flat, glassDoors, hallSite, lamp, louvred, middle, plant, punched, ribbon, row, scanned, serviceDoor, steps, wall,
  type Edges, type FaceSpec, type Frame, type Mass, type Opening, type Part, type Pt, type Row, type Sink,
} from "../kit/index.ts";
import { carved, distant, hoop, own, ownWalls, standing, thin } from "./parts/quad.ts";

// University Theatre: the Buckingham Library of 1902 with later stage, wings and link. Pale brick on red sandstone, dark green iron cornices.
// Roofs, stage house, steps and all wall lines: laser scan, 2020.
// North front: two photographs, cameras solved, good to 0.2 m. Link and west wing: one small photograph, good to 0.5 m.
// The scan puts the old front 0.5 m east of the survey outline. The door follows the scan.
// Guesses: every window on the south and west sides, on the east block, and the west half of the west wing.

const floor = 8.5; // scan: top of the front steps
const up = (y: number) => y - floor;
const stone = "limestone", iron = "black";
const cream = blocks({ high: 0.07, long: 0.31, gap: 0.007, rough: 0.12, vary: 0.05, joint: [0.5, 0.47, 0.42], mix: [{ color: [0.6, 0.55, 0.47], share: 5 }, { color: [0.64, 0.6, 0.53], share: 3 }, { color: [0.54, 0.49, 0.41], share: 2 }] });
const red = blocks({ high: 0.42, long: 1.15, gap: 0.012, rough: 0.3, vary: 0.08, joint: [0.26, 0.12, 0.08], mix: [{ color: [0.44, 0.17, 0.105], share: 3 }, { color: [0.48, 0.2, 0.13], share: 2 }] });
const verde = blocks({ high: 40, long: 40, gap: 0, rough: 0.05, vary: 0, joint: [0.03, 0.04, 0.035], mix: [{ color: [0.035, 0.05, 0.042], share: 1 }] });
const awning = blocks({ high: 40, long: 40, gap: 0, rough: 0.02, vary: 0, joint: [0.02, 0.02, 0.02], mix: [{ color: [0.03, 0.032, 0.036], share: 1 }] });

const axis = -214.85;
const [west, east, north] = [-224.75, -204.95, 45.75];
const pane = { kind: "sash", finish: iron, frame: 0.085, bar: 0.05, hung: true, lights: [1, 2] } as const;
const jamb = { finish: stone, wide: 0.17, head: 0.05, out: 0.03 } as const;
const upper = punched({ w: 1.3, h: 2.54, head: "round", deep: 0.3, surround: jamb, sill: null, fill: pane });
const lower = punched({ w: 1.36, h: 2.95, head: "round", deep: 0.32, surround: jamb, sill: null, fill: pane });
const cellar = punched({ w: 1.5, h: 1.32, deep: 0.35, surround: null, sill: null, fill: { ...pane, hung: false, lights: [8, 1], frame: 0.06, bar: 0.02 } });
const door = glassDoors({ w: 3.2, h: 4.05, head: "round", deep: 1.0, surround: { finish: stone, wide: 0.2, head: 0.05, out: 0.04 }, doors: { leaves: 4, leaf: 2.38, finish: iron, upper: [1, 1] } });
const strip = punched({ w: 0.85, h: 8.0, deep: 0.25, surround: { finish: stone, wide: 0.1, out: 0.02 }, sill: { finish: stone, high: 0.1, out: 0.05, horn: 0.05 }, fill: { kind: "sash", finish: iron, frame: 0.05, bar: 0.035, lights: [2, 13] } });
const short = punched({ w: 0.85, h: 1.1, deep: 0.25, surround: null, sill: { finish: stone, high: 0.1, out: 0.04 }, fill: { kind: "sash", finish: iron, frame: 0.05, lights: [1, 1] } });
const slim = punched({ w: 1.1, h: 3.2, deep: 0.25, surround: null, sill: { finish: stone, high: 0.12, out: 0.05 }, fill: { kind: "sash", finish: iron, frame: 0.06, lights: [2, 4] } });
const square = punched({ w: 1.1, h: 1.6, deep: 0.25, surround: null, sill: { finish: stone, high: 0.12, out: 0.05 }, fill: { kind: "sash", finish: iron, frame: 0.06, lights: [2, 2] } });
const blind = (w: number, h: number): Opening => louvred({ w, h, head: "round", deep: 0.3, surround: { finish: stone, wide: 0.16, out: 0.04 }, sill: { finish: stone, high: 0.14, out: 0.08, horn: 0.12 }, fill: { kind: "blind", finish: cream } });
const attic = (n: number): Opening => ribbon({ w: n * 0.665, h: 0.5, deep: 0.1, cols: n, stone: 0.17, stoneFinish: verde, surround: null, sill: null, fill: { kind: "sash", finish: iron, frame: 0.02 } });

const doubles = [-6.85, -4.35, 4.35, 6.85], pairs = [-6.85, -4.35, -1.2, 1.2, 4.35, 6.85];
const front = (list: number[]) => beside(...list.map((d): Pt => [axis + d, north]));
const base = [{ to: up(6.95), finish: red, out: 0.2 }, { to: up(7.92), finish: red, out: 0.12 }];
const belt = { y: up(9.02), high: 0.2, out: 0.09, finish: stone } as const, lines = [{ y: up(19.16), high: 0.12, out: 0.04, finish: stone }, { y: up(19.38), high: 0.12, out: 0.05, finish: stone }] as const;
const tiles: Edges = { cover: "tile", thick: 0.32, edge: verde, soffit: verde, gutter: null, over: 0.8 };
const linkAt: Pt[] = [-229.3, -231.7, -234.2, -236.65, -239.1].map((x): Pt => [x, 49]);
const south: Pt[] = linkAt.map(([x]): Pt => [x, 69.2]);
const annex = (list: Row[]): Pick<FaceSpec, "bases" | "bands" | "rows"> => ({ bases: base, bands: [belt], rows: list });

const masses: Mass[] = [
  {
    name: "library", outline: box(west, east, north, 72.2), bases: base, bands: [belt, ...lines],
    roof: scanned([[-222.72, 23.03, 60.67, 26.3, 270], [-206.94, 23.01, 59.56, 26, 90], [-214.7, 22.81, 47.6, 26.4, 0]], { ...tiles, flatAt: 24.6, flatCover: "gravel" }),
    faces: [
      {
        on: 0, bases: base, bands: [belt, { y: up(14.46), high: 0.2, out: 0.11, finish: stone }, { y: up(16.32), high: 0.26, out: 0.09, finish: stone }, ...lines],
        rows: [thin(row(up(14.68), front(pairs), upper)), thin(row(up(9.28), front(doubles), lower)), thin(row(up(6.58), front(doubles), cellar)), row(0, front([0]), door)],
      },
      { on: 1, bases: base, bands: [belt, ...lines], rows: [row(up(7.32), beside([east, 61.6]), glassDoors({ w: 1.9, h: 2.75, deep: 0.3, surround: null, doors: { leaves: 2, finish: iron } }))] },
    ],
  },
  {
    // Wooden lantern on the old roof, with a row of small crossed panes.
    name: "lantern", outline: box(-219.0, -210.65, 51.95, 75.4), foot: 23.4, walls: verde,
    roof: scanned([[-217.31, 27.63, 63.22, 27.1, 270], [-212.3, 27.59, 63.24, 27.3, 90], [-214.91, 27.99, 54.57, 24.5, 0], [-214.82, 27.58, 73.48, 25.6, 180]], tiles),
    faces: [{ on: [0, 2], rows: [thin(row(up(25.35), middle(), attic(12)))] }, { on: [1, 3], rows: [thin(row(up(25.35), middle(), attic(34)))] }],
  },
  { name: "stage house", outline: box(-224.9, -204.6, 71.9, 81.9), walls: cream, roof: flat({ y: 24.87, parapet: 0.55, coping: verde, copingHigh: 0.14, copingOut: 0.08 }) },
  {
    name: "back", outline: box(-231.3, -206.85, 73.0, 87.85), bases: [{ to: up(8.6), finish: red, out: 0.06 }],
    roof: scanned([[-215.58, 15.88, 84.75, 26.5, 180], [-229.09, 15.56, 79.25, 26.2, 270]], { ...tiles, over: 0.5 }),
    faces: [
      { on: 2, bases: [{ to: up(8.6), finish: red, out: 0.06 }], rows: [thin(row(up(10.2), middle(-9.3, -5.6, -1.9, 1.9, 5.6, 9.3), square))] },
      { on: 3, bases: [{ to: up(8.6), finish: red, out: 0.06 }], rows: [thin(row(up(10.2), middle(-4.6, 0, 4.6), square))] },
    ],
  },
  {
    name: "east block", outline: box(-206, -198.75, 68.15, 73.5), roof: scanned([[-200.72, 19.51, 68.86, 25.7, 0], [-200.92, 19.67, 71.78, 25.1, 180]], { ...tiles, over: 0.5, overRake: 0.35 }),
    faces: [
      { on: 0, ...annex([thin(row(up(13.0), beside([-202.0, 68.15]), slim)), thin(row(up(9.6), beside([-202.0, 68.15]), square))]) },
      { on: 1, ...annex([thin(row(up(13.0), middle(-1.2, 1.2), slim)), thin(row(up(9.6), middle(-1.2, 1.2), square))]) },
    ],
  },
  {
    name: "east block south", outline: box(-206, -198.75, 73.3, 84.5), roof: scanned([[-201.29, 17.67, 77.38, 26.6, 90], [-203, 17.1, 82.75, 25, 180]], { ...tiles, over: 0.5 }),
    faces: [
      { on: 1, ...annex([thin(row(up(12.2), middle(-3.4, 0, 3.4), square)), thin(row(up(9.4), middle(-3.4, 0, 3.4), square))]) },
      { on: 2, ...annex([thin(row(up(12.2), middle(-1.5, 1.5), square)), thin(row(up(9.4), middle(-1.5, 1.5), square))]) },
    ],
  },
  {
    name: "east annex", outline: box(-206, -199.5, 49.1, 56.5), walls: "buff", bases: base,
    roof: scanned([[-202.35, 13.18, 49.6, 25.2, 0], [-201.84, 13.59, 55.79, 26.8, 180]], { thick: 0.2, gutter: null, over: 0.55, overRake: 0.35 }),
    faces: [
      { on: 0, ...annex([thin(row(up(9.4), beside([-202.2, 49.1]), punched({ w: 1.4, h: 2.1, deep: 0.22, surround: { finish: stone, wide: 0.14, out: 0.03 }, fill: { ...pane } }))), thin(row(up(6.75), beside([-202.2, 49.1]), short))]) },
      { on: 1, ...annex([thin(row(up(9.4), middle(-1.6, 1.6), punched({ w: 1.4, h: 2.1, deep: 0.22, surround: { finish: stone, wide: 0.14, out: 0.03 }, fill: { ...pane } }))), thin(row(up(6.75), middle(-1.6, 1.6), short))]) },
    ],
  },
  {
    name: "link", outline: box(-242.2, west + 0.2, 49, 69.2), roof: flat({ y: 19.32, parapet: 0.16, coping: verde, copingHigh: 0.1, copingOut: 0.5 }), bases: [{ to: up(7.0), finish: "concrete", out: 0.05 }],
    faces: [
      { on: 0, bands: [{ y: up(8.7), high: 0.26, out: 0.08, finish: stone }], rows: [thin(row(up(9.05), beside(...linkAt), strip)), thin(row(up(6.75), beside(...linkAt), short))] },
      { on: 2, bands: [{ y: up(8.7), high: 0.26, out: 0.08, finish: stone }], rows: [thin(row(up(9.05), beside(...south), strip)), row(up(6.65), beside([-234.41, 69.2]), serviceDoor({ w: 1.8, h: 1.95, doors: { leaves: 2, finish: iron } })), thin(row(up(6.95), beside(south[0], south[3], south[4]), { ...short, h: 0.95 }))] },
    ],
  },
  {
    name: "west wing", outline: box(-262.95, -241.95, 48.1, 71.6), bases: [{ to: up(8.1), finish: "concrete", out: 0.05 }],
    roof: scanned([[-259.5, 21.49, 60.03, 22.5, 270], [-252.97, 21.2, 68.67, 22.4, 180], [-252.4, 21.37, 50.71, 22.3, 0], [-245.23, 21.45, 59.12, 22.5, 90]], { ...tiles, over: 0.6 }),
    faces: [
      { on: 0, rows: [thin(row(up(8.2), beside([-245.5, 48], [-259.5, 48]), blind(3.0, 4.0))), thin(row(up(8.3), beside([-249.1, 48], [-251.4, 48], [-253.6, 48], [-255.9, 48]), blind(1.25, 2.95)))] },
      { on: 1, rows: [row(up(7.75), beside([-242, 48.55]), serviceDoor({ w: 0.8, h: 2.1 }))] },
      { on: 2, rows: [thin(row(up(9.4), beside([-252.0, 71.6], [-248.6, 71.6], [-245.2, 71.6]), blind(1.25, 2.95)))] },
      { on: 3, rows: [thin(row(up(9.0), beside(...[51.2, 54.7, 58.2, 61.7].map((z): Pt => [-263, z])), blind(1.25, 2.95)))] },
    ],
  },
  {
    name: "west wing corner", outline: box(-264.95, -254.75, 65.9, 78.5), bases: [{ to: up(8.1), finish: "concrete", out: 0.05 }],
    roof: scanned([[-259.95, 18.38, 76.78, 21.8, 180], [-263.56, 18.36, 72.23, 22.5, 270], [-255.71, 18.17, 73.7, 21.6, 90]], { ...tiles, over: 0.5 }),
    faces: [
      { on: 2, rows: [thin(row(up(13.2), middle(-3, 0, 3), square)), thin(row(up(9.4), middle(-3, 0, 3), square))] },
      { on: 3, rows: [thin(row(up(13.2), middle(-3.2, 0, 3.2), square)), thin(row(up(9.4), middle(-3.2, 0, 3.2), square))] },
    ],
  },
];

/** Iron cornice under an eave: a moulded bed with dentils, then brackets that carry the crown. */
const cornice = (a: Pt, b: Pt, top: number, o: { out: number; bracket?: number; dentil?: boolean; ends?: number; /** Only the crown, with no bed below it. */ slight?: boolean }): Part => {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), way = ((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 360) % 360, e = o.ends ?? 0;
  return own([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], way, (sink, f) => {
    const h = long / 2, { out } = o;
    block(sink, verde, f, [-h - e * out, h + e * out], [top - 0.34, top], [0, out]);
    if (o.slight) return;
    if (sink.far) return void block(sink, verde, f, [-h - e * 0.2, h + e * 0.2], [top - 1.0, top - 0.34], [0, 0.2]);
    block(sink, verde, f, [-h - e * 0.16, h + e * 0.16], [top - 0.82, top - 0.34], [0, 0.16], { top: false });
    block(sink, verde, f, [-h - e * 0.07, h + e * 0.07], [top - 1.02, top - 0.82], [0, 0.07], { top: false });
    sink.quiet = true;
    if (o.bracket) for (let i = 0, n = Math.round(long / o.bracket); i <= n; i++) {
      const u = -h + 0.1 + (i * (long - 0.2)) / n;
      block(sink, verde, f, [u - 0.09, u + 0.09], [top - 0.56, top - 0.34], [0.16, out - 0.14], { top: false });
      block(sink, verde, f, [u - 0.07, u + 0.07], [top - 0.68, top - 0.56], [0.16, 0.36], { top: false });
    }
    if (o.dentil !== false) for (let i = 0, n = Math.round(long / 0.23); i < n; i++) { const u = -h + ((i + 0.5) * long) / n; block(sink, verde, f, [u - 0.06, u + 0.06], [top - 0.97, top - 0.84], [0.07, 0.15], { top: false }); }
    sink.quiet = false;
  });
};

/** Scrolled keystone with a small cap. */
const key = (sink: Sink, f: Frame, u: number, y0: number, y1: number, w: number) => {
  block(sink, stone, f, [u - w / 2, u + w / 2], [y0, y1 - 0.12], [0, 0.24], { top: false });
  block(sink, stone, f, [u - w * 0.36, u + w * 0.36], [y0 + 0.08, y1 - 0.2], [0.24, 0.3], { top: false });
  block(sink, stone, f, [u - w * 0.75, u + w * 0.75], [y1 - 0.12, y1], [0, 0.36]);
};
/** Carved stone of the old front: arches, keystones, rosettes, panels and shields. */
const carving: Part = own([axis, north], "n", (sink, f) => {
  for (const u of pairs) { hoop(sink, stone, f, [u, 16.58], [[0.7, 1.04, 0.06], [1.04, 1.17, 0.13]]); if (!sink.far) key(sink, f, u, 17.2, 18.08, 0.34); }
  for (const u of doubles) { hoop(sink, stone, f, [u, 11.55], [[0.72, 1.08, 0.06], [1.08, 1.24, 0.13]]); if (!sink.far) key(sink, f, u, 12.2, 13.12, 0.36); }
  hoop(sink, stone, f, [0, 10.95], [[1.72, 2.08, 0.07], [2.08, 2.42, 0.12], [2.42, 2.58, 0.2]], 0, 180, 26);
  key(sink, f, 0, 12.6, 13.92, 0.55);
  for (const u of [0, -8.45, 8.45]) { hoop(sink, stone, f, [u, 18.37], [[0.22, 0.33, 0.05], [0.33, 0.37, 0.08]], 0, 360, 20); sink.face(stone, Array.from({ length: 12 }, (_, i) => f.at(u + Math.sin((i * Math.PI) / 6) * 0.23, 18.37 + Math.cos((i * Math.PI) / 6) * 0.23, 0.02)), f.out); }
  if (sink.far) return;
  // Caps under the lower arches, and slim shafts beside every window.
  for (const s of [-1, 1]) {
    for (const [a, b] of [[4.35 + 0.68, 6.85 - 0.68], [3.1, 4.35 - 0.68], [6.85 + 0.68, 8.15]]) block(sink, stone, f, s < 0 ? [-b, -a] : [a, b], [11.28, 11.5], [0, 0.09], { bottom: true });
    block(sink, stone, f, s < 0 ? [-2.6, -1.62] : [1.62, 2.6], [10.68, 10.93], [0, 0.2], { bottom: true });
    for (const u of [1.85, 2.35]) block(sink, stone, f, [s * u - 0.1, s * u + 0.1], [9.22, 10.68], [0, 0.11], { top: false });
    block(sink, stone, f, [s * 9.35 - 0.3, s * 9.35 + 0.3], [13.62, 14.46], [0, 0.1], { bottom: true });
    block(sink, stone, f, [s * 9.35 - 0.2, s * 9.35 + 0.2], [13.74, 14.3], [0.1, 0.14]);
  }
  for (const [list, r, y0, y1] of [[pairs, 0.75, 14.68, 16.32], [doubles, 0.78, 9.28, 11.28]] as const)
    for (const u of list) for (const s of [-1, 1]) block(sink, stone, f, [u + s * (r + 0.12) - 0.07, u + s * (r + 0.12) + 0.07], [y0, y1], [0, 0.08], { top: false });
  // Fan over the doors.
  const o = -0.98, y = 10.95;
  block(sink, iron, f, [-1.6, 1.6], [y - 0.06, y + 0.02], [o - 0.03, o + 0.06], { bottom: true });
  for (let i = 1; i < 8; i++) { const a = (i * Math.PI) / 8, [c, n] = [Math.cos(a), Math.sin(a)], t = 0.022; sink.face(iron, [f.at(c * 0.2 - n * t, y + n * 0.2 + c * t, o + 0.03), f.at(c * 0.2 + n * t, y + n * 0.2 - c * t, o + 0.03), f.at(c * 1.6 + n * t, y + n * 1.6 - c * t, o + 0.03), f.at(c * 1.6 - n * t, y + n * 1.6 + c * t, o + 0.03)], f.out); }
  for (const r of [0.2, 0.82]) hoop(sink, iron, f, [0, y], [[r - 0.025, r + 0.025, o + 0.04]], 0, 180, 16);
  for (const [u, w] of [[2.2, 1.12], [0, 2.4], [-2.2, 1.14]]) {
    // Raised frames of the three name panels, seen from the front with the year on the right.
    for (const s of [-1, 1]) { block(sink, stone, f, [-u - w / 2 - 0.04, -u + w / 2 + 0.04], [19.97 + s * 0.25 - 0.03, 19.97 + s * 0.25 + 0.03], [0, 0.05]); block(sink, stone, f, [-u + s * (w / 2 + 0.01) - 0.03, -u + s * (w / 2 + 0.01) + 0.03], [19.72, 20.22], [0, 0.05]); }
    sink.face(stone, [f.at(-u - w / 2, 19.75, 0.012), f.at(-u + w / 2, 19.75, 0.012), f.at(-u + w / 2, 20.19, 0.012), f.at(-u - w / 2, 20.19, 0.012)], f.out);
  }
});

/** Crosses in the panes of the lantern. */
const crosses: Part = ({ sink }) => {
  if (sink.far) return;
  for (const [at, way, n] of [[[-214.825, 51.95], "n", 12], [[-210.65, 63.675], "e", 34], [[-219.0, 63.675], "w", 34], [[-214.825, 75.4], "s", 12]] as [Pt, string, number][])
    own(at, way, (to, f) => {
      const w = 0.665 - 0.17 / n, t = 0.012;
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * (w + 0.005), [a, b] = [0.24, 0.23], y = 25.6, d = -0.07;
        if (i % 5 === 3) continue;
        for (const s of [-1, 1]) to.face(iron, [f.at(u - a * s - t, y - b, d), f.at(u - a * s + t, y - b, d), f.at(u + a * s + t, y + b, d), f.at(u + a * s - t, y + b, d)], f.out);
      }
    })({ sink } as never);
};

/** Stone and brick cheeks of the front steps, stepped down on both sides. Scan: 9.4, 8.5 and 7.9. */
const cheeks: Part[] = [-1, 1].flatMap((s): Part[] => {
  const x = axis + s * 2.72, put = (z0: number, z1: number, top: number, thick: number, finish: typeof red, cap: typeof red | "limestone") => wall({ from: [x, z0], to: [x, z1], thick, top, finish, cap });
  return [
    put(39.35, 40.9, 7.92, 1.3, red, red), put(40.9, 42.2, 8.5, 1.1, red, red), put(42.2, 42.9, 9.05, 0.95, cream, stone), put(42.9, 43.95, 9.75, 1.0, cream, stone), put(43.95, 45.7, 9.4, 0.8, cream, stone),
    lamp({ at: [x, 43.42], style: "globe", y: 9.75, high: 1.75 }),
    // Turned foot of the lamp.
    ({ sink }: { sink: Sink }) => { if (sink.far) return; const f = facing(x, 0, 43.42, 0); for (const [h, y0, y1] of [[0.3, 9.75, 9.85], [0.18, 9.85, 10.1], [0.24, 10.1, 10.4], [0.14, 10.4, 10.6]]) block(sink, iron, f, [-h, h], [y0, y1], [-h, h], { back: true, bottom: true }); },
  ];
});

/** Black canvas roof over the east door. Scan: 11.8 at the wall and 10.8 at its edge. */
const canvas: Part = own([east, 62.9], "e", (sink, f) => {
  const h = 3.4, line: [number, number][] = [[0, 11.85], [1.2, 11.72], [2.0, 11.35], [2.4, 10.75], [2.4, 10.4]];
  for (let i = 1; i < line.length; i++) { const [[w0, y0], [w1, y1]] = [line[i - 1], line[i]]; sink.face(awning, [f.at(-h, y0, w0), f.at(h, y0, w0), f.at(h, y1, w1), f.at(-h, y1, w1)], [f.out[0] * (y0 - y1 + 0.01), w1 - w0 + 0.01, f.out[2] * (y0 - y1 + 0.01)]); }
  for (const s of [-1, 1]) sink.face(awning, [f.at(s * h, 10.4, 0), ...[...line].reverse().map(([w, y]) => f.at(s * h, y, w))], [f.right[0] * s, 0, f.right[2] * s]);
  if (!sink.far) for (const u of [-h + 0.1, h - 0.1]) block(sink, iron, f, [u - 0.04, u + 0.04], [7.2, 10.45], [2.28, 2.36], { back: true, top: false, bottom: false });
});

const ledge = 21.72;
const finial = (z: number): Part => ({ sink }) => {
  const f = facing(-214.83, 0, z, 0);
  for (const [h, y0, y1] of [[0.34, 28.6, 29.12], [0.17, 29.12, 29.3], [0.1, 29.3, 29.62], [0.24, 29.62, 29.98], [0.15, 29.98, 30.08]]) block(sink, "metal", f, [-h, h], [y0, y1], [-h, h], { back: true, bottom: true });
};

export const universityTheatre = hallSite(
  {
    name: "University Theatre", floor, walls: cream, masses,
    parts: [
      distant(masses), carving, crosses, ...cheeks, canvas, finial(56.4), finial(71.6),
      carved({ text: "A.D.", at: [axis + 2.2, north - 0.012], y: 19.83, high: 0.28, wide: 0.72, faces: "n", stroke: 0.1 }),
      carved({ text: "LIBRARY", at: [axis, north - 0.012], y: 19.83, high: 0.28, wide: 1.95, faces: "n", stroke: 0.1 }),
      carved({ text: "1902", at: [axis - 2.2, north - 0.012], y: 19.83, high: 0.28, wide: 0.82, faces: "n", stroke: 0.1 }),
      cornice([west, north], [east, north], 21.45, { out: 0.72, bracket: 0.62, ends: 1 }), cornice([east, north], [east, 72], 21.45, { out: 0.72, bracket: 0.62 }), cornice([west, 72], [west, north], 21.45, { out: 0.72, bracket: 0.62 }),
      // The same cornice carries on around the stage house as a ledge. Scan: 21.8.
      cornice([-204.6, 72], [-204.6, 81.9], ledge, { out: 0.9, bracket: 0.62 }), cornice([-204.6, 81.9], [-224.9, 81.9], ledge, { out: 0.5, dentil: false, ends: 1 }), cornice([-224.9, 81.9], [-224.9, 72], ledge, { out: 0.6, dentil: false }),
      cornice([-219.0, 51.95], [-210.65, 51.95], 26.35, { out: 0.55, slight: true, ends: 1 }), cornice([-210.65, 51.95], [-210.65, 75.4], 26.35, { out: 0.55, slight: true }), cornice([-210.65, 75.4], [-219.0, 75.4], 26.35, { out: 0.55, slight: true, ends: 1 }), cornice([-219.0, 75.4], [-219.0, 51.95], 26.35, { out: 0.55, slight: true }),
      cornice([-241.95, 49], [west, 49], 19.35, { out: 0.45 }), cornice([west, 69.2], [-241.95, 69.2], 19.35, { out: 0.45 }),
      // Large arch laid in the brick of the east wall.
      own([east, 59.9], "e", (sink, f) => hoop(sink, cream, f, [0, 12.25], [[4.2, 4.4, 0.05]], 0, 180, 24), false),
      // Roof plant on the link. Scan: 22.3, 20.8 and 22.7.
      plant({ at: [-227.0, 56.6], y: 19.3, size: [3.4, 3.0, 2.4], kind: "house", finish: cream }), plant({ at: [-226.2, 53.7], y: 19.3, size: [1.7, 3.1, 2.8], kind: "unit" }), plant({ at: [-227.0, 61.2], y: 19.3, size: [3.4, 1.5, 3.2], kind: "unit" }), plant({ at: [-226.0, 67.8], y: 19.3, size: [2.9, 3.4, 4.2], kind: "house", finish: cream }),
      // Scan: top 8.5, walk 6.7, foot of the lower flight 5.45.
      steps({ at: [axis, north], faces: "n", wide: 4.2, top: floor, landing: 2.35, bottom: 6.72, tread: 0.35, riser: 0.16, finish: red, cheeks: null, rails: "middle" }),
      steps({ at: [axis - 0.5, 38.4], faces: "n", wide: 4.4, top: 6.68, landing: 1.2, bottom: 5.5, tread: 0.42, riser: 0.15, finish: red, cheeks: { wide: 0.25, high: 0.06, finish: "concrete" }, rails: "both" }),
      steps({ at: [east, 61.6], faces: "e", wide: 5.6, top: 7.32, landing: 3.1, tread: 0.34, riser: 0.16, finish: "concrete", cheeks: null, rails: "sides" }),
    ],
  },
  { footprints: ["University Theatre"], clear: [[-222, -209, 25, 46]], ...ownWalls, rings: standing(masses) },
);
