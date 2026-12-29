import { CylinderGeometry, Mesh, MeshStandardMaterial, SphereGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { beside, block, box, facing, flat, open, paintedRail, plant, row, serviceDoor, turnedShaft, type Mass, type Part, type Pt, type Vec } from "../kit/index.ts";
import type { Site } from "../site.ts";
import { addLight } from "../surfaces/index.ts";
import { brick, level, plain, red, white } from "./kit.ts";
import { strip } from "./metal.ts";
import { blackFrame, dividedGlass, plateGlass, shopDoor, shopRoom, windowHole, type Bay } from "./shopWindows.ts";
import { bowedRail } from "./shopRail.ts";
import type { Sign } from "./signs.ts";

const x = -470.48, back = x - 0.9, n = 109.2, s = 117.24;
const zinc = paintedRail(0x36373e), edging = paintedRail(0x555860);
const wall = brick([0.26, 0.119, 0.083], [0.394, 0.34, 0.299]);
const timber = plain([0.26, 0.118, 0.047]), plaster = plain([0.351, 0.289, 0.238]);
const slab = plain([0.184, 0.178, 0.173]);
const entry: Bay = { x: back, from: 109.59, to: 111.58, base: 14.789, top: 16.889, lights: 2 };
const front: Bay = { x, from: 111.84, to: 115.8, base: 15.219, top: 16.921, lights: 4 };
const single: Bay = { x, from: 115.99, to: 117.02, base: 14.952, top: 16.938, lights: 1 };
export const peckishFront: Pt[] = [[x, 109.52], [back, 109.52], [back, 111.65], [x, 111.65]];
export const peckishCovers = [[back, x + 1.092, n, s, 16.941]] as const;

export const peckishMasses: Mass[] = [
  { name: "1119 rear wing", outline: box(-495.74, -483.75, 109.26, 117.23), walls: red,
    roof: flat({ y: 20.895, parapet: 0.159, coping: zinc, cover: "gravel" }),
    faces: [{ on: "w", rows: [row(level(["w", -495.74], 113.42), beside([-495.74, 113.42]), serviceDoor())] }] },
  { name: "1119 13th", outline: [[-483.75, n], [x, n], ...peckishFront, [x, s], [-483.75, s]], walls: wall, roof: open(16.972),
    faces: [{ on: 3, rows: [windowHole(entry)] }, { on: 5, rows: [windowHole(front), windowHole(single)] }] },
  { name: "1119 street roof", outline: box(-483.75, x, n, s), walls: wall, foot: 16.961, soffit: blackFrame,
    roof: flat({ y: 18.654, parapet: 0.12, coping: zinc, cover: "gravel" }) },
];

const profile: Pt[] = [[1.104, 17.386], [1.087, 17.412], [0.983, 17.496], [0.912, 17.591], [0.108, 18.823]];
const down = [109.764, 110.458, 111.196];
const roof: Part = ({ sink }) => {
  const f = facing(x, 0, s, 90), span = s - n;
  // The sign is on a flat carrier, set clear of the flared standing seams.
  block(sink, blackFrame, f, [-0.024, span + 0.024], [16.94, 17.386], [-0.06, 1.085], { back: true });
  block(sink, zinc, f, [-0.029, span + 0.029], [17.354, 17.398], [1.067, 1.115], { back: true });
  const p = (i: number, u: number) => f.at(u, profile[i][1], profile[i][0]);
  for (let i = 1; i < profile.length; i++)
    sink.face(zinc, [p(i - 1, 0), p(i - 1, span), p(i, span), p(i, 0)], [1, 0.66, 0]);
  block(sink, edging, f, [-0.045, span + 0.045], [18.771, 18.871], [-0.21, 0.148], { back: true });
  for (const u of [0, span]) {
    const wall = f.at(u, 17.38);
    for (let i = 1; i < profile.length; i++) sink.face(zinc, [wall, p(i - 1, u), p(i, u)], [0, 0, u ? -1 : 1]);
    sink.face(zinc, [wall, p(profile.length - 1, u), f.at(u, 18.83)], [0, 0, u ? -1 : 1]);
  }
  const panel = facing(x, 18.196, 113.125, 90);
  block(sink, edging, panel, [-2.738, 2.738], [-0.553, 0.553], [0.469, 0.962], { back: true });
  block(sink, white, panel, [-2.708, 2.708], [-0.526, 0.526], [0.961, 0.996], { back: true });
  if (sink.far) return;
  for (let i = 0; i <= 20; i++) {
    const g = facing(x, 0, n + i * span / 20, 180);
    strip(sink, blackFrame, g, profile, 0.017);
  }
  // The roof drops between the rear storey and the low front span.
  const join = facing(-483.75, 0, s - 0.12, 90);
  const flashing = (u: number) => [join.at(u, 20.956, 0.096), join.at(u, 18.647, 0.627)];
  const [a, b] = flashing(0), [c, d] = flashing(span - 0.24);
  sink.face(zinc, [a, b, d, c], [1, 0.23, 0]);
  for (let i = 0; i < 10; i++) {
    const g = facing(-483.75, 0, n + 0.169 + i * 0.855, 180);
    strip(sink, edging, g, [[0.096, 20.957], [0.627, 18.647]], 0.016);
  }
  for (const end of [0, span - 0.24]) sink.face(zinc,
    [...flashing(end), join.at(end, 18.65, 0.042)], [0, 0, end ? -1 : 1]);
  for (const z of down) turnedShaft(sink, edging, [x + 0.637, 16.914, z], [[0, 0.104], [0.034, 0.11]], 12);
  for (let i = 0; i <= 16; i++) {
    const u = i / 3 - 8 / 3;
    for (const h of [-0.496, 0.496])
      block(sink, edging, panel, [u - 0.011, u + 0.011], [h - 0.011, h + 0.011], [0.994, 1.009]);
  }
};

const landing: Part = ({ sink, ground, step }) => {
  const a = back, b = x + 0.46, lo = 109.52, hi = 111.65;
  const h = (px: number, z: number) => entry.base + (ground(b, z) + 0.022 - entry.base) * (px - a) / (b - a);
  step(box(a, b, lo, hi), h);
  const p = (px: number, z: number): Vec => [px, h(px, z), z];
  sink.face(slab, [p(a, lo), p(b, lo), p(b, hi), p(a, hi)], [0, 1, 0]);
  for (const z of [lo, hi])
    sink.face(slab, [p(x, z), p(b, z), [b, h(b, z) - 0.147, z], [x, h(x, z) - 0.147, z]], [0, 0, z === lo ? -1 : 1]);
  const f = facing(x, 0, hi, 90);
  block(sink, zinc, f, [-0.009, hi - lo + 0.009], [16.903, 16.979], [-0.921, 0.052], { back: true });
  if (sink.far) return;
  block(sink, blackFrame, f, [0.078, hi - lo - 0.078], [entry.base - 0.014, entry.base + 0.019], [-0.967, -0.831], { back: true });
  const sill = facing(x, front.base, 115.8, 90);
  block(sink, zinc, sill, [-0.032, 3.992], [-0.063, 0.035], [-0.135, 0.087], { back: true });
  block(sink, blackFrame, sill, [1.918, 2.042], [0, 1.707], [-0.217, 0.033], { back: true });
  for (const u of [0.989, 2.969])
    block(sink, blackFrame, sill, [u - 0.049, u - 0.024], [0.08, 1.671], [-0.026, 0.038], { back: true });
};

const room = facing(x, 14.79, 113.219, 90);
const bulbs = [112.142, 112.986, 113.828, 114.673, 115.517];

// The counter and pendant row can be seen from outside. The number of
// seats and the service shelf farther inside are estimates.
const counter: Part = ({ sink }) => {
  if (sink.far) return;
  const f = room;
  block(sink, timber, f, [-2.46, 1.31], [1.154, 1.236], [-0.748, -0.189], { back: true });
  for (const u of [-2.19, -0.659, 1.013]) {
    block(sink, zinc, f, [u - 0.045, u + 0.045], [0, 1.158], [-0.672, -0.591], { back: true });
    strip(sink, blackFrame, f.shift(u, 0, -0.451).turned(90), [[-0.197, 0.796], [0.174, 1.132]], 0.028);
  }
  for (const z of bulbs) {
    const g = facing(x - 1.117, 15.054, z, 90);
    turnedShaft(sink, blackFrame, g.origin, [[0, 0.036], [0.021, 0.271], [0.047, 0.258], [0.071, 0.043], [0.621, 0.034], [0.644, 0.158]], 12);
    turnedShaft(sink, timber, g.at(0, 0.633), [[0, 0.203], [0.073, 0.209], [0.08, 0.193]], 16, true);
    strip(sink, zinc, g.shift(0, 0, -0.179), [[-0.181, 0.661], [-0.173, 0.998], [-0.121, 1.116], [0.121, 1.116], [0.173, 0.998], [0.181, 0.661]], 0.014);
    block(sink, zinc, g, [-0.011, 0.011], [1.652, 2.34], [0.451, 0.473], { back: true });
    turnedShaft(sink, blackFrame, g.at(0, 1.594, 0.462), [[0, 0.041], [0.084, 0.041]], 10, true);
  }
  block(sink, timber, f, [-3.74, 2.01], [0.109, 1.261], [-4.589, -3.87], { back: true });
  block(sink, blackFrame, f, [-3.771, 2.076], [1.251, 1.331], [-4.617, -3.791], { back: true });
  block(sink, "steel", f, [0.477, 1.689], [1.332, 1.672], [-4.518, -4.102], { back: true });
  for (const u of [-3.557, -1.784, -0.011]) {
    block(sink, timber, f, [u, u + 1.636], [1.51, 2.416], [-5.773, -5.655]);
    for (const h of [1.492, 1.883, 2.273])
      block(sink, zinc, f, [u, u + 1.636], [h, h + 0.049], [-5.655, -5.321], { back: true });
  }
  for (const u of [-3.151, -2.937, -0.926, -0.567])
    turnedShaft(sink, white, f.at(u, 1.33, -4.16), [[0, 0.092], [0.251, 0.109]], 10, true);
  block(sink, "steel", f, [1.81, 3.713], [2.083, 2.51], [-5.768, -4.92], { back: true });
};

export const peckishParts: Part[] = [
  roof, landing, shopRoom(room, 7.642, 2.583, 5.797, slab, plaster, blackFrame,
    { from: 113.219 - 111.65, to: 113.219 - 109.52, depth: x - back }), counter,
  shopDoor(entry, 2.063), dividedGlass(front, 15.327, blackFrame, 0.058), shopDoor(single, 1.974),
  bowedRail(facing(-468.835, 0, 117.103, 90), 3.587, 3, 0.151),
  plant({ at: [-487.44, 112.746], y: 20.91, size: [2.27, 1.026, 1.445] }),
  plant({ at: [-485.74, 115.54], y: 20.91, size: [1.477, 1.114, 1.489] }),
  plant({ at: [-476.963, 111.51], y: 18.681, size: [2.959, 1.348, 1.765] }),
  plant({ at: [-476.948, 115.002], y: 18.681, size: [3.853, 1.147, 0.876], kind: "screen" }),
  plant({ at: [-481.61, 112.391], y: 18.681, size: [0.765, 1.157, 2.36], kind: "screen" }),
];

export const peckishGlass: Site = {
  name: "1119 restaurant windows",
  build() {
    const group = plateGlass([entry, front, single]);
    const glass = bulbs.map(z => new SphereGeometry(0.072, 12, 8).scale(0.985, 1.238, 0.985).translate(x - 0.655, 16.59, z));
    const lenses = down.map(z => new CylinderGeometry(0.088, 0.088, 0.009, 12).translate(x + 0.637, 16.91, z));
    group.add(new Mesh(mergeGeometries([...glass, ...lenses]), new MeshStandardMaterial({ color: 0xffde84, emissive: 0xffb857, emissiveIntensity: 1.55 })));
    for (const z of down) addLight({ at: [x + 0.636, 16.908, z], aim: [-0.397, -1, 0], spread: 59, strength: 1.78, reach: 4.39 });
    for (const z of [112.833, 114.889]) addLight({ at: [x - 0.683, 16.501, z], color: 0xffb661, strength: 2.88, reach: 4.36 });
    addLight({ at: [x - 3.329, 17.111, 113.599], color: 0xffdeaf, strength: 5, reach: 6.32 });
    return { group, cull: "whole" };
  },
};

export const peckishSigns: Sign[] = [
  { text: "PECKISH", at: [x, 113.125], faces: "e", up: 18.196 - level(["e", x], 113.125), out: 1.004,
    w: 5.353, h: 1.017, ground: "#e2ddd0", ink: "#742923" },
  { text: "1119", at: [back, 111.069], faces: "e", up: 16.726 - level(["e", back], 111.069), out: -0.085, w: 0.317, h: 0.122 },
];
