import {
  beside, block, box, facing, glassDoors, hallSite, louvred, open, railing, ribbon, row, steps, wall,
  type Mass, type Part, type Pt,
} from "../kit/index.ts";
import { deck, dish, dresser, duct, grille, joints, pane, posts, run, stone, tiles } from "./parts/engineering.ts";

// Engineering Center, the side toward the plaza: the lecture hall over the west doors, the Classroom Wing, Computer
// Science, and the sunken court. Outlines: survey ways 205668774 and 205668775. Roofs: laser scan, 2020. Fronts:
// photographs west2013 and tower2025, cameras solved to about 0.2 m. The street front of Computer Science is a GUESS.

const floor = -10.45; // photo: the paving at the gap in the court wall
const up = (y: number) => y - floor;
const roof = -2.6, classroom = -3.77, lower = -7.54; // photo: the podium's roof, and the heads of its two rows of glass
const own = dresser(floor);
const { dress } = own;
const tall = { glass: 2.0, foot: 2.71, stone: null }, short = { glass: 1.62, foot: 2.11, stone: null };

// The sunken court. The top of its wall is measured, and so are the gap and the slope of the first flight. Trees hide the
// bottom from the scan, so its depth comes from the court under the tower. GUESS.
const bottom = -13.6, landing = floor - 1.5;
const court = { w: 600, e: 610.4, n: 196.73, s: 217.9, gap: [203.2, 205.6] as const };
const landingEnd = 200.5;
/** The round wall at the edge of the lawn. */
const seat = { x: 573.9, z: 211.4, r: 10, top: -9.0, from: -0.95, to: 0.72 };
const seatAt = (a: number, r = seat.r): Pt => [seat.x + r * Math.cos(a), seat.z + r * Math.sin(a)];
const seatLine = Array.from({ length: 15 }, (_, i) => seat.from + ((seat.to - seat.from) * i) / 14);

