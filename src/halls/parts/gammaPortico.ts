import { block, type Finish, type Frame, type Part, type Pt, type Sink } from "../../kit/index.ts";
import { PORTICO, type GammaPaint } from "./gammaWalls.ts";
import { moulding, type Profile } from "./houseTrim.ts";

// The two-storey portico of Gamma Phi Beta: four square fluted columns, a deep box beam, a boarded ceiling and a rail on the flat roof.

export const FLOOR = 16.02;
const BEAM = 21.44, CEILING = 21.93, DECK = 22.07;
export const spots: readonly number[] = [-4.45, -1.485, 1.485, 4.45];
/** Middle of the columns, out from the brick, and half their width and depth. */
export const middle = 1.65, SHAFT: Pt = [0.24, 0.21];

const beam: Profile = [[0, BEAM], [0, 21.69], [0.02, 21.7], [0.02, 21.73], [0.06, 21.745], [0.13, 21.79], [0.15, 21.8], [0.15, 21.83], [0.2, 21.84], [0.2, 21.89]];
const farBeam: Profile = [[0, BEAM], [0, 21.7], [0.2, 21.89]];

/** A square shaft that swells and narrows. Rows are [height, half width, half depth]. */
function squared(sink: Sink, finish: Finish, f: Frame, rows: readonly (readonly [number, number, number])[]) {
  for (let i = 1; i < rows.length; i++) {
    const [h0, a0, b0] = rows[i - 1], [h1, a1, b1] = rows[i];
    if (a0 === a1 && b0 === b1) { block(sink, finish, f, [-a0, a0], [h0, h1], [-b0, b0], { back: true, top: false, bottom: false }); continue; }
    const at = (h: number, a: number, b: number) => [f.at(-a, h, b), f.at(a, h, b), f.at(a, h, -b), f.at(-a, h, -b)];
    const low = at(h0, a0, b0), high = at(h1, a1, b1);
    for (let k = 0; k < 4; k++) sink.face(finish, [low[k], low[(k + 1) % 4], high[(k + 1) % 4], high[k]]);
  }
}

/** Nine shallow grooves on each face. */
export function flutes(sink: Sink, finish: Finish, f: Frame, half: number, [v0, v1]: Pt, n: number, edge = 0.03, deep = 0.014) {
  const p = (2 * (half - edge)) / n, shape: Pt[] = [[0.13, 0], [0.3, -deep], [0.7, -deep], [0.87, 0]];
  const line: Pt[] = [[-half, 0], ...Array.from({ length: n }, (_, i) => shape.map(([s, w]): Pt => [-half + edge + (i + s) * p, w])).flat(), [half, 0]];
  for (let i = 1; i < line.length; i++) sink.face(finish, [f.at(line[i - 1][0], v0, line[i - 1][1]), f.at(line[i][0], v0, line[i][1]), f.at(line[i][0], v1, line[i][1]), f.at(line[i - 1][0], v1, line[i - 1][1])]);
}

function column(sink: Sink, white: Finish, f: Frame) {
  const [a, b] = SHAFT, neck = 5.08;
  if (sink.far) return squared(sink, white, f, [[0, 0.36, 0.33], [0.24, a, b], [neck, a, b], [BEAM - FLOOR, 0.285, 0.255]]);
  const row = (h: number, more: number) => [h, a + more, b + more] as const;
  squared(sink, white, f, [row(0, 0.15), row(0.1, 0.15), row(0.1, 0.13), row(0.125, 0.125), row(0.16, 0.085), row(0.2, 0.05), row(0.235, 0.035), row(0.235, 0.02), row(0.26, 0)]);
  for (let k = 0; k < 4; k++) {
    const [half, out] = k % 2 ? [b, a] : [a, b];
    flutes(sink, white, f.turned(k * 90).shift(0, 0, out), half, [0.26, neck], k % 2 ? 8 : 9);
  }
  squared(sink, white, f, [row(neck, 0), row(neck, 0.018), row(neck + 0.035, 0.018), row(neck + 0.035, 0.002), row(5.2, 0.002), row(5.215, 0.015), row(5.245, 0.02), row(5.29, 0.04), row(5.3, 0.045), row(5.33, 0.045), row(5.33, 0.055), row(BEAM - FLOOR, 0.055)]);
}

