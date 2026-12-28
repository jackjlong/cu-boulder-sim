import {
  block, facing, flat, open, paintedWood, row, steps, stucco, type Frame, type Mass, type Opening, type Part, type Pt, type Sink,
} from "../../kit/index.ts";
import { COURSE, salmon, thin, upper, white } from "./piKappaAlphaWalls.ts";

// The three glazed stairs of the Pi Kappa Alpha house. The laser gives the roof slabs, their bowed fronts and the canopies.
// Doors, stair windows and glass blocks come from the night view of the south stair and the 2021 view of the north one.

/** `at` is the middle of the front. The middle stair is built the other way round, with its door on the right. */
export type Stair = { name: string; at: Pt; faces: number; flip?: boolean };
/** Half the width of the brick front, the foot of the roof slab and its top. */
const HALF = 1.8, SOFFIT = 33.28, TOP = 33.6;
const DOOR = { middle: -0.605, w: 1.05, h: 2.28 }, GLASS = { w: 2.6, foot: 2.49, split: 5.05, next: 5.25, head: 8.05 };
/** Grey-brown paint of the doors, and the concrete of the canopies. */
const paint = paintedWood([0.09, 0.08, 0.071]), canopy = stucco([0.65, 0.62, 0.55], { coarse: 0.6 });
const plan = (f: Frame) => (list: readonly Pt[]) => list.map(([u, w]): Pt => { const [x, , z] = f.at(u, 0, w); return [x, z]; });

const casement = (w: number, cols: number): Opening => ({
  w, h: 1.33, deep: 0.06, cols, stone: 0.07, stoneFinish: white, surround: null, sill: null,
  fill: { kind: "sash", finish: white, frame: 0.04, bar: 0.024, lights: [2, 5] },
});

export function stairMasses({ name, at, faces, flip }: Stair, floor: number): Mass[] {
  const on = plan(facing(at[0], 0, at[1], faces)), h = GLASS.head - GLASS.foot;
  const bow = Array.from({ length: 9 }, (_, i): Pt => { const u = -3.3 + i * 0.825; return [u, 0.05 - 0.6 * (u / 3.3) ** 2]; });
  return [
    {
      name: name + " stair", outline: on([[-HALF, 0], [HALF, 0], [HALF, -3.9], [-HALF, -3.9]]), walls: salmon,
      bases: [{ to: 195 * COURSE - floor, finish: thin }], roof: open(SOFFIT + 0.02),
      faces: [{
        on: 0, bases: [{ to: 2.38, finish: thin }], rows: [
          row(0, HALF + DOOR.middle * (flip ? -1 : 1), { w: DOOR.w, h: DOOR.h, surround: null, fill: { kind: "void" } }),
          { ...row(GLASS.foot, HALF, { w: GLASS.w, h, surround: null, fill: { kind: "void" } }), far: {
            w: GLASS.w, h, surround: null, cols: 2, rows: [2.56, 2.8], stone: 0.12, cross: 0.24, stoneFinish: white, fill: { kind: "sash", lights: [3, 5] },
          } },
        ],
      }],
    },
    {
      // Steel sashes close the room under the slab. The laser has a full wall behind it. The high lights in that wall are a guess,
      // from the sky that shows under the back of the slab in the courtyard view.
      name: name + " penthouse", outline: on([[-3.05, -0.86], [-HALF, -0.56], [HALF, -0.56], [3.05, -0.86], [3.05, -5.35], [-3.05, -5.35]]),
      foot: 31, walls: white, roof: open(SOFFIT + 0.02),
      faces: [
        { on: [0, 2], rows: [row(6.87, 0.643, casement(1.18, 1))] }, { on: [3, 5], rows: [row(6.87, 2.245, casement(4.3, 4))] },
        { on: 4, walls: upper, rows: [row(7.5, [1.2, 4.9], { ...casement(1.9, 2), h: 0.7 })] },
      ],
    },
    {
      name: name + " roof", outline: on([...bow, [3.3, -5.45], [-3.3, -5.45]]), foot: SOFFIT, soffit: white, walls: white,
      bands: [{ y: TOP - floor - 0.05, high: 0.05, out: 0.07, finish: "metal" }], roof: flat({ y: TOP, coping: white }),
    },
  ];
}

