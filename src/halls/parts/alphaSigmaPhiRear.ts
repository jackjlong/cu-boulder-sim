import { block, facing, type Part, type Pt, type Vec } from "../../kit/index.ts";
import { pipe } from "./alphaSigmaPhiYard.ts";
import { roofing, slateWall, sweep, white } from "./alphaSigmaPhiTrim.ts";

// The rear and south side of 1019 14th Street. Positions come from the scan, and the finishes from one small aerial.

/** The skirts of shingles that hide the edges of the flat rear roofs. */
export const skirts: Part = ({ sink }) => {
  const wing = (d: number): Pt[] => [[-382.05, 303.19 - d], [-392.72 - d, 303.19 - d], [-392.72 - d, 308.1 + d], [-385 - d, 308.1 + d], [-385 - d, 312.2 + d], [-382.05, 312.2 + d]];
  sweep(sink, wing, [[-0.3, 25.98], [0.06, 26.03, white], [0.12, 25.95, roofing], [0.88, 25.22, roofing], [0.88, 25.1], [0, 25.08]]);
  const low = (d: number): Pt[] => [[-392.7 - d, 308.12], [-392.7 - d, 317.3 + d], [-384.78, 317.3 + d]];
  sweep(sink, low, [[-0.3, 22.72], [0.06, 22.8, white], [0.95, 21.68, roofing], [0.95, 21.56], [0, 21.54]]);
};

/** The painted chimney on the south gable, in three widths with sloped shoulders. */
export const southChimney: Part = ({ sink, wall }) => {
  const f = facing(-377.45, 0, 316.45, 180);
  // Left and right edge, depth, foot and top of each width.
  const parts = [[-1.2, 1.04, 0.42, 18.6, 22.2], [-0.9, 0.78, 0.4, 22.42, 25.1], [-0.55, 0.5, 0.37, 25.36, 30.55]] as const;
  parts.forEach(([a, b, w, y0, y1], i) => {
    block(sink, slateWall, f, [a, b], [y0, y1], [i === 2 ? -0.35 : -0.05, w], { bottom: false, top: false, back: i === 2 });
    const next = parts[i + 1];
    if (!next) return;
    const [c, d, x, y] = next, low = [f.at(a, y1, -0.05), f.at(a, y1, w), f.at(b, y1, w), f.at(b, y1, -0.05)], high = [f.at(c, y, -0.05), f.at(c, y, x), f.at(d, y, x), f.at(d, y, -0.05)];
    const out: Vec[] = [[-1, 1, 0], [0, 1, 1], [1, 1, 0]];
    out.forEach((n, k) => sink.face(slateWall, [low[k], low[k + 1], high[k + 1], high[k]], n));
  });
  for (const [more, y0, y1] of [[0.05, 30.5, 30.6], [0.1, 30.6, 30.78], [0.05, 30.78, 30.86]]) block(sink, slateWall, f, [-0.55 - more, 0.5 + more], [y0, y1], [-0.35 - more, 0.37 + more], { back: true });
  wall([[-378.65, 316.4], [-376.41, 316.4], [-376.41, 316.87], [-378.65, 316.87]]);
};

/** The iron fire stair over the low rear roof, down to the yard. */
export const fireStair: Part = ({ sink, ground, low }) => {
  const z = 310.95, half = 0.55, yard = ground(-398.1, z);
  const flights = [[-385.7, 26.05, -390.2, 22.86], [-392.7, 22.86, -398, yard + 0.05]] as const;
  const f = facing(0, 0, z, 270);
  block(sink, "black", f, [-half, half], [26, 26.05], [382, 385.7], { back: true });
  block(sink, "black", f, [-half, half], [22.8, 22.86], [390.2, 392.7], { back: true });
  for (const [x0, y0, x1, y1] of flights) {
    for (const s of [-1, 1]) {
      const at = (x: number, y: number): Vec => [x, y, z + s * half];
      for (const n of [-1, 1]) sink.face("black", [at(x0, y0), at(x1, y1), at(x1, y1 - 0.24), at(x0, y0 - 0.24)], [0, 0, n]);
      if (!sink.far) for (const up of [0.5, 0.95]) pipe(sink, "black", [at(x0, y0 + up), at(x1, y1 + up)], 0.018);
      if (!sink.far) for (let k = 0; k <= 4; k++) { const t = k / 4, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; pipe(sink, "black", [at(x, y - 0.1), at(x, y + 0.95)], 0.016); }
    }
    const count = Math.round((y0 - y1) / 0.19);
    for (let i = 1; i < count; i++) {
      const t = i / count, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      if (!sink.far) block(sink, "black", f, [-half, half], [y - 0.03, y], [-x - 0.13, -x + 0.13], { back: true });
    }
  }
  if (!sink.far) for (const [x0, x1, y] of [[-382.6, -385.7, 26.05], [-390.2, -392.7, 22.86]]) for (const s of [-1, 1]) for (const up of [0.5, 0.95]) pipe(sink, "black", [[x0, y + up, z + s * half], [x1, y + up, z + s * half]], 0.018);
  for (const x of [-392.6, -396.4]) for (const s of [-1, 1]) block(sink, "black", facing(x, 0, z + s * half, 270), [-0.04, 0.04], [yard - 0.2, x < -395 ? 20.6 : 22.8], [-0.04, 0.04], { back: true });
  low([[-398.2, z - half], [-392.7, z - half], [-392.7, z + half], [-398.2, z + half]]);
};
