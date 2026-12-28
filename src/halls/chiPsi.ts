import { lodgeDoor } from "../chiPsiWalk.ts";
import {
  beside, block, blocks, box, chimney, even, facing, flat, hallSite, hip, middle, panel, punched, railing,
  row, type Band, type Frame, type Mass, type Part, type Pt, type Sink,
} from "../kit/index.ts";
import { lodgeEntry } from "./parts/chiPsiEntry.ts";
import { portico } from "./parts/chiPsiPortico.ts";
import { lodgeApproach } from "./parts/chiPsiSteps.ts";

// 1080 14th Street. The May 2020 scan puts the wall behind the City 93106 cornice outline.
// Use the masonry and bay corners for collision, leaving the full depth of the porch open.
const { x: west, z: center } = lodgeDoor, east = -314.1, north = 190.1, south = 214.4;
const floor = 15.23, front = facing(west, floor, center, 270);
const white = "whitePaint";
const red = blocks({
  high: 0.073, long: 0.216, gap: 0.009, rough: 0.32, vary: 0.22, joint: [0.43, 0.36, 0.29],
  mix: [{ color: [0.205, 0.078, 0.053], share: 4 }, { color: [0.31, 0.14, 0.095], share: 3 }, { color: [0.14, 0.061, 0.044], share: 2 }],
});
const cornerBrick = blocks({ ...red, mix: [{ color: [0.53, 0.36, 0.219], share: 5 }, { color: [0.34, 0.22, 0.128], share: 1 }] });
const base = [{ to: -0.05, finish: "buff" as const, out: 0.035 }];
const band = (y: number, high: number, out: number): Band => ({ y, high, out, finish: white });
const cornices = [
  band(6.24, 0.08, 0.18), band(6.32, 0.52, 0.11), band(6.39, 0.048, 0.16), band(6.73, 0.055, 0.21), band(6.84, 0.09, 0.29), band(6.93, 0.14, 0.44),
  band(9.21, 0.19, 0.11), band(9.4, 0.16, 0.64), band(9.56, 0.16, 0.95),
];
const trim = { finish: white, wide: 0.06, out: 0.023 } as const;
const sash = (w: number, h: number, cols = 1, lights: readonly [number, number] = [5, 4]) => punched({
  w, h, cols, deep: 0.125, stone: 0.085, stoneFinish: white, surround: trim,
  sill: { finish: "buff", high: 0.12, out: 0.09, horn: 0.12 },
  sash: { finish: white, frame: 0.055, lights, bar: 0.022, hung: true },
});
const windows = sash(1.26, 1.57), cellar = sash(1.13, 0.52, 1, [3, 2]);
const courses = [0.67, 4.52, 7.47];
// Locations read across the chapter's west elevation. The three-part opening sits over the scrolls.
const centers = [192.1, 195.4, 198.65, 205.8, 209.2, 212.4];
const at = (...zs: number[]) => beside(...zs.map((z): Pt => [west, z]));
const roof = (eave: number, pitch: number) => hip({ eave, pitch, cover: "shingle", over: 0.075, thick: 0.12, edge: white, caps: null, gutter: null });
const main: Mass = {
  name: "lodge", outline: box(west, east, north, south), bases: base, bands: cornices, roof: roof(25.55, 24.45),
  faces: [
    { on: "w", rows: [
      row(0, at(center), { w: 3.05, h: 3.25, surround: null, sill: null, fill: { kind: "void" } }),
      row(0.67, at(...centers), sash(1.34, 1.7)), row(4.52, at(...centers), windows),
      row(4.72, at(center), { ...sash(2.64, 1.39, 3, [2, 4]), cols: [1, 2, 1] }),
      row(7.47, at(...centers, center), sash(1.26, 1.65)), row(-0.85, at(192.1, 195.4, 209.2, 212.4), cellar),
    ] },
    { on: ["n", "s"], rows: [row(courses, middle(-4.91, 4.91), windows), row(7.47, middle(), windows)] },
    // No east elevation in the photographs. Continue the sash spacing behind the house.
    { on: "e", rows: [row(courses, even(7), windows), row(-1.55, even(7), cellar)] },
  ],
};
const rear: Mass = {
  name: "east wing", outline: box(-318.5, -310.2, 203.7, 211.3), bases: base, bands: cornices, roof: roof(25.5, 22.8),
  faces: [{ on: "e", rows: [row(courses, even(3), windows), row(-1.55, even(3), cellar)] },
    { on: ["n", "s"], rows: [row(courses, beside([-311.95, 0]), windows)] }],
};

