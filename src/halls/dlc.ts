import { beside, block, box, facing, glassDoors, hallSite, ribbon, row, turnedShaft, type Finish, type Mass, type Part, type Pt, type Vec } from "../kit/index.ts";
import { deck, dresser, frame, grille, joints, pane, posts, run, spot, stone, tiles, type Stretch } from "./parts/engineering.ts";

// Gallogly Discovery Learning Center, 2002, and the covered bridge to the ITLL. Outlines: survey relation/9826677 and
// way/706728928. Roofs, frame, bridge and pillars: laser scan, 2020, which puts the bridge 1.3 m south-east of its survey
// outline. South and east fronts: photograph DLC-dlc-cu, solved to about 0.4 m, and the aerial of 2019. The north and west
// walls are a GUESS.

const floor = -15.3;
const up = (y: number) => y - floor;
const roof = -0.78, link = -6.22;
const own = dresser(floor);
const { dress } = own;
/** Tall hooded slots of glass. Scan and photo: their cheeks stand out from the wall. */
const slots = (stretch: Stretch, at: readonly number[], low: number, high: number) => dress(stretch, [high], at, { glass: high - low, foot: high - low + 0.35, stone: null });
const glazing = (w: number, h: number, cols: number, transom = 0.5) => ribbon({ w, h, cols, deep: 0.12, stone: 0.08, sill: null, fill: { kind: "sash", frame: 0.06, transom, glass: "glassOffice" } });

