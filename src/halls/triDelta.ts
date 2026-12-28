import {
  beside, block, blocks, box, chimney, dormer, facing, flat, gable, hallSite, hip, louvred, middle, plant, punched, row, scanned, serviceDoor,
  type Edges, type Finish, type Frame, type Mass, type Opening, type Part, type Pt, type Row, type Sink, type Vec,
} from "../kit/index.ts";
import { bay, bayPlan, bayStone } from "./parts/triDeltaBay.ts";
import { entry, mouth } from "./parts/triDeltaEntry.ts";
import { dress, oriel, stone, stroke } from "./parts/triDeltaStone.ts";
import { ivy, terrace } from "./parts/triDeltaYard.ts";

// 1025 15th Street. The May 2020 scan gives every wall line, roof plane and chimney, about 0.65 m south of the City
// outline. Windows and stonework on the street side come from three photographs. The sides and the rear are not in any
// photograph, so their windows only carry on the pattern of the front.
const floor = 12.57, front = -263.75, door = 285.38;
const v = (y: number) => y - floor;
const white: Finish = "whitePaint";
const brick = blocks({
  high: 0.068, long: 0.212, gap: 0.011, rough: 0.05, vary: 0.13, joint: [0.52, 0.45, 0.37],
  mix: [{ color: [0.43, 0.24, 0.16], share: 4 }, { color: [0.35, 0.155, 0.095], share: 3 }, { color: [0.24, 0.13, 0.1], share: 2 }, { color: [0.11, 0.078, 0.062], share: 2 }, { color: [0.38, 0.29, 0.18], share: 1 }],
});
// The annex is of a later, pinker brick with lighter joints.
const pink = blocks({
  high: 0.068, long: 0.203, gap: 0.011, rough: 0.05, vary: 0.11, joint: [0.56, 0.5, 0.44],
  mix: [{ color: [0.42, 0.23, 0.17], share: 4 }, { color: [0.33, 0.155, 0.11], share: 3 }, { color: [0.48, 0.32, 0.25], share: 2 }, { color: [0.13, 0.088, 0.075], share: 2 }],
});
const buff = blocks({ ...brick, mix: [{ color: [0.52, 0.36, 0.21], share: 5 }, { color: [0.42, 0.26, 0.15], share: 3 }, { color: [0.3, 0.19, 0.12], share: 1 }] });
const shingle = (color: Vec) => blocks({
  high: 0.14, long: 0.3, gap: 0.012, rough: 0, vary: 0.2, joint: [color[0] * 0.45, color[1] * 0.45, color[2] * 0.45],
  mix: [{ color, share: 3 }, { color: [color[0] * 1.3, color[1] * 1.22, color[2] * 1.15], share: 2 }, { color: [color[0] * 0.72, color[1] * 0.72, color[2] * 0.76], share: 2 }],
});
const roofing = shingle([0.135, 0.075, 0.05]), newer = shingle([0.155, 0.095, 0.068]);
const dark: Finish = "metal";
const slopes = (cover: Finish, more: Edges = {}): Edges => ({ cover, over: 0.02, overRake: 0.22, thick: 0.16, edge: dark, soffit: dark, gutter: null, caps: cover, ...more });

// Windows of the old house: white sashes set deep in limestone.
type Win = { w: number; h: number; cols: number; lights: readonly [number, number] };
const near = ({ w, h, cols, lights }: Win): Opening => punched({
  w, h, cols, deep: 0.2, stone: 0.11, stoneFinish: stone, barsBack: 0.05, surround: null, sill: null,
  sash: { finish: white, frame: 0.055, lights, bar: 0.02, hung: lights[1] === 4 },
});
const far = ({ w, h, cols }: Win): Opening => punched({ w, h, cols, stone: 0.11, stoneFinish: white, surround: { finish: stone, wide: 0.24, foot: true, out: 0.01 }, sill: null });
const dressed: { f: Frame; u: number; o: Parameters<typeof dress>[3] }[] = [];
type Look = Partial<Parameters<typeof dress>[3]>;
/** A row of windows together with the stones round them. `wall` is the plane they lie in. */
function windows(bearing: number, line: number, places: readonly number[], y: number, win: Win, look: Look = {}): Row {
  const level = bearing % 180 === 0, at = (p: number): Pt => (level ? [p, line] : [line, p]);
  for (const p of places) dressed.push({ f: facing(at(p)[0], floor, at(p)[1], bearing), u: 0, o: { w: win.w, h: win.h, v: v(y), ...look } });
  return { ...row(v(y), beside(...places.map(at)), near(win)), far: far(win) };
}
const pair: Win = { w: 1.15, h: 1.4, cols: 2, lights: [2, 4] };
const low: Win = { w: 1.25, h: 1.63, cols: 2, lights: [2, 4] }, wide: Win = { ...low, w: 1.95, cols: 3 };
const slit = punched({ w: 0.27, h: 0.85, deep: 0.17, surround: null, sill: null, sash: { finish: stone, frame: 0.012, lights: [1, 1] } });
const slits = [287.18, 283.5];

