import {
  arched, beside, block, blocks, box, columns, even, facing, flat, from, gable, glassDoors, hallSite, lamp, loggia, middle, punched, row, scanned, steps, vent,
  type Band, type Edges, type FaceSpec, type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";

// Sewall Hall, 1934, the oldest and richest of the residence halls. A ring around a west court: four gabled towers with
// triple loggias and dovecote stacks, two central bars between them, low bars to the west and east, and a curved front with
// an arched porch and a stone parapet. The passage under the arch stays open to the court.
// Outline: survey relation/2735662, with the north-east tower's south wall 1.5 m further south, where the scan has it and
// where it matches the other three. Roofs: laser scan, 2020. Windows: photographs SWLL-sewall-cu from above in the south-west and
// SWLL-sewall-pano across the field (both cameras solved, storeys within 0.4 m of each other), and SWLL-sewall of the south-west tower.
// The north side, the east ends and the court walls follow the south side. GUESS.

const floor = -4.2; // scan: the ground along the south front
const up = (y: number) => y - floor;
/** Rose and cream split stone. Panorama in the sun: green 0.76 and blue 0.63 of red, with nearly white stones among them. */
const stone = blocks({
  high: 0.11, long: 0.5, gap: 0.012, rough: 1, vary: 0.15, broken: true, joint: [0.3, 0.215, 0.17],
  mix: [
    { color: [0.46, 0.315, 0.25], share: 5 }, { color: [0.37, 0.215, 0.17], share: 3 }, { color: [0.58, 0.455, 0.36], share: 2.6 },
    { color: [0.28, 0.155, 0.125], share: 1.3 }, { color: [0.68, 0.58, 0.47], share: 1.4 },
  ],
});
/** The steps and the porch floor, large rose slabs. */
const paving = blocks({
  high: 0.6, long: 1.2, gap: 0.01, rough: 0.2, vary: 0.1, joint: [0.24, 0.17, 0.14],
  mix: [{ color: [0.42, 0.27, 0.225], share: 5 }, { color: [0.36, 0.22, 0.185], share: 3 }, { color: [0.47, 0.32, 0.265], share: 2 }],
});
const edges: Edges = { over: 0.4, overRake: 0.3, thick: 0.13, edge: "limestone", gutter: "limestone" };
const frame = { wide: 0.14, out: 0.035 };
const room = punched({ w: 0.95, h: 1.42, deep: 0.15, surround: frame, sash: { lights: [2, 3] } });
const hall = punched({ w: 1.2, h: 1.72, deep: 0.15, surround: frame, sash: { lights: [3, 3] } });

/** The survey's doors. Their leaves are a GUESS. */
const door = (w = 1.5): Opening => glassDoors({ w, h: 2.5, deep: 0.3, surround: { wide: 0.25, out: 0.06 }, doors: { leaves: 2, leaf: 2.15 } });

/** Sills by storey, from the ground floor of the north side up to the towers. */
const y0 = up(-5.75), y1 = up(-2.93), y2 = up(0.25), y3 = up(2.98), y4 = up(5.65), y5 = up(8.5);
const lowBar = { upper: up(-0.17), lower: up(-2.93), under: up(-5.7) };
const along = (points: number[], way: "x" | "z") => beside(...points.map((p) => (way === "x" ? [p, 0] : [0, p]) as Pt));
const rows = (points: number[], way: "x" | "z", sills: number[], put: Opening = room, far = true): Row => ({ at: along(points, way), sill: sills, put, far });
const none: FaceSpec = { on: "all", rows: [] };

const cornice: Band = { y: up(1.62), high: 0.42, out: 0.07 };
const sillCourse = (y: number): Band => ({ y: y - 0.2, high: 0.16, out: 0.05 });

// ---- Towers ----

/** A stack of stone with two round-headed holes on its wide sides. */
const stack = (x: number, z: number): Mass => {
  const top = 14.75, eave = top - 0.42, hole = vent({ w: 0.46, h: 0.66, head: "round", sill: null });
  return from(eave - 0.95, {
    name: "chimney", outline: box(x - 1.1, x + 1.1, z - 0.95, z + 0.95), foot: 6,
    roof: gable({ eave, pitch: 22, along: "e", over: 0.2, overRake: 0.15, thick: 0.12, gutter: null, edge: "limestone" }),
    faces: [{ on: ["n", "s"], rows: [{ at: even(2, 0.3, 0.3), sill: 0, put: hole }] }, { on: ["e", "w"], rows: [{ at: middle(), sill: 0, put: hole, far: false }] }],
  });
};
type Tower = {
  name: string; side: "n" | "s"; end: "w" | "e"; box: [number, number, number, number];
  planes: ScanPlane[]; ridge: number; long: number[];
};
function tower(o: Tower): Mass {
  const court = o.side === "n" ? "s" : "n", inward = o.end === "w" ? "e" : "w", north = o.side === "n";
  const gableRooms = [o.ridge - 2.6, o.ridge + 2.6];
  return {
    name: o.name + " tower", outline: box(...o.box), roof: scanned(o.planes, edges), bands: [sillCourse(y5)],
    faces: [
      none,
      { on: o.side, rows: [rows(o.long, "x", [y5]), rows([o.long[0], o.long[2]], "x", [y4, y3])] },
      { on: court, rows: [rows(o.long, "x", [y5, y4]), rows(o.long, "x", [y3, y2], room, false), rows([o.long[0], o.long[2]], "x", [y1], room, false), row(up(o.end === "w" ? -4.4 : -4.25), beside([o.long[1], 0]), door())] },
      o.end === "w"
        ? {
            on: "w",
            rows: [
              // Photographs: three arches on slim columns, over a limestone sill course.
              row(up(8.6), beside([o.box[0], o.ridge]), loggia({ w: 1.22, h: 2.3, bays: 3, pier: 0.32, head: "round", deep: 1.4, columns: { radius: 0.13 }, surround: { finish: stone, wide: 0.3, out: 0.02, stones: 11 }, sill: null })),
              rows(gableRooms, "z", [y4]),
              rows([o.ridge], "z", [y3]),
            ],
          }
        : { on: "e", rows: [rows([o.ridge - 2.2, o.ridge + 2.2], "z", [y5, y4]), rows([o.ridge], "z", [y3], room, false)] },
      { on: inward, rows: [rows([o.ridge - 0.75, o.ridge + 0.75].map((z) => z + (north ? 2.4 : -2.4)), "z", [y5 + 0.05], punched({ w: 0.9, h: 1.3, deep: 0.15, surround: frame }))] },
    ],
  };
}

// ---- Wings on the north and south sides of the towers ----

function wing(name: string, side: "n" | "s", outline: [number, number, number, number], planes: ScanPlane[]): Mass {
  const [w, e, n, s] = outline, end = side === "n" ? n + 0.05 : s - 0.05, back = side === "n" ? 1 : -1;
  const flank = [end + back * 1.3, end + back * 5.5], face = [w + 3.0, e - 2.75], north = side === "n";
  return {
    name, outline: box(...outline), roof: scanned(planes, edges), bands: [cornice, sillCourse(y3)],
    faces: [
      none,
      { on: side, rows: [rows(face, "x", [y3, y2]), rows(north ? face : [(w + e) / 2 - 1.05], "x", [up(-3.45)], hall, false), ...(north ? [rows(face, "x", [y0], room, false)] : [])] },
      { on: ["e", "w"], rows: [rows(flank, "z", [y3]), rows(flank, "z", [y2], room, false), ...(name === "south-east wing" ? [] : [rows(flank, "z", [y1], room, false)]), ...(north ? [rows(flank, "z", [y0], room, false)] : [])] },
    ],
  };
}

/** Survey: the main door of the south-east wing is in its east side. */
const southEast = (mass: Mass): Mass => ({ ...mass, faces: [...mass.faces!, { ...mass.faces![2], on: "e", rows: [...mass.faces![2].rows!, row(up(-4.2), beside([0, -176.89]), door())] }] });

// ---- Low bars ----

/** Photograph: seven windows with a small loggia and an iron balcony in the middle. `loggiaX` is null where none is seen. */
function bar(name: string, side: "n" | "s", outline: [number, number, number, number], planes: ScanPlane[], windows: number[], loggiaX: number | null, court: number[], end: { on: "e" | "w"; z: number[] } | null): Mass {
  const north = side === "n";
  const balcony = (x: number): Row[] => [
    row(lowBar.upper, beside([x - 1.45, 0], [x + 1.55, 0]), punched({ w: 0.74, h: 1.5, deep: 0.15, surround: null, sash: { lights: [2, 3] } })),
    row(up(-0.75), beside([x, 0]), glassDoors({ w: 1.6, h: 2.1, deep: 0.35, surround: { wide: 0.18, head: 0.1, out: 0.06 }, doors: { leaves: 2, leaf: 2.05 } })),
  ];
  return {
    name, outline: box(...outline), roof: scanned(planes, edges), bands: [sillCourse(lowBar.upper)],
    faces: [
      none,
      { on: side, bands: loggiaX === null ? [sillCourse(lowBar.upper)] : [], rows: [...(loggiaX === null ? [] : balcony(loggiaX)), rows(windows, "x", [lowBar.upper]), rows(loggiaX === null ? windows : [...windows, loggiaX], "x", [lowBar.lower], room, false), ...(north ? [rows(windows, "x", [lowBar.under], room, false)] : [])] },
      { on: north ? "s" : "n", rows: [rows(court, "x", [lowBar.upper]), rows(court, "x", [lowBar.lower], room, false), ...(name === "south-east bar" ? [row(up(-4.3), beside([14.1, 0]), door(1.3))] : [])] },
      ...(end ? [{ on: end.on, rows: [rows(end.z, "z", [lowBar.upper]), rows(end.z, "z", [lowBar.lower], room, false)] }] : []),
    ],
  };
}

// ---- The curved front ----

/** The curve is part of a circle around this point, 16.3 m to the drive and 22.1 m to the court. Angles count south from due east. */
const hub: Pt = [-80.8, -201.5], reach = 22.1;
const turn = (degrees: number, r: number): Pt => [hub[0] + r * Math.cos((degrees * Math.PI) / 180), hub[1] + r * Math.sin((degrees * Math.PI) / 180)];
/** The arch: middle of the front and of the court side, and the survey's axis. */
const axis = -3.8, front = turn(axis, 16.33), back = turn(axis, reach);
const side = (p: Pt, d: number, along = 0): Pt => {
  const a = (axis * Math.PI) / 180;
  return [p[0] - Math.sin(a) * d + Math.cos(a) * along, p[1] + Math.cos(a) * d + Math.sin(a) * along];
};
const half = 1.5, spring = -0.35, porchDeep = 1.75;
/** Corners along the drive and along the court, from north to south. Survey, but for the two beside the arch. */
const drive: Pt[] = [[-70.84, -214.67], [-68.02, -211.65], [-65.57, -207.44], side(front, -half), side(front, half), [-64.92, -197.63], [-66.31, -192.57], [-70.66, -188.46]];
const yard: Pt[] = [turn(-53, reach), turn(-38.5, reach), turn(-21.3, reach), side(back, -half), side(back, half), turn(13.7, reach), turn(32, reach), turn(52, reach)];
/** A roof plane through a wall, falling out over it. */
const over = (a: Pt, b: Pt, y: number, slope: number): ScanPlane => {
  // The wall runs clockwise, so its outside is on the left.
  const nx = b[1] - a[1], nz = a[0] - b[0];
  return [a[0], y, a[1], slope, ((Math.atan2(nx, -nz) * 180) / Math.PI + 360) % 360];
};
/**
 * Roof planes of the two corners. Scan: the ridge of the low bar runs on to the west end at 3.7 and the curve meets it there.
 * The south corner stands under trees on its court side and mirrors the north one.
 */
const northPlanes: ScanPlane[] = [[0, 2.89, -219.14, 21, 0], [0, 3.0, -215.25, 22.3, 180], [-69.1, 2.9, 0, 20.4, 270]];
const southPlanes: ScanPlane[] = [[0, 2.9, -183.76, 21, 180], [0, 3.0, -187.75, 22.3, 0], [-69, 2.85, 0, 20.4, 270]];
const curvePlanes = (i: number): ScanPlane[] => [over(drive[i + 1], drive[i], 2.15, 17), over(yard[i], yard[i + 1], 2.65, 22)];
const curveEdges: Edges = { ...edges, overRake: 0 };
const curved: Mass[] = drive.slice(1).map((south, i): Mass => {
  const north = drive[i], outline: Pt[] = [north, yard[i], yard[i + 1], south], porch = i >= 2 && i <= 4, arch = i === 3;
  return {
    name: "curved front " + i, outline, foot: porch ? spring : undefined, bands: porch ? [] : [sillCourse(lowBar.upper)],
    soffit: porch && !arch ? "limestone" : undefined,
    // Scan: 17 degrees up from the drive at 2.15, a ridge at 3.4, and 22 degrees down to the court at 2.65.
    roof: scanned([...curvePlanes(i), ...(i === 0 ? [northPlanes[2]] : i === 6 ? [southPlanes[2]] : [])], curveEdges),
    faces: [
      none,
      arch
        ? { on: 3, rows: [row(up(spring), middle(), arched({ w: 2.5, h: 1.25, fill: { kind: "void" }, deep: 0.3, sill: null, surround: { wide: 0.28, out: 0.05, foot: false } }))] }
        : porch
          ? { on: 3, rows: [] }
          : { on: 3, rows: [row(lowBar.upper, middle(), room), { ...row(lowBar.lower, middle(), room) }] },
      arch
        ? { on: 1, rows: [row(up(spring), middle(), arched({ w: 2.5, h: 1.25, fill: { kind: "void" }, deep: 0.3, sill: null, surround: { wide: 0.28, out: 0.05 } }))] } // GUESS
        : { on: 1, rows: i === 0 || i === 6 ? [] : [row(lowBar.upper, middle(-1.4, 1.4), room)] },
    ],
  };
});
/** The rooms behind the porch, on both sides of the passage. */
const porchBack: Mass[] = [2, 4].map((i): Mass => {
  const inward = (p: Pt, q: Pt): Pt => { const long = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * porchDeep) / long, p[1] + ((q[1] - p[1]) * porchDeep) / long]; };
  return {
    name: "porch wall", outline: [inward(drive[i], yard[i]), yard[i], yard[i + 1], inward(drive[i + 1], yard[i + 1])], roof: flat({ y: 0 }),
    faces: [none, { on: 3, rows: [{ ...row(up(-3.1), middle(), punched({ w: 1.2, h: 1.9, deep: 0.15, surround: frame, sash: { lights: [3, 4] } })), far: false }] }, { on: 1, rows: [row(lowBar.lower, middle(-1.4, 1.4), room)] }],
  };
});
/** The barrel vault and walls of the passage, the entablatures over the columns, and the parapet with its round shield. */
const porch: Part = ({ sink, ground }) => {
  const long = Math.hypot(back[0] - front[0], back[1] - front[1]), r = 1.25, count = sink.far ? 2 : 12;
  const at = (d: number, along: number, y: number): [number, number, number] => { const [x, z] = side(front, d, along); return [x, y, z]; };
  const mid = at(0, long / 2, 0);
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * i) / count, b = (Math.PI * (i + 1)) / count, c = (a + b) / 2, down = at(-Math.cos(c), long / 2, 0);
    sink.face("limestone", [at(r * Math.cos(a), 0, spring + r * Math.sin(a)), at(r * Math.cos(b), 0, spring + r * Math.sin(b)), at(r * Math.cos(b), long, spring + r * Math.sin(b)), at(r * Math.cos(a), long, spring + r * Math.sin(a))], [down[0] - mid[0], -Math.sin(c), down[2] - mid[2]]);
  }
  for (const s of [-1, 1]) sink.face("limestone", [at(s * r, 0, spring), at(s * half, 0, spring), at(s * half, long, spring), at(s * r, long, spring)], [0, -1, 0]);
  // Photograph: pairs of plain columns carry a limestone beam on each side of the arch.
  for (const [i, inner] of [[2, 1], [4, -1]] as const) {
    const [p, q] = [drive[i], drive[i + 1]], width = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const f = facing((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, (Math.atan2(p[1] - q[1], p[0] - q[0]) * 180) / Math.PI);
    block(sink, "limestone", f, [-width / 2, width / 2 + 0.22], [spring - 0.75, spring - 0.12], [-0.55, 0.05], { back: true });
    block(sink, "limestone", f, [-width / 2, width / 2 + 0.3], [spring - 0.12, spring + 0.06], [-0.6, 0.16], { back: true });
    // The pilaster at the outer end.
    const u = -inner * (width / 2 - 0.25) , foot = ground(f.at(u, 0, 0)[0], f.at(u, 0, 0)[2]) - 0.3;
    block(sink, "limestone", f, [Math.min(u - 0.25, u + 0.25), Math.max(u - 0.25, u + 0.25)], [foot, spring - 0.75], [-0.5, 0.03], { back: true });
  }
  // Scan: the parapet's top at 5.05 over the ridge, its north end at z -209.7, and the shield up to 6.05 at z -201.
  // Photograph: two panels of rose stone in limestone frames on each side of the shield.
  const angles = sink.far ? [-23.5, -2.6, 2.6, 23.5] : [-23.5, -13.2, -2.6, 2.6, 13.2, 23.5], radius = 20.4;
  for (let i = 1; i < angles.length; i++) {
    const a = turn(angles[i - 1], radius), b = turn(angles[i], radius), wide = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, panel = i !== angles.length / 2;
    const f = facing((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, 270 + (angles[i - 1] + angles[i]) / 2);
    block(sink, "limestone", f, [-wide, wide], [2.9, 3.6], [-0.62, 0.62], { back: true, top: true });
    block(sink, panel ? stone : "limestone", f, [-wide, wide], [3.6, 4.85], [-0.45, panel ? 0.45 : 0.6], { back: true, top: false });
    block(sink, "limestone", f, [-wide - 0.03, wide + 0.03], [4.85, 5.05], [-0.62, 0.62], { back: true, bottom: true });
    if (!sink.far && panel) for (const u of [-wide, wide]) block(sink, "limestone", f, [u - 0.24, u + 0.24], [3.6, 4.85], [-0.55, 0.55], { back: true, top: false });
  }
  const shield = facing(-60.4, 0, -201, 270), sides = sink.far ? 6 : 20, disc = (k: number, w: number, size = 1.05) => shield.at(Math.cos((k / sides) * Math.PI * 2) * size, 5.0 + Math.sin((k / sides) * Math.PI * 2) * size, w);
  for (const w of [-0.68, 0.68]) sink.face("limestone", Array.from({ length: sides }, (_, k) => disc(k, w)), [shield.nx * Math.sign(w), 0, shield.nz * Math.sign(w)]);
  for (let k = 0; k < sides; k++) { const a = ((k + 0.5) / sides) * Math.PI * 2; sink.face("limestone", [disc(k, -0.68), disc(k + 1, -0.68), disc(k + 1, 0.68), disc(k, 0.68)], [0, Math.sin(a), 0].map((v, j) => (j === 1 ? v : j === 0 ? Math.cos(a) * shield.right[0] : Math.cos(a) * shield.right[2])) as [number, number, number]); }
  if (!sink.far) for (let k = 0; k < sides; k++) sink.face("buff", [disc(k, 0.69, 0.8), disc(k + 1, 0.69, 0.8), disc(k + 1, 0.74, 0.62), disc(k, 0.74, 0.62)], [shield.nx, 0, shield.nz]);
};
/**
 * The porch floor and the curved steps down to the drive. Scan: from -4.35 at 15.7 m from the hub to -5.1 at 13.4 m, between
 * blocks at -4.15. Photograph: five risers of rose stone along the whole porch, and a pale cap on the block at the south end.
 */
const porchSteps: Part = ({ sink, ground, low, step }) => {
  const ends = [-17.2, 15.6] as const, top = -4.22, landing = 15.35, tread = 0.5, count = 5, parts = sink.far ? 3 : 10;
  const foot = turn(axis, landing - (count - 1) * tread - 0.3), bottom = ground(foot[0], foot[1]), rise = (top - bottom) / count;
  const at = (a: number, r: number, y: number): [number, number, number] => { const [x, z] = turn(a, r); return [x, y, z]; };
  const angle = (i: number) => ends[0] + ((ends[1] - ends[0]) * i) / parts;
  for (let i = 0; i < parts; i++) {
    const a = angle(i), b = angle(i + 1), mid = turn((a + b) / 2, 1), out: [number, number, number] = [hub[0] - mid[0], 0, hub[1] - mid[1]];
    sink.face(paving, [at(a, landing, top), at(b, landing, top), at(b, 18.3, top), at(a, 18.3, top)], [0, 1, 0]);
    if (sink.far) { sink.face(paving, [at(a, landing, top), at(b, landing, top), at(b, landing - count * tread, bottom - 0.1), at(a, landing - count * tread, bottom - 0.1)], [0, 1, 0]); continue; }
    for (let k = 0; k < count; k++) {
      const r = landing - k * tread, y = top - k * rise;
      sink.face(paving, [at(a, r, y), at(b, r, y), at(b, r, k === count - 1 ? y - rise - 0.35 : y - rise), at(a, r, k === count - 1 ? y - rise - 0.35 : y - rise)], out);
      if (k < count - 1) sink.face(paving, [at(a, r, y - rise), at(b, r, y - rise), at(b, r - tread, y - rise), at(a, r - tread, y - rise)], [0, 1, 0]);
    }
  }
  const arc = (r: number) => Array.from({ length: 6 }, (_, i): Pt => turn(ends[0] + ((ends[1] - ends[0]) * i) / 5, r)), last = landing - (count - 1) * tread;
  step([...arc(last), ...arc(18.3).reverse()], (x, z) => { const r = Math.hypot(x - hub[0], z - hub[1]); return r >= landing ? top : Math.max(bottom, top - (rise * (landing - r)) / tread); });
  for (const [k, e] of ends.entries()) {
    const s = k ? 1 : -1, near = turn(e, last - 0.1), far = turn(e, 16.1), mid: Pt = [(near[0] + far[0]) / 2, (near[1] + far[1]) / 2], long = Math.hypot(near[0] - far[0], near[1] - far[1]) / 2;
    const f = facing(mid[0], 0, mid[1], (s > 0 ? 180 : 0) + e);
    block(sink, stone, f, [-long, long], [Math.min(bottom, ground(mid[0], mid[1])) - 0.4, -4.17], [0, 0.5], { back: true, top: sink.far });
    if (!sink.far) block(sink, "limestone", f, [-long - 0.03, long + 0.03], [-4.17, -4.07], [-0.03, 0.53], { back: true });
    low([[-long, 0], [long, 0], [long, 0.5], [-long, 0.5]].map(([u, w]): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]]));
  }
};
/** Two columns on each side of the arch, and the feet of the walls around the porch. */
const posts: Pt[] = [side(front, -2.5, 0.25), side(front, -1.62, 0.22), side(front, 1.62, 0.22), side(front, 2.5, 0.25)];

