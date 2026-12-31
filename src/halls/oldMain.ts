import {
  beside, block, blocks, box, facing, glassDoors, hallSite, louvred, middle, open, plant, punched, railing, row, scanned, steps, turnedShaft, wall,
  woodDoors, type Band, type Base, type FaceSpec, type Finish, type Frame, type Mass, type Opening, type Part, type Pt, type Row, type Sink,
} from "../kit/index.ts";
import { places } from "../kit/hall.ts";
import { matches, sidesOf } from "../kit/plan.ts";
import { battlement, buttress, cutShaft, distant, own, pointed, ribs, standing, thin } from "./parts/quad.ts";
import { flag } from "./parts/flag.ts";

// Old Main, 1876. Red brick over a rough buff stone storey, an open belfry on the south and a taller tower with a slate cap on the north.
// Walls and roof: laser scan, 2020. The survey outline sits about 1.2 m north of it.
// South front: Commons photographs om45 and om34 of 2020 and earlier, cameras solved, good to 0.3 m.
// West side: om44 of 2008, good to 0.15 m. Its louvred window tops are gone since the renovation, as om36 of October 2026 shows.
// East side and trim: the close views of December 2025, good to 0.4 m. Window and door frames have been olive since then.
// West steps: scan. They run west now and not south as in 2008.
// Guesses: the lower windows behind the trees on the north, which follow the floors above, the inside of the belfry,
// and the hinges and handles of the north door. The lamps of the west door are from 2008. No photograph shows a lamp at the south door.

const floor = 5.4; // scan: landings of the south and north steps
const up = (y: number) => y - floor;
const stone = "buff", white = "whitePaint";
// Pressed red brick, more even than the brick of the newer halls, with light joints. Hue: om45 in the sun, close views in the shade.
const brick = blocks({
  high: 0.068, long: 0.21, gap: 0.011, rough: 0, vary: 0.11, joint: [0.47, 0.4, 0.32],
  mix: [{ color: [0.365, 0.095, 0.046], share: 6 }, { color: [0.41, 0.118, 0.057], share: 3 }, { color: [0.305, 0.077, 0.042], share: 2 }],
});
// Rock-faced golden sandstone in uneven courses, with a few red stones. Photograph: om45.
const rough = blocks({
  high: 0.3, long: 0.62, broken: true, gap: 0.018, rough: 1.15, vary: 0.12, joint: [0.36, 0.27, 0.17],
  mix: [{ color: [0.56, 0.4, 0.235], share: 5 }, { color: [0.62, 0.47, 0.295], share: 3 }, { color: [0.48, 0.325, 0.19], share: 2 }, { color: [0.5, 0.285, 0.17], share: 1 }],
});
/** Dark weathered shingles of the main roof. Photographs: om34 and om39. */
const shingles = blocks({
  high: 0.14, long: 0.22, gap: 0.012, rough: 0, vary: 0.16, joint: [0.05, 0.042, 0.036],
  mix: [{ color: [0.145, 0.12, 0.1], share: 5 }, { color: [0.18, 0.15, 0.125], share: 3 }, { color: [0.115, 0.1, 0.088], share: 2 }],
});
/** Olive paint of the renovation, on frames and doors. */
const olive = blocks({ high: 40, long: 40, gap: 0, rough: 0.05, vary: 0, joint: [0.2, 0.19, 0.12], mix: [{ color: [0.2, 0.185, 0.115], share: 1 }] });

/** The paler olive of the gables on the tower cap. */
const tan = blocks({ high: 40, long: 40, gap: 0, rough: 0, vary: 0, joint: [0.3, 0.27, 0.19], mix: [{ color: [0.3, 0.27, 0.19], share: 1 }] });

// Windows: two panes across and four up, with a flat curve at the head.
const sash = { kind: "sash", finish: olive, frame: 0.09, bar: 0.035, hung: true } as const;
const curved = { head: "segment", rise: 0.3, deep: 0.22, surround: null, sill: { finish: stone, high: 0.14, out: 0.08, horn: 0.1 } } as const;
const upper = punched({ w: 1.0, h: 2.78, ...curved, fill: { ...sash, lights: [2, 4] } });
const lower = punched({ w: 1.0, h: 2.72, ...curved, fill: { ...sash, lights: [2, 4] } });
const long = punched({ w: 1.02, h: 4.5, ...curved, fill: { ...sash, lights: [2, 6] } });
const peaked = punched({ w: 0.92, h: 2.95, ...curved, head: "point", rise: 0.95, fill: { ...sash, lights: [2, 4] } });
const cellar = punched({ w: 0.95, h: 1.22, deep: 0.25, surround: null, sill: null, lintel: { finish: stone, high: 0.34, out: 0.05, horn: 0.18 }, fill: { ...sash, lights: [2, 2], frame: 0.08 } });
const bell = (h: number): Opening => louvred({ w: 0.76, h, head: "point", rise: 0.85, deep: 0.25, surround: null, sill: { finish: stone, high: 0.13, out: 0.09, horn: 0.12 }, fill: { kind: "louvre", finish: olive } });
const entry = woodDoors({ w: 1.12, h: 3.1, head: "segment", rise: 0.22, deep: 0.28, surround: null, doors: { leaves: 1, leaf: 2.35, style: "panelled", finish: olive } });
// Two plank leaves that fill the arch, in a stone frame down to the landing. Photograph: MAIN-oldmain-cu.
const northDoor = punched({ w: 1.8, h: 3.5, head: "point", rise: 1.9, deep: 0.3, surround: { finish: stone, wide: 0.27, head: 0.36, out: 0.09 }, sill: null, fill: { kind: "blind", finish: olive } });
const heritage = glassDoors({ w: 1.75, h: 2.2, deep: 0.35, surround: null, lintel: { finish: stone, high: 0.36, out: 0.05, horn: 0.22 }, doors: { leaves: 2, leaf: 2.05, finish: olive } });

// Three floors of windows and the cellar, at the same places along a wall.
const [first, second, third] = [6.2, 11.15, 15.25];
const hooded = new Set<Row>();
const withHood = (r: Row): Row => { hooded.add(r); return r; };
const hood = (r: Row) => withHood(thin(r));
const plain = (at: Row["at"], cellarSill: number | null = 3.35): Row[] => [
  hood(row(up(first), at, lower)), hood(row(up(second), at, upper)), hood(row(up(third), at, upper)),
  ...(cellarSill === null ? [] : [thin(row(up(cellarSill), at, cellar))]),
];
/** East end, where the old chapel fills two floors. */
const chapel = (at: Row["at"], cellarSill: number | null = 3.05): Row[] => [
  hood(row(up(6.45), at, long)), hood(row(up(third), at, upper)), ...(cellarSill === null ? [] : [thin(row(up(cellarSill), at, cellar))]),
];
const bases: Base[] = [{ to: up(4.98), finish: rough, out: 0.1 }, { to: up(5.2), finish: stone, out: 0.15 }];
const course: Band = { y: up(13.22), high: 0.17, out: 0.08, finish: stone };

