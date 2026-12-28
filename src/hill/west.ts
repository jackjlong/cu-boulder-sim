import type { Site } from "../site.ts";
import { arc, arched, balcony, beside, block, box, chimney, dormer, facing, gable, glassDoors, hallSite, hip, middle, plant, punched, railing, row, serviceDoor, shed, storefront, turnedShaft, type Finish, type Frame, type Mass, type Part, type Pt } from "../kit/index.ts";
import { awning, band, boxOf, brick, brown, buffBrick, charcoal, creamBrick, crest, level, on, orange, piers, plain, red, redPaint, shopfront, stucco, tan, white, windows, type Wall } from "./kit.ts";
import { claim, ringOf } from "./plan.ts";
import { shopSigns, type Sign } from "./signs.ts";

// West side of 13th. Roof elevations follow the 2020 scan. Parapets and sills are estimates.
// The alley windows, plant and rear doors are guesses. Keep the party walls plain.
const street: Wall = ["e", -470.5];
const penn: Wall = ["n", 7.24];
const back = (wall: Wall, u: number) => row(level(wall, u), beside(on(wall, u)), serviceDoor());
const y = (u: number) => level(street, u);
const slate = plain([0.07, 0.072, 0.08]);
const steel = plain([0.3, 0.31, 0.32]);
const tiles = plain([0.3, 0.09, 0.045]);
const painted = brick([0.036, 0.041, 0.05], [0.055, 0.054, 0.058]);
const oldRoof = { pitch: 34, over: 0.55, cover: "shingle", edge: "boarding", soffit: "boarding", gutter: null, caps: null } as const;

// A roof of folded steel, carried at both ends by triangular brackets.
function hood(f: Frame, span: number, depth: number): Part {
  return ({ sink }) => {
    block(sink, "metal", f, [-span, span], [-0.1, 0], [-0.08, depth], { back: true });
    if (sink.far) return;
    for (let u = -span + 0.06; u < span; u += 0.13)
      block(sink, "steel", f, [u, u + 0.05], [0, 0.032], [0, depth], { back: true });
    for (const u of [0.15 - span, span - 0.15]) {
      block(sink, "black", f, [u - 0.06, u + 0.06], [-1, -0.1], [-0.1, 0.11]);
      for (const d of [-0.045, 0.045]) {
        const p = (v: number, w: number) => f.at(u + d, v, w);
        sink.face("black", [p(-0.92, 0.08), p(-0.8, 0.08), p(-0.1, depth - 0.17), p(-0.1, depth - 0.04)], [d * f.nz, 0, -d * f.nx]);
      }
    }
    for (let u = 0.45 - span; u < span; u += 1.1)
      turnedShaft(sink, "whitePaint", f.at(u, -0.23, depth - 0.19), [[0, 0.064], [0.08, 0.033], [0.13, 0.03]], 8);
  };
}

// Match each inset entrance to the collision wall. The sill is level even where the
// street climbs. A shallow concrete threshold takes up the fall at the low end.
function lobby(x: number, z: number, width: number, depth: number, high: number) {
  const a = z - width / 2, b = z + width / 2, back = x - depth, front = x + 0.42;
  const corners: Pt[] = [[x, a], [back, a], [back, b], [x, b]];
  const threshold: Part = ({ ground, sink, step }) => {
    const h = ground(back, b) + 0.03;
    const f = facing(x, h, z, 90);
    block(sink, "concrete", f, [-width / 2, width / 2], [-0.52, -0.18], [0, front - x]);
    step([[back, a], [back, b], [x, b], [x, a]], () => h);
    step([[x, a], [x, b], [front, b], [front, a]], (u, v) => Math.max(h - 0.18, ground(u, v)));
  };
  return { corners, threshold, cover: [back, x, a, b, y(z) + high] as const };
}
const foxEntry = lobby(-470.49, 71.8, 5.8, 1.8, 3.08);
const loftEntry = lobby(-470.5, 56.49, 5.54, 1.62, 2.79);
const wallsOf = (...rings: (readonly Pt[])[]) => rings.map(ring => ring.map(([x, z]) => ({ x, z })));

// Low iron fences with an intermittent oak counter and narrow stools along the inside.
// The ends stop short of the pedestrian paths through to each entrance.
function terrace(x: number, z: number, bearing: number, length: number, counter = false): Part {
  return ({ sink, low, ground }) => {
    const f = facing(x, 0, z, bearing);
    const point = (u: number, d: number): Pt => [x + f.nz * u + f.nx * d, z - f.nx * u + f.nz * d];
    const height = (u: number) => ground(...point(u, 0));
    const back = counter ? -0.86 : -0.08;
    low([point(0, back), point(length, back), point(length, 0.06), point(0, 0.06)]);
    if (sink.far) return;
    const n = Math.max(1, Math.round(length / 1.23)), span = length / n;
    for (let i = 0; i <= n; i++) {
      const u = i * span, h = height(u);
      block(sink, "black", f, [u - 0.031, u + 0.031], [h - 0.15, h + 1.04], [-0.032, 0.032], { back: true });
      if (i === n) break;
      const rise = height(u + span) - h;
      for (const arch of [0, 0.44, 0.86]) {
        const at = (k: number, d: number) => {
          const t = k / 8, s = u + span * t;
          return f.at(s, h + rise * t + d + (arch ? arch + 0.16 * Math.sin(t * Math.PI) : 0.12));
        };
        for (let k = 0; k < 8; k++) {
          const face = [at(k, 0), at(k + 1, 0), at(k + 1, 0.039), at(k, 0.039)];
          sink.face("paintedRail", face, f.out);
          sink.face("paintedRail", face.reverse(), [-f.nx, 0, -f.nz]);
        }
      }
      const mid = u + span / 2, top = height(mid);
      block(sink, "black", f, [mid - 0.018, mid + 0.018], [top + 0.12, top + 1.02], [-0.018, 0.018], { back: true });
      if (!counter) continue;
      block(sink, "wood", f, [u, u + span - 0.01], [top + 0.98, top + 1.045], [-0.44, -0.04], { back: true });
      for (const k of [-0.27, 0.27]) {
        const stool = f.at(mid + k, top - 0.1, -0.69);
        turnedShaft(sink, "black", stool, [[0, 0.07], [0.14, 0.14], [0.19, 0.042], [0.79, 0.042], [0.81, 0.18], [0.86, 0.18]], 9);
      }
    }
  };
}

