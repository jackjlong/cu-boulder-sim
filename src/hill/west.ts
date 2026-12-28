import { kinsleyFront, kinsleyMasses, kinsleyParts, shops, shopNames, shopDetails, studioDoor } from "./kinsley.ts";
import type { Site } from "../site.ts";
import { arc, arched, balcony, beside, block, box, chimney, dormer, facing, gable, glassDoors, hallSite, hip, middle, paintedRail, plant, punched, railing, row, scanned, serviceDoor, shed, storefront, turnedShaft, type Sink, type Finish, type Frame, type Mass, type Part, type Pt } from "../kit/index.ts";
import { awning, band, boxOf, brick, brown, buffBrick, charcoal, creamBrick, crest, green, level, on, orange, piers, plain, red, shopfront, stucco, tan, white, windows, type Wall } from "./kit.ts";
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

// Bend a rectangular strip in a vertical plane. The bends are shared by
// consecutive segments, including those on the underside of the hoods.
function strip(sink: Sink, finish: Finish, f: Frame, path: readonly Pt[], r: number) {
  const ends = path.map(([u, v], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const theta = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return [[-r, -r], [r, -r], [r, r], [-r, r]].map(([d, w]) => f.at(u - d * Math.sin(theta), v + d * Math.cos(theta), w));
  });
  for (let i = 1; i < ends.length; i++) for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4, a = ends[i - 1], b = ends[i];
    sink.face(finish, [a[j], a[k], b[k], b[j]]);
  }
}

