import { block, facing, open, punched, row, middle, type Frame, type Mass, type Part, type Pt, type Sink } from "../../kit/index.ts";
import { cheek, flatArc, roofing, round, white } from "./chiOmegaTrim.ts";

// The white dormers with curved hoods, and the small louvred ones above them. Each dormer is a little mass with a window. The curved
// gable, the moulded hood and the curved roof behind it are drawn here. Places and heights come from the laser survey.

type Way = "n" | "e" | "s";
const bearing = { n: 0, e: 90, s: 180 };
type Dormer = { way: Way; /** Survey x or z of its middle. */ at: number; /** The wall plane it stands on. */ wall: number; wide?: boolean; foot?: number };

const EAST = -164.85, SOUTH = 337.7, NORTH = 313.68;
const list: readonly Dormer[] = [
  { way: "e", at: 319.3, wall: EAST }, { way: "e", at: 317.62, wall: EAST }, { way: "e", at: 315.93, wall: EAST },
  { way: "s", at: -167.2, wall: 321.92 },
  { way: "e", at: 325.67, wall: -170 }, { way: "e", at: 323.64, wall: -170 },
  { way: "e", at: 334.25, wall: -167.27 },
  ...[-169.6, -171.85, -174.2, -176.5, -180.35].map((at): Dormer => ({ way: "s", at, wall: SOUTH, wide: true })),
  ...[-176.2, -172.4, -167.35].map((at): Dormer => ({ way: "n", at, wall: NORTH })),
];
const OUT = 0.1, SPRING = 19.18, SILL = 18.05;
const halfOf = (d: Dormer) => (d.wide ? 0.74 : 0.525);

/** A frame on the front of a dormer, with `u` 0 in its middle. */
const front = ({ way, at, wall }: Dormer): Frame =>
  way === "e" ? facing(wall + OUT, 0, at, bearing[way]) : facing(at, 0, wall + (way === "s" ? OUT : -OUT), bearing[way]);

const light = (w: number, h: number, cols: number) => punched({
  w, h, cols, head: "segment", rise: cols > 1 ? 0.2 : 0.1, deep: 0.1, stone: 0.05, stoneFinish: white, barsBack: 0.05, surround: { finish: white, wide: 0.05, out: 0.02 }, sill: null,
  sash: { finish: white, frame: 0.035, bar: 0.016, lights: [2, 4] },
});

export const dormers = (floor: number): Mass[] => list.map((d) => {
  const f = front(d), half = halfOf(d), corner = (u: number, w: number): Pt => { const [x, , z] = f.at(u, 0, w); return [x, z]; };
  return {
    name: "dormer", outline: [corner(half, 0), corner(-half, 0), corner(-half, -1.5), corner(half, -1.5)], foot: 17.7, walls: cheek, roof: open(SPRING),
    // Side 0 is the front.
    faces: [{ on: 0, walls: white, rows: [row(18.15 - floor, middle(), d.wide ? light(0.92, 0.96, 2) : light(0.44, 0.92, 1))] }, { on: 2, none: true }],
  };
});

/** A curved gable with its moulded hood, and the curved roof that runs back into the slope. */
export function hood(sink: Sink, f: Frame, half: number, spring: number, rise: number, back: number) {
  const inner = flatArc(half + 0.03, spring, rise), n = sink.far ? 4 : 12;
  const arc = (out: number) => round(0, inner.v, inner.r + out, 90 - inner.a, 90 + inner.a, n);
  const base = arc(0);
  sink.face(white, [...base.map(([u, v]) => f.at(u, v, 0))], f.out);
  // From the wall outward and over the top: a cove, a band and a lip.
  const profile: Pt[] = sink.far ? [[0, 0], [0, 0.13], [0.13, 0.13]] : [[-0.012, 0], [-0.012, 0.035], [0.03, 0.05], [0.03, 0.085], [0.075, 0.105], [0.075, 0.15], [0.13, 0.15]];
  const rows = profile.map(([out, w]) => ({ ring: arc(out), w }));
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < n; i++) {
    const [a, b] = [rows[k - 1], rows[k]];
    sink.face(white, [f.at(...a.ring[i], a.w), f.at(...b.ring[i], b.w), f.at(...b.ring[i + 1], b.w), f.at(...a.ring[i + 1], a.w)]);
  }
  const lid = arc(0.135), last = rows[rows.length - 1].w;
  for (let i = 0; i < n; i++) {
    const [u0, v0] = lid[i], [u1, v1] = lid[i + 1];
    sink.face(roofing, [f.at(u0, v0, last + 0.01), f.at(u1, v1, last + 0.01), f.at(u1, v1, -back), f.at(u0, v0, -back)].reverse(), [f.right[0] * (u0 + u1), 1, f.right[2] * (u0 + u1)]);
  }
  // Under the ends of the roof, along the sides.
  for (const s of [0, n]) {
    const [u, v] = lid[s], side = s ? -1 : 1, ring = rows.map(({ ring: r, w }) => f.at(...r[s], w));
    sink.face(white, [...ring, f.at(u, v, last), f.at(u, v, 0)], [f.right[0] * side, -0.4, f.right[2] * side]);
    const [p, q] = [base[s], lid[s]];
    sink.face(white, [f.at(...p, 0), f.at(...p, -back), f.at(...q, -back), f.at(...q, 0)], [f.right[0] * side, -1, f.right[2] * side]);
  }
}

/** A small white louvred dormer. `f` stands on its face with `v` 0 at its foot. */
export function louvre(sink: Sink, f: Frame, half: number, high: number, back: number) {
  block(sink, white, f, [-half, half], [-0.12, high], [-back, 0], { top: false, bottom: false });
  if (!sink.far) {
    block(sink, "dark", f, [-half + 0.09, half - 0.09], [0.09, high - 0.02], [0, 0.004], { top: false, bottom: false, left: false, right: false });
    sink.quiet = true;
    const n = 6, step = (high - 0.13) / n;
    for (let i = 0; i < n; i++) {
      const v = 0.1 + step * i;
      sink.face(white, [f.at(-half + 0.09, v, 0.035), f.at(half - 0.09, v, 0.035), f.at(half - 0.09, v + step * 0.62, 0.006), f.at(-half + 0.09, v + step * 0.62, 0.006)], f.out);
    }
    sink.quiet = false;
    for (const s of [-1, 1]) block(sink, white, f, s < 0 ? [-half, -half + 0.09] : [half - 0.09, half], [0.03, high], [0, 0.04], { top: false, bottom: false });
    block(sink, white, f, [-half - 0.04, half + 0.04], [-0.02, 0.06], [-0.1, 0.07]);
  }
  hood(sink, f, half, high, 0.1, back);
}

export const dormerHoods: Part = ({ sink }) => {
  for (const d of list) {
    const f = front(d), half = halfOf(d);
    hood(sink, f, half, SPRING, d.wide ? 0.29 : 0.25, 1.5);
    if (!sink.far) block(sink, white, f, [-half - 0.05, half + 0.05], [SILL - 0.08, SILL], [-0.2, 0.1]);
  }
  // Louvres on the main roof: one over the entrance and two at the back.
  louvre(sink, facing(-171.98, 21.22, 324.72, 90), 0.29, 0.8, 1);
  for (const z of [322.35, 328.5]) louvre(sink, facing(-176.55, 21.32, z, 270), 0.29, 0.8, 1);
};