const hole: Row = {
  ...row(0, beside([front, door]), { w: mouth.half * 2, h: mouth.high, deep: 0.02, surround: null, sill: null, fill: { kind: "void" } }),
  far: { w: 1.36, h: 2.4, deep: 0.1, surround: null, fill: { kind: "blind", finish: "black" } },
};

const gableWing: Mass = {
  name: "gable wing", outline: box(-285.2, front, 272.35, 279.95),
  roof: scanned([[-275, 22.435, 274.35, 51.9, 0], [-275, 22.793, 277.63, 52.2, 180]], slopes(roofing)),
  faces: [
    { on: "e", rows: [
      windows(90, front, [276.16], 20.06, { w: 1.85, h: 1.08, cols: 3, lights: [2, 3] }, { head: 0.17, foot: 0.13, narrow: 0.2, long: 0.2, teeth: [1, 1] }),
      windows(90, front, [276.16], 17.3, { w: 1.5, h: 1.13, cols: 2, lights: [2, 2] }, { hood: true, narrow: 0.24, long: 0.4 }),
      { ...row(v(22.5), beside([front, 276.18]), louvred({ w: 0.3, h: 0.75, head: "round", deep: 0.1, fill: { kind: "louvre", finish: "black" } })) },
    ] },
    // Guess: the paired windows of the front, evenly spaced.
    { on: "n", rows: [windows(0, 272.35, [-282, -278.6], 17.15, pair), windows(0, 272.35, [-282, -278.6], 13.8, low)] },
    { on: "s", rows: [windows(180, 279.95, [-283, -279, -275], 17.6, pair)] },
    { on: "w", rows: [windows(270, -285.2, [274.4, 278], 19.3, pair)] },
  ],
};
const longWing: Mass = {
  name: "long wing", outline: box(-271.6, front, 276.1, 292.6),
  roof: scanned([[-265.85, 22.03, 285, 52.3, 90], [-269.32, 21.811, 285, 53.1, 270]], slopes(roofing, { over: -0.03 })),
  faces: [
    { on: "e", rows: [
      windows(90, front, [289.6, door, 281.15], 17.15, pair),
      windows(90, front, [289.6], 13.62, wide, { hood: true }), windows(90, front, [281.15], 13.62, low, { hood: true }),
      { ...row(v(14.05), beside(...slits.map((z): Pt => [front, z])), slit), far: false },
      hole,
    ] },
    { on: "s", rows: [windows(180, 292.6, [-269.6, -265.75], 17.15, pair), windows(180, 292.6, [-269.6, -265.75], 13.62, low, { hood: true }), windows(180, 292.6, [-267.6], 20.4, pair)] },
    { on: "w", rows: [windows(270, -271.6, [289.8], 17.2, pair)] },
  ],
};
const dormers = [289.45, 285.38, 281.38].map((z) => dormer({
  at: [-264.15, z], faces: "e", wide: 1.6, deep: 3.2, foot: 19.9, sill: 20.13, eave: 21.47, walls: white, side: roofing,
  roof: gable({ eave: 21.47, pitch: 50, along: 90, ...slopes(roofing, { over: 0.16, overRake: 0.14, thick: 0.09, edge: white, soffit: white }) }),
  put: punched({ w: 1.3, h: 0.92, cols: 3, deep: 0.09, stone: 0.07, stoneFinish: white, surround: null, sill: { finish: white, high: 0.05, out: 0.05, horn: 0.08 }, sash: { finish: white, frame: 0.045, lights: [2, 3], bar: 0.018 } }),
}));

