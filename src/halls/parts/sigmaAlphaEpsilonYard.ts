import { block, blocks, facing, paintedWood, railing, turnedShaft, type Finish, type Part, type Pt, type Sink } from "../../kit/index.ts";
import { houseWalks } from "../../houseWalks.ts";
import type { Elevation } from "../../site.ts";
import { frontWalk } from "./frontWalk.ts";
import { brick, front, oldStone, plan, rear, spot, stone, walls } from "./sigmaAlphaEpsilonTrim.ts";

// The roof, the front patio and the courtyard wall of 1005 Broadway. Levels come from the 2020 scan, the panels from the
// rear aerial and a photograph taken on the roof.

export const patio = { from: -4.95, to: 5.35, out: 3.6, top: 9.1 };
const step = { from: -2.9, to: 2.55, out: -11.75, top: 9.42 }, side = { from: -8.2, to: -5.7, out: -11.7, top: 9.42 };

/** The survey rounds the patio and the rear steps into the slope around them. Lower it under what is built. */
export const patioGrade = (base: Elevation): Elevation => (x, z) => {
  const y = base(x, z), dx = x + 176.53, dz = z - 287.69, u = -0.8039 * dx - 0.5948 * dz, w = 0.5948 * dx - 0.8039 * dz;
  if (w > -1 && w < patio.out + 0.1 && u > patio.from - 0.1 && u < patio.to + 0.1) return Math.min(y, patio.top - 0.17);
  if (w > -1 && w < patio.out + 0.6 && Math.abs(u) < 10.6) return Math.min(y, 8.92);
  if (w < -10 && w > -13 && u > -10 && u < 10) return Math.min(y, 9.12);
  return y;
};

const quad = (a: number, b: number, c: number, d: number): Pt[] => [spot(a, d), spot(b, d), spot(b, c), spot(a, c)];
const membrane = paintedWood([0.56, 0.56, 0.55], { worn: 2 });

