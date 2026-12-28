import { block, box, Frame, type Finish, type Part, type Pt } from "../../kit/index.ts";
import { onWall, toned } from "./piBetaPhiFront.ts";

// The wooden deck, chimney cap, vents and iron fence of Tau Kappa Epsilon.

type Deck = { west: number; east: number; north: number; south: number; y: number; wood: Finish; gap?: readonly [number, number] };
/** A deck of weathered boards on posts, with a flat board on its rail as in the owner's photograph. How it is reached from
 * the ground does not show, so it has no stairs. */
export const deck = ({ west, east, north, south, y, wood }: Deck): Part => ({ sink, ground, low }) => {
  const f = onWall("s", south), deep = south - north;
  block(sink, wood, f, [west, east], [y - 0.24, y - 0.035], [-deep, 0], { back: false });
  if (sink.far) {
    block(sink, wood, f, [west, east], [y + 0.8, y + 0.95], [-0.05, 0]);
    return;
  }
  const n = Math.round(deep / 0.145);
  for (let i = 0; i < n; i++) {
    toned(sink, i, 0.13);
    const w = -deep + (deep * i) / n;
    block(sink, wood, f, [west - 0.03, east + 0.03], [y - 0.035, y], [w + 0.004, w + deep / n - 0.004], { bottom: false });
  }
  const post = (x: number, z: number, foot: number, top: number) => block(sink, wood, new Frame([x, 0, z], 0, 1), [-0.045, 0.045], [foot, top], [-0.045, 0.045], { back: true, bottom: false });
  const xs = [west + 0.06, west + (east - west) / 3, east - (east - west) / 3, east - 0.06];
  xs.forEach((x, i) => {
    toned(sink, i + 40, 0.1);
    post(x, south - 0.07, ground(x, south) - 0.2, y + 0.9);
    low(box(x - 0.07, x + 0.07, south - 0.14, south));
  });
  // Rails between the posts and round both ends.
  const runs: [Pt, Pt][] = [...xs.slice(1).map((x, i): [Pt, Pt] => [[xs[i], south - 0.07], [x, south - 0.07]]), [[xs[0], north], [xs[0], south - 0.07]], [[xs[3], north + 0.02], [xs[3], south - 0.07]]];
  runs.forEach(([[ax, az], [bx, bz]], i) => {
    const long = Math.hypot(bx - ax, bz - az), r = new Frame([ax, 0, az], -(bz - az) / long, (bx - ax) / long);
    toned(sink, i + 60, 0.12);
    block(sink, wood, r, [-0.07, long + 0.07], [y + 0.9, y + 0.94], [-0.07, 0.07], { back: true });
    for (const v of [0.18, 0.5]) block(sink, wood, r, [0, long], [y + v, y + v + 0.09], [-0.02, 0.02], { back: true, left: false, right: false });
  });
  sink.tone = [1, 1, 1];
};

/** The sheet metal lid that stands on four legs over the front chimney. */
export const lid = ({ at: [x, z], half: [hx, hz], y }: { at: Pt; half: readonly [number, number]; y: number }): Part => ({ sink }) => {
  const f = new Frame([x, 0, z], 0, 1);
  block(sink, "metal", f, [-hx - 0.12, hx + 0.12], [y + 0.24, y + 0.28], [-hz - 0.12, hz + 0.12], { back: true });
  if (sink.far) return;
  for (const u of [-hx + 0.05, hx - 0.05]) for (const w of [-hz + 0.05, hz - 0.05]) block(sink, "metal", f, [u - 0.015, u + 0.015], [y, y + 0.24], [w - 0.015, w + 0.015], { back: true, top: false, bottom: false });
};

/** Small dark holes in a wall: basement vents and the slots of a chimney. `[u, v, wide, high]` with u and v at the middle. */
export const holes = (side: "n" | "e" | "s" | "w", at: number, list: readonly (readonly [number, number, number, number])[]): Part => ({ sink }) => {
  if (sink.far) return;
  const f = onWall(side, at), turn = side === "n" || side === "e" ? -1 : 1;
  sink.quiet = true;
  for (const [across, v, wide, high] of list) {
    const u = across * turn;
    sink.face("dark", [f.at(u - wide / 2, v - high / 2, 0.006), f.at(u + wide / 2, v - high / 2, 0.006), f.at(u + wide / 2, v + high / 2, 0.006), f.at(u - wide / 2, v + high / 2, 0.006)], f.out);
  }
  sink.quiet = false;
};

/** Tall black pickets on two rails along a slanting line, with a wider post at each end of every run. */
export const pickets = ({ runs, high = 1.75, gap = 0.125 }: { runs: readonly (readonly [Pt, Pt])[]; high?: number; gap?: number }): Part => ({ sink, ground, low }) => {
  for (const [[ax, az], [bx, bz]] of runs) {
    const long = Math.hypot(bx - ax, bz - az), f = new Frame([ax, 0, az], -(bz - az) / long, (bx - ax) / long);
    const on = (u: number): Pt => [ax + ((bx - ax) * u) / long, az + ((bz - az) * u) / long], corner = (u: number, w: number): Pt => { const [x, , z] = f.at(u, 0, w); return [x, z]; };
    low([corner(0, -0.06), corner(long, -0.06), corner(long, 0.06), corner(0, 0.06)]);
    if (sink.far) continue;
    const bays = Math.max(1, Math.round(long / 2.4));
    for (let i = 0; i < bays; i++) {
      const u0 = (long * i) / bays, u1 = (long * (i + 1)) / bays, y0 = ground(...on(u0)), y1 = ground(...on(u1)), y = (u: number) => y0 + ((y1 - y0) * (u - u0)) / (u1 - u0);
      for (const v of [0.16, high - 0.14]) for (const w of [-0.02, 0.02]) sink.face("paintedRail", [f.at(u0, y0 + v - 0.02, w), f.at(u1, y1 + v - 0.02, w), f.at(u1, y1 + v + 0.02, w), f.at(u0, y0 + v + 0.02, w)], [f.nx * w, 0, f.nz * w]);
      sink.quiet = true;
      const n = Math.round((u1 - u0) / gap);
      for (let k = 1; k < n; k++) { const u = u0 + ((u1 - u0) * k) / n; block(sink, "paintedRail", f, [u - 0.0125, u + 0.0125], [y(u) + 0.06, y(u) + high], [-0.0125, 0.0125], { back: true, top: false, bottom: false }); }
      sink.quiet = false;
      for (const u of i === bays - 1 ? [u0, u1] : [u0]) block(sink, "paintedRail", f, [u - 0.035, u + 0.035], [y(u) - 0.2, y(u) + high + 0.07], [-0.035, 0.035], { back: true, bottom: false });
    }
  }
};
