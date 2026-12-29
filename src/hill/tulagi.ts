import { beside, block, blocks, box, facing, flat, Frame, gable, glassDoors, middle, open, paintedRail, plant, row, serviceDoor, storefront, turnedShaft, type Mass, type Part, type Pt, type Vec } from "../kit/index.ts";
import { awning, charcoal, level, plain, white } from "./kit.ts";
import { metalLetters, strip } from "./metal.ts";
import { ringOf, step } from "./plan.ts";
import type { Sign } from "./signs.ts";

// Tulagi. Behind the curved hood the six lights recede toward the south.
// Upstairs the whole wall is vertical and straight, including over the two recesses.
const x = -470.49, north = 79.43, south = 94.31, split = -485.05;
const yoga = 80.525, studio = x - 1.08, a = 84.6, b = 89.7, depth = 1.4;
const route = (z: number) => x - depth * (z - a) / (b - a);
const angled = new Frame([x, 0, a], b - a, depth);
const floor = step([route(b), b]) + 0.012, stair = step([studio, yoga]) + 0.02;
const front: Pt[] = [[x, north], [x, 79.83], [studio, 79.83], [studio, 81.22],
  [x, 81.22], [x, a], [route(b), b], [x, b], [x, south]];
const lot = ringOf("1129");
export const tulagiRing = [lot[0], ...front, ...lot.slice(3)];
const stone = blocks({ high: 0.081, long: 0.44, gap: 0.009, rough: 0.75, vary: 0.21, broken: true,
  joint: [0.245, 0.17, 0.13], mix: [
    { color: [0.295, 0.119, 0.086], share: 5 }, { color: [0.36, 0.181, 0.117], share: 4 },
    { color: [0.228, 0.079, 0.059], share: 3 }, { color: [0.454, 0.288, 0.178], share: 2 },
  ] });
const blockwork = blocks({ high: 0.196, long: 0.397, gap: 0.014, rough: 0.24, vary: 0.11,
  joint: [0.235, 0.218, 0.18], mix: [{ color: [0.41, 0.37, 0.326], share: 1 }] });
const reveal = plain([0.55, 0.375, 0.28]);
const alloy = paintedRail(0xc9c6be), dark = paintedRail(0x292728);
const steel = paintedRail(0x938f8a), silver = paintedRail(0xd1cdc4);
const light = (w: number, h: number, columns = 1) => storefront({ w, h, cols: 1, deep: 0.132,
  surround: { finish: reveal, wide: 0.067, out: 0.018, foot: true },
  fill: { kind: "sash", glass: "glassOffice", finish: columns > 1 ? white : alloy,
    frame: columns > 1 ? 0.053 : 0.075, bar: 0.019, lights: [columns, columns > 1 ? 4 : 1] } });
const glazing = [a, 85.36, 86.34, 87.1, 87.89, 88.92, b];
const roof = (eave: number) => gable({ eave, along: 90, pitch: 14.25, over: 0.045, overRake: 0.047, thick: 0.085, cover: "gravel", gutter: null, caps: null });

export const tulagiHalls: Mass[] = [
  { name: "Tulagi lower hall", outline: [[split, north], ...front, [split, south]], walls: stone, roof: open(16.54),
    faces: [
      { on: 3, walls: charcoal, rows: [row(stair, middle(), glassDoors({ w: 1.139, h: 2.69, deep: 0.14, surround: null,
        doors: { leaves: 1, leaf: 2.15, finish: dark } }))] },
      { on: 5, rows: [row(13.91, middle(), light(2.38, 2.31))] },
      { on: 6, walls: alloy, rows: glazing.slice(1).map((z, i) => {
        const from = glazing[i], mid = (from + z) / 2, w = (z - from) / angled.nx - 0.05;
        const h = 16.436 - floor, leaf = 15.91 - floor;
        return row(floor, beside([route(mid), mid]), i === 1 || i === 4
          ? glassDoors({ w, h, surround: null, deep: 0.097, doors: { leaves: 1, finish: dark, leaf } })
          : storefront({ w, h, cols: 1, deep: 0.079, fill: { kind: "sash", glass: "glassOffice", finish: alloy, frame: 0.033, transom: 1 - leaf / h } }));
      }) },
      { on: 8, rows: [row(14.19, beside([x, 92.49]), light(2.39, 2.12))] },
      { on: [0, 9], walls: blockwork },
    ] },
  { name: "Tulagi sandstone front", outline: box(x - 0.36, x, north, south), walls: stone, foot: 16.52, soffit: "concrete",
    roof: flat({ y: 21.935, cover: "gravel" }),
    faces: [{ on: "e", rows: [[81.36, 0.51], [83.08, 1.71], [84.78, 0.51], [86.48, 1.75], [88.2, 0.55], [89.94, 1.8], [92.35, 1.78]].map(
      ([z, w]) => row(17.25, beside([x, z]), light(w, 1.65, w < 1 ? 2 : 4))) }] },
  { name: "Tulagi studio", outline: box(split, x - 0.36, north, south), foot: 16.52, soffit: "concrete", walls: blockwork, roof: roof(20.1) },
  { name: "Tulagi back hall", outline: box(-504.59, split, 79.46, 94.34), walls: blockwork, roof: roof(16.85),
    faces: [{ on: "w", rows: [row(level(["w", -504.59], 86), beside([-504.59, 86]), serviceDoor())] }] },
];

