import { block, box, facing, Frame, paintedWood, type Finish, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";

// The timber around Theta Xi: the front deck behind its hedge, and two decks and a steel fire stair at the back. Decks, landing
// and stairs were measured in the scan. Posts, rails and planters were read from the street views and the winter view.

const stain = paintedWood([0.185, 0.078, 0.041]), boards = paintedWood([0.24, 0.145, 0.1]), planter = paintedWood([0.085, 0.039, 0.024]);
const iron: Finish = "black", soil = paintedWood([0.03, 0.021, 0.015]);

/** A small, repeatable source of chance. */
const chance = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** A square bar between two points. */
function bar(sink: Sink, finish: Finish, a: Vec, b: Vec, wide: number, high = wide) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / long, nz = (b[0] - a[0]) / long;
  const p = (q: Vec, s: number, t: number): Vec => [q[0] + (nx * s * wide) / 2, q[1] + (t * high) / 2, q[2] + (nz * s * wide) / 2];
  for (const s of [-1, 1]) sink.face(finish, [p(a, s, -1), p(b, s, -1), p(b, s, 1), p(a, s, 1)], [nx * s, 0, nz * s]);
  for (const t of [-1, 1]) sink.face(finish, [p(a, -1, t), p(b, -1, t), p(b, 1, t), p(a, 1, t)], [0, t, 0]);
}

/** A guard along a line: posts, two rails and upright balusters. Heights are those of the deck, and it may slope. */
function guard(sink: Sink, finish: Finish, a: Vec, b: Vec, o: { high: number; gap: number; bar: number; post: number; every: number; cap: number }) {
  if (sink.far) return bar(sink, finish, [a[0], a[1] + o.high, a[2]], [b[0], b[1] + o.high, b[2]], 0.06, 0.12);
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]), at = (t: number, up: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t];
  bar(sink, finish, at(0, o.high - 0.02), at(1, o.high - 0.02), o.cap, 0.04);
  bar(sink, finish, at(0, 0.1), at(1, 0.1), o.bar, o.bar * 1.6);
  if (o.cap > 0.06) bar(sink, finish, at(0, o.high - 0.09), at(1, o.high - 0.09), o.bar, 0.09);
  const upright = (t: number, half: number, foot: number, top: number) => {
    const [x, y, z] = at(t, 0);
    block(sink, finish, new Frame([x, y, z], -(b[2] - a[2]), b[0] - a[0]), [-half, half], [foot, top], [-half, half], { back: true, bottom: false, top: false });
  };
  const posts = Math.max(1, Math.round(long / o.every)), n = Math.max(1, Math.round(long / o.gap));
  for (let i = 0; i <= posts; i++) upright(i / posts, o.post / 2, 0, o.high - 0.03);
  sink.quiet = true;
  for (let i = 1; i < n; i++) upright(i / n, o.bar / 2, 0.1, o.high - 0.06);
  sink.quiet = false;
}
const timber = { high: 1.0, gap: 0.135, bar: 0.038, post: 0.095, every: 1.9, cap: 0.13 };
const steel = { high: 0.95, gap: 0.13, bar: 0.014, post: 0.035, every: 1.3, cap: 0.035 };

/** Deck boards that run north and south on a dark frame, with a board along each edge. */
function floorOf(sink: Sink, [w, e, n, s]: readonly number[], top: number, deep: number) {
  const f = facing(w, 0, 0, 270), wide = e - w, count = sink.far ? 1 : Math.round(wide / 0.145);
  block(sink, stain, f, [n, s], [top - deep, top - 0.02], [-wide, 0], { back: true, top: false });
  if (!sink.far) { sink.tone = [0.25, 0.25, 0.25]; sink.face(stain, [f.at(n, top - 0.03, 0), f.at(s, top - 0.03, 0), f.at(s, top - 0.03, -wide), f.at(n, top - 0.03, -wide)], [0, 1, 0]); }
  const roll = chance(Math.round(w * -100));
  for (let i = 0; i < count; i++) {
    const a = -(wide * i) / count - 0.004, b = -(wide * (i + 1)) / count + 0.004, k = 0.82 + roll() * 0.36;
    sink.tone = [k, k, k];
    sink.face(boards, [f.at(n, top, a), f.at(s, top, a), f.at(s, top, b), f.at(n, top, b)], [0, 1, 0]);
  }
  sink.tone = [1, 1, 1];
}

