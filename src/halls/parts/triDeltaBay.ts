import { block, facing, flat, punched, row, middle, type Finish, type Frame, type Mass, type Part, type Pt } from "../../kit/index.ts";
import { archHead, stone } from "./triDeltaStone.ts";

// The stone bay under the big gable. The scan gives its plan, and the bay and front photographs its stones.
export const bayPlan: Pt[] = [[-264.05, 278.7], [-263.75, 278.7], [-262.05, 277.4], [-262.05, 274.8], [-263.75, 273.4], [-264.05, 273.4]];
const white: Finish = "whitePaint";
const low = { v: 1.05, h: 1.06 }, high = { v: 2.33, h: 0.84 };
const front = { w: 1.9, cols: 3 }, cant = { w: 1.24, cols: 2 };
const bar = 0.15, deep = 0.24;

const light = (w: number, cols: number, h: number, lights: readonly [number, number]) => punched({
  w, h, cols, deep, stone: bar, stoneFinish: stone, barsBack: 0.05, surround: null, sill: null,
  sash: { finish: white, frame: 0.065, lights, bar: 0.02 },
});
const rows = ({ w, cols }: typeof front) => [
  row(low.v, middle(), light(w, cols, low.h, [2, 3])), row(high.v, middle(), light(w, cols, high.h, [2, 2])),
];

export const bay = (brick: Finish): Mass => ({
  name: "bay", outline: bayPlan, walls: brick,
  roof: flat({ y: 16.2, parapet: 0.7, wall: 0.24, coping: stone, copingHigh: 0.12, copingOut: 0.05 }),
  faces: [{ on: 2, rows: rows(front) }, { on: [1, 3], rows: rows(cant) }],
});

export const bayStone = (floor: number): Part => ({ sink, ground }) => {
  for (let i = 1; i < 4; i++) {
    const [a, b] = [bayPlan[i], bayPlan[i + 1]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), half = long / 2;
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, bearing = (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI;
    const f: Frame = facing(x, floor, z, 180 - bearing), { w, cols } = i === 2 ? front : cant;
    const foot = ground(x, z) - floor - 0.3, out = 0.018, top = 3.63, r = w / 2;
    // Corner piers from the ground to the coping, built of tall blocks.
    const wide = i === 2 ? 0.33 : 0.3;
    for (const s of [-1, 1]) {
      const inner = i !== 2 && s === (i === 1 ? -1 : 1);
      const cuts = sink.far ? [foot, inner ? 3.27 : top] : inner ? [0.88, 1.62, 2.4, 3.27] : [foot, 0.42, 0.88, 1.62, 2.16, 2.86, 3.27, top];
      const span = s < 0 ? [-half, inner ? -r : -half + wide] as const : [inner ? r : half - wide, half] as const;
      for (let k = 1; k < cuts.length; k++) {
        const t = 0.94 + 0.03 * ((k * 5 + i + (s > 0 ? 1 : 0)) % 3);
        sink.tone = [t, t * 0.99, t * 0.97];
        block(sink, stone, f, span, [cuts[k - 1] + (k > 1 ? 0.006 : 0), cuts[k]], [0, out], { top: false, bottom: false });
      }
    }
    sink.tone = [1, 1, 1];
    // Stone between the piers and the lights, and the course over the heads.
    for (const s of [-1, 1]) if (half - wide > r + 0.005) block(sink, stone, f, s < 0 ? [-half + wide, -r] : [r, half - wide], [0.88, 3.27], [0, out], { top: false, bottom: false });
    block(sink, stone, f, [-r, r], [high.v + high.h, 3.27], [0, out], { left: false, right: false });
    block(sink, stone, f, [-r, r], [low.v + low.h, high.v], [0, out], { left: false, right: false });
    // The sill course slopes out from under the lights.
    sink.face(stone, [f.at(-r, 0.99, out + 0.05), f.at(r, 0.99, out + 0.05), f.at(r, low.v + 0.09, -deep + 0.03), f.at(-r, low.v + 0.09, -deep + 0.03)], [0, 1, 0]);
    block(sink, stone, f, [-half, half], [0.88, 0.99], [0, out + 0.05]);
    if (sink.far) continue;
    // A drip mould over the heads.
    block(sink, stone, f, [-r - 0.07, r + 0.07], [3.21, 3.27], [0, 0.1]);
    block(sink, stone, f, [-r - 0.04, r + 0.04], [3.16, 3.21], [0, 0.055]);
    // The transom slopes like the sill.
    sink.face(stone, [f.at(-r, high.v - 0.05, out + 0.03), f.at(r, high.v - 0.05, out + 0.03), f.at(r, high.v + 0.075, -deep + 0.03), f.at(-r, high.v + 0.075, -deep + 0.03)], [0, 1, 0]);
    block(sink, stone, f, [-r, r], [high.v - 0.1, high.v - 0.05], [0, out + 0.03]);
    const pane = (w - bar * (cols - 1)) / cols;
    for (let c = 0; c < cols; c++) {
      const u = -r + pane / 2 + c * (pane + bar), g = f.shift(u, 0);
      // Two rolls round every light, and an arch cut into the stone above each upper one.
      for (const [inset, back] of [[0.022, -0.06], [0.05, -0.13]])
        for (const [v, h] of [[low.v, low.h], [high.v, high.h - 0.2]]) {
          for (const s of [-1, 1]) block(sink, stone, g, s < 0 ? [-pane / 2, -pane / 2 + inset] : [pane / 2 - inset, pane / 2], [v, v + h], [-deep, back], { top: false, bottom: false, left: s > 0, right: s < 0 });
          if (v === low.v) block(sink, stone, g, [-pane / 2, pane / 2], [v + h - inset, v + h], [-deep, back], { top: false, left: false, right: false });
        }
      archHead(sink, g, pane / 2, 0.2, high.v + high.h - 0.03, -0.02, -0.09);
      archHead(sink, g, pane / 2 - 0.03, 0.19, high.v + high.h - 0.07, -0.09, -deep + 0.03);
      for (const s of [-1, 1]) sink.face(stone, [g.at(s * (pane / 2 - 0.03), high.v + high.h - 0.26, -0.09), g.at(s * (pane / 2), high.v + high.h - 0.26, -0.09), g.at(s * (pane / 2), high.v + high.h, -0.09), g.at(s * (pane / 2 - 0.03), high.v + high.h, -0.09)], g.out);
      // The mullions stand forward as a narrow nib.
      if (c) block(sink, stone, f.shift(u - pane / 2 - bar / 2, 0), [-0.03, 0.03], [low.v + 0.02, high.v + high.h], [-0.06, 0.012], { top: false, bottom: false });
    }
  }
  if (sink.far) return;
  // A floodlight stands in the middle of the parapet.
  const f = facing(-262.05, 16.02, 276.14, 90);
  block(sink, "black", f, [-0.05, 0.05], [0, 0.07], [0, 0.06]);
  block(sink, "black", f, [-0.13, 0.13], [0.05, 0.2], [0.04, 0.22], { back: true });
  sink.face("glass", [f.at(-0.11, 0.07, 0.224), f.at(0.11, 0.07, 0.224), f.at(0.11, 0.18, 0.224), f.at(-0.11, 0.18, 0.224)], f.out);
};