const entrance: Part = ({ sink, ground, step }) => {
  // The two level landings end in short ramps fitted to the rising pavement.
  for (const [lo, hi, top, toe, back] of [
    [79.83, 81.22, stair, 0.46, () => studio],
    [a, b, floor, 1.18, route],
  ] as const) {
    const h = (px: number, z: number) => top + Math.max(0, (px - x) / toe) * (ground(x + toe, z) + 0.018 - top);
    const p = (px: number, z: number): Vec => [px, h(px, z), z];
    step([[back(lo), lo], [back(hi), hi], [x + toe, hi], [x + toe, lo]], h);
    const apron = [p(x, lo), p(x, hi), p(back(hi), hi)];
    if (lo !== a) apron.push(p(studio, lo));
    sink.face("concrete", apron, [0, 1, 0]);
    for (let i = 0; i < 5; i++) {
      const u = lo + (hi - lo) * i / 5, v = lo + (hi - lo) * (i + 1) / 5;
      sink.face("concrete", [p(x, u), p(x, v), p(x + toe, v), p(x + toe, u)], [0, 1, 0]);
    }
    for (const z of [lo, hi]) sink.face("concrete", [p(x, z), p(x + toe, z), [x + toe, 13, z], [x, 13, z]], [0, 0, z === lo ? -1 : 1]);
  }
  const f = facing(x, 0, 87.1, 90);
  block(sink, "limestone", f, [-7.25, 7.71], [21.9, 22.036], [-0.42, 0.062], { back: true });
  for (const [z, w, h] of [[82.91, 1.262, 16.22], [92.49, 1.267, 16.31]])
    block(sink, reveal, facing(x, h, z, 90), [-w, w], [0, 16.5 - h], [-0.008, 0.026]);
  const run = (b - a) / angled.nx;
  for (const y of [floor + 0.039, 15.91, 16.457])
    block(sink, alloy, angled, [-run, 0], [y - 0.035, y + 0.035], [-0.098, 0.018]);
  if (sink.far) return;
  for (const z of glazing) {
    const u = (a - z) / angled.nx;
    block(sink, alloy, angled, [u - 0.036, u + 0.036], [floor, 16.49], [-0.085, 0.032]);
  }
  for (const z of [85.85, 88.405]) {
    const door = angled.shift((a - z) / angled.nx, floor);
    block(sink, dark, door, [-0.462, 0.462], [0.023, 0.166], [-0.094, -0.042]);
    block(sink, dark, door, [-0.452, 0.452], [0.946, 0.989], [-0.096, -0.05]);
  }
  // Freestanding metal letters with dark sockets. Keep the stone visible.
  metalLetters(sink, paintedRail(0x432f30), f.shift(0, 19.81, 0.177), "TULAGI", 6.17, 1.13, 0.122, true);
  const door = facing(x, 0, yoga, 90);
  for (const u of [-0.782, 0.782]) {
    strip(sink, dark, door.shift(u).turned(90), [[0.05, 15.89], [1.02, 15.89], [0.032, 16.43]], 0.02);
  }
  block(sink, plain([0.47, 0.29, 0.054]), door, [-0.803, 0.803], [16.066, 16.087], [1.013, 1.028]);
  block(sink, dark, door, [-0.94, -0.819], [15.82, 16.46], [0.023, 0.91], { back: true });
};

// The canopy has a rolled, ribbed metal nosing, with the largest radius
// at the south end. Keep the outside profile on the surveyed plan line.
const fascia = facing(x, 17.02, 93.9, 90);
export const tulagiLamps = [[1.53, 1.33], [2.15, 3.05], [4.19, 2.52], [6.35, 2.04], [8.44, 1.47], [10.7, 0.88]]
  .map(([u, d]) => fascia.at(u, -0.463, d));