/** The front deck. Its plan, the gap for the steps and how far they reach. */
export const DECK = { west: -549.6, north: 50.25, south: 60.35, steps: [54.71, 55.95] as const, tread: 0.3, count: 3 };
const outer = { west: -550.64, north: 49.2, south: 61.45 };

export const frontDeck = (wall: number, floor: number): Part => ({ sink, ground, step, low }) => {
  const { west, north, south, steps: [s0, s1], tread, count } = DECK, foot = ground(west - tread * (count + 1), (s0 + s1) / 2), rise = (floor - foot) / (count + 1);
  floorOf(sink, [west, wall, north, south], floor, 0.24);
  // It is dark under the deck.
  sink.tone = [0.12, 0.12, 0.12];
  for (const [x, z, way, half] of [[west + 0.08, (north + south) / 2, 270, (south - north) / 2], [(west + wall) / 2, north + 0.08, 0, (wall - west) / 2], [(west + wall) / 2, south - 0.08, 180, (wall - west) / 2]]) {
    const g = facing(x, 0, z, way);
    sink.face(stain, [g.at(-half, 13.2), g.at(half, 13.2), g.at(half, floor - 0.2), g.at(-half, floor - 0.2)]);
  }
  sink.tone = [1, 1, 1];
  const street = facing(west, 0, 0, 270);
  // Open treads between two stringers, with a third in the middle.
  for (let i = 1; i <= count; i++) block(sink, boards, street, [s0, s1], [floor - rise * i - 0.045, floor - rise * i], [tread * (i - 1) - 0.02, tread * i + 0.01], { back: true });
  for (const z of [s0 - 0.03, (s0 + s1) / 2, s1 + 0.03]) {
    const reach = tread * count;
    for (const s of [-1, 1]) sink.face(stain, [street.at(z + s * 0.02, floor - 0.05, 0), street.at(z + s * 0.02, foot - 0.1, 0), street.at(z + s * 0.02, foot - 0.1, reach), street.at(z + s * 0.02, floor - rise * count - 0.05, reach - 0.02)], [0, 0, s]);
  }
  sink.tone = [0.18, 0.18, 0.18];
  sink.face(stain, [street.at(s0, foot - 0.1, 0.005), street.at(s1, foot - 0.1, 0.005), street.at(s1, floor - 0.2, 0.005), street.at(s0, floor - 0.2, 0.005)], street.out);
  sink.tone = [1, 1, 1];
  const line = (a: Pt, b: Pt, y0 = floor, y1 = floor) => guard(sink, stain, [a[0], y0, a[1]], [b[0], y1, b[1]], timber);
  const edge = west + 0.06;
  line([edge, north + 0.05], [edge, s0 - 0.05]); line([edge, s1 + 0.05], [edge, south - 0.05]);
  line([edge, north + 0.05], [wall - 0.06, north + 0.05]); line([edge, south - 0.05], [wall - 0.06, south - 0.05]);
  const end = west - tread * count - 0.06;
  for (const z of [s0 - 0.05, s1 + 0.05]) {
    // The hand rail comes down to a stout post at the lowest step.
    if (!sink.far) {
      bar(sink, stain, [edge, floor + 0.98, z], [end, foot + 0.98, z], 0.1, 0.045);
      for (let i = 1; i < 6; i++) { const t = i / 6, x = edge + (end - edge) * t, v = floor + (foot - floor) * t; block(sink, stain, facing(x, 0, z, 270), [-0.02, 0.02], [v + 0.02, v + 0.96], [-0.02, 0.02], { back: true, top: false, bottom: false }); }
    }
    block(sink, stain, facing(end, 0, z, 270), [-0.055, 0.055], [foot - 0.2, foot + 0.97], [-0.055, 0.055], { back: true, bottom: false });
    low(box(end - 0.06, wall, z - 0.03, z + 0.03).map(([x, q]): Pt => [Math.min(x, edge), q]));
  }
  for (const z of [51.9, 57.9]) block(sink, stain, facing(west - 0.05, 0, z, 270), [-0.05, 0.05], [13.6, floor], [-0.05, 0.05], { back: true, bottom: false, top: false });
  // Planter boxes hold the hedge on three sides.
  const bed = (x0: number, x1: number, z0: number, z1: number) => {
    const top = 14;
    sink.face(soil, [[x0, top - 0.06, z0], [x0, top - 0.06, z1], [x1, top - 0.06, z1], [x1, top - 0.06, z0]], [0, 1, 0]);
    for (const [x, z, way, half] of [[x0, (z0 + z1) / 2, 270, (z1 - z0) / 2], [x1, (z0 + z1) / 2, 90, (z1 - z0) / 2], [(x0 + x1) / 2, z0, 0, (x1 - x0) / 2], [(x0 + x1) / 2, z1, 180, (x1 - x0) / 2]])
      block(sink, planter, facing(x, 0, z, way), [-half, half], [13.2, top], [-0.06, 0.04], { back: true, bottom: false });
    low(box(x0 - 0.04, x1 + 0.04, z0 - 0.04, z1 + 0.04));
  };
  bed(outer.west, west - 0.08, outer.north, s0 - 0.13); bed(outer.west, west - 0.08, s1 + 0.13, outer.south);
  bed(west - 0.08, wall, outer.north, north - 0.04); bed(west - 0.08, wall, south + 0.04, outer.south);
  step(box(west, wall + 0.1, north, south), () => floor);
  // The last riser needs a tread's length of path to climb.
  step(box(west - tread * (count + 1), west, s0, s1), (x) => Math.max(foot, floor - (rise * (west - x)) / tread), (x) => floor - rise * Math.min(count + 1, Math.floor((west - x) / tread) + 1));
};