// The Sink wraps a tan brick house. Only the faceted base of the old turret survives.
const bays = [-493.7, -490, -486.3, -482.6, -478.9];
const sinkMasses: Mass[] = [
  boxOf("Sink shop", [[-477, 7.11], [-472.89, 7.07], [-470.53, 9.5], [-470.52, 15.21], [-477, 15.21]], 14.85, painted, [
    { on: 2, rows: shopfront(street, { from: 10.05, to: 14.63, sill: 0.89, head: 2.98, frame: "black" }) },
    { on: 0, rows: shopfront(penn, { from: -476.77, to: -473.21, sill: 0.89, head: 2.98, frame: "black" }) },
    { on: 1, rows: [row(level(["n", 8.2], -471.6), middle(), glassDoors({ w: 1.5, h: 3.05, deep: 0.22, surround: { finish: redPaint, wide: 0.1 }, doors: { finish: "black", leaves: 1, leaf: 2.15 } }))] },
  ]),
  boxOf("1163 13th", box(-477, -470.52, 15.21, 28.65), 14.95, brown, [
    { on: "e", rows: shopfront(street, { from: 15.68, to: 28.15, doors: [19.65, 25.85], head: 2.8, frame: "black" }) },
  ]),
  boxOf("Pennsylvania galleries", box(-496, -477, 7.2, 28.66), 16.12, buffBrick, [
    { on: "n", rows: [
      row(11.05, beside(...bays.map(x => on(penn, x))), storefront({ w: 3.05, h: 1.41, cols: 5, sash: { finish: "black", lights: [1, 1] } })),
      row(12.97, beside(...bays.map(x => on(penn, x))), storefront({ w: 3.27, h: 2.18, cols: 3, sash: { finish: "black", lights: [2, 3] } })),
    ] },
  ]),
  boxOf("1220 Pennsylvania", [[-508.54, 7.41], [-496, 7.23], [-496, 28.67], [-508.57, 28.67]], 15.12, buffBrick, [
    { on: "n", rows: [-505.3, -499.25].flatMap(x => shopfront(penn, { from: x - 2.68, to: x + 2.68, doors: [x], frame: "wood" })) },
    { on: "w", rows: [back(["w", -508.55], 20)] },
  ]),
  { name: "Sink house", outline: box(-495, -480.6, 11.3, 23.8), foot: 15, walls: tan, roof: hip({ ...oldRoof, eave: 18.66, flatAt: 22.45 }), faces: [
    { on: "e", rows: [windows(["e", -480.6], 16.37, [15.3, 18.6, 21.4], 1.1, 1.65)] },
    { on: ["n", "s"], rows: [windows(["n", 11.3], 16.37, [-492, -488, -484.7], 1.1, 1.65)] },
  ] },
  { name: "Sink turret", outline: arc(-480.99, 11.84, 1.62, 22.5, 337.5, 7), foot: 15.2, walls: tan,
    roof: hip({ ...oldRoof, over: 0.36, eave: 18.65, pitch: 28 }),
    faces: [{ on: [0, 1, 7], rows: [row(16.45, middle(), punched({ w: 0.79, h: 1.48, surround: null, sash: { hung: true, finish: "whitePaint" } }))] }] },
  chimney({ at: [-482.3, 22.4], size: [0.8, 0.86], top: 21.7, foot: 18, style: "plain", walls: tan }),
];
const sinkParts: Part[] = [
  // Two canvas parasols are clamped to the east counter, clear of the corner entrance.
  ({ sink, ground }) => {
    for (const z of [12.23, 14.11]) {
      const p = [-468.22, ground(-468.22, z), z] as const;
      turnedShaft(sink, "metal", p, [[0.99, 0.028], [2.78, 0.028]], 8, true);
      turnedShaft(sink, redPaint, p, [[2.32, 0.91], [2.39, 0.91], [2.68, 0.14], [2.73, 0.046]], 8, true);
      if (!sink.far) turnedShaft(sink, redPaint, p, [[2.32, 0.04], [2.32, 0.91]], 8);
    }
  },
  terrace(-467.98, 15.1, 90, 3.87, true),
  terrace(-470.24, 15.1, 180, 2.26),
  terrace(-473.38, 4.69, 0, 3.57, true),
  terrace(-476.95, 4.69, 270, 2.27),
  ...[9.77, 14.94].flatMap(z => [
    piers(street, [z], 0.48, 4.57, 0.18, painted), band(street, z - 0.28, z + 0.28, 4.57, 4.7, 0.23, redPaint),
  ]),
  ...[-476.94, -473.05].flatMap(x => [
    piers(penn, [x], 0.5, 4.57, 0.3, painted), band(penn, x - 0.28, x + 0.28, 4.57, 4.7, 0.34, redPaint),
  ]),
  hood(facing(-471.71, 13.96, 8.285, 45.85), 1.12, 1.02),
  hood(facing(-475, 13.94, 7.09, 0), 1.76, 1.24),
  hood(facing(-470.52, 13.95, 12.34, 90), 2.44, 1.24),
  awning(street, 9.99, 14.69, { up: 4.07, drop: 0.39, out: 0.28, cloth: redPaint }),
  awning(["n", 7.08], -476.8, -473.22, { up: 4.26, drop: 0.4, out: 0.28, cloth: redPaint }),
  band(street, 15.46, 28.42, 2.86, 3.09, 0.82, slate),
  band(street, 15.46, 28.42, 3.09, 3.8, 0.12, charcoal),
  railing({ path: [[-496, 16.1, 7.47], [-477.27, 16.1, 7.47], [-477.27, 16.1, 28.43]], high: 0.93, finish: "black", stops: false }),
  ({ sink }) => {
    const corner = facing(-471.71, 10.33, 8.285, 45.85);
    block(sink, redPaint, corner, [-1.59, 1.59], [3.9, 4.08], [-0.1, 0.13]);
    block(sink, "black", corner, [-0.74, 0.74], [2.3, 3.04], [-0.15, 0.02]);
    // Bell shades fixed to the two corner piers.
    if (!sink.far) for (const u of [-1.44, 1.44]) {
      block(sink, "steel", corner, [u - 0.025, u + 0.025], [3.58, 3.63], [-0.02, 0.59], { back: true });
      turnedShaft(sink, "whitePaint", corner.at(u, 3.32, 0.56), [[0, 0.16], [0.13, 0.056], [0.3, 0.028]], 10);
      turnedShaft(sink, "limestone", corner.at(u, 3.21, 0.56), [[0, 0.03], [0.05, 0.079], [0.13, 0.079]], 10);
    }
    for (const x of bays) {
      const f = facing(x, 0, 7.2, 0);
      block(sink, orange, f, [-1.77, 1.77], [12.47, 12.89], [0, 0.06]);
      block(sink, tan, f, [-1.99, -1.67], [15.8, 17.14], [-0.48, 0.07], { back: true });
    }
  },
  ...[-505.3, -499.25].map(x => crest(["n", 7.22], [[x - 2.9, 15.1], [x - 1.65, 15.78], [x + 1.65, 15.78], [x + 2.9, 15.1]], 14.86, buffBrick)),
];