// White glazed bays on the end walls. The angled returns and flat terraces are visible in the scan.
// The spacing on the far side of each bay is inferred from the street side.
const bay = (end: number, sign: number, tip: number): Mass => {
  const at = end - sign * 0.55, cut = tip - sign * 1.45;
  const outline: Pt[] = [[-323.7, at], [-323.7, cut], [-321.9, tip], [-318.3, tip], [-316.55, cut], [-316.55, at]];
  const lights = (w: number, n: number) => [
    row(0.49, middle(), sash(w, 1.82, n, [2, 4])), row(2.44, middle(), sash(w, 0.32, n, [2, 1])), row(4.14, middle(), sash(w, 2.06, n, [2, 4])),
    { ...row(3.07, middle(), panel({ w: w - 0.32, h: 0.62, fill: { kind: "blind", finish: white, panel: true } })), far: false },
    row(-1.1, middle(), cellar),
  ];
  return {
    name: sign < 0 ? "north bay" : "south bay", outline, walls: white,
    bases: [{ to: -0.45, finish: "buff" }, { to: 0.33, finish: red }],
    roof: flat({ y: 22.02, coping: white }),
    bands: [band(0.26, 0.13, 0.12), band(2.74, 0.14, 0.14), band(3.93, 0.1, 0.08), band(6.4, 0.23, 0.33)],
    faces: [{ on: [0, 4], rows: lights(2.44, 3).map(r => ({ ...r, at: beside([0, (cut + end) / 2]) })) },
      { on: [1, 3], rows: lights(1.9, 2) }, { on: 2, rows: lights(3.13, 4) }],
  };
};
const bays = [bay(north, -1, 185.6), bay(south, 1, 218.7)];
const stacks = [
  [-322.5, 190.22, 1.7, 28.65], [-317.95, 190.25, 2.1, 28.75],
  [-322.35, 214.37, 2, 28.8], [-317.82, 214.3, 2.05, 28.85], [-313.7, 203.58, 1.8, 28.75],
].map(([x, z, w, top]) => chimney({ at: [x, z], size: [w, 1.16], foot: 24.89, top, style: "plain", walls: red }));

