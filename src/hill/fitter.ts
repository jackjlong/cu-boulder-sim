import { BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { lit } from "../kit/lit.ts";
import { addLight } from "../surfaces/index.ts";
import { beside, block, blocks, box, facing, paintedRail, plant, row, serviceDoor, shed, turnedShaft, type Frame, type Mass, type Part, type Pt, type Vec } from "../kit/index.ts";
import type { Site } from "../site.ts";
import { brick, level, plain, white } from "./kit.ts";
import { strip } from "./metal.ts";
import { blackFrame, dividedGlass, plateGlass, shopDoor, shopRoom, windowHole, type Bay } from "./shopWindows.ts";
import type { Sign } from "./signs.ts";

// A single low roof, with two flat hoods flanking the arched one.
// The Fitter has one door under the arch. The whole south bay is glass.
// The upper brick wall stands back from Tulagi's exposed block return.
// Keep the canopies on the measured line, just east of the steel posts.
const x = -471.24, projection = 0.75;
export const rowFront: Pt[] = [[-495.75, 94.31], [x, 94.31], [x, 109.2], [-470.48, 109.2]];
const wall = brick([0.235, 0.089, 0.071], [0.355, 0.303, 0.26]);
const course = plain([0.242, 0.104, 0.081]), zinc = paintedRail(0x3a393b);
const boards = blocks({ high: 0.112, long: 1.29, gap: 0.003, rough: 0.08, vary: 0.08,
  joint: [0.163, 0.096, 0.056], mix: [{ color: [0.397, 0.198, 0.097], share: 2 }, { color: [0.31, 0.162, 0.078], share: 3 }] });
const restaurant: Bay = { x, from: 95.32, to: 98.675, base: 14.62, top: 16.948, lights: 3 };
const nana: Bay = { x, from: 98.738, to: 99.69, base: 14.243, top: 16.948, lights: 1 };
const north: Bay = { x, from: 100.012, to: 102.985, base: 14.67, top: 16.861, lights: 3 };
const fitter: Bay = { x, from: 103.042, to: 104.015, base: 14.455, top: 16.861, lights: 1 };
const south: Bay = { x, from: 104.316, to: 108.625, base: 14.797, top: 16.958, lights: 4 };
const bays = [restaurant, nana, north, fitter, south];
export const fitterHall: Mass = {
  name: "1121 to 1125 13th", outline: box(-495.75, x, 94.31, 109.2), walls: wall,
  roof: shed({ eave: 17.705, falls: "w", pitch: 0.45, cover: "gravel", over: 0.027, overRake: 0.03, thick: 0.078, caps: null, gutter: null }),
  faces: [
    { on: "e", rows: bays.map(windowHole) },
    { on: "w", rows: [row(level(["w", -495.75], 102), beside([-495.75, 102]), serviceDoor())] },
  ],
};

const arcAt = (t: number) => 17.535 + 0.711 * 4 * t * (1 - t);
const fascia = facing(x, 0, 109.2, 90);
const arch = facing(x, 0, 104.16, 90);
const beams = [95.242, 99.865, 104.16, 108.697];
const down = [96.47, 97.56, 98.65, 105.227, 106.425, 107.623];
const lamps = [96.443, 98.626, 101.99, 105.268, 107.525];
export const fitterCovers = [
  [x, x + projection + 1.107, beams[0], beams[1], 16.959], [x, x + projection + 1.107, beams[1], beams[2], 17.393],
  [x, x + projection + 1.107, beams[2], beams[3], 16.959],
] as const;

const canopies: Part = ({ sink, ground, low }) => {
  const f = fascia;
  block(sink, wall, f, [-0.011, 14.871], [17.67, 18.865], [-0.964, 0.009], { back: true });
  block(sink, zinc, f, [-0.018, 14.878], [18.856, 18.943], [-1.01, 0.113], { back: true });
  block(sink, wall, f, [-0.015, 14.875], [18.38, 18.71], [0, 0.047]);
  if (!sink.far) {
    for (let i = 0; i < 181; i++) {
      const u = i * 14.86 / 181;
      block(sink, i % 5 ? course : wall, f, [u, u + 0.073], [18.535, 18.742], [0.034, 0.092]);
    }
    for (let i = 0; i < 24; i++) {
      const u = 0.17 + i * 0.624;
      block(sink, wall, f, [u, u + 0.264], [18.247, 18.417], [0, 0.078]);
      block(sink, wall, f, [u - 0.073, u + 0.335], [18.412, 18.521], [0.033, 0.109]);
    }
  }
  for (const z of beams) {
    const axis = x + projection + 0.937, g = facing(axis, ground(axis, z), z, 90);
    low(box(axis - 0.084, axis + 0.084, z - 0.084, z + 0.084));
    block(sink, zinc, g, [-0.083, 0.083], [-0.077, 17.515 - g.origin[1]], [-0.083, 0.083], { back: true });
    block(sink, blackFrame, g, [-0.113, 0.113], [-0.018, 0.077], [-0.113, 0.113], { back: true });
    if (sink.far) continue;
    const brace = facing(x, 0, z, 180);
    strip(sink, blackFrame, brace, [[0.069, 16.483], [1.573, 16.948]], 0.033);
    block(sink, zinc, brace, [0, 1.708], [16.863, 16.989], [-0.062, 0.062], { back: true });
  }
  for (const i of [0, 2]) {
    const [a, b] = [beams[i], beams[i + 1]], w = b - a, hood = facing(x, 0, b, 90);
    block(sink, i ? boards : zinc, hood, [-0.052, w + 0.052], [16.959, 17.433], [-0.07, projection + 1.034], { back: true });
    block(sink, blackFrame, hood, [-0.091, w + 0.091], [16.946, 17.478], [projection + 0.998, projection + 1.099], { back: true });
    block(sink, zinc, hood, [-0.113, w + 0.113], [17.471, 17.535], [-0.05, projection + 1.151], { back: true });
    if (sink.far) continue;
    for (let j = 1; j < 16; j++) block(sink, i ? "wood" : zinc, hood, [0, w], [16.939, 16.965], [j * 0.107, j * 0.107 + 0.009]);
  }
  const n = sink.far ? 8 : 24, span = projection + 1.093;
  const at = (i: number, d: number, h = 0) => arch.at(i * 4.295 / n, arcAt(i / n) + h, d);
  for (let i = 0; i < n; i++) {
    for (const h of [0, -0.085])
      sink.face(zinc, [at(i, 0, h), at(i, span, h), at(i + 1, span, h), at(i + 1, 0, h)], [0, h ? -1 : 1, 0]);
    for (const d of sink.far ? [span] : [0.058, 0.503, 0.943, 1.395, span]) {
      sink.face(blackFrame, [at(i, d), at(i + 1, d), at(i + 1, d, -0.139), at(i, d, -0.139)], arch.out);
      sink.face(zinc, [at(i, d, -0.14), at(i + 1, d, -0.14), at(i + 1, d - 0.045, -0.14), at(i, d - 0.045, -0.14)], [0, -1, 0]);
    }
  }
  const middle = facing(x, 0, 102.018, 90);
  block(sink, blackFrame, middle, [-2.081, 2.081], [16.857, 17.325], [-0.018, 0.128]);
  block(sink, blackFrame, facing(x, 17.202, 106.43, 90), [-1.246, 1.246], [-0.265, 0.269], [projection + 1.087, projection + 1.166], { back: true });
  if (sink.far) return;
  for (const z of lamps) {
    const center = z === 101.99, h = center ? 17.895 : 18.245, d = center ? 0.573 : projection + 1.441;
    const holder = facing(x, h, z, 180);
    strip(sink, blackFrame, holder, [[0, -0.248], [0.089, -0.248], [0.15, -0.071], [0.224, 0], [d - 0.19, 0], [d - 0.074, -0.04], [d, -0.126], [d, -0.231]], 0.021);
    turnedShaft(sink, zinc, holder.at(d, -0.414), [[0, 0.221], [0.029, 0.221], [0.11, 0.084], [0.19, 0.064]], 16, true);
    turnedShaft(sink, "whitePaint", holder.at(d, -0.422), [[0, 0.004], [0, 0.206]], 16);
  }
  for (const z of down) {
    const p: Vec = [x + 0.946, 16.933, z];
    turnedShaft(sink, zinc, p, [[0, 0.077], [0, 0.098], [0.031, 0.096]], 12);
    turnedShaft(sink, "whitePaint", p, [[0.003, 0.002], [0.003, 0.077]], 12);
  }
};

function bowedRail(f: Frame, length: number, count: number): Part {
  return ({ sink, low, ground }) => {
    const p = (u: number, d: number): Pt => { const [x, , z] = f.at(u, 0, d); return [x, z]; };
    low([p(0, -0.039), p(length, -0.039), p(length, 0.039), p(0, 0.039)]);
    const h = (u: number) => ground(...p(u, 0));
    const span = length / count;
    for (let i = 0; i <= count; i++) {
      const u = i * span, v = u + span;
      block(sink, blackFrame, f, [u - 0.036, u + 0.036], [h(u) - 0.08, h(u) + 0.95], [-0.036, 0.036], { back: true });
      if (i === count) continue;
      strip(sink, blackFrame, f, [[u, h(u) + 0.128], [v, h(v) + 0.128]], 0.018);
      strip(sink, blackFrame, f, Array.from({ length: 11 }, (_, j) => {
        const t = u + span * j / 10;
        return [t, h(t) + 0.873 + 0.097 * Math.sin(j * Math.PI / 10)];
      }), 0.019);
      if (sink.far) continue;
      const g = f.shift(u + span / 2, h(u + span / 2));
      for (const sign of [-1, 1]) {
        strip(sink, blackFrame, g, [[0, 0.365], [sign * 0.116, 0.348], [sign * 0.194, 0.272], [sign * 0.239, 0.115]], 0.011);
        strip(sink, blackFrame, g, [[sign * 0.206, 0.252], [sign * 0.122, 0.46], [sign * 0.151, 0.589], [sign * 0.26, 0.763], [sign * 0.248, 0.933]], 0.009);
      }
    }
  };
}

const tiles = blocks({ high: 0.47, long: 0.47, gap: 0.008, rough: 0.09, vary: 0.04, joint: [0.102, 0.11, 0.12], mix: [{ color: [0.25, 0.27, 0.275], share: 1 }] });
const dining = facing(x, 14.206, 97.493, 90);
const retail = facing(x, 14.41, 104.318, 90);
const honey = plain([0.387, 0.225, 0.102]);
const lanterns = [1.39, 3.04, 4.69, 6.34];
const bottles = [plain([0.122, 0.195, 0.114]), plain([0.45, 0.206, 0.044]), white, plain([0.351, 0.076, 0.052])];

// Only the first few metres are visible from outside. The number and
// spacing of booths, merchandise and counters are estimates.
const tables: Part = ({ sink }) => {
  if (sink.far) return;
  const f = dining;
  // A glass-fronted drinks case and a low ledge before the first booth.
  const cooler = f.shift(-0.735, 0.174, -0.215);
  block(sink, zinc, cooler, [-0.407, 0.407], [0, 1.935], [-0.639, -0.236], { back: true });
  for (const u of [-0.407, 0.363]) block(sink, blackFrame, cooler, [u, u + 0.044], [0, 1.913], [-0.26, 0.034], { back: true });
  for (let j = 0; j < 4; j++) {
    const y = 0.248 + 0.369 * j;
    block(sink, "steel", cooler, [-0.366, 0.366], [y - 0.029, y], [-0.252, 0.015], { back: true });
    for (let k = 0; k < 7; k++)
      turnedShaft(sink, bottles[(j + Math.floor(k / 3)) % bottles.length], cooler.at(k * 0.101 - 0.303, y, -0.102),
        [[0, 0.04], [0.171, 0.04], [0.205, 0.018], [0.228, 0.018]], 7, true);
  }
  block(sink, white, cooler, [-0.393, 0.393], [1.666, 1.911], [-0.278, 0.03], { back: true });
  block(sink, "metal", cooler, [0.42, 1.087], [0, 1.037], [-0.636, -0.053], { back: true });
  block(sink, blackFrame, cooler, [0.39, 1.11], [0.993, 1.062], [-0.639, -0.019], { back: true });
  block(sink, boards, f, [2.114, 2.223], [0, 3.03], [-6.46, -0.27], { back: true });
  block(sink, "metal", f, [2.071, 2.115], [1.012, 2.25], [-4.73, -0.67], { back: true });
  block(sink, "steel", f, [1.66, 2.14], [0.958, 1.038], [-4.82, -0.62], { back: true });
  block(sink, boards, f, [1.739, 2.129], [0, 0.971], [-4.81, -0.641], { back: true });
  for (const [d, n] of [[1.24, 3], [1.72, 2], [2.82, 4]]) for (let i = 0; i < n; i++)
    turnedShaft(sink, honey, f.at(1.876, 1.04 + i * 0.092, -d), [[0, 0.155], [0.016, 0.177], [0.084, 0.177], [0.09, 0.159]], 12, true);
  for (const u of [0.03, 0.94]) {
    const a = f.at(u, 0.173, -0.17), b = f.at(u, 0.421, -6.38);
    sink.face(boards, [a, b, f.at(u + 0.113, 0.421, -6.38), f.at(u + 0.113, 0.173, -0.17)], [0, 1, 0]);
  }
  for (const u of [-1.041, 1.047]) {
    block(sink, boards, f, [u - 1.037, u + 1.037], [0, 2.811], [-6.536, -6.491]);
    block(sink, zinc, f, [u - 0.439, u + 0.439], [0.236, 2.341], [-6.49, -6.456]);
  }
  for (const d of lanterns) {
    // Leave a turning space behind the glass door, before the first bench.
    const g = f.shift(-1.378, 0.19, -d - (6.34 - d) * 0.184);
    block(sink, "wood", g, [-0.79, 0.75], [0, 0.437], [-0.32, 0.32], { back: true });
    block(sink, honey, g, [-0.79, 0.75], [0.425, 0.498], [-0.36, 0.349], { back: true });
    block(sink, honey, g, [-0.79, 0.75], [0.486, 1.107], [-0.113, 0.113], { back: true });
    block(sink, "wood", g, [-0.81, 0.77], [1.109, 1.163], [-0.132, 0.132], { back: true });
    if (d < 6) {
      block(sink, blackFrame, g, [-0.066, 0.065], [0, 0.72], [-0.734, -0.614], { back: true });
      block(sink, boards, g, [-0.794, 0.727], [0.703, 0.772], [-0.975, -0.382], { back: true });
      for (const u of [-0.356, 0.312]) turnedShaft(sink, white, g.at(u, 0.775, -0.68), [[0, 0.055], [0.041, 0.107]], 12, true);
    }
    const shade = f.shift(0.525, 2.275, -d);
    for (const u of [-0.182, 0.182]) for (const w of [-0.181, 0.181])
      block(sink, "wood", shade, [u - 0.011, u + 0.011], [-0.214, 0.164], [w - 0.011, w + 0.011], { back: true });
    for (const y of [-0.22, 0.151]) block(sink, "wood", shade, [-0.196, 0.196], [y, y + 0.018], [-0.188, 0.188], { back: true });
    block(sink, "metal", shade, [-0.015, 0.015], [0.154, 0.843], [-0.015, 0.015], { back: true });
    block(sink, tiles, f, [-2.21, 2.21], [2.913, 3.088], [-d - 0.107, -d + 0.107], { back: true });
  }
};

const stock = [plain([0.091, 0.151, 0.203]), plain([0.369, 0.056, 0.042]), honey, plain([0.186, 0.21, 0.141]), white, blackFrame];
const tracks = [1.05, 3.206, 5.361];
const racks: Part = ({ sink }) => {
  if (sink.far) return;
  const f = retail;
  // Side counters leave a clear aisle behind the door.
  for (const s of [-1, 1]) {
    const g = f.shift(4.28 * s, 0, -3.38).turned(s * 90);
    block(sink, "wood", g, [-2.774, 2.774], [0, 1.013], [0, 0.744], { back: true });
    block(sink, zinc, g, [-2.775, 2.775], [1.013, 1.071], [0, 0.759], { back: true });
    for (let j = 0; j < 3; j++) {
      const y = 1.18 + 0.378 * j;
      block(sink, zinc, g, [-2.676, 2.676], [y, y + 0.025], [0, 0.295], { back: true });
      for (let i = 0; i < 18; i++) {
        const u = 0.293 * i - 2.616;
        block(sink, stock[(i * 5 + j) % stock.length], g, [u, u + 0.247], [y + 0.024, y + 0.178 + i % 4 * 0.038], [0.043, 0.26], { back: true });
      }
    }
  }
  for (const u of [-2.868, -0.989, 1.087, 2.976]) {
    const g = f.shift(u, 0, -5.974);
    block(sink, zinc, g, [-0.875, 0.875], [0.146, 2.392], [-0.355, -0.296]);
    for (const edge of [-0.852, 0.852])
      block(sink, "steel", g, [edge - 0.026, edge + 0.026], [0, 2.385], [-0.32, 0.145], { back: true });
    for (let j = 0; j < 4; j++) {
      const h = 0.57 + 0.458 * j;
      block(sink, "metal", g, [-0.863, 0.863], [h - 0.035, h], [-0.335, 0.145], { back: true });
      for (let k = 0; k < 6; k++) {
        const v = 0.269 * k - 0.812;
        const seed = Math.floor(4 * u + j * 1.89 + k + 19);
        block(sink, stock[seed % stock.length], g, [v, v + 0.232], [h, h + 0.128 + seed % 3 * 0.092], [-0.19, 0.111], { back: true });
      }
    }
  }
  // A low display island with folded stock behind the near racks.
  const island = f.shift(-0.39, 0.15, -4.03);
  block(sink, "wood", island, [-1.935, 1.935], [0, 0.841], [-0.405, 0.401], { back: true });
  block(sink, zinc, island, [-1.984, 1.984], [0.841, 0.889], [-0.438, 0.438], { back: true });
  for (let i = 0; i < 9; i++) for (let j = 0; j <= (i * 3) % 4; j++) {
    const u = 0.412 * i - 1.796 + j * 0.018;
    block(sink, stock[(i + j) % stock.length], island, [u, u + 0.331], [0.889 + j * 0.087, 0.97 + j * 0.087], [-0.155, 0.308], { back: true });
  }
  for (const u of [-1.891, -0.183, 2.694]) {
    const rack = f.shift(u, 0.091, -2.04).turned(u > 2 ? 79 : 108);
    for (const k of [-0.842, 0.842]) {
      block(sink, zinc, rack, [k - 0.021, k + 0.021], [0, 1.461], [-0.019, 0.019], { back: true });
      block(sink, zinc, rack, [k - 0.039, k + 0.039], [0, 0.067], [-0.33, 0.33], { back: true });
    }
    block(sink, "steel", rack, [-0.903, 0.903], [1.417, 1.456], [-0.021, 0.021], { back: true });
    for (let j = 0; j < 13; j++) {
      const g = rack.shift(0.124 * j - 0.741, 0, 0).turned(-90);
      const finish = stock[Math.floor(j * 1.37 + (u + 3) * 3) % stock.length];
      strip(sink, zinc, g, [[-0.21, 1.288], [0, 1.401], [0.039, 1.466], [0.233, 1.288]], 0.009);
      block(sink, finish, g, [-0.22, 0.22], [0.611 + j % 3 * 0.049, 1.322], [-0.046, 0.046], { back: true });
      for (const s of [-1, 1]) block(sink, finish, g, [s * 0.263 - 0.075, s * 0.263 + 0.075], [1.071, 1.276], [-0.035, 0.035], { back: true });
    }
  }
  for (const d of tracks) {
    block(sink, white, f, [-4.34, 4.34], [2.716, 2.923], [-d - 0.113, -d + 0.113], { back: true });
    block(sink, blackFrame, f, [-3.986, 3.986], [2.677, 2.721], [-d - 0.036, -d + 0.036], { back: true });
    for (let u = -3.65; u <= 3.66; u += 1.21) {
      turnedShaft(sink, zinc, f.at(u, 2.481, -d), [[0, 0.073], [0.148, 0.069], [0.152, 0.021], [0.219, 0.021]], 10);
      turnedShaft(sink, "whitePaint", f.at(u, 2.478, -d), [[0, 0.003], [0, 0.065]], 10);
    }
  }
};

export const fitterParts: Part[] = [
  canopies,
  bowedRail(facing(-468.32, 0, 98.144, 90), 2.934, 3),
  bowedRail(facing(-469.508, 0, 98.144, 180), 1.188, 1),
  shopRoom(dining, 4.512, 3.068, 6.56, tiles, tiles, tiles), tables,
  shopRoom(retail, 8.737, 2.931, 6.399, boards, white, white), racks,
  dividedGlass(restaurant, 14.773, blackFrame), shopDoor(nana, 2.218),
  dividedGlass(north, 14.828, blackFrame), shopDoor(fitter, 2.083),
  dividedGlass(south, 14.951, blackFrame),
  plant({ at: [-481.14, 96.166], y: 17.765, size: [3.18, 1.685, 1.898] }),
  plant({ at: [-479.19, 99.974], y: 17.785, size: [2.017, 1.665, 3.106] }),
  plant({ at: [-491.898, 108.277], y: 17.721, size: [1.81, 1.179, 1.609] }),
];

// One surface for all the panes. Lighting is registered here once per
// campus, independently of how often the near version is built.
export const fitterWindows: Site = {
  name: "1121 to 1125 shop glass",
  build() {
    for (const z of lamps) {
      if (z === 101.99) continue;
      addLight({ at: [x + projection + 1.44, 17.807, z], aim: [-0.648, -1, 0], spread: 60, strength: 1.36, reach: 3.57, shine: 0.33 });
    }
    for (const z of down) addLight({ at: [x + 0.946, 16.927, z], aim: [0, -1, 0], spread: 69, strength: 1.95, reach: 4.733, shine: 0.33 });
    for (const z of [96.967, 101.67, 106.42])
      addLight({ at: [x - 1.486, 16.541, z], color: z < 100 ? 0xffcb86 : 0xffefcd, strength: 3.8, reach: 5.031 });
    // The middle fixture is there before the city places its streetlights.
    lit.lamps.push({ x: x + 0.576, y: 17.44, z: 101.99, style: "gooseneck" });
    const group = plateGlass(bays);
    const shades = lanterns.map(d => new BoxGeometry(0.342, 0.356, 0.362).translate(...dining.at(0.525, 2.248, -d)));
    const spots = down.map(z => new CylinderGeometry(0.073, 0.073, 0.011, 12).translate(x + 0.946, 16.924, z));
    for (const d of tracks) for (let u = -3.65; u <= 3.66; u += 1.21)
      spots.push(new CylinderGeometry(0.062, 0.062, 0.012, 10).translate(...retail.at(u, 2.473, -d)));
    for (const d of [3.09, 5.06])
      addLight({ at: retail.at(0, 2.48, -d), color: 0xfff0d4, strength: 4, reach: 6.009 });
    group.add(new Mesh(mergeGeometries([...shades, ...spots]), new MeshStandardMaterial({ color: 0xfff2cd, emissive: 0xffce7f, emissiveIntensity: 1.02 })));
    return { group, cull: "whole" };
  },
};

const label = (text: string, z: number, w: number, h: number, y: number, out: number, ink: string, ground = "#242427"): Sign =>
  ({ text, at: [x, z], faces: "e", w, h, up: y - level(["e", x], z), out, ink, ground });
export const fitterSigns: Sign[] = [
  label("NANA'S", 97.558, 2.644, 0.32, 17.304, projection + 1.108, "#ef694f"),
  label("Dim Sum & Dumplings", 97.558, 2.23, 0.235, 17.041, projection + 1.108, "#efeadd"),
  label("OPEN", 95.901, 0.51, 0.181, 16.619, -0.129, "#f19991", "#3d4169"),
  label("1125", 99.214, 0.314, 0.104, 16.655, -0.053, "#ede4db"),
  label("THE FITTER", 102.018, 4.064, 0.389, 17.085, 0.133, "#172333", "#e0d59a"),
  label("1121", 103.525, 0.314, 0.104, 16.667, -0.047, "#f4f0e2"),
  label("THE FITTER", 106.43, 2.418, 0.447, 17.202, projection + 1.177, "#16161b", "#f8ba29"),
];