const clayBoard = plain([0.31, 0.103, 0.063]);
const roseBoard = plain([0.29, 0.095, 0.09]);
const labMasses: Mass[] = [
  boxOf("1155 13th", [[-489.62, 28.67], [-470.52, 28.65], [-470.52, 39.2], [-489.62, 39.2]], 16.57, brown, [
    { on: "e", rows: shopfront(street, { from: 29.4, to: 38.6, doors: [34.1], sill: 0.7, frame: "wood" }) },
  ]),
  boxOf("1149 13th", [[-489.62, 39.2], [-470.52, 39.2], [-470.51, 48.92], [-489.62, 48.92]], 17.35, orange, [
    { on: "e", rows: shopfront(street, { from: 39.9, to: 48.2, doors: [44.05], wide: 1.8 }) },
  ]),
  boxOf("Flats behind 1155", [[-507.56, 28.67], [-477.6, 28.67], [-477.6, 40.5], [-489.62, 40.5], [-489.62, 42.02], [-507.56, 42.02]], 22.98, stucco, [
    { on: 1, rows: [16.98, 20.12].map(h => windows(["e", -477.6], h, [30.4, 33.1, 35.6, 38.35], 1.47, 1.64, "metal")) },
    { on: 0, rows: [17.03, 20.12].map(h => windows(["n", 28.67], h, [-493.1, -487.75, -482.97, -479.34], 1.25, 1.5, "metal")) },
    { on: "w", rows: [...[16.9, 20.1].map(h => windows(["w", -507.56], h, [31.2, 35.4, 39.4], 1.3, 1.3)), back(["w", -507.56], 33.3)] },
  ]),
  boxOf("1143 13th", [[-489.62, 48.92], [-470.51, 48.92], [-470.49, 64.04], [-489.62, 64.05]], 18.03, orange, [
    { on: "e", rows: [
      row(13.29, beside([-470.5, 51.46], [-470.5, 61.56]), storefront({ w: 3.86, h: 2.7, cols: 3, stoneFinish: "whitePaint", sash: { finish: "whitePaint", transom: 0.23 } })),
      row(y(56.49), beside([-470.5, 56.49]), { w: 5.54, h: 2.79, surround: null, fill: { kind: "room", deep: 1.62, walls: stucco, floor: "concrete",
        back: [0.96, 2.77, 4.58].map(at => ({ at, put: glassDoors({ w: 1.21, h: 2.37, surround: null, doors: { leaves: 1, leaf: 2.14, finish: "whitePaint" } }) })),
      } }),
      row(y(56.49) + 2.81, beside([-470.5, 56.49]), storefront({ w: 5.54, h: 0.57, cols: 7, stoneFinish: "whitePaint", sash: { finish: "whitePaint", lights: [1, 1] } })),
    ] },
  ]),
  boxOf("Lofts on the Hill", box(-508.24, -478.1, 48.94, 64.05), 23.55, stucco, [
    { on: "e", rows: [18, 20.84].map(h => row(h, middle(), glassDoors({ w: 1.28, h: 2.25, surround: null }))) },
    { on: "w", rows: [...[17.9, 20.95].map(h => windows(["w", -508.25], h, [51, 54.3, 58.6, 62], 1.4, 1.5, "metal")), back(["w", -508.25], 56.5)] },
  ]),
  ...[49.17, 52.22, 57.61, 60.71].map((z, i) => {
    const outer = i === 0 || i === 3, x = outer ? -476.23 : -475.49;
    return boxOf("Loft bay", box(-478.29, x, z, z + 3.08), outer ? 23.36 : 23.85, i < 2 ? clayBoard : roseBoard, [
      { on: "e", rows: [17.88, 20.73].map(h => row(h, middle(), storefront({ w: 1.98, h: 2.12, cols: 2, stoneFinish: "whitePaint", sash: { finish: "whitePaint", lights: [1, 1] } }))) },
    ]);
  }),
];
const labParts: Part[] = [
  loftEntry.threshold,
  terrace(-468.64, 63.48, 90, 4.45),
  terrace(-468.64, 53.74, 90, 4.38),
  ...[50.71, 53.76, 59.15, 62.25].map((z, i) => balcony({ at: [i === 0 || i === 3 ? -476.23 : -475.49, z], faces: "e", y: 20.7, wide: 2.72, deep: 1.12, finish: "steel", guard: i === 0 || i === 3 ? "wall" : "rail" })),
  ({ sink }) => {
    const f = facing(-478.1, 23.36, 56.44, 90);
    for (const u of [-1, 0, 1]) block(sink, "metal", f, [u - 0.075, u + 0.075], [-0.19, 0], [-0.04, 3.31], { back: true });
    for (let d = 0; d < 3.3; d += 0.44) block(sink, "steel", f, [-1.18, 1.18], [0, 0.052], [d, d + 0.18], { back: true });
  },
  // Boxed bay beneath the gable. The side lights turn back into the brickwork.
  ({ sink }) => {
    const f = facing(-470.52, y(31.21), 31.21, 90);
    for (const h of [0.69, 2.86]) block(sink, "wood", f, [-1.59, 1.59], [h, h + 0.13], [0, 0.48], { back: true });
    for (const side of [-1, 1]) {
      const g = f.shift(side * 1.48, 0, 0.22).turned(-side * 90);
      block(sink, "glass", g, [-0.22, 0.22], [0.82, 2.86], [-0.05, 0.04], { back: true });
    }
    block(sink, "glass", f, [-1.48, 1.48], [0.82, 2.86], [0.37, 0.42]);
    for (let i = -3; i <= 3; i++) block(sink, "wood", f, [i * 0.49 - 0.029, i * 0.49 + 0.029], [0.82, 2.86], [0.4, 0.475]);
    for (const h of [1.48, 2.16]) block(sink, "wood", f, [-1.49, 1.49], [h, h + 0.05], [0.42, 0.46]);
  },
  ...[28.97, 31.75, 34.4, 36.95, 39.98].map(z => band(["e", -477.6], z - 0.32, z + 0.32, 4.7, 10.5, 0.19, "boarding")),
  band(street, 49.15, 63.84, 3.48, 3.69, 0.1, buffBrick),
  band(street, 53.1, 59.9, 5.2, 5.35, 0.11, creamBrick),
  ...[40.32, 47.81].map(z => band(street, z - 0.36, z + 0.36, 3.46, 4.14, 0.09, brown)),
  band(street, 39.4, 48.7, 3.01, 3.18, 0.11, tan),
  band(street, 39.4, 48.7, 4.77, 4.93, 0.22, tan),
  // A slate mansard with a gable on its north part.
  ({ sink }) => {
    const f = facing(-470.5, 0, 39, 90), at = y(34);
    sink.face(slate, [f.at(0, at + 3.1, 0.75), f.at(10.1, at + 3.1, 0.75), f.at(10.1, at + 4.55, 0.02), f.at(0, at + 4.55, 0.02)], [1, 1, 0]);
    sink.face(slate, [f.at(0, at + 3.1, 0), f.at(10.1, at + 3.1, 0), f.at(10.1, at + 3.1, 0.75), f.at(0, at + 3.1, 0.75)], [0, -1, 0]);
    for (const [u, s] of [[0, -1], [10.1, 1]] as const) sink.face(slate, [f.at(u, at + 3.1, 0), f.at(u, at + 3.1, 0.75), f.at(u, at + 4.55, 0.02)], [0, 0, -s]);
    const [a, b, m] = [6, 9.6, 7.8];
    sink.face(stucco, [f.at(a, at + 3.05, 0.95), f.at(b, at + 3.05, 0.95), f.at(m, at + 5.1, 0.95)], f.out);
    for (const [u, s] of [[a, -1], [b, 1]] as const) sink.face(slate, [f.at(u, at + 3.05, 1), f.at(m, at + 5.15, 1), f.at(m, at + 5.15, -0.6), f.at(u, at + 3.05, -0.6)], [0, 1, -s]);
  },
  band(street, 33.73, 38.63, 3.4, 4.1, 0.71, charcoal),
  band(street, 39.4, 48.7, 4.5, 4.75, 0.16, orange),
  band(street, 41.2, 46.9, 3.35, 4.1, 0.05, brown),
  crest(street, [[53, 18.03], [53.01, 18.47], [60, 18.47], [60.01, 18.03]], 17.35, orange),
  ...[50.0, 60.19].map(z => awning(street, z, z + 2.74, { up: 5.29, out: 0.43, drop: 0.16, cloth: tiles })),
  ...[49.5, 63.47].map(z => band(street, z - 0.43, z + 0.43, 4.3, 5.31, 0.08, tan)),
  plant({ at: [-484, 33], y: 22.35, size: [2, 1.1, 1.6] }),
  plant({ at: [-484, 45], y: 16.71, size: [2, 1.1, 1.6] }),
];