// Rear ranges, from the scan only. Their windows are guesses.
const rear: Mass[] = [
  { name: "rear block", outline: box(-291.25, -284.9, 271.2, 284.75), roof: flat({ y: 18.55, coping: stone, parapet: 0.12 }), faces: [
    { on: "w", rows: [windows(270, -291.25, [273.5, 278, 282.5], 16, pair), windows(270, -291.25, [273.5, 282.5], 13.9, { ...pair, h: 1.2 })] },
    { on: "n", rows: [windows(0, 271.2, [-289.6, -286.8], 16, pair)] },
  ] },
  { name: "terrace block", outline: [[-291.25, 284.3], [-287.3, 291.15], [-271.2, 291.15], [-271.2, 279.5], [-286, 279.5]], roof: flat({ y: 16.2, parapet: 0.55, coping: stone, wall: 0.25 }), faces: [
    { on: "s", rows: [windows(180, 291.15, [-284.6, -280.2, -275.8], 13.62, low)] },
  ] },
  { name: "west gable", outline: box(-273.2, -268, 282.3, 286.9), roof: hip({ eave: 21, pitch: 42, ...slopes(roofing, { over: 0.4 }) }), faces: [
    { on: "w", rows: [windows(270, -273.2, [284.6], 17.2, pair)] },
  ] },
  { name: "west shed", outline: box(-273.2, -268, 279.5, 282.5), roof: scanned([[-271.3, 19.9, 281, 27, 270]], slopes(roofing, { over: 0.25 })) },
  { name: "north gable", outline: box(-283.45, -278.95, 271.2, 276), roof: gable({ eave: 20.2, ridge: 23.1, along: 0, ...slopes(roofing, { over: 0.3 }) }), faces: [
    { on: "n", rows: [windows(0, 271.2, [-281.2], 20.3, { ...pair, w: 1, h: 1.15 }), windows(0, 271.2, [-281.2], 17.15, pair), windows(0, 271.2, [-281.2], 13.8, low)] },
  ] },
  ...[-282.3, -278.7, -275.2].map((x) => backDormer(x, 279.75, "s", 21.5)), backDormer(-277.7, 272.5, "n", 21.25),
];
function backDormer(x: number, z: number, faces: string, eave: number): Mass {
  return dormer({
    at: [x, z], faces, wide: 1.6, deep: 2.6, foot: eave - 1.7, sill: eave - 1.3, eave, walls: white, side: roofing,
    roof: gable({ eave, pitch: 48, along: faces, ...slopes(roofing, { over: 0.16, overRake: 0.14, thick: 0.09, edge: white, soffit: white }) }),
    put: punched({ w: 1.1, h: 0.95, cols: 2, stone: 0.07, stoneFinish: white, surround: null, sill: null, sash: { finish: white, lights: [2, 3] } }),
  });
}

// The annex with its three window stacks. The west side repeats the street side as a guess.
const stacks = [268, 264.2, 260.2];
const cellar = punched({ w: 0.85, h: 0.85, deep: 0.14, surround: { finish: white, wide: 0.05, out: 0.02 }, sill: null, sash: { finish: white, lights: [3, 2] } });
const sashes = (w: number, cols: number) => punched({ w, h: 1.5, cols, stone: 0.09, stoneFinish: white, surround: null, sill: { finish: stone, high: 0.1 }, sash: { finish: white, lights: [3, 6], hung: true } });
const annexRoof = slopes(newer, { over: 0.3, overRake: 0.25, thick: 0.2 });
const annex: Mass[] = [
  // The long slopes run through to both ends. Between them the flat top breaks down to the end walls.
  { name: "annex middle", outline: box(-276.9, -271.3, 257.05, 270.25), walls: pink, roof: scanned([[-274, 23.256, 258.04, 40.3, 0], [-274, 23.347, 269.92, 43.2, 180]], { ...annexRoof, sideEaves: [["e", 0], ["w", 0]], over: 0.25, flatAt: 24.49, flatCover: "gravel" }), faces: [
    { on: "n", rows: [row([1.4, 4.6, 7.6], middle(), sashes(1.5, 2))] }, { on: ["e", "w"], walls: newer },
  ] },
  { name: "annex east", outline: box(-271.4, -267.65, 258.2, 270.25), walls: pink, roof: scanned([[-268.48, 21.943, 264, 43.7, 90]], { ...annexRoof, over: 0, flatAt: 24.49, flatCover: "gravel" }), faces: [
    { on: "n", rows: [row([1.4, 4.6], middle(), sashes(1, 1))] }, { on: "w", walls: newer },
  ] },
  { name: "annex west", outline: box(-280.4, -276.8, 258.2, 270.25), walls: pink, roof: scanned([[-279.23, 22.206, 264, 43.8, 270]], { ...annexRoof, over: 0, flatAt: 24.49, flatCover: "gravel" }), faces: [
    { on: ["n", "s"], rows: [row([1.4, 4.6], middle(), sashes(1, 1))] }, { on: "e", walls: newer },
  ] },
  ...stacks.flatMap((z) => [-1, 1].map((s): Mass => ({
    name: s > 0 ? "window stack" : "rear window stack", outline: s > 0 ? box(-271, -266.4, z - 0.87, z + 0.87) : box(-281.65, -277, z - 0.87, z + 0.87), walls: pink,
    roof: hip({ eave: 21.72, pitch: 46, ...slopes(newer, { over: 0.42, thick: 0.18 }) }),
    faces: s > 0 ? [{ on: "e", rows: [{ ...row(v(12.2), middle(), cellar), far: false }] }] : [],
  }))),
  { name: "link", outline: box(-275.2, -270.3, 268.5, 274), walls: pink, roof: scanned([[-274.07, 21.8, 271, 43.6, 270], [-272.33, 21.8, 271, 43.6, 90]], slopes(newer, { over: 0.4 })), faces: [
    { on: "e", rows: [
      row(v(17.85), beside([-270.3, 271.08]), punched({ w: 1.35, h: 1.25, cols: 2, stone: 0.06, stoneFinish: dark, surround: null, sill: null, sash: { finish: dark, lights: [1, 1] } })),
      row(v(12.25), beside([-270.3, 271.1]), serviceDoor({ w: 0.95, h: 2.1, doors: { finish: "black" } })),
    ] },
  ] },
];