/** The roof falls a little toward the rear eave, between parapets on the other three sides. */
export function roof(sink: Sink) {
  const f = plan, { front: a, rear: b, northwest: c, southeast: d } = walls, thick = 0.3, foot = 18.7, wall = 19.46;
  const y = (w: number) => 19.23 + 0.0456 * w, eave = b - 0.36;
  sink.face(membrane, [f.at(d, y(a), a - thick), f.at(c, y(a), a - thick), f.at(c, y(eave), eave), f.at(d, y(eave), eave)], [0, 1, 0]);
  // The rear eave with its white metal edge and gutter.
  block(sink, membrane, f, [d + 0.02, c - 0.02], [y(eave) - 0.14, y(eave) + 0.012], [eave - 0.02, eave], { back: true, front: false });
  sink.face(membrane, [f.at(d, y(eave) - 0.13, eave), f.at(c, y(eave) - 0.13, eave), f.at(c, y(eave) - 0.13, b), f.at(d, y(eave) - 0.13, b)], [0, -1, 0]);
  if (!sink.far) block(sink, membrane, f, [d + 0.02, c - 0.02], [y(eave) - 0.1, y(eave) - 0.02], [eave - 0.11, eave - 0.02], { back: true, front: false, top: false });
  // Parapets: brick outside, roofing inside, and a stone coping in long pieces.
  const outside = { back: false, top: false, bottom: false };
  block(sink, brick, f, [d, c], [foot, wall], [a - thick, a], { ...outside, left: false, right: false });
  sink.face(membrane, [f.at(d, 18.9, a - thick), f.at(c, 18.9, a - thick), f.at(c, wall, a - thick), f.at(d, wall, a - thick)], [-f.nx, 0, -f.nz]);
  for (const [u, s] of [[d, -1], [c, 1]] as const) {
    const inner = u - s * thick, n = [f.right[0] * s, 0, f.right[2] * s] as const;
    sink.face(brick, [f.at(u, foot, a), f.at(u, foot, b), f.at(u, wall, b), f.at(u, wall, a)], n);
    sink.face(membrane, [f.at(inner, foot, a), f.at(inner, foot, b), f.at(inner, wall, b), f.at(inner, wall, a)], [-n[0], 0, -n[2]]);
    sink.face(brick, [f.at(u, foot, b), f.at(inner, foot, b), f.at(inner, wall, b), f.at(u, wall, b)], [-f.nx, 0, -f.nz]);
  }
  const coping = (from: Pt, to: Pt, across: Pt, along: boolean) => {
    const long = along ? to[0] - from[0] : to[1] - from[1], n = sink.far ? 1 : Math.round(long / 1.15);
    for (let i = 0; i < n; i++) {
      const p = (along ? from[0] : from[1]) + (long * i) / n + (i ? 0.004 : 0), q = (along ? from[0] : from[1]) + (long * (i + 1)) / n, k = 0.86 + 0.09 * Math.sin(i * 4.7);
      sink.tone = [k, k, k];
      block(sink, stone, f, along ? [p, q] : across, [wall, wall + 0.12], along ? across : [p, q], { back: true });
    }
    sink.tone = [1, 1, 1];
  };
  coping([d - 0.05, 0], [c + 0.05, 0], [a - thick - 0.04, a + 0.055], true);
  coping([0, b - 0.04], [0, a - thick - 0.04], [d - 0.05, d + thick + 0.04], false);
  coping([0, b - 0.04], [0, a - thick - 0.04], [c - thick - 0.04, c + 0.05], false);
  // Two rows of three solar panels, tilted toward the rear.
  const panel = paintedWood([0.012, 0.014, 0.035]);
  for (const low of [-3.6, -5.5]) for (let i = 0; i < 3; i++) {
    const u0 = -3.15 + i * 2.02, u1 = u0 + 1.98, high = low + 0.97, p = (u: number, w: number, h: number) => f.at(u, y(w) + h, w), up = [-f.nx * 0.25, 1, -f.nz * 0.25] as const;
    sink.face("steel", [p(u0, low, 0.12), p(u1, low, 0.12), p(u1, high, 0.36), p(u0, high, 0.36)], up);
    const e = 0.025;
    sink.face(panel, [p(u0 + e, low + e, 0.13), p(u1 - e, low + e, 0.13), p(u1 - e, high - e, 0.364), p(u0 + e, high - e, 0.364)], up);
    if (sink.far) continue;
    sink.face("dark", [p(u0, high, 0.36), p(u1, high, 0.36), p(u1, high, 0.32), p(u0, high, 0.32)], f.out);
    sink.face("steel", [p(u0, low, 0.12), p(u1, low, 0.12), p(u1, low, 0.08), p(u0, low, 0.08)], [-f.nx, 0, -f.nz]);
    sink.quiet = true;
    for (let k = 1; k < 6; k++) { const w = low + (0.97 * k) / 6, h = 0.12 + (0.24 * k) / 6; sink.face("steel", [p(u0 + e, w - 0.004, h + 0.009), p(u1 - e, w - 0.004, h + 0.009), p(u1 - e, w + 0.004, h + 0.011), p(u0 + e, w + 0.004, h + 0.011)], up); }
    sink.quiet = false;
    for (const u of [u0 + 0.25, u1 - 0.25]) block(sink, "black", f, [u - 0.22, u + 0.22], [y(low), y(low) + 0.09], [low - 0.42, high + 0.1], { back: true, bottom: false });
  }
  if (sink.far) return;
  // The hatch by the northwest chimney, a turbine vent and some pipes.
  block(sink, membrane, f, [6.7, 7.6], [18.9, 19.3], [-5.4, -4.5], { back: true, bottom: false });
  block(sink, paintedWood([0.2, 0.07, 0.04]), f, [6.65, 7.65], [19.3, 19.36], [-5.45, -4.45], { back: true });
  const stack = (u: number, w: number, rows: readonly Pt[], finish: Finish = "steel") => { const [x, , z] = f.at(u, 0, w); turnedShaft(sink, finish, [x, y(w) - 0.02, z], rows, 10, true); };
  stack(4.4, -7.6, [[0, 0.17], [0.32, 0.17], [0.32, 0.29], [0.5, 0.29], [0.56, 0.2]]);
  for (const [u, w] of [[2.2, -8.8], [5.3, -9], [-1.6, -7.8], [8.6, -8.4], [-6.2, -6.2]]) stack(u, w, [[0, 0.05], [0.38, 0.05]], membrane);
  // The metal flue on the northwest chimney.
  const [x, , z] = f.at(10.55, 0, -6.02);
  turnedShaft(sink, "steel", [x, 21.4, z], [[0, 0.13], [0.3, 0.13], [0.3, 0.2], [0.34, 0.2], [0.34, 0.14], [0.42, 0.14], [0.42, 0.21], [0.47, 0.2], [0.5, 0.06]], 14, true);
}

const yardBrick = blocks({ high: 0.1, long: 0.3, gap: 0.011, rough: 0.05, vary: 0.11, joint: [0.36, 0.3, 0.24], mix: [{ color: [0.2, 0.1, 0.075], share: 4 }, { color: [0.255, 0.135, 0.1], share: 3 }, { color: [0.15, 0.075, 0.06], share: 2 }] });

