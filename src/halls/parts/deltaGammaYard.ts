import { block, blocks, facing, Frame, paintedWood, railing, steps, turnedShaft, type Finish, type Part, type Pt, type Vec } from "../../kit/index.ts";
import { frontWalk } from "./frontWalk.ts";
import { brace, green, post, timber } from "./deltaGammaWood.ts";

// What stands on the ground around the Delta Gamma house: the front steps, the brick anchor and the paved court.
const pavers = blocks({
  high: 0.1, long: 0.2, gap: 0.008, rough: 0.05, vary: 0.13, joint: [0.24, 0.17, 0.14],
  mix: [{ color: [0.34, 0.13, 0.09], share: 4 }, { color: [0.4, 0.17, 0.115], share: 3 }, { color: [0.27, 0.1, 0.075], share: 2 }],
});
const teak = paintedWood([0.3, 0.29, 0.27], { worn: 2 });
const flags = blocks({
  high: 1.5, long: 1.5, gap: 0.012, rough: 0.05, vary: 0.07, joint: [0.24, 0.17, 0.14],
  mix: [{ color: [0.47, 0.33, 0.26], share: 3 }, { color: [0.42, 0.29, 0.23], share: 2 }],
});

/** A flat strip laid on the lawn, with its corners mitred. `half` can change along the way. */
const strip = (path: readonly Pt[], half: number | ((share: number) => number), finish: Finish, rise = 0.05, cells = 1): Part => ({ sink, ground }) => {
  const wide = (i: number) => (typeof half === "number" ? half : half(i / (path.length - 1)));
  const side = path.map((_, i): Pt => {
    const [ax, az] = path[Math.max(0, i - 1)], [bx, bz] = path[Math.min(path.length - 1, i + 1)], long = Math.hypot(bx - ax, bz - az);
    return [-(bz - az) / long, (bx - ax) / long];
  });
  const at = (i: number, u: number, down = 0): Vec => {
    const x = path[i][0] + side[i][0] * u * wide(i), z = path[i][1] + side[i][1] * u * wide(i);
    return [x, ground(x, z) + rise - down, z];
  };
  for (let i = 1; i < path.length; i++) {
    for (let j = 0; j < cells; j++) {
      const a = (2 * j) / cells - 1, b = a + 2 / cells;
      sink.face(finish, [at(i - 1, a), at(i, a), at(i, b), at(i - 1, b)], [0, 1, 0]);
    }
    if (!sink.far) for (const s of [-1, 1]) sink.face(finish, [at(i - 1, s), at(i, s), at(i, s, 0.15), at(i - 1, s, 0.15)], [s * side[i][0], 0, s * side[i][1]]);
  }
};
const line = ([ax, az]: Pt, [bx, bz]: Pt, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n]);

/** The brick anchor in the lawn at the corner, laid out from the picture taken over it. `ring` is its upper end. */
export function anchor(ring: Pt, foot: Pt): Part[] {
  const long = Math.hypot(foot[0] - ring[0], foot[1] - ring[1]), d: Pt = [(foot[0] - ring[0]) / long, (foot[1] - ring[1]) / long];
  const at = (t: number, u: number): Pt => [ring[0] + d[0] * t - d[1] * u, ring[1] + d[1] * t + d[0] * u];
  const bend = Array.from({ length: 13 }, (_, i): Pt => { const a = ((i / 12) * 2 - 1) * 1.12; return at(long - 1.75 + 1.75 * Math.cos(a), 1.75 * Math.sin(a)); });
  const disc: Part = ({ sink, ground }) => {
    const top = ground(...ring) + 0.07;
    turnedShaft(sink, "buff", [ring[0], 0, ring[1]], [[top - 0.2, 0.42], [top, 0.42]], 8, true);
  };
  return [
    disc,
    strip(line(at(0.42, 0), at(0.95, 0), 1), 0.2, "concrete", 0.04),
    strip(line(at(0.95, 0), at(long, 0), 8), 0.23, pavers),
    strip(line(at(0.72, -0.85), at(0.72, 0.85), 3), 0.15, pavers, 0.055),
    strip(bend, (share) => 0.3 - 0.2 * Math.abs(share * 2 - 1) ** 3, pavers, 0.055),
  ];
}