// ---- Small things ----

/** Photograph: thin limestone strips in pairs between the windows of the central bar. */
const strips = (z: number, faces: "n" | "s"): Part => ({ sink }) => {
  const f = facing(0, 0, z, faces === "n" ? 0 : 180), s = faces === "n" ? -1 : 1;
  for (const x of [-28.52, -24.78, -21.05, -17.35]) for (const d of [-0.45, 0.45]) block(sink, "limestone", f, [s * (x + d) - 0.16, s * (x + d) + 0.16], [2.2, 7.5], [0, 0.07], sink.far ? { left: false, right: false, top: false, bottom: false } : {});
};
/** Iron balcony on two stone brackets, in front of a small loggia. */
const balcony = (x: number, z: number, faces: "n" | "s"): Part => ({ sink }) => {
  const f = facing(x, 0, z, faces === "n" ? 0 : 180);
  block(sink, "limestone", f, [-1.35, 1.35], [-0.95, -0.75], [0, 0.85]);
  if (sink.far) return;
  for (const u of [-1.05, 1.05]) block(sink, "limestone", f, [u - 0.12, u + 0.12], [-1.4, -0.95], [0, 0.6]);
  for (const v of [-0.68, 0.18]) { block(sink, "black", f, [-1.33, 1.33], [v, v + 0.05], [0.77, 0.82], { back: true }); for (const u of [-1.31, 1.31]) block(sink, "black", f, [u - 0.02, u + 0.02], [v, v + 0.05], [0, 0.8], { back: true }); }
  for (let i = 0; i <= 14; i++) { const u = -1.31 + (2.62 * i) / 14; block(sink, "black", f, [u - 0.012, u + 0.012], [-0.68, 0.2], [0.78, 0.805], { back: true, top: false, bottom: false }); }
};
/** Scan: a flat stone hood 3.8 m over each side door in the courts. */
const hood = (x0: number, x1: number, z0: number, z1: number): Mass => ({ name: "door hood", outline: box(x0, x1, z0, z1), foot: -0.85, soffit: "limestone", walls: "limestone", roof: flat({ y: -0.5, parapet: 0.08, coping: "limestone" }), faces: [none] });
/** Scan: a small gabled bay on the court side of each tower, up to 8.5. */
const bay = (x0: number, x1: number, z0: number, z1: number, faces: "n" | "s"): Mass => ({
  name: "court bay", outline: box(x0, x1, z0, z1), roof: gable({ eave: 7.6, pitch: 21, along: "n", ...edges, overRake: 0.2 }),
  faces: [none, { on: faces, rows: [row([y2, y3, y4], middle(), room), { ...row(y1, middle(), room), far: false }] }],
});
/** Scan: a block beside each east tower, one storey over the central bar. Photograph: two windows in its west gable. */
const stair = (x0: number, z0: number, z1: number, planes: ScanPlane[], ridge: number, court: "n" | "s"): Mass => ({
  name: "stair block", outline: box(x0, -12.1, z0, z1), roof: scanned(planes, edges),
  faces: [none, { on: "w", rows: [rows([ridge - 0.62, ridge + 0.62], "z", [up(10.2)], punched({ w: 0.8, h: 1.05, deep: 0.15, surround: { wide: 0.1, out: 0.03 } }))] }, { on: court, rows: [rows([(x0 - 12.3) / 2], "x", [y2, y3, y4, y5])] }],
});