const hood: Part = ({ sink }) => {
  const f = fascia;
  const path: Pt[] = [[0.51, -0.065], [0.51, 1.87], [0.565, 2.32], [0.68, 2.71],
    [0.87, 3.1], [1.12, 3.52], [1.39, 3.79], [1.65, 3.92], [1.92, 3.97], [2.13, 3.974],
    [2.7, 3.85], [12.23, 1.28], [12.42, 1.19], [12.56, 1.06], [12.63, 0.88], [12.65, 0.67], [12.65, -0.065]];
  const stations = path.map(([u, d], i) => {
    const [a, b] = path[Math.max(0, i - 1)], [c, e] = path[Math.min(path.length - 1, i + 1)];
    const angle = Math.atan2(e - b, c - a);
    return (h: number, inwards: number) => f.at(u + inwards * Math.sin(angle), h, d - inwards * Math.cos(angle));
  });
  sink.face(steel, stations.map(p => p(0, 0)), [0, 1, 0]);
  sink.face(white, stations.map(p => p(-0.442, 0.217)), [0, -1, 0]);
  const profile: Pt[] = sink.far ? [[0, 0], [-0.29, 0.013], [-0.442, 0.217]]
    : [[0, 0], [-0.032, 0], [-0.048, 0.019], [-0.22, 0.019], [-0.284, 0.026],
      [-0.34, 0.044], [-0.387, 0.078], [-0.42, 0.124], [-0.439, 0.178], [-0.442, 0.217]];
  for (let i = 1; i < stations.length; i++) {
    const pa = stations[i - 1], pb = stations[i];
    const [a, d] = path[i - 1], [b, e] = path[i];
    const out: Vec = [b - a, 0, e - d];
    for (let j = 1; j < profile.length; j++) {
      const p = profile[j - 1], q = profile[j];
      sink.face(j === 2 ? dark : silver, [pa(...p), pb(...p), pb(...q), pa(...q)], out);
    }
    if (sink.far) continue;
    for (let j = 0; j < 8; j++) {
      const h = -0.058 - j * 0.026;
      sink.face(steel, [pa(h, 0.014), pb(h, 0.014), pb(h - 0.009, 0.014), pa(h - 0.009, 0.014)], out);
    }
  }
  if (sink.far) return;
  for (const p of tulagiLamps) {
    turnedShaft(sink, dark, p, [[0, 0.069], [0, 0.099], [0.028, 0.101]], 12);
    turnedShaft(sink, "whitePaint", p, [[0.005, 0.003], [0.004, 0.068]], 12);
  }
};

// The little patio belongs to the north window. Furniture and colours
// follow an older view, and may have changed with the tenant.
const patio: Part = ({ sink, ground, low }) => {
  const side = -468.12, start = 81.42, end = 84.51;
  low(box(side - 0.036, side + 0.036, start, end));
  low(box(x, side, start - 0.035, start + 0.035));
  low(box(x, -469.23, 81.83, 83.96));
  for (const [frame, length] of [[facing(side, 0, end, 90), end - start], [facing(x, 0, start, 0), side - x]] as const) {
    const n = 3;
    for (let i = 0; i <= n; i++) {
      const u = i * length / n, v = (i + 1) * length / n, p = frame.at(u, 0), h = ground(p[0], p[2]);
      if (i < n || length > 2.5) {
        turnedShaft(sink, dark, frame.at(u, h), [[-0.07, 0.044], [0.95, 0.044], [0.975, 0.058], [1.002, 0.036]], 10, true);
      }
      if (i === n) break;
      for (const top of [0.96, 0.093]) {
        const path: Pt[] = Array.from({ length: 8 }, (_, j) => {
          const t = j / 7, pos = frame.at(u + (v - u) * t, 0);
          return [u + (v - u) * t, ground(pos[0], pos[2]) + top - (top > 0.5 ? 0.06 * Math.sin(t * Math.PI) : 0)];
        });
        strip(sink, dark, frame, path, 0.019);
      }
      if (!sink.far) for (const sign of [-1, 1]) {
        const g = frame.shift((u + v) / 2, h);
        strip(sink, dark, g, [[sign * 0.16, 0.084], [sign * 0.28, 0.48], [sign * 0.22, 0.72], [0, 0.917]], 0.014);
      }
    }
  }
  if (sink.far) return;
  const table = facing(-469.81, ground(-469.81, 82.89), 82.89, 90);
  turnedShaft(sink, dark, table.origin, [[-0.03, 0.235], [0.037, 0.235], [0.092, 0.045], [0.714, 0.046], [0.731, 0.358], [0.77, 0.358]], 16, true);
  for (const s of [-1, 1]) {
    const z = 82.89 + s * 0.62, chair = facing(-469.72, ground(-469.72, z), z, s > 0 ? -8 : 192);
    const paint = paintedRail(s > 0 ? 0xc95c43 : 0xd29b40);
    for (const u of [-0.184, 0.184]) {
      const side = chair.shift(u).turned(90);
      strip(sink, paint, side, [[-0.25, -0.037], [0.2, 0.451]], 0.019);
      strip(sink, paint, side, [[0.235, -0.037], [-0.171, 0.432], [-0.249, 0.83]], 0.019);
    }
    for (const d of [-0.161, -0.056, 0.049, 0.154])
      block(sink, paint, chair, [-0.206, 0.206], [0.438, 0.462], [d - 0.045, d + 0.045], { back: true });
    block(sink, paint, chair, [-0.222, 0.222], [0.699, 0.837], [-0.254, -0.213], { back: true });
  }
};