const sinkBlock = hallSite(
  { name: "1143 to 1165 13th Street", floor: 0, walls: orange, masses: [...sinkMasses, ...labMasses], parts: [...sinkParts, ...labParts] },
  {
    ...claim("sink", "1149", "1143"),
    rings: wallsOf(ringOf("sink"), ringOf("1149"), [...ringOf("1143").slice(0, 3), ...loftEntry.corners, ...ringOf("1143").slice(3)]),
    covers: [loftEntry.cover],
  },
);

// The Fox Theatre and its neighbours.

// Two folding faces meet above the centre of the doors. The ribs carry the changeable letters.
// Both theatres still have a marquee, though their trim and pitches differ.
const blue = plain([0.04, 0.095, 0.23]);
function marquee(x: number, z: number, span: number, nose: number, foot: number, trim: Finish): Part {
  return ({ sink }) => {
    const f = facing(x, foot, z, 90);
    const w = Math.hypot(span, nose), angle = Math.atan2(nose, span) * 180 / Math.PI;
    for (const side of [-1, 1]) {
      const g = f.shift(0, 0, nose).turned(-side * angle);
      const range = (a: number, b: number): [number, number] => side > 0 ? [a, b] : [-b, -a];
      block(sink, white, g, range(0, w), [0, 1.24], [-0.12, 0]);
      block(sink, trim, g, range(0, w), [1.24, 1.61], [-0.12, 0.025]);
      block(sink, steel, g, range(0, w), [-0.07, 0.02], [-0.13, 0.036]);
      if (sink.far) continue;
      for (let i = 1; i <= 5; i++) block(sink, steel, g, range(0, w), [i * 0.206, i * 0.206 + 0.019], [0, 0.024]);
      if (trim === white) for (let u = 0.1; u < w; u += 0.19) for (const h of [1.33, 1.48])
        block(sink, "whitePaint", g, range(u, u + 0.066), [h, h + 0.067], [0.025, 0.086]);
      for (let u = 0.37; u < w - 0.6; u += 0.67)
        turnedShaft(sink, "whitePaint", g.at(side * u, -0.12, -0.28), [[0, 0.064], [0.06, 0.086]], 8);
    }
    for (const h of [-0.07, 1.61]) sink.face(h < 0 ? charcoal : steel, [f.at(-span, h), f.at(0, h, nose), f.at(span, h)], [0, h, 0]);
  };
}
const sandstone = "sandstoneThin" as const;
const night = plain([0.056, 0.07, 0.089]);
const foxMasses: Mass[] = [
  { name: "Fox Theatre", outline: ringOf("fox"), walls: creamBrick,
    roof: gable({ eave: 20.48, along: "e", pitch: 12.8, over: 0, overRake: 0, cover: "gravel", gutter: null, caps: null }),
    faces: [
    { on: "e", walls: night, rows: [
      row(y(66), beside([-470.5, 66]), serviceDoor({ w: 1.1, doors: { finish: "black" } })),
      row(y(71.8), beside([-470.5, 71.8]), { w: 5.8, h: 3.08, surround: null, fill: { kind: "room", deep: 1.8, walls: night, floor: "concrete",
        back: [1.56, 4.24].map(at => ({ at, put: glassDoors({ w: 2.37, h: 2.86, surround: null, doors: { leaf: 2.15, finish: "metal" } }) })),
      } }),
      ...shopfront(street, { from: 75.1, to: 78.97, sill: 0.94, head: 2.8, frame: "metal" }),
    ] },
    { on: "w", rows: [back(["w", -508.24], 71)] },
  ] },
  // A shallow ridge continues at a lower level over the back of Tulagi.
  ...[[-504.59, -485.4, 17.11], [-485.4, -470.49, 20.38]].map(([a, b, eave]): Mass => ({
    name: "Tulagi", outline: box(a, b, 79.46, 94.31), walls: brown,
    roof: gable({ eave, along: 90, pitch: 13, over: 0, overRake: 0, cover: "gravel", gutter: null, caps: null }),
    faces: b < -480 ? [{ on: "w", rows: [back(["w", a], 86)] }] : [{ on: "e", walls: sandstone, rows: [
      ...shopfront(street, { from: 79.93, to: 84.19, doors: [80.7], frame: "black", head: 3 }),
      ...shopfront(street, { from: 84.63, to: 93.76, doors: [88.24, 89.6], frame: "black", head: 3.03 }),
      ...[80.98, 82.34, 83.7, 85.67, 87.86, 90.05, 92.24].map((z, i) => row(17.68, beside([-470.49, z]),
        storefront({ w: i < 3 ? 0.86 : 1.86, h: 1.56, cols: 1, deep: 0.16, sash: { finish: "metal", lights: [i < 3 ? 2 : 4, 4] } }))),
    ] }],
  })),
  boxOf("1121 13th", [[-495.75, 94.34], [-470.49, 94.31], [-470.48, 109.2], [-495.74, 109.2]], 18.92, red, [
    { on: "e", rows: [...shopfront(street, { from: 95, to: 99.4, doors: [98.4] }), ...shopfront(street, { from: 99.9, to: 104, doors: [102] }), ...shopfront(street, { from: 104.5, to: 108.7, doors: [106.2] })] },
    { on: "w", rows: [back(["w", -495.75], 102)] },
  ]),
  boxOf("1119 rear wing", box(-495.74, -483.75, 109.26, 117.23), 21.42, red, [{ on: "w", rows: [back(["w", -495.74], 113.42)] }]),
  boxOf("1119 13th", box(-483.75, -470.48, 109.2, 117.24), 19.43, orange, [
    { on: "e", rows: shopfront(street, { from: 110, to: 116.6, doors: [111, 115.95], wide: 1.12, post: 1 }) },
  ]),
];
const foxParts: Part[] = [
  foxEntry.threshold,
  plant({ at: [-491, 71.5], y: 21.9, size: [7.8, 1.14, 2.6] }),
  plant({ at: [-494.5, 77.82], y: 20.72, size: [3.35, 1.35, 1.63] }),
  marquee(-470.47, 71.8, 7.37, 2.76, 16.62, white),
  ({ sink, wall }) => {
    const f = facing(-470.49, 0, 71.8, 90);
    block(sink, white, f, [-7.61, 7.61], [16.56, 22.84], [-0.19, 0.16], { back: true });
    if (!sink.far) for (let i = -45; i <= 45; i++) {
      const u = i * 0.167;
      block(sink, white, f, [u, u + 0.023], [18.23, 22.84], [0.16, 0.19]);
    }
    // Ticket window, angled back toward the doors, with a projecting counter.
    const booth = f.shift(-3.61, y(75.4), -0.04).turned(-24);
    wall([[-0.73, -0.34], [-0.73, 0.36], [0.73, 0.36], [0.73, -0.34]].map(([u, w]) => {
      const [x, , z] = booth.at(u, 0, w);
      return [x, z];
    }));
    block(sink, night, booth, [-0.73, 0.73], [0, 3.16], [-0.39, 0.32], { back: true });
    block(sink, "glassOffice", booth, [-0.62, 0.62], [1, 2.76], [0.32, 0.36]);
    block(sink, steel, booth, [-0.69, 0.69], [0.94, 1], [0.32, 0.56]);
    block(sink, "metal", booth, [-0.62, 0.62], [2.2, 2.26], [0.36, 0.39]);
    for (const u of [3.37, 4.12, 4.87]) block(sink, "black", f, [u - 0.3, u + 0.3], [15.06, 15.52], [0, 0.04]);
  },
  band(street, 79.47, 94.3, 6.42, 8.14, 0.14, sandstone),
  band(street, 79.44, 94.34, 8.14, 8.26, 0.2, "limestone"),
  awning(street, 79.86, 81.55, { cloth: charcoal, up: 3.51, drop: 0.42 }),
  ({ sink }) => {
    const f = facing(-470.47, 17, 93.9, 90);
    block(sink, charcoal, f, [2.94, 6.98], [-0.12, 0.34], [1.1, 1.95], { back: true });
    for (const v of [0, 0.24]) sink.face(steel, [f.at(0, v), f.at(4.96, v, 1.97), f.at(10, v)], [0, v ? 1 : -1, 0]);
    for (const u of [0, 10]) sink.face(steel, [f.at(u, 0), f.at(4.96, 0, 1.97), f.at(4.96, 0.24, 1.97), f.at(u, 0.24)], f.out);
  },
  // An arched steel hood over the middle shop at 1121.
  ({ sink }) => {
    const f = facing(-470.5, 0, 104.2, 90), at = y(102) + 3.0, n = sink.far ? 4 : 12;
    const p = (i: number, w: number, d = 0) => f.at((4.4 * i) / n, at + d + 0.75 * Math.sin((Math.PI * i) / n), w);
    for (let i = 0; i < n; i++) {
      sink.face(steel, [p(i, 1), p(i + 1, 1), p(i + 1, 0), p(i, 0)], [0, 1, 0]);
      sink.face(steel, [p(i, 1, -0.05), p(i + 1, 1, -0.05), p(i + 1, 0, -0.05), p(i, 0, -0.05)], [0, -1, 0]);
      sink.face(steel, [p(i, 1, -0.05), p(i + 1, 1, -0.05), p(i + 1, 1), p(i, 1)], f.out);
    }
  },
  band(street, 94.6, 109, 3.25, 4.1, 0.07, charcoal),
  // Full mansard with a sign band at 1119.
  ({ sink }) => {
    const f = facing(-470.5, 0, 117.1, 90), at = y(113);
    sink.face("shingle", [f.at(0, at + 3.2, 0.9), f.at(7.8, at + 3.2, 0.9), f.at(7.8, at + 4.7, 0.02), f.at(0, at + 4.7, 0.02)], [1, 1, 0]);
    sink.face("whitePaint", [f.at(0, at + 3.2, 0), f.at(7.8, at + 3.2, 0), f.at(7.8, at + 3.2, 0.9), f.at(0, at + 3.2, 0.9)], [0, -1, 0]);
    for (const [u, s] of [[0, -1], [7.8, 1]] as const) sink.face("shingle", [f.at(u, at + 3.2, 0), f.at(u, at + 3.2, 0.9), f.at(u, at + 4.7, 0.02)], [0, 0, -s]);
  },
  band(street, 110.93, 115.48, 3.4, 4.28, 0.87, charcoal),
  plant({ at: [-482, 87], y: 21.75, size: [3, 1.4, 2] }),
  plant({ at: [-484, 102], y: 18.28, size: [2.2, 1.1, 1.6] }),
];

