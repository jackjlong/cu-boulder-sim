import { block, box, facing, steps, type Finish, type Frame, type Part, type Vec } from "../../kit/index.ts";
import { plaster, toned, white } from "./sigmaNuTrim.ts";

// The Pleasant Street porch, its stairs and the three railed decks of the Sigma Nu house.
// Sizes come from four photographs with their cameras solved. The glass-block screen follows the 2025 photograph.

/** `south` is the house wall, `front` the face of the piers. Heights are above the main floor unless they say scene. */
export type Porch = {
  center: number; south: number; front: number; floor: number; deck: number;
  stone: Finish; brick: Finish; soldier: Finish; cap: Finish; rowlock: Finish;
};
/** Distances from the middle of the house. */
export const stairOff = 5.9, outerPier = 7.45, innerPier = 4.32, railPosts = [-7.6, -innerPier, 0, innerPier, 7.6];
export const stairWide = 2.32, capTop = -0.23;

type Deck = {
  at: readonly [x: number, z: number]; bearing: number; /** Scene height of the boards. */ top: number;
  wide: number; deep: number; posts: readonly number[]; /** How far down the beam under the deck reaches. */ beam: number;
  /** How far the side rails run back. */ sides: number;
};
/** A deck on a white beam, with a stepped cornice, a gutter, panelled posts and square balusters. */
export const railedDeck = (o: Deck): Part => ({ sink }) => {
  const f = facing(o.at[0], o.top, o.at[1], o.bearing), edge = o.wide / 2, { deep, beam } = o;
  // The moulding runs around three sides. Each step is [out from the beam, height].
  const foot = beam > 0.5 ? [[0, -beam], [0, -0.48], [0.1, -0.48]] as const : [[0, -beam], [0.1, -beam]] as const;
  const steps: readonly (readonly [number, number])[] = sink.far
    ? [...foot, [0.1, -0.26], [0.32, -0.1], [-0.08, -0.08]]
    : [...foot, [0.1, -0.26], [0.14, -0.245], [0.17, -0.2], [0.22, -0.185], [0.22, -0.17], [0.32, -0.17], [0.32, -0.085], [0.29, -0.085], [0.28, -0.12], [-0.08, -0.08]];
  const ring = (w: number, v: number): Vec[] => [f.at(-edge - w, v, -deep), f.at(-edge - w, v, w), f.at(edge + w, v, w), f.at(edge + w, v, -deep)];
  const fronts: Vec[] = [f.right.map((x) => -x) as unknown as Vec, f.out, f.right];
  for (let i = 1; i < steps.length; i++) {
    const [w0, v0] = steps[i - 1], [w1, v1] = steps[i], a = ring(w0, v0), b = ring(w1, v1), back = w1 < w0;
    for (let k = 0; k < 3; k++) {
      const up = v1 === v0 ? (back ? 1 : -1) : Math.abs(v1 - v0) < 0.05 && back ? 1 : 0;
      sink.face(white, [a[k], a[k + 1], b[k + 1], b[k]], up ? [0, up, 0] : fronts[k]);
    }
  }
  block(sink, "boarding", f, [-edge + 0.08, edge - 0.08], [-0.08, 0], [-deep, -0.08], { bottom: false });
  sink.face(white, [f.at(-edge, -0.33, -deep), f.at(edge, -0.33, -deep), f.at(edge, -0.33, 0), f.at(-edge, -0.33, 0)], [0, -1, 0]);
  if (beam > 0.5) {
    const under = { front: false, left: false, right: false, top: false, back: true };
    block(sink, white, f, [-edge, edge], [-beam, -0.33], [-0.5, 0], under);
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-edge, -edge + 0.42] : [edge - 0.42, edge];
      block(sink, white, f, [a, b], [-beam, -0.33], [-deep, -0.5], { ...under, back: false, left: s > 0, right: s < 0 });
    }
  }

  const post = (g: Frame) => {
    block(sink, white, g, [-0.23, 0.23], [0, 1.24], [-0.23, 0.23], { back: true, bottom: false });
    if (sink.far) return;
    for (const turn of [0, 90, -90, 180]) block(sink, plaster, g.turned(turn), [-0.14, 0.14], [0.12, 1.1], [0.23, 0.234], { left: false, right: false, top: false, bottom: false });
    block(sink, white, g, [-0.265, 0.265], [1.24, 1.3], [-0.265, 0.265], { back: true });
  };
  const rail = (g: Frame, from: number, to: number) => {
    block(sink, white, g, [from, to], [1.03, 1.11], [-0.075, 0.075], { back: true, left: false, right: false });
    block(sink, white, g, [from, to], [0.09, 0.18], [-0.035, 0.035], { back: true, left: false, right: false });
    if (sink.far) return;
    sink.quiet = true;
    const n = Math.round((to - from) / 0.145);
    for (let i = 1; i < n; i++) {
      const u = from + (i * (to - from)) / n;
      block(sink, white, g, [u - 0.024, u + 0.024], [0.18, 1.03], [-0.02, 0.02], { back: true, bottom: false, top: false });
    }
    sink.quiet = false;
  };
  const line = f.shift(0, 0, -0.27);
  o.posts.forEach((u, i) => {
    post(line.shift(u));
    if (i) rail(line, o.posts[i - 1] + 0.23, u - 0.23);
  });
  const run = o.sides - 0.27;
  rail(line.shift(o.posts[0]).turned(-90), 0.23, run);
  rail(line.shift(o.posts[o.posts.length - 1]).turned(90), -run, -0.23);
};

