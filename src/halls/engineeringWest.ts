import {
  beside, block, box, facing, glassDoors, hallSite, louvred, open, railing, ribbon, row, steps, wall,
  type Mass, type Part, type Pt,
} from "../kit/index.ts";
import { OVER_GRASS, champagne, leader, lettering, paved, reframe, tube, wallRack, weathered } from "../engineeringDetail.ts";
import { deck, dish, dresser, duct, grille, joints, pane, posts, run, stone, tiles } from "./parts/engineering.ts";

// Engineering Center, the side toward the plaza: the lecture hall over the west doors, the Classroom Wing, Computer
// Science, and the sunken court. Outlines: survey ways 205668774 and 205668775. Roofs: laser scan, 2020. Fronts:
// photographs west2013 and tower2025, cameras solved to about 0.2 m. The street front of Computer Science is a GUESS.

const floor = -10.45; // photo: the paving at the gap in the court wall
const up = (y: number) => y - floor;
const roof = -2.6, classroom = -3.77, lower = -7.54; // photo: the podium's roof, and the heads of its two rows of glass
const own = dresser(floor);
const dress: typeof own.dress = (...wall) => weathered(own.dress(...wall));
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
/** The wall between the two flights. Photo: level at the gap, then it falls with the stairs, with a rail and a lamp. */
const cheek: Part = ({ sink }) => {
  const [w, e] = [602.445, 602.795], [n, s] = [landingEnd, court.gap[1]], foot = landing + 0.25;
  const top: Pt[] = [[n, landing + 0.95], [court.gap[0], floor + 1], [s, floor + 1]];
  for (const [x, d] of [[w, -1], [e, 1]] as const) sink.face("boards", [[x, foot, n], [x, foot, s], ...[...top].reverse().map(([z, y]) => [x, y, z] as const)], [d, 0, 0]);
  for (let i = 1; i < top.length; i++) {
    const [[z0, y0], [z1, y1]] = [top[i - 1], top[i]];
    sink.face("boards", [[w, y0, z0], [e, y0, z0], [e, y1, z1], [w, y1, z1]], [0, 1, 0]);
  }
  sink.face("boards", [[w, foot, n], [e, foot, n], [e, top[0][1], n], [w, top[0][1], n]], [0, 0, -1]);
  sink.face("boards", [[w, foot, s], [e, foot, s], [e, floor + 1, s], [w, floor + 1, s]], [0, 0, 1]);
  if (sink.far) return;
  const mid = (w + e) / 2;
  for (let i = 1; i < top.length; i++) tube(sink, "black", [mid, top[i - 1][1] + 0.12, top[i - 1][0]], [mid, top[i][1] + 0.12, top[i][0]], 0.022);
  for (const [z, y] of [[n + 0.1, landing + 1.01], ...top.slice(1), [n + 1.4, landing + 1.7]]) tube(sink, "black", [mid, y - 0.05, z], [mid, y + 0.12, z], 0.014);
  const face = facing(w, floor, 204.95, 270);
  block(sink, "black", face, [-0.17, 0.17], [0.38, 0.72], [0, 0.05]);
  sink.tone = [1.2, 0.68, 0.12];
  block(sink, "whitePaint", face, [-0.13, 0.13], [0.41, 0.55], [0.05, 0.056]);
  sink.tone = [1, 1, 1];
  // A small plate on the end of the wall north of the gap.
  block(sink, "steel", facing(court.w + 0.17, floor, court.gap[0], 180), [-0.09, 0.09], [0.78, 0.98], [0, 0.015]);
};