/** The lower edge of the old roofs tilts outward. `f` stands on the wall, and heights are given a little inside it and at the tip. */
function flare(sink: Sink, f: Frame, [u0, u1]: Pt, [w0, y0]: Pt, [w1, y1]: Pt, cover: Finish = roofing, straight = false) {
  const p = (u: number, y: number, w: number) => f.at(u, y, w), t = 0.13, under = y1 - t;
  const mid: Pt[] = !sink.far && !straight ? [[w0, y0], [w0 + (w1 - w0) * 0.45, y0 + (y1 - y0) * 0.52], [w1, y1]] : [[w0, y0], [w1, y1]];
  for (let i = 1; i < mid.length; i++) sink.face(cover, [p(u0, mid[i - 1][1], mid[i - 1][0]), p(u1, mid[i - 1][1], mid[i - 1][0]), p(u1, mid[i][1], mid[i][0]), p(u0, mid[i][1], mid[i][0])], [f.nx, 1, f.nz]);
  sink.face(dark, [p(u0, under, w1), p(u1, under, w1), p(u1, y1, w1), p(u0, y1, w1)], f.out);
  sink.face(dark, [p(u0, under, w1), p(u1, under, w1), p(u1, under, -0.05), p(u0, under, -0.05)], [0, -1, 0]);
  for (const [u, s] of [[u0, -1], [u1, 1]]) sink.face(dark, [p(u, under, -0.05), p(u, under, w1), p(u, y1, w1), ...mid.slice(1, -1).map(([w, y]) => p(u, y, w)), p(u, y0, w0), p(u, y0, -0.05)], [f.right[0] * s, 0, f.right[2] * s]);
}
const eaves: Part = ({ sink }) => {
  const on = (x: number, z: number, way: number) => facing(x, 0, z, way);
  // u runs north on the east side, south on the west side, west on the north side and east on the south side.
  flare(sink, on(front, 292.6, 90), [-0.2, 12.45], [-0.5, 19.96], [0.65, 19.05]);
  flare(sink, on(-271.6, 286.5, 270), [0, 6.3], [-0.6, 19.57], [0.6, 18.9]);
  flare(sink, on(front, 272.35, 0), [-0.2, 21.4], [-0.35, 20.33], [0.6, 19.65]);
  flare(sink, on(-285.2, 279.95, 180), [-0.2, 13.7], [-0.35, 20.26], [0.6, 19.6]);
  // The deep eaves of the annex stop at every window stack, which rises through them.
  const edges = [257.95, ...stacks.flatMap((z) => [z + 0.87, z - 0.87]).reverse(), 270.5];
  for (let i = 0; i < edges.length; i += 2) {
    flare(sink, on(-267.65, 270.5, 90), [270.5 - edges[i + 1], 270.5 - edges[i]], [0, 21.15], [1.7, 19.525], newer, true);
    flare(sink, on(-280.4, 257.95, 270), [edges[i] - 257.95, edges[i + 1] - 257.95], [0, 21.084], [1.7, 19.454], newer, true);
  }
};

