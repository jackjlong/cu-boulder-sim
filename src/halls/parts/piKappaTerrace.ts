import type { Finish, Part, Vec } from "../../kit/index.ts";
import { at, plot, pt, put, redBrick, soldiers, trim, way, type Span } from "./piKappaFrame.ts";
import { wall } from "./piKappaFront.ts";
import { bar } from "./fijiShapes.ts";

type Site = Parameters<Part>[0];

// The brick terrace, its five concrete steps, the plain black rails of 2025, and the steps from the sidewalk.
export const terrace = { floor: wall.floor, south: -5, north: 6.4, front: 2.11, deep: 3.61, slab: 0.3 } as const;
const { floor, south, north, front, deep, slab } = terrace;
const going = 0.32, risers = 5;
export const stairFoot = slab - going * (risers - 1);
/** The front walk between the street steps and the terrace. */
export const walk = { middle: -1.86, half: 0.89, top: 12.6, foot: 17.5, end: 2.15 } as const;

/** Bars between a top and a bottom rail, along points on the floor given as u, y and w. */
export function fence({ sink, low }: Pick<Site, "sink" | "low">, finish: Finish, path: readonly Vec[],
  { high = 0.95, gap = 0.115, thin = 0.014, post = 0.055, top = 0.05, foot = 0.09, stop = true, posts = true } = {}) {
  path.slice(1).forEach((b, i) => {
    const a = path[i], lift = (p: Vec, y: number) => at(p[0], p[1] + y, p[2]), long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (stop) {
      const [nu, nw] = [-((b[2] - a[2]) / long) * 0.03, ((b[0] - a[0]) / long) * 0.03];
      low([pt(a[0] + nu, a[2] + nw), pt(b[0] + nu, b[2] + nw), pt(b[0] - nu, b[2] - nw), pt(a[0] - nu, a[2] - nw)]);
    }
    bar(sink, finish, lift(a, high - top / 2), lift(b, high - top / 2), top, top * 0.8);
    if (sink.far) return;
    bar(sink, finish, lift(a, foot), lift(b, foot), top * 0.7, top * 0.7);
    const upright = (p: Vec, r: number, y0: number, y1: number) => put(sink, finish, [p[0] - r, p[0] + r], [p[1] + y0, p[1] + y1], [p[2] - r, p[2] + r], { top: false, bottom: false });
    if (posts) for (const p of i === 0 ? [a, b] : [b]) upright(p, post / 2, -0.03, high - top / 2);
    const n = Math.max(1, Math.round(long / gap));
    sink.quiet = true;
    for (let k = 1; k < n; k++) upright(a.map((v, j) => v + ((b[j] - v) * k) / n) as unknown as Vec, thin / 2, foot, high - top);
    sink.quiet = false;
  });
}

function floors({ sink, step }: Site) {
  const deepest = -0.5, dug = { back: false, top: false, bottom: false } as const;
  // South part: brick up to a course on end.
  put(sink, redBrick, [south, slab], [deepest, floor - 0.21], [wall.front, front], dug);
  put(sink, soldiers, [south, slab], [floor - 0.21, floor], [wall.front, front], dug);
  sink.face("concrete", [at(south, floor, wall.front), at(slab, floor, wall.front), at(slab, floor, front), at(south, floor, front)], [0, 1, 0]);
  // North part: a slab that stands out over the brick.
  put(sink, redBrick, [slab + 0.06, north - 0.05], [deepest, floor - 0.14], [wall.front, deep - 0.06], dug);
  put(sink, "concrete", [slab, north], [floor - 0.14, floor], [wall.front, deep], { back: false });
  step(plot([south, slab], [wall.front, front]), () => floor);
  step(plot([slab, north], [wall.front, deep]), () => floor);
}