const rear = { east: -535.25, north: 41.85, south: 48.5, gate: 47.45 };
const landing = { west: -534.75, east: -533.15, north: 47.4, south: 50.05, y: 15.47 };

/** Two decks on the back of the north wing, with the chapter's board on the upper rail. */
export const rearDecks = (wall: number, up: number, down: number): Part => ({ sink, ground, low }) => {
  const { east, north, south, gate } = rear, f = facing(east, 0, 0, 90);
  for (const y of [up, down]) {
    floorOf(sink, [wall, east, north, south], y, 0.3);
    const line = (a: Pt, b: Pt) => guard(sink, stain, [a[0], y, a[1]], [b[0], y, b[1]], timber);
    line([east - 0.06, north + 0.05], [east - 0.06, y === up ? gate : south - 0.05]);
    line([east - 0.06, north + 0.05], [wall + 0.06, north + 0.05]);
    if (y === down) line([east - 0.06, south - 0.05], [wall + 0.06, south - 0.05]);
  }
  // Boards close the south end of the upper deck.
  block(sink, stain, facing(0, 0, south, 180), [wall + 0.05, east], [up - 0.3, up + 1.02], [-0.06, 0], { back: true });
  for (const z of [north + 0.06, 43.8, 45.6, gate, south - 0.06]) {
    const foot = ground(east, z);
    block(sink, stain, f, [-z - 0.07, -z + 0.07], [foot + 0.1, up + 0.99], [-0.14, 0], { back: true, bottom: false });
    if (!sink.far) block(sink, "concrete", f, [-z - 0.17, -z + 0.17], [foot - 0.2, foot + 0.24], [-0.26, 0.1], { back: true, bottom: false });
  }
  low(box(wall, east, north, south));
  // Θ Ξ in white on a black board. The bars of both letters have serifs.
  const g = f.shift(-44.62, up - 0.2, 0.03), white: Finish = "paintedWood";
  block(sink, iron, g, [-0.78, 0.78], [0, 1.12], [0, 0.03], { back: true });
  for (const [u0, u1, v0, v1] of [[-0.8, 0.8, 1.08, 1.14], [-0.8, 0.8, -0.02, 0.04], [-0.8, -0.74, 0, 1.12], [0.74, 0.8, 0, 1.12]]) block(sink, white, g, [u0, u1], [v0, v1], [0, 0.05]);
  if (sink.far) return;
  sink.quiet = true;
  const at = (a: number, ru: number, rv: number) => g.at(-0.36 + ru * Math.cos(a), 0.56 + rv * Math.sin(a), 0.036);
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, b = ((i + 1) * Math.PI) / 12; sink.face(white, [at(a, 0.33, 0.45), at(b, 0.33, 0.45), at(b, 0.235, 0.355), at(a, 0.235, 0.355)], f.out); }
  const slab = (u: number, v: number, wide: number, high: number) => sink.face(white, [g.at(u - wide, v - high, 0.036), g.at(u + wide, v - high, 0.036), g.at(u + wide, v + high, 0.036), g.at(u - wide, v + high, 0.036)], f.out);
  for (const u of [-0.36, 0.36]) { slab(u, 0.56, 0.12, 0.04); for (const s of [-1, 1]) slab(u + s * 0.13, 0.56, 0.02, 0.12); }
  for (const v of [0.96, 0.16]) { slab(0.36, v, 0.29, 0.06); for (const s of [-1, 1]) slab(0.36 + s * 0.27, v, 0.03, 0.1); }
  sink.quiet = false;
};