// Corrugated deck on two riveted triangular brackets. The deep hoods over
// The Sink have a second line of suspended heater boxes under the front beam.
function hood(f: Frame, span: number, depth: number, heaters = 0): Part {
  return ({ sink }) => {
    block(sink, "metal", f, [-span, span], [-0.06, 0], [-0.08, depth], { back: true });
    if (sink.far) return;
    for (let u = -span + 0.06; u < span - 0.05; u += 0.15)
      block(sink, "steel", f, [u, u + 0.05], [0, 0.032], [0, depth], { back: true });
    block(sink, "black", f, [-span, span], [-0.17, -0.06], [depth - 0.13, depth], { back: true });
    for (const u of [0.15 - span, span - 0.15]) {
      block(sink, "black", f, [u - 0.1, u + 0.1], [-1.03, -0.06], [-0.1, 0.12]);
      block(sink, "black", f, [u - 0.05, u + 0.05], [-0.16, -0.06], [0, depth - 0.13], { back: true });
      strip(sink, "black", f.shift(u).turned(90), [[0.07, -0.92], [depth - 0.09, -0.11]], 0.048);
      for (const h of [-0.95, -0.38]) for (const d of [-0.069, 0.069])
        block(sink, "metal", f, [u + d - 0.014, u + d + 0.014], [h, h + 0.03], [0.12, 0.144]);
    }
    const lamps = Math.max(1, Math.floor(span * 1.8));
    for (let i = 0; i < lamps; i++) {
      const u = span * ((2 * i + 1) / lamps - 1);
      turnedShaft(sink, "whitePaint", f.at(u, -0.25, depth - 0.19), [[0, 0.064], [0.08, 0.033], [0.19, 0.03]], 8);
    }
    for (let i = 0; i < heaters; i++) {
      const g = f.shift(span * ((2 * i + 1) / heaters - 1), -0.34, depth * 0.6);
      for (const u of [-0.56, 0.56]) block(sink, "metal", g, [u - 0.02, u + 0.02], [0.17, 0.29], [-0.02, 0.02], { back: true });
      block(sink, "black", g, [-0.72, 0.72], [0, 0.18], [-0.12, 0.12], { back: true });
      block(sink, "metal", g, [-0.65, 0.65], [-0.012, 0], [-0.09, 0.09]);
    }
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
const studioEntry = lobby(-470.52, studioDoor, 2.24, 1.08, 2.36);
const loftEntry = lobby(-470.5, 56.49, 5.54, 1.62, 2.79);
const wallsOf = (...rings: (readonly Pt[])[]) => rings.map(ring => ring.map(([x, z]) => ({ x, z })));

// Matching arched rails at the two restaurant corners. The Sink has café
// chairs around small tables. At College, high stools face a narrow counter.
function terrace(x: number, z: number, bearing: number, length: number, seats?: "cafe" | "counter"): Part {
  return ({ sink, low, ground }) => {
    const f = facing(x, 0, z, bearing);
    const point = (u: number, d: number): Pt => [x + f.nz * u + f.nx * d, z - f.nx * u + f.nz * d];
    const height = (u: number) => ground(...point(u, 0));
    const back = seats === "cafe" ? -1.12 : seats ? -0.9 : -0.08;
    low([point(0, back), point(length, back), point(length, 0.06), point(0, 0.06)]);
    if (sink.far) return;
    const n = Math.max(1, Math.round(length / 1.23)), span = length / n;
    for (let i = 0; i <= n; i++) {
      const u = i * span, h = height(u);
      block(sink, "black", f, [u - 0.031, u + 0.031], [h - 0.15, h + 1.04], [-0.032, 0.032], { back: true });
      if (i === n) break;
      const rise = height(u + span) - h;
      const mid = u + span / 2, top = height(mid);
      strip(sink, "black", f, [[u, h + 0.1], [u + span, h + rise + 0.1]], 0.015);
      strip(sink, "black", f, Array.from({ length: 9 }, (_, j) => {
        const t = j / 8;
        return [u + span * t, h + rise * t + 0.84 + 0.18 * Math.sin(t * Math.PI)];
      }), 0.024);
      for (const sign of [-1, 1]) {
        strip(sink, "black", f.shift(mid, top), [[0, 0.1], [sign * 0.17, 0.31], [sign * 0.28, 0.58], [sign * 0.25, 0.8], [0, 1]], 0.011);
      }
      if (!seats) continue;
      if (seats === "counter") {
        block(sink, "wood", f, [u, u + span - 0.01], [top + 0.99, top + 1.05], [-0.44, -0.04], { back: true });
        for (const offset of [-0.19, 0.19]) {
          const arm = f.shift(mid + offset, top).turned(90);
          strip(sink, "black", arm, [[0, 0.93], [-0.16, 0.98], [-0.39, 0.98]], 0.021);
        }
        for (const k of [-0.27, 0.27]) {
          const g = f.shift(mid + k, top, -0.69);
          block(sink, "wood", g, [-0.16, 0.16], [0.72, 0.75], [-0.16, 0.16], { back: true });
          for (const d of [-0.14, 0.14]) {
            const legs = g.shift(0, 0, d);
            strip(sink, "black", legs, [[-0.165, -0.06], [-0.12, 0.71], [0.12, 0.71], [0.165, -0.06]], 0.018);
            block(sink, "black", legs, [-0.15, 0.15], [0.21, 0.235], [-0.012, 0.012], { back: true });
          }
        }
      } else {
        const table = f.shift(mid, ground(...point(mid, -0.55)), -0.55);
        turnedShaft(sink, "black", table.origin, [[-0.04, 0.21], [0.05, 0.21], [0.09, 0.04], [0.71, 0.04], [0.72, 0.36], [0.755, 0.36]], 14, true);
        for (const sign of [-1, 1]) {
          const g = f.shift(mid + sign * 0.43, ground(...point(mid + sign * 0.43, -0.81)), -0.81).turned(sign * 53);
          block(sink, "metal", g, [-0.19, 0.19], [0.42, 0.45], [-0.19, 0.19], { back: true });
          for (const d of [-0.16, 0.16]) {
            block(sink, "black", g, [d - 0.014, d + 0.014], [-0.04, 0.44], [0.15, 0.18], { back: true });
            block(sink, "black", g, [d - 0.014, d + 0.014], [-0.04, 0.8], [-0.18, -0.15], { back: true });
          }
          for (let j = -3; j <= 3; j++)
            block(sink, "black", g, [j * 0.04 - 0.006, j * 0.04 + 0.006], [0.54, 0.8], [-0.177, -0.162], { back: true });
          for (const h of [0.54, 0.62, 0.7, 0.78]) block(sink, "black", g, [-0.18, 0.18], [h, h + 0.019], [-0.18, -0.15], { back: true });
        }
      }
    }
  };
}

// The Sink wraps a tan brick house. Only the faceted base of the old turret survives.
const bays = [-493.7, -490, -486.3, -482.6, -478.9];
const enamel = paintedRail(0xc62f40), rose = paintedRail(0x864547);
const sinkMasses: Mass[] = [
  boxOf("Sink shop", [[-477, 7.11], [-472.89, 7.07], [-470.53, 9.5], [-470.52, 15.21], [-477, 15.21]], 14.55, painted, [
    { on: 2, rows: shopfront(street, { from: 10.05, to: 14.63, sill: 0.59, head: 3.02, frame: "black", transom: 0.26 }) },
    { on: 0, rows: shopfront(penn, { from: -476.77, to: -473.21, sill: 0.59, head: 3.02, frame: "black", transom: 0.26 }) },
    { on: 1, rows: [row(level(["n", 8.2], -471.6), middle(), glassDoors({ w: 1.5, h: 3.05, deep: 0.22, surround: { finish: enamel, wide: 0.105 }, doors: { finish: "black", leaves: 1, leaf: 2.15 } }))] },
  ]),
  ...shops,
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
  // Two pitches meet at the flare. The clipped corner carries a sash
  // under the common eave, with a narrow balcony door just south of it.
  { name: "Sink house", outline: [[-495.94, 13.08], [-479.43, 13.08], [-478.43, 14.08], [-478.43, 23.58], [-495.94, 23.58]],
    foot: 15.36, walls: tan, roof: hip({ ...oldRoof, eave: 18.81, over: 0.73, pitch: 20, edge: rose, soffit: rose }),
    faces: [
      { on: 0, rows: [windows(["n", 13.08], 16.34, [-493, -489.74, -486.61, -483.48, -480.64], 1.01, 1.75)] },
      { on: 1, rows: [row(16.34, middle(), punched({ w: 0.91, h: 1.78, surround: null, sash: { hung: true, finish: "whitePaint" } }))] },
      { on: 2, rows: [
        windows(["e", -478.43], 16.34, [14.89], 0.84, 1.75),
        row(15.73, beside([-478.43, 16.57]), glassDoors({ w: 1.02, h: 2.38, surround: null, doors: { leaves: 1, finish: "wood" } })),
      ] },
      { on: 3, rows: [windows(["s", 23.58], 16.34, [-493, -490.14, -480.52], 1.06, 1.75)] },
    ] },
  { name: "Sink upper hip", outline: box(-495.18, -479.21, 13.86, 22.8), foot: 18.92, walls: tan,
    roof: hip({ ...oldRoof, eave: 19.1, over: 0.04, pitch: 37.6, thick: 0.06 }) },
  { name: "Sink east bay", outline: box(-479.44, -477.84, 18.05, 22.96), foot: 15.38, walls: tan,
    roof: hip({ ...oldRoof, eave: 18.78, pitch: 19, over: 0.61, edge: rose, soffit: rose }),
    faces: [{ on: "e", rows: [row(16.42, middle(), storefront({ w: 2.48, h: 1.67, cols: 1, sash: { finish: "whitePaint", transom: 0.32 } }))] }] },
  { name: "Sink south bay", outline: box(-487.53, -482.11, 22.9, 24.29), foot: 15.38, walls: tan,
    roof: hip({ ...oldRoof, eave: 18.78, pitch: 19, over: 0.66, edge: rose, soffit: rose }),
    faces: [{ on: "s", rows: [windows(["s", 24.29], 16.39, [-486.49, -484.82, -483.15], 0.96, 1.7)] }] },
  chimney({ at: [-478.55, 22.35], size: [0.65, 0.58], top: 21.74, foot: 17.9, style: "plain", walls: tan }),
];

// Each section of the red roof skirt laps the one below. Keep the three
// runs level even as the pavement rises past the south end of the patio.
function sinkSkirt(f: Frame, width: number): Part {
  return ({ sink }) => {
    const r = width / 2;
    for (let i = 0; i < 4; i++) {
      const h = i * 0.15, out = 0.56 - i * 0.13;
      sink.face(enamel, [f.at(-r, h, out), f.at(r, h, out), f.at(r, h + 0.15, out - 0.13), f.at(-r, h + 0.15, out - 0.13)], [0, 1, 0]);
      block(sink, enamel, f, [-r, r], [h - 0.038, h], [0, out + 0.038]);
      for (const sign of [-1, 1]) {
        const u = r * sign;
        sink.face(enamel, [f.at(u, h), f.at(u, h, out), f.at(u, h + 0.15, out - 0.13), f.at(u, h + 0.15)],
          [sign * f.right[0], 0, sign * f.right[2]]);
      }
    }
    block(sink, enamel, f, [-r, r], [0.6, 0.675], [-0.26, 0.09], { back: true });
  };
}

const sinkParts: Part[] = [
  // The umbrella masts pass through the first and last tables.
  ({ sink, ground }) => {
    for (const z of [11.875, 14.455]) {
      const p = [-468.53, ground(-468.53, z), z] as const;
      turnedShaft(sink, "metal", p, [[0.75, 0.025], [2.56, 0.025]], 8, true);
      turnedShaft(sink, enamel, p, [[2.05, 1.08], [2.14, 1.08], [2.47, 0.14], [2.52, 0.046]], 8, true);
      if (!sink.far) turnedShaft(sink, enamel, p, [[2.44, 0.025], [2.11, 1.08]], 8);
    }
  },
  terrace(-467.98, 15.1, 90, 3.87, "cafe"),
  terrace(-470.24, 15.1, 180, 2.26),
  terrace(-467.98, 11.23, 24, 0.78),
  terrace(-473.38, 4.69, 0, 3.57, "cafe"),
  terrace(-476.95, 4.69, 270, 2.27),
  terrace(-472.79, 4.95, 24, 0.646),
  ...[facing(-470.52, 0, 9.77, 90), facing(-470.52, 0, 14.94, 90),
    facing(-476.94, 0, 7.1, 0), facing(-473.05, 0, 7.1, 0)].map((f): Part => ({ sink }) => {
    block(sink, painted, f, [-0.25, 0.25], [10, 14.92], [-0.28, 0.21], { back: true });
    block(sink, enamel, f, [-0.28, 0.28], [14.92, 15.06], [-0.31, 0.25], { back: true });
  }),
  hood(facing(-471.71, 13.96, 8.285, 45.85), 1.12, 1.42, 1),
  hood(facing(-475, 13.94, 7.09, 0), 1.76, 1.74, 2),
  hood(facing(-470.52, 13.95, 12.34, 90), 2.44, 2.24, 2),
  sinkSkirt(facing(-470.52, 14, 12.355, 90), 4.72),
  sinkSkirt(facing(-475, 14, 7.08, 0), 3.44),
  sinkSkirt(facing(-471.71, 14, 8.285, 45.85), 2.49),
  studioEntry.threshold, ...shopDetails,
  railing({ path: [[-496, 16.1, 7.47], [-477.27, 16.1, 7.47], [-477.27, 16.1, 28.43]], high: 0.93, finish: "black", stops: false }),
  ({ sink }) => {
    const corner = facing(-471.71, 10.33, 8.285, 45.85);
    const stack = facing(-478.55, 21.74, 22.35, 90);
    block(sink, "metal", stack, [-0.32, 0.32], [0, 0.08], [-0.35, 0.35], { back: true });
    turnedShaft(sink, "black", stack.origin, [[0.08, 0.3], [0.22, 0.115], [0.33, 0.115]], 6, true);
    block(sink, enamel, corner, [-0.846, 0.846], [2.15, 2.33], [-0.18, 0.018]);
    block(sink, "steel", corner, [-0.77, 0.77], [-0.045, 0.028], [-0.22, 0.045]);
    for (const [f, r] of [[facing(-470.52, 0, 12.34, 90), 2.24], [facing(-475, 0, 7.1, 0), 1.73]] as const) {
      block(sink, enamel, f, [-r, r], [13.27, 13.345], [-0.12, 0.054]);
      block(sink, "metal", f, [-r, r], [10.9, 10.97], [-0.09, 0.09]);
      block(sink, "wood", f, [-r, r], [11.38, 11.44], [-0.16, 0.14], { back: true });
      if (!sink.far) for (const u of [0.09 - r, r - 0.09])
        strip(sink, "black", f.shift(u).turned(90), [[-0.05, 10.89], [0.096, 11.37], [-0.09, 11.37]], 0.022);
    }
    block(sink, "black", corner, [-0.74, 0.74], [2.3, 3.04], [-0.15, 0.02]);
    // The two corners continue the projecting black brick piers around the diagonal.
    for (const side of [-1, 1]) {
      const g = corner.shift(side * 1.45);
      block(sink, painted, g, [-0.23, 0.23], [-0.4, 4.67], [-0.19, 0.21], { back: true });
      block(sink, enamel, g, [-0.26, 0.26], [4.67, 4.81], [-0.22, 0.24], { back: true });
    }
    block(sink, "black", corner, [-0.65, 0.65], [1, 1.08], [-0.23, -0.15]);
    // Bell shades fixed to the two corner piers.
    if (!sink.far) for (const u of [-1.44, 1.44]) {
      const arm = corner.shift(u, 3.58).turned(90);
      block(sink, "steel", corner, [u - 0.046, u + 0.046], [3.525, 3.635], [0.206, 0.249]);
      strip(sink, "steel", arm, [[0.22, 0], [0.29, 0.015], [0.37, 0.16], [0.52, 0.23], [0.66, 0.2], [0.77, 0.12], [0.8, 0]], 0.018);
      turnedShaft(sink, "whitePaint", corner.at(u, 3.31, 0.8), [[0, 0.196], [0.028, 0.196], [0.14, 0.064], [0.29, 0.028]], 10);
      turnedShaft(sink, "limestone", corner.at(u, 3.2, 0.8), [[0, 0.03], [0.05, 0.079], [0.13, 0.079]], 10);
    }
    for (const x of bays) {
      const f = facing(x, 0, 7.2, 0);
      block(sink, orange, f, [-1.77, 1.77], [12.47, 12.89], [0, 0.06]);
      for (const h of [11.04, 12.97, 15.46, 15.78])
        block(sink, "buff", f, [-1.85, 1.85], [h - 0.1, h], [0, 0.14]);
      block(sink, "buff", f, [-2.04, -1.62], [17.14, 17.24], [-0.53, 0.12], { back: true });
      block(sink, tan, f, [-1.99, -1.67], [15.8, 17.14], [-0.48, 0.07], { back: true });
    }
  },
  ...[11.86, 16.18, 20.5, 24.82, 28.27].map((z): Part => ({ sink }) => {
    const f = facing(-477.27, 16.1, z, 90);
    block(sink, tan, f, [-0.2, 0.2], [-0.12, 1.07], [-0.21, 0.21], { back: true });
    block(sink, "buff", f, [-0.24, 0.24], [1.07, 1.15], [-0.24, 0.24], { back: true });
  }),
  ...[-505.3, -499.25].map(x => crest(["n", 7.22], [[x - 2.9, 15.1], [x - 1.65, 15.78], [x + 1.65, 15.78], [x + 2.9, 15.1]], 14.86, buffBrick)),
];

// 1149 has a sectional metal window on the north, and a smaller,
// subdivided shop window and a meter grille on the south.
const silver = paintedRail(0xc2c1b9);
const iron = paintedRail(0x262222);
const brickTrim = plain([0.38, 0.114, 0.06]);
const sash = (z: number, sill: number, head: number, w: number, across = 1, high = 1, metal: Finish = iron) =>
  row(sill, beside([-470.52, z]), storefront({ w, h: head - sill, cols: 1, deep: 0.126,
    fill: { kind: "sash", finish: metal, frame: 0.064, lights: [across, high], bar: metal === silver ? 0.077 : 0.051 } }));
const summit: Mass = {
  name: "1149 13th", outline: box(-489.62, -470.52, 39.2, 48.92), walls: orange,
  roof: shed({ falls: "w", pitch: 3.4, eave: 15.86, over: 0, overRake: 0, cover: "gravel", edge: "metal", gutter: null, caps: null }),
  faces: [{ on: "e", rows: [
    sash(41.36, 12.74, 15.01, 2.82, 2, 4, silver),
    sash(43.17, 12.58, 14.23, 0.56),
    row(y(44.06), beside([-470.52, 44.06]), glassDoors({ w: 1.07, h: 2.23, deep: 0.17,
      surround: { wide: 0.064, out: 0.025, finish: iron }, doors: { finish: paintedRail(0xb83832), leaves: 1, leaf: 2.23 } })),
    sash(44.96, 12.91, 14.23, 0.56),
    sash(45.83, 12.96, 14.3, 0.97, 1, 2),
    sash(47.34, 13.27, 14.3, 1.91),
    sash(46.82, 14.37, 15.12, 2.95, 2),
  ] }],
};

// Two separate screens and counter returns leave the middle clear.
// The finish and spacing of the patio furniture are estimates.
function screenedPatio(z: number, end: number): Part {
  return ({ sink, ground, low }) => {
    const x = -468.26, side = z < 44 ? 1 : -1;
    low(box(x - 0.042, x + 0.044, z - 0.044, end + 0.044));
    const [north, south] = side > 0 ? [z - 0.044, z + 0.86] : [end - 0.86, end + 0.044];
    low(box(-470.51, x, north, south));
    const panel = (f: Frame, length: number, shelf: boolean) => {
      const count = Math.round(length / 1.13), width = length / count;
      for (let i = 0; i <= count; i++) {
        const u = i * width, [px, , pz] = f.at(u, 0), h = ground(px, pz);
        block(sink, iron, f, [u - 0.036, u + 0.036], [h - 0.1, h + 1.09], [-0.035, 0.035], { back: true });
        if (i === count) break;
        const frame = f.shift(u, h);
        block(sink, green, frame, [0, width], [0.14, 0.99], [-0.015, 0.009], { back: true });
        block(sink, shelf ? "wood" : iron, frame, [0, width], [0.99, 1.049], [shelf ? -0.36 : -0.034, 0.04], { back: true });
        if (sink.far) continue;
        for (let j = 1; j < 12; j++)
          block(sink, iron, frame, [j * width / 12 - 0.007, j * width / 12 + 0.007], [0.11, 1], [0.01, 0.026]);
        for (let j = 0; j < 9; j++)
          block(sink, iron, frame, [0, width], [0.11 + j * 0.1, 0.124 + j * 0.1], [0.009, 0.02]);
      }
    };
    panel(facing(x, 0, end, 90), end - z, false);
    panel(facing(side > 0 ? x : -470.51, 0, side > 0 ? z : end, side > 0 ? 0 : 180), 2.25, true);
    if (sink.far) return;
    for (const at of [-469.8, -468.92]) {
      const v = side > 0 ? z + 0.66 : end - 0.66;
      const stool = facing(at, ground(at, v), v, 90);
      turnedShaft(sink, iron, stool.origin, [[-0.03, 0.19], [0.03, 0.19], [0.07, 0.032], [0.71, 0.032]], 10, true);
      turnedShaft(sink, "wood", stool.origin, [[0.71, 0.17], [0.76, 0.17]], 14, true);
    }
  };
}

const summitParts: Part[] = [
  screenedPatio(39.68, 43.2),
  screenedPatio(44.92, 48.42),
  plant({ at: [-476.9, 45.2], y: 16.46, size: [4.6, 1.24, 1.6], kind: "screen" }),
  ({ sink }) => {
    const f = facing(-470.52, 0, 44.06, 90);
    block(sink, orange, f, [-4.86, 4.86], [16.88, 17.31], [-0.28, 0.07], { back: true });
    block(sink, "concrete", f, [-4.87, 4.87], [17.31, 17.4], [-0.31, 0.185], { back: true });
    for (let i = 0; i < 3; i++)
      block(sink, orange, f, [-4.86, 4.86], [17.04 + i * 0.09, 17.13 + i * 0.09], [0.04, 0.09 + i * 0.036]);
    block(sink, brown, f, [-2.99, 2.99], [15.7, 16.77], [-0.01, 0.037]);
    block(sink, iron, f, [-1.98, 1.98], [15.81, 16.65], [0.03, 0.121]);
    // The head is level above the three openings, despite the grade.
    block(sink, iron, f, [-1.25, 1.25], [14.22, 15.16], [-0.05, 0.015]);
    block(sink, iron, f, [1.245, 4.2], [14.99, 15.16], [-0.05, 0.023]);
    block(sink, iron, f, [-4.25, -1.21], [14.28, 14.38], [-0.09, 0.017]);
    for (const [u, sill, head] of [
      [-4.25, 13.25, 15.16], [-2.29, 13.25, 14.36], [-1.25, 12.68, 15.16],
      [-0.58, 12.02, 14.63], [0.58, 12.02, 14.63], [1.23, 12.68, 15.16], [4.19, 12.68, 15.16],
    ]) block(sink, iron, f, [u - 0.05, u + 0.05], [sill, head], [-0.12, 0.042]);
    for (const [a, b, bottom] of [[-1.21, -0.62, 12.16], [0.62, 1.18, 12.09]])
      block(sink, iron, f, [a, b], [bottom, a < 0 ? 12.925 : 12.595], [-0.02, 0.019]);
    block(sink, iron, f, [-1.25, 1.25], [14.58, 14.66], [0, 0.048]);
    block(sink, iron, f, [-4.3, 4.24], [15.12, 15.2], [-0.024, 0.059]);
    block(sink, "dark", f, [-4.14, -2.35], [12.26, 13.11], [0, 0.018]);
    if (sink.far) return;
    for (const [a, b, top] of [[-4.82, 4.82, 15.43], [-4.29, -2.31, 13.26], [-2.31, -1.27, 12.95], [1.22, 4.21, 12.735]]) {
      const n = Math.round((b - a) / 0.079), w = (b - a) / n;
      for (let i = 0; i < n; i++)
        block(sink, brickTrim, f, [a + w * i, a + w * (i + 1) - 0.007], [top - (top > 15 ? 0.222 : 0.124), top], [0, top > 15 ? 0.052 : 0.099]);
    }
    // Crossed slats over the recessed meter.
    for (const sign of [-1, 1]) for (let i = -4; i < 10; i++) {
      const l = Math.max(0, i * 0.19), r = Math.min(1.79, i * 0.19 + 0.85);
      const at = (t: number): Pt => [-4.14 + t, 12.685 + sign * (t - i * 0.19 - 0.425)];
      strip(sink, iron, f.shift(0, 0, 0.055), [at(l), at(r)], 0.021);
    }
    for (const u of [-3.65, 3.65]) {
      const panel = f.shift(u, 16.235);
      block(sink, brown, panel, [-0.35, 0.35], [-0.35, 0.35], [0, 0.065]);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const g = panel.shift(i * 0.21, j * 0.21);
        for (const k of [-0.068, 0, 0.068]) {
          const brick = [k - 0.03, k + 0.03] as const, course = [-0.1, 0.1] as const;
          const across = (i + j) % 2;
          block(sink, brickTrim, g, across ? course : brick, across ? brick : course, [0.065, 0.095]);
        }
      }
    }
    for (const h of [15.72, 16.79]) block(sink, "steel", f, [-2.19, 2.19], [h, h + 0.021], [0.047, 0.068]);
    for (const u of [-1.52, 0, 1.52]) {
      const arm = f.shift(u, 16.8).turned(90);
      strip(sink, "steel", arm, [[0.025, 0], [0.18, 0.05], [0.34, 0.21], [0.48, 0.24], [0.59, 0.19], [0.64, 0.05]], 0.017);
      turnedShaft(sink, "steel", arm.at(0.64, -0.096), [[0, 0.152], [0.031, 0.147], [0.097, 0.069], [0.146, 0.043]], 12, true);
      turnedShaft(sink, "whitePaint", arm.at(0.64, -0.104), [[0, 0.111], [0.012, 0.111]], 12, true);
    }
    for (const u of [-1.58, 1.58]) {
      block(sink, "steel", f, [u - 0.126, u + 0.126], [15.63, 15.75], [0, 0.103]);
      for (const d of [-0.075, 0.075])
        turnedShaft(sink, silver, f.at(u + d, 15.54, 0.13), [[0, 0.071], [0.08, 0.072], [0.139, 0.024]], 8, true);
    }
  },
];

const clayBoard = plain([0.31, 0.103, 0.063]);
const roseBoard = plain([0.29, 0.095, 0.09]);
const labMasses: Mass[] = [
  ...kinsleyMasses,
  summit,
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
  ...kinsleyParts,
  terrace(-469.27, 34.98, 90, 6.1, "cafe"),
  terrace(-471.26, 28.88, 180, 1.99),
  terrace(-469.27, 37.65, 90, 1.03),
  terrace(-469.27, 37.65, 0, 1.34),
  // Each side display has six lights in its transom, against seven over the entry.
  band(street, 49.15, 63.84, 3.48, 3.69, 0.1, buffBrick),
  ({ sink }) => {
    if (sink.far) return;
    const f = facing(-470.5, 0, 56.49, 90);
    for (const z of [51.46, 61.56]) {
      const g = f.shift(56.49 - z);
      block(sink, tan, g, [-1.98, 1.98], [13.19, 13.29], [-0.03, 0.15]);
      for (const k of [-1, 0, 1]) {
        const u = k * 1.31;
        block(sink, "whitePaint", g, [u - 0.025, u + 0.025], [15.39, 15.95], [-0.253, -0.19]);
      }
    }
    for (const u of [-2.59, -0.92, 0.92, 2.59]) {
      const width = Math.abs(u) === 0.92 ? 0.25 : 0.14;
      block(sink, "whitePaint", f, [u - width, u + width], [12.73, 15.03], [-1.65, -1.56]);
      block(sink, "glass", f, [u - width + 0.04, u + width - 0.04], [12.86, 14.96], [-1.56, -1.55]);
    }
    for (const u of [-2.42, 2.42]) block(sink, buffBrick, f, [u - 0.05, u + 0.05], [17.04, 17.76], [0, 0.12]);
    for (const v of [17, 17.76]) block(sink, buffBrick, f, [-2.47, 2.47], [v, v + 0.08], [0, 0.12]);
  },
  band(street, 53.1, 59.9, 5.2, 5.35, 0.11, creamBrick),
  ...summitParts,
  crest(street, [[53, 18.03], [53.01, 18.47], [60, 18.47], [60.01, 18.03]], 17.35, orange),
  ...[50.0, 60.19].map(z => awning(street, z, z + 2.74, { up: 5.29, out: 0.43, drop: 0.16, cloth: tiles })),
  ...[49.5, 63.47].map(z => band(street, z - 0.43, z + 0.43, 4.3, 5.31, 0.08, tan)),
];

const sinkBlock = hallSite(
  { name: "1143 to 1165 13th Street", floor: 0, walls: orange, masses: [...sinkMasses, ...labMasses], parts: [...sinkParts, ...labParts] },
  {
    ...claim("sink", "1149", "1143"),
    rings: wallsOf([...ringOf("sink").slice(0, 3), ...studioEntry.corners, ...ringOf("sink").slice(3)], [ringOf("1149")[0], ...kinsleyFront, ...ringOf("1149").slice(2)], [...ringOf("1143").slice(0, 3), ...loftEntry.corners, ...ringOf("1143").slice(3)]),
    covers: [studioEntry.cover, loftEntry.cover],
  },
);

// The Fox Theatre and its neighbours.

// Two folding faces meet above the centre of the doors. The ribs carry the changeable letters.
// Both theatres still have a marquee, though their trim and pitches differ.
const blue = plain([0.04, 0.095, 0.23]);
type Marquee = { x: number; z: number; span: number; end: number; nose: number; foot: number; trim: Finish };
const foxBoard: Marquee = { x: -470.47, z: 71.8, span: 7.37, end: 1.36, nose: 3.08, foot: 16.48, trim: white };
function marquee({ x, z, span, end, nose, foot, trim }: Marquee): Part {
  return ({ sink }) => {
    const f = facing(x, foot, z, 90);
    const w = Math.hypot(span, nose - end), angle = Math.atan2(nose - end, span) * 180 / Math.PI;
    for (const side of [-1, 1]) {
      const g = f.shift(0, 0, nose).turned(-side * angle);
      const range = (a: number, b: number): [number, number] => side > 0 ? [a, b] : [-b, -a];
      block(sink, white, g, range(0, w), [0, 1.24], [-0.12, 0]);
      block(sink, trim, g, range(0, w), [1.24, 1.61], [-0.12, 0.025]);
      block(sink, steel, g, range(0, w), [-0.07, 0.02], [-0.13, 0.036]);
      const cheek = f.shift(side * span).turned(-side * 90);
      block(sink, trim, cheek, range(-end, 0), [-0.07, 1.61], [-0.13, 0], { back: true });
      if (sink.far) continue;
      for (let i = 1; i <= 5; i++) block(sink, steel, g, range(0, w), [i * 0.206, i * 0.206 + 0.019], [0, 0.024]);
      for (let u = w / 4; u <= w; u += w / 4)
        block(sink, trim, g, range(u - 0.035, u), [0, 1.25], [0, 0.033]);
      if (trim === white) for (let u = 0.1; u < w; u += 0.19) for (const h of [1.35, 1.5]) {
        block(sink, "metal", g, range(u - 0.034, u + 0.034), [h - 0.034, h + 0.034], [0.025, 0.048]);
        block(sink, "whitePaint", g, range(u - 0.023, u + 0.023), [h - 0.023, h + 0.023], [0.048, 0.086]);
      }
      for (let u = 0.37; u < w - 0.32; u += 0.67)
        turnedShaft(sink, "whitePaint", g.at(side * u, -0.12, -0.28), [[0, 0.003], [0.01, 0.064], [0.06, 0.086]], 8);
    }
    for (const h of [-0.07, 1.61]) sink.face(h < 0 ? charcoal : steel,
      [f.at(-span, h), f.at(-span, h, end), f.at(0, h, nose), f.at(span, h, end), f.at(span, h)], [0, h, 0]);
    if (!sink.far) block(sink, trim, f, [-0.036, 0.036], [-0.07, 1.61], [nose - 0.14, nose + 0.044]);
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
    { on: "e", rows: [
      row(y(110.69), beside([-470.48, 110.69]), glassDoors({ w: 1.86, h: 2.94, deep: 0.32, surround: null, doors: { finish: "black" } })),
      row(y(113.55) + 0.54, beside([-470.48, 113.55]), storefront({ w: 3.55, h: 2.36, cols: 4, stoneFinish: "black", sash: { finish: "black", transom: 0.17 } })),
      row(y(116.12), beside([-470.48, 116.12]), glassDoors({ w: 1.1, h: 2.78, surround: null, doors: { leaves: 1, finish: "black" } })),
    ] },
  ]),
];
const foxParts: Part[] = [
  foxEntry.threshold,
  plant({ at: [-491, 71.5], y: 21.9, size: [7.8, 1.14, 2.6] }),
  plant({ at: [-494.5, 77.82], y: 20.72, size: [3.35, 1.35, 1.63] }),
  marquee(foxBoard),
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
    if (!sink.far) {
      for (const u of [-0.63, -0.29, 0.29, 0.63])
        block(sink, steel, booth, [u - 0.022, u + 0.022], [1, 2.79], [0.34, 0.405]);
      for (const h of [1.01, 2.74]) block(sink, steel, booth, [-0.65, 0.65], [h, h + 0.042], [0.35, 0.405]);
      block(sink, "dark", booth, [-0.195, 0.195], [1.05, 1.14], [0.36, 0.38]);
      block(sink, "metal", booth, [-0.24, 0.24], [1.14, 1.17], [0.36, 0.45]);
      // Metal lintel and jambs frame the recessed lobby.
      block(sink, steel, f, [-2.9, 2.9], [16.26, 16.37], [-0.06, 0.055]);
      for (const u of [-2.86, 2.86]) block(sink, steel, f, [u - 0.034, u + 0.034], [y(71.8), 16.26], [-0.07, 0.05]);
    }
    for (const u of [3.37, 4.12, 4.87]) block(sink, "black", f, [u - 0.3, u + 0.3], [15.06, 15.52], [0, 0.04]);
  },
  band(street, 79.47, 94.3, 6.42, 8.14, 0.14, sandstone),
  band(street, 79.44, 94.34, 8.14, 8.26, 0.2, "limestone"),
  awning(street, 79.86, 81.55, { cloth: charcoal, up: 3.51, drop: 0.42 }),
  ({ sink }) => {
    // Tulagi's metal lip wraps around the far end. The canopy reaches
    // furthest into the street near 92 m, not over the centre of the doors.
    const f = facing(-470.47, 16.81, 93.9, 90);
    const outline = [[0.51, 0], [0.51, 1.88], [0.61, 2.49], [0.87, 3.1], [1.2, 3.62],
      [1.65, 3.9], [2.12, 3.96], [2.7, 3.85], [12.23, 1.28], [12.56, 1.06], [12.65, 0.67], [12.65, 0]];
    for (const h of [0, 0.21]) sink.face(steel, outline.map(([u, d]) => f.at(u, h, d)), [0, h ? 1 : -1, 0]);
    for (let i = 1; i < outline.length; i++) {
      const [a, d] = outline[i - 1], [b, e] = outline[i];
      sink.face(steel, [f.at(a, 0, d), f.at(b, 0, e), f.at(b, 0.21, e), f.at(a, 0.21, d)], [b - a, 0, e - d]);
    }
    const board = f.shift(4.96, 0, 3.26).turned(-15.09);
    block(sink, charcoal, board, [-2.03, 2.03], [-0.12, 0.34], [-0.22, 0.04], { back: true });
    if (!sink.far) for (const u of [2.2, 5.4, 8.6, 11.8])
      turnedShaft(sink, "whitePaint", f.at(u, -0.055, 3.88 - u * 0.27), [[0, 0.002], [0.02, 0.08], [0.06, 0.095]], 8);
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
  ...[99.85, 104.15].map((z): Part => ({ sink }) => {
    const f = facing(-470.48, y(102), z, 90);
    block(sink, steel, f, [-0.05, 0.05], [2.27, 3.12], [0, 0.11]);
    strip(sink, steel, f.turned(90), [[0.08, 2.3], [0.89, 3.07]], 0.04);
  }),
  band(street, 94.6, 109, 3.25, 4.1, 0.07, charcoal),
  // Full mansard with a sign band at 1119.
  ({ sink }) => {
    const f = facing(-470.5, 0, 117.1, 90), at = y(113);
    sink.face("shingle", [f.at(0, at + 3.2, 0.9), f.at(7.8, at + 3.2, 0.9), f.at(7.8, at + 4.7, 0.02), f.at(0, at + 4.7, 0.02)], [1, 1, 0]);
    sink.face("whitePaint", [f.at(0, at + 3.2, 0), f.at(7.8, at + 3.2, 0), f.at(7.8, at + 3.2, 0.9), f.at(0, at + 3.2, 0.9)], [0, -1, 0]);
    for (const [u, s] of [[0, -1], [7.8, 1]] as const) sink.face("shingle", [f.at(u, at + 3.2, 0), f.at(u, at + 3.2, 0.9), f.at(u, at + 4.7, 0.02)], [0, 0, -s]);
  },
  band(street, 109.3, 117.16, 3.03, 3.2, 1.01, charcoal),
  band(street, 110.93, 115.48, 3.4, 4.28, 0.87, charcoal),
  plant({ at: [-482, 87], y: 21.75, size: [3, 1.4, 2] }),
  plant({ at: [-484, 102], y: 18.28, size: [2.2, 1.1, 1.6] }),
];

