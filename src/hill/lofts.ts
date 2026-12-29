import { beside, block, box, facing, flat, glassDoors, middle, paintedRail, plant, row, serviceDoor, storefront, turnedShaft, type Finish, type Frame, type Mass, type Part, type Sink } from "../kit/index.ts";
import { boxOf, brick, buffBrick, level, plain, stucco, windows } from "./kit.ts";
import { metalLetters, strip } from "./metal.ts";
import type { Sign } from "./signs.ts";

// Lofts on the Hill. The entry dimensions are estimated from the three
// doors and the glass around both returns. The landing rises to the south.
export const loftPorch = [-470.5, 56.49, 4.88, 2.67, 2.71] as const;
const [x, z, width, depth, height] = loftPorch;
const sill = level(["e", x], z);
const head = sill + height;
const metal = paintedRail(0x62453e);
const aluminum = paintedRail(0xbebbb1);
const wall = brick([0.255, 0.104, 0.067], [0.49, 0.43, 0.375]);
const buff = plain([0.58, 0.45, 0.29]);
const tile = plain([0.4, 0.154, 0.097]);
const bays = [
  { z: 50.69, x: -476.06, solid: true, finish: plain([0.34, 0.12, 0.081]) },
  { z: 53.74, x: -475.57, solid: false, finish: plain([0.32, 0.094, 0.051]) },
  { z: 59.17, x: -475.57, solid: false, finish: plain([0.28, 0.078, 0.075]) },
  { z: 62.22, x: -476.06, solid: true, finish: plain([0.34, 0.14, 0.108]) },
];
const deck = 20.05;
const side = (w: number, h: number, lights: number) => storefront({ w, h, cols: 1, deep: 0.122,
  fill: { kind: "sash", finish: aluminum, frame: 0.047, lights: [lights, 1], bar: 0.062, glass: "glassOffice" } });
export const loftMasses: Mass[] = [
  { name: "1143 13th", outline: box(-489.62, x, 48.92, 64.04), walls: wall,
    roof: flat({ y: 17.02, parapet: 0.49, copingHigh: 0.06, coping: "concrete", cover: "gravel" }),
    faces: [{ on: "e", rows: [
      row(13.27, beside([x, 51.49], [x, 61.49]), storefront({ w: 4.28, h: 16.04 - 13.27, cols: 1, deep: 0.12,
        sill: { high: 0.085, finish: buffBrick, out: 0.06 }, fill: { kind: "sash", finish: aluminum, lights: [3, 1],
          transom: 0.22, upper: [6, 1], bar: 0.063, frame: 0.05, glass: "glassOffice" } })),
      row(sill, middle(), { w: width, h: height, deep: 0.15, surround: null, fill: { kind: "room", deep: depth, walls: wall, floor: "concrete", ceiling: "whitePaint",
        back: [
          ...[0.86, 2.44, 4.02].map(at => ({ at, put: glassDoors({ w: 1.03, h: 2.23, deep: 0.085, surround: null, doors: { leaves: 1, leaf: 2.23, finish: aluminum } }) })),
          ...[1.65, 3.23].map(at => ({ at, sill: 0.115, put: side(0.43, 2.115, 1) })),
        ],
      } }),
      row(head + 0.16, middle(), side(width, 16.04 - head - 0.16, 7)),
    ] }] },
  boxOf("Flats behind 1143", box(-507.32, -478.13, 48.94, 64.04), 23.68, stucco, [
    { on: "e", rows: [17.35, deck].map(h => row(h, middle(), glassDoors({ w: 1.22, h: 2.19, surround: null, doors: { leaves: 1 } }))) },
    { on: "w", rows: [...[17.51, deck].map(h => windows(["w", -507.32], h, [50.55, 54.3, 58.6, 62.34], 1.44, 1.79, "metal")),
      row(level(["w", -507.32], 56.5), middle(), serviceDoor())] },
  ]),
  ...bays.map(b => boxOf("Loft bay", box(-478.27, b.x, b.z - 1.525, b.z + 1.525), b.solid ? 22.99 : 23.68, b.finish, [
    { on: "e", rows: [17.48, deck + 0.025].map(h => row(h, middle(), side(1.99, 2.22, 2))) },
  ])),
];