export const porchBody = (p: Porch): Part => ({ sink, step, wall, low }) => {
  const { center, south, front, floor, stone, brick, cap, rowlock } = p;
  const f = facing(center, floor, front, 180), back = south - front, half = outerPier + 0.4;
  sink.face("concrete", [f.at(-half, 0, back), f.at(half, 0, back), f.at(half, 0, 0), f.at(-half, 0, 0)], [0, 1, 0]);
  step(box(center - half, center + half, south, front), () => floor);
  for (const u of [-outerPier, -innerPier, innerPier, outerPier]) {
    const x = center + u;
    wall(box(x - 0.4, x + 0.4, front - 0.8, front));
    block(sink, stone, f, [u - 0.4, u + 0.4], [-1.6, 0.87], [-0.8, 0], { back: true, bottom: false });
    // The brick shaft stands on a wider collar and ends under a pale stone.
    block(sink, rowlock, f, [u - 0.37, u + 0.37], [0.87, 0.97], [-0.77, -0.03], { back: true });
    block(sink, brick, f, [u - 0.345, u + 0.345], [0.97, 1.07], [-0.745, -0.055], { back: true });
    block(sink, brick, f, [u - 0.305, u + 0.305], [1.07, 2.34], [-0.705, -0.095], { back: true, bottom: false, top: false });
    block(sink, cap, f, [u - 0.345, u + 0.345], [2.34, 2.49], [-0.745, -0.055], { back: true });
  }
  // Low walls between the piers: stone, one projecting brick course and a second one set back above it.
  const parapet = (g: Frame, a: number, b: number, deep: number) => {
    block(sink, stone, g, [a, b], [0, 0.43], [-deep, 0], { back: true, bottom: false, left: false, right: false });
    block(sink, rowlock, g, [a, b], [0.43, 0.54], [-deep - 0.03, 0.04], { back: true, left: false, right: false });
    block(sink, rowlock, g, [a, b], [0.54, 0.76], [-deep, 0.005], { back: true, left: false, right: false });
  };
  const inner = innerPier - 0.4;
  parapet(f.shift(0, 0, -0.04), -inner, inner, 0.34);
  low(box(center - inner, center + inner, front - 0.38, front));
  for (const s of [-1, 1]) {
    const g = f.shift(s * half, 0, 0).turned(s * -90), [a, b] = s < 0 ? [back, -0.8] : [0.8, -back];
    parapet(g, a, b, 0.34);
    const x = center + s * half;
    low(box(Math.min(x, x - s * 0.34), Math.max(x, x - s * 0.34), south, front - 0.8));
  }
};