const centreX = [-30.4, -26.65, -22.9, -19.2, -15.5];
const central = (side: "n" | "s", outline: [number, number, number, number], planes: ScanPlane[]): Mass => {
  const north = side === "n";
  return {
    name: side + " centre", outline: box(...outline), roof: scanned(planes, edges), bands: [{ y: up(2.18), high: 0.2, out: 0.06 }],
    faces: [
      none,
      { on: side, rows: [rows(centreX, "x", [y4, y3]), rows(centreX, "x", [y2], room, !north), rows(centreX, "x", [y1], room, false), ...(north ? [rows(centreX, "x", [y0], room, false)] : [])] },
      { on: north ? "s" : "n", rows: [rows([-29.6, -25.5, -22.7, -19.9], "x", [y4]), rows([-29.6, -25.5, -22.7, -19.9], "x", [y3], room, false)] },
    ],
  };
};

export const sewall = hallSite(
  {
    name: "Sewall Hall",
    floor,
    walls: stone,
    masses: [
      tower({ name: "north-west", side: "n", end: "w", box: [-43.45, -32.3, -220.65, -209], planes: [[0, 11.65, -217.01, 21.9, 0], [0, 11.54, -211.79, 22.3, 180]], ridge: -214.4, long: [-40.6, -37.7, -34.85] }),
      tower({ name: "south-west", side: "s", end: "w", box: [-43.45, -32.3, -193.76, -182.2], planes: [[0, 11.62, -185.56, 22.3, 180], [0, 11.51, -190.84, 21.9, 0]], ridge: -188.05, long: [-40.8, -37.8, -34.85] }),
      tower({ name: "north-east", side: "n", end: "e", box: [-12.3, -2.35, -220.65, -209], planes: [[0, 11.58, -217.42, 22.2, 0], [0, 11.58, -212.07, 22, 180]], ridge: -214.75, long: [-4.1, -7.1, -10.1] }),
      tower({ name: "south-east", side: "s", end: "e", box: [-12.3, -2.35, -193.87, -182.2], planes: [[0, 11.51, -185.43, 22.2, 180], [0, 11.66, -190.65, 22.1, 0]], ridge: -188.0, long: [-4.1, -7.1, -10.1] }),
      stack(-33.4, -218.15), stack(-33.4, -184.1), stack(-11.2, -218.15), stack(-11.2, -184.2),
      central("n", [-32.4, -12.1, -220.65, -208.89], [[0, 8.98, -217.64, 22.3, 0], [0, 8.89, -211.41, 22.4, 180]]),
      central("s", [-32.4, -12.1, -193.8, -182.2], [[0, 8.93, -185.08, 22.6, 180], [0, 8.95, -191.21, 22, 0]]),
      stair(-16.1, -214.4, -208.7, [[0, 11.7, -210.74, 22.2, 180], [0, 12.0, -213.75, 22, 0]], -212.1, "s"),
      stair(-16.15, -193.95, -187.9, [[0, 11.81, -191.9, 21.7, 0], [0, 12.05, -188.7, 22, 180]], -190.2, "n"),
      bay(-36.1, -31.9, -210, -207.4, "s"), bay(-12.95, -8.75, -210, -207.15, "s"),
      bay(-35.95, -31.75, -193, -195.2, "n"), bay(-12.5, -8.3, -193, -195.3, "n"),
      hood(-38.9, -36.2, -209.2, -207.6), hood(-38.9, -36.2, -193.6, -195.1), hood(-7.6, -4.9, -209.2, -207.6), hood(-8.4, -5.0, -193.7, -194.9),
      wing("north-west wing", "n", [-43.54, -33.47, -228.75, -219], [[-35.62, 5.91, 0, 21.7, 90], [-41.61, 5.69, 0, 22.3, 270], [0, 5.62, -227.27, 22.1, 0]]),
      wing("north-east wing", "n", [-12.45, -2.95, -228.9, -219], [[-10.88, 5.78, 0, 21.8, 270], [-5.02, 5.85, 0, 22, 90], [0, 5.78, -227.03, 21.6, 0]]),
      wing("south-west wing", "s", [-42.95, -33.24, -183.5, -173.85], [[-35.32, 5.81, 0, 21.5, 90], [-40.95, 5.8, 0, 22.3, 270], [0, 5.51, -175.28, 21.5, 180]]),
      southEast(wing("south-east wing", "s", [-12.25, -2.55, -183.5, -174.2], [[-4.64, 5.78, 0, 21.9, 90], [-10.76, 5.72, 0, 21.9, 270], [0, 5.59, -175.43, 22.1, 180]])),
      bar("north-west bar", "n", [-62.8, -43, -224, -213.45], [[0, 3.33, -221.1, 22, 0], [0, 3.25, -216.01, 22.6, 180], [-60.4, 3.15, 0, 20.6, 270]], [-46.65, -51.1, -55.6, -60.1], null, [-46, -50, -54, -58], null),
      bar("south-west bar", "s", [-62.4, -42.8, -188.95, -178.95], [[0, 3.26, -181.23, 22.4, 180], [0, 3.47, -185.94, 22.3, 0], [-60.52, 3.06, 0, 20.6, 270]], [-46.65, -55.6, -60.1], -51.1, [-46, -50, -54, -58], null),
      bar("north-east bar", "n", [-3.1, 16.75, -224.1, -214], [[0, 3.31, -221.55, 22.4, 0], [0, 3.16, -215.9, 22.5, 180], [15.1, 2.75, 0, 21.5, 90]], [1.05, 5.5, 10, 14.5], null, [1.5, 5.6, 9.7, 13.8], { on: "e", z: [-221.8, -216.4] }),
      bar("south-east bar", "s", [-3.1, 17, -189.33, -179.1], [[0, 3.19, -181.3, 22.1, 180], [0, 3.47, -186.31, 22.1, 0], [15.44, 2.75, 0, 21.5, 90]], [1.05, 10, 14.5], 5.5, [1.5, 5.6, 9.7], { on: "e", z: [-186.9, -181.6] }),
      ...curved,
      ...porchBack,
      {
        name: "north corner", outline: [[-71, -221.2], [-62.75, -221.2], [-62.75, -213.45], [-69.7, -213.45], drive[0]], roof: scanned([...northPlanes, curvePlanes(0)[0]], edges), bands: [sillCourse(lowBar.upper)],
        faces: [none, { on: 0, rows: [rows([-68.9, -65.2], "x", [lowBar.upper, lowBar.lower])] }, { on: 4, rows: [rows([-217.9], "z", [lowBar.upper, lowBar.lower])] }],
      },
      {
        name: "south corner", outline: [drive[7], [-70.1, -188.95], [-62.4, -188.95], [-62.4, -181.7], [-70.77, -181.7]], roof: scanned([...southPlanes, curvePlanes(6)[0]], edges), bands: [sillCourse(lowBar.upper)],
        faces: [none, { on: 3, rows: [rows([-68.6, -64.9], "x", [lowBar.upper, lowBar.lower])] }, { on: 4, rows: [rows([-185.1], "z", [lowBar.upper, lowBar.lower])] }],
      },
      {
        // Scan: a flat roof at 2.42 between the two centres.
        name: "entrance lounge", outline: box(-27.8, -17.52, -209.2, -193.5), roof: flat({ y: 2.35, parapet: 0.3, coping: "limestone" }),
        faces: [
          none,
          { on: "w", rows: [row(up(-3.95), beside([0, -202.27]), glassDoors({ w: 1.9, h: 3.5, head: "round", deep: 0.35, surround: { wide: 0.32, out: 0.06, stones: 13 }, doors: { leaves: 2, leaf: 2.2 } })), rows([-206.4, -198.1], "z", [up(-3.3)], punched({ w: 1.7, h: 2.6, surround: { wide: 0.18 }, sash: { lights: [4, 5], hung: false } }))] },
          { on: "e", rows: [rows([-206, -201.4, -196.8], "z", [up(-3.3)], punched({ w: 1.7, h: 2.6, surround: { wide: 0.18 }, sash: { lights: [4, 5], hung: false } }), false)] },
        ],
      },
    ],
    parts: [
      porch, porchSteps,
      columns({ at: posts, radius: 0.24, foot: -4.55, top: spring - 0.75, solid: true }),
      strips(-182.2, "s"), strips(-220.65, "n"),
      balcony(5.5, -179.1, "s"), balcony(-51.1, -178.95, "s"),
      ...([-1.95, 1.95] as const).map((d) => { const [x, z] = side(front, d, porchDeep + 0.02); return lamp({ at: [x, z], style: "wall", faces: 270 + axis, y: -2.3 }); }),
      steps({ at: [-27.8, -202.27], faces: "w", wide: 2.8, top: -3.95, landing: 1.4, cheeks: null, rails: null }),
    ],
  },
  {
    // The survey's ring, cut open along the west passage so that the walker and the camera reach the court. The porch is hollow.
    rings: [
      ([
        [-64.74, -204.4], [-62.9, -204.35], [-63.85, -206.95], [-65.75, -207.6], [-68.02, -211.65], [-70.84, -214.67], [-71.01, -221.18], [-62.74, -220.93], [-62.8, -223.88], [-43.54, -224.05], [-43.51, -228.76], [-33.47, -228.74], [-33.53, -220.67],
        [-22.23, -220.65], [-12.36, -220.64], [-12.55, -228.88], [-3.04, -228.9], [-2.84, -224.16], [16.62, -224.06], [16.85, -214.05], [-2.47, -213.9], [-2.3, -209], [-17.53, -208.89], [-17.49, -193.83], [-9.14, -193.86], [-2.23, -193.87],
        [-2.13, -189.36], [14.52, -189.3], [16.89, -189.29], [17.09, -179.2], [8.78, -179.13], [-2.6, -179.04], [-2.56, -176.89], [-2.54, -174.22], [-3.76, -174.21], [-12.1, -174.18], [-12.39, -182.17], [-33.24, -182.21], [-33.24, -173.92], [-42.91, -173.79],
        [-42.99, -178.89], [-62.4, -178.98], [-62.4, -181.63], [-70.77, -181.82], [-70.66, -188.46], [-66.31, -192.57], [-65.13, -197.4], [-63.2, -197.9], [-62.75, -200.75], [-64.47, -200.77],
        [-58.86, -200.27], [-59.04, -197.46], [-59.89, -192.91], [-62.32, -189.2], [-43.55, -188.95], [-43.37, -193.76], [-37.59, -193.76], [-27.89, -193.76], [-27.83, -202.27], [-27.77, -208.79], [-37.71, -208.99], [-43.46, -209.11], [-43.66, -213.52],
        [-62.65, -213.35], [-60.33, -208.45], [-59.38, -205.85], [-59.1, -204.22],
      ] as const).map(([x, z]) => ({ x, z })),
    ],
  },
);