/** Tan brick shaft with cut corners, a corbelled head and a stone-capped foot, as beside the big gable in the front view. */
const frontStack: Part = ({ sink }) => {
  const x = -267, z = 272.3;
  const ring = (a: number, b: number, cut: number): Pt[] => [[x - a + cut, z - b], [x + a - cut, z - b], [x + a, z - b + cut], [x + a, z + b - cut], [x + a - cut, z + b], [x - a + cut, z + b], [x - a, z + b - cut], [x - a, z - b + cut]];
  const levels: [number, number, number][] = [[20.4, 0.72, 0.36], [24.72, 0.72, 0.36], [24.72, 0.75, 0.39], [24.86, 0.75, 0.39], [24.86, 0.79, 0.43], [25.05, 0.79, 0.43], [25.05, 0.83, 0.47], [25.36, 0.83, 0.47], [25.36, 0.79, 0.43], [25.6, 0.77, 0.41]];
  for (let i = 1; i < levels.length; i++) {
    const [y0, a0, b0] = levels[i - 1], [y1, a1, b1] = levels[i], cap = i > 7;
    if (sink.far && i > 1 && i < 7) continue;
    const from = ring(a0, b0, 0.17), to = ring(a1, b1, 0.17);
    from.forEach((p, k) => {
      const q = from[(k + 1) % 8], r = to[(k + 1) % 8], s = to[k], out: Vec = [(p[0] + q[0]) / 2 - x, y0 === y1 ? -9 : 0, (p[1] + q[1]) / 2 - z];
      sink.face(cap ? stone : buff, [[p[0], y0, p[1]], [q[0], y0, q[1]], [r[0], y1, r[1]], [s[0], y1, s[1]]], out);
    });
  }
  sink.face("dark", ring(0.77, 0.41, 0.17).map(([a, b]) => [a, 25.6, b]), [0, 1, 0]);
  const f = facing(x, 0, z, 90);
  block(sink, buff, f, [-0.5, 0.5], [17.5, 20.42], [-0.95, 0.95], { back: true, bottom: false });
  block(sink, stone, f, [-0.56, 0.56], [20.42, 20.56], [-1.01, 1.01], { back: true });
};

const facade: Part = ({ sink }) => {
  const at = (z: number, y = floor) => facing(front, y, z, 90);
  entry(sink, at(door));
  for (const z of stacks) for (const s of [1, -1]) {
    const f = facing(s > 0 ? -266.4 : -281.65, 0, z, s > 0 ? 90 : 270);
    for (const [y, high, cap] of [[13.79, 1.81, newer], [16.35, 1.85, newer], [18.98, 1.98, null]] as const) oriel(sink, f, y, high, cap);
    if (s < 0) continue;
    // A white stone slab over the cellar window, on brackets.
    block(sink, stone, f, [-1.1, 1.1], [13.27, 13.55], [0, 0.45]);
    if (sink.far) continue;
    for (const u of [-0.98, 0.98]) block(sink, white, f, [u - 0.06, u + 0.06], [13.05, 13.27], [0, 0.36]);
    // Downpipe at the right edge of the panel.
    block(sink, dark, f, [0.77, 0.86], [12, 21.3], [0.01, 0.09]);
    for (const y of [13.2, 15.9, 18.6]) block(sink, dark, f, [0.74, 0.89], [y, y + 0.05], [0, 0.1]);
  }
  // Dark frieze under the annex eaves.
  for (const [x, way] of [[-267.65, 90], [-280.4, 270]]) block(sink, dark, facing(x, 0, 264.22, way), [-6.02, 6.02], [19, 19.45], [0, 0.03], { top: false });
  // The small roof over the way between the two parts, on two posts.
  const roof = facing(-269.6, 0, 270.95, 90);
  const p = (u: number, y: number, w: number) => roof.at(u, y, w);
  sink.face(newer, [p(-0.95, 16.2, -0.7), p(0.7, 16.2, -0.7), p(0.7, 14.95, 3.2), p(-0.95, 14.95, 3.2)], [0, 1, 0]);
  sink.face(dark, [p(-0.95, 16.05, -0.7), p(0.7, 16.05, -0.7), p(0.7, 14.8, 3.2), p(-0.95, 14.8, 3.2)], [0, -1, 0]);
  sink.face(dark, [p(-0.95, 14.8, 3.2), p(0.7, 14.8, 3.2), p(0.7, 14.95, 3.2), p(-0.95, 14.95, 3.2)], roof.out);
  for (const u of [-0.95, 0.7]) sink.face(dark, [p(u, 16.05, -0.7), p(u, 14.8, 3.2), p(u, 14.95, 3.2), p(u, 16.2, -0.7)], [0, 0, u < 0 ? 1 : -1]);
  for (const u of [-0.87, 0.6]) block(sink, dark, roof, [u - 0.06, u + 0.06], [11.7, 14.85], [3, 3.12], { back: true });
  if (sink.far) return;
  for (const { f, u, o } of dressed) dress(sink, f, u, o);
  // Diamond leading in the two slits beside the door, in smooth stone frames.
  for (const z of slits) {
    const f = at(z, 14.05);
    for (const [a, b] of [[-0.275, -0.135], [0.135, 0.275]] as Pt[]) block(sink, stone, f, [a, b], [-0.2, 1.15], [0, 0.016]);
    block(sink, stone, f, [-0.135, 0.135], [0.85, 1.15], [0, 0.016]);
    block(sink, stone, f, [-0.135, 0.135], [-0.2, 0], [0, 0.04]);
    const g = f.shift(0, 0, -0.155);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      stroke(sink, g, [0, i * 0.2125], [s * 0.13, (i + 0.5) * 0.2125], 0.011, "steel", 0.01);
      stroke(sink, g, [s * 0.13, (i + 0.5) * 0.2125], [0, (i + 1) * 0.2125], 0.011, "steel", 0.01);
    }
  }
};