// Three raised sections with corbelled caps. Paired half-round tile runs
// sit on the lower wall between them, with their ends open to the street.
const parapet: Part = ({ sink }) => {
  const f = facing(x, 0, z, 90);
  for (const [a, b, top] of [[-7.565, -5.64, 18.29], [-2.99, 2.99, 18.46], [5.64, 7.565, 18.29]]) {
    block(sink, wall, f, [a, b], [17.4, top - 0.23], [-0.32, 0.049], { back: true });
    for (let i = 0; i < 3; i++)
      block(sink, i < 2 ? buffBrick : "concrete", f, [a - i * 0.02, b + i * 0.02], [top - 0.23 + i * 0.077, top - 0.153 + i * 0.077], [-0.36, 0.081 + i * 0.038], { back: true });
  }
  block(sink, buff, f, [-7.56, 7.56], [16.04, 16.25], [0, 0.036]);
  for (const u of [-6.64, 6.64]) {
    block(sink, buffBrick, f, [u - 0.233, u + 0.233], [17.02, 17.49], [0, 0.051]);
    if (!sink.far) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 3; k++) {
      const g = f.shift(u + i * 0.216 - 0.108, 17.142 + j * 0.216);
      const p = [k * 0.072 - 0.105, k * 0.072 - 0.041] as const;
      block(sink, buff, g, i === j ? p : [-0.104, 0.104], i === j ? [-0.104, 0.104] : p, [0.05, 0.066]);
    }
  }
  for (const a of [-5.64, 2.99]) {
    block(sink, tile, f, [a, a + 2.65], [17.43, 17.53], [-0.2, 0.32], { back: true });
    if (sink.far) continue;
    for (let i = 0; i < 12; i++) {
      const p = (j: number, d: number) => f.at(a + (i + j / 6) * 2.65 / 12, 17.53 + 0.07 * Math.sin(j * Math.PI / 6) + d * 0.19, 0.36 - d * 0.55);
      for (let j = 0; j < 6; j++) sink.face(tile, [p(j, 0), p(j + 1, 0), p(j + 1, 1), p(j, 1)], [0, 1, 0]);
    }
  }
  for (const u of [-2.52, 2.52]) block(sink, buffBrick, f, [u - 0.039, u + 0.039], [16.92, 17.57], [0, 0.091]);
  for (const h of [16.92, 17.51]) block(sink, buffBrick, f, [-2.56, 2.56], [h, h + 0.071], [0, 0.094]);
  if (sink.far) return;
  metalLetters(sink, "whitePaint", f.shift(0, 17.25, 0.1), "LOFTS ON THE HILL", 4.55, 0.287, 0.124);
  for (let i = -94; i <= 94; i++)
    block(sink, buffBrick, f, [i * 0.0797 - 0.036, i * 0.0797 + 0.036], [16.044, 16.246], [0.03, 0.051]);
  for (const u of [-0.87, 0.87]) {
    block(sink, "black", f, [u - 0.055, u + 0.055], [16.47, 16.64], [0, 0.067]);
    strip(sink, "black", f.shift(u, 16.56).turned(90), [[0, 0], [0.33, -0.06], [0.44, 0.015]], 0.023);
    block(sink, "black", f, [u - 0.098, u + 0.098], [16.56, 16.62], [0.33, 0.52], { back: true });
  }
};