const eaves = { cover: shingles, over: 0.55, thick: 0.3, edge: white, soffit: white, gutter: null, caps: "metal", overRake: 0.02 } as const;
const faces = (list: FaceSpec[]): FaceSpec[] => list.map((spec) => ({ ...spec, bases }));

// Wall lines, 0.55 m inside the eaves of the scan.
const [west, north, south, southE] = [-229.9, -67.45, -50.45, -47.65];
const pavilion = { west: -221.4, east: -204.3, north: -69.6 };
const [shortE, farE] = [-198.15, -194.6];

const west4: Pt[] = [-65.95, -64.33, -54.85, -53.22].map((z): Pt => [west, z]);
const main: Mass[] = [
  {
    name: "west part", outline: box(west, -214.6, north, south),
    roof: scanned([[-227.82, 21.17, -59.74, 25.4, 270], [-220.9, 21.61, -53.57, 25.6, 180], [-223.48, 21.54, -64.72, 25.6, 0]], { ...eaves, flatAt: 23.15 }),
    faces: faces([
      { on: "w", rows: [...plain(beside(...west4)), hood(row(up(second), beside([west, -59.45]), upper)), hood(row(up(third), beside([west, -59.45]), upper)), withHood(row(0, beside([west, -59.0]), entry))] },
      { on: "s", rows: plain(beside(...[-227.75, -225.2, -222.0, -218.85, -216.2].map((x): Pt => [x, south]))) },
      { on: "n", rows: plain(beside(...[-227.25, -223.3].map((x): Pt => [x, north]))) },
    ]),
  },
  {
    // Scan: 38 degrees on three sides up to a flat of 23.8.
    name: "north part", outline: box(pavilion.west, pavilion.east, pavilion.north, -56),
    roof: scanned([[-212, 21.4, -68.25, 38.5, 0], [-220, 21.45, -66, 36.5, 270], [-205.25, 21.5, -66, 36.5, 90]], { ...eaves, flatAt: 23.85 }),
    faces: faces([
      { on: "n", rows: plain(beside(...[-219.5, -218.0, -207.6, -206.1].map((x): Pt => [x, pavilion.north]))) },
      { on: "w", rows: plain(beside([pavilion.west, -68.5]), null) },
      { on: "e", rows: plain(beside([pavilion.east, -68.5]), null) },
    ]),
  },
  {
    name: "north-east part", outline: box(-207, shortE, north, -56),
    roof: scanned([[-204.51, 21.68, -64.34, 25.5, 0], [-201.9, 21.53, -61.29, 24.9, 90]], { ...eaves, flatAt: 23.85 }),
    faces: faces([
      { on: "n", rows: plain(beside([-200.45, north], [-202.05, north])) },
      { on: "e", rows: plain(beside([shortE, -63.0], [shortE, -64.65])) },
    ]),
  },
  {
    name: "east part",
    outline: [[-214.7, -61.2], [shortE - 0.33, -61.2], [farE, -57.32], [farE, -50.9], [-197.85, southE], [-210.5, southE], [-210.5, -50.95], [-214.7, -50.95]],
    roof: scanned([[-203.71, 21.51, -51.13, 25.0, 180], [-197.22, 21.21, -54.69, 25.4, 90], [-198.17, 21.01, -58.71, 24, 45], [-197.73, 20.91, -50.87, 24.1, 135]], { ...eaves, flatAt: 23.85 }),
    bands: [course],
    faces: faces([
      { on: 1, bands: [course], rows: [...chapel(middle(), null), row(up(2.45), middle(), heritage)] },
      { on: 2, bands: [course], rows: [hood(row(up(6.45), middle(-1.75, 0, 1.75), long)), hood(row(up(third), middle(-0.85, 0.85), upper)), thin(row(up(3.05), middle(-1.75, 0, 1.75), cellar))] },
      { on: 3, bands: [course], rows: chapel(middle()) },
      { on: 4, bands: [course], rows: chapel(beside(...[-207.9, -206.3, -202.2, -200.55].map((x): Pt => [x, southE]))) },
    ]),
  },
];

// South belfry. Scan: 28.1 on top, eave 26.8, shaft 4.8 m across.
const belfry: Pt = [-212.33, -49.77];
const tower: Pt = [-212.72, -69.1];
const cut = ([x, z]: Pt, h: number, a: number): Pt[] => [[-a, -h], [a, -h], [h, -a], [h, a], [a, h], [-a, h], [-h, a], [-h, -a]].map(([u, w]): Pt => [x + u, z + w]);
const towers: Mass[] = [
  {
    name: "south tower", outline: box(belfry[0] - 2.42, belfry[0] + 2.42, belfry[1] - 2.42, belfry[1] + 2.42), roof: open(20.1),
    bases, bands: [{ y: up(19.95), high: 0.18, out: 0.08, finish: stone }],
    faces: [{ on: "s", bases, bands: [{ y: up(19.95), high: 0.18, out: 0.08, finish: stone }], rows: [
      hood(row(up(15.15), middle(), upper)), hood(row(up(11.15), middle(), upper)), withHood(row(0, middle(), entry)),
    ] }],
  },
  { name: "belfry", outline: cut(belfry, 2.4, 0.97), foot: 22.45, roof: open(26.55), faces: [{ on: "all", rows: [withHood(row(up(22.85), middle(), bell(2.7)))] }] },
  {
    name: "north tower", outline: box(tower[0] - 3.1, tower[0] + 3.1, tower[1] - 3.1, tower[1] + 4.6), roof: open(21.6), bases,
    faces: [{ on: "n", bases, rows: [hood(row(up(15.15), beside([-213.5, 0], [-211.5, 0]), peaked)), hood(row(up(11.35), beside([-213.5, 0], [-211.5, 0]), upper)), row(0, middle(), northDoor)] }],
  },
  { name: "tower top", outline: cut(tower, 2.45, 1.35), foot: 21.0, roof: open(28.25), faces: [{ on: [0, 2, 4, 6], rows: [withHood(row(up(24.27), middle(), bell(2.7)))] }] },
];

/** Peaked stone hoods, cut to the curve of the opening. Over a flat curve they have a gable, upright shoulders and short legs with
 * a chamfered foot. Over a pointed arch they follow the arch and end in feet that turn outward. Photographs: December 2025. */
