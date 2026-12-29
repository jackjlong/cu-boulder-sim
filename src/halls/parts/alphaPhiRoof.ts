import { block, facing, type Frame, type Part, type Pt, type Sink } from "../../kit/index.ts";
import { brick, roofing, strip, timber } from "./alphaPhiTrim.ts";

// The steep roofs of Alpha Phi kick out over the walls. The kit's roofs are straight, so they stop at the wall
// and these skirts carry on from there. Heights and reach come from the laser survey.

type Skirt = {
  /** The wall line, from its left end as seen from outside, with the height where the kick starts. */
  f: Frame; long: number;
  /** [out, down] from there, to the lip. */
  line: readonly Pt[];
  /** Ends that show: brick under a gable's edge, or plain board. */
  left?: "brick" | "board"; right?: "brick" | "board";
};
const lip = 0.15;

function skirt(sink: Sink, { f, long, line, left, right }: Skirt) {
  const all: Pt[] = [[0, 0], ...line], [out, down] = line[line.length - 1];
  for (let i = 1; i < all.length; i++) {
    const [[w0, v0], [w1, v1]] = [all[i - 1], all[i]];
    sink.face(roofing, [f.at(0, -v0, w0), f.at(0, -v1, w1), f.at(long, -v1, w1), f.at(long, -v0, w0)], [0, 1, 0]);
  }
  sink.face(timber, [f.at(0, -down - lip, out), f.at(long, -down - lip, out), f.at(long, -down, out), f.at(0, -down, out)], f.out);
  sink.face(timber, [f.at(0, -down - lip, 0), f.at(long, -down - lip, 0), f.at(long, -down - lip, out), f.at(0, -down - lip, out)], [0, -1, 0]);
  if (sink.far) return;
  // A narrow gutter board stands on the lip.
  block(sink, timber, f, [0, long], [-down - 0.09, -down + 0.012], [out, out + 0.055]);
  for (const [u, kind, side] of [[0, left, -1], [long, right, 1]] as const) {
    if (!kind) continue;
    const { right: r } = f, face = [f.at(u, -down - lip, 0), ...all.map(([w, v]) => f.at(u, -v, w)), f.at(u, -down - lip, out)];
    sink.face(kind === "brick" ? brick : timber, face, [r[0] * side, 0, r[2] * side]);
    // The board along the gable's edge follows the curve down to the lip.
    const end = f.shift(u).turned(-90 * side), w = ([a, b]: Pt): Pt => [-side * a, -b - 0.12];
    for (let i = 1; i < all.length; i++) strip(sink, timber, end, w(all[i - 1]), w(all[i]), 0.22, 0.03, -0.02);
  }
}

/** Bricks stepping out from the corner of a gable to carry the foot of its roof. `side` is the way they step along the wall. */
function corbel(sink: Sink, f: Frame, side: number, top: number, reach: number) {
  const steps = 7, high = 0.079;
  for (let i = 0; i < steps; i++) {
    const v = top - (steps - i) * high, u = (reach * (i + 1)) / steps;
    block(sink, brick, f, side < 0 ? [-u, 0] : [0, u], [v, v + high], [-0.4, 0.012], { back: true, top: false });
  }
}

const main: readonly Pt[] = [[0.46, 0.47], [0.94, 0.85]];
const wing: readonly Pt[] = [[0.45, 0.45], [0.93, 0.81]];

export const skirts: Part = ({ sink }) => {
  const east = -284.25, west = -293.45, eave = 20.87, high = 20.93;
  const all: Skirt[] = [
    // East side: north of the chimney, over the balcony, and south of the wing.
    { f: facing(east, eave, 309.9, 90), long: 6.95, line: main, right: "brick" },
    { f: facing(east, eave, 315.3, 90), long: 3.25, line: [[0.75, 0.55], [1.66, 1.15]] },
    { f: facing(east, eave, 339.15, 90), long: 11.7, line: main, left: "brick" },
    // West side, broken by the recess of the back stair.
    { f: facing(west, eave, 302.95, 270), long: 24.45, line: main, left: "brick", right: "board" },
    { f: facing(west, eave, 329.35, 270), long: 9.8, line: main, left: "board", right: "brick" },
    // Both sides of the wing.
    { f: facing(-275.65, high, 320.92, 0), long: 8, line: wing, left: "brick" },
    { f: facing(-284.4, high, 327.5, 180), long: 8.75, line: wing, right: "brick" },
  ];
  for (const one of all) skirt(sink, one);
  if (sink.far) return;
  for (const [f, side, top] of [
    [facing(-276.11, 0, 320.92, 90), 1, 19.97], [facing(-276.11, 0, 327.5, 90), -1, 19.97],
    [facing(-284.25, 0, 338.95, 180), 1, 19.87], [facing(west, 0, 338.95, 180), -1, 19.87],
    [facing(-284.25, 0, 303.15, 0), -1, 19.87], [facing(west, 0, 303.15, 0), 1, 19.87],
    [facing(-283.13, 0, 315.25, 90), 1, 19.68],
  ] as const) corbel(sink, f, side, top, 0.62);
  // Boards along the edges of the two front gables, and plainer ones at the ends of the long range.
  for (const [f, half, ridge, tan, wide] of [
    [facing(-275.66, 0, 324.21, 90), 3.42, 25.33, 1.337, 0.24], [facing(-282.66, 0, 318.54, 90), 3.72, 24.48, 1.2527, 0.24],
    [facing(-288.85, 0, 302.96, 0), 4.75, 26.8, 1.289, 0.2], [facing(-288.85, 0, 339.14, 180), 4.75, 26.8, 1.289, 0.2],
  ] as const)
    for (const s of [-1, 1]) {
      const drop = wide * 0.5 * Math.hypot(1, tan) + 0.015;
      strip(sink, timber, f, [0, ridge - drop], [s * half, ridge - drop - half * tan], wide, 0.022, -0.02);
    }
};
