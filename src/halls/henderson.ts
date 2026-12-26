import {
  beside, block, blocks, box, chimney, even, glassDoors, hallSite, louvred, middle, panel, punched, row, scanned, serviceDoor, shed, steps, wall,
  type Edges, type FaceSpec, type Mass, type Opening, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { distant, lantern, own, ribs, shield, ownWalls, standing, thin } from "./parts/quad.ts";

// Museum of Natural History in the Henderson Building, 1937. Thin sandstone, limestone frames and red tile, the same on both sides of its door.
// Roofs, raised rooms, chimneys, entry court and wall lines: laser scan, 2020. The scan stands 1 m east of the survey outline, and is followed here.
// South front: two photographs of 2013, cameras solved, good to 0.3 m. The banners of that year are left out.
// Guesses: every window on the north, east and west sides, and the glass under the raised middle of the roof.

const floor = 5.05; // scan: paving at the south door, sunk below the lawn
const up = (y: number) => y - floor;
const stone = "limestone", iron = "black", field = "sandstoneThin";
const tan = blocks({ high: 0.62, long: 1.0, gap: 0.008, rough: 0.15, vary: 0.08, joint: [0.42, 0.26, 0.17], mix: [{ color: [0.55, 0.34, 0.21], share: 3 }, { color: [0.6, 0.39, 0.25], share: 2 }, { color: [0.5, 0.29, 0.18], share: 1 }] });
const axis = -162.3, north = 188.5, south = 204.72;
const x = (d: number) => axis + d;
/** The same box on the west or east side, given by distances from the middle. */
const pairOf = (s: number, near: number, far: number, z0: number, z1: number) => (s < 0 ? box(x(-far), x(-near), z0, z1) : box(x(near), x(far), z0, z1));

const steel = { kind: "sash", finish: iron, frame: 0.06, bar: 0.025 } as const;
const wide = 1.75, sill = 9.6, head = 14.5;
const tall = punched({ w: wide, h: head - sill, deep: 0.3, surround: null, sill: null, fill: { ...steel, lights: [8, 11] } });
const apron = panel({ w: wide, h: 2.28, deep: 0.1, fill: { kind: "blind", finish: tan } });
const casement = punched({ w: 1.5, h: 2.1, deep: 0.22, surround: null, sill: { finish: stone, high: 0.12, out: 0.05 }, lintel: { finish: stone, high: 0.28, out: 0.02, horn: 0.12 }, fill: { ...steel, lights: [4, 4] } });
const slim = louvred({ w: 0.47, h: 0.9, deep: 0.2, sill: { finish: stone, high: 0.07, out: 0.03 } });
const twin = punched({ w: 0.52, h: 1.5, head: "round", deep: 0.2, surround: null, sill: null, fill: { ...steel, frame: 0.04, lights: [2, 5] } });
const side = serviceDoor({ w: 0.95, h: 2.1, deep: 0.2, doors: { finish: iron } });

const bays = [4.4, 7.53, 10.62, 13.68].flatMap((d) => [-d, d]);
const front = [0, ...bays];
const frontAt = (list: number[]) => beside(...list.map((d): Pt => [x(d), south]));
const guess = (at: Row["at"]): Row[] => [thin(row(up(12.0), at, casement)), thin(row(up(8.1), at, casement))];
const eaves: Edges = { over: 0.35, overRake: 0.2, thick: 0.16 };
const small: Edges = { over: 0.2, overRake: 0.15, thick: 0.14, gutter: null };

const wing = (s: number): Mass[] => [
  {
    name: s < 0 ? "west wing" : "east wing", outline: pairOf(s, 14.8, 22.95, north, south),
    roof: scanned([[x(s * 19.75), 16.65, 197, 22.4, s < 0 ? 270 : 90], [x(s * 15.6), 17.75, 197, 22.4, s < 0 ? 90 : 270]], { ...eaves, over: 0.5, edge: "clay" }),
    faces: [
      { on: 0, rows: [...guess(middle(-2, 2)), row(up(16.3), beside([x(s * 16.4), north]), slim)] },
      { on: s < 0 ? 3 : 1, rows: [...guess(even(4, 1.2, 1.2)), ...(s < 0 ? [row(up(6.15), beside([x(-22.95), 196.2]), side)] : [])] },
      { on: 2, rows: [row(up(16.27), beside([x(s * 16.55), south]), slim)] },
    ],
  },
  {
    // Low bay with a lean-to roof beside the front.
    name: s < 0 ? "west bay" : "east bay", outline: pairOf(s, 15.75, 21.7, 204.6, 209.35), roof: shed({ eave: 13.25, pitch: 22.4, falls: "s", ...eaves }),
    faces: [{ on: s < 0 ? 1 : 3, rows: [row(up(6.12), beside([x(s * 15.75), 207.3]), side)] }],
  },
  {
    name: s < 0 ? "west attic room" : "east attic room", outline: pairOf(s, 8.85, 16.8, 194.15, 198.7), foot: 16.2,
    roof: scanned([[x(s * 12), 21.52, 197.45, 22.4, 180], [x(s * 12), 21.5, 195.3, 22.4, 0]], small),
    faces: [{ on: 2, rows: [thin(row(up(18.95), beside([x(s * 12.7) - 0.4, 198.7], [x(s * 12.7) + 0.4, 198.7]), twin))] }],
  },
  ...[194.2, 199.2].map((z): Mass => chimney({ at: [x(s * 15.95), z], size: [1.85, 2.3], foot: 16.4, top: 23.0, openings: [1, 2], walls: field })),
];

const masses: Mass[] = [
  {
    name: "museum", outline: [[x(-14.8), 194.0], [x(-6.8), 194.0], [x(-6.8), 191.85], [x(6.8), 191.85], [x(6.8), 194.0], [x(14.8), 194.0], [x(14.8), south], [x(-14.8), south]],
    roof: scanned([[axis, 17.8, 200.25, 24.4, 180], [axis, 19.15, 193.25, 22, 0]], eaves),
    faces: [
      { on: 2, rows: [thin(row(up(17.7), middle(), punched({ w: 12.4, h: 0.65, deep: 0.12, cols: 8, stone: 0.08, stoneFinish: iron, surround: null, sill: null, fill: { ...steel, lights: [3, 1] } })))] },
      {
        on: 6,
        rows: [
          thin(row(up(sill), frontAt(front), tall)), { ...row(up(7.22), frontAt(bays), apron), far: false },
          row(0, frontAt([0]), glassDoors({ w: 1.95, h: 3.15, deep: 0.35, surround: null, doors: { leaves: 2, leaf: 2.25, finish: iron, upper: [1, 1] } })),
        ],
      },
    ],
  },
  {
    name: "north range", outline: box(x(-14.8), x(14.8), north, 194.3), roof: shed({ eave: 15.95, pitch: 22.4, falls: "n", ...eaves }),
    faces: [{ on: 0, rows: [thin(row(up(12.0), even(9, 1, 1), casement)), thin(row(up(8.1), beside(...[-12.3, -9.2, -6.1, -3.1, 3.1, 6.1, 9.2, 12.3].map((d): Pt => [x(d), north])), casement)), row(up(7.0), beside([-162.74, north]), glassDoors({ w: 1.8, h: 2.7, surround: { finish: stone, wide: 0.3, out: 0.05 }, doors: { finish: iron } }))] } satisfies FaceSpec],
  },
  ...wing(-1), ...wing(1),
];

/** Limestone frames that run from the lintel to the foot of the stone panel. */
const frames: Part = own([axis, south], "s", (sink, f) => {
  const h = wide / 2;
  for (const u of front) {
    const foot = u ? 7.1 : 9.3;
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [u - h - 0.2, u - h] : [u + h, u + h + 0.2];
      block(sink, stone, f, [a, b], [foot, head + 0.02], [0, 0.05]);
      if (!sink.far) block(sink, stone, f, [a - 0.03, b + 0.03], [head - 0.08, head + 0.03], [0, 0.1], { bottom: true });
    }
    block(sink, stone, f, [u - h - 0.23, u + h + 0.23], [head + 0.03, 15.05], [0, 0.07], { bottom: true });
    if (sink.far) continue;
    // Heavier bars of the steel windows.
    block(sink, iron, f, [u - 0.04, u + 0.04], [sill, head], [-0.3, -0.2]);
    block(sink, iron, f, [u - h, u + h], [11.9, 11.97], [-0.3, -0.21], { bottom: true });
    if (!u) continue;
    block(sink, stone, f, [u - h, u + h], [sill - 0.1, sill], [0, 0.07], { bottom: true });
    block(sink, stone, f, [u - h, u + h], [7.1, 7.22], [0, 0.05], { bottom: true });
  }
});

