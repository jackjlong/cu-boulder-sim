import { block, blocks, box, facing, steps, turnedShaft, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { houseWalks } from "../../houseWalks.ts";
import { frontWalk } from "./frontWalk.ts";
import { stone } from "./triDeltaStone.ts";

// The front terrace. The May 2020 scan shows a low wall along the sidewalk with one gap in it. Steps rise from the gap
// to both sides, and the way to the door runs along the house. The gap, steps and heights are measured. The stone of
// the walk continues the flags seen at the door, and the wall under its pale coping is a guess.
export const gap = { north: 272.75, south: 274.25 };
const wallX = -258.7, coping = 12.45;
const stair = { x: -260.45, half: 1.45 };
const flagstone: Finish = blocks({
  high: 0.6, long: 0.9, gap: 0.014, rough: 0.05, vary: 0.12, broken: true, joint: [0.3, 0.24, 0.21],
  mix: [{ color: [0.42, 0.245, 0.2], share: 4 }, { color: [0.36, 0.215, 0.19], share: 3 }, { color: [0.47, 0.33, 0.26], share: 2 }],
});
const soil: Finish = blocks({ high: 3, long: 3, gap: 0, rough: 0.05, vary: 0.05, joint: [0.05, 0.07, 0.03], mix: [{ color: [0.05, 0.07, 0.028], share: 1 }] });

const seeded = (seed: number) => () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;

/** Irregular flags over a patch. `place` turns shares across and along into points of the plan. */
function flags(sink: Sink, place: (s: number, t: number) => Pt, across: number, along: number, height: (x: number, z: number) => number, seed: number) {
  if (sink.far) return;
  const random = seeded(seed), points: Pt[][] = [];
  for (let j = 0; j <= along; j++) points.push(Array.from({ length: across + 1 }, (_, i): Pt => [
    (i + (i && i < across ? (random() - 0.5) * 0.62 : 0)) / across, (j + (j && j < along ? (random() - 0.5) * 0.62 : 0)) / along,
  ]));
  sink.quiet = true;
  for (let j = 1; j <= along; j++)
    for (let i = 1; i <= across; i++) {
      const ring = [points[j - 1][i - 1], points[j - 1][i], points[j][i], points[j][i - 1]].map(([s, t]) => place(s, t));
      const [cx, cz] = [ring.reduce((a, p) => a + p[0] / 4, 0), ring.reduce((a, p) => a + p[1] / 4, 0)];
      const k = 0.8 + random() * 0.42, warm = random();
      sink.tone = [k * (1 + warm * 0.05), k * (0.77 + warm * 0.1), k * (0.7 + warm * 0.08)];
      sink.face("concrete", ring.map(([x, z]): Vec => {
        const long = Math.hypot(cx - x, cz - z), a = x + ((cx - x) * 0.017) / long, b = z + ((cz - z) * 0.017) / long;
        return [a, height(a, b), b];
      }), [0, 1, 0]);
    }
  sink.tone = [1, 1, 1];
  sink.quiet = false;
}

/** Leaves scattered over a thick mass. `spot` gives a place on it for two random shares and says which way is out. */
function foliage(sink: Sink, count: number, seed: number, size: number, tone: Vec, spot: (a: number, b: number, c: number) => { at: Vec; out: Vec } | null) {
  if (sink.far) return;
  const random = seeded(seed);
  sink.quiet = true;
  for (let i = 0; i < count; i++) {
    const place = spot(random(), random(), random());
    const r = size * (0.65 + random() * 0.8), turn = (random() - 0.5) * 1.7, light = 0.4 + random() * 0.95, lean = random() - 0.5;
    if (!place) continue;
    const { at: [x, y, z], out: [ox, , oz] } = place, c = Math.cos(turn), s = Math.sin(turn), nx = ox * c - oz * s, nz = ox * s + oz * c;
    const p = (u: number, v: number, w: number): Vec => [x + nz * u + nx * w, y + v, z - nx * u + nz * w];
    sink.tone = [tone[0] * light, tone[1] * light, tone[2] * light];
    sink.face("whitePaint", [p(-r, r * lean, 0), p(0, -r * 1.15, r * 0.75), p(r, -r * lean, 0), p(0.1 * r, r * 0.8, -r * 0.1)], [nx, 0.4, nz]);
  }
  sink.quiet = false;
  sink.tone = [1, 1, 1];
}

const ground3 = (path: readonly Pt[], half: number) => (s: number, t: number): Pt => {
  // A place on a bent strip.
  const long = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), total = long.reduce((a, b) => a + b);
  let left = t * total, i = 0;
  while (i < long.length - 1 && left > long[i]) left -= long[i++];
  const way = (k: number): Pt => [(path[k + 1][0] - path[k][0]) / long[k], (path[k + 1][1] - path[k][1]) / long[k]];
  const here = way(i), share = left / long[i], before = way(Math.max(0, i - 1)), after = way(Math.min(long.length - 1, i + 1));
  const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const d = share < 0.5 ? mix(mix(before, here, 0.5), here, share * 2) : mix(here, mix(here, after, 0.5), share * 2 - 1), n = Math.hypot(...d);
  const u = (s - 0.5) * 2 * half;
  return [path[i][0] + here[0] * left - (d[1] / n) * u, path[i][1] + here[1] * left + (d[0] / n) * u];
};