const entry: Part = ({ sink, ground, low, step }) => {
  const f = facing(x, 0, z, 90);
  const floor = ground(x - depth, z + width / 2) + 0.03;
  const back = f.shift(0, floor, -depth);
  // Threshold and a sloped approach on the low (north) side.
  const toe = x + 1.53, a = z - width / 2, b = z + 0.73;
  const ramp = (u: number, v: number) => floor + (ground(toe, v) + 0.033 - floor) * (u - x) / (toe - x);
  const p = (u: number, v: number) => [u, ramp(u, v), v] as const;
  sink.face("concrete", [p(x, a), p(x, b), p(toe, b), p(toe, a)], [0, 1, 0]);
  for (const v of [a, b]) sink.face("concrete", [p(x, v), p(toe, v), [toe, 12.12, v], [x, 12.12, v]], [0, 0, v === a ? -1 : 1]);
  step(box(x, toe, a, b), ramp);
  block(sink, aluminum, f, [-2.44, 2.44], [head - 0.019, head + 0.163], [-0.16, 0.027], { back: true });
  for (const center of [-5, 5]) block(sink, aluminum, f, [center - 2.14, center + 2.14], [head, head + 0.158], [-0.131, -0.018], { back: true });
  for (const u of [-0.79, 0.79]) {
    const railZ = z - u;
    low(box(x - 0.72, x + 1.35, railZ - 0.025, railZ + 0.025));
    if (sink.far) continue;
    const g = f.shift(u, floor, 0).turned(90);
    for (const d of [-0.7, 1.32]) block(sink, metal, g, [d - 0.022, d + 0.022], [-0.49, d < 0 ? 0.91 : 0.59], [-0.022, 0.022], { back: true });
    for (const h of [0.44, 0.91]) strip(sink, metal, g, [[-0.71, h], [0, h], [1.33, h - 0.32]], 0.023);
  }
  if (sink.far) return;
  for (const s of [-1, 1]) {
    const side = f.shift(s * width / 2, 0).turned(s * 90);
    for (const [lo, hi] of [[0.12, 1.48], [1.83, 2.55]]) {
      const end = side.shift(-s * (lo + hi) / 2);
      const r = (hi - lo) / 2;
      block(sink, aluminum, end, [-r, r], [13.28, head - 0.055], [0, 0.067]);
      block(sink, "glassOffice", end, [0.057 - r, r - 0.057], [13.34, head - 0.113], [0.06, 0.078]);
      block(sink, buffBrick, end, [-r, r], [13.19, 13.28], [0, 0.099]);
    }
  }
  for (const [a, b] of [[-2.44, -2.095], [-1.065, -1.005], [-0.575, -0.515], [0.515, 0.575], [1.005, 1.065], [2.095, 2.44]])
    block(sink, stucco, back, [a, b], [0, 2.23], [-0.012, 0.024]);
  block(sink, stucco, back, [-2.44, 2.44], [2.23, head - floor], [-0.014, 0.021]);
  for (const u of [-1.58, 0, 1.58])
    block(sink, aluminum, back, [u - 0.41, u + 0.41], [0.71, 0.757], [-0.094, -0.033]);
  block(sink, aluminum, back, [0.55, 1.04], [0.07, 1.28], [-0.125, -0.019]);
  block(sink, "dark", back, [0.66, 0.936], [0.95, 1.21], [-0.03, 0.015]);
  for (const u of [0.72, 0.79, 0.86]) for (const h of [0.986, 1.038, 1.09, 1.142])
    block(sink, "metal", back, [u - 0.019, u + 0.019], [h, h + 0.033], [0.014, 0.027]);
  for (const d of [-0.29, -1.54]) {
    const wire = f.shift(0, head - 0.038, d);
    const path = Array.from({ length: 15 }, (_, i) => [4.88 * i / 14 - 2.44, -0.063 * Math.sin(Math.PI * i / 14)] as const);
    strip(sink, "black", wire, path, 0.007);
    for (const [u, v] of path.slice(1, -1)) {
      block(sink, "black", wire, [u - 0.018, u + 0.018], [v - 0.05, v], [-0.017, 0.017], { back: true });
      turnedShaft(sink, "whitePaint", wire.at(u, v - 0.111), [[0, 0.012], [0.031, 0.027], [0.062, 0.015]], 6, true);
    }
  }
};

// Sheet metal spandrels cover the outer guards. The inner pair is open.
function balcony(f: Frame, solid: boolean, sink: Sink) {
  block(sink, "concrete", f, [-1.36, 1.36], [-0.142, 0], [-0.035, 1.12], { back: true });
  if (solid) block(sink, metal, f, [-1.34, 1.34], [0.14, 0.88], [1.036, 1.106], { back: true });
  for (const u of [-1.305, 0, 1.305])
    block(sink, metal, f, [u - 0.028, u + 0.028], [-0.11, 1.027], [1.078, 1.137], { back: true });
  for (const h of solid || sink.far ? [0.105, 1.017] : [0.105, 0.254, 0.4, 0.55, 0.7, 0.85, 1.017]) {
    const r = h > 1 ? 0.027 : 0.012;
    block(sink, metal, f, [-1.34, 1.34], [h - r, h + r], [1.09 - r, 1.09 + r], { back: true });
    for (const u of [-1.305, 1.305]) block(sink, metal, f, [u - r, u + r], [h - r, h + r], [0, 1.093], { back: true });
  }
}