// 1101 to 1111, three shop fronts of about 1950 before Belser House.
const vermilion = brick([0.36, 0.071, 0.065], [0.235, 0.059, 0.045]);
const corner: Pt[] = [[-478.61, 118.49], [-470.37, 118.57], [-470.44, 125.6], [-478.69, 125.6]];
const rows1101: Mass[] = [
  boxOf("1111 13th", corner, y(122) + 4.4, orange, [{ on: "e", rows: shopfront(street, { from: 119.2, to: 125, doors: [122.1] }) }]),
  boxOf("1107 13th", [[-478.69, 125.6], [-470.44, 125.6], [-470.51, 132.8], [-478.77, 132.8]], y(129) + 4.4, sandstone, [{ on: "e", rows: shopfront(street, { from: 126.2, to: 132.2, doors: [129.2] }) }]),
  boxOf("1101 13th", [[-478.77, 132.8], [-470.51, 132.8], [-470.58, 138.3], [-472.4, 140.12], [-478.85, 140.05]], y(136) + 4.4, orange, [
    { on: 1, rows: [windows(street, 16.49, [134.11, 135.38, 136.65], 1.14, 1.96)] },
    { on: 2, walls: red, rows: [row(15.69, middle(), glassDoors({ w: 1.25, h: 2.63, deep: 0.16, surround: { wide: 0.085, finish: "whitePaint" }, doors: { leaves: 1, leaf: 2.21, finish: "whitePaint" } }))] },
    { on: 3, walls: "buffAshlar", rows: [windows(["s", 140.1], 16.61, [-476.19, -474.91, -473.63], 1.13, 1.96)] },
  ]),
  chimney({ at: [-487.43, 126.3], size: [0.86, 1.38], foot: 26.9, top: 29.65, style: "plain", walls: red }),
  chimney({ at: [-483.8, 122.6], size: [0.83, 0.86], foot: 25.3, top: 28.49, style: "plain", walls: red }),
  { name: "Belser House", outline: box(-494.74, -481.68, 119.27, 133.05), walls: vermilion, roof: hip({ ...oldRoof, eave: 23.9, pitch: 35, flatAt: 28.03 }),
    bases: [{ to: y(126) + 0.5, finish: "buffAshlar", out: 0.05 }], faces: [
      { on: "e", rows: [windows(["e", -481.68], y(126) + 4.6, [130.4], 1.1, 1.6)] },
      { on: "s", rows: [windows(["s", 133.05], 21.05, [-492.4, -484], 1, 1.72), row(19.57, beside([-488.9, 133.05], [-487.5, 133.05]), arched({ w: 0.86, h: 2.18 })), windows(["s", 133.05], y(126) + 1.4, [-492.4, -484], 1, 1.5), row(level(["s", 133.05], -488.2), beside([-488.2, 133.05]), serviceDoor({ w: 1.5, h: 2.3, doors: { leaves: 1, style: "glazed", finish: "black" } }))] },
      { on: "w", rows: [windows(["w", -494.74], y(126) + 4.6, [121.5, 126, 130.5], 1, 1.5), windows(["w", -494.74], y(126) + 1.6, [121.5, 126, 130.5], 1, 1.5)] },
      { on: "n", rows: [windows(["n", 119.27], y(126) + 4.6, [-491.5, -487], 1, 1.5)] },
    ] },
  { name: "Belser House bay", outline: box(-487.5, -479.74, 119.28, 127.85), walls: vermilion, roof: hip({ ...oldRoof, eave: 23.85 }),
    bases: [{ to: y(126) + 0.5, finish: "buffAshlar", out: 0.05 }], faces: [{ on: "e", rows: [windows(["e", -479.74], y(126) + 4.7, [121.2, 123.4, 126.4], 1.1, 1.5)] }] },
  dormer({ at: [-486.4, 120], faces: "n", foot: 23.2, wide: 4.8, deep: 3.57, sill: 24.49, eave: 26.01, walls: slate,
    roof: shed({ eave: 26.01, falls: "n", pitch: 12, cover: "shingle", gutter: null }), put: storefront({ w: 3.97, h: 1.24, cols: 4, sash: { lights: [2, 3] } }) }),
  dormer({ at: [-488.2, 132.34], faces: "s", foot: 23.2, wide: 5.1, deep: 3.5, sill: 24.4, eave: 25.91, walls: slate,
    roof: shed({ eave: 25.91, falls: "s", pitch: 12, cover: "shingle", gutter: null }), put: storefront({ w: 3.97, h: 1.24, cols: 4, sash: { lights: [2, 3] } }) }),
];
const parts1101: Part[] = [
  // Arched, broken and curving parapets, north to south.
  crest(["e", -470.36], [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [119 + (6.2 * i) / 8, y(122) + 4.4 + 0.75 * Math.sin((Math.PI * i) / 8)] as const), y(122) + 4.2, orange),
  crest(["e", -470.43], [[126, y(129) + 4.4], [128.3, y(129) + 5.3], [128.31, y(129) + 4.8], [130.1, y(129) + 4.8], [130.11, y(129) + 5.3], [132.4, y(129) + 4.4]], y(129) + 4.2, sandstone),
  crest(street, [[133, y(136) + 4.4], [133.8, y(136) + 4.5], [134.6, y(136) + 5], [135.5, y(136) + 5.25], [136.4, y(136) + 5], [137.2, y(136) + 4.5], [138, y(136) + 4.4]], y(136) + 4.2, orange),
  hood(facing(-470.39, y(122) + 3.1, 122, 90), 3.1, 0.93),
  piers(["e", -470.36], [118.86, 125.33], 0.43, 4.52, 0.14, red),
  terrace(-467.96, 137.24, 90, 3.94, true),
  terrace(-474.25, 142.29, 180, 1.18, true),
  terrace(-478.37, 142.29, 180, 2.73, true),
  terrace(-467.96, 133.3, 0, 2.36),
  piers(street, [133.07, 137.94], 0.49, 4.57, 0.11, red),
  piers(["s", 140.1], [-478.43, -472.75], 0.53, 4.52, 0.11, red),
  band(["s", 140.1], -478.7, -472.42, 2.89, 3.23, 1.04, charcoal),
  band(["s", 140.1], -477.85, -473.31, 3.58, 4.31, 0.13, tan),
  ({ sink }) => {
    const door = facing(-471.49, y(136), 139.21, 135);
    block(sink, charcoal, door, [-1.74, 1.74], [2.96, 3.32], [-0.16, 1.04], { back: true });
    for (let i = -6; i <= 6; i++) {
      const u = i * 0.19;
      block(sink, red, door, [u - 0.096, u + 0.096], [4.33, 4.5 + 0.32 * Math.cos(u * 1.26)], [-0.31, 0.03], { back: true });
    }
    if (sink.far) return;
    for (const [f, n] of [[door, 5], [facing(-475.59, 15.74, 140.1, 180), 11], [facing(-470.55, y(136), 135.53, 90), 9]] as const)
      for (let i = 0; i < n; i++) turnedShaft(sink, "whitePaint", f.at((i - (n - 1) / 2) * 0.51, 2.79, 0.84), [[0, 0.032], [0.05, 0.056], [0.12, 0.022], [0.21, 0.022]], 8);
  },
  crest(["s", 140.1], [[-478.8, 20], [-477.6, 20.15], [-476.5, 20.73], [-475.56, 20.86], [-474.7, 20.73], [-473.6, 20.15], [-472.4, 20]], 19.8, orange),
  awning(["e", -470.44], 126.2, 132.2, { cloth: charcoal }),
  band(street, 132.88, 138.34, 2.96, 3.32, 1.04, charcoal),
];
// Follow the actual walls through the recessed lobby and around the cut-off corner at College.
const foxClaim = claim("fox", "1129", "1121", "belser", "1101");
const foxRing = [...ringOf("fox").slice(0, 2), ...foxEntry.corners, ...ringOf("fox").slice(2)];
const foxBlock = hallSite(
  { name: "1101 to 1135 13th Street", floor: 0, walls: orange, masses: [...foxMasses, ...rows1101], parts: [...foxParts, ...parts1101] },
  {
    ...foxClaim,
    rings: wallsOf(foxRing, ringOf("1129"), ringOf("1121"), ringOf("belser"), ...rows1101.slice(0, 3).map(mass => mass.outline)),
    covers: [foxEntry.cover],
  },
);