export function terrace(o: { front: number; door: number; floor: number; bed: number; brick: Finish }): Part {
  const { front, door, floor, bed, brick } = o;
  const rows = houseWalks.filter(({ house }) => house === "Delta Delta Delta"), [court, , walk] = rows;
  const landing = { half: 1.8, deep: 1.4 };
  const stairs = [
    steps({ at: [stair.x, 277], faces: "n", wide: stair.half * 2, top: 12.16, landing: 1.2, bottom: 11.14, tread: 0.26, riser: 0.143, finish: flagstone, cheeks: null, rails: null }),
    steps({ at: [stair.x, 271.1], faces: "s", wide: stair.half * 2, top: 11.92, landing: 0.4, bottom: 11.16, tread: 0.28, riser: 0.18, finish: flagstone, cheeks: null, rails: null }),
    steps({ at: [front, door], faces: "e", wide: landing.half * 2, top: floor, landing: landing.deep, bottom: bed, tread: 0.36, riser: 0.165, finish: flagstone, cheeks: null, rails: null }),
  ];
  return (site) => {
    const { sink, ground, low, step } = site;
    stairs.forEach((part) => part(site));
    sink.tone = [0.72, 0.6, 0.55];
    for (const row of [court, walk]) frontWalk(row)(site);
    sink.tone = [1, 1, 1];
    // The walk stays level across where the ground dips beside it.
    const level = (x: number, z: number) => Math.max(ground(x, z), ground(-261.3, z)), on = (x: number, z: number) => ground(x, z) + 0.042;
    flags(sink, ground3(court.path as readonly Pt[], court.half), 3, 6, on, 11);
    flags(sink, ground3(walk.path as readonly Pt[], walk.half), 3, 16, (x, z) => level(x, z) + 0.042, 29);
    flags(sink, (s, t) => [front + 0.01 + s * (landing.deep - 0.02), door + (t - 0.5) * (landing.half * 2 - 0.02)], 3, 6, () => floor + 0.006, 5);
    // The floor of the doorway.
    sink.face(flagstone, [[front, floor, door - 0.94], [front - 0.5, floor, door - 0.6], [front - 0.5, floor, door + 0.6], [front, floor, door + 0.94]], [0, 1, 0]);

    // The wall along the sidewalk, and the bed behind it.
    for (const [from, to] of [[265.4, gap.north], [gap.south, 296.6]]) {
      const f = facing(wallX, 0, (from + to) / 2, 90), half = (to - from) / 2;
      block(sink, brick, f, [-half, half], [10.7, coping - 0.09], [-0.16, 0.16], { back: true, top: false, bottom: false });
      block(sink, stone, f, [-half - 0.03, half + 0.03], [coping - 0.09, coping], [-0.2, 0.2], { back: true });
      // The stop ends a hand short of the gap, so that a walker can turn in from the sidewalk.
      low(box(wallX - 0.1, wallX + 0.1, from + (from === gap.south ? 0.12 : 0), to - (to === gap.north ? 0.12 : 0)));
      const n = Math.round((to - from) / (sink.far ? 6 : 1.2)), edge = -260.56, foot = (z: number) => level(edge, z) + 0.02;
      const top = (z: number) => Math.max(foot(z), Math.min(coping - 0.16, foot(z) + 0.1));
      const start = from < gap.north ? 271.1 : 276.35;
      const [a, b] = from < gap.north ? [from, start] : [start, to];
      for (let i = 0; i < n; i++) {
        const [p, q] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n];
        sink.face(soil, [[edge, foot(p), p], [wallX - 0.15, top(p), p], [wallX - 0.15, top(q), q], [edge, foot(q), q]], [0, 1, 0]);
      }
      step(box(edge, wallX - 0.15, a, b), (x, z) => foot(z) + ((top(z) - foot(z)) * (x - edge)) / (wallX - 0.15 - edge));
      foliage(sink, Math.round((b - a) * 85), 71 + n, 0.055, [0.085, 0.15, 0.05], (s, t, r) => {
        const x = edge + 0.1 + s * 1.55, z = a + t * (b - a);
        return { at: [x, top(z) + 0.01 + r * 0.12, z], out: [s > 0.5 ? 1 : -1, 0, r - 0.5] };
      });
    }
    // Low walls beside the steps hold the beds next to the house.
    for (const [z0, z1, y] of [[272.36, 274.55, 12.02], [274.55, 276.35, 12.3]]) {
      block(sink, brick, facing(-262.05, 0, (z0 + z1) / 2, 90), [-(z1 - z0) / 2, (z1 - z0) / 2], [10.9, y - 0.07], [-0.12, 0.12], { bottom: false, top: false });
      block(sink, stone, facing(-262.05, 0, (z0 + z1) / 2, 90), [-(z1 - z0) / 2 - 0.02, (z1 - z0) / 2 + 0.02], [y - 0.07, y], [-0.15, 0.15], { back: true });
      low(box(-262.17, -261.93, z0, z1));
    }
    // One black urn shows left of the door in the front view.
    const urn = { x: front + 0.62, z: door + 2.62 };
    low(box(urn.x - 0.2, urn.x + 0.2, urn.z - 0.2, urn.z + 0.2));
    if (sink.far) return;
    turnedShaft(sink, "black", [urn.x, ground(urn.x, urn.z) - 0.02, urn.z], [[0, 0.17], [0.05, 0.17], [0.08, 0.09], [0.16, 0.08], [0.24, 0.15], [0.5, 0.2], [0.56, 0.25], [0.6, 0.25], [0.6, 0.2], [0.52, 0.17]], 14);
  };
}