/** What stands under the lecture hall, all of it inside the mapped outline that already stops the walker. */
const porch: Part = ({ sink }) => {
  // Photo: low walls with a rail in front of the glass, on both sides of the way to the doors.
  const top = -9.55;
  for (const [n, s] of [[166.95, 171.85], [172.55, 177.25]] as const) {
    block(sink, "boards", facing(607.5, 0, (n + s) / 2, 270), [(n - s) / 2, (s - n) / 2], [-10.6, top], [-0.18, 0], { back: true, bottom: false });
    if (sink.far) continue;
    for (const y of [top + 0.16, top + 0.3]) tube(sink, "black", [607.59, y, n + 0.05], [607.59, y, s - 0.05], 0.018);
    const count = Math.round((s - n) / 1.2);
    for (let i = 0; i <= count; i++) { const z = n + 0.1 + ((s - n - 0.2) * i) / count; tube(sink, "black", [607.59, top, z], [607.59, top + 0.3, z], 0.016); }
  }
  block(sink, "boards", facing(607.86, 0, 162.24, 180), [-0.46, 0.46], [-10.6, top], [-0.16, 0], { back: true, bottom: false });
  if (sink.far) return;
  tube(sink, "black", [607.42, top + 0.3, 162.16], [608.3, top + 0.3, 162.16], 0.018);
  // Round lights in the ceiling, drawn as eight sides.
  sink.quiet = true;
  for (const z of [162, 165.4, 168.9, 172.2, 175.5]) {
    const ring = (r: number, y: number) => Array.from({ length: 8 }, (_, i) => [607.98 + Math.cos((i * Math.PI) / 4) * r, y, z + Math.sin((i * Math.PI) / 4) * r] as const);
    sink.face("metal", ring(0.12, -7.408), [0, -1, 0]);
    sink.tone = [1.27, 1.12, 0.85];
    sink.face("whitePaint", ring(0.085, -7.414), [0, -1, 0]);
    sink.tone = [1, 1, 1];
  }
  sink.quiet = false;
  const sign = facing(607.25, 0, 165.95, 270);
  block(sink, "panels", sign, [-0.42, 0.42], [-7.17, -6.93], [0, 0.04]);
  lettering(sink, sign, ["COLLEGE OF ENGINEERING", "AND APPLIED SCIENCE"], 0.0055, -6.995, 0.045);
  lettering(sink, facing(608.35, 0, 166.02, 270), ["ENGINEERING", "CENTER", "WEST ENTRANCE"], 0.0068, -8.75, 0.01);
};
/** A bed level with the paving, edged in steel. */
const bed = ([w, e, n, s]: readonly [number, number, number, number]): Part => ({ sink }) => {
  const f = facing((w + e) / 2, bottom, s, 180), half = (e - w) / 2;
  sink.tone = [0.5, 0.36, 0.27];
  sink.face("gravel", [[w, bottom + 0.03, s], [e, bottom + 0.03, s], [e, bottom + 0.03, n], [w, bottom + 0.03, n]], [0, 1, 0]);
  sink.tone = [1, 1, 1];
  if (sink.far) return;
  for (const [u0, u1, w0, w1] of [[-half - 0.02, half + 0.02, 0, 0.02], [-half - 0.02, half + 0.02, n - s - 0.02, n - s], [-half - 0.02, -half, n - s, 0], [half, half + 0.02, n - s, 0]] as const)
    block(sink, "metal", f, [u0, u1], [0, 0.06], [w0, w1], { back: true, bottom: false });
};

const low = (from: Pt, to: Pt, top: number, foot = bottom - 0.8) => wall({ from, to, thick: 0.35, top, foot, finish: "boards", cap: null });
const parapet = floor + 1.1; // photo: -9.45

const doors = glassDoors({ w: 2.7, h: 2.55, deep: 0.1, surround: null, doors: { leaves: 4, leaf: 2.1, upper: [2, 1], finish: "metal" } }) /* photo: two pairs under two lights */;
const lobbyGlass = (w: number, h: number, cols: number) => ribbon({ w, h, cols, deep: 0.08, stone: 0.07, sill: null, fill: { kind: "sash", frame: 0.06, glass: "glassOffice" } });

