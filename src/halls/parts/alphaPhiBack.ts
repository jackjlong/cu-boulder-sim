import { block, box, facing, lamp, railing, turnedShaft, vents, type Frame, type Part, type Pt, type Sink } from "../../kit/index.ts";
import { brick, strip } from "./alphaPhiTrim.ts";

// Fire escapes, the back stair in its recess, and the yard doors of Alpha Phi. The north stair is measured landing by landing in the
// laser survey. The rest is read from three aerial photographs of the back.

type Landing = readonly [west: number, east: number, y: number];

/** An open iron stair along a wall: landings, and flights between them. `f` is the wall, with `u` measured from x or z 0. */
function rail(sink: Sink, f: Frame, a: Pt, b: Pt, w: number) {
  for (const h of [0.95, 0.5]) strip(sink, "black", f, [a[0], a[1] + h], [b[0], b[1] + h], 0.04, w + 0.02, w - 0.02);
  const n = Math.max(1, Math.round(Math.abs(b[0] - a[0]) / 0.9));
  for (let i = 0; i <= n; i++) {
    const u = a[0] + ((b[0] - a[0]) * i) / n, v = a[1] + ((b[1] - a[1]) * i) / n;
    block(sink, "black", f, [u - 0.018, u + 0.018], [v, v + 0.95], [w - 0.018, w + 0.018], { back: true, bottom: false });
  }
}
function flight(sink: Sink, f: Frame, a: Pt, b: Pt, w0: number, w1: number) {
  const n = Math.max(2, Math.round(Math.abs(a[1] - b[1]) / 0.2));
  for (const w of [w0, w1]) strip(sink, "black", f, a, b, 0.2, w + 0.02, w - 0.02);
  if (sink.far) return;
  for (let i = 0; i < n; i++) {
    const u = a[0] + ((b[0] - a[0]) * (i + 0.5)) / n, v = a[1] + ((b[1] - a[1]) * (i + 0.5)) / n;
    block(sink, "black", f, [u - 0.12, u + 0.12], [v - 0.02, v + 0.015], [w0, w1], { back: true });
  }
  rail(sink, f, a, b, w1);
}

const northStair = (sink: Sink) => {
  const f = facing(0, 0, 303.15, 0), out: Pt = [0.08, 2.2], half = 1.12;
  // Landings from the top down, with west to the right.
  const decks: readonly Landing[] = [[-289.7, -288.3, 20.3], [-292.7, -291.4, 18.85], [-289.6, -288.4, 17.5], [-292.5, -291.4, 16.1], [-289.4, -288.4, 14.75]];
  for (const [w, e, y] of decks) block(sink, "black", f, [-e, -w], [y - 0.07, y], out, { back: true });
  for (let i = 1; i < decks.length; i++) {
    const [a, b] = [decks[i - 1], decks[i]], west = a[0] > b[0], lane: Pt = i % 2 ? [half + 0.05, 2.15] : [0.1, half - 0.03];
    flight(sink, f, west ? [-a[0], a[2]] : [-a[1], a[2]], west ? [-b[1], b[2]] : [-b[0], b[2]], ...lane);
  }
  flight(sink, f, [289.4, 14.75], [291, 13.75], 0.1, half);
  if (sink.far) return;
  for (const [w, e, y] of decks) {
    rail(sink, f, [-e, y], [-w, y], out[1]);
    const end = w < -291 ? w : e, g = facing(end, 0, 303.15, w < -291 ? 270 : 90), s = w < -291 ? 1 : -1;
    rail(sink, g, s > 0 ? [-2.2, y] : [2.2, y], [s * -0.1, y], 0);
  }
  for (const x of [-292.65, -291.45, -289.55, -288.4]) block(sink, "black", f, [-x - 0.04, -x + 0.04], [13, x < -291 ? 18.85 : 20.3], [2.12, 2.2], { back: true });
};

/** The stair well cut into the back, with a railed balcony across it at each floor. */
const recess = (sink: Sink, guard: (path: [number, number, number][]) => void) => {
  const f = facing(-292.2, 0, 328.375, 270);
  for (const y of [17.3, 20.3]) block(sink, "concrete", f, [-0.97, 0.97], [y - 0.16, y], [0, 1.25], { left: false, right: false });
  // The measured balcony stands 1.3 m out from the back wall.
  sink.tone = [0.6, 0.55, 0.52];
  block(sink, "concrete", f, [-1.2, 1.2], [17.56, 17.78], [1.2, 2.55], { back: true });
  sink.tone = [1, 1, 1];
  if (sink.far) return;
  guard([f.at(-1.16, 17.78, 1.3), f.at(-1.16, 17.78, 2.5), f.at(1.16, 17.78, 2.5), f.at(1.16, 17.78, 1.3)].map((p) => [...p]));
  flight(sink, f, [-0.8, 14.5], [0.85, 17.3], 0.12, 1);
  flight(sink, f, [-0.8, 17.3], [0.85, 20.3], 0.12, 1);
  rail(sink, f, [-0.95, 20.3], [0.95, 20.3], 1.2);
};