/** Eight panels of 4 by 8 glass blocks in white frames, between the inner piers. Take it out of the hall's parts for the open porch of 2015. */
export const glassScreen = (p: Porch): Part => ({ sink, wall }) => {
  const f = facing(p.center, p.floor, p.front - 0.04, 180), end = innerPier - 0.4, cell = 0.203, wide = 4 * cell;
  const lo = 0.76, hi = lo + 8 * 0.205;
  wall(box(p.center - end, p.center + end, p.front - 0.32, p.front - 0.06));
  block(sink, white, f, [-end, end], [0.54, lo], [-0.36, 0.03], { back: true });
  block(sink, white, f, [-end, end], [hi, 2.49], [-0.26, -0.08], { back: true, top: false });
  // The middle is a column with a grey panel, like the posts of the rail.
  block(sink, white, f, [-0.2, 0.2], [lo, hi], [-0.26, -0.08], { back: true, top: false, bottom: false });
  if (!sink.far) block(sink, plaster, f, [-0.12, 0.12], [lo, hi], [-0.08, -0.076], { left: false, right: false, top: false, bottom: false });
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const a = 0.2 + i * (wide + 0.1), [u0, u1] = s < 0 ? [-a - wide, -a] : [a, a + wide];
      const [m0, m1] = s < 0 ? [u0 - (i < 3 ? 0.1 : end - a - wide), u0] : [u1, u1 + (i < 3 ? 0.1 : end - a - wide)];
      block(sink, white, f, [m0, m1], [lo, hi], [-0.26, -0.08], { back: true, top: false, bottom: false });
      const face = (w: number, out: Vec, tone: Vec, x0: number, x1: number, y0: number, y1: number) =>
        toned(sink, tone, () => sink.face(white, [f.at(x0, y0, w), f.at(x1, y0, w), f.at(x1, y1, w), f.at(x0, y1, w)], out));
      const inward: Vec = [-f.nx, 0, -f.nz];
      if (sink.far) {
        face(-0.12, f.out, [0.125, 0.133, 0.128], u0, u1, lo, hi);
        continue;
      }
      // Pale joints, with a darker block in each. A lighter lozenge stands for the wavy glass.
      face(-0.125, f.out, [0.2, 0.22, 0.21], u0, u1, lo, hi);
      face(-0.21, inward, [0.3, 0.33, 0.315], u0, u1, lo, hi);
      sink.quiet = true;
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 8; k++) {
          const x = u0 + j * cell, y = lo + k * 0.205, seed = Math.abs(Math.sin((i * 32 + j * 8 + k + (s < 0 ? 200 : 0)) * 78.2) * 4375.5) % 1, d = 0.8 + seed * 0.4;
          face(-0.12, f.out, [0.108 * d, 0.116 * d, 0.111 * d], x + 0.011, x + cell - 0.011, y + 0.011, y + 0.194);
          face(-0.215, inward, [0.2 * d, 0.24 * d, 0.225 * d], x + 0.011, x + cell - 0.011, y + 0.011, y + 0.194);
          const c = x + cell / 2, m = y + 0.1025, r = 0.05 + seed * 0.02;
          toned(sink, [0.136 * d, 0.145 * d, 0.139 * d], () => sink.face(white, [f.at(c - r, m - 0.015, -0.117), f.at(c + 0.015, m - r, -0.117), f.at(c + r, m + 0.015, -0.117), f.at(c - 0.015, m + r, -0.117)], f.out));
        }
      sink.quiet = false;
    }
};

/** One flight up to the porch, between low stone walls with flat caps. */
export const frontStair = (p: Porch, x: number): Part => (site) => {
  const { sink, ground, low } = site;
  // Reddish-brown treads, as in 2015. The 2014 photographs still show grey.
  toned(sink, [0.31, 0.14, 0.095], () =>
    steps({ at: [x, p.front], faces: "s", wide: stairWide, top: p.floor, landing: 0.05, tread: 0.27, riser: 0.169, finish: white, cheeks: null, rails: "middle" })(site));
  low(box(x - 0.025, x + 0.025, p.front, p.front + 1.8));
  const f = facing(x, p.floor, p.front, 180), long = 1.81;
  for (const s of [-1, 1]) {
    const [u0, u1] = s < 0 ? [-stairWide / 2 - 0.52, -stairWide / 2] : [stairWide / 2, stairWide / 2 + 0.52];
    const foot = ground(x + (u0 + u1) / 2, p.front + long) - p.floor - 0.4;
    block(sink, p.stone, f, [u0, u1], [foot, capTop - 0.11], [0, long], { bottom: false, top: false });
    // Three rough slabs, no two quite alike.
    for (let i = 0; i < 3; i++) {
      const w = [0, 0.66, 1.24, long + 0.05], k = (i * 2 + (s < 0 ? 1 : 0)) % 3 * 0.012;
      block(sink, p.cap, f, [u0 - 0.04 - k, u1 + 0.05 - k], [capTop - 0.11, capTop - k * 0.5], [w[i] + (i ? 0.006 : 0), w[i + 1]], {});
    }
    low(box(x + u0, x + u1, p.front, p.front + long));
  }
};