/** The way in: steps up from the sidewalk to a landing under a small shingled roof on brackets. */
export function porch({ x, wall, floor, roofing }: { x: number; wall: number; floor: number; roofing: Finish }): Part[] {
  const hood: Part = ({ sink }) => {
    const f = facing(x, 0, wall, 0), half = 1.45, p = (u: number, y: number, w: number) => f.at(u, y, w);
    const [back, front, out] = [16.62, 15.92, 1.42];
    sink.face(roofing, [p(-half, back, 0), p(half, back, 0), p(half, front, out), p(-half, front, out)], [0, 1, 0]);
    sink.face(timber, [p(-half, front - 0.16, out), p(half, front - 0.16, out), p(half, front, out), p(-half, front, out)], f.out);
    sink.face(timber, [p(-half, back - 0.16, 0), p(half, back - 0.16, 0), p(half, front - 0.16, out), p(-half, front - 0.16, out)], [0, -1, 0]);
    for (const s of [-1, 1]) {
      sink.face(timber, [p(s * half, back - 0.16, 0), p(s * half, front - 0.16, out), p(s * half, front, out), p(s * half, back, 0)], [s * f.right[0], 0, s * f.right[2]]);
      if (sink.far) continue;
      // A bracket on each side: an arm, a post on the wall and a brace.
      const g = facing(x - s * (half - 0.16), 0, wall, s > 0 ? 270 : 90), w = s > 0 ? -1 : 1;
      block(sink, timber, f, [s * (half - 0.16) - 0.07, s * (half - 0.16) + 0.07], [14.3, 16.35], [0, 0.12]);
      block(sink, timber, f, [s * (half - 0.16) - 0.07, s * (half - 0.16) + 0.07], [15.62, 15.78], [0, 1.3], { back: false });
      for (const [face, turn] of [[g, w], [facing(x - s * (half - 0.16), 0, wall, s > 0 ? 90 : 270), -w]] as const) brace(sink, face, [turn * 0.1, 14.45], [turn * 1.1, 15.66], 0.13, 0.06);
    }
  };
  return [hood, steps({ at: [x, wall], faces: "n", wide: 2.7, top: floor, bottom: 12.22, landing: 1.35, riser: 0.155, finish: "concrete", cheeks: null }), frontWalk({ house: "Delta Gamma", path: [[x, 7.9], [x, 8.8]], half: 1.35 })];
}

/** The paved court, its steps to the garden door, and what stands by the door: iron rails, a lantern and a teak bench. */
export function court({ door, wall, floor, sill }: { door: number; wall: number; floor: number; sill: number }): Part[] {
  const west = -588.9, east = -586.75, foot = 13.03, rise = (floor - foot) / 4;
  const porch: Part = ({ sink }) => {
    const f = facing(0, 0, wall, 180);
    // A red stone slab lies on the concrete, with a concrete sill at the door.
    block(sink, flags, f, [west - 0.02, east + 0.02], [floor - 0.13, floor + 0.008], [0, 1.04]);
    block(sink, "concrete", f, [door - 0.86, door + 0.7], [floor, sill], [0, 0.34], { bottom: false });
    if (sink.far) return;
    // The lower part of the door is wood, with a sunk panel in each leaf.
    for (const s of [-1, 1]) {
      const mid = door + s * 0.31;
      block(sink, green, f, [mid - 0.29, mid + 0.29], [sill, sill + 0.78], [-0.13, -0.075], { bottom: false });
      block(sink, green, f, [mid - 0.17, mid + 0.17], [sill + 0.2, sill + 0.62], [-0.075, -0.06], { bottom: false });
    }
    block(sink, "steel", f, [door + 0.02, door + 0.06], [sill + 0.86, sill + 0.92], [-0.08, -0.03]);
  };
  const rails = [west + 0.06, -587.2].map((x) => railing({ path: [[x, floor, wall + 0.02], [x, floor, wall + 0.98], [x, foot + rise * 0.6, wall + 2.05]], high: 0.86, gap: 0.31, finish: "paintedRail" }));
  const lantern: Part = ({ sink }) => {
    if (sink.far) return;
    const f = facing(door - 0.12, 16.1, wall, 180);
    block(sink, "black", f, [-0.05, 0.05], [0.12, 0.42], [0, 0.03]);
    block(sink, "black", f, [-0.02, 0.02], [0.36, 0.4], [0, 0.24]);
    const rows: [number, number, Finish][] = [[0.02, 0.05, "black"], [0.05, 0.27, "glass"], [0.27, 0.33, "black"]];
    for (const [a, b, finish] of rows) block(sink, finish, f, [-0.09, 0.09], [a, b], [0.13, 0.31], { back: true });
    for (const u of [-0.09, 0.075]) for (const w of [0.125, 0.3]) block(sink, "black", f, [u, u + 0.015], [0.05, 0.27], [w, w + 0.015], { back: true });
  };
  return [
    strip(line([-596.5, 29], [-584.6, 29], 12), 2.95, flags, 0.04, 6),
    steps({ at: [(west + east) / 2, wall], faces: "s", wide: east - west, top: floor, bottom: foot, landing: 1, tread: 0.36, riser: 0.13, finish: "concrete", cheeks: null, rails: null }),
    porch, ...rails, lantern, bench([-589.45, 27.9], 165),
  ];
}