const walk = houseWalks.find(({ house }) => house === "Sigma Alpha Epsilon")!;
export const yard: Part = (site) => {
  const { sink, step: lift, low } = site;
  const slab = (r: { from: number; to: number; top: number }, w: Pt, finish: Finish = "concrete") => {
    block(sink, finish, plan, [r.from, r.to], [r.top - 0.45, r.top], w, { back: true, bottom: false });
    lift(quad(r.from, r.to, w[0], w[1]), () => r.top);
  };
  slab(patio, [walls.front - 0.02, patio.out], "buff");
  // Low concrete steps at the rear doors.
  for (const r of [step, side]) {
    slab(r, [r.out, walls.rear + 0.02]);
    slab({ from: r.from, to: r.to, top: r.top - 0.16 }, [r.out - 0.34, r.out]);
  }
  frontWalk(walk)(site);
  // The concrete foot of the walls shows where the ground is low.
  for (const [a, b] of [[walls.southeast - 0.03, patio.from], [patio.to, walls.northwest + 0.03]]) block(sink, "concrete", front, [a, b], [8.4, 9.22], [0, 0.03]);
  block(sink, "concrete", plan, [walls.northwest, walls.northwest + 0.035], [8.4, 9.22], [walls.rear, walls.front + 0.03], { back: true });

  // The brown brick wall around the lawn to the southeast, on the line in the scan, and the gate beside the house.
  const line: Pt[] = [[-13.3, 3.1], [-13.4, 5.95], [-17.7, 5.8], [-20, 4.75], [-22, 3.65], [-24, 2.55], [-26, 1.3], [-27.6, -0.6], [-29.2, -2.6], [-31, -4.6]];
  const pier = ([u, w]: Pt) => {
    const [x, z] = spot(u, w), g = facing(x, 0, z, 36.5);
    block(sink, yardBrick, g, [-0.27, 0.27], [8.2, 10.55], [-0.27, 0.27], { back: true, top: false, bottom: false });
    block(sink, "limestone", g, [-0.32, 0.32], [10.55, 10.66], [-0.32, 0.32], { back: true });
    low(quad(u - 0.27, u + 0.27, w - 0.27, w + 0.27));
  };
  for (const p of [[-11.15, 3.2] as Pt, line[0], line[1], line[2], line[4], line[6], line[8]]) pier(p);
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = spot(...line[i - 1]), [bx, bz] = spot(...line[i]), long = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / long, dz = (bz - az) / long;
    // A frame along this length. The wall is the same on both faces.
    const g = facing(ax, 0, az, (Math.atan2(-dz, -dx) * 180) / Math.PI), u: Pt = [0, long];
    block(sink, yardBrick, g, u, [8.2, 10.05], [-0.14, 0.14], { back: true, top: false, bottom: false });
    block(sink, "limestone", g, u, [10.05, 10.15], [-0.18, 0.18], { back: true });
    low([[ax - dz * 0.18, az + dx * 0.18], [bx - dz * 0.18, bz + dx * 0.18], [bx + dz * 0.18, bz - dx * 0.18], [ax + dz * 0.18, az - dx * 0.18]]);
    railing({ path: [[ax, 10.13, az], [bx, 10.13, bz]], high: 0.42, gap: 0.14, finish: "black", stops: false })(site);
  }
  const post = (u: number, w: number): [number, number, number] => { const [x, z] = spot(u, w); return [x, 8.78, z]; };
  railing({ path: [post(-13.03, 3.13), post(-11.42, 3.18)], high: 1.72, gap: 0.13, finish: "black" })(site);
  railing({ path: [post(-11.15, 2.93), post(-10.33, -0.02)], high: 1.62, gap: 0.12, finish: "black" })(site);
  // A rust-coloured steel canopy past the southeast corner. The scan and one photograph show only its edge.
  block(sink, paintedWood([0.13, 0.05, 0.03], { worn: 2 }), plan, [-11.02, walls.southeast], [11.82, 11.99], [-0.95, 1.55], { back: true });
  if (sink.far) return;
  // White downpipe at the rear corner, and two meter boxes by the northwest chimney.
  block(sink, membrane, rear, [-9.9, -9.8], [9, 18.6], [0, 0.09], { bottom: false });
  for (const [v, high] of [[9.9, 0.34], [10.4, 0.2]]) block(sink, "steel", plan, [walls.northwest, walls.northwest + 0.12], [v, v + high], [-5.2, -4.9], { back: true });
  block(sink, oldStone, plan, [walls.northwest, walls.northwest + 0.5], [8.6, 9.12], [-4.4, -1.5], { back: true });
};