const yard = (sink: Sink) => {
  const f = facing(-293.45, 0, 0, 270);
  // A white awning over the triple window, and two electric meters beside it.
  sink.face("whitePaint", [f.at(317.9, 16.1, 0.5), f.at(319.85, 16.1, 0.5), f.at(319.85, 16.38, 0), f.at(317.9, 16.38, 0)], [-1, 1, 0]);
  if (sink.far) return;
  for (const u of [317.9, 319.85]) sink.face("whitePaint", [f.at(u, 16.1, 0.5), f.at(u, 16.1, 0), f.at(u, 16.38, 0)], [0, 0, u < 318 ? -1 : 1]);
  for (const u of [316.98, 317.4]) block(sink, "steel", f, [u, u + 0.3], [15.1, 15.75], [0, 0.18]);
  // The room cooler under the north window.
  block(sink, "whitePaint", f, [310.4, 311.05], [14.86, 15.26], [-0.1, 0.32]);
  sink.quiet = true;
  for (let i = 0; i < 8; i++) block(sink, "dark", f, [310.45, 311], [14.9 + i * 0.043, 14.918 + i * 0.043], [0.32, 0.324]);
  sink.quiet = false;
};

/** Posts of the carport under the south end. */
const posts: readonly Pt[] = [[-293.2, 335.7], [-293.2, 338.7]];
export const carport = { west: -293.45, east: -289.6, north: 330, south: 338.95, head: 16.95 };

export const back: Part = (site) => {
  const { sink, wall, step } = site;
  northStair(sink);
  // The lower flights and posts fill the space below the north landings.
  wall(box(-292.7, -288.3, 300.95, 303.15));
  recess(sink, (path) => railing({ path, high: 1.15, gap: 0.13, finish: "black", stops: false })(site));
  yard(sink);
  for (const [x, z] of posts) {
    block(sink, brick, facing(x, 0, z, 270), [-0.25, 0.25], [13.6, carport.head], [-0.25, 0.25], { back: true, top: false, bottom: false });
    wall(box(x - 0.25, x + 0.25, z - 0.25, z + 0.25));
  }
  // Paving under the carport lies just over the highest ground there.
  const { west, east, north, south } = carport, y = 14.8;
  sink.tone = [0.42, 0.4, 0.4];
  block(sink, "concrete", facing(west, 0, (north + south) / 2, 270), [-(south - north) / 2, (south - north) / 2], [y - 0.7, y], [west - east, 0], { back: true, bottom: false });
  sink.tone = [1, 1, 1];
  step(box(west, east, north, south), () => y);
  if (sink.far) return;
  lamp({ at: [-293.45, 307.75], style: "wall", faces: "w", y: 16.25 })(site);
  lamp({ at: [-293.45, 320.95], style: "wall", faces: "w", y: 16.5 })(site);
  vents({ at: [[-292.4, 317.2], [-292.35, 321.6], [-292.2, 331.4], [-292.3, 334.2]], y: 23.3, high: 0.4, radius: 0.05 })(site);
  for (const z of [312.35, 313.3]) turnedShaft(sink, "clay", [-293.57, 27.4, z], [[0, 0.19], [0.5, 0.15], [0.52, 0.19], [0.58, 0.19], [0.58, 0.13]], 12);
  vents({ at: [[-289.6, 309.8], [-289.5, 328.8]], y: 26, high: 0.95, radius: 0.045 })(site);
  // Guard of the flat roof over the sunroom, between its brick posts.
  const line: [number, number, number][] = [328.05, 330, 332.3, 334.3, 336.5, 338.6].map((z) => [-281.55, 17.5, z]);
  railing({ path: line, high: 0.95, gap: 0.13, finish: "black", stops: false })(site);
  railing({ path: [[-281.55, 17.5, 338.6], [-284.1, 17.5, 338.6]], high: 0.95, gap: 0.13, finish: "black", stops: false })(site);
};