/** Grey teak bench with crossed slats in its back. `faces` is a bearing. */
const bench = ([x, z]: Pt, faces: number): Part => ({ sink, ground, low }) => {
  if (sink.far) return;
  const f = facing(x, ground(x, z) + 0.04, z, faces), half = 0.74;
  const bar = (u: Pt, v: Pt, w: Pt) => block(sink, teak, f, u, v, w, { back: true });
  for (const s of [-1, 1]) {
    bar([s * half - 0.03, s * half + 0.03], [0, 0.62], [0.5, 0.56]);
    bar([s * half - 0.03, s * half + 0.03], [0, 0.93], [0, 0.06]);
    bar([s * half - 0.035, s * half + 0.035], [0.62, 0.66], [0, 0.6]);
    bar([s * half - 0.02, s * half + 0.02], [0.1, 0.14], [0.06, 0.5]);
  }
  for (let i = 0; i < 6; i++) bar([-half, half], [0.41, 0.435], [0.08 + i * 0.08, 0.14 + i * 0.08]);
  bar([-half, half], [0.34, 0.41], [0.5, 0.53]);
  for (const y of [0.5, 0.87]) bar([-half, half], [y, y + 0.06], [0.01, 0.05]);
  for (const u of [-0.25, 0.25]) bar([u - 0.02, u + 0.02], [0.56, 0.87], [0.01, 0.045]);
  for (const g of [f.shift(0, 0, 0.02), new Frame(f.at(0, 0, 0.02), -f.nx, -f.nz)]) for (const u of [-0.49, 0, 0.49]) {
    for (const s of [-1, 1]) brace(sink, g, [u - s * 0.2, 0.57], [u + s * 0.2, 0.86], 0.035, 0.012 + s * 0.004, teak);
  }
  low([[-half, 0], [half, 0], [half, 0.56], [-half, 0.56]].map(([u, w]): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]]));
};

/** The climber on the stone beside the garden door: one thin stem of leaves over a wide foot. `f` stands on the wall. */
export const climber = (f: Frame, foot: number, top: number): Part => ({ sink }) => {
  if (sink.far) return;
  let seed = 1128;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  sink.quiet = true;
  for (let i = 0; i < 620; i++) {
    const t = next() ** 1.7, y = foot + (top - foot) * t, low = Math.max(0, 1 - (y - foot) / 1.15);
    const u = 0.13 * Math.sin(y * 2.7) + (next() - 0.5) * (0.3 + 1.3 * low) + 0.35 * low, w = 0.03 + next() * (0.09 + 0.34 * low);
    const a = next() * 6.28, r = 0.045 + next() * 0.03, tilt = (next() - 0.35) * 0.09, light = 0.6 + next() * 0.7;
    sink.tone = [0.12 * light, 0.19 * light, 0.055 * light];
    const p = (k: number, far: number): Vec => f.at(u + Math.cos(a + k) * r * far, y + Math.sin(a + k) * r * far, w + (Math.sin(a + k) > 0 ? -tilt : tilt));
    sink.face("whitePaint", [p(0, 1.25), p(1.57, 0.75), p(3.14, 1), p(4.71, 0.75)], [f.nx, 0.3, f.nz]);
  }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
};

/** Low stone edging round the bed at the street corner. */
export const edging: Part = strip([[-581.6, 23], [-581.5, 19.5], [-581.3, 16], [-581.4, 13.4], [-582.4, 11.8], [-584.6, 11.2], [-587, 11.4], [-589.6, 11.9]], 0.09, "buff", 0.1);

/** A white floodlight on the moulded board under the letters. */
export const floodlight = (x: number, y: number, z: number): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(x, y, z, 90);
  block(sink, "whitePaint", f, [-0.13, 0.13], [0.03, 0.2], [0.02, 0.17]);
  post(sink, f, [-0.02, 0.02], [-0.06, 0.05], 0.06, "whitePaint");
};