const rear: Part = ({ sink }) => {
  const f = facing(-504.59, 17.42, 81.3, 270);
  for (const [a, b, out] of [[0, 2.2, 1.36], [2.2, 10.25, 3.56]]) {
    block(sink, steel, f, [a, b], [-0.18, 0], [-0.09, out], { back: true });
    if (sink.far) continue;
    block(sink, "metal", f, [a, b], [-0.234, -0.17], [out - 0.12, out], { back: true });
    for (let i = 0; i <= Math.round((b - a) / 1.35); i++) {
      const u = a + 0.07 + i * (b - a - 0.14) / Math.round((b - a) / 1.35);
      block(sink, "metal", f, [u - 0.034, u + 0.034], [-0.259, -0.173], [0, out - 0.11], { back: true });
    }
  }
};

export const tulagiParts: Part[] = [
  entrance, hood, rear, patio,
  awning(["e", x], yoga - 0.803, yoga + 0.803, { up: 16.463 - level(["e", x], yoga), drop: 0.398, out: 1.018, cloth: charcoal }),
  plant({ at: [-482.55, 80.4], y: 20.16, size: [2.3, 1.39, 1.2] }),
  plant({ at: [-483.18, 93.55], y: 20.12, size: [2.55, 1.43, 1.3] }),
  plant({ at: [-502.62, 86.28], y: 18.29, size: [2.45, 1.91, 2.45] }),
  plant({ at: [-488.05, 82.18], y: 17.25, size: [5.5, 1.25, 1.45], kind: "screen" }),
];

export const tulagiCovers = [
  [studio, x + 1.02, 79.72, 81.33, 15.85], [route(b), x, a, b, 16.52],
  [x, -468.82, 81.31, 93.32, 16.58], [x, -467.93, 85.5, 93.32, 16.58],
  [x, -466.68, 89.4, 92.58, 16.58], [-508.15, -504.59, 83.5, 91.55, 17.17],
  [-505.95, -504.59, 81.3, 83.5, 17.17],
] as const;

// The upstairs tenant has the small awning. Suite B's precise sign
// position is inferred from the former shop in the north window.
export const tulagiSigns: Sign[] = [
  ...([89.94, 86.48].map((z, i): Sign => ({ text: i ? "YOGA" : "COREPOWER", at: [x, z], faces: "e",
    w: 1.622, h: 0.357, up: 18.656 - level(["e", x], z), out: -0.094, ground: "#25242b" }))),
  ...([-1, 1].map((s): Sign => ({ text: "YOGA", at: [x + 0.48, yoga + 0.88], faces: s > 0 ? "s" : "n",
    up: 16.142 - step([x + 0.48, yoga + 0.88 + s * 0.6]), w: 0.811, h: 0.259, out: 0.066, ink: "#ecc389", ground: "#29272a" }))),
  { text: "COREPOWER YOGA", at: [x, yoga], up: 15.958 - level(["e", x], yoga), w: 1.54, h: 0.203, out: 1.024, faces: "e", ink: "#efcf93", ground: "#29272a" },
  { text: "THE BROSKIS", at: [x, 82.91], up: 15.68 - level(["e", x], 82.91), w: 1.64, h: 0.332, out: -0.105, faces: "e", ground: "#272326" },
];