const masses: Mass[] = [
  {
    name: "roof hall", outline: box(757, 784.8, 98, 105.6), foot: -1.2, roof: tiles([770.8, 5.19, 101.7, 26.6, 0]),
    faces: [{ on: "s", rows: [grille(floor, ["s", 105.6, 773, 777], 1, 2.9, 2)] }],
  },
  { name: "west shed", outline: box(762.9, 771, 111, 119.5), foot: -1.2, roof: tiles([767.1, 3.11, 115.5, 26.4, 180]) },
  {
    name: "north-east block", outline: box(783.6, 791, 97.97, 105), roof: deck(-0.76, "boards"), bands: joints(floor, -5.2),
    faces: [
      { on: "s", rows: [...slots(["s", 105, 784.3, 791], [786.5], -4.95, -2.1), ...slots(["s", 105, 784.3, 791], [786.5], -9.4, -6.6), stone(floor, ["s", 105, 787.4, 790.5], -10.3, -5.45), stone(floor, ["s", 105, 784.6, 790.5], -17, -10.9)] },
      { on: "e", rows: [...slots(["e", 791, 97.97, 105], [99.2], -4.95, -2.1), ...slots(["e", 791, 97.97, 105], [99.2], -9.4, -6.6), stone(floor, ["e", 791, 100.1, 104.6], -10.3, -5.45), stone(floor, ["e", 791, 98.4, 104.6], -17.5, -10.9)] },
      { on: "n", rows: [...slots(["n", 97.97, 784, 791], [787.5], -4.95, -2.1), ...slots(["n", 97.97, 784, 791], [787.5], -9.4, -6.6), stone(floor, ["n", 97.97, 784.6, 786.6], -10.3, -5.45), stone(floor, ["n", 97.97, 788.4, 790.6], -10.3, -5.45)] },
    ],
  },
  {
    name: "east block", outline: box(780, 791, 118.34, 132), roof: deck(-5.45, "boards"),
    faces: [
      { on: "s", rows: [...slots(["s", 132, 784.2, 791], [787.7, 789.5], -9.45, -6.5), ...slots(["s", 132, 784.2, 791], [787.7, 789.5], -14.3, -11), stone(floor, ["s", 132, 781.3, 786.8], -10.45, -6.9), stone(floor, ["s", 132, 781.3, 786.8], -16.3, -10.95)] },
      { on: "e", rows: [
        ...slots(["e", 791, 118.34, 132], [122.6, 124.3], -9.9, -6.5), ...slots(["e", 791, 118.34, 132], [122.6, 124.3], -14.6, -11),
        ...([[118.7, 121.75], [125.15, 131.6]] as const).flatMap(([a, b]) => [stone(floor, ["e", 791, a, b], -10.45, -6.6), stone(floor, ["e", 791, a, b], -17, -10.95)]),
      ] },
      { on: "n", rows: [stone(floor, ["n", 118.34, 784.6, 790.6], -10.45, -6.6), stone(floor, ["n", 118.34, 784.6, 790.6], -17, -10.95)] },
    ],
  },
  {
    name: "main block", outline: [[757, 97.97], [784.2, 97.97], [784.2, 131.9], [782.3, 131.9], [782.3, 141.7], [757, 141.7], [757, 118.2], [762.9, 118.2], [762.9, 105.3], [757, 105.3]], roof: deck(roof, "boards"),
    faces: [
      { on: 1, rows: [
        // Photo: a row of small hooded windows right under the roof.
        ...dress(["e", 784.2, 97.97, 131.9], [-2.05], run(106.5, 14, 1.86), { glass: 2.1, foot: 2.5, stone: null }),
        stone(floor, ["e", 784.2, 105.4, 117.9], -10.45, -6.6), stone(floor, ["e", 784.2, 105.4, 117.9], -16.4, -10.95),
      ] },
      { on: 3, rows: [...[-3.6, -5.9, -8.1].map((y, i) => row(up(y + 0.1), beside([782.3, 138.5]), glazing(6, [2.2, 2.3, 2.05][i], 4))), row(up(-10.3), beside([782.3, 138.5]), glazing(6, 1.9, 4)), row(up(-15.2), beside([782.3, 138.5]), glazing(6, 4.1, 4, 0.35))] },
      { on: 4, rows: [
        row(up(-3.1), beside([769, 141.7]), glazing(22.8, 2.3, 14)), row(up(-6), beside([769, 141.7]), glazing(22.8, 2.4, 14)),
        stone(floor, ["s", 141.7, 757.4, 774], -10.4, -6.9),
        row(up(-15.25), beside([765.48, 141.7]), glassDoors({ w: 3.8, h: 4.2, deep: 0.2, surround: null, doors: { leaves: 4, leaf: 2.4, upper: [4, 1] } })),
        row(up(-15.2), beside([760.3, 141.7]), glazing(5.6, 4.1, 4, 0.4)), row(up(-15.2), beside([773.95, 141.7]), glazing(12.4, 4.1, 8, 0.4)),
      ] },
      { on: 0, rows: dress(["n", 97.97, 757, 784], [-4.6, -8.3, -12], [762, 763.52, 770, 771.52, 773.04, 780, 781.52], { glass: 2, foot: 2.7, stone: [0.4, 2.85] }) },
      { on: 5, rows: dress(["w", 757, 118.2, 131.9], [-4.6, -8.3, -12], [122, 123.52, 127, 128.52], { glass: 2, foot: 2.7, stone: [0.4, 2.85] }) },
      { on: 9, rows: dress(["w", 757, 97.97, 105.3], [-4.6, -8.3, -12], [101.6], { glass: 2, foot: 2.7, stone: [0.4, 2.85] }) },
      { on: 7, rows: dress(["w", 762.9, 105.3, 118.2], [-4.6, -8.3, -12], [109, 110.52, 114, 115.52], { glass: 2, foot: 2.7, stone: [0.4, 2.85] }) },
    ],
  },
  {
    // Aerial: a ribbon of glass above, and a deep window beside the stone.
    name: "west arm", outline: box(738.2, 757.5, 131.93, 138.4), roof: deck(-2.88),
    faces: [
      { on: "s", rows: [row(up(-6.1), beside([751, 138.4]), glazing(10.6, 2.2, 7, 0)), row(up(-10.6), beside([743.9, 138.4]), glazing(3.4, 3.3, 2, 0)), row(up(-10.6), beside([751, 138.4]), glazing(9.6, 3.3, 6, 0)), stone(floor, ["s", 138.4, 739.2, 745.3], -6.9, -3.5), stone(floor, ["s", 138.4, 739.2, 742], -15.9, -7.1), stone(floor, ["s", 138.4, 745.7, 756.6], -7.1, -6.4), row(up(-15.2), beside([750.2, 138.4]), glazing(11.4, 3.8, 7, 0.4))] },
      { on: "n", rows: dress(["n", 131.93, 738.9, 757], [-4.9, -8.6, -12.2], [743.8, 745.32, 751, 752.52], { glass: 2, foot: 2.7, stone: [0.4, 2.85] }) },
    ],
  },
  // The bridge to the ITLL, open under its floor.
  {
    name: "bridge", outline: box(775.8, 782.32, 141, 177.6), foot: -11, soffit: "concrete", roof: deck(link, "boards"),
    faces: [
      { on: "e", rows: [
        ...[[143.3, 148.3], [149, 152.6], [167, 171.4], [172, 176.4]].map(([a, b]) => pane(floor, ["e", 782.32, a, b], -9.45, -7.2, 4)),
        ...[[143.3, 153.2], [166.8, 176.5]].map(([a, b]) => stone(floor, ["e", 782.32, a, b], -10.45, -9.6)),
      ] },
      { on: "w", rows: [...run(145, 6, 5.65).map((z) => pane(floor, ["w", 775.8, z - 2.5, z + 2.5], -9.45, -7.2, 4)), ...run(145, 6, 5.65).map((z) => stone(floor, ["w", 775.8, z - 2.5, z + 2.5], -10.45, -9.6))] },
    ],
  },
  {
    name: "bay of the bridge", outline: box(781, 785.35, 153.8, 166.3), foot: -11, soffit: "concrete", roof: deck(link, "boards"),
    faces: [{ on: "e", rows: [
      stone(floor, ["e", 785.35, 154.4, 158.7], -10.1, -7.35), stone(floor, ["e", 785.35, 161.5, 165.8], -10.1, -7.35),
      ...dress(["e", 785.35, 153.8, 166.3], [-7.4], [159.3, 160.85], { glass: 2.6, foot: 2.75, stone: null }),
    ] }],
  },
];

