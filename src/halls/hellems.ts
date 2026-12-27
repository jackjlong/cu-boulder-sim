import {
  beside, block, blocks, box, chimney, facing, glassDoors, hallSite, lamp, louvred, middle, plant, punched, row, scanned, steps, wall,
  woodDoors, type Edges, type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";
import { distant, lantern, own, shield, standing, thin } from "./parts/quad.ts";

// Hellems Arts and Sciences, 1921, reopened in April 2026 after a rebuild. Thin sandstone, black steel windows, red tile and copper gutters.
// Outline: survey. Roofs, towers and chimneys: laser scan, 2020.
// North front: photographs of the reopening, April 2026, cameras solved, good to 0.2 m. The arch on the towers: a photograph of 2010.
// Court side: photograph of the finished walls in 2025, camera solved, good to 0.4 m.
// East side: the architect's drawing of the rebuild only. It shows the walk dug down to the lower floor. The ground here is the
// measured one of 2020, so the east door is shorter than drawn.
// Porch doors in the sides of the reading room: a photograph of the finished commons, camera solved, good to 0.3 m. Which leaf opens and
// the windows over them are guesses. Its skylights: photographs of 2025 and 2026 from below, place judged.
// Guesses: the outer side of the west wing, the south ends and the north ends of the low aisles.

const floor = 6.85; // scan: top of the north steps
const up = (y: number) => y - floor;
const stone = "limestone", field = "sandstoneThin", iron = "black", copper = "copper";
const flags = blocks({ high: 0.9, long: 1.3, gap: 0.015, rough: 0.35, vary: 0.12, joint: [0.24, 0.17, 0.15], mix: [{ color: [0.4, 0.2, 0.155], share: 3 }, { color: [0.46, 0.25, 0.19], share: 2 }, { color: [0.35, 0.175, 0.14], share: 2 }] });
const axis = -162.57;

// Windows. The tall ones run through two floors, with an iron panel between them.
const steel = { kind: "sash", finish: iron, frame: 0.055, bar: 0.028 } as const;
const tallWide = 1.75;
const tall = (h: number, up = 13): Opening => punched({
  w: tallWide, h, deep: 0.34, sill: null, surround: { finish: stone, wide: 0.22, head: 0.5, out: 0.04 }, fill: { ...steel, lights: [6, up] },
});
const northTall = tall(6.85);
const gableTall: Opening = { ...tall(6.95), w: 1.5 };
const centre = tall(2.7, 5);
const soldiers = { finish: "buffAshlar", high: 0.3, out: 0.015, horn: 0.12 } as const;
const plainSill = { finish: "sandstoneRose", high: 0.12, out: 0.04, horn: 0.03 } as const;
const court = (h: number, w = 1.3): Opening => punched({ w, h, deep: 0.24, surround: null, lintel: soldiers, sill: plainSill, fill: { ...steel, lights: [w > 1 ? 4 : 2, h > 2.2 ? 5 : 4] } });
const courtDoor = glassDoors({ w: 1.3, h: 2.85, deep: 0.24, surround: null, lintel: soldiers, doors: { leaves: 1, leaf: 2.3, finish: iron } });
const framed = (h: number, w = 1.05): Opening => punched({ w, h, deep: 0.3, surround: { finish: stone, wide: 0.17, out: 0.03, foot: true }, sill: null, fill: { ...steel, lights: [3, h > 2 ? 5 : 4] } });
const loft = punched({ w: 0.62, h: 1.0, deep: 0.22, surround: { finish: stone, wide: 0.3, out: 0.02, foot: true }, sill: null, fill: { ...steel, lights: [2, 2] } });
const wideLoft = punched({ w: 1.2, h: 0.95, deep: 0.22, surround: { finish: stone, wide: 0.24, out: 0.02, foot: true }, sill: null, fill: { ...steel, lights: [4, 2] } });
const triple = punched({ w: 2.7, h: 0.95, deep: 0.2, cols: 3, stone: 0.08, stoneFinish: iron, surround: null, sill: { finish: stone, high: 0.1, out: 0.04 }, lintel: { finish: stone, high: 0.35, out: 0.03, horn: 0.2 }, fill: { ...steel, lights: [2, 2] } });
const single = punched({ ...triple, w: 0.85, cols: 1, fill: { ...steel, lights: [2, 2] } });
const slit = louvred({ w: 0.2, h: 0.45, deep: 0.15 });
const cellar = punched({ w: 1.25, h: 1.0, deep: 0.22, surround: { finish: stone, wide: 0.13, out: 0.025, foot: true }, sill: null, fill: { ...steel, lights: [3, 2] } });
const eastDoor = glassDoors({ w: 1.7, h: 3.15, deep: 0.35, surround: { finish: stone, wide: 0.42, head: 0.5, out: 0.08, moulded: true }, doors: { leaves: 2, leaf: 2.3, finish: iron, upper: [4, 2] } });
const sideDoor = glassDoors({ w: 1.7, h: 2.75, deep: 0.35, surround: { finish: stone, wide: 0.36, head: 0.42, out: 0.06, moulded: true }, doors: { leaves: 2, leaf: 2.2, finish: iron } });
/** Open: src/interiors/hellems draws the leaves, which swing. From afar the hall keeps shut ones. */
const openDoor: Opening = { w: 1.75, h: 2.95, deep: 0.55, surround: { finish: stone, wide: 0.1, out: 0.03 }, sill: null, fill: { kind: "void" } };
/** Glass door to a porch with its own light over it. The commons lie lower than the front door, level with the ground here. */
const porch = 6.2;
const porchDoor = glassDoors({ w: 1.2, h: 2.3, deep: 0.24, surround: null, doors: { leaves: 1, leaf: 2.3, finish: iron } });
const porchLight = punched({ w: 1.6, h: 0.65, deep: 0.24, surround: null, lintel: soldiers, sill: null, fill: { ...steel, lights: [4, 2] } });
const mainDoor = woodDoors({ w: 1.75, h: 2.95, deep: 0.55, surround: { finish: stone, wide: 0.1, out: 0.03 }, doors: { leaves: 2, leaf: 2.4, style: "flush", finish: iron } });

const zs = (x: number, list: number[]) => beside(...list.map((z): Pt => [x, z]));
const xs = (z: number, list: number[]) => beside(...list.map((x): Pt => [x, z]));
/** Scene height of both rows of windows in the wings and the range. */
const [low, high] = [7.2, 10.95];
const wing = (at: Row["at"]): Row[] => [thin(row(up(high), at, framed(1.7))), thin(row(up(low), at, framed(2.2)))];
const range = (at: Row["at"], doors: Row["at"] = []): Row[] => [thin(row(up(11.5), at, court(2.0))), thin(row(up(low), at, court(2.5))), thin(row(up(11.5), doors, court(2.0))), row(up(floor), doors, courtDoor)];
/** Slim windows in the corners of the court. */
const narrow = (x: number): Row[] => [thin(row(up(11.5), xs(back, [x]), court(1.95, 0.5))), thin(row(up(7.95), xs(back, [x]), court(1.75, 0.5)))];
const course = { y: up(10.62), high: 0.16, out: 0.04, finish: stone } as const;

const eaves: Edges = { gutter: copper, spouts: [], over: 0.5, overRake: 0.22 };
const roof = (planes: ScanPlane[], more: Edges = {}) => scanned(planes, { ...eaves, ...more });

// Wall lines of the towers, from the scan.
const [wTowerW, wTowerE, eTowerW, eTowerE] = [-194.4, -184.35, -140.65, -129.65];
const [frontW, frontE, back] = [108.5, 108.17, 126.6];
const bays = [0, 1, 2, 3, 4, 5].map((i) => 3.78 + i * 3.25);
/** Porch doors of the commons. The same places as in src/interiors/hellems/plan.ts. */
const porches = [128.6, 131.5, 134.3];
const northAt: Pt[] = [...bays.map((d): Pt => [axis - d, 109.8]), ...bays.map((d): Pt => [axis + d, 109.8])];
const [wTower, eTower] = [(wTowerW + wTowerE) / 2, (eTowerW + eTowerE) / 2];
const towerAt: Pt[] = [[wTower - 2, frontW], [wTower + 2, frontW], [eTower - 2, frontE], [eTower + 2, frontE]];
const inner = [133.9, 137.85, 141.8, 145.75, 149.7, 153.65], innerS = [161.6, 165.55, 169.5, 173.45];
/** East side: tall windows down the wing. */
const eastBays = Array.from({ length: 11 }, (_, i) => 127.75 + i * 2.83);

const masses: Mass[] = [
  {
    name: "range", outline: box(wTowerE - 0.2, eTowerW + 0.2, 109.8, back),
    roof: roof([[-162.47, 17.43, 113.02, 22.1, 0], [-162.4, 16.84, 121.52, 22.4, 180]]),
    faces: [
      { on: 0, rows: [thin(row(up(7.55), beside(...northAt), northTall)), thin(row(up(11.7), beside([axis, 109.8]), centre)), { ...row(0, beside([axis, 109.8]), openDoor), far: mainDoor }] },
      { on: 2, rows: range(xs(back, [-179.45, -176.15, -172.85, -153.3, -146.65, -143.3]), xs(back, [-182.75, -149.95])) },
    ],
  },
  {
    // Raised roof behind the ridge, with a row of small windows to the south. Its north slope carries on from the range.
    name: "raised roof", outline: box(-175.2, -148.2, 116.62, 123.6),
    roof: roof([[-162.45, 19.7, 118.54, 22.1, 0], [-162.53, 19.81, 121.83, 19.9, 180]], { over: 0.35 }),
    faces: [{ on: 2, rows: [thin(row(up(17.4), xs(123.6, [-12.6, -9.3, -6, 6, 9.3, 12.6].map((d) => axis + 0.9 + d)), loft))] }],
  },
  {
    // Scan: its ridge runs on north over the range, to the raised roof.
    name: "reading room", outline: box(-169.6, -155.46, 123.55, 137.75),
    roof: roof([[-158.94, 17.08, 130.61, 22.4, 90], [-165.61, 17.22, 130.09, 22.2, 270]], { overRake: 0.36 }),
    faces: [[1, -155.46], [3, -169.6]].map(([on, x]) => ({ on, rows: [thin(row(up(11.5), zs(x, porches), court(2.0))), row(up(porch), zs(x, porches), porchDoor), thin(row(up(9.25), zs(x, porches), porchLight))] })),
  },
  {
    // The middle of the gable stands a hand forward.
    name: "gable front", outline: box(-168.12, -156.94, 137.2, 138.05),
    roof: roof([[-158.94, 16.85, 130.61, 22.4, 90], [-165.61, 16.99, 130.09, 22.2, 270]], { over: 0, overRake: 0, gutter: null, caps: null, thick: 0.05 }), far: true,
    bands: [{ y: up(14.05), high: 0.17, out: 0.05, finish: stone }],
    faces: [{ on: 2, bands: [{ y: up(14.05), high: 0.17, out: 0.05, finish: stone }], rows: [thin(row(up(7.15), middle(-2.6, 0, 2.6), gableTall))] }],
  },
  {
    name: "west tower", outline: box(wTowerW, wTowerE, frontW, back),
    roof: roof([[-189.98, 22.42, 122.43, 22.4, 180], [-189.82, 22.76, 113.57, 22.6, 0]]),
    faces: [
      { on: 0, rows: [thin(row(up(7.55), beside(...towerAt.slice(0, 2)), northTall))] },
      { on: 1, rows: [thin(row(up(17.35), zs(wTowerE, [123.7, 122.1]), loft)), { ...row(up(19.7), zs(wTowerE, [119.4, 117.2, 121.6]), slit), far: false }] },
      { on: 2, rows: [thin(row(up(17.8), xs(back, [-190.3, -187.8]), wideLoft)), ...narrow(-185.6)] },
      { on: 3, rows: [thin(row(up(17.85), middle(-2.8, 2.8), triple)), thin(row(up(17.85), middle(), single)), { ...row(up(19.7), middle(-2.7, 0, 2.7), slit), far: false }] },
    ],
  },
  {
    name: "west tower side", outline: box(-196.75, wTowerW + 2, 121.9, back),
    roof: roof([[-189.98, 22.42, 122.43, 22.4, 180], [-195.5, 21.45, 122.75, 22, 0]], { over: 0.3 }),
    faces: [{ on: 3, rows: [thin(row(up(18.4), middle(), single))] }],
  },
  {
    name: "east tower", outline: box(eTowerW, eTowerE, frontE, back),
    roof: roof([[-135.28, 22.58, 122.02, 22.5, 180], [-135.13, 22.63, 113.25, 22.7, 0]]),
    faces: [
      { on: 0, rows: [thin(row(up(7.55), beside(...towerAt.slice(2)), northTall))] },
      { on: 1, rows: [thin(row(up(17.85), middle(-2.8, 2.8), triple)), thin(row(up(17.85), middle(), single)), { ...row(up(19.7), middle(-2.7, 0, 2.7), slit), far: false }] },
      { on: 2, rows: [thin(row(up(17.8), xs(back, [-137.2, -134.7]), wideLoft)), ...narrow(-139.55)] },
      { on: 3, rows: [thin(row(up(17.35), zs(eTowerW, [123.7, 122.1]), loft)), { ...row(up(19.7), zs(eTowerW, [119.4, 117.2, 121.6]), slit), far: false }] },
    ],
  },
  {
    // Drawing of the rebuild: a gabled block with one opening at the south-east corner of the tower. Not in the scan of 2020.
    name: "east tower side", outline: box(eTowerE - 2.4, eTowerE + 0.35, 121.4, 125.9), foot: 15.5,
    roof: roof([[-130, 23.4, 123.65, 22.4, 180], [-130, 23.4, 123.65, 22.4, 0]], { over: 0.2, overRake: 0.15, gutter: null }),
    faces: [{ on: 1, rows: [thin(row(up(21.1), middle(-0.75), louvred({ w: 0.8, h: 1.2 })))] }],
  },
  {
    name: "west aisle", outline: [[-202.55, frontW], [wTowerW + 0.4, frontW + 0.02], [wTowerW + 0.4, 123.07], [-202.42, 123.07], [-202.43, 118.23], [-201.24, 118.23], [-201.26, 113.84], [-202.54, 113.84]],
    roof: roof([[-198.59, 15.96, 116.38, 22.2, 270]]),
    faces: [
      { on: 0, bands: [course], rows: wing(xs(frontW, [-200.4, -196.9])) },
      { on: 3, rows: wing(middle()) }, { on: 7, rows: wing(middle()) },
      { on: 5, rows: [thin(row(up(high), middle(-1.2, 1.2), framed(1.7))), row(up(6.55), zs(-201.25, [116.78]), sideDoor)] },
    ],
  },
  {
    name: "east aisle", outline: [[eTowerE - 0.4, frontE + 0.02], [-122.46, frontE], [-122.44, 113.52], [-123.9, 113.52], [-123.88, 118.22], [-122.34, 118.21], [-122.31, 123.16], [eTowerE - 0.4, 123.16]],
    roof: roof([[-127.09, 16.24, 118.8, 22.6, 90]]),
    faces: [
      { on: 0, bands: [course], rows: [...wing(xs(frontE, [-127.6, -124.6])), thin(row(up(5.55), xs(frontE, [-127.6, -124.6]), cellar))] },
      { on: 1, rows: [thin(row(up(11.5), middle(), court(2.0))), thin(row(up(7.35), middle(), court(2.0))), thin(row(up(5.45), middle(), cellar))] },
      { on: 3, rows: [thin(row(up(11.5), middle(-1.1, 1.1), court(2.0))), thin(row(up(7.35), middle(-1.1, 1.1), court(2.0))), thin(row(up(5.5), middle(-1.45, 0, 1.45), { ...cellar, w: 0.8, h: 0.8 }))] },
      { on: 5, rows: [thin(row(up(11.5), zs(-122.33, [120.55]), court(2.0))), row(up(5.32), zs(-122.33, [120.42]), eastDoor)] },
    ],
  },
  {
    name: "west wing", outline: [[-199.67, 122.9], [-186.6, 122.9], [-186.6, 128.7], [-184.5, 128.7], [-184.45, 158.67], [-199.53, 158.67]],
    roof: roof([[-187.91, 15.89, 150.33, 22.5, 90], [-196.0, 16.04, 142.51, 22.5, 270]], { overRake: 0.02 }), bands: [course],
    faces: [
      { on: 2, bands: [], rows: [] },
      { on: 1, bands: [], rows: [] },
      { on: 3, bands: [course], rows: wing(zs(-184.5, inner)) },
      { on: 5, bands: [course], rows: wing(zs(-199.6, [125.3, 129.25, 133.2, 137.15, 141.1, 145.05, 149, 152.95, 156.9])) },
    ],
  },
  {
    name: "west wing end", outline: box(-196.93, -184.42, 158.67, 177.2),
    roof: roof([[-187.91, 15.89, 150.33, 22.5, 90], [-193.44, 15.9, 168.29, 22.6, 270]]), bands: [course],
    faces: [
      { on: 1, bands: [course], rows: wing(zs(-184.42, innerS)) },
      { on: 2, bands: [course], rows: wing(middle(-3.2, 0, 3.2)) },
      { on: 3, bands: [course], rows: [...wing(zs(-196.93, [165.55, 169.5, 173.45])), thin(row(up(high), zs(-196.93, [161.2]), framed(1.7))), row(up(6.6), zs(-196.93, [161.2]), sideDoor)] },
    ],
  },
  {
    name: "east wing", outline: [[-138.55, 122.9], [-125.04, 122.9], [-124.88, 159.2], [-140.42, 159.2], [-140.51, 128.7], [-138.55, 128.7]],
    roof: roof([[-129.39, 16.21, 143.17, 22.6, 90], [-136.97, 15.88, 151.97, 22.4, 270]], { overRake: 0.02 }),
    faces: [
      { on: 1, bands: [{ y: up(6.6), high: 0.5, out: 0.04, finish: stone }], rows: [thin(row(up(7.55), zs(-125, eastBays), tall(6.2, 12))), thin(row(up(11.4), zs(-125, [124.6]), framed(2.2, 1.35))), thin(row(up(5.25), zs(-125, [124.75, ...eastBays]), cellar))] },
      { on: 3, bands: [course], rows: wing(zs(-140.45, inner)) },
    ],
  },
  {
    name: "east wing end", outline: [[-126.6, 159.2], [-126.6, 161.92], [-127.87, 161.92], [-127.8, 177.79], [-140.3, 177.84], [-140.4, 159.2]],
    roof: roof([[-130.82, 15.61, 167.74, 22.3, 90], [-136.97, 15.88, 151.97, 22.4, 270]]), bands: [course],
    faces: [
      { on: 0, bands: [], rows: [] },
      { on: 2, bands: [course], rows: [...wing(zs(-127.85, [168.0, 171.7, 175.4])), thin(row(up(high), zs(-127.85, [163.95]), framed(1.7))), row(up(4.65), zs(-127.85, [163.95]), { ...sideDoor, h: 3.1 })] },
      { on: 3, bands: [course], rows: wing(middle(-3.2, 0, 3.2)) },
      { on: 4, bands: [course], rows: wing(zs(-140.35, innerS)) },
    ],
  },
  chimney({ at: [-184.95, 115.0], size: [2.1, 3.5], top: 26.4, foot: 16.8, openings: [2, 3], roof: { over: 0.2 } }),
  chimney({ at: [-139.55, 115.15], size: [2.1, 3.3], top: 26.4, foot: 16.8, openings: [2, 3], roof: { over: 0.2 } }),
];

/** Iron panel between the floors of a tall window: a small cornice with dentils over one or two sunk squares. */
const spandrel = (at: Pt, faces: string, w: number, [y0, y1]: [number, number], squares: 1 | 2, foot: number, sill: number, head = y1 + 2.8): Part => own(at, faces, (sink, f) => {
  const h = w / 2;
  if (!sink.far) {
    block(sink, stone, f, [-h - 0.22, h + 0.22], [foot, sill], [0, 0.04], { bottom: false });
    block(sink, stone, f, [-h - 0.24, h + 0.24], [foot - 0.1, foot], [0, 0.09]);
    // Caps of the stone jambs.
    for (const s of [-1, 1]) for (const [y, o] of [[0, 0.03], [0.09, 0.06]]) block(sink, stone, f, [s * (h + 0.11) - 0.11 - o, s * (h + 0.11) + 0.11 + o], [head - 0.14 + y, head - 0.05 + y], [0.04, 0.05 + o], { top: true, bottom: true });
    block(sink, stone, f, [-h - 0.26, h + 0.26], [head + 0.44, head + 0.53], [0.04, 0.09]);
  }
  block(sink, iron, f, [-h, h], [y0, y1], [-0.33, sink.far ? 0.05 : -0.2], { left: false, right: false });
  if (sink.far) return;
  // The heavier post in the middle, above and below.
  if (squares === 2) for (const y of [[sill, y0], [y1, head]] as [number, number][]) block(sink, iron, f, [-0.035, 0.035], y, [-0.34, -0.25], { top: false, bottom: false });
  block(sink, iron, f, [-h, h], [y1 - 0.1, y1], [-0.2, -0.09], { left: false, right: false });
  sink.quiet = true;
  for (let i = 0, n = Math.round(w / 0.1); i < n; i++) { const u = -h + ((i + 0.5) * w) / n; block(sink, iron, f, [u - 0.026, u + 0.026], [y1 - 0.24, y1 - 0.13], [-0.2, -0.13], { bottom: true }); }
  sink.quiet = false;
  for (const c of squares === 2 ? [-h / 2, h / 2] : [0]) {
    const wide = (squares === 2 ? h / 2 : h) - 0.1, mid = (y0 + y1 - 0.24) / 2, tall = (y1 - y0 - 0.24) / 2 - 0.09;
    for (const [k, out] of [[0, 0.04], [0.19, 0.03], [0.33, 0.03]]) {
      const a = wide - k, b = tall - k, t = 0.05;
      if (b < 0.06) continue;
      for (const s of [-1, 1]) {
        block(sink, iron, f, [c - a, c + a], [mid + s * b - t / 2, mid + s * b + t / 2], [-0.2, -0.2 + out]);
        block(sink, iron, f, [c + s * a - t / 2, c + s * a + t / 2], [mid - b, mid + b], [-0.2, -0.2 + out], { top: false, bottom: false });
      }
    }
  }
});

/** Round arch of thin stones laid flush in the tower fronts, over both windows. */
const arch = (x: number, z: number): Part => own([x, z], "n", (sink, f) => {
  const [r0, r1, y, n] = [3.4, 4.0, 14.62, 40];
  const p = (i: number, r: number, w: number) => { const a = (i * Math.PI) / n; return f.at(-Math.cos(a) * r, y + Math.sin(a) * r, w); };
  for (let i = 0; i < n; i++) {
    const t = [0.92, 1.06, 0.84, 1, 1.12, 0.9, 1.03][(i * 5) % 7];
    sink.tone = [t, t * 0.98, t * 0.95];
    sink.face("buffAshlar", [p(i + 0.06, r0, 0.025), p(i + 0.94, r0, 0.025), p(i + 0.94, r1, 0.025), p(i + 0.06, r1, 0.025)], f.out);
  }
  sink.tone = [1, 1, 1];
}, false);

/** Carved limestone frame of the main door. */
const portal: Part = own([axis, 109.8], "n", (sink, f) => {
  const [y0, door, panelTop, top] = [6.6, 9.8, 10.55, 11.12];
  for (const s of [-1, 1]) {
    const part = (a: number, b: number, out: number, to = top) => block(sink, stone, f, s < 0 ? [-b, -a] : [a, b], [y0, to], [0, out], { bottom: false });
    part(1.38, 1.65, 0.1); part(1.1, 1.38, 0.17); part(0.98, 1.1, 0.12, panelTop + 0.12); part(0.88, 0.98, 0.06, panelTop);
    block(sink, stone, f, s < 0 ? [-1.71, -1.32] : [1.32, 1.71], [y0, 7.12], [0, 0.21], { bottom: false });
  }
  block(sink, stone, f, [-1.1, 1.1], [panelTop + 0.12, top], [0, 0.17]);
  block(sink, stone, f, [-0.98, 0.98], [panelTop, panelTop + 0.12], [0, 0.12]);
  block(sink, stone, f, [-0.88, 0.88], [door, panelTop], [0, 0.03]);
  block(sink, stone, f, [-1.65, 1.65], [top, 11.2], [0, 0.2]);
  block(sink, stone, f, [-1.84, 1.84], [11.34, 11.46], [0, 0.42], { bottom: true });
  block(sink, stone, f, [-1.76, 1.76], [11.46, 11.6], [0, 0.32]);
  if (sink.far) return;
  block(sink, stone, f, [-1.65, 1.65], [11.2, 11.34], [0, 0.22]);
  sink.quiet = true;
  for (let i = 0; i < 26; i++) { const u = -1.62 + (i * 3.24) / 25; block(sink, stone, f, [u - 0.042, u + 0.042], [11.21, 11.33], [0.22, 0.32], { bottom: true }); }
  // Rope along the inner edge.
  const rope = (u: number, y: number, up: boolean) => { const d = 0.05; block(sink, stone, f, up ? [u - 0.035, u + 0.035] : [u - d, u + d], up ? [y - d, y + d] : [y - 0.035, y + 0.035], [0.12, 0.155]); };
  for (let y = 7.2; y < panelTop; y += 0.145) for (const s of [-1, 1]) rope(s * 1.04, y, true);
  for (let u = -0.94; u < 0.98; u += 0.145) rope(u, panelTop + 0.06, false);
  sink.quiet = false;
  for (const u of [-0.43, 0.43])
    for (const [r, w] of [[0.27, 0.05], [0.2, 0.065], [0.11, 0.085]]) {
      const p = (i: number, z: number) => { const a = (i * Math.PI) / 8; return f.at(u + Math.sin(a) * r, 10.18 + Math.cos(a) * r, z); };
      for (let i = 0; i < 16; i++) { const a = ((i + 0.5) * Math.PI) / 8; sink.face(stone, [p(i, 0.03), p(i + 1, 0.03), p(i + 1, w), p(i, w)], [f.right[0] * Math.sin(a), Math.cos(a), f.right[2] * Math.sin(a)]); }
      sink.face(stone, Array.from({ length: 16 }, (_, i) => p(i, w)), f.out);
    }
});

/** Copper downpipes, and the short spouts over the shields. */
const pipes: Part = ({ sink, ground }) => {
  if (sink.far) return;
  const pipe = (x: number, z: number, y0: number, y1: number, r = 0.055) => block(sink, copper, facing(x, 0, z, 0), [-r, r], [y0, y1], [-r, r], { back: true, top: false, bottom: true });
  for (const [x, z, y] of [[wTowerE + 0.35, 109.7, 15.8], [eTowerW - 0.35, 109.7, 15.8], [-169.72, 137.4, 15.2], [-155.34, 137.4, 15.2]]) pipe(x, z, ground(x, z), y);
  for (const x of [wTowerE + 0.1, eTowerW - 0.1]) pipe(x, back + 0.12, 14.9, 20.3);
  for (const x of [axis - 2.05, axis + 2.05]) pipe(x, 109.68, 15.85, 16.0);
};

/** Four skylights on the two slopes over the commons. */
const skylights: Part = ({ sink }) => {
  const [run, fall] = [Math.cos(0.391), Math.sin(0.391)];
  for (const s of [-1, 1]) for (const z of [124.8, 130.2]) {
    const p = (t: number, w: number, out: number): [number, number, number] => [-162.33 + s * (t * run + out * fall), 18.48 - t * fall + out * run, z + w];
    const slab = (t0: number, t1: number, half: number, out: number, finish: "black" | "glass") => {
      const q = [p(t0, -half, out), p(t1, -half, out), p(t1, half, out), p(t0, half, out)];
      sink.face(finish, q, [0, 1, 0]);
      if (sink.far || finish === "glass") return;
      const foot = [p(t0, -half, 0), p(t1, -half, 0), p(t1, half, 0), p(t0, half, 0)];
      const outward: [number, number, number][] = [[0, 0, -1], [s, 0, 0], [0, 0, 1], [-s, 0, 0]];
      outward.forEach((way, i) => sink.face(finish, [foot[i], foot[(i + 1) % 4], q[(i + 1) % 4], q[i]], way));
    };
    slab(0.47, 1.73, 0.88, 0.17, "black");
    slab(0.55, 1.65, 0.8, 0.19, "glass");
  }
};

/** Stone frame around the upper windows on the south side of the towers. */
const crown = (x0: number, x1: number, far: number, line: [number, number]): Part => ({ sink }) => {
  const f = facing(0, 0, back, 180);
  const put = (a: number, b: number, y0: number, y1: number, out = 0.05) => block(sink, stone, f, [a, b], [y0, y1], [0, out], { bottom: true });
  put(line[0], line[1], 17.5, 17.66, 0.06);
  put(x0 - 0.05, x1 + 0.05, 19.65, 20.15, 0.07);
  for (const x of [x0 + 0.25, x1 - 0.25, far]) put(x - 0.22, x + 0.22, 17.66, 19.65);
};

const wallTop = 6.95;
export const hellems = hallSite(
  {
    name: "Hellems Arts and Sciences", floor, walls: field, masses,
    parts: [
      distant(masses), portal, pipes, skylights, arch(wTower, frontW), arch(eTower, frontE),
      ...northAt.map((at) => spandrel(at, "n", tallWide, [10.27, 11.6], 2, 7.1, 7.55)),
      ...towerAt.map((at) => spandrel(at, "n", tallWide, [10.27, 11.6], 2, 7.1, 7.55)),
      ...[-2.6, 0, 2.6].map((d) => spandrel([-162.53 + d, 138.05], "s", 1.5, [10.0, 11.3], 1, 6.42, 7.15)),
      ...eastBays.map((z) => spandrel([-124.97, z], "e", tallWide, [9.97, 11.22], 2, 7.12, 7.55, 13.75)),
      own([axis, 109.8], "n", (sink, f) => { for (const u of [-2.05, 2.05]) shield(sink, f, u, 15.02, 0.42, 0.72, true); }),
      own([-162.53, 138.05], "s", (sink, f) => shield(sink, f, 0, 16.5, 0.46, 0.76, false)),
      crown(-191.7, -186.4, -194.2, [-196.75, wTowerE]), crown(-138.55, -133.25, -130.75, [eTowerW, eTowerE]),
      lantern({ at: [[-185.5, 126.6]], faces: "s", y: 9.0, high: 0.5, radius: 0.13 }),
      lantern({ at: [[-139.5, 126.6]], faces: "s", y: 9.0, high: 0.5, radius: 0.13 }),
      // Long metal hood on the west wing. Scan: 17.6.
      plant({ at: [-194.4, 156.6], y: 16.2, size: [1.9, 1.45, 3.2], kind: "unit" }),
      // Scan: landing 6.85, terrace 6.35 and the walk 5.45. Red flagstones since 2026.
      steps({ at: [axis, 109.8], faces: "n", wide: 4.4, top: floor, landing: 1.75, bottom: 6.4, tread: 0.36, riser: 0.165, finish: flags, cheeks: null, rails: "sides" }),
      steps({ at: [-162.0, 108.4], faces: "n", wide: 10.6, top: 6.42, landing: 3.2, bottom: 5.47, tread: 0.42, riser: 0.18, finish: flags, cheeks: null, rails: "sides" }),
      // The court doors open on a paved terrace since the rebuild. Its full size belongs to the ground of the theatre.
      steps({ at: [-182.3, back], faces: "s", wide: 4.6, top: floor, landing: 2.2, tread: 0.4, finish: flags, cheeks: null, rails: null }),
      steps({ at: [-149.95, back], faces: "s", wide: 4.6, top: floor, landing: 2.2, tread: 0.4, finish: flags, cheeks: null, rails: "sides" }),
      wall({ from: [-176.5, 107.5], to: [-165.4, 107.5], thick: 0.5, top: wallTop, finish: field, cap: flags }), wall({ from: [-159.7, 107.5], to: [-148.6, 107.5], thick: 0.5, top: wallTop, finish: field, cap: flags }),
      lamp({ at: [-168.0, 105.6] }), lamp({ at: [-156.2, 105.6] }),
    ],
  },
  { footprints: ["Hellems Arts and Sciences"], clearPlanted: [[-175, -151, 71, 110]], ownWalls: true, rings: standing(masses),
    // Brings the ground just under the terrace and its steps.
    grade: (base) => (x, z) => (x > -167.4 && x < -156.6 && z > 103.2 && z < 110 ? Math.min(base(x, z), z < 105.4 ? 5.5 + (z - 104) * 0.3 : 6.1) : base(x, z)),
  },
);
