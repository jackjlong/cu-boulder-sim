import {
  arched, beside, block, blocks, box, even, flat, glassDoors, hallSite, middle, paired, punched, row, scanned, serviceDoor, steps, turnedShaft, vents, wall,
  type Band, type Mass, type Opening, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { battlement, buttress, drum, own, pointed, ribs, ring, lantern, standing, thin, distant } from "./parts/quad.ts";

// Macky Auditorium, 1909 to 1922. Coursed rose sandstone with pale stone trim and white painted windows and doors, two square towers with an eight-sided turret each.
// Positions and heights: laser scan, 2020, half a metre between points. The survey outline sits about 0.8 m north-west of it.
// South front: a Commons photograph of 2020 (mk60), camera solved, good to 0.2 m. East wing: MCKY-macky-front, good to 0.5 m.
// West side: MCKY-macky-west, good to 0.5 m.
// Gables: the points of the scan on all six, with mk60 and MCKY-macky-coloured for the edges of the merlons, good to 0.3 m.
//   https://commons.wikimedia.org/wiki/File:Macky_Auditorium_at_The_CU-Boulder.jpg (mk60, 2020)
//   https://commons.wikimedia.org/wiki/File:Mackey_Auditorium_-_Colorado.jpg (MCKY-macky-coloured)
//   https://commons.wikimedia.org/wiki/File:Macky_Auditorium_CU-Boulder.jpg (MCKY-macky-front, 2020: south end of the east wing)
//   https://commons.wikimedia.org/wiki/File:Macky_Auditorium_West_side.JPG (MCKY-macky-west, 2013: north end of the west wing)
// Guesses: the east side of the hall repeats the west side, the west wing repeats the east wing, and the north end has no string course.
// The far ends of the wing battlements stop at the walls drawn here, up to 1 m past the last point of the scan.

const floor = 2.55; // scan: ground at the front doors 2.4 to 2.5
const up = (y: number) => y - floor;
// Rock-faced courses. Colour: two photographs in the sun, where green is 0.66 and blue 0.52 of red.
const stone = blocks({
  high: 0.17, long: 0.62, broken: true, gap: 0.01, rough: 1.25, vary: 0.12, joint: [0.33, 0.215, 0.165],
  mix: [{ color: [0.475, 0.3, 0.225], share: 5 }, { color: [0.52, 0.335, 0.25], share: 3 }, { color: [0.415, 0.25, 0.19], share: 2 }, { color: [0.55, 0.39, 0.29], share: 1 }],
});
const trim = "limestone", white = "whitePaint";
const mid = -161.9; // between the towers

const quoined = { finish: trim, wide: 0.34, out: 0.03 } as const;
const sash = { kind: "sash", finish: white, frame: 0.07, bar: 0.04 } as const;
const bars = { stone: 0.12, stoneFinish: white } as const;
const tudor = { head: "segment" as const };

// Front openings.
const door = (w: number): Opening => glassDoors({ w, h: 3.85, ...tudor, rise: 1.5, deep: 0.55, surround: { finish: trim, wide: 0.42, out: 0.06, stones: 13 }, doors: { leaves: 4, style: "flush", leaf: 2.45, finish: white } });
const great = arched({ w: 6.75, h: 7.9, ...tudor, rise: 1.75, deep: 0.4, cols: 1, rows: [2.8, 1.2, 3.9], cross: 0.16, ...bars, surround: { ...quoined, wide: 0.42 }, sill: { finish: trim, high: 0.22, out: 0.1 }, fill: { ...sash, lights: [1, 2] } });
const lancet = arched({ w: 1.15, h: 6.2, head: "point", rise: 1.15, deep: 0.4, rows: [2.8, 1.2, 2.2], cross: 0.16, ...bars, surround: { ...quoined, wide: 0.4 }, sill: { finish: trim, high: 0.22, out: 0.1 }, fill: { ...sash, lights: [1, 2] } });
const towerTall = arched({ w: 3.95, h: 6.2, head: "point", rise: 1.95, deep: 0.4, cols: 1, rows: [2.55, 3.65], cross: 0.12, ...bars, surround: { ...quoined, wide: 0.42 }, sill: { finish: trim, high: 0.22, out: 0.1 }, fill: { ...sash, lights: [1, 2] } });
const towerHigh = paired({ w: 3.9, h: 3.85, cols: 4, rows: [2.2, 1.65], cross: 0.12, ...bars, deep: 0.3, surround: { ...quoined, wide: 0.24, head: 0.28 }, sill: { finish: trim, high: 0.18, out: 0.08 }, fill: { ...sash, lights: [1, 1] } });
const slit = punched({ w: 0.42, h: 1.75, deep: 0.25, surround: { finish: trim, wide: 0.24, head: 0.26, foot: true, out: 0.03 }, sill: null, fill: { ...sash, lights: [1, 2], frame: 0.04 } });

// Sides and wings.
const tallSide = arched({ w: 1.75, h: 7.6, head: "point", rise: 1.05, deep: 0.45, cols: 2, rows: [2.2, 2.1, 3.3], cross: 0.1, ...bars, surround: { ...quoined, wide: 0.42 }, sill: { finish: trim, high: 0.25, out: 0.1 }, fill: { ...sash, lights: [1, 2] } });
const highSide = arched({ w: 1.75, h: 2.2, head: "point", rise: 1.0, deep: 0.4, cols: 2, ...bars, surround: { ...quoined, wide: 0.42 }, sill: { finish: trim, high: 0.2, out: 0.08 }, fill: { ...sash, lights: [1, 2] } });
const little = punched({ w: 0.72, h: 1.0, deep: 0.28, surround: { finish: trim, wide: 0.22, head: 0.26, foot: true, out: 0.03 }, sill: null, fill: { ...sash, lights: [2, 3], bar: 0.02 } });
const sideDoor = serviceDoor({ w: 1.15, h: 2.45, head: "segment", rise: 0.35, deep: 0.4, surround: { finish: trim, wide: 0.4, head: 0.45, out: 0.04 }, doors: { finish: white } });
const wingArch = arched({ w: 3.1, h: 3.75, ...tudor, rise: 1.25, deep: 0.35, cols: 3, rows: [2.1, 1.65], cross: 0.12, ...bars, surround: { ...quoined, wide: 0.36 }, sill: { finish: trim, high: 0.2, out: 0.08 }, fill: { ...sash, lights: [1, 2] } });
const wingSmall = arched({ w: 2.2, h: 2.75, ...tudor, rise: 0.85, deep: 0.35, cols: 3, ...bars, surround: { ...quoined, wide: 0.36 }, sill: { finish: trim, high: 0.2, out: 0.08 }, fill: { ...sash, lights: [1, 3] } });
const wingLow = paired({ w: 2.15, h: 2.95, cols: 2, rows: [2.0, 0.95], cross: 0.16, stone: 0.16, stoneFinish: trim, deep: 0.3, surround: { ...quoined, wide: 0.26, head: 0.24 }, sill: { finish: trim, high: 0.18, out: 0.06 }, fill: { ...sash, hung: true, lights: [1, 1] } });
const flatPair = paired({ w: 2.1, h: 1.5, cols: 2, stone: 0.3, stoneFinish: trim, deep: 0.25, surround: { ...quoined, wide: 0.2, foot: true }, fill: { ...sash, hung: true, lights: [1, 1] } });

const course = (y: number, high = 0.2, out = 0.09): Band => ({ y: up(y), high, out, finish: trim });

// The hall. Scan: eave 16.75 inside a wall that stands at 18.2, ridge 23.5, 26.4 degrees. Buttresses every 5.02 m.
const [hallW, hallE, hallN, hallS] = [-177.0, -147.35, -178.7, -122.9];
const piers = [-173.25, -168.25, -163.2, -158.15, -153.1, -148.1, -143.05, -138.0];
const bays = piers.map((z, i) => (i ? (z + piers[i - 1]) / 2 : z - 2.35)).concat(-135.5);
const sideRows = (x: number): Row[] => {
  const on = (list: number[], d: number[]) => beside(...list.flatMap((z) => d.map((e): Pt => [x, z + e])));
  return [
    thin(row(up(6.9), on([bays[3], bays[4], bays[5], bays[6]], [0]), tallSide)),
    thin(row(up(13.0), on([bays[0], bays[1], bays[2], bays[7]], [0]), highSide)),
    thin(row(up(4.8), on([bays[0], bays[1], bays[2]], [-0.85, 0.85]), little)),
    thin(row(up(1.65), on([bays[0], bays[1], bays[2]], [-0.85, 0.85]), little)),
    thin(row(up(0.45), on([bays[3], bays[4], bays[5]], [0]), sideDoor)),
  ];
};
const walls: Mass[] = [
  {
    name: "hall", outline: box(-175.6, -148.7, hallN, hallS),
    roof: scanned([[-157.01, 21.04, -150.71, 26.4, 90], [-168.33, 20.93, -150.6, 26.4, 270]], { cover: "tile", over: 0.02, overRake: 0, thick: 0.1, gutter: null }),
    faces: [
      { on: "s", rows: [row(up(9.1), beside([mid, hallS]), great), row(up(9.1), beside([mid - 8.0, hallS], [mid + 8.0, hallS]), lancet)] },
      { on: "n", rows: [thin(row(up(6.9), middle(-7, 0, 7), tallSide))], bands: [course(8.0), course(3.2)] },
    ],
  },
  ...([[hallW, -175.4, "w"], [-148.95, hallE, "e"]] as const).map(([west, east, way]): Mass => ({
    name: way + " wall", outline: box(west, east, hallN, -127), roof: flat({ y: 17.55, parapet: 0 }),
    bands: [course(7.95, 0.2), course(3.3, 0.24), course(17.35, 0.16)],
    faces: [{ on: way, rows: sideRows(way === "w" ? west : east), bands: [course(7.95, 0.2), course(3.3, 0.24), course(17.35, 0.16)] }],
  })),
  // Scan: 25.1 on the stage loft and 27.8 on a round roof fan.
  { name: "loft", outline: box(-163.9, -160.0, hallN + 0.12, -173.2), foot: 18, roof: flat({ y: 25.0, parapet: 0.2, coping: trim }) },
];

// Towers. Scan: roof 25.9, battlements 26.7 to 27.5, corner piers 27.8.
const [towerN, towerS] = [-129.0, -118.45];
const towers = ([-1, 1] as const).map((s): Mass => {
  const [west, east] = s < 0 ? [-183.4, -173.3] : [-150.5, -140.4];
  const outer = s < 0 ? "w" : "e", inner = s < 0 ? "e" : "w";
  const high = thin(row(up(18.25), middle(), towerHigh));
  return {
    name: outer + " tower", outline: box(west, east, towerN, towerS), roof: flat({ y: 25.9, parapet: 0 }),
    bands: [course(8.3), course(16.68), course(18.0, 0.14, 0.05), course(23.45, 0.14, 0.12)],
    faces: [
      { on: ["n", inner], rows: [high] },
      { on: outer, rows: [high] },
      {
        on: "s",
        rows: [
          row(up(18.25), beside([mid + s * 16.05, towerS]), towerHigh),
          row(up(9.0), beside([mid + s * 16.05, towerS]), towerTall),
          row(0, beside([mid + s * 16.05, towerS]), door(3.95)),
        ],
      },
    ],
  };
});

// Eight-sided turrets on the inner front corners. Scan: floor 28.9, crown 30.1, 4.4 m across.
const turretAt: Pt[] = [[-174.2, -119.35], [-149.75, -119.35]];
const octagon = ([x, z]: Pt, r: number): Pt[] => Array.from({ length: 8 }, (_, i) => { const a = ((i * 45 - 22.5) * Math.PI) / 180; return [x + Math.sin(a) * r, z - Math.cos(a) * r]; });
const turrets = turretAt.flatMap((at, i): Mass[] => {
  // Sides of the octagon: 4 looks south, 3 south-east and 5 south-west. It narrows a little at two of the courses.
  const inward = i ? 5 : 3;
  return [
    { name: "turret", outline: octagon(at, 1.84), roof: flat({ y: 28.9, parapet: 0 }), bands: [course(27.6, 0.16, 0.1)], faces: [{ on: 4, bands: [course(27.6, 0.16, 0.1)], rows: [row(up(22.85), middle(), slit)] }] },
    { name: "turret middle", outline: octagon(at, 1.97), roof: flat({ y: 21.95, parapet: 0, coping: trim }), bands: [course(21.82, 0.2, 0.08)], faces: [{ on: inward, bands: [course(21.82, 0.2, 0.08)], rows: [row(up(17.85), middle(), slit)] }] },
    { name: "turret foot", outline: octagon(at, 2.12), roof: flat({ y: 16.8, parapet: 0, coping: trim }), bands: [course(8.3), course(16.66, 0.2, 0.08)], faces: [{ on: 4, bands: [course(8.3), course(16.66, 0.2, 0.08)], rows: [row(up(14.05), middle(), slit), row(up(4.6), middle(), { ...slit, h: 1.5 })] }] },
  ];
});
// Scan: 22.4 inside a crown of 23.4 at the two north corners.
const northTurrets = ([[-176.25, -179.0], [-148.7, -179.0]] as Pt[]).map((at): Mass => ({ name: "north turret", outline: octagon(at, 2.2), roof: flat({ y: 22.4, parapet: 0 }), bands: [course(3.3, 0.14), course(8.0, 0.14), course(18.2, 0.14), course(21.4, 0.14, 0.1)] }));

/** Pale stone crown with eight battlements, flaring out over the shaft. */
const crown = (at: Pt, foot: number, top: number, r: number): Part => ({ sink }) => {
  drum(sink, trim, at, [[foot, r], [foot + 0.45, r + 0.16], [top - 0.42, r + 0.16]], 8);
  drum(sink, trim, at, [[top - 0.42, r + 0.16], [top - 0.42, r - 0.2], [foot + 1.2, r - 0.2]], 8);
  if (sink.far) return;
  // Two battlements on every face, which meet at the corners.
  const across = (r + 0.16) * Math.cos(Math.PI / 8), half = (r + 0.16) * Math.sin(Math.PI / 8);
  for (let i = 0; i < 8; i++)
    own(at, i * 45, (to, f) => {
      for (const [u0, u1] of [[-half, -half * 0.36], [half * 0.36, half]] as const) {
        block(to, trim, f, [u0, u1], [top - 0.44, top - 0.1], [across - 0.36, across], { back: true, top: false, bottom: false });
        block(to, trim, f, [u0 - 0.02, u1 + 0.02], [top - 0.1, top], [across - 0.4, across + 0.04], { back: true });
      }
    })({ sink } as never);
};

/** Pale battlements on the towers: a sunk tracery wall between corner piers. Its eleven panels step down twice from each pier
 * and rise again to the middle, and every arch follows the step above it. Photographs: MCKY-macky-coloured and MCKY-macky-west. */
const steps11 = [27.5, 27.05, 26.6, 26.6, 27.05, 27.5, 27.05, 26.6, 26.6, 27.05, 27.5];
const towerTop = ([-1, 1] as const).flatMap((s): Part[] => {
  const [west, east] = s < 0 ? [-183.4, -173.3] : [-150.5, -140.4];
  const long = 10.1, deep = 10.55, pier = 1.25;
  const run = (length: number, far: boolean): [number, number, number][] => {
    const h = length / 2, pitch = (length - 2 * pier) / 11, at = (i: number) => -h + pier + i * pitch;
    // From afar the outer step joins its pier and the others make one gap on each side of the middle.
    if (far) return [[-h, at(1), 27.7], [at(1), at(4), 26.75], [at(4), at(7), 27.2], [at(7), at(10), 26.75], [at(10), h, 27.7]];
    return [[-h, at(0), 27.75], ...steps11.map((y, i): [number, number, number] => [at(i), at(i + 1), y]).filter(([, , y], i, all) => i === 0 || all[i - 1][2] !== y)
      .map(([from, to, y]): [number, number, number] => [from, y === 26.6 ? to + pitch : to, y]), [at(11), h, 27.75]];
  };
  const x = (west + east) / 2, z = (towerN + towerS) / 2;
  const sides: [Pt, string, number][] = [[[x, towerS], "s", long], [[x, towerN], "n", long], [[west, z], "w", deep], [[east, z], "e", deep]];
  return sides.flatMap(([at, faces, length]): Part[] => {
    const out = 0.07, f: Pt = [at[0] + (faces === "e" ? out : faces === "w" ? -out : 0), at[1] + (faces === "s" ? out : faces === "n" ? -out : 0)];
    return [
      (site) => battlement({ at: f, faces, foot: 23.5, spans: run(length + 2 * out, site.sink.far), deep: 0.85, finish: trim, lip: 0.05 })(site),
      own(f, faces, (sink, g) => {
        const half = (length + 2 * out) / 2 - pier, pitch = (half * 2) / 11;
        sink.tone = [0.93, 0.92, 0.9];
        for (let i = 0; i <= 11; i++) {
          const u = -half + i * pitch, top = Math.min(steps11[i - 1] ?? 99, steps11[i] ?? 99) - 0.4;
          block(sink, trim, g, [u - 0.07, u + 0.07], [24.5, top], [0, 0.07], { bottom: false });
        }
        ribs(sink, trim, g, steps11.map((y, i) => pointed(-half + i * pitch, -half + (i + 1) * pitch, y - 0.85, 0.45, 2)), 0.09, 0.05, 0.05);
        ribs(sink, trim, g, Array.from({ length: 22 }, (_, i): [number, number][] => { const a = -half + i * pitch * 0.5; return [[a, i % 2 ? 24.32 : 23.92], [a + pitch * 0.5, i % 2 ? 23.92 : 24.32]]; }), 0.1, 0.05, 0.05);
        sink.tone = [1, 1, 1];
        block(sink, trim, g, [-half, half], [24.38, 24.5], [0, 0.09]);
        block(sink, trim, g, [-half, half], [23.74, 23.84], [0, 0.09]);
      }, false),
    ];
  });
});

type Tooth = readonly [from: number, to: number];
/** Battlements that climb a gable. The tops of the merlons and the floors of the gaps between them both run parallel to the roof,
 * and a pale coping turns down every upright edge. `teeth` are the merlons of one half, measured from the ridge. */
const rakedGable = (o: {
  at: Pt; faces: "n" | "s"; peak: number; fall: number; /** Ends west and east of the ridge. */ half: readonly [west: number, east: number];
  teeth: readonly Tooth[]; merlon: number; gap: number; /** Where the last merlon stops falling. */ level?: number;
}): Part => own(o.at, o.faces, (sink, f) => {
  const deep = 1.0, high = 0.13, lip = 0.06, jamb = 0.13;
  const line = (u: number) => o.peak - u * o.fall;
  for (const s of [-1, 1] as const) {
    const end = o.half[f.right[0] * s < 0 ? 0 : 1];
    const top = (u: number, up: number) => Math.max(line(u) + up, up === o.merlon ? (o.level ?? -Infinity) : -Infinity);
    // Stretches from the ridge outward: merlon, gap, merlon, and a corner where the last one turns level.
    const runs: [from: number, to: number, up: number][] = [];
    o.teeth.forEach(([from, to], i) => {
      if (i) runs.push([o.teeth[i - 1][1], from, o.gap]);
      const bend = o.level === undefined ? Infinity : (o.peak + o.merlon - o.level) / o.fall;
      if (bend > from && bend < to) runs.push([from, bend, o.merlon], [bend, to, o.merlon]); else runs.push([from, to, o.merlon]);
    });
    const kept = runs.filter(([from]) => from < end - 0.05).map(([from, to, up]) => [from, Math.min(to, end), up] as const);
    const p = (u: number, y: number, w: number) => f.at(u * s, y, w);
    const across = (way: number) => [f.right[0] * s * way, 0, f.right[2] * s * way] as const;
    const back = [-f.nx, 0, -f.nz] as const;
    if (sink.far) {
      // One strip up to the floor of the gaps, with a plain block for each merlon.
      const box = (from: number, to: number, foot: number, up: number) => {
        const tops = [from, ...kept.filter(([a]) => a > from && a < to && up === o.merlon).map(([a]) => a), to].map((u) => [u, top(u, up)] as const);
        for (const [w, way] of [[0, f.out], [-deep, back]] as const) sink.face(stone, [p(from, line(from) + foot, w), p(to, line(to) + foot, w), ...[...tops].reverse().map(([u, y]) => p(u, y, w))], way);
        for (let i = 1; i < tops.length; i++) { const [[a, ya], [b, yb]] = [tops[i - 1], tops[i]]; sink.face(trim, [p(a, ya, 0), p(b, yb, 0), p(b, yb, -deep), p(a, ya, -deep)], [0, 1, 0]); }
        for (const [u, way] of [[from, -1], [to, 1]]) if (u > 0) sink.face(trim, [p(u, line(u) + foot, 0), p(u, line(u) + foot, -deep), p(u, top(u, up), -deep), p(u, top(u, up), 0)], across(way));
      };
      box(0, end, -0.35, o.gap);
      for (const [from, to] of o.teeth) if (from < end - 0.05) box(from, Math.min(to, end), o.gap, o.merlon);
      continue;
    }
    kept.forEach(([a, b, up], i) => {
      const [ya, yb] = [top(a, up), top(b, up)];
      // The wall starts just under the slope of the roof, so nothing shows below it.
      for (const [w, way] of [[0, f.out], [-deep, back]] as const) sink.face(stone, [p(a, line(a) - 0.35, w), p(b, line(b) - 0.35, w), p(b, yb - high, w), p(a, ya - high, w)], way);
      sink.face(trim, [p(a, ya, lip), p(b, yb, lip), p(b, yb, -deep - lip), p(a, ya, -deep - lip)], [0, 1, 0]);
      for (const [w, way] of [[lip, f.out], [-deep - lip, back]] as const) sink.face(trim, [p(a, ya - high, w), p(b, yb - high, w), p(b, yb, w), p(a, ya, w)], way);
      sink.face(trim, [p(a, ya - high, 0), p(b, yb - high, 0), p(b, yb - high, lip), p(a, ya - high, lip)], [0, -1, 0]);
      const next = kept[i + 1];
      if (!next) { sink.face(stone, [p(b, line(b) - 0.35, 0), p(b, line(b) - 0.35, -deep), p(b, yb, -deep), p(b, yb, 0)], across(1)); return; }
      const yn = top(b, next[2]);
      if (Math.abs(yn - yb) < 0.01) return;
      // The upright edge between a merlon and a gap, which looks toward the gap.
      const way = yn < yb ? 1 : -1, [low, tall] = [Math.min(yn, yb), Math.max(yn, yb)];
      sink.face(trim, [p(b, low, lip), p(b, low, -deep - lip), p(b, tall, -deep - lip), p(b, tall, lip)], across(way));
      const inner = b - way * jamb, slope = way * jamb * o.fall;
      sink.face(trim, [p(b, low - high, lip), p(inner, low - high, lip), p(inner, tall - high + slope, lip), p(b, tall - high, lip)], f.out);
      sink.face(trim, [p(inner, low - high, 0), p(inner, low - high, lip), p(inner, tall - high + slope, lip), p(inner, tall - high + slope, 0)], across(-way));
    });
  }
});
// Scan and photographs: 2.24 m from merlon to merlon on the hall, about 1.8 m on the wings. The scan has the merlons of the
// hall 1.65 m over the roof and the gaps 0.65 m, and on the wings 1.0 and 0.45 m.
const hallTeeth: Tooth[] = [[0, 1.05], [2.02, 3.25], [4.26, 5.49], [6.5, 7.73], [8.74, 9.97], [10.98, 13]];
const wingTeeth: Tooth[] = [[0, 1.0], [1.6, 2.8], [3.4, 4.6], [5.2, 9]];
/** Front or back gable of the hall, with the pale post on its point. */
const hallGable = (x: number, z: number, faces: "n" | "s", half: number): Part[] => [
  rakedGable({ at: [x, z], faces, peak: 23.5, fall: 0.4964, half: [half, half], teeth: hallTeeth, merlon: 1.65, gap: 0.65 }),
  own([x, z], faces, (sink, f) => {
    block(sink, trim, f, [-0.45, 0.45], [22.5, 25.5], [-0.6, 0.12], { back: true, top: false, bottom: false });
    block(sink, trim, f, [-0.55, 0.55], [25.5, 25.75], [-0.7, 0.22], { back: true, bottom: !sink.far });
    if (!sink.far && faces === "s") block(sink, trim, f, [-0.3, 0.3], [22.05, 22.5], [0, 0.2]);
  }),
];
/** The string course that follows a gable a metre below its roof, in lengths that step at small carved stops. */
const rakeCourse = (at: Pt, faces: string, peak: number, fall: number, half: number): Part => own(at, faces, (sink, f) => {
  ribs(sink, trim, f, [[[-half, peak - half * fall], [0, peak], [half, peak - half * fall]]], 0.2, 0.1, 0.1);
}, false);

// Wings. Scan: gable roofs with ridges at 15.4, a wall of 13.4 on the outer side, front gable up to 16.4.
const wing = (s: -1 | 1): Mass[] => {
  const [name, out] = s < 0 ? ["west wing", "w"] : ["east wing", "e"];
  const [wallW, wallE] = s < 0 ? [-197.05, -194.9] : [-129.95, -127.0];
  const [n, front] = [-134.75, -113.0];
  const x = s < 0 ? -189.75 : -135.45;
  const sideBays = [-116.45, -121.5, -126.6, -131.65].map((z): Pt => [s < 0 ? wallW : wallE, z]);
  const bands = [course(12.55, 0.14), course(6.75, 0.14, 0.05)];
  return [
    {
      name, outline: s < 0 ? box(-196.95, -181.5, n, front) : box(-142.4, -127.1, n, front),
      roof: s < 0
        ? scanned([[-192.71, 13.96, 0, 25.8, 270], [-186.92, 14.03, 0, 26.3, 90]], { over: 0.02, overRake: 0, thick: 0.1, gutter: null })
        : scanned([[-132.27, 13.87, 0, 25.8, 90], [-138.12, 14.09, 0, 26.3, 270]], { over: 0.02, overRake: 0, thick: 0.1, gutter: null }),
      faces: [
        {
          on: "s", bands: [course(2.62, 0.2)],
          rows: [
            thin(row(up(8.35), beside([x + 0.85, front]), wingArch)),
            thin(row(up(8.35), beside([x + 0.85 + 4.25 * s, front]), wingSmall)),
            thin(row(up(3.2), beside([x + 0.85, front], [x + 0.85 + 3.75 * s, front]), wingLow)),
          ],
        },
        { on: "n", rows: [thin(row(up(8.35), even(3, 1, 1), wingSmall)), thin(row(up(3.2), even(3, 1, 1), wingLow))] },
      ],
    },
    {
      name: name + " wall", outline: box(wallW, wallE, n + 0.1, front - 0.45), roof: flat({ y: 12.7, parapet: 0 }), bands,
      faces: [
        {
          on: out, bands: [...bands, course(2.62, 0.2)],
          rows: [
            thin(row(up(7.85), beside(...sideBays), wingSmall)),
            thin(row(up(3.2), beside(sideBays[0], sideBays[2], sideBays[3]), wingLow)),
            thin(row(up(2.55), beside(sideBays[1]), serviceDoor({ w: 1.5, h: 2.75, head: "segment", rise: 0.6, deep: 0.4, surround: { finish: trim, wide: 0.38, out: 0.05 }, doors: { leaves: 2, finish: white, style: "glazed" } }))),
          ],
        },
      ],
    },
  ];
};

const links: Mass[] = [
  { name: "west link", outline: box(-184, -175, -134.9, -128), roof: flat({ y: 11.1, parapet: 0.65, coping: trim }) },
  { name: "east link", outline: box(-149, -140, -134.9, -128), roof: flat({ y: 11.1, parapet: 0.65, coping: trim }) },
  // Scan: 11.35 around a roof of 10.8, then 8.1 and 7.6.
  ...([-1, 1] as const).flatMap((s): Mass[] => {
    const at = (a: number, b: number): [number, number] => (s < 0 ? [2 * -162.15 - b, 2 * -162.15 - a] : [a, b]);
    const low = [course(2.4, 0.2)];
    return [
      { name: "stair block", outline: box(...at(-148.5, -141.2), -143.0, -137.9), roof: flat({ y: 10.8, parapet: 0.55, coping: trim }), bands: low, faces: [{ on: "n", bands: low, rows: [thin(row(up(2.9), middle(-1.6), flatPair)), thin(row(up(7.8), middle(-1.6), flatPair))] }] },
      { name: "low block", outline: box(...at(-142, -135.3), -143.0, -138.4), roof: flat({ y: 7.75, parapet: 0.35, coping: trim }), bands: low, faces: [{ on: ["n"], bands: low, rows: [thin(row(up(2.9), middle(0.4), flatPair))] }, { on: s < 0 ? "w" : "e", rows: [thin(row(up(2.9), middle(), flatPair))] }] },
      { name: "low link", outline: box(...at(-148.5, -138.5), -138.6, -134), roof: flat({ y: 7.55, parapet: 0.35, coping: trim }) },
    ];
  }),
];

// Front porch between the turrets. Scan: roof 8.2 falling to 7.4, wall 8.3 and 8.7 in front.
const porch: Mass = {
  name: "porch", outline: box(-173.4, -150.4, -123.3, -118.45),
  roof: scanned([[mid, 7.4, -119.4, 13, 180]], { over: 0, overRake: 0, gutter: null, cover: "gravel", thick: 0.1, caps: null }),
  bands: [course(7.12, 0.16, 0.1)],
  faces: [{ on: "s", rows: [row(0, beside([mid - 6.72, towerS], [mid, towerS], [mid + 6.72, towerS]), door(4.0))] }],
};

// The projecting weather mould follows the outer edge of the arch and ends on two short stops.
const hood = (at: Pt, sill: number, o: Opening): Part => own(at, "s", (sink, f) => {
  const rise = o.rise!, spring = sill + o.h - rise, half = o.w / 2;
  const line = (offset: number) => {
    const span = half + offset, height = rise + offset;
    if (o.head === "point") return pointed(-span, span, spring, height, 8);
    const radius = (span * span + height * height) / (2 * height);
    const angle = Math.asin(span / radius) * 180 / Math.PI;
    return ring(0, spring + height - radius, radius, 16, -angle, angle);
  };
  const edge = o.surround!.wide!;
  ribs(sink, trim, f, [line(edge - 0.08)], 0.18, 0.13, 0.11);
  ribs(sink, trim, f, [line(edge - 0.025)], 0.075, 0.19, 0.07);
  for (const side of [-1, 1]) {
    const x = side * (half + edge - 0.04);
    block(sink, trim, f, [x - 0.15, x + 0.15], [spring - 0.1, spring + 0.03], [0, 0.23]);
  }
}, false);

const entrances = [-16.05, -6.72, 0, 6.72, 16.05];
const frontStone: Part[] = [
  ...entrances.map((d) => hood([mid + d, towerS], floor, door(Math.abs(d) > 10 ? 3.95 : 4))),
  hood([mid, hallS], 9.1, great),
  ...[-1, 1].flatMap((side) => [
    hood([mid + side * 8, hallS], 9.1, lancet),
    hood([mid + side * 16.05, towerS], 9, towerTall),
    own([mid + side * 3.36, towerS], "s", (sink, f) => {
      // Shallow sandstone piers separating the three porch arches.
      block(sink, stone, f, [-0.32, 0.32], [floor - 0.35, 3.05], [0, 0.36]);
      block(sink, stone, f, [-0.26, 0.26], [3.05, 6.18], [0, 0.27]);
      block(sink, stone, f, [-0.33, 0.33], [6.18, 6.32], [0, 0.35]);
    }, false),
    own([mid - 0.3, hallS], "s", (sink, f) => {
      for (const distance of [2.62, 4.86, 7.07, 9.25]) { // mk60 and MCKY-macky-coloured
        const stop = f.shift(side * distance, 22.45 - distance * 0.482);
        block(sink, trim, stop, [-0.12, 0.12], [-0.2, 0.1], [0, 0.25]);
        block(sink, trim, stop, [-0.17, 0.17], [0.1, 0.19], [0, 0.29]);
      }
    }, false),
  ]),
];

// Four semicircular lobes meeting at inward cusps.
const foil = (x: number, y: number, radius: number) => {
  const r = radius / 2;
  return [0, 90, 180, 270].flatMap((angle, i) => {
    const a = angle * Math.PI / 180;
    return ring(x + r * Math.sin(a), y + r * Math.cos(a), r, 5, angle - 90, angle + 90).slice(i ? 1 : 0);
  });
};

/** White tracery in the head of each front door and window. */
const tracery: Part[] = [
  ...entrances.map((d): Part => own([mid + d, towerS - 0.36], "s", (sink, f) => {
    const y = floor;
    sink.quiet = true;
    block(sink, white, f, [-1.95, 1.95], [y + 2.42, y + 2.56], [-0.15, 0.02]);
    ribs(sink, white, f, [
      foil(-0.94, y + 3.02, 0.46), foil(0.94, y + 3.02, 0.46), foil(0, y + 3.47, 0.27),
      [[0, y + 2.5], [0, y + 3.2]],
      ...[-1, 1].map((side): Pt[] => [[side * 1.82, y + 2.5], [side * 1.62, y + 2.77], [side * 1.4, y + 2.95]]),
    ], 0.085, 0, 0.15);
    // Fine vertical joints in the painted boards, just above the flush leaf surface.
    sink.tone = [0.62, 0.59, 0.55];
    const pitch = ((Math.abs(d) > 10 ? 3.95 : 4) - 0.1) / 4;
    for (let leaf = -2; leaf < 2; leaf++) {
      for (let i = 1; i < 6; i++) {
        const x = (leaf + i / 6) * pitch;
        const seam = f.shift(x, y, -0.166);
        sink.face(white, [seam.at(-0.006, 0.04), seam.at(0.006, 0.04), seam.at(0.006, 2.4), seam.at(-0.006, 2.4)], f.out);
      }
    }
    sink.tone = [1, 1, 1];
    sink.quiet = false;
  }, false)),
  // Stop the mullions at the spring of the lights so they do not divide the foils above.
  ...([
    [mid, hallS, 9.1, great.w, 6, 5.6],
    [mid - 16.05, towerS, 9, towerTall.w, 4, 4.2],
    [mid + 16.05, towerS, 9, towerTall.w, 4, 4.2],
  ] as const).map(([x, z, sill, width, count, spring]) => own([x, z], "s", (sink, f) => {
    for (let i = 1; i < count; i++) {
      const u = width * (i / count - 0.5);
      if (sink.far) {
        sink.face(white, [f.at(u - 0.06, sill, 0.04), f.at(u + 0.06, sill, 0.04), f.at(u + 0.06, sill + spring, 0.04), f.at(u - 0.06, sill + spring, 0.04)], f.out);
      } else block(sink, white, f, [u - 0.06, u + 0.06], [sill, sill + spring], [-0.4, -0.19], { bottom: false });
    }
  })),
  // Six pointed lights with a panelled band between the two halves.
  own([mid, hallS - 0.26], "s", (sink, f) => {
    const y = 9.1, step = 6.75 / 6;
    sink.quiet = true;
    block(sink, white, f, [-3.32, 3.32], [y + 2.86, y + 3.96], [-0.12, 0.0]);
    for (let i = 0; i < 12; i++) {
      const u = (i - 6) * step / 2;
      block(sink, white, f, [u - 0.03, u + 0.03], [y + 2.9, y + 3.92], [0, 0.04]);
      ribs(sink, white, f, [pointed(u, u + step / 2, y + 3.55, 0.35)], 0.055, 0.05, 0.055);
    }
    ribs(sink, white, f, [
      ...Array.from({ length: 6 }, (_, i) => pointed(-3.375 + i * step, -3.375 + (i + 1) * step, y + 5.6, 0.8)),
      ...[-1, 1].flatMap((i) => [-1, 1].map((s): Pt[] => [
        [(i + s * 0.5) * step, y + 6.4], [i * step + s * 0.4, y + 6.45],
      ])),
      ...[-1, 1].flatMap((i) => [foil(i * step, y + 6.85, 0.42), ring(i * step, y + 6.85, 0.57, 16)]),
      ...[-2, 0, 2].map((i) => foil(i * step, y + 6.22, 0.34)),
      ...Array.from({ length: 6 }, (_, i) => pointed(-3.375 + i * step, -3.375 + (i + 1) * step, y + 2.3, 0.4, 2)),
    ], 0.1, 0.02, 0.1);
    sink.quiet = false;
  }, false),
  ...[-8.0, 8.0].map((d): Part => own([mid + d, hallS - 0.26], "s", (sink, f) => {
    sink.quiet = true;
    block(sink, white, f, [-0.56, 0.56], [9.1 + 2.86, 9.1 + 3.96], [-0.12, 0]);
    ribs(sink, white, f, [pointed(-0.57, 0.57, 9.1 + 2.3, 0.45, 2)], 0.1, 0.02, 0.1);
    sink.quiet = false;
  }, false)),
  ...[-16.05, 16.05].map((d): Part => own([mid + d, towerS - 0.26], "s", (sink, f) => {
    const y = 9.0, step = 3.95 / 4;
    sink.quiet = true;
    ribs(sink, white, f, [
      ...Array.from({ length: 4 }, (_, i) => pointed(-1.975 + i * step, -1.975 + (i + 1) * step, y + 4.2, 0.75)),
      ...Array.from({ length: 4 }, (_, i) => pointed(-1.975 + i * step, -1.975 + (i + 1) * step, y + 2.05, 0.45, 2)),
      ...[-1, 1].map((s): Pt[] => [[s * step / 2, y + 4.95], [s * 0.4, y + 4.94]]),
      foil(0, y + 5.31, 0.4), ring(0, y + 5.31, 0.55, 16),
    ], 0.09, 0.02, 0.1);
    sink.quiet = false;
  }, false)),
];

// Battlements of the long walls: 0.5 m gaps at each side of the middle of a bay, higher over the buttresses.
const sideTop = (x: number, way: "w" | "e"): Part => {
  const s = way === "w" ? 1 : -1; // u runs south on the west side and north on the east side
  const spans: [number, number, number][] = [];
  const from = hallN + 2.1, to = -129.1;
  const cuts: [number, number][] = [];
  for (const z of piers) cuts.push([z - 0.75, z + 0.75]);
  let z = from;
  const add = (a: number, b: number, y: number) => { if (b > a + 0.02) spans.push(s > 0 ? [a, b, y] : [-b, -a, y]); };
  for (const [a, b] of [...cuts, [to, to] as [number, number]]) {
    const wide = a - z;
    if (wide > 3) { add(z, z + 0.85, 18.3); add(z + 0.85, z + 1.35, 17.8); add(z + 1.35, a - 1.35, 18.3); add(a - 1.35, a - 0.85, 17.8); add(a - 0.85, a, 18.3); } else add(z, a, 18.3);
    if (b > a) add(a, b, 18.75);
    z = b;
  }
  if (s < 0) spans.reverse();
  return battlement({ at: [x, 0], faces: way, foot: 17.4, spans, deep: 1.45, finish: stone, far: 18.3 });
};
const wingTop = (s: -1 | 1): Part => {
  const spans: [number, number, number][] = [];
  for (let z = -134.75, k = 0; z < -113.01; k++) { const next = Math.min(-113.0, z + (k % 2 ? 0.55 : 1.1)); spans.push(s < 0 ? [z, next, k % 2 ? 12.98 : 13.42] : [-next, -z, k % 2 ? 12.98 : 13.42]); z = next; }
  if (s > 0) spans.reverse();
  return battlement({ at: [s < 0 ? -197.05 : -127.0, 0], faces: s < 0 ? "w" : "e", foot: 12.6, spans, deep: 0.6, finish: stone, far: 13.3 });
};
const porchTop = (): Part => {
  const spans: [number, number, number][] = [];
  const [a, b] = [-9.95, 9.95], n = 21, w = (b - a) / n;
  for (let i = 0; i < n; i++) spans.push([a + i * w, a + (i + 1) * w, i % 2 ? 8.36 : 8.72]);
  return battlement({ at: [mid, towerS + 0.05], faces: "s", foot: 7.0, spans, deep: 0.9, finish: stone, far: 8.6 });
};

/** Steps of the front terrace. `at` is the middle of the flight on x. */
const flight = (at: number, wide: number, rails: "sides" | null): Part[] => [
  steps({ at: [at, -109.0], faces: "s", wide, top: 2.12, landing: 0.6, bottom: 1.3, tread: 0.42, finish: "panels", cheeks: null, rails }),
];

const masses: Mass[] = [...turrets, ...towers, porch, ...walls, ...northTurrets, ...wing(-1), ...wing(1), ...links];

export const macky = hallSite(
  {
    name: "Macky Auditorium",
    floor,
    walls: stone,
    masses,
    parts: [
      distant(masses),
      ...turretAt.map((at) => crown(at, 27.7, 30.12, 1.84)),
      crown([-176.25, -179.0], 21.5, 23.4, 2.2), crown([-148.7, -179.0], 21.5, 23.4, 2.2),
      ...towerTop,
      ...hallGable(mid - 0.3, hallS + 0.03, "s", 11.2),
      // The scan has this ridge 0.3 m further west than the front one.
      ...hallGable(mid - 0.6, hallN - 0.03, "n", 12.0),
      rakeCourse([mid - 0.3, hallS], "s", 22.45, 0.482, 10.6),
      // Both ends of each wing. The scan shows the same battlements on the north, where MCKY-macky-west sees the west wing.
      ...([[-189.75, [7.25, 8.2]], [-135.45, [6.9, 8.4]]] as const).flatMap(([x, half]) => [
        ...([[-112.97, "s"], [-134.78, "n"]] as const).map(([z, faces]) => rakedGable({ at: [x, z], faces, peak: 15.4, fall: 0.489, half, teeth: wingTeeth, merlon: 1.0, gap: 0.45, level: 13.46 })),
        rakeCourse([x, -113.0], "s", 14.65, 0.44, 6.2),
      ]),
      sideTop(hallW, "w"), sideTop(hallE, "e"), wingTop(-1), wingTop(1), porchTop(),
      buttress({ at: piers.map((z): Pt => [hallW, z]), faces: "w", wide: 1.3, finish: stone, stages: [[3.3, 1.2], [7.9, 1.0], [13.6, 0.85], [16.6, 0.4]] }),
      buttress({ at: piers.map((z): Pt => [hallE, z]), faces: "e", wide: 1.3, finish: stone, stages: [[3.3, 1.2], [7.9, 1.0], [13.6, 0.85], [16.6, 0.4]] }),
      ...([[-197.05, "w"], [-127.0, "e"]] as const).map(([x, way]) => buttress({ at: [-114.0, -118.95, -124.05, -129.1, -134.15].map((z): Pt => [x, z]), faces: way, wide: 0.95, finish: stone, stages: [[2.6, 0.85], [7.6, 0.7], [11.3, 0.35]] })),
      ...([-182.75, -141.05]).flatMap((x, i) => [
        buttress({ at: [[x, towerS]], faces: "s", wide: 1.3, finish: stone, stages: [[3.1, 1.2], [9.0, 1.0], [18.9, 0.55]] }),
        buttress({ at: [[i ? -140.4 : -183.4, -119.1], [i ? -140.4 : -183.4, -128.35]], faces: i ? "e" : "w", wide: 1.3, foot: 11, finish: stone, stages: [[18.9, 0.55]], solid: false }),
      ]),
      buttress({ at: [[-196.4, -113.0], [-127.6, -113.0]], faces: "s", wide: 0.95, finish: stone, stages: [[2.9, 0.9], [7.6, 0.75], [11.3, 0.35]] }),
      ...frontStone, ...tracery,
      lantern({ at: [[mid, towerS + 0.05], ...turretAt.map(([x, z]): Pt => [x, z + 2.12 * Math.cos(Math.PI / 8)])], faces: "s", y: 7.2, high: 0.75, radius: 0.22, out: 0.55 }),
      ({ sink }) => turnedShaft(sink, "steel", [-161.6, 21, -150.9], [[0, 2.2], [6.5, 2.2], [6.5, 2.35], [6.8, 2.3], [6.8, 0.01]], sink.far ? 8 : 20),
      vents({ at: [[-180, -131.5], [-144.5, -131.5]], y: 11.1, radius: 0.18 }),
      // Up from the street to the terrace. Scan: 2.1 to 1.3 between z -108.4 and -106.6, 5.2 m wide in the middle and 3.8 m
      // before the east tower. The west one lies under trees, where only the ground shows it. Photograph: five red steps
      // with two rails between square stone posts, and a wall of loose flagstones along the street.
      ...flight(-162.4, 1.6, "sides"), ...flight(-164.1, 1.8, null), ...flight(-160.7, 1.8, null),
      ...flight(-145.3, 3.8, "sides"), ...flight(-178.0, 3.8, "sides"),
      wall({ from: [-176.1, -105.7], to: [-165.9, -105.7], thick: 0.45, top: 1.8, finish: "sandstoneThin", cap: null }),
      wall({ from: [-158.9, -105.7], to: [-148.0, -105.7], thick: 0.45, top: 1.8, finish: "sandstoneThin", cap: null }),
      ...[-165.45, -159.35, -147.55, -143.05, -180.25, -175.75].map((x) => wall({ from: [x, -107.1], to: [x, -106.2], thick: 0.75, top: 2.1, finish: stone, cap: trim })),
      // East wing door: steps between stone walls. Scan: 2.5 at the door, 1.4 at the walk.
      steps({ at: [-127.0, -121.5], faces: "e", wide: 2.7, top: 2.55, landing: 0.9, tread: 0.32, finish: "panels", cheeks: { finish: stone, cap: trim, high: 0.55, wide: 0.45, level: true }, rails: null }),
      steps({ at: [-197.05, -121.5], faces: "w", wide: 2.7, top: 2.55, landing: 0.9, tread: 0.32, finish: "panels", cheeks: { finish: stone, cap: trim, high: 0.55, wide: 0.45, level: true }, rails: null }),
      ...[3, 4, 5].flatMap((i) => [
        steps({ at: [hallW, bays[i]], faces: "w", wide: 1.9, top: 0.45, landing: 1.4, finish: "concrete", cheeks: null, rails: "sides" }),
        steps({ at: [hallE, bays[i]], faces: "e", wide: 1.9, top: 0.45, landing: 1.4, finish: "concrete", cheeks: null, rails: "sides" }),
      ]),
    ],
  },
  {
    footprints: ["Macky Auditorium"],
    ownWalls: true, rings: standing(masses),
    // Keep the measured slope under the steps of the terrace.
    grade: (base) => (x, z) => (z >= -108 && z <= -107 && [-178, -162.4, -145.3].some((at) => Math.abs(x - at) < 3.6) ? Math.min(base(x, z), z < -107.5 ? 1.65 : 1.3) : base(x, z)),
    // Moved from the older builder: the front lawn and its two conifers.
    clearPlanted: [
      [-205, -120, -128, -98],
      [-192, -138, -102, -70],
    ],
    trees: [
      { x: -187, z: -108, height: 15, crown: 3.2, form: "conifer" },
      { x: -137, z: -107, height: 12.4, crown: 3.1, form: "conifer" },
    ],
  },
);