const upper: Part = ({ sink }) => {
  for (const b of bays) {
    const g = facing(b.x, deck, b.z, 90);
    balcony(g, b.solid, sink);
    if (sink.far) continue;
    for (const h of [-0.34, 0.22, 2.5]) block(sink, metal, g, [-1.52, 1.52], [h, h + 0.014], [-0.002, 0.015]);
    for (const u of [-1.154, 1.154]) {
      block(sink, metal, g, [u - 0.007, u + 0.007], [-2.98, b.solid ? 2.91 : 3.55], [0, 0.012]);
      block(sink, "metal", g, [u - 0.117, u + 0.117], [2.01, 2.117], [0, 0.14]);
    }
  }
  const f = facing(-478.13, deck, z, 90);
  block(sink, stucco, f, [-1.17, 1.17], [-3.04, -0.06], [0, 3.16], { back: true });
  block(sink, "concrete", f, [-1.198, 1.198], [-0.06, 0.01], [0, 3.19], { back: true });
  for (const h of [0.06, 0.19, 0.34, 0.49, 0.64, 0.79, 0.94])
    block(sink, metal, f, [-1.175, 1.175], [h, h + 0.019], [3.09, 3.137], { back: true });
  for (const side of [-1, 1]) {
    block(sink, metal, f, [side * 1.143 - 0.024, side * 1.143 + 0.024], [0.01, 0.963], [3.079, 3.147], { back: true });
    const g = facing(-477.85, 17.02, z + side * 7.44, 90);
    block(sink, "steel", g, [-0.044, 0.044], [0, 1.12], [0, 6.43], { back: true });
    if (!sink.far) for (let i = 0; i < 8; i++) block(sink, "metal", g, [-0.065, 0.065], [0.14 * i, 0.14 * i + 0.059], [0, 6.43], { back: true });
  }
  for (const u of [-1.09, -0.36, 0.36, 1.09]) block(sink, metal, f, [u - 0.053, u + 0.053], [3.28, 3.46], [-0.04, 3.36], { back: true });
  for (let i = 0; i < 6; i++) block(sink, "metal", f, [-1.16, 1.16], [3.21, 3.29], [0.57 * i, 0.57 * i + 0.082], { back: true });
  // The scan shows ledges at the two alley corners, with the guards estimated.
  for (const u of [50.57, 62.36]) balcony(facing(-507.32, deck, u, 270), false, sink);
};