/** Photo and scan: a long red canopy hangs on the south wall of the roof hall. */
const canopy: Part = ({ sink }) => block(sink, "panels", facing(773.5, 0, 107.8, 180), [-8.5, 8.5], [4.2, 4.62], [-2.2, 0], { back: false });

/** The white observatory dome on the roof. Scan: centre and top. */
const dome: Part = ({ sink }) => {
  const r = 2.3, at: Vec = [778.7, roof - 0.1, 128.5], n = sink.far ? 5 : 12;
  turnedShaft(sink, "limestone", at, [[0, r], [1.2, r], [1.2, r + 0.06], [1.3, r + 0.06], ...Array.from({ length: n }, (_, i): [number, number] => { const a = ((i + 0.001) / (n - 1)) * (Math.PI / 2) * 0.995; return [1.3 + r * Math.sin(a), r * Math.cos(a)]; })], sink.far ? 10 : 28);
};

type Stroke = { finish: Finish; wide: number; path: readonly Pt[]; out?: number };
/**
 * Three pillars that carry loose painted shapes, read as A, R and T. The shapes are by eye from the photograph: metres to the
 * right of the pillar and above its top, seen from the street. `faces` is the side they show, from their plan in the scan.
 */
const letters: readonly { x: number; top: number; faces: number; strokes: readonly Stroke[] }[] = [
  { x: 790.55, top: -10.9, faces: 112, strokes: [
    { finish: "black", wide: 0.24, path: [[-0.7, 1.66], [0.12, 0.5]] }, { finish: "limestone", wide: 0.36, path: [[-0.58, 1.3], [0.28, 0.12]], out: 0.12 },
    { finish: "limestone", wide: 0.2, path: [[-0.7, 0.56], [-0.92, 0.36], [-0.9, 0.05], [-0.72, -0.22], [-0.42, -0.42]], out: 0.05 }, { finish: "limestone", wide: 0.13, path: [[-0.85, 0.28], [0.25, 0.08]], out: 0.2 },
    { finish: "panels", wide: 0.26, path: [[0.38, 0.56], [0.52, 0.2], [0.55, -0.3]], out: 0.05 },
  ] },
  { x: 793.45, top: -11.45, faces: 112, strokes: [
    { finish: "limestone", wide: 0.33, path: [[-0.57, -0.3], [-0.57, 0.66], [-0.3, 0.92], [0.2, 0.95], [0.58, 0.68], [0.75, 0.25], [0.68, -0.2], [0.42, -0.5]] },
    { finish: "black", wide: 0.5, path: [[-0.25, 0.58], [0.37, 0.3]], out: 0.12 }, { finish: "panels", wide: 0.1, path: [[-0.27, 0.1], [0.18, 0.13]], out: 0.16 },
  ] },
  { x: 796.3, top: -12.1, faces: 140, strokes: [
    { finish: "black", wide: 0.12, path: [[-0.72, 1.7], [-1, 1.46], [-1.2, 1.05], [-1.02, 0.7], [-0.68, 0.53], [-0.2, 0.52]], out: 0.1 },
    { finish: "limestone", wide: 0.3, path: [[-0.5, 0.52], [-0.46, 0.14], [-0.08, 0.02], [0.4, 0.18], [0.34, 0.6]] },
    { finish: "steel", wide: 0.2, path: [[-0.7, 1.12], [0.14, 0.62]], out: 0.16 }, { finish: "panels", wide: 0.32, path: [[0.3, 1.66], [0.64, -0.07]], out: 0.14 },
  ] },
];
/** Scan: places and the stone base. Photograph: each pillar is lower than the one before. */
const pillars: Part = ({ sink, low }) => {
  const z = 159.65, x = letters.map((l) => l.x), f = facing(x[1], 0, z, 180);
  const base = [-4.15, 4.15] as const;
  block(sink, "sandstone", f, base, [-17, -15.6], [-0.48, 0.48], { back: true, bottom: false, top: false });
  block(sink, "concrete", f, [base[0] - 0.05, base[1] + 0.05], [-15.6, -15.48], [-0.53, 0.53], { back: true });
  low([[x[1] + base[0], z - 0.5], [x[1] + base[1], z - 0.5], [x[1] + base[1], z + 0.5], [x[1] + base[0], z + 0.5]]);
  for (const { x: at, top, faces, strokes } of letters) {
    const pillar = facing(at, 0, z, 180), g = facing(at, 0, z, faces), right = f.right[0];
    block(sink, "boards", pillar, [-0.3, 0.3], [-15.49, top], [-0.3, 0.3], { back: true, bottom: false });
    if (!sink.far) for (const y of [-14, -12.93]) block(sink, "metal", pillar, [-0.31, 0.31], [y - 0.012, y + 0.012], [-0.31, 0.31], { back: true, bottom: false });
    for (const { finish, wide, path, out = 0 } of strokes) {
      const line = sink.far ? path.filter((_, i) => i % 2 === 0 || i === path.length - 1) : path, front = 0.36 + out, h = wide / 2;
      const sides = line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(-(b[1] - a[1]) / l) * h, ((b[0] - a[0]) / l) * h] as const; });
      const spotAt = (i: number, s: number, w: number) => g.at((line[i][0] + sides[i][0] * s) * right, top + line[i][1] + sides[i][1] * s, w);
      const back: Vec = [-g.out[0], 0, -g.out[2]];
      for (let i = 0; i + 1 < line.length; i++) {
        sink.face(finish, [spotAt(i, -1, front), spotAt(i + 1, -1, front), spotAt(i + 1, 1, front), spotAt(i, 1, front)], g.out);
        sink.face(finish, [spotAt(i, -1, front - 0.1), spotAt(i + 1, -1, front - 0.1), spotAt(i + 1, 1, front - 0.1), spotAt(i, 1, front - 0.1)], back);
        if (sink.far) continue;
        for (const s of [-1, 1]) sink.face(finish, [spotAt(i, s, front - 0.1), spotAt(i + 1, s, front - 0.1), spotAt(i + 1, s, front), spotAt(i, s, front)], [sides[i][0] * s * right * g.right[0], sides[i][1] * s, sides[i][0] * s * right * g.right[2]]);
      }
      if (!sink.far) for (const [i, k] of [[0, -1], [line.length - 1, 1]] as const) {
        const [c, d] = sides[i]; // The ends of the stroke.
        sink.face(finish, [spotAt(i, -1, front - 0.1), spotAt(i, 1, front - 0.1), spotAt(i, 1, front), spotAt(i, -1, front)], [d * k * right * g.right[0], -c * k, d * k * right * g.right[2]]);
      }
    }
  }
};
/** Low stone walls beside the way under the bridge. Scan: lines and tops. */
const seats: Part = ({ sink, low }) => {
  for (const [x0, x1, z, top] of [[785.6, 795.2, 153.85, -14.75], [791.2, 795.2, 165.55, -14.85]]) {
    const f = facing((x0 + x1) / 2, 0, z, 180), h = (x1 - x0) / 2;
    block(sink, "sandstone", f, [-h, h], [-17, top - 0.12], [-0.25, 0.25], { back: true, bottom: false, top: false });
    block(sink, "concrete", f, [-h - 0.04, h + 0.04], [top - 0.12, top], [-0.3, 0.3], { back: true });
    low([[x0, z - 0.3], [x1, z - 0.3], [x1, z + 0.3], [x0, z + 0.3]]);
  }
};

export const dlc = hallSite(
  {
    name: "Discovery Learning Center", floor, walls: "boards", masses,
    parts: [
      own.hoods, canopy, dome, pillars, seats,
      frame(["s", 143.1, 757.3, 783.4], 1.3, 8, -6.3, [-0.85, -3.5, -5.95], 0.5),
      frame(["e", 783.45, 135.4, 143.15], 1.1, 3, -10.9, [-0.86, -3.55, -5.94, -8.1, -10.35], 0.55),
      posts([[757.8, 142.4], [764.4, 142.4], [771, 142.4], [777.5, 142.4]], -16.6, -6.2, 0.27),
      posts([[776.2, 154.2], [781.9, 154.2], [776.2, 165.9], [781.9, 165.9], [776.2, 176], [781.9, 176], [785, 154.2], [785, 160.05], [785, 165.9]], -17, -10.95, 0.3),
    ],
  },
  { footprints: [-9826677, 706728928], asDrawn: true },
);