/** Ivy on the wall right of the bay, as deep as in the front view. `f` stands on the wall at the bay's right corner. */
export const ivy = (f: Frame, width: number, foot: number, top: number): Part => ({ sink }) => {
  // How high it reaches and how far it stands out, for a share of the way to the corner.
  const reach = (s: number) => foot + (top - foot) * (0.86 + 0.14 * Math.sin(s * 2.6 + 0.35) + 0.03 * Math.sin(s * 17));
  const out = (s: number, t: number) => (0.17 + 0.2 * Math.sin(Math.PI * Math.min(1, s * 0.8 + 0.16)) + 0.05 * Math.sin(s * 9 + t * 11) + 0.32 * Math.max(0, 0.32 - t) * 3) * Math.min(1, (1 - t) * 7 + 0.3);
  const at = (s: number, t: number, more = 0): Vec => {
    const v = foot + (reach(s) - foot) * t;
    return f.at(s * width, v - f.origin[1], out(s, t) + more);
  };
  const nu = sink.far ? 2 : 7, nv = sink.far ? 3 : 16;
  sink.tone = [0.03, 0.058, 0.02];
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) sink.face("whitePaint", [at(i / nu, j / nv, -0.05), at((i + 1) / nu, j / nv, -0.05), at((i + 1) / nu, (j + 1) / nv, -0.05)], f.out), sink.face("whitePaint", [at(i / nu, j / nv, -0.05), at((i + 1) / nu, (j + 1) / nv, -0.05), at(i / nu, (j + 1) / nv, -0.05)], f.out);
  // Close the side toward the annex.
  for (let j = 0; j < nv; j++) for (const s of [0, 1]) {
    const [a, b] = [at(s, j / nv, -0.05), at(s, (j + 1) / nv, -0.05)], v = (t: number) => foot + (reach(s) - foot) * t - f.origin[1];
    sink.face("whitePaint", [a, b, f.at(s * width, v((j + 1) / nv), 0), f.at(s * width, v(j / nv), 0)], [f.right[0] * (s ? 1 : -1), 0, f.right[2] * (s ? 1 : -1)]);
  }
  sink.tone = [1, 1, 1];
  foliage(sink, Math.round(480 * width * (top - foot)), 1025, 0.052, [0.13, 0.225, 0.065], (a, b, c) => ({ at: at(a * 1.06 - 0.03, b * 1.02, c * 0.09 - 0.03), out: f.out }));
  foliage(sink, Math.round(70 * (top - foot)), 1926, 0.06, [0.115, 0.2, 0.06], (a, b, c) => {
    const s = c > 0.5 ? 1.015 : -0.015, [x, y, z] = at(s, b, 0);
    return { at: [x - f.nx * a * out(s, b), y, z - f.nz * a * out(s, b)], out: [f.right[0] * (s > 0 ? 1 : -1), 0, f.right[2] * (s > 0 ? 1 : -1)] };
  });
};