/** Rusticated limestone doorway with long wedge stones, a keystone and a small cornice. */
const doorway: Part = own([axis, south], "s", (sink, f) => {
  const [y0, y1, top] = [5.05, 8.2, 8.95], h = 0.975;
  for (const s of [-1, 1]) {
    const part = (a: number, b: number, y: readonly [number, number], out: number) => block(sink, stone, f, s < 0 ? [-b, -a] : [a, b], y, [0, out], { bottom: true });
    if (sink.far) { part(h, 1.65, [y0, top], 0.12); continue; }
    part(h, h + 0.13, [y0, y1 + 0.02], 0.08);
    part(h + 0.13, 1.7, [y0 - 0.1, 5.4], 0.18);
    for (let i = 0; i < 8; i++) { const y = 5.4 + i * 0.36; part(h + 0.13, i % 2 ? 1.62 : 1.7, [y + 0.02, y + 0.34], i % 2 ? 0.1 : 0.17); part(h + 0.13, 1.58, [y - 0.02, y + 0.02], 0.06); }
    part(1.0, 1.62, [y1 + 0.1, top], 0.1);
    // Three wedge stones on each side of the keystone.
    for (let i = 0; i < 3; i++) {
      const p = (u: number, y: number, w: number) => f.at(u * s, y, w), a = 0.2 + i * 0.27, b = a + 0.25, lean = 0.05 + i * 0.07, next = lean + 0.07;
      sink.face(stone, [p(a, y1 + 0.02, 0.15), p(b, y1 + 0.02, 0.15), p(b + next, top, 0.15), p(a + lean, top, 0.15)], f.out);
      sink.face(stone, [p(b, y1 + 0.02, 0.15), p(b + next, top, 0.15), p(b + next, top, 0.05), p(b, y1 + 0.02, 0.05)], [f.right[0] * s, 0, f.right[2] * s]);
      sink.face(stone, [p(a, y1 + 0.02, 0.15), p(a + lean, top, 0.15), p(a + lean, top, 0.05), p(a, y1 + 0.02, 0.05)], [-f.right[0] * s, 0, -f.right[2] * s]);
      sink.face(stone, [p(a, y1 + 0.02, 0.15), p(b, y1 + 0.02, 0.15), p(b, y1 + 0.02, 0), p(a, y1 + 0.02, 0)], [0, -1, 0]);
    }
  }
  block(sink, stone, f, [-1.3, 1.3], [y1 + 0.02, top], [0, 0.05], { bottom: true });
  block(sink, stone, f, [-1.72, 1.72], [9.1, 9.24], [0, 0.34], { bottom: true });
  if (sink.far) return;
  block(sink, stone, f, [-1.62, 1.62], [top, 9.1], [0, 0.2], { bottom: true });
  // Keystone with grooves.
  block(sink, stone, f, [-0.2, 0.2], [y1 - 0.02, 9.1], [0, 0.3], { bottom: true });
  sink.quiet = true;
  for (const u of [-0.11, 0, 0.11]) block(sink, stone, f, [u - 0.03, u + 0.03], [y1 + 0.03, 8.95], [0.3, 0.325]);
  for (let i = 0; i < 26; i++) { const u = -1.58 + (i * 3.16) / 25; if (Math.abs(u) > 0.24) block(sink, stone, f, [u - 0.035, u + 0.035], [8.98, 9.08], [0.2, 0.28], { bottom: true }); }
  sink.quiet = false;
  // Iron lattice over the glass of both doors.
  for (const s of [-1, 1]) {
    for (const [a, b] of [[5.85, 6.5], [6.6, 7.2], [7.42, 8.08]]) {
      const lines: [number, number][][] = [], w = 0.36, c = s * 0.47, n = 3, m = b - a;
      for (let i = -n + 1; i < n; i++) for (const d of [-1, 1]) {
        // Slanting bars cut off at the edges of the pane.
        const at = (t: number): [number, number] => [c + d * (-w + 2 * w * t), a + m * (t + i / n)];
        const lo = Math.max(0, -i / n), hi = Math.min(1, 1 - i / n);
        if (hi - lo > 0.05) lines.push([at(lo), at(hi)]);
      }
      ribs(sink, iron, f, lines, 0.018, -0.3, 0.01);
    }
    block(sink, iron, f, [s * 0.47 - 0.4, s * 0.47 + 0.4], [5.1, 5.8], [-0.34, -0.28]);
  }
});