// South of College Avenue.
const college: Wall = ["n", 164.4];
const thirteenth: Wall = ["e", -470.1];
const t = level(thirteenth, 176);
/** The rounded street corner, cut back from the mapped square one by a guessed 2.4 m. */
const curve = arc(-472.5, 166.75, 2.4, 0, 90, 6);
const flatironsRing: Pt[] = [[-507.99, 164.51], [-474, 164.35], ...curve, [-470.11, 171], [-507.96, 171]];
const flatironsBlock = hallSite(
  {
    name: "Flatirons Theater block", floor: 0, walls: orange,
    masses: [
      boxOf("1091 13th", flatironsRing, 27.47, orange, [
        { on: [2, 3, 4, 5, 6, 7], rows: [row(level(thirteenth, 166.8) + 0.5, middle(), storefront({ w: 0.586, h: 2.5, cols: 1, deep: 0.065, sash: { frame: 0.034, finish: "whitePaint", transom: 0.24 } }))] },
        { on: 1, rows: shopfront(college, { from: -473.91, to: -472.52, frame: "whitePaint" }) },
        { on: 8, rows: shopfront(thirteenth, { from: 167.2, to: 170.6, doors: [169.7], head: 3 }) },
        { on: 0, rows: [...shopfront(college, { from: -479.6, to: -474.16, frame: "whitePaint" }), ...shopfront(college, { from: -487.4, to: -480.6, doors: [-485.7] }), ...shopfront(college, { from: -496.6, to: -488.4, doors: [-494.8] }), ...shopfront(college, { from: -506, to: -497.6, doors: [-501.6] })] },
      ]),
      boxOf("Flatirons auditorium", box(-507.94, -475.05, 171, 180.2), 27.18, orange, [{ on: "w", rows: [back(["w", -507.95], 175)] }]),
      { name: "Flatirons lobby", outline: box(-475.05, -470.09, 171, 180.2), walls: sandstone,
        roof: shed({ falls: "e", eave: 25.56, pitch: 17.9, over: 1.13, overRake: 0, cover: "gravel", edge: "whitePaint", soffit: "whitePaint", gutter: null }), faces: [
        { on: "e", rows: [...shopfront(thirteenth, { from: 171.6, to: 179.6, doors: [174], wide: 1.8, head: 3 }), row(t + 6.03, beside([-470.1, 175.6]), storefront({ w: 6.6, h: 1.42, cols: 5, deep: 0.14, surround: { finish: "concrete", wide: 0.18, foot: true, out: 0.05 } }))] },
      ] },
      boxOf("1087 13th", [[-507.92, 180.2], [-470.07, 180.2], [-470.03, 186.82], [-507.89, 186.99]], 27.47, orange, [
        { on: "e", rows: shopfront(thirteenth, { from: 180.8, to: 186.2, doors: [181.7], head: 3 }) },
      ]),
      // At 1083 only the ridge is measured. Repeat the lower sashes on the upper floor.
      { name: "1083 13th", outline: ringOf("1083"), roof: gable({ ...oldRoof, along: 0, pitch: 17, eave: 24.52 }), walls: stucco, faces: [
        { on: 1, rows: [
          ...[18.93, 21.92].map(h => windows(["e", -476.86], h, [189.51, 194.44], 1.24, 1.52)),
          row(level(["e", -476.86], 191.96), beside([-476.86, 191.96]), glassDoors({ w: 1.14, h: 2.25, surround: { wide: 0.11 }, doors: { leaves: 1, finish: "wood" } })),
        ] },
        { on: 9, rows: [19.23, 22.17].map(h => windows(["w", -497.33], h, [190, 194.27], 1.19, 1.37)) },
      ] },
    ],
    parts: [
      hood(facing(-476.87, 20.51, 191.96, 90), 1.02, 0.84),
      marquee(-470.06, 175.6, 4.23, 1.72, t + 3.56, blue),
      band(thirteenth, 169.49, 171, 3.17, 10.81, 0.14, sandstone),
      band(thirteenth, 180.23, 181.79, 3.17, 10.25, 0.17, sandstone),
      awning(thirteenth, 180.5, 186.58, { cloth: tan, stripe: white, up: 3.28, drop: 0.64 }),
      plant({ at: [-480.74, 175.11], y: 26.54, size: [3.41, 2.47, 4.53] }),
      plant({ at: [-485.56, 175.19], y: 26.56, size: [2.65, 1.52, 3.4] }),
      band(thirteenth, 171.2, 180, 3.3, 5.26, 0.1, "boarding"),
      band(thirteenth, 181, 186.4, 0, 0.45, 0.08, sandstone),
      ...[-477, -484, -492.4, -501.8].map((x) => band(college, x - 2.4, x + 2.4, 3.2, 4.2, 0.12, stucco)),
      ...[-483.3, -500.9].map(x => band(college, x - 2.82, x + 2.82, 5.27, 8.96, 0.115, red)),
      band(college, -507.4, -472.62, 9.5, 9.64, 0.15, tan),
    ],
  },
  { ...claim("flatirons", "1083"), rings: wallsOf([...flatironsRing.slice(0, -2), ...ringOf("flatirons").slice(4)], ringOf("1083")) },
);