// Placement and colors follow the previous tenant's patio. The current
// seating plan and exact name board position are uncertain.
const red = plain([0.49, 0.052, 0.083]), blue = plain([0.025, 0.363, 0.448]);
function parasol(sink: Sink, f: Frame, cloth: Finish) {
  turnedShaft(sink, "black", f.origin, [[-0.07, 0.23], [0.04, 0.23], [0.08, 0.022], [2.57, 0.022]], 8, true);
  const cap = f.turned(30);
  const p = (i: number, r: number, h: number) => cap.at(r * Math.cos(i * Math.PI / 3), h, r * Math.sin(i * Math.PI / 3));
  for (let i = 0; i < 6; i++) {
    const a = p(i, 0.989, 2.14), b = p(i + 1, 0.989, 2.14), c = p(i + 1, 0.21, 2.45), d = p(i, 0.21, 2.45);
    sink.face(cloth, [a, b, c, d], [0, 1, 0]);
    sink.face(cloth, [a, b, c, d], [0, -1, 0]);
    sink.face(cloth, [p(i, 0.261, 2.441), p(i + 1, 0.261, 2.441), f.at(0, 2.59)], [0, -1, 0]);
    sink.face(cloth, [p(i, 0.261, 2.441), p(i + 1, 0.261, 2.441), f.at(0, 2.59)], [0, 1, 0]);
    if (!sink.far) strip(sink, "metal", cap.turned(60 * i), [[0, 2.46], [1, 2.113]], 0.012);
  }
}
function patio(from: number, to: number, fabrics: Finish[]): Part {
  return ({ sink, low, ground }) => {
    const front = -468.26, along = to - from;
    const rail = facing(front, 0, to, 90);
    low(box(x + 0.055, front + 0.042, from, to));
    for (let i = 0; i < fabrics.length; i++) {
      const mid = (from + to) / 2 + ((fabrics.length - 1) / 2 - i) * (fabrics.length === 3 ? 1.82 : 2.17);
      const g = facing(-469.37, ground(-469.37, mid), mid, 90);
      parasol(sink, g, fabrics[i]);
      if (sink.far) continue;
      turnedShaft(sink, "metal", g.origin, [[0.732, 0.375], [0.777, 0.375]], 14, true);
      for (const u of [-0.528, 0.528]) {
        const seat = g.shift(u, 0, -0.066).turned(u > 0 ? -90 : 90);
        block(sink, "black", seat, [-0.2, 0.2], [0.423, 0.45], [-0.18, 0.18], { back: true });
        for (const t of [-0.18, 0.18]) strip(sink, "black", seat.shift(t).turned(90), [[0.17, -0.05], [0.17, 0.43], [-0.16, 0.43], [-0.16, -0.059]], 0.017);
        for (const t of [-0.18, 0, 0.18]) block(sink, "black", seat, [t - 0.017, t + 0.017], [0.45, 0.85], [-0.18, -0.15], { back: true });
        block(sink, "metal", seat, [-0.205, 0.205], [0.77, 0.854], [-0.18, -0.15], { back: true });
      }
    }
    const n = Math.round(along / 0.126);
    for (let i = 0; i <= n; i++) {
      const u = along * i / n, h = ground(front, to - u);
      const r = i % 10 && i < n ? 0.012 : 0.031;
      if (!sink.far || r > 0.02) block(sink, "black", rail, [u - r, u + r], [r > 0.02 ? h - 0.07 : h + 0.1, h + 1.03], [-r, r], { back: true });
    }
    for (const h of [0.11, 0.98, 1.04])
      strip(sink, "black", rail, [[0, ground(front, to) + h], [along, ground(front, from) + h]], 0.022);
  };
}

// High points around two lower roof areas describe screens with open centers.
function roofScreen(cx: number, cz: number, wide: number, deep: number): Part {
  return ({ sink }) => {
    const f = facing(cx, 23.08, cz, 0);
    for (const angle of [0, 90, 180, 270]) {
      const [w, d] = angle % 180 ? [deep, wide] : [wide, deep];
      const wall = f.turned(angle).shift(0, 0, d / 2);
      block(sink, "metal", wall, [-w / 2, w / 2], [-0.015, 1.6], [-0.12, 0], { back: true });
      if (!sink.far) for (let i = 1; i < 8; i++)
        block(sink, "steel", wall, [-w / 2, w / 2], [i * 0.2, i * 0.2 + 0.038], [-0.014, 0.034]);
    }
  };
}

export const loftParts: Part[] = [
  parapet, entry, upper,
  patio(49.18, 53.78, [red, red]),
  patio(59.2, 63.97, [blue, red, blue]),
  plant({ at: [-488.55, 52.2], y: 23.08, size: [3.46, 1.47, 4.17], kind: "house" }),
  plant({ at: [-488, 56.6], y: 23.08, size: [1.96, 1.26, 2] }),
  roofScreen(-493.05, 60.5, 2.86, 5.36),
  roofScreen(-484.68, 59.75, 6.53, 6.96),
  plant({ at: [-485.45, 62.12], y: 23.08, size: [4.4, 1.27, 1.64], kind: "screen" }),
];
export const loftSigns: Sign[] = [
  { text: "1143", at: [x, z], faces: "e", up: height + 0.072, out: 0.037, w: 0.65, h: 0.172, ink: "#34383c", ground: "#c3c0b5" },
  { text: "BLAZING BIRD", at: [-468.26, 60.4], faces: "e", up: 0.56, out: 0.045, w: 2.13, h: 0.615, ground: "#8a331e" },
];
