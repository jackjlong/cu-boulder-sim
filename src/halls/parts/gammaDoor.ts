import { block, punched, type Finish, type Frame, type Part, type Pt, type Vec } from "../../kit/index.ts";
import { lit } from "../../kit/lit.ts";
import { flutes, FLOOR } from "./gammaPortico.ts";
import type { GammaPaint } from "./gammaWalls.ts";
import { dentils, moulding, raised, type Profile } from "./houseTrim.ts";

// The entrance of Gamma Phi Beta: fluted pilasters, a frieze with the three letters and a broken pediment around a deep recess, whose
// sides hold a panel and a tall light each. Measured from the old photograph of the entrance. The north half is hidden there by a
// column and mirrors the south half.

const SIDE = 1.27, CLEAR = 0.85, FACE = 0.22, BACK = -0.8, HEAD = 18.27, TOP = 18.62;
/** Hole in the brick behind the surround. */
export const entrance = punched({ w: CLEAR * 2, h: HEAD - FLOOR, deep: 0.05, surround: null, sill: null, fill: { kind: "void" } });

const cornice: Profile = [[0, TOP - 0.075], [0.03, TOP - 0.07], [0.03, TOP], [0.09, TOP + 0.01], [0.09, TOP + 0.03], [0.12, TOP + 0.045], [0.14, TOP + 0.07], [0.14, TOP + 0.085], [0, TOP + 0.085]];