// The ivy also hangs over the right side of the bay and fills its corner with the wall.
const cant = facing(-262.05, 0, 274.8, (Math.atan2(1.4, 1.7) * 180) / Math.PI);
const cantIvy = [ivy(cant.shift(1.78), 0.42, 12, 16.6), ivy(cant.shift(0.5), 1.7, 15.95, 17.3), ivy(cant.shift(-0.1, 0, 0.1), 1.9, 11.9, 13.55)];

const solid = [gableWing, longWing, ...rear.slice(0, 5), ...annex];
export const triDelta = hallSite({
  name: "Delta Delta Delta", floor, walls: brick,
  masses: [gableWing, longWing, bay(brick), ...rear, ...annex, ...dormers, chimney({ at: [-285.5, 275.05], size: [1.4, 2], foot: 17, top: 25.7, style: "plain", walls: buff })],
  parts: [
    facade, eaves, frontStack, bayStone(floor),
    ivy(facing(front, 0, 273.4, 90), 1.12, 12, 17.45), ...cantIvy,
    terrace({ front, door, floor, bed: 12.24, brick }),
    plant({ at: [-288.2, 274.6], y: 18.55, size: [2.2, 1.4, 1.8] }), plant({ at: [-288.4, 279.6], y: 18.55, size: [1.8, 1.2, 1.6] }),
  ],
}, {
  footprints: ["way/215705006"], ownWalls: true,
  // The scan and the front view show two old trees by the sidewalk. The map's own trees hid the whole front.
  // The survey net blurs the terrace wall into humps on the sidewalk, and the court's steps into a slope. Lower the
  // corners next to the wall to the sidewalk, and those under the steps to the court.
  grade: (base) => (x, z) => {
    const y = base(x, z);
    if (x > -262.4 && x < -258.5 && z > 271.6 && z < 275.6) return Math.min(y, 11.14);
    return x > -259.5 && x < -258.5 && z > 262.5 && z < 297.5 ? Math.min(y, base(-258, z) + 0.02) : y;
  },
  clear: [[-262, -247, 262, 290]],
  trees: [
    { x: -255.7, z: 265.6, height: 18.5, crown: 4.8, species: "locust" }, { x: -255.7, z: 281, height: 18, crown: 4.4, species: "locust" },
    // A shrub beside the door, and the evergreens in front of the annex. Their kinds are guesses.
    { x: -263.25, z: 282.7, height: 1, crown: 0.55, species: "lilac" },
    ...[[266.3, 1.1, 1.1], [263.7, 1.4, 1.2], [261, 1, 0.95]].map(([z, height, crown]) => ({ x: -264.7, z, height, crown, species: "lilac" as const })),
  ],
  rings: [...solid.map(({ outline }) => outline), bayPlan].map((outline) => outline.map(([x, z]) => ({ x, z }))),
});