export const henderson = hallSite(
  {
    name: "Museum of Natural History - Henderson Building", floor, walls: field, masses,
    parts: [
      distant(masses), frames, doorway,
      own([axis, south], "s", (sink, f) => { for (const u of [-2.13, 2.13]) shield(sink, f, u, 15.0, 0.4, 0.66, true); }),
      // Stone posts between and beside the twin arches of the attic rooms.
      ...[-1, 1].map((s) => own([x(s * 12.7), 198.7], "s", (sink, f) => { block(sink, stone, f, [-0.13, 0.13], [18.9, 20.2], [0, 0.03]); block(sink, stone, f, [-0.17, 0.17], [20.16, 20.27], [0, 0.06], { bottom: true }); block(sink, stone, f, [-0.72, 0.72], [18.85, 18.95], [0, 0.06], { bottom: true }); }, false)),
      lantern({ at: [[x(2.12), south]], faces: "s", y: 7.75, high: 0.5, radius: 0.15 }),
      // Walls beside the sunk entry. Scan: top 7.05.
      ...[-1, 1].map((s) => wall({ from: [x(s * 2.95), south], to: [x(s * 2.95), 210.4], thick: 0.85, top: 7.05, finish: field, cap: stone })),
      // The two side doors stand above the street.
      steps({ at: [x(14.7), 207.9], faces: "s", wide: 1.7, top: 6.12, landing: 0.35, tread: 0.32, cheeks: null, rails: "sides" }),
      steps({ at: [x(15.75), 207.3], faces: "w", wide: 1.3, top: 6.12, landing: 1.9, bottom: 6.05, cheeks: null, rails: null }),
      steps({ at: [x(-15.75), 207.3], faces: "e", wide: 1.4, top: 6.12, landing: 1.6, bottom: 6.05, cheeks: null, rails: null }),
    ],
  },
  { footprints: ["Museum of Natural History - Henderson Building"], clear: [[-174, -151, 205, 234]], ...ownWalls, rings: standing(masses),
    // The paving falls from the street to the door between the two walls. Scan: 5.0 at the door, 5.35 and 5.6 at the street.
    grade: (base) => (px, z) => {
      const side = Math.abs(px - axis);
      if (side > 4 || z < south - 1 || z > 210.6) return base(px, z);
      // Rises again under the walls, so no grass climbs them on the inside.
      return Math.min(base(px, z), 5.02 + Math.max(0, Math.min(1, (z - 207.8) / 2.6)) * 0.58 + Math.max(0, side - 2.6) * 0.8);
    },
  },
);