/** The ground in front of the court, never lower than the gap in its wall. */
const onCourt = (ground: number) => Math.max(ground + OVER_GRASS, floor + 0.02);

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
      // Photo tower2025, laid out along this wall: glass, a pier, the doors between two side lights, a pier, more glass, then stone.
      { on: "w", rows: [
        row(up(-10.12), beside([0, 164.3]), doors),
        ...([[161.35, 1.2, 1], [162.66, 0.46, 1], [166.02, 0.62, 1], [168.7, 3.8, 3], [171.6, 1.3, 1], [173.95, 1.25, 1], [177.1, 1.8, 2]] as const).map(([z, w, cols]) => row(up(-10.1), beside([0, z]), lobbyGlass(w, 2.6, cols))),
        stone(floor, ["w", 608.35, 174.75, 175.95], -10.15, -7.5),
      ] },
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
      { on: 7, rows: [...reframe([pane(floor, ["w", 597.9, 190.5, 196.1], -6.46, -3.5, 5)], champagne), stone(floor, ["w", 597.9, 190.75, 196.3], -11.2, -7.05)], bands: joints(floor, -7.0) },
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
      dish({ at: [620.6, 187.6], y: 0.2, foot: roof, radius: 2.15, faces: 160, tilt: 52 }),
      duct(600.5, 601.7, 192.6, 194.4, roof, -1.5), duct(630.5, 633, 206, 209.5, roof, -1.3), duct(622.5, 624, 200, 203, roof, -1.7), duct(622, 625, 226, 231, 0.55, 1.4), duct(620.9, 625.4, 231, 234, 0.55, 1.5), duct(620, 622, 226, 229, 0.55, 0.95),
      porch,
      leader(180, [598.6, 191], -1.65, 0.8),
      // Aerial 2019: pale paving in front of the hall and north of it, where the survey has only the middles of the walks.
      paved([596.5, 604.3, 148, 159.4], { joint: 0.016 }), paved([596.5, 608.36, 159.4, 168.4], { joint: 0.016 }), paved([607.2, 608.36, 168.4, 178], { joint: 0.016 }),
      // The court: walls, two flights and the landing between them.
      low([court.w + 0.17, court.n], [court.w + 0.17, court.gap[0]], parapet),
      low([court.w + 0.17, court.gap[1]], [court.w + 0.17, court.s], parapet),
      low([court.w, court.gap[1] + 0.17], [602.6, court.gap[1] + 0.17], parapet),
      slab(court.w, 602.45, court.gap[0], court.gap[1], floor + 0.02, 3.6),
      steps({ at: [601.4, court.gap[0]], faces: "n", wide: 2.1, top: floor + 0.02, bottom: landing, landing: 0, tread: 0.33, riser: 0.167, cheeks: null }),
      slab(600.35, 604.9, 198.9, landingEnd, landing, 2.2),
      slab(600.35, 602.45, landingEnd, landingEnd + 0.1, landing, 2.2), // the first flight ends 6 cm short of the landing
      steps({ at: [603.75, landingEnd], faces: "s", wide: 2.2, top: landing, bottom, landing: 0, tread: 0.33, riser: 0.167, cheeks: null }),
      low([602.62, landingEnd], [602.62, court.gap[1]], landing + 0.25),
      low([605.05, 198.9], [605.05, 201.6], landing + 0.95),
      low([600.35, 198.72], [605.2, 198.72], landing + 0.95),
      cheek,
      // The floor of the court reaches every wall, so that no grass shows at the foot of the stairs.
      ...([[605.2, court.e, court.n, court.s], [602.8, 605.2, landingEnd, court.s], [court.w + 0.35, 602.8, court.gap[1] + 0.34, court.s], [court.w + 0.35, 605.2, court.n, 198.55]] as const).map((area) => paved(area, { height: () => bottom, joint: 0.016 })),
      // Photo: shrubs grow behind the wall and against the building. The way over to the east wall stays clear.
      bed([601, 602.7, 207.4, 216.8]), bed([600.45, 605, 197, 198.45]),
      // The ground climbs steeply to the plaza behind the west wall and to the building on the north. Soil covers it, not lawn.
      ...([[600.35, 601, 205.95, court.s], [600.35, court.e, court.n, 197]] as const).map((area) => paved(area, { height: (y) => Math.max(y, bottom) + 0.07, cell: 1, finish: "gravel", tone: [0.5, 0.36, 0.27], step: false })),
      // Photo: red stone chips up to the wall, and a pale walk that leads to the gap.
      ...([[198, 203.9], [206.7, court.s]] as const).map(([n, s]) => paved([590.7, court.w, n, s], { height: onCourt, cell: 1, finish: "gravel", tone: [1.12, 0.64, 0.57] })),
      paved([590.7, court.w, 203.9, 206.7], { height: onCourt, joint: 0.016, tone: [1.1, 1.09, 1.05] }),
      wallRack(court.w, -1, 200.3, 202.7, [202.3]), wallRack(court.w, -1, 207.4, 211, [207.7, 209.3, 209.9]), wallRack(court.w, -1, 212.6, 216.2, [213, 215.9]),
      roundWall,
      railing({ path: seatLine.map((a): [number, number, number] => { const [x, z] = seatAt(a, seat.r + 0.12); return [x, seat.top, z]; }), high: 0.78, gap: 0.14, finish: "black", stops: false }),
    ],
  },
  {
    footprints: [205668774, 205668775],
    // The scan sees the trees over the court and carries the plaza across it. The dig reaches into the
    // building on the east, or a bank of grass would lean on its wall. On the west it must stop short of the plaza.
    grade: (base) => (x, z) => x > court.w + 0.1 && x < court.e + 0.7 && z > court.n - 0.4 && z < court.s + 0.4 ? Math.min(base(x, z), bottom - 0.12) : base(x, z),
  },
);