const stoneHoods = (list: readonly Mass[]): Part => ({ sink, floor: base }) => {
  const out = 0.09, n = sink.far ? 4 : 8;
  for (const mass of list)
    for (const side of sidesOf(mass.outline)) {
      const spec = [...(mass.faces ?? [])].reverse().find(({ on }) => matches(on, side));
      const f = facing(side.a[0], 0, side.a[1], (Math.atan2(side.nx, -side.nz) * 180) / Math.PI);
      for (const line of spec?.rows ?? []) {
        if (!hooded.has(line)) continue;
        const { w, h, rise = 0.3, head } = line.put, r = w / 2, sharp = head === "point", wide = sharp ? 0.2 : 0.22, big = r + wide;
        const R = sharp ? (rise * rise + r * r) / (2 * r) : (r * r + rise * rise) / (2 * rise), most = Math.asin(Math.min(1, (sharp ? rise : r) / R));
        for (const u of places(line.at, side)) {
          const top = base + (line.sill as number) + h, spring = top - rise, foot = spring - (sharp ? 0.12 : 0.34);
          // Left half from the foot to the peak: along the opening, and around the outside.
          const inner: [number, number][] = [[-r, foot], [-r, spring]], outer: [number, number][] = [[-big + (sharp || sink.far ? 0 : 0.07), foot], sharp ? [-big, spring] : [-big, top + 0.03]];
          for (let i = 1; i <= n / 2; i++) {
            const t = i / (n / 2), a = sharp ? most * t : most * (1 - t);
            inner.push(sharp ? [-r + R - R * Math.cos(a), spring + R * Math.sin(a)] : [-R * Math.sin(a), spring + R * (Math.cos(a) - Math.cos(most))]);
            outer.push(!sharp ? [-big * (1 - t), top + 0.03 + 0.43 * t ** 1.3] : t === 1 ? [0, top + 0.33] : [-r + R - (R + wide) * Math.cos(a), spring + (R + wide) * Math.sin(a)]);
          }
          for (const s of [-1, 1]) {
            const p = ([x, y]: [number, number], e: number) => f.at(u - x * s, y, e);
            const edge = (a: [number, number], b: [number, number], turn: number) => {
              const [x, y] = [(a[1] - b[1]) * turn, (b[0] - a[0]) * turn];
              sink.face(stone, [p(a, 0), p(b, 0), p(b, out), p(a, out)], [-f.right[0] * x * s, y, -f.right[2] * x * s]);
            };
            for (let i = 1; i < inner.length; i++) {
              const ring = [inner[i - 1], inner[i], outer[i], outer[i - 1]];
              if (i === 1 && !sharp && !sink.far) ring.splice(3, 0, [-big, foot + 0.13]);
              sink.face(stone, ring.map((q) => p(q, out)), f.out);
              if (sink.far) continue;
              for (let k = 2; k < ring.length - 1; k++) edge(ring[k + 1], ring[k], 1);
              edge(inner[i - 1], inner[i], -1);
            }
            if (sink.far) continue;
            edge(inner[0], outer[0], -1);
            if (sharp) block(sink, stone, f, [u - s * (big - 0.02) - (s > 0 ? 0.13 : 0), u - s * (big - 0.02) + (s > 0 ? 0 : 0.13)], [foot, foot + 0.15], [0, out]);
          }
        }
      }
    }
};

/** Cornice along a wall: stepped brick brackets, two staggered rows of white dentils and a white bed under the eave. */
const cornice = (a: Pt, b: Pt, top: number): Part => {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), way = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  return own([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], (way + 360) % 360, (sink, f) => {
    const h = long / 2;
    block(sink, white, f, [-h - 0.3, h + 0.3], [top - 0.2, top], [0, 0.36], { top: false });
    block(sink, brick, f, [-h - 0.13, h + 0.13], [top - 0.56, top - 0.38], [0, 0.13], { top: false });
    if (sink.far) return;
    block(sink, white, f, [-h - 0.17, h + 0.17], [top - 0.38, top - 0.2], [0, 0.17], { top: false });
    sink.quiet = true;
    for (let i = 0, n = Math.floor(long / 0.26); i < n; i++) {
      const u = -h + ((i + 0.25) * long) / n, v = u + (long / n) / 2;
      block(sink, white, f, [u - 0.06, u + 0.06], [top - 0.29, top - 0.2], [0.17, 0.28], { top: false });
      block(sink, white, f, [v - 0.06, v + 0.06], [top - 0.38, top - 0.29], [0.17, 0.23]);
    }
    sink.quiet = false;
    // Photograph a: brackets 0.66 m apart, 0.38 wide above and 0.22 below.
    for (let i = 0, n = Math.max(1, Math.round(long / 0.66)); i < n; i++) {
      const u = -h + ((i + 0.5) * long) / n;
      block(sink, brick, f, [u - 0.19, u + 0.19], [top - 0.83, top - 0.56], [0, 0.13], { top: false });
      block(sink, brick, f, [u - 0.11, u + 0.11], [top - 1.0, top - 0.83], [0, 0.075], { top: false });
    }
  });
};
const round: Pt[] = [
  [west, north], [pavilion.west, north], [pavilion.west, pavilion.north], [tower[0] - 3.1, pavilion.north], [tower[0] + 3.1, pavilion.north], [pavilion.east, pavilion.north], [pavilion.east, north],
  [shortE, north], [shortE, -60.87], [farE, -57.32], [farE, -50.9], [-197.85, southE], [belfry[0] + 2.42, southE], [belfry[0] - 2.42, south], [west, south],
];
const hidden = [3, 12];
// Underside of each eave where it meets the wall, from the roof planes of the scan. Side 6 stops short of the lower east eave.
const beds = [19.9, 19.87, 19.87, 0, 19.87, 19.87, 19.9, 19.52, 19.85, 19.69, 19.67, 19.62, 0, 19.85, 19.9];
const cornices = round.flatMap((a, i) => (hidden.includes(i) ? [] : [cornice(a, i === 6 ? [shortE - 0.6, north] : round[(i + 1) % round.length], beds[i])]));