// 1101 to 1111, three shop fronts of about 1950 before Belser House.
const vermilion = brick([0.36, 0.071, 0.065], [0.235, 0.059, 0.045]);
const corner: Pt[] = [[-478.61, 118.49], [-470.37, 118.57], [-470.44, 125.6], [-478.69, 125.6]];
const lintel = { finish: "buffRock", high: 0.17, out: 0.06, horn: 0.09 } as const;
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
      { on: "s", rows: [
        row([17.12, 21.05], beside([-484, 133.05]), punched({ w: 1, h: 1.72, surround: null, lintel, sash: { hung: true, lights: [1, 1], finish: "whitePaint" } })),
        row([17.12, 21.05], beside([-492.4, 133.05]), storefront({ w: 1.79, h: 1.51, cols: 2, lintel, sill: { finish: "buffRock" }, sash: { lights: [2, 2], transom: 0, finish: "whitePaint" } })),
        row(19.57, beside([-488.9, 133.05], [-487.5, 133.05]), arched({ w: 0.86, h: 2.18, surround: { stones: 11, finish: "buffRock" }, sill: null })),
        ...shopfront(["s", 133.05], { from: -489.5, to: -486.9, doors: [-488.2], head: 2.66, sill: 0.23 }),
      ] },
      // West entrance and upper segmental arches. Placement inferred from the bay spacing.
      { on: "w", rows: [
        row(16.08, beside([-494.74, 126]), glassDoors({ w: 1.27, h: 2.71, head: "segment", rise: 0.24, surround: { finish: red, wide: 0.13 }, doors: { leaves: 1 } })),
        row([17.18, 20.92], beside([-494.74, 121.5], [-494.74, 130.5]), punched({ w: 1, h: 1.68, head: "segment", rise: 0.18, surround: { finish: red }, sash: { finish: "whitePaint", lights: [1, 1], hung: true } })),
        windows(["w", -494.74], 20.92, [126], 1, 1.68),
      ] },
      { on: "n", rows: [windows(["n", 119.27], y(126) + 4.6, [-491.5, -487], 1, 1.5)] },
    ] },
  { name: "Belser House bay", outline: box(-487.5, -479.74, 119.28, 127.85), walls: vermilion, roof: hip({ ...oldRoof, eave: 23.85 }),
    bases: [{ to: y(126) + 0.5, finish: "buffAshlar", out: 0.05 }], faces: [
      { on: "e", rows: [
        row(20.67, beside([-479.74, 121.2]), punched({ w: 1.1, h: 1.63, surround: null, lintel, sash: { hung: true, lights: [1, 1], finish: "whitePaint" } })),
        row(20.67, beside([-479.74, 125.1]), storefront({ w: 4.37, h: 1.63, cols: 4, sill: { finish: "buffRock" }, sash: { lights: [2, 3], transom: 0, finish: "whitePaint" } })),
      ] },
      { on: "s", rows: [row(20.67, beside([-480.71, 127.85]), storefront({ w: 1.39, h: 1.63, cols: 2, sill: { finish: "buffRock" }, sash: { lights: [2, 3], transom: 0, finish: "whitePaint" } }))] },
    ] },
  dormer({ at: [-492.68, 125.97], faces: "w", foot: 24.1, wide: 5.9, deep: 3.08, sill: 24.46, eave: 26.11, walls: slate,
    roof: shed({ eave: 26.11, falls: "w", pitch: 9, cover: "shingle", gutter: null }), put: storefront({ w: 4.93, h: 1.29, cols: 5, sash: { lights: [2, 3], transom: 0 } }) }),
  dormer({ at: [-486.4, 120], faces: "n", foot: 23.2, wide: 4.8, deep: 3.57, sill: 24.49, eave: 26.01, walls: slate,
    roof: shed({ eave: 26.01, falls: "n", pitch: 12, cover: "shingle", gutter: null }), put: storefront({ w: 3.97, h: 1.24, cols: 4, sash: { lights: [2, 3] } }) }),
  dormer({ at: [-488.2, 132.34], faces: "s", foot: 23.2, wide: 5.1, deep: 3.5, sill: 24.4, eave: 25.91, walls: slate,
    roof: shed({ eave: 25.91, falls: "s", pitch: 12, cover: "shingle", gutter: null }), put: storefront({ w: 3.97, h: 1.24, cols: 4, sash: { lights: [2, 3] } }) }),
];
const parts1101: Part[] = [
  ({ sink }) => {
    const f = facing(-488.2, 0, 133.05, 180);
    block(sink, "buffRock", f, [-1.43, 1.43], [19.32, 19.57], [-0.04, 0.23]);
  },
  // Arched, broken and curving parapets, north to south.
  crest(["e", -470.36], [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [119 + (6.2 * i) / 8, y(122) + 4.4 + 0.75 * Math.sin((Math.PI * i) / 8)] as const), y(122) + 4.2, orange),
  crest(["e", -470.43], [[126, y(129) + 4.4], [128.3, y(129) + 5.3], [128.31, y(129) + 4.8], [130.1, y(129) + 4.8], [130.11, y(129) + 5.3], [132.4, y(129) + 4.4]], y(129) + 4.2, sandstone),
  crest(street, [[133, y(136) + 4.4], [133.8, y(136) + 4.5], [134.6, y(136) + 5], [135.5, y(136) + 5.25], [136.4, y(136) + 5], [137.2, y(136) + 4.5], [138, y(136) + 4.4]], y(136) + 4.2, orange),
  hood(facing(-470.39, y(122) + 3.1, 122, 90), 3.1, 0.93),
  piers(["e", -470.36], [118.86, 125.33], 0.43, 4.52, 0.14, red),
  terrace(-467.96, 137.24, 90, 3.94, "counter"),
  terrace(-474.25, 142.29, 180, 1.18, "counter"),
  terrace(-478.37, 142.29, 180, 2.73, "counter"),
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
    // A shallow upper panel on College, lit by three arched metal arms.
    for (const side of [-1, 1]) {
      const f = side === 1 ? facing(-475.58, 15.74, 140.1, 180) : facing(-470.52, y(136), 135.6, 90);
      for (const h of [3.65, 4.37]) block(sink, red, f, [-1.97, 1.97], [h, h + 0.09], [-0.02, 0.16]);
      for (const u of [-1.22, 0, 1.22]) {
        strip(sink, "black", f.shift(u, 4.43).turned(90), [[0, 0], [0.27, 0.19], [0.43, 0.21], [0.6, 0.14], [0.71, -0.03]], 0.016);
        turnedShaft(sink, "black", f.at(u, 4.22, 0.71), [[0, 0.15], [0.12, 0.06], [0.2, 0.02]], 10);
      }
    }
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
const flatironsBoard: Marquee = { x: -470.06, z: 175.6, span: 4.23, end: 0.39, nose: 1.47, foot: t + 3.56, trim: blue };
const flatironsBlock = hallSite(
  {
    name: "Flatirons Theater block", floor: 0, walls: orange,
    masses: [
      boxOf("1091 13th", flatironsRing, 27.47, orange, [
        { on: [2, 3, 4, 5, 6, 7], rows: [row(level(thirteenth, 166.8) + 0.5, middle(), storefront({ w: 0.586, h: 2.5, cols: 1, deep: 0.065, sash: { frame: 0.025, finish: "whitePaint", transom: 0.24 } }))] },
        { on: 1, rows: shopfront(college, { from: -473.91, to: -472.52, frame: "whitePaint" }) },
        { on: 8, rows: shopfront(thirteenth, { from: 166.81, to: 170.6, doors: [169.7], frame: "whitePaint", head: 3, transom: 0.24 }) },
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
      // The upper gable stops well short of the street. Retain the surveyed
      // plan below and allow room for a door under the lower roof. Sashes inferred.
      { name: "1083 entry", outline: ringOf("1083"), roof: scanned([[-488.1, 23.99, 192, 17.1, 90], [-488.1, 23.99, 192, 17.1, 270]], { ...oldRoof, over: 0.22 }), walls: stucco, faces: [
        { on: 1, rows: [
          windows(["e", -476.86], 18.73, [189.51, 194.44], 1.24, 1.32),
          row(level(["e", -476.86], 191.96), beside([-476.86, 191.96]), glassDoors({ w: 1.14, h: 2.15, surround: { wide: 0.08 }, doors: { leaves: 1, finish: "wood", leaf: 2.15 } })),
        ] },
        { on: 9, rows: [windows(["w", -497.33], 19.23, [190, 194.27], 1.19, 1.37)] },
      ] },
      { name: "1083 upper floor", outline: [[-495.86, 187.7], [-480.36, 187.64], [-480.36, 198.29], ...ringOf("1083").slice(5, 9), [-495.86, 197.02]],
        foot: 20.65, walls: stucco, roof: scanned([[-488.1, 27.57, 192, 18.2, 90], [-488.1, 27.57, 192, 18.2, 270]], { ...oldRoof, over: 0.34, overRake: 0.18 }),
        faces: [
          { on: 1, rows: [windows(["e", -480.36], 21.92, [189.51, 194.44], 1.24, 1.52)] },
          { on: 7, rows: [windows(["w", -495.86], 22.17, [190, 194.27], 1.19, 1.37)] },
        ] },
    ],
    parts: [
      marquee(flatironsBoard),
      // Stone plinth and white mullions turn the corner below one continuous transom.
      ({ sink }) => {
        const base = level(thirteenth, 166.8);
        for (let i = 1; i < curve.length; i++) {
          const [a, b] = curve[i - 1], [c, d] = curve[i];
          const f = facing((a + c) / 2, base, (b + d) / 2, (i - 0.5) * 15);
          block(sink, sandstone, f, [-0.32, 0.32], [-0.43, 0.48], [-0.13, 0.032]);
          block(sink, "whitePaint", f, [-0.32, 0.32], [0.48, 0.53], [-0.06, 0.048]);
          block(sink, "whitePaint", f, [-0.32, 0.32], [2.37, 2.43], [-0.066, 0.031]);
          for (const u of [-0.311, 0.311]) block(sink, "whitePaint", f, [u - 0.018, u + 0.018], [0.53, 3.01], [-0.061, 0.025]);
        }
      },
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
function angledName(name: string, text: string, x: number, z: number, h: number, w: number, angle: number, height: number, ink: string, ground: string, below: Sign[] = []): Site {
  const sign = shopSigns(name, [west(text, z, w, { at: [x, z], up: h - level(["e", x], z), out: 0.045, h: height, ink, ground }), ...below]);
  return { name, build(base, buildings) {
    const model = sign.build!(base, buildings);
    model.group.rotation.y = angle;
    model.group.position.set(x - x * Math.cos(angle) - z * Math.sin(angle), 0, z + x * Math.sin(angle) - z * Math.cos(angle));
    return model;
  } };
}
const cornerName = angledName("The Sink corner entrance", "THE SINK", -471.71, 8.285, 13, 1.41, Math.atan2(2.36, 2.43), 0.68, "#f4ede3", "#231f23", [
  west("1165", 8.285, 0.59, { at: [-471.71, 8.285], up: 12.57 - level(["e", -471.71], 8.285), out: 0.045, h: 0.153, ink: "#fff4df", ground: "#b32631" }),
]);
function boardNames(board: Marquee, name: string, text: string, width: number, ink: string) {
  const { x, z, end, nose, foot, span } = board;
  return [-1, 1].map(side => angledName(name + side, text, x + (nose + end) / 2, z - side * span / 2,
    foot + 0.62, width, side * Math.atan2(nose - end, span), 0.71, ink, "#dfdfdb"));
}
const marqueeNames = [
  angledName("Tulagi canopy", "THE BROSKIS", -467.21, 88.94, 16.92, 3.87, 15.09 * Math.PI / 180, 0.42, "#f3ead8", "#2b2a2c"),
  ...boardNames(foxBoard, "Fox marquee ", "FOX THEATRE", 5.42, "#97221e"),
  ...boardNames(flatironsBoard, "Flatirons marquee ", "ROSE HILL WINE & SPIRITS", 4.08, "#293555"),
];
const signs = shopSigns("West side of 13th Street", [
  west("THE SINK", 12.34, 2.68, { up: 3.1, h: 0.43, out: 0.09, ground: "#211e21" }),
  { text: "THE SINK", at: [-475, 7.1], up: 3.18, w: 2.94, h: 0.46, faces: "n", ground: "#211e21", out: 0.08 },
  { text: "SUSHI HANA", at: [-502.2, 7.3], up: 3.55, w: 4.4, h: 0.75, faces: "n", out: 0.14 },
  ...shopNames,
  west("SUMMIT TACOS", 44.06, 3.92, { up: 16.23 - y(44.06), h: 0.8, out: 0.117, ground: "#71362b" }),
  west("BLAZING BIRD", 56.5, 4.68, { up: 4.08, h: 0.56, ground: "#8a331e" }),
  west("LOFTS ON THE HILL", 56.5, 4.51, { up: 4.82, h: 0.57, ink: "#4a3834", ground: "#c39a7a" }),
  west("FOX", 71.8, 5.4, { up: 7.14, h: 3.04, out: 0.219, ink: "#a02b23", ground: "#dededf" }),
  west("COREPOWER YOGA", 81.89, 3.37, { up: 3.81, h: 0.59 }),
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