/** The black steel stair: up from the yard to a landing, then on to the upper deck and to a door in the roof. */
export const fireStair = (deck: number, door: { x: readonly [number, number]; z: number; y: number }): Part => ({ sink, ground, low }) => {
  const { west, east, north, south, y } = landing;
  const flight = (a: Vec, b: Vec, wide: number) => {
    const run = Math.hypot(b[0] - a[0], b[2] - a[2]), count = Math.round((b[1] - a[1]) / 0.2), nx = -(b[2] - a[2]) / run, nz = (b[0] - a[0]) / run;
    const off = (p: Vec, s: number, v = 0): Vec => [p[0] + nx * s, p[1] + v, p[2] + nz * s];
    for (const s of [-wide / 2, wide / 2]) { bar(sink, iron, off(a, s, 0), off(b, s, -0.06), 0.05, 0.24); if (!sink.far) guard(sink, iron, off(a, s, 0.08), off(b, s, 0), steel); }
    if (sink.far) return;
    const f = new Frame([a[0], 0, a[2]], a[0] - b[0], a[2] - b[2]);
    for (let i = 1; i < count; i++) { const w = -(run * i) / count, v = a[1] + ((b[1] - a[1]) * i) / count; block(sink, "steel", f, [-wide / 2, wide / 2], [v - 0.035, v], [w - 0.14, w + 0.14], { back: true }); }
  };
  const pad = (w: number, e: number, n: number, s: number, top: number) => { block(sink, iron, facing(w, 0, 0, 270), [n, s], [top - 0.16, top], [w - e, 0], { back: true }); };
  pad(west, east, north, south, y);
  const foot = ground(-537, 49.5), start = -536.95;
  flight([start, foot, 49.45], [west, y, 49.45], 0.95);
  flight([west + 0.05, y, 47.98], [rear.east - 0.35, deck, 47.98], 0.88);
  const mid = (door.x[0] + door.x[1]) / 2, top = door.z - 0.75;
  flight([mid, y, south], [mid, door.y, top], 0.95);
  pad(door.x[0], door.x[1], top, door.z + 0.02, door.y);
  const line = (a: Pt, b: Pt, v: number) => { if (!sink.far) guard(sink, iron, [a[0], v, a[1]], [b[0], v, b[1]], steel); };
  line([east, north], [east, south], y); line([west, north], [east, north], y); line([west, 48.5], [west, 48.95], y);
  line([west, south], [mid - 0.5, south], y); line([door.x[1], top], [door.x[1], door.z], door.y); line([door.x[0], top], [door.x[0], door.z], door.y);
  for (const [x, z] of [[east, north], [east, 48.75], [east, south], [west, north], [west, south]]) block(sink, iron, facing(x, 0, z, 90), [-0.035, 0.035], [ground(x, z) - 0.1, y - 0.1], [-0.035, 0.035], { back: true, bottom: false, top: false });
  low(box(start, west, 48.95, 49.95)); low(box(west, east, north, south)); low(box(mid - 0.5, mid + 0.5, south, 52.4));
};