/** `f` faces the street from the brick, in the middle of the porch, with its origin at height 0. */
export const gammaPortico = (f: Frame, p: GammaPaint, boards: Finish): Part => ({ sink, wall }) => {
  const { white } = p, { out, half } = PORTICO, on = (u: number, w: number): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]];
  for (const u of spots) {
    column(sink, white, f.shift(u, FLOOR, middle));
    const [x, z] = on(u, middle);
    wall([[x - 0.25, z - 0.28], [x + 0.25, z - 0.28], [x + 0.25, z + 0.28], [x - 0.25, z + 0.28]]);
  }
  // The north end dies into the front gable, whose brick stands 1.12 m out and ends 4.48 m from the middle.
  const flank = 1.12, rib = 0.42, inside = half - 0.34;
  moulding(sink, white, [on(-half, 0), on(-half, out), on(half, out), on(half, flank)], sink.far ? farBeam : beam);
  const hidden = { front: false, left: false, right: false, top: false };
  block(sink, white, f, [-half, half], [BEAM, CEILING], [out - rib, out], { ...hidden, back: true });
  block(sink, white, f, [-half, -inside], [BEAM, CEILING], [0, out - rib], { ...hidden, right: true });
  block(sink, white, f, [inside, half], [BEAM, CEILING], [flank, out - rib], { ...hidden, left: true });
  sink.face(boards, [f.at(-inside, CEILING, 0), f.at(4.48, CEILING, 0), f.at(4.48, CEILING, out - rib), f.at(-inside, CEILING, out - rib)], [0, -1, 0]);
  sink.face("gravel", [f.at(-half - 0.52, DECK, 0.3), f.at(half + 0.52, DECK, 0.3), f.at(half + 0.52, DECK, out + 0.52), f.at(-half - 0.52, DECK, out + 0.52)], [0, 1, 0]);

  // Rail along the front of the roof only.
  const g = f.shift(0, 0, 2.08), posts = [-4.4, -1.475, 1.475, 4.4], t = 0.13;
  for (const u of posts) {
    block(sink, white, g, [u - t, u + t], [DECK, 22.93], [-t, t], { back: true, bottom: false, top: sink.far });
    if (!sink.far) block(sink, white, g, [u - t - 0.02, u + t + 0.02], [22.93, 22.96], [-t - 0.02, t + 0.02], { back: true });
  }
  for (let i = 1; i < posts.length; i++) {
    const a = posts[i - 1] + t, b = posts[i] - t, ends = { back: true, left: false, right: false };
    block(sink, white, g, [a, b], [22.8, 22.845], [-0.045, 0.045], ends);
    block(sink, white, g, [a, b], [22.15, 22.2], [-0.03, 0.03], ends);
    const n = sink.far ? 6 : 18, r = sink.far ? 0.03 : 0.016;
    sink.quiet = true;
    for (let k = 0; k < n; k++) {
      const u = a + ((b - a) * (k + 0.5)) / n;
      if (sink.far) sink.face(white, [g.at(u - r, 22.2), g.at(u + r, 22.2), g.at(u + r, 22.8), g.at(u - r, 22.8)], g.out);
      else block(sink, white, g, [u - r, u + r], [22.2, 22.8], [-r, r], { back: true, top: false, bottom: false });
    }
    sink.quiet = false;
  }
  if (sink.far) return;
  sink.quiet = true;
  // White strip where the ceiling meets the brick, and the joints of its dark boards.
  block(sink, white, f, [-inside, 4.48], [21.82, CEILING], [0, 0.04], { left: false, right: false });
  for (let u = -inside + 0.1; u < 4.45; u += 0.1) sink.face("black", [f.at(u, CEILING - 0.002, 0.04), f.at(u + 0.006, CEILING - 0.002, 0.04), f.at(u + 0.006, CEILING - 0.002, out - rib), f.at(u, CEILING - 0.002, out - rib)], [0, -1, 0]);
  sink.quiet = false;
};