// Plain lettering. The same painted board reads from both approaches to Pennsylvania.
const west = (text: string, z: number, w: number, o: Partial<Sign> = {}): Sign =>
  ({ text, at: [-470.5, z], up: 3.65, w, h: 0.66, faces: "e", out: 0.14, ...o });
// Rotate a name round its own centre to follow a diagonal wall or reader board.
function angledName(name: string, text: string, x: number, z: number, h: number, w: number, angle: number, height: number, ink: string, ground: string): Site {
  const sign = shopSigns(name, [west(text, z, w, { at: [x, z], up: h - level(["e", x], z), out: 0.045, h: height, ink, ground })]);
  return { name, build(base, buildings) {
    const model = sign.build!(base, buildings);
    model.group.rotation.y = angle;
    model.group.position.set(x - x * Math.cos(angle) - z * Math.sin(angle), 0, z + x * Math.sin(angle) - z * Math.cos(angle));
    return model;
  } };
}
const cornerName = angledName("The Sink corner entrance", "THE SINK", -471.71, 8.285, 13, 1.41, Math.atan2(2.36, 2.43), 0.68, "#f4ede3", "#231f23");
const marqueeNames = [-1, 1].flatMap(side => [
  angledName("Fox marquee " + side, "FOX THEATRE", -470.47 + 2.76 / 2, 71.8 - side * 7.37 / 2, 17.24, 5.42, side * Math.atan2(2.76, 7.37), 0.74, "#97221e", "#dfdfdb"),
  angledName("Flatirons marquee " + side, "ROSE HILL WINE & SPIRITS", -470.06 + 1.72 / 2, 175.6 - side * 4.23 / 2, t + 4.17, 4.39, side * Math.atan2(1.72, 4.23), 0.79, "#293555", "#dfdfdb"),
]);
const signs = shopSigns("West side of 13th Street", [
  west("THE SINK", 12.34, 2.68, { up: 3.1, h: 0.43, out: 0.09, ground: "#211e21" }),
  { text: "THE SINK", at: [-475, 7.1], up: 3.18, w: 2.94, h: 0.46, faces: "n", ground: "#211e21", out: 0.08 },
  { text: "SUSHI HANA", at: [-502.2, 7.3], up: 3.55, w: 4.4, h: 0.75, faces: "n", out: 0.14 },
  west("THE BOULDER STORE", 18.93, 4.63, { up: 3.55, h: 0.51 }),
  west("STUDY TATTOO", 25.36, 3.79, { up: 3.26, h: 0.52 }),
  west("THE LAB BAR & BITES", 36.18, 4.56, { up: 3.75, out: 0.74, h: 0.67 }),
  west("SUMMIT TACOS", 44, 4.68, { up: 3.72, ground: "#59342a" }),
  west("BLAZING BIRD", 56.5, 4.68, { up: 4.08, h: 0.56, ground: "#8a331e" }),
  west("LOFTS ON THE HILL", 56.5, 4.51, { up: 4.82, h: 0.57, ink: "#4a3834", ground: "#c39a7a" }),
  west("FOX", 71.8, 5.4, { up: 7.14, h: 3.04, out: 0.219, ink: "#a02b23", ground: "#dededf" }),
  west("COREPOWER YOGA", 81.89, 3.37, { up: 3.81, h: 0.59 }),
  west("THE BROSKIS", 88.94, 3.86, { up: 3.34, h: 0.42, out: 2.01 }),
  west("TULAGI", 87, 6.6, { up: 7.31, h: 1.44, out: 0.18, ground: "#50352a" }),
  west("NANA'S DIM SUM", 97.2, 4.32, { out: 0.11 }),
  west("THE FITTER", 106.7, 3.66, { out: 0.11 }),
  west("PECKISH", 113.2, 3.68, { out: 0.91, up: 3.84, h: 0.87, ground: "#7e281f" }),
  west("WILD SIDE", 122, 3.62, { out: 0.18, up: 3.86 }),
  west("SCROOGE BANH MI", 129.2, 4.05, { up: 3.87, ground: "#83261f" }),
  west("THE LOVING CUP", 135.6, 3.82, { up: 3.14, out: 1.07, h: 0.35 }),
  { text: "THE LOVING CUP", at: [-475.58, 140.1], up: 3.06, w: 4.54, h: 0.34, faces: "s", out: 1.07 },
  west("THE STANDARD", 168.14, 2.63, { at: [-470.12, 168.14], out: 0.09, ground: "#eee9da", ink: "#25392c" }),
  west("PRIME NUTRITION", 183.5, 3.4, { at: [-470.05, 183.5], up: 3.82, out: 0.08 }),
  { text: "CHIPOTLE", at: [-492.4, 164.43], up: 3.7, w: 3.56, h: 0.75, faces: "n", out: 0.18, ground: "#8d3a2e" },
]);
export const sites = [sinkBlock, foxBlock, flatironsBlock, signs, cornerName, ...marqueeNames];