/** Upright wedge stones over the basement windows. They splay from the middle of each group. */
export const cellarLintels = (p: Porch, at: readonly number[], wide: number, y: number): Part => ({ sink }) => {
  if (sink.far) return;
  for (const u of at) {
    const f = facing(p.center + u, p.floor + y, p.front - 0.04, 180), n = 9;
    for (let i = 0; i < n; i++) {
      const a = -wide / 2 + (wide * i) / n, b = a + wide / n, lean = (t: number) => t * 1.12, k = Math.abs(Math.sin(i * 57.3 + u) * 9631.7) % 1;
      const high = 0.31 + k * 0.05, w = 0.03 + k * 0.02;
      // Tan, pink and brown stones, as in the wall around them.
      const [red, green, blue] = [[0.85, 0.72, 0.62], [0.66, 0.46, 0.44], [0.95, 0.86, 0.78], [0.6, 0.45, 0.4]][Math.floor(k * 3.99)], d = 0.9 + ((k * 17) % 1) * 0.2;
      toned(sink, [red * d, green * d, blue * d], () => {
        const ring = [[a + 0.01, 0], [b - 0.01, 0], [lean(b) - 0.012, high], [lean(a) + 0.012, high]] as const;
        sink.face(p.cap, ring.map(([x, v]) => f.at(x, v, w)), f.out);
        ring.forEach(([x, v], j) => {
          const [x1, v1] = ring[(j + 1) % 4];
          sink.face(p.cap, [f.at(x, v, 0), f.at(x1, v1, 0), f.at(x1, v1, w), f.at(x, v, w)]);
        });
      });
    }
  }
};

/** Round flag brackets on the brick, each with an empty pole. */
export const flagBracket = (x: number, y: number, z: number): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(x, y, z, 180);
  const disc = (r: number, w: number, finish: Finish) => sink.face(finish, Array.from({ length: 14 }, (_, i) => f.at(r * Math.sin((i * Math.PI) / 7), r * Math.cos((i * Math.PI) / 7), w)), f.out);
  toned(sink, [0.75, 0.76, 0.78], () => {
    disc(0.15, 0.03, white);
    // The pole leans out over the deck. Four thin sides are enough at this height.
    const at = (t: number, u: number, v: number) => f.at(u, 0.04 + t * 0.72 + v, 0.05 + t * 0.62);
    for (const [u0, v0, u1, v1] of [[-0.03, 0.03, 0.03, 0.03], [0.03, -0.03, -0.03, -0.03]]) sink.face(white, [at(0, u0, v0), at(0, u1, v1), at(1, u1, v1), at(1, u0, v0)], [0, v0, -v0]);
    for (const s of [-1, 1]) sink.face(white, [at(0, 0.03 * s, -0.03), at(0, 0.03 * s, 0.03), at(1, 0.03 * s, 0.03), at(1, 0.03 * s, -0.03)], [s, 0, 0]);
  });
};

/** A black floodlight on a short arm. */
export const floodlight = (x: number, y: number, z: number, bearing = 180): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(x, y, z, bearing);
  block(sink, "black", f, [-0.02, 0.02], [0.02, 0.06], [-0.18, 0.02], { back: false });
  block(sink, "black", f, [-0.1, 0.1], [-0.09, 0.07], [0, 0.14], { back: true });
};

/** A brick pier on a stone foot, for the west deck. */
export const deckPier = (p: Porch, x: number, z: number, top: number, stoneTop: number): Part => ({ sink, ground, wall }) => {
  const f = facing(x, 0, z, 270), foot = ground(x, z) - 0.4;
  wall(box(x - 0.4, x + 0.4, z - 0.4, z + 0.4));
  block(sink, p.stone, f, [-0.42, 0.42], [foot, stoneTop], [-0.42, 0.42], { back: true, bottom: false });
  block(sink, p.brick, f, [-0.38, 0.38], [stoneTop, top], [-0.38, 0.38], { back: true, bottom: false, top: false });
};


/** The concrete steps from the east yard to the sunroom door, with one stepped stone wall. */
export const sunroomStair = (p: Porch, x: number, z: number): Part => (site) => {
  const { sink, low } = site;
  steps({ at: [x, z], faces: "s", wide: 0.95, top: p.floor - 0.03, landing: 0.5, tread: 0.27, riser: 0.17, cheeks: null, rails: null })(site);
  const f = facing(x, p.floor, z, 180);
  for (const [w0, w1, top] of [[0, 1.15, -0.12], [1.15, 2.55, -0.85]]) {
    block(sink, p.stone, f, [0.475, 0.85], [-2.2, top - 0.1], [w0, w1], { bottom: false, top: false });
    block(sink, p.cap, f, [0.44, 0.89], [top - 0.1, top], [w0, w1 + 0.04], {});
  }
  low(box(x + 0.475, x + 0.85, z, z + 2.55));
};