function stairs({ sink, step, ground, low }: Site) {
  const [x, z] = pt(stairFoot, 2.9), foot = ground(x, z) + 0.03, rise = (floor - foot) / risers, w: Span = [front + 0.01, deep];
  for (let i = 1; i < risers; i++)
    put(sink, "concrete", [slab - going * i, slab - going * (i - 1) + 0.02], [foot - 0.4, floor - rise * i], w, { bottom: false, right: false });
  const climb = (px: number, pz: number) => {
    // Metres along the stair, from its top riser down.
    const [ox, oz] = pt(slab, 0), [ex, , ez] = way(-1, 0, 0);
    return Math.min(risers, Math.max(0, ((px - ox) * ex + (pz - oz) * ez) / going));
  };
  step(plot([slab - going * risers, slab], w), (px, pz) => floor - rise * climb(px, pz), (px, pz) => floor - rise * Math.min(risers, Math.floor(climb(px, pz) + 1)));
  // Raked rails on both sides, from tall square posts at the foot.
  for (const rw of [front + 0.1, deep - 0.06]) {
    const start = stairFoot - 0.25, top: Vec = [slab + 0.05, floor, rw];
    fence({ sink, low }, trim, [[start, foot, rw], top], { high: 0.95, foot: 0.14, posts: false });
    if (!sink.far) put(sink, trim, [start - 0.045, start + 0.045], [foot - 0.1, foot + 1.12], [rw - 0.045, rw + 0.045], { bottom: false });
  }
}

function rails(site: Site) {
  const { sink, low } = site, w = front - 0.07;
  // The brick pier at the south end, and the parapet that runs back to the house.
  put(sink, redBrick, [south, south + 0.22], [floor, 1.66], [wall.front, front], { back: false, bottom: false });
  low(plot([south, south + 0.24], [wall.front, front + 0.02]));
  fence(site, trim, [[south + 0.26, floor, w], [-3.38, floor, w], [-1.42, floor, w], [slab, floor, w]]);
  const n = deep - 0.08;
  fence(site, trim, [[slab + 0.08, floor, n], [1.79, floor, n], [3.12, floor, n], [4.47, floor, n], [north - 0.08, floor, n], [north - 0.08, floor, 1.4], [north - 0.08, floor, wall.front + 0.05]], { high: 1.03 });
}

/** Seven steps from the sidewalk. The real ones are cut into the bank and steeper: the bank of the game is smooth and higher. */
function streetSteps({ sink, ground, step, low }: Site) {
  const { middle, half, top, foot } = walk, n = 7, high = ground(...pt(middle, top)) + 0.03, bottom = ground(...pt(middle, foot)) + 0.02;
  const deepness = (foot - top) / n, rise = (high - bottom) / n, u: Span = [middle - half, middle + half];
  for (let i = 0; i < n; i++)
    put(sink, "concrete", u, [bottom - 0.4, high - rise * i], [top + deepness * i - 0.02, top + deepness * (i + 1)], { back: false, bottom: false, left: false, right: false });
  const climb = (px: number, pz: number) => {
    const [ox, oz] = pt(0, top), [ex, , ez] = way(0, 0, 1);
    return Math.min(n, Math.max(0, ((px - ox) * ex + (pz - oz) * ez) / deepness));
  };
  step(plot(u, [top, foot]), (px, pz) => high - rise * climb(px, pz), (px, pz) => high - rise * Math.min(n - 1, Math.floor(climb(px, pz) + 0.02)));
  // Brick walls in two tiers on both sides.
  for (const [a, b] of [[u[0] - 0.23, u[0]], [u[1], u[1] + 0.23]] as Span[]) {
    const tiers: [Span, number][] = [[[top - 0.3, 14.8], high + 0.2], [[14.8, 16.9], high - 0.3]];
    for (const [w, y] of tiers) put(sink, redBrick, [a, b], [bottom - 0.6, y], w, { bottom: false });
    low(plot([a, b], [top - 0.3, 16.9]));
  }
}

export const terraces: Part = (site) => {
  floors(site);
  stairs(site);
  rails(site);
  streetSteps(site);
};