/** Two mouldings along the white eave boards, mitred at the corners. The number is the top of the board. */
const crowns: Part = ({ sink }) => {
  if (sink.far) return;
  const n = round.length, out = 0.55;
  const normal = (i: number): Pt => { const [a, b] = [round[(i + n) % n], round[(i + 1) % n]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  for (const [i, y, short = 0] of [[0, 19.97], [2, 19.89], [4, 19.89], [6, 19.93, 0.9], [9, 19.7], [10, 19.68], [11, 19.63], [13, 19.85], [14, 19.92]]) {
    const at = (k: number, w: number): Pt => {
      const p = normal(k - 1), q = normal(k), s = 1 + p[0] * q[0] + p[1] * q[1], c = round[k % n];
      return [c[0] + ((p[0] + q[0]) / s) * w, c[1] + ((p[1] + q[1]) / s) * w];
    };
    const [nx, nz] = normal(i), line = (w: number, v: number) => [at(i, w), ((c: Pt): Pt => [c[0] + nz * short, c[1] - nx * short])(at(i + 1, w))].map(([x, z]) => [x, v, z] as const);
    for (const [low, high, lip] of [[y - 0.1, y + 0.01, 0.07], [y - 0.28, y - 0.22, 0.03]]) {
      const [a, b] = line(out + lip, low), [c, d] = line(out + lip, high), [e, g] = line(out - 0.01, high + 0.01), [j, k] = line(out - 0.01, low - 0.03);
      sink.face(white, [a, b, d, c], [nx, 0, nz]);
      sink.face(white, [c, d, g, e], [0, 1, 0]);
      sink.face(white, [j, k, b, a], [nx, -1, nz]);
    }
  }
};

/** Brick teeth under the stone course of the east end. */
const teeth = ([[8, 9], [9, 10], [10, 11], [11, 12]] as const).map(([i, j]): Part => {
  const [a, b] = [round[i], round[j]], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return own([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 360) % 360, (sink, f) => {
    for (let k = 0, n = Math.floor(length / 0.42); k < n; k++) { const u = -length / 2 + ((k + 0.5) * length) / n; block(sink, brick, f, [u - 0.08, u + 0.08], [13.03, 13.22], [0, 0.07], { top: false }); }
  }, false);
});

// Stepped brick piers between the bays, each on a stone foot. Caps at 9.1, 14.2 and 18.3 in the photographs.
const stages: [number, number][] = [[9.15, 0.5], [14.25, 0.36], [18.08, 0.24], [18.42, 0.13]];
const pier = (at: Pt[], way: number | string, wide = 0.68, steps = stages): Part[] => [
  buttress({ at, faces: way, wide, stages: steps, finish: brick, cap: stone }),
  (site) => { for (const [x, z] of at) { const f = facing(x, 0, z, typeof way === "number" ? way : { n: 0, e: 90, s: 180, w: 270 }[way]!), y = site.ground(...([f.at(0, 0, 0.6)[0], f.at(0, 0, 0.6)[2]] as const)) - 0.4;
    block(site.sink, rough, f, [-wide / 2 - 0.08, wide / 2 + 0.08], [y, 4.98], [0, 0.6], { bottom: false }); block(site.sink, stone, f, [-wide / 2 - 0.13, wide / 2 + 0.13], [4.98, 5.2], [0, 0.66], { bottom: false }); } },
];
const piers: Part[] = [
  ...pier([[west, -67.1], [west, -61.85], [west, -56.1], [west, -50.8]], "w"),
  ...pier([[-229.55, south], [-223.55, south], [-220.6, south]], "s"),
  ...pier([[-229.55, north], [-224.75, north]], "n"),
  ...pier([[-221.05, pavilion.north], [-204.65, pavilion.north]], "n"),
  ...pier([[-198.5, north]], "n"),
  ...pier([[-204.25, southE], [-198.2, southE]], "s"),
  ...pier([[farE, -51.3], [farE, -56.95]], "e"),
  ...pier([[-197.55, -47.95], [-194.9, -50.6]], 135, 0.6),
  ...pier([[-194.9, -57.62]], 45, 0.6),
  // Tower corners.
  ...pier([[belfry[0] - 2.08, belfry[1] + 2.42], [belfry[0] + 2.08, belfry[1] + 2.42]], "s", 0.68, [[9.0, 0.42], [14.0, 0.28], [17.7, 0.16]]),
  ...([["n", [[tower[0] - 2.75, tower[1] - 3.1], [tower[0] + 2.75, tower[1] - 3.1]]], ["w", [[tower[0] - 3.1, tower[1] - 2.75]]], ["e", [[tower[0] + 3.1, tower[1] - 2.75]]]] as [string, Pt[]][])
    .flatMap(([way, at]) => pier(at, way, 0.72, [[11.4, 0.5], [15.7, 0.38], [19.9, 0.26]])),
];

// The tall cap has dark cedar shingles over a weathered brown eave. Photographs: December 2025.
const cedar = blocks({
  high: 0.13, long: 0.17, gap: 0.012, rough: 0, vary: 0.22, joint: [0.04, 0.034, 0.03],
  mix: [{ color: [0.118, 0.088, 0.068], share: 5 }, { color: [0.155, 0.108, 0.078], share: 3 }, { color: [0.085, 0.072, 0.062], share: 2 }],
});
const weathered = blocks({ high: 60, long: 90, gap: 0, rough: 0, vary: 0, joint: [0.12, 0.098, 0.08], mix: [{ color: [0.12, 0.098, 0.08], share: 1 }] });

/** Runs drawing code on each of the eight sides of a shaft with cut corners, `h` and `a` as in cutShaft. */
const eight = ([x, z]: Pt, h: number, a: number, draw: (f: Frame, half: number) => void) => {
  for (let k = 0; k < 8; k++) { const cut = k % 2, away = cut ? (h + a) / Math.SQRT2 : h; draw(facing(x, 0, z, k * 45).shift(0, 0, away), cut ? (h - a) / Math.SQRT2 : a); }
};
/** Even blocks around such a shaft: dentils, or the ends of corbelled bricks. */
const studs = (sink: Sink, finish: Finish, at: Pt, h: number, a: number, [y0, y1]: readonly [number, number], [wide, gap, out]: readonly [number, number, number]) =>
  eight(at, h, a, (f, half) => { for (let i = 0, n = Math.max(1, Math.round((half * 2) / gap)); i < n; i++) { const u = -half + ((i + 0.5) * half * 2) / n; block(sink, finish, f, [u - wide / 2, u + wide / 2], [y0, y1], [0, out], { top: false }); } });
/** Shafts, slopes and caps of both towers, above the walls the masses draw. */
const tops: Part = ({ sink }) => {
  const [b, t] = [belfry, tower];
  // Scan: the square turns to eight sides between 20 and 22.5.
  cutShaft(sink, b, [[20.1, 2.42, 2.42], [20.75, 2.41, 1.62], [21.85, 2.41, 1.6], [22.5, 2.4, 0.97]], [[brick, stone], [brick], [brick, stone]]);
  // The cut corners widen twice on the way down, on slopes of pale stone. Photographs: 25.7 to 26 and 23.6 to 23.9.
  cutShaft(sink, t, [[21.2, 2.45, 2.44], [22.9, 2.45, 2.3], [23.6, 2.45, 1.92], [23.95, 2.45, 1.62], [25.68, 2.45, 1.6], [26.0, 2.45, 1.35]], [[brick], [brick, stone], [brick, stone], [brick], [brick, stone]], undefined, 1.35);
  cutShaft(sink, t, [[21.5, 3.0, 3.0], [22.25, 2.45, 2.45]], [[stone]]);
  if (sink.far) {
    cutShaft(sink, b, [[26.12, 2.48, 1.0], [26.45, 2.5, 1.01], [26.82, 2.91, 1.18], [27.15, 2.55, 1.03], [27.72, 2.24, 0.9], [28.08, 2.46, 0.99]], [[white], [white], [cedar], [cedar], [white]], "gravel");
    cutShaft(sink, t, [[28.02, 2.54, 1.4], [28.32, 2.56, 1.41], [28.32, 2.82, 1.56], [28.7, 2.96, 1.64], [29.1, 2.56, 1.42], [31.75, 1.86, 1.03], [32.12, 2.06, 1.14], [32.35, 2.14, 1.18]], [[white], [weathered], [weathered], [cedar], [cedar], [white], [weathered]], "gravel");
  } else {
    cutShaft(sink, b, [[26.12, 2.4, 0.97], [26.12, 2.48, 1.0], [26.45, 2.5, 1.01], [26.45, 2.78, 1.12], [26.62, 2.82, 1.14], [26.62, 2.87, 1.16], [26.82, 2.91, 1.18], [26.86, 2.88, 1.17], [27.15, 2.55, 1.03], [27.72, 2.24, 0.9], [27.72, 2.3, 0.93], [27.88, 2.31, 0.93], [27.88, 2.41, 0.97], [28.08, 2.46, 0.99]],
      [[white], [white], [white], [white], [white], [white], [white], [cedar], [cedar], [white], [white], [white], [white]], "gravel");
    cutShaft(sink, t, [[28.02, 2.47, 1.36], [28.02, 2.54, 1.4], [28.32, 2.56, 1.41], [28.32, 2.82, 1.56], [28.62, 2.92, 1.62], [28.7, 2.96, 1.64], [29.1, 2.56, 1.42], [29.7, 2.32, 1.28], [31.75, 1.86, 1.03], [31.75, 1.92, 1.06], [31.98, 1.94, 1.07], [31.98, 2.03, 1.12], [32.12, 2.06, 1.14], [32.35, 2.14, 1.18]],
      [[white], [white], [weathered], [weathered], [weathered], [cedar], [cedar], [cedar], [white], [white], [white], [white], [weathered]], "gravel");
  }
  if (sink.far) return;
  // A dark back behind the louvres, wider than the opening, so no sky shows past the blades.
  for (const [at, h, sides, y] of [[b, 2.4, 8, 22.8], [t, 2.45, 4, 24.2]] as [Pt, number, number, number][])
    for (let k = 0; k < sides; k++) { const f = facing(at[0], 0, at[1], (k * 360) / sides); block(sink, "dark", f, [-0.62, 0.62], [y, y + 2.95], [h - 0.5, h - 0.32], { top: false, bottom: false }); }
  // White dentils under all four cornices, and corbelled bricks below the two big ones.
  sink.quiet = true;
  studs(sink, white, b, 2.49, 1.0, [26.28, 26.45], [0.13, 0.26, 0.11]);
  studs(sink, white, b, 2.3, 0.93, [27.78, 27.88], [0.12, 0.24, 0.08]);
  studs(sink, white, t, 2.55, 1.4, [28.17, 28.32], [0.13, 0.26, 0.11]);
  studs(sink, white, t, 1.93, 1.06, [31.88, 31.98], [0.11, 0.22, 0.08]);
  sink.quiet = false;
  for (const [at, h, a, y] of [[b, 2.4, 0.97, 26.12], [t, 2.45, 1.35, 28.02]] as [Pt, number, number, number][]) {
    eight(at, h, a, (f, half) => block(sink, brick, f, [-half - 0.02, half + 0.02], [y - 0.14, y], [0, 0.06], { top: false }));
    studs(sink, brick, at, h, a, [y - 0.28, y - 0.14], [0.21, 0.42, 0.06]);
  }
  // Metal strips on the hips.
  for (const [at, rows] of [[b, [[26.86, 2.87, 1.16], [27.15, 2.56, 1.04], [27.72, 2.25, 0.91]]], [t, [[28.71, 2.97, 1.65], [29.1, 2.57, 1.43], [29.7, 2.33, 1.29], [31.75, 1.87, 1.04]]]] as [Pt, [number, number, number][]][])
    for (let k = 0; k < 8; k++)
      for (let i = 1; i < rows.length; i++) {
        const corner = ([y, h, a]: [number, number, number]) => { const [u, w] = [[-a, -h], [a, -h], [h, -a], [h, a], [a, h], [-a, h], [-h, a], [-h, -a]][k]; return [at[0] + u, y, at[1] + w] as const; };
        const [p, q] = [corner(rows[i - 1]), corner(rows[i])], a = Math.atan2(p[0] - at[0], -(p[2] - at[1])), [rx, rz] = [Math.cos(a) * 0.09, Math.sin(a) * 0.09], [ox, oz] = [Math.sin(a) * 0.025, -Math.cos(a) * 0.025], [ix, iz] = [-Math.sin(a) * 0.022, Math.cos(a) * 0.022];
        for (const s of [-1, 1]) sink.face("steel", [[p[0] + ox, p[1] + 0.02, p[2] + oz], [q[0] + ox, q[1] + 0.02, q[2] + oz], [q[0] + rx * s + ix, q[1] + 0.02, q[2] + rz * s + iz], [p[0] + rx * s + ix, p[1] + 0.02, p[2] + rz * s + iz]], [Math.sin(a) + Math.cos(a) * s, 0.4, -Math.cos(a) + Math.sin(a) * s]);
      }
};

/** Pale capped battlements at the foot of the north tower's eight sides, between square corner piers. Scan: piers 23.4. */
const crown: Part[] = [
  ...(["n", "w", "e"] as const).map((way) => {
    const half = 2.35, n = 9, w = (half * 2) / n;
    const at: Pt = way === "n" ? [tower[0], tower[1] - 3.16] : [tower[0] + (way === "w" ? -3.16 : 3.16), tower[1]];
    return battlement({ at, faces: way, foot: 21.0, deep: 0.4, finish: brick, cap: stone, high: 0.16, lip: 0.07, far: 22.1, spans: Array.from({ length: n }, (_, i): [number, number, number] => [-half + i * w, -half + (i + 1) * w, i % 2 ? 21.7 : 22.45]) });
  }),
  ({ sink }) => {
    for (const s of [-1, 1]) {
      const f = facing(tower[0] + s * 2.8, 0, tower[1] - 2.8, 0);
      block(sink, brick, f, [-0.42, 0.42], [19.4, 23.32], [-0.42, 0.42], { back: true, bottom: false });
      block(sink, stone, f, [-0.48, 0.48], [23.32, 23.45], [-0.48, 0.48], { back: true });
    }
  },
];

/** Iron cresting around the flat of the north tower, and the pole. Scan: pole 39.3. */
const cresting: Part = ({ sink }) => {
  const [x, z] = tower, y = 32.35;
  const pole = facing(x - 0.25, 0, z - 0.3, 0);
  block(sink, white, pole, [-0.06, 0.06], [y, 39.2], [-0.06, 0.06], { back: true });
  if (sink.far) return;
  block(sink, "copper", pole, [-0.1, 0.1], [39.2, 39.4], [-0.1, 0.1], { back: true, bottom: true });
  sink.quiet = true;
  const points = cut(tower, 1.98, 1.09);
  points.forEach((p, i) => {
    const q = points[(i + 1) % 8], length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const f = facing((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, i * 45), h = length / 2;
    for (const v of [y + 0.11, y + 0.6]) block(sink, "metal", f, [-h, h], [v, v + 0.035], [-0.018, 0.018], { back: true, left: false, right: false });
    // Lace of little arches, each under a fleur-de-lis. Photograph c: every other one is taller.
    const n = Math.max(2, Math.round(length / 0.3)), pitch = length / n;
    for (let k = 0; k < n; k++) {
      const u = -h + (k + 0.5) * pitch, tall = k % 2 ? 0.62 : 0.82, e = pitch / 2;
      block(sink, "metal", f, [u - 0.012, u + 0.012], [y + 0.12, y + tall], [-0.012, 0.012], { back: true, top: false, bottom: false });
      for (const w of [-0.012, 0.012]) {
        const flat = (points: [number, number][]) => sink.face("metal", points.map(([a, b]) => f.at(u + a, y + b, w)), [f.nx * w, 0, f.nz * w]);
        for (const s of [-1, 1]) {
          const curve: [number, number][] = [[e, 0.14], [e * 0.85, 0.27], [e * 0.45, 0.35], [0, 0.44]];
          for (let i = 1; i < curve.length; i++) flat([[curve[i - 1][0] * s, curve[i - 1][1]], [curve[i][0] * s, curve[i][1]], [curve[i][0] * s, curve[i][1] + 0.026], [curve[i - 1][0] * s, curve[i - 1][1] + 0.026]]);
          flat([[0, tall - 0.17], [0.075 * s, tall - 0.1], [0.06 * s, tall - 0.05], [0, tall - 0.13]]);
        }
        flat([[0, tall - 0.1], [0.028, tall - 0.03], [0, tall + 0.06], [-0.028, tall - 0.03]]);
      }
    }
    const c = facing(p[0], 0, p[1], i * 45 - 22.5);
    block(sink, "metal", c, [-0.03, 0.03], [y, y + 1.55], [-0.03, 0.03], { back: true });
    for (const [v, w] of [[0.95, 0.09], [1.12, 0.17], [1.3, 0.09]]) block(sink, "metal", c, [-w, w], [y + v, y + v + 0.05], [-0.025, 0.025], { back: true });
  });
  sink.quiet = false;
};

/** Little louvred gables on the four broad slopes of the north tower's cap. Their boards sweep up to the peak in an S curve. */
const gables: Part = ({ sink }) => {
  for (const way of [0, 90, 180, 270])
    own(tower, way, (to, f) => {
      const w = 0.32, [y0, y1] = [29.5, 30.35], out = 2.5;
      const curve: [number, number][] = [[0.5, 30.2], [0.37, 30.34], [0.27, 30.6], [0.12, 30.82], [0, 31.08]];
      block(to, tan, f, [-w, w], [y0, y1], [2.0, out], { front: false, bottom: false, top: false });
      to.face(tan, [f.at(-w, y0, out), f.at(w, y0, out), f.at(w, y1, out), f.at(0, 30.9, out), f.at(-w, y1, out)], f.out);
      to.face("dark", [f.at(-0.2, y0 + 0.12, out + 0.01), f.at(0.2, y0 + 0.12, out + 0.01), f.at(0.2, 30.28, out + 0.01), f.at(0, 30.68, out + 0.01), f.at(-0.2, 30.28, out + 0.01)], f.out);
      block(to, tan, f, [-w - 0.06, w + 0.06], [y0 - 0.06, y0 + 0.03], [2.2, out + 0.07]);
      for (const s of [-1, 1])
        for (let i = 1; i < curve.length; i++) {
          const [[a, p], [b, q]] = [curve[i - 1], curve[i]], t = 0.11;
          to.face(tan, [f.at(a * s, p, out + 0.1), f.at(b * s, q, out + 0.1), f.at(b * s, q, 1.9), f.at(a * s, p, 1.9)], [f.right[0] * s, 1, f.right[2] * s]);
          to.face(tan, [f.at(a * s, p, out + 0.1), f.at(b * s, q, out + 0.1), f.at(b * s, q - t, out + 0.1), f.at(a * s, p - t, out + 0.1)], f.out);
        }
      if (!to.far) for (let i = 0; i < 7; i++) { const half = i < 6 ? 0.19 : 0.1; to.face(tan, [f.at(-half, y0 + 0.13 + i * 0.13, out + 0.06), f.at(half, y0 + 0.13 + i * 0.13, out + 0.06), f.at(half, y0 + 0.21 + i * 0.13, out + 0.015), f.at(-half, y0 + 0.21 + i * 0.13, out + 0.015)], f.out); }
    })({ sink } as never);
};

/** Painted chimneys: white, with a red cross on each side and a corbelled brick top. */
const painted = (at: Pt, top: number, foot: number): Part => ({ sink }) => {
  const f = facing(at[0], 0, at[1], 0), box4 = (finish: typeof brick | typeof white | typeof stone, h: number, y0: number, y1: number, under = false) => block(sink, finish, f, [-h, h], [y0, y1], [-h, h], { back: true, bottom: under });
  box4(white, 0.46, foot, top - 1.55);
  box4(brick, 0.38, top - 1.55, top - 1.45);
  box4(white, 0.33, top - 1.45, top - 0.32);
  box4(brick, 0.4, top - 0.32, top - 0.1, true);
  box4(brick, 0.34, top - 0.1, top);
  if (sink.far) return;
  for (const way of [0, 90, 180, 270]) {
    const g = facing(at[0], 0, at[1], way), c = top - 0.88;
    for (const [w, h] of [[0.18, 0.09], [0.09, 0.24]]) block(sink, brick, g, [-w, w], [c - h, c + h], [0.33, 0.345], {});
    for (const u of [-0.24, 0, 0.24]) block(sink, brick, g, [u - 0.06, u + 0.06], [top - 0.46, top - 0.32], [0.33, 0.39], { top: false });
  }
};
/** Broad brick chimneys with tall pointed white panels under a plain brick head and a thin metal cap. */
const panelled = (at: Pt, [w, d]: [number, number], top: number, foot = 22.8): Part => ({ sink }) => {
  const f = facing(at[0], 0, at[1], 0), head = Math.min(1.1, (top - foot) * 0.36);
  block(sink, brick, f, [-w / 2, w / 2], [foot, top - 0.06], [-d / 2, d / 2], { back: true, bottom: false });
  block(sink, stone, f, [-w / 2 - 0.05, w / 2 + 0.05], [top - 0.06, top], [-d / 2 - 0.05, d / 2 + 0.05], { back: true });
  if (sink.far) return;
  for (const way of [0, 90, 180, 270]) {
    const long = way % 180 ? d : w, out = (way % 180 ? w : d) / 2 + 0.01, n = Math.max(1, Math.round(long / 0.72)), g = facing(at[0], 0, at[1], way), h = (long / n) * 0.34;
    for (let i = 0; i < n; i++) {
      const u = -long / 2 + ((i + 0.5) * long) / n;
      sink.face(white, [g.at(u - h, foot + 0.1, out), g.at(u + h, foot + 0.1, out), g.at(u + h, top - head - 0.42, out), g.at(u, top - head, out), g.at(u - h, top - head - 0.42, out)], g.out);
    }
  }
};
/** Square brick piers that stand up through the eaves at the corners. Scan: 21.4. */
const stands: Part = ({ sink }) => {
  for (const [x, z, w, d, turn] of [[-229.15, -66.95, 1.3, 0.8, 0], [-229.15, -50.95, 1.3, 0.8, 0], [-199.6, -66.95, 1.1, 0.8, 0], [-195.05, -57.6, 0.9, 0.8, 45], [-195.0, -51.15, 0.8, 0.9, 0]]) {
    const f = facing(x, 0, z, turn);
    block(sink, brick, f, [-w / 2, w / 2], [19.9, 21.32], [-d / 2, d / 2], { back: true, bottom: false });
    block(sink, stone, f, [-w / 2 - 0.05, w / 2 + 0.05], [21.32, 21.44], [-d / 2 - 0.05, d / 2 + 0.05], { back: true });
  }
};

/** Cast-iron stars on the ends of the wall ties. */
const stars = (way: number | string, list: readonly (readonly [Pt, number])[]): Part => ({ sink }) => {
  if (sink.far) return;
  for (const [at, y] of list)
    own(at, way, (to, f) => {
      const p = (i: number, w: number) => { const a = (i * Math.PI) / 5, r = i % 2 ? 0.065 : 0.17; return f.at(Math.sin(a) * r, y + Math.cos(a) * r, w); };
      to.tone = [0.75, 0.5, 0.5];
      for (let i = 0; i < 10; i++) to.face(brick, [f.at(0, y, 0.075), p(i, 0.03), p(i + 1, 0.03)], f.out);
      to.tone = [1, 1, 1];
    })({ sink } as never);
};

/** Round downpipes in dark red, held by straps, with a bend at the foot. [wall point, way out, top]. Photographs: om45, a and om39. */
const pipes: Part = ({ sink, ground }) => {
  sink.tone = [0.72, 0.4, 0.38];
  for (const [at, way, top] of [[[west, -66.62], 270, 19.68], [[-198.72, southE], 180, 19.42], [[pavilion.west, north - 0.14], 270, 19.68], [[farE, -56.5], 90, 19.48]] as [Pt, number, number][]) {
    const f = facing(at[0], 0, at[1], way), p = f.at(0, 0, 0.21), foot = ground(p[0], p[2]);
    turnedShaft(sink, "clay", [p[0], foot + 0.18, p[2]], [[0, 0.055], [top - foot - 0.18, 0.055]], sink.far ? 4 : 10);
    if (sink.far) continue;
    for (let y = foot + 1.6; y < top; y += 2.9) block(sink, "clay", f, [-0.075, 0.075], [y, y + 0.05], [0, 0.28], { back: true });
    block(sink, "clay", f, [-0.055, 0.055], [foot + 0.09, foot + 0.2], [0.155, 0.5]);
  }
  sink.tone = [1, 1, 1];
};

/** Planks, middle joint, strap hinges and ring handles of the north door, in front of its plain leaf. */
const planks: Part = own([tower[0], tower[1] - 3.1], "n", (sink, f) => {
  const y = floor, back = -0.3, n = 10, wide = 1.8 / n, arch = pointed(-0.9, 0.9, y + 1.6, 1.9, 6);
  const top = (u: number) => { const i = Math.max(1, arch.findIndex(([x]) => x >= u - 1e-9)), [[x0, y0], [x1, y1]] = [arch[i - 1], arch[i]]; return y0 + ((y1 - y0) * (u - x0)) / (x1 - x0); };
  sink.quiet = true;
  for (let i = 0; i < n; i++) {
    const [a, b] = [-0.9 + i * wide + 0.008, -0.9 + (i + 1) * wide - 0.008], w = back + 0.03, k = 0.94 + ((i * 7) % 5) * 0.03;
    sink.tone = [k, k, k];
    sink.face(olive, [f.at(a, y + 0.02, w), f.at(b, y + 0.02, w), f.at(b, top(b), w), f.at(a, top(a), w)], f.out);
    sink.tone = [0.35, 0.35, 0.35];
    sink.face(olive, [f.at(b, y + 0.02, back + 0.004), f.at(b + 0.016, y + 0.02, back + 0.004), f.at(b + 0.016, top(Math.min(0.9, b + 0.016)), back + 0.004), f.at(b, top(b), back + 0.004)], f.out);
  }
  sink.tone = [1, 1, 1];
  for (const s of [-1, 1]) {
    for (const v of [y + 0.42, y + 1.55]) {
      const reach = (from: number, to: number): [number, number] => (s < 0 ? [from, to] : [-to, -from]);
      block(sink, "black", f, reach(-0.88, -0.24), [v, v + 0.06], [back + 0.03, back + 0.045]);
      block(sink, "black", f, reach(-0.24, -0.17), [v - 0.03, v + 0.09], [back + 0.03, back + 0.045]);
    }
    block(sink, "black", f, [s * 0.1 - 0.035, s * 0.1 + 0.035], [y + 0.95, y + 1.22], [back + 0.03, back + 0.045]);
    block(sink, "black", f, [s * 0.1 - 0.013, s * 0.1 + 0.013], [y + 0.99, y + 1.18], [back + 0.075, back + 0.1], { back: true });
  }
  sink.quiet = false;
}, false);

/** A white glass globe that hangs from an iron bracket, above the north door. Photograph: om41. */
const globe: Part = own([tower[0], tower[1] - 3.1], "n", (sink, f) => {
  const y = 9.62, r = 0.15;
  block(sink, "black", f, [-0.06, 0.06], [y + 0.12, y + 0.56], [0, 0.04]);
  block(sink, "black", f, [-0.02, 0.02], [y + 0.42, y + 0.46], [0.04, 0.5]);
  block(sink, "black", f, [-0.02, 0.02], [y + 0.12, y + 0.42], [0.46, 0.5], { back: true });
  sink.tone = [1.27, 1.25, 1.18];
  turnedShaft(sink, "limestone", f.at(0, y, 0.48), Array.from({ length: 9 }, (_, i) => [-Math.cos((i * Math.PI) / 8) * r, Math.max(0.002, Math.sin((i * Math.PI) / 8) * r)] as const), 14);
  sink.tone = [1, 1, 1];
}, false);
/** Two gooseneck lamps above the west door. Photograph: om44, 2008. */
const goosenecks: Part = own([west, -59.0], "w", (sink, f) => {
  block(sink, "black", f, [-0.09, 0.09], [9.3, 9.42], [0, 0.05]);
  for (const s of [-1, 1]) {
    ribs(sink, "black", facing(west, 0, -59.0, 270), [[[0, 9.38], [s * 0.06, 9.62], [s * 0.18, 9.73], [s * 0.3, 9.66], [s * 0.34, 9.5]]], 0.035, 0.24, 0.035);
    turnedShaft(sink, "black", f.at(s * 0.34, 9.26, 0.22), [[0, 0.13], [0.12, 0.11], [0.26, 0.03]], 12);
  }
  block(sink, "black", f, [-0.018, 0.018], [9.36, 9.4], [0, 0.24]);
}, false);

/** Black guards with upright bars. The south one follows the stairs. Photograph: om45. */
const guards: Part[] = [
  ...[-1, 1].map((s) => { const x = belfry[0] - 0.25 + s * 1.31, z = belfry[1] + 2.42; return railing({ path: [[x, 5.4, z + 0.05], [x, 5.4, z + 2.6], [x, 3.32, z + 5.79]], high: 0.98, gap: 0.13, finish: "black", stops: false }); }),
  ...[-1, 1].map((s) => railing({ path: [[tower[0] + s * 2.53, 5.4, tower[1] - 3.15], [tower[0] + s * 2.53, 5.4, tower[1] - 4.75]], high: 0.95, gap: 0.14, stops: false })),
  ...[-1, 1].map((s) => railing({ path: [[west - 0.05, 5.4, -58.95 + s * 1.38], [west - 1.45, 5.4, -58.95 + s * 1.38]], high: 0.95, gap: 0.14, stops: false })),
];

/** Square iron plates on the wall ties under the eaves, painted dark red. Photograph a. */
const plates = (way: number | string, y: number, list: readonly Pt[]): Part => ({ sink }) => {
  if (sink.far) return;
  sink.tone = [0.5, 0.3, 0.3];
  for (const at of list) own(at, way, (to, f) => { block(to, "clay", f, [-0.17, 0.17], [y, y + 0.32], [0.1, 0.17]); block(to, "clay", f, [-0.03, 0.03], [y + 0.13, y + 0.19], [0.17, 0.2]); })({ sink } as never);
  sink.tone = [1, 1, 1];
};

const plaque = (at: Pt, faces: string, y: number, wide: number, high: number): Part => own(at, faces, (sink, f) => block(sink, "metal", f, [-wide / 2, wide / 2], [y, y + high], [0, 0.04]), false);

const masses = [...main, ...towers];
export const oldMain = hallSite(
  {
    name: "Old Main", floor, walls: brick, masses,
    parts: [
      distant(masses), stoneHoods(masses), tops, ...cornices, crowns, planks, globe, goosenecks, ...guards, ...teeth, ...piers, ...crown, cresting, gables, stands, pipes,
      painted([-229.0, -62.3], 22.7, 20.2), painted([-229.0, -55.7], 22.7, 20.2), painted([-199.6, -61.4], 22.6, 20.3), painted([-204.0, -48.8], 22.5, 20.5), painted([-198.6, -48.75], 22.5, 20.2), painted([-195.1, -56.3], 22.55, 20.2),
      painted([-204.5, -60.3], 25.0, 23.4),
      panelled([-223.4, -56.75], [1.2, 1.15], 24.9), panelled([-210.4, -56.25], [2.2, 1.9], 26.6, 23.6), panelled([-213.5, -56.0], [0.95, 0.95], 25.0, 23.6),
      // Roof plant. Scan: 26.2, 25.4 and 25.5.
      plant({ at: [-219.75, -60.85], y: 23.15, size: [2.5, 3.05, 2.3], kind: "unit" }), plant({ at: [-216.5, -60.8], y: 23.85, size: [4.4, 1.55, 2.0], kind: "unit" }), plant({ at: [-211.5, -58.8], y: 23.85, size: [4, 1.65, 2.4], kind: "unit" }),
      stars("s", ([[-203.2, 14.3], [-200.0, 14.3], [-207.1, 14.3], [-205.4, 14.3], [-213.5, 20.5], [-211.2, 20.5]] as [number, number][]).map(([x, y]) => [[x, y > 20 ? belfry[1] + 2.42 : southE], y] as [Pt, number])),
      stars("e", [[[farE, -53.15], 14.3], [[farE, -54.7], 14.3], [[farE, -56.2], 14.3]]),
      stars("s", ([-213.15, -211.5] as const).flatMap((x) => [[[x, belfry[1] + 2.4], 25.5], [[x, belfry[1] + 2.4], 24.4]] as [Pt, number][])),
      plaque([-211.35, belfry[1] + 2.42], "s", 6.45, 0.65, 0.48), plaque([west, -57.6], "w", 6.75, 0.8, 0.62), plaque([-196.0, -59.0], "ne", 5.75, 0.9, 0.35),
      stars("n", ([[-1.75, 24.75], [1.75, 24.75], [-1.75, 26.6], [1.75, 26.6]] as const).map(([u, y]) => [[tower[0] + u * 0.62, tower[1] - 2.45], y])),
      stars("e", ([-1.08, 1.08] as const).flatMap((u) => [[[tower[0] + 2.45, tower[1] + u], 24.75], [[tower[0] + 2.45, tower[1] + u], 26.6]] as [Pt, number][])),
      stars("w", ([-1.08, 1.08] as const).flatMap((u) => [[[tower[0] - 2.45, tower[1] + u], 24.75], [[tower[0] - 2.45, tower[1] + u], 26.6]] as [Pt, number][])),
      stars("n", ([-214.75, -212.7, -210.7] as const).map((x) => [[x, tower[1] - 3.1], 10.65])),
      plates("s", 18.88, [[-207.05, southE], [-201.4, southE]]), plates(135, 18.93, [[(farE - 197.85) / 2, (-50.9 + southE) / 2]]), plates("e", 18.95, [[farE, -54.1]]),
      // Scan: landings 5.4 on the south, 5.55 on the west and 5.4 on the north.
      steps({ at: [belfry[0] - 0.25, belfry[1] + 2.42], faces: "s", wide: 2.85, top: 5.4, landing: 2.6, bottom: 3.32, tread: 0.29, riser: 0.18, cheeks: null, rails: null }),
      steps({ at: [west, -58.95], faces: "w", wide: 3.0, top: 5.4, landing: 1.5, bottom: 3.45, tread: 0.32, riser: 0.18, cheeks: { wide: 0.25, high: 0.05, finish: "concrete", cap: "concrete" }, rails: "sides" }),
      steps({ at: [tower[0], tower[1] - 3.1], faces: "n", wide: 5.3, top: 5.4, landing: 1.7, bottom: 2.93, tread: 0.24, riser: 0.18, cheeks: { wide: 0.3, high: 0.05, finish: rough, cap: stone }, rails: "both" }),
      // Stone seat beside the door of the Heritage Center.
      wall({ from: [-196.6, -63.3], to: [-193.2, -61.9], thick: 0.5, top: 2.9, finish: rough, cap: stone }),
    ],
  },
  {
    footprints: ["Old Main"],
    clearPlanted: [
      [-226, -197, -19, 0],
      [-229, -194, -53, -38],
      [-208, -170, -80, -44],
      [-188, -150, -98, -55],
      [-222, -194, -48, -16],
    ],
    ownWalls: true, rings: standing(masses),
    // The guards of the south steps stop people at the edge of the stairs. Any closer, and walking directions no longer fit between them.
    low: [-1, 1].map((s) => box(belfry[0] - 0.25 + s * 1.43, belfry[0] - 0.25 + s * 1.53, belfry[1] + 2.42, belfry[1] + 8.21).map(([x, z]) => ({ x, z }))),
    props: () => flag([tower[0] - 0.17, tower[1] - 0.3], 39.05),
  },
);