export const gammaDoor = (f: Frame, p: GammaPaint, leaf: Finish): Part => ({ sink, low }) => {
  const { white } = p, on = (u: number, w: number): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]];
  const wrap = [on(-SIDE, 0), on(-SIDE, FACE), on(SIDE, FACE), on(SIDE, 0)];
  const foot = TOP + 0.085, tip = SIDE + 0.17, slope = 0.345, peak = 0.29, rake = (u: number) => foot + (tip - u) * slope;
  for (const s of [-1, 1]) low([[s * CLEAR, 0], [s * SIDE, 0], [s * SIDE, FACE + 0.05], [s * CLEAR, FACE + 0.05]].map(([u, w]) => on(u, w)));
  if (sink.far) {
    for (const s of [-1, 1]) block(sink, white, f, s < 0 ? [-SIDE, -CLEAR] : [CLEAR, SIDE], [FLOOR, HEAD], [0, FACE], { bottom: false, top: false });
    block(sink, white, f, [-SIDE, SIDE], [HEAD, foot], [0, FACE + 0.1]);
    for (const s of [-1, 1]) sink.face(white, [f.at(s * tip, foot, FACE), f.at(s * 0.1, foot, FACE), f.at(s * 0.1, 18.9, FACE), f.at(s * peak, rake(peak), FACE)], f.out);
    sink.face("dark", [f.at(-CLEAR, FLOOR, 0.02), f.at(CLEAR, FLOOR, 0.02), f.at(CLEAR, HEAD, 0.02), f.at(-CLEAR, HEAD, 0.02)], f.out);
    return;
  }
  for (const s of [-1, 1]) {
    const span = (a: number, b: number): Pt => (s < 0 ? [-b, -a] : [a, b]);
    const outer = s < 0 ? { left: true, right: false } : { left: false, right: true };
    // Pilaster: plinth, eight flutes, a plain block under the frieze.
    block(sink, white, f, span(CLEAR, SIDE), [FLOOR, HEAD], [0, FACE], { front: false, top: false, bottom: false, ...outer });
    const g = f.shift((s * (CLEAR + SIDE)) / 2, 0, FACE), half = (SIDE - CLEAR) / 2;
    flutes(sink, white, g, half, [FLOOR + 0.27, 17.93], 8, 0.035, 0.01);
    block(sink, white, g, [-half - 0.02, half + 0.02], [FLOOR, FLOOR + 0.23], [-0.1, 0.03], { bottom: false });
    block(sink, white, g, [-half - 0.01, half + 0.01], [FLOOR + 0.23, FLOOR + 0.27], [-0.1, 0.015], { bottom: false });
    block(sink, white, g, [-half, half], [17.93, HEAD], [-0.05, 0.004], { bottom: false, top: false });
    block(sink, white, g, [-half - 0.01, half + 0.01], [17.95, 17.975], [-0.1, 0.02]);
    // The side of the recess, seen along the wall. In this frame `out` runs across the entrance.
    const h = f.shift(s * CLEAR, 0, 0).turned(s * 90), side = (w: number) => s * w;
    const strip = (w0: number, w1: number, v: Pt, d: Pt, finish: Finish = white) => block(sink, finish, h, [side(w0), side(w1)].sort((a, b) => a - b) as unknown as Pt, v, d);
    const plate = (w0: number, w1: number, v0: number, v1: number, d: number, finish: Finish) => sink.face(finish, [h.at(side(w0), v0, d), h.at(side(w1), v0, d), h.at(side(w1), v1, d), h.at(side(w0), v1, d)], h.out);
    plate(BACK, FACE, FLOOR, HEAD, 0, white);
    sink.quiet = true;
    for (const v of [[16.28, 17.02], [17.1, 17.93]] as Pt[]) {
      strip(-0.2, 0.12, v, [0, 0.006]);
      strip(-0.165, 0.085, [v[0] + 0.035, v[1] - 0.035], [0.006, 0.02]);
    }
    const [a, b] = [-0.74, -0.27], lights: Pt = [16.2, 18.06];
    plate(a, b, lights[0], lights[1], 0.006, "glass");
    for (const [w0, w1, v0, v1] of [[a, a + 0.035, ...lights], [b - 0.035, b, ...lights], [a, b, lights[0], lights[0] + 0.05], [a, b, lights[1] - 0.04, lights[1]]]) strip(w0, w1, [v0, v1], [0, 0.035]);
    for (let i = 1; i < 7; i++) strip(a + 0.03, b - 0.03, [lights[0] + 0.05 + i * 0.253 - 0.009, lights[0] + 0.05 + i * 0.253 + 0.009], [0, 0.02]);
    sink.quiet = false;
  }
  // Ceiling, back wall and the pair of panelled leaves.
  sink.face(white, [f.at(-CLEAR, HEAD - 0.01, BACK), f.at(CLEAR, HEAD - 0.01, BACK), f.at(CLEAR, HEAD - 0.01, FACE), f.at(-CLEAR, HEAD - 0.01, FACE)], [0, -1, 0]);
  const back = f.shift(0, 0, BACK), door = 0.72, head = 17.95;
  for (const s of [-1, 1]) block(sink, white, back, s < 0 ? [-CLEAR, -door] : [door, CLEAR], [FLOOR, HEAD], [-0.08, 0.04], { bottom: false, top: false });
  block(sink, white, back, [-door, door], [head, HEAD], [-0.08, 0.04], { left: false, right: false, top: false });
  block(sink, "black", back, [-CLEAR, CLEAR], [FLOOR, FLOOR + 0.05], [-0.08, 0.1], { bottom: false });
  for (const s of [-1, 1]) {
    const u = (a: number, b: number): Pt => (s < 0 ? [-b, -a] : [a, b]);
    block(sink, leaf, back, u(0.004, door), [FLOOR + 0.05, head], [-0.08, -0.04], { left: false, right: false, top: false, bottom: false });
    sink.quiet = true;
    for (const [a, b] of [[0.09, 0.33], [0.4, 0.64]]) for (const v of [[16.24, 16.88], [16.98, 17.55], [17.64, 17.85]] as Pt[]) {
      block(sink, leaf, back, u(a, b), v, [-0.04, -0.034], { bottom: false });
      block(sink, leaf, back, u(a + 0.03, b - 0.03), [v[0] + 0.03, v[1] - 0.03], [-0.034, -0.02]);
    }
    block(sink, "steel", back, u(0.045, 0.065), [16.95, 17.2], [-0.04, 0.01]);
    sink.quiet = false;
  }

  // Frieze, letters and the small cornice with its teeth.
  moulding(sink, white, wrap, [[0.03, HEAD], [0.03, 18.38], [0.012, 18.385], [0.012, TOP - 0.075], [0, TOP - 0.075]]);
  sink.face(white, [f.at(-SIDE - 0.03, HEAD, 0), f.at(SIDE + 0.03, HEAD, 0), f.at(SIDE + 0.03, HEAD, FACE + 0.03), f.at(-SIDE - 0.03, HEAD, FACE + 0.03)], [0, -1, 0]);
  raised(sink, p.black, f.shift(0, 18.42, FACE + 0.012), "\u0393\u03a6\u0392", 0.125, { out: 0.01, gap: 0.2 });
  moulding(sink, white, wrap, cornice);
  dentils(sink, white, wrap, [TOP - 0.05, TOP - 0.008], [0.028, 0.055], 0.075);

  // Broken pediment: the slopes stop at two round bites, with a low block between them.
  const bite = { u: 0.23, y: 18.875, r: 0.1 }, cap = 18.95;
  const upper = (u: number) => (u < bite.u - bite.r * 0.95 ? cap : u < bite.u + bite.r ? bite.y - Math.sqrt(Math.max(0, bite.r ** 2 - (u - bite.u) ** 2)) : rake(u) - 0.03);
  const cuts = [0, 0.134, 0.14, 0.155, 0.18, 0.205, 0.23, 0.255, 0.28, 0.305, 0.32, 0.33, tip - 0.1];
  for (const s of [-1, 1]) {
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1], cuts[i]], y0 = i === 12 ? rake(b) - 0.03 : upper(Math.min(b, a + 1e-4)), y1 = upper(b - 1e-4), left = i === 12 ? rake(a) - 0.03 : y0;
      sink.face(white, [f.at(s * a, foot, FACE), f.at(s * b, foot, FACE), f.at(s * b, i === 12 ? y0 : y1, FACE), f.at(s * a, left, FACE)], f.out);
      if (i > 2 && i < 12) sink.face(white, [f.at(s * a, y0, FACE), f.at(s * b, y1, FACE), f.at(s * b, y1, 0), f.at(s * a, y0, 0)], [0, 1, 0]);
    }
    // Sides of the block and of the bite, then the sloped moulding.
    sink.face(white, [f.at(s * 0.134, 18.84, FACE), f.at(s * 0.134, 18.84, 0), f.at(s * 0.134, cap, 0), f.at(s * 0.134, cap, FACE)], [f.right[0] * s, 0, f.right[2] * s]);
    const end = (u: number, d: number, w: number): Vec => f.at(s * u, rake(u) - d, w);
    const lip = FACE + 0.13, strip = (d0: number, w0: number, d1: number, w1: number, front: Vec) => sink.face(white, [end(tip, d0, w0), end(peak, d0, w0), end(peak, d1, w1), end(tip, d1, w1)], front);
    strip(0.04, lip, 0, lip, f.out);
    strip(0.05, lip - 0.03, 0.04, lip, [0, -1, 0]);
    strip(0.095, FACE + 0.04, 0.05, lip - 0.03, f.out);
    strip(0.095, FACE, 0.095, FACE + 0.04, [0, -1, 0]);
    strip(0, 0, 0, lip, [0, 1, 0]);
    sink.face(white, [end(peak, 0, 0), end(peak, 0, lip), end(peak, 0.04, lip), end(peak, 0.095, FACE + 0.04), f.at(s * peak, 18.95, FACE), f.at(s * peak, 18.95, 0)], [f.right[0] * -s, 0, f.right[2] * -s]);
    sink.quiet = true;
    for (let u = peak + 0.05; u < tip - 0.25; u += 0.075) block(sink, white, f, [Math.min(s * u, s * (u + 0.04)), Math.max(s * u, s * (u + 0.04))], [rake(u) - 0.125, rake(u) - 0.09], [FACE, FACE + 0.035], { top: false });
    sink.quiet = false;
    // Lantern on the brick at each side of the door.
    const g = f.shift(s * 2.02, 17.68);
    block(sink, "black", g, [-0.05, 0.05], [0.1, 0.32], [0, 0.02]);
    block(sink, "black", g, [-0.012, 0.012], [0.32, 0.345], [0.02, 0.12]);
    block(sink, "black", g, [-0.075, 0.075], [0, 0.03], [0.045, 0.195], { back: true });
    const [x, y, z] = g.at(0, 0.16, 0.12);
    lit.lamps.push({ x, y, z, style: "wall" });
    sink.tone = [1.27, 1.02, 0.6];
    block(sink, "limestone", g, [-0.055, 0.055], [0.03, 0.29], [0.065, 0.175], { back: true, top: false, bottom: false });
    sink.tone = [1, 1, 1];
    for (const [a, w] of [[-0.065, 0.055], [0.065, 0.055], [-0.065, 0.185], [0.065, 0.185]]) block(sink, "black", g, [a - 0.009, a + 0.009], [0.03, 0.29], [w - 0.009, w + 0.009], { back: true, top: false, bottom: false });
    block(sink, "black", g, [-0.085, 0.085], [0.29, 0.31], [0.035, 0.205], { back: true });
    for (let k = 0; k < 4; k++) { const h = g.shift(0, 0.31, 0.12).turned(k * 90); sink.face("black", [h.at(-0.08, 0, 0.08), h.at(0.08, 0, 0.08), h.at(0, 0.11, 0)]); }
  }
  block(sink, white, f, [-0.15, 0.15], [cap, cap + 0.03], [0, FACE + 0.03]);
};