// The six blind arches have herringbone infill recessed behind a ring of radial bricks.
// In the diagonal grid, three short ends fit one long side. The ring covers the cut ends.
function arch(sink: Sink, f: Frame) {
  const n = 29;
  const point = (i: number, r: number, w: number) => f.at(r * Math.cos(i * Math.PI / n), r * Math.sin(i * Math.PI / n), w);
  const brick = (i: number) => {
    const light = 0.85 + 0.24 * Math.sin(i * 7.68);
    sink.tone = [0.34 * light, 0.108 * light, 0.06 * light];
  };
  sink.tone = [0.48, 0.36, 0.29];
  sink.face(white, Array.from({ length: n + 1 }, (_, i) => point(i, 0.76, 0.008)), f.out);
  sink.quiet = true;
  for (let a = -12; a <= 10; a++) for (let b = -12; b <= 10; b++) {
    const phase = (a - b + 24) % 6;
    if (phase !== 0 && phase !== 5) continue;
    const dx = phase ? 1 : 3, dy = phase ? 3 : 1;
    const corner = (p: number, q: number): Pt => [(p - q) * 0.054, (p + q) * 0.054];
    const tile = [corner(a, b), corner(a + dx - 0.14, b), corner(a + dx - 0.14, b + dy - 0.14), corner(a, b + dy - 0.14)];
    if (!tile.some(([u, v]) => v >= 0 && Math.hypot(u, v) < 0.77)) continue;
    const face = [];
    for (const [i, [u, v]] of tile.entries()) {
      const [x, y] = tile[(i + 1) % 4];
      if (v >= 0) {
        const scale = Math.min(1, 0.9 / Math.hypot(u, v));
        face.push(f.at(u * scale, v * scale, 0.016));
      }
      if (v * y < 0) face.push(f.at(u + (x - u) * v / (v - y), 0, 0.016));
    }
    brick(a * 17 + b);
    sink.face(white, face, f.out);
  }
  sink.quiet = false;
  for (let i = 0; i < n; i++) {
    const key = i === 14, a = i + 0.07, b = i + 0.93, r = key ? 1.09 : 0.96, w = key ? 0.125 : 0.071;
    const finish = key ? "buff" : white;
    const sector = (a: number, b: number, r: number, w: number) =>
      [point(a, 0.74, w), point(a, r, w), point(b, r, w), point(b, 0.74, w)];
    sink.tone = [0.56, 0.44, 0.33];
    sink.face(white, sector(i, i + 1, 0.96, 0.053), f.out);
    brick(i + 11);
    if (key) sink.tone = [1, 1, 1];
    const angle = key ? 0.56 : 0;
    const face = sector(a - angle, b + angle, r, w);
    sink.face(finish, face, f.out);
    const back = sector(a - angle, b + angle, r, 0);
    for (const j of key ? [0, 1, 2, 3] : [1, 3]) {
      const k = (j + 1) % 4;
      sink.face(finish, [face[k], face[j], back[j], back[k]]);
    }
  }
  sink.tone = [1, 1, 1];
}
const facade: Part = ({ sink }) => {
  lodgeEntry(sink, front);
  portico(sink, front, 3.6, 7.42);
  if (sink.far) return;
  for (const z of centers) arch(sink, front.shift(z - center, 2.44));
  for (const [z, side] of [[north, 1], [south, -1]]) {
    const corner = front.shift(z - center);
    const end = corner.turned(side * 90);
    arch(sink, end.shift(-side * 1.14, 2.44));
    // A lighter brick turns the outer corners up to the first cornice.
    for (const [f, sign] of [[corner, side], [end, -side]] as const) {
      block(sink, cornerBrick, f.shift(sign * 0.167), [-0.17, 0.17], [-0.05, 6.24], [0, 0.009]);
      for (let i = 0; i < 43; i++) {
        const v = i * 0.146;
        block(sink, cornerBrick, f.shift(sign * 0.384), [-0.047, 0.047], [v, v + 0.073], [0, 0.009], { top: false, bottom: false });
      }
    }
  }
  for (const z of [north + 0.71, south - 0.71]) {
    const f = front.shift(z - center);
    block(sink, white, f, [-0.063, 0.063], [-1.4, 10.27], [0.05, 0.18], { back: true });
    for (const [v, width, h] of [[8.71, 0.11, 0.045], [8.755, 0.144, 0.23], [8.985, 0.177, 0.065], [9.05, 0.2, 0.04]])
      block(sink, white, f, [-width, width], [v, v + h], [0, width + 0.115]);
    for (const v of [0.62, 2.83, 5.04, 7.54]) block(sink, white, f, [-0.092, 0.092], [v, v + 0.04], [0, 0.2]);
  }
  // The south upper windows in the oblique view carry small louvred air conditioners.
  for (const z of [209.2, 212.4]) {
    const f = front.shift(z - center, 7.48);
    block(sink, "concrete", f, [-0.36, 0.36], [0, 0.37], [-0.1, 0.22]);
    block(sink, "dark", f, [-0.32, 0.04], [0.045, 0.335], [0.22, 0.226]);
    for (let i = 1; i < 10; i++) block(sink, "concrete", f, [-0.32, 0.04], [i * 0.029 + 0.035, i * 0.029 + 0.047], [0.226, 0.24]);
  }
  sink.quiet = true;
  for (let z = north + 0.09; z < south; z += 0.135)
    block(sink, white, front.shift(z - center), [-0.04, 0.04], [9.25, 9.4], [0.105, 0.22], { top: false });
  sink.quiet = false;
};
const solid = [main, rear, ...bays];
export const chiPsi = hallSite({
  name: "Chi Psi", floor, walls: red, masses: [...solid, ...stacks],
  parts: [facade, lodgeApproach(front), ...bays.map(({ outline }) =>
    railing({ path: outline.map(([x, z]) => [x, 22.02, z]), high: 1.02, gap: 0.16, finish: white, stops: false }))],
}, {
  footprints: ["way/215335317"], ownWalls: true,
  // The shrubs and small trees frame the stair in the front views. Species and sizes are estimates.
  trees: [
    ...[-1, 1].flatMap(side => [[2.55, 1.84, 0.96], [3.57, 2.04, 1.18], [4.82, 1.73, 1.06], [5.74, 1.48, 0.84]]
      .map(([offset, height, crown]) => ({ x: -330.36, z: center + side * offset, species: "lilac" as const, height, crown }))),
    { x: -328.1, z: 193.98, height: 4.58, crown: 1.32 },
    { x: -328.25, z: 210.67, height: 3.5, crown: 0.96 },
  ],
  rings: solid.map(({ outline }) => outline.map(([x, z]) => ({ x, z }))),
});