const roundWall: Part = ({ sink, low }) => {
  const long = seatLine.length - 1;
  for (let i = 0; i < long; i++) {
    const [a, b] = [seatLine[i], seatLine[i + 1]], ring = (r0: number, r1: number) => [seatAt(a, r0), seatAt(b, r0), seatAt(b, r1), seatAt(a, r1)];
    const [p, q, r, s] = ring(seat.r - 0.2, seat.r + 0.2), out = [Math.cos((a + b) / 2), Math.sin((a + b) / 2)];
    const face = (finish: "boards" | "panels", [x0, z0]: Pt, [x1, z1]: Pt, y0: number, y1: number, way: number) => sink.face(finish, [[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], [out[0] * way, 0, out[1] * way]);
    face("boards", p, q, -11.2, seat.top - 0.12, -1);
    face("boards", s, r, -11.2, seat.top - 0.12, 1);
    const [p2, q2, r2, s2] = ring(seat.r - 0.26, seat.r + 0.26);
    face("panels", p2, q2, seat.top - 0.12, seat.top, -1);
    face("panels", s2, r2, seat.top - 0.12, seat.top, 1);
    sink.face("panels", [p2, q2, r2, s2].map(([x, z]) => [x, seat.top, z] as const), [0, 1, 0]);
    low([p, q, r, s]);
  }
  for (const a of [seat.from, seat.to]) {
    const [[x0, z0], [x1, z1]] = [seatAt(a, seat.r - 0.2), seatAt(a, seat.r + 0.2)];
    sink.face("boards", [[x0, -11.2, z0], [x1, -11.2, z1], [x1, seat.top, z1], [x0, seat.top, z0]], [-Math.sin(a) * Math.sign(a), 0, Math.cos(a) * Math.sign(a)]);
  }
};
/** Level paving that carries the walker. */
const slab = (w: number, e: number, n: number, s: number, y: number, deep = 0.3): Part => ({ sink, step }) => {
  block(sink, "concrete", facing((w + e) / 2, 0, s, 180), [(w - e) / 2, (e - w) / 2], [y - deep, y], [n - s, 0], { back: true, bottom: false });
  step([[w, n], [e, n], [e, s], [w, s]], () => y);
};
const low = (from: Pt, to: Pt, top: number, foot = bottom - 0.8) => wall({ from, to, thick: 0.35, top, foot, finish: "boards", cap: null });
const parapet = floor + 1.1; // photo: -9.45

const doors = glassDoors({ w: 1.9, h: 2.55, deep: 0.1, surround: null, doors: { leaves: 2, leaf: 2.15, finish: "metal" } });
const lobbyGlass = (w: number, h: number, cols: number) => ribbon({ w, h, cols, deep: 0.08, stone: 0.07, sill: null, fill: { kind: "sash", frame: 0.06, glass: "glassOffice" } });

const masses: Mass[] = [
  {
    name: "lecture hall", outline: box(607.25, 619.75, 159.5, 172.6), foot: -7.4, soffit: "concrete", roof: tiles([613.3, 2.18, 165.2, 26.5, 180]),
    bands: joints(floor, -3.7),
    faces: [{ on: "n", bands: joints(floor, -3.7), rows: [row(up(1.2), beside([610.5, 159.5], [617, 159.5]), louvred({ w: 0.7, h: 0.45, fill: { kind: "louvre", finish: "metal", pitch: 0.12 } }))] }],
  },
  {
    // Photo: a glazed passage between the hall and the next shed, with the walk open under it.
    name: "passage", outline: box(607.25, 619.75, 171.6, 179), foot: -7.4, soffit: "concrete", roof: deck(roof, "boards"),
    faces: [{ on: "w", rows: [pane(floor, ["w", 607.25, 172.75, 177.8], -6.5, -3.6, 4)] }, { on: "e", rows: [pane(floor, ["e", 619.75, 172.75, 177.4], -6.5, -3.6, 4)] }],
  },
  {
    name: "west lobby", outline: box(608.35, 619.1, 160.6, 178.5), roof: open(-7.35), walls: "boards",
    faces: [
      { on: "w", rows: [row(up(-10.28), beside([0, 164.3]), doors), row(up(-10.1), beside([0, 162]), lobbyGlass(2.5, 2.6, 2)), row(up(-10.1), beside([0, 168.65]), lobbyGlass(6.2, 2.6, 4)), row(up(-10.1), beside([0, 174.7]), lobbyGlass(5.4, 2.6, 4))] },
      { on: "n", rows: [row(up(-10.1), beside([613.7, 0]), lobbyGlass(9.8, 2.6, 7))] },
      { on: "e", rows: [row(up(-10.1), beside([0, 168.9]), lobbyGlass(14.6, 2.6, 10))] },
    ],
  },
  {
    name: "north-west shed", outline: box(597.9, 610.3, 178, 191), roof: tiles([604.9, 2.19, 183.5, 26.6, 180]), bands: joints(floor, -3.7, -6.9),
    faces: [{ on: "w", bands: joints(floor, -3.7), rows: [stone(floor, ["w", 597.9, 178.4, 190.5], -11.2, -7.05)] }],
  },
  {
    name: "south-west shed", outline: box(610.4, 620, 204.7, 217.9), foot: -2.9, roof: tiles([615.2, 3.57, 211.2, 26.7, 0]), bands: joints(floor, -0.4, -2.75),
  },
  { name: "south-east shed", outline: box(626.1, 638.05, 223, 237.13), roof: tiles([632.3, 2, 229.8, 26.5, 0]), bands: joints(floor, -0.4) },
  { name: "small shed", outline: box(607.3, 611, 214.9, 217.9), roof: tiles([609, 1.35, 215.5, 24.5, 180]) },
  {
    name: "Classroom Wing",
    outline: [[597.9, 178], [638.05, 178], [638.05, 237.13], [626.12, 237.13], [626.12, 218.5], [610.4, 218.5], [610.4, 196.73], [597.9, 196.73]],
    roof: deck(roof, "boards"),
    faces: [
      { on: 0, rows: [...dress(["n", 178, 619.75, 638.05], [classroom, lower], [623, 624.52, 628.3, 629.82, 634, 635.52], { ...short, stone: [0.29, 1.85] })] },
      { on: 1, rows: dress(["e", 638.05, 178, 208], [classroom, lower], [181, 182.52, 187.4, 188.92, 194, 195.52, 201, 202.52], { ...short, stone: [0.29, 1.85] }).concat(pane(floor, ["e", 638.05, 218.2, 222.4], -5.4, -3.4, 4)) },
      { on: 5, rows: [...dress(["w", 610.4, 196.73, 217.9], [classroom], run(197.42, 13), tall), ...dress(["w", 610.4, 196.73, 217.9], [lower], run(197.42, 13), short)] },
      { on: 6, rows: [grille(floor, ["s", 196.73, 603.4, 604.4], -7.65, -7.12, 1, 1, "concrete", "concrete"), grille(floor, ["s", 196.73, 606.8, 607.8], -7.65, -7.12, 1, 1, "concrete", "concrete")], bands: joints(floor, -3.7, -6.9, -7.2) },
      { on: 7, rows: [pane(floor, ["w", 597.9, 190.5, 196.1], -6.46, -3.5, 5), stone(floor, ["w", 597.9, 190.75, 196.3], -11.2, -7.05)], bands: joints(floor, -7.0) },
    ],
  },
  {
    name: "Computer Science", outline: box(598.2, 626.2, 217.9, 245.6), roof: deck(0.55),
    faces: [
      { on: "w", rows: dress(["w", 598.2, 217.9, 245.6], [-1.5, -4.6, -7.7], [222.4, 223.92, 230.2, 231.72, 233.24, 239.6, 241.12]) },
      { on: "n", rows: dress(["n", 217.9, 598.2, 607.3], [-1.5, -4.6, -7.7], [602, 603.52]) },
      { on: "s", rows: dress(["s", 245.6, 598.2, 610.4], [-1.5, -4.6, -7.7], [602.5, 604.02]) },
    ],
  },
  { name: "stair to Rustandy", outline: box(610.4, 613.8, 244.8, 251.7), roof: tiles([611.9, -4.94, 248.8, 26.4, 180]) },
];

export const engineeringWest = hallSite(
  {
    name: "Engineering Center West Wings", floor, walls: "boards", masses,
    parts: [
      own.hoods,
      posts([[607.55, 160], [607.55, 166.6], [607.55, 172.2], [607.55, 177.6], [619.4, 160], [619.4, 166.4], [619.4, 172.2], [611.5, 159.85], [615.5, 159.85]], -14.4, -7.38, 0.27),
      dish({ at: [620.6, 187.6], y: 0.2, foot: roof, radius: 2.15, faces: 145, tilt: 52 }),
      duct(600.5, 601.7, 192.6, 194.4, roof, -1.5), duct(630.5, 633, 206, 209.5, roof, -1.3), duct(622.5, 624, 200, 203, roof, -1.7), duct(622, 625, 226, 231, 0.55, 1.4), duct(620.9, 625.4, 231, 234, 0.55, 1.5), duct(620, 622, 226, 229, 0.55, 0.95),
      // The sign over the west doors.
      ({ sink }) => { if (!sink.far) block(sink, "panels", facing(607.25, 0, 165.8, 270), [-0.42, 0.42], [-7.12, -6.88], [0, 0.04]); },
      // The court: walls, two flights and the landing between them.
      low([court.w + 0.17, court.n], [court.w + 0.17, court.gap[0]], parapet),
      low([court.w + 0.17, court.gap[1]], [court.w + 0.17, court.s], parapet),
      low([court.w, court.gap[1] + 0.17], [602.6, court.gap[1] + 0.17], parapet),
      slab(court.w, 602.45, court.gap[0], court.gap[1], floor + 0.02, 3.6),
      steps({ at: [601.4, court.gap[0]], faces: "n", wide: 2.1, top: floor + 0.02, bottom: landing, landing: 0, tread: 0.33, riser: 0.167, cheeks: null }),
      slab(600.35, 604.9, 198.9, landingEnd, landing, 2.2),
      steps({ at: [603.75, landingEnd], faces: "s", wide: 2.2, top: landing, bottom, landing: 0, tread: 0.33, riser: 0.167, cheeks: null }),
      low([602.62, landingEnd], [602.62, court.gap[1]], landing + 0.25),
      low([605.05, 198.9], [605.05, 201.6], landing + 0.95),
      low([600.35, 198.72], [605.2, 198.72], landing + 0.95),
      slab(605.2, court.e, court.n, court.s, bottom, 0.5), slab(court.w + 0.35, 605.2, court.gap[1] + 0.34, court.s, bottom, 0.5),
      slab(598.4, court.w, 198, court.s, floor + 0.02), slab(593.6, 598.4, 204, 206.6, floor + 0.02),
      railing({ path: [[602.62, floor + 0.02, court.gap[0]], [602.62, floor + 0.02, court.gap[1]]], high: 0.95 }),
      roundWall,
      railing({ path: seatLine.map((a): [number, number, number] => { const [x, z] = seatAt(a, seat.r + 0.12); return [x, seat.top, z]; }), high: 0.78, gap: 0.14, finish: "black", stops: false }),
    ],
  },
  {
    footprints: [205668774, 205668775],
    // The scan sees the trees over the court and carries the plaza across it.
    grade: (base) => (x, z) => x > court.w + 0.1 && x < court.e + 0.4 && z > court.n - 0.4 && z < court.s + 0.4 ? Math.min(base(x, z), bottom - 0.05) : base(x, z),
  },
);