/** A steel door painted grey-brown, with four panes over a flat panel. `f` stands on the threshold in the middle of the opening. */
function door(sink: Sink, f: Frame) {
  const { w, h } = DOOR, half = w / 2, back = -0.12;
  const light = (by: number) => { sink.tone = [by, by, by]; };
  light(0.8);
  for (const s of [-1, 1]) block(sink, paint, f, s < 0 ? [-half, -half + 0.06] : [half - 0.06, half], [0, h], [back - 0.05, -0.02], { top: false, bottom: false });
  block(sink, paint, f, [-half, half], [h - 0.06, h], [back - 0.05, -0.018], { left: false, right: false, top: false });
  light(1);
  const a = -half + 0.06, b = half - 0.06, glass = [a + 0.15, b - 0.15] as const, foot = 0.92, head = h - 0.2;
  for (const [u, v] of [[[a, glass[0]], [0.08, h - 0.06]], [[glass[1], b], [0.08, h - 0.06]], [glass, [0.08, foot]], [glass, [head, h - 0.06]]] as const)
    block(sink, paint, f, u, v, [back - 0.05, back], { top: v[1] === foot, bottom: v[0] === head });
  sink.quiet = true;
  for (let i = 1; i < 4; i++) block(sink, paint, f, glass, [foot + (i * (head - foot)) / 4 - 0.014, foot + (i * (head - foot)) / 4 + 0.014], [back - 0.04, back - 0.005]);
  light(0.7);
  block(sink, paint, f, [glass[0], glass[1]], [0.3, 0.72], [back, back + 0.012]);
  sink.tone = [1, 1, 1];
  sink.face("glass", [f.at(glass[0], foot, back - 0.035), f.at(glass[1], foot, back - 0.035), f.at(glass[1], head, back - 0.035), f.at(glass[0], head, back - 0.035)]);
  block(sink, "steel", f, [b - 0.1, b - 0.04], [0.98, 1.32], [back, back + 0.012]);
  block(sink, "steel", f, [b - 0.09, b - 0.05], [0.93, 0.97], [back, back + 0.07]);
  sink.quiet = false;
  block(sink, "concrete", f, [-half, half], [-0.02, 0.08], [back - 0.05, 0.02]);
}

/** Two tall windows behind one brick front, with slim bars that show light against the glass by day. */
function stairWindow(sink: Sink, f: Frame) {
  const half = GLASS.w / 2, back = -0.13, line = 0.013;
  sink.quiet = true;
  for (const [foot, head, levels] of [
    [GLASS.foot, GLASS.split, [0.285, 0.57, 0.855, 1.42, 1.99]], [GLASS.next, GLASS.head, [0.56, 1.12, 1.68, 2.24]],
  ] as const) {
    sink.face("glass", [f.at(-half, foot, back), f.at(half, foot, back), f.at(half, head, back), f.at(-half, head, back)]);
    for (const [a, b] of [[-half, -half + 0.05], [half - 0.05, half], [-0.045, 0.045]]) block(sink, white, f, [a, b], [foot, head], [back, back + 0.055], { top: false, bottom: false });
    for (const [a, b] of [[foot, foot + 0.05], [head - 0.05, head]]) block(sink, white, f, [-half, half], [a, b], [back, back + 0.05], { left: false, right: false });
    for (const s of [-1, 1]) for (const u of [0.45, 0.865]) block(sink, white, f, [s * u - line, s * u + line], [foot, head], [back, back + 0.03], { top: false, bottom: false });
    for (const v of levels) block(sink, white, f, [-half, half], [foot + v - line, foot + v + line], [back, back + 0.028], { left: false, right: false });
  }
  sink.quiet = false;
  block(sink, white, f, [-half, half], [GLASS.split, GLASS.next], [back, 0.03]);
}

export function stairParts({ at, faces, flip }: Stair, floor: number): Part[] {
  const f = facing(at[0], floor, at[1], faces), s = flip ? -1 : 1;
  const across = (a: number, b: number): readonly [number, number] => (flip ? [-b, -a] : [a, b]);
  return [
    steps({ at, faces, wide: 4.4, top: floor - 0.04, landing: 1.5, bottom: floor - 0.16, rails: null, cheeks: null }),
    ({ sink }) => {
      block(sink, canopy, f, [-1.95, 1.95], [2.36, 2.49], [0, 0.75]);
      if (sink.far) return;
      door(sink, f.shift(DOOR.middle * s));
      stairWindow(sink, f);
      // Glass blocks in three rows, the mailbox and the bell.
      sink.quiet = true;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
        const u = across(0.5 + i * 0.205, 0.69 + i * 0.205), v = 1.45 + j * 0.325;
        block(sink, "glass", f, u, [v, v + 0.145], [0, 0.008], { left: false, right: false, top: false, bottom: false });
      }
      sink.quiet = false;
      block(sink, "black", f, across(0.02, 0.17), [1.08, 1.45], [0, 0.11]);
      block(sink, white, f, across(0.6, 0.72), [1.3, 1.36], [0, 0.04]);
    },
  ];
}
