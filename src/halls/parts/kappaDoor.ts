import { block, paintedWood, turnedShaft, type Finish, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { lit } from "../../kit/lit.ts";
import { dentils, moulding, raised, type Profile } from "./houseTrim.ts";
import { leafCapital } from "./kappaPortico.ts";

// The front door of Kappa Kappa Gamma. The surround is measured from the square-on photograph and from the north-east corner,
// the door itself from a picture of 2019: iron bars over one tall pane, with a row of fleurs-de-lis at the foot.

const SILL = 5.72, FOOT = 5.83, BOX = 0.2, SIDE = 1.85;
const COLUMN = { u: 0.92, out: 0.65 }, BEAM = 8.65, FRIEZE = 1.07, FRONT = 0.79;
/** The hole in the brick behind the surround. */
export const doorway = { w: 1.5, h: 2.8 };

const navy = paintedWood([0.026, 0.03, 0.042], { worn: 0.6 });
const porch: Profile = [
  [-0.03, BEAM], [-0.03, 8.76], [0, 8.765], [0.015, 8.775], [0.015, 8.785], [0, 8.79], [0, 8.95], [0.02, 8.96], [0.02, 9.025], [0.06, 9.035], [0.06, 9.045],
  [0.19, 9.045], [0.19, 9.12], [0.205, 9.13], [0.225, 9.17], [0.255, 9.19], [0.255, 9.22], [0, 9.23],
];
const sides: Profile = [
  [0, 8.66], [0.015, 8.67], [0.015, 8.74], [0.03, 8.75], [0.03, 8.765], [0, 8.77], [0, 8.86], [0.02, 8.87], [0.02, 8.93], [0.06, 8.95], [0.06, 8.99],
  [0.15, 8.99], [0.15, 9.06], [0.18, 9.12], [0.21, 9.14], [0.21, 9.17], [-0.2, 9.2],
];

/** A round shaft with hollows cut between narrow ribs. */
function fluted(sink: Sink, finish: Finish, f: Frame, rows: readonly Pt[], flutes = 18) {
  const spots = Array.from({ length: flutes * 3 + 1 }, (_, i) => ({ a: ((Math.floor(i / 3) + [0, 0.34, 0.67][i % 3]) / flutes) * 2 * Math.PI, cut: i % 3 === 0 ? 1 : i % 3 === 1 ? 1 : 0.9, lean: [0.5, -0.5, 0][i % 3] }));
  sink.skin(finish, rows.map(([v, r]) => spots.map(({ a, cut }) => f.at(Math.sin(a) * r * cut, v, Math.cos(a) * r * cut))),
    rows.map(() => spots.map(({ a, lean }): Vec => { const u = Math.sin(a + lean), w = Math.cos(a + lean); return [f.right[0] * u + f.out[0] * w, 0, f.right[2] * u + f.out[2] * w]; })));
}

function door(sink: Sink, f: Frame, white: Finish) {
  const w = -0.05, flat = { left: false, right: false, top: false, bottom: false };
  // Frame, leaf, glass, two sunk panels.
  block(sink, navy, f, [-0.7, -0.612], [FOOT, 7.99], [w, w + 0.07], { top: false, left: false });
  block(sink, navy, f, [0.612, 0.7], [FOOT, 7.99], [w, w + 0.07], { top: false, right: false });
  block(sink, navy, f, [-0.612, 0.612], [7.95, 7.99], [w, w + 0.07], { left: false, right: false, top: false });
  const glass: readonly [Pt, Pt] = [[-0.47, 0.47], [6.47, 7.78]];
  for (const [u, v] of [[[-0.605, -0.43], [FOOT, 7.945]], [[0.43, 0.605], [FOOT, 7.945]], [[-0.43, 0.43], [7.74, 7.945]], [[-0.43, 0.43], [6.435, 6.51]], [[-0.43, 0.43], [FOOT, 6.09]], [[-0.022, 0.022], [6.09, 6.435]]] as const)
    block(sink, navy, f, u, v, [w, w + 0.045], flat);
  sink.face("glass", [f.at(glass[0][0], glass[1][0], w + 0.02), f.at(glass[0][1], glass[1][0], w + 0.02), f.at(glass[0][1], glass[1][1], w + 0.02), f.at(glass[0][0], glass[1][1], w + 0.02)]);
  sink.quiet = true;
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-0.43, -0.022] : [0.022, 0.43], v0 = 6.09, v1 = 6.435, m = 0.035;
    const outer = [[a, v0], [b, v0], [b, v1], [a, v1]], inner = [[a + m, v0 + m], [b - m, v0 + m], [b - m, v1 - m], [a + m, v1 - m]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      sink.face(navy, [f.at(outer[i][0], outer[i][1], w + 0.045), f.at(outer[j][0], outer[j][1], w + 0.045), f.at(inner[j][0], inner[j][1], w + 0.022), f.at(inner[i][0], inner[i][1], w + 0.022)]);
    }
    sink.face(navy, inner.map(([u, v]) => f.at(u, v, w + 0.022)));
  }
  // The grille. Its bars have two collars each, highest in the middle.
  const iron = (u: Pt, v: Pt, t = 0.012) => block(sink, "black", f, u, v, [w + 0.05, w + 0.05 + t * 2]);
  iron([-0.465, -0.445], [6.48, 7.78]); iron([0.445, 0.465], [6.48, 7.78]);
  iron([-0.445, 0.445], [7.76, 7.78]); iron([-0.445, 0.445], [6.48, 6.5]); iron([-0.445, 0.445], [6.625, 6.645]);
  for (let i = -2; i <= 2; i++) {
    const u = i * 0.152, drop = Math.abs(i) * 0.053;
    iron([u - 0.009, u + 0.009], [6.5, 7.76]);
    for (const v of [7.61 - drop, 7.055 - drop]) { iron([u - 0.017, u + 0.017], [v - 0.028, v + 0.028], 0.016); iron([u - 0.023, u + 0.023], [v - 0.009, v + 0.009], 0.019); }
    // Fleur-de-lis: a tall middle leaf, a curl on each side and a tie.
    const petal = (list: readonly Pt[]) => sink.face("black", list.map(([a, b]) => f.at(u + a, 6.555 + b, w + 0.078)), f.out);
    petal([[0, -0.045], [0.014, 0], [0.012, 0.03], [0, 0.055], [-0.012, 0.03], [-0.014, 0]]);
    for (const s of [-1, 1]) petal([[0.008 * s, -0.008], [0.026 * s, 0.024], [0.042 * s, 0.018], [0.044 * s, -0.004], [0.034 * s, -0.002]]);
    petal([[-0.026, -0.016], [0.026, -0.016], [0.026, -0.006], [-0.026, -0.006]]);
  }
  // Lever and deadbolt on the left, hinges on the right.
  for (const [v, r] of [[6.785, 0.034], [6.925, 0.029]]) sink.face("black", Array.from({ length: 10 }, (_, i) => f.at(-0.56 + Math.cos(i * Math.PI / 5) * r, v + Math.sin(i * Math.PI / 5) * r, w + 0.052)), f.out);
  block(sink, "black", f, [-0.57, -0.44], [6.778, 6.795], [w + 0.07, w + 0.09], { back: true });
  for (const v of [6.05, 6.6, 7.15, 7.68]) block(sink, "black", f, [0.6, 0.616], [v, v + 0.1], [w + 0.05, w + 0.075]);

  // Five panes over the door.
  sink.face("glass", [f.at(-0.69, 8.1, -0.02), f.at(0.69, 8.1, -0.02), f.at(0.69, 8.45, -0.02), f.at(-0.69, 8.45, -0.02)]);
  for (let i = 1; i < 5; i++) block(sink, white, f, [-0.673 + i * 0.268, -0.659 + i * 0.268], [8.12, 8.43], [-0.02, 0.005], { top: false, bottom: false });
  sink.quiet = false;
}

/** Six tapering panes in a dark frame, hung in front of the glass over the door. */
function lantern(sink: Sink, f: Frame) {
  const [x, , z] = f.origin, foot = 8.13;
  lit.lamps.push({ x, y: foot + 0.2, z, style: "wall" });
  const rim = (rows: readonly Pt[], finish: Finish) => {
    for (let k = 1; k < rows.length; k++)
      for (let i = 0; i < 6; i++) {
        const p = (j: number, [v, r]: Pt): Vec => { const a = ((j + 0.5) * Math.PI) / 3; return f.at(Math.sin(a) * r, v, Math.cos(a) * r); };
        sink.face(finish, [p(i, rows[k - 1]), p(i + 1, rows[k - 1]), p(i + 1, rows[k]), p(i, rows[k])]);
      }
  };
  sink.quiet = true;
  rim([[foot, 0.02], [foot + 0.04, 0.062], [foot + 0.055, 0.062]], "black");
  sink.tone = [1.27, 1.02, 0.6];
  rim([[foot + 0.055, 0.052], [foot + 0.37, 0.092]], "limestone");
  sink.tone = [1, 1, 1];
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * Math.PI) / 3, p = (v: number, r: number, d: number) => f.at(Math.sin(a) * r + Math.cos(a) * d, v, Math.cos(a) * r - Math.sin(a) * d);
    sink.face("black", [p(foot + 0.05, 0.058, -0.008), p(foot + 0.05, 0.058, 0.008), p(foot + 0.37, 0.099, 0.008), p(foot + 0.37, 0.099, -0.008)], [f.right[0] * Math.sin(a) + f.nx * Math.cos(a), 0, f.right[2] * Math.sin(a) + f.nz * Math.cos(a)]);
  }
  rim([[foot + 0.37, 0.085], [foot + 0.37, 0.115], [foot + 0.41, 0.118], [foot + 0.43, 0.075], [foot + 0.47, 0.045], [foot + 0.52, 0.012]], "black");
  sink.quiet = false;
}

/** `f` faces the street from the brick, in the middle of the door, with its origin at height 0. */
export const kappaDoor = (f: Frame, white: Finish, sash: Finish, stone: Finish): Part => ({ sink, low }) => {
  const on = (u: number, w: number): Pt => [f.at(u, 0, w)[0], f.at(u, 0, w)[2]];
  const sidePath = [on(-SIDE, 0), on(-SIDE, BOX), on(SIDE, BOX), on(SIDE, 0)];
  const porchPath = [on(-FRIEZE, 0), on(-FRIEZE, FRONT), on(FRIEZE, FRONT), on(FRIEZE, 0)];
  if (sink.far) {
    block(sink, white, f, [-SIDE, -0.7], [SILL, 9.18], [0, BOX], { bottom: false });
    block(sink, white, f, [0.7, SIDE], [SILL, 9.18], [0, BOX], { bottom: false });
    block(sink, white, f, [-FRIEZE - 0.2, FRIEZE + 0.2], [BEAM, 9.23], [0, FRONT + 0.2]);
    sink.face(white, [f.at(-FRIEZE - 0.25, 9.23, FRONT), f.at(FRIEZE + 0.25, 9.23, FRONT), f.at(0, 9.8, FRONT)], f.out);
    sink.face(navy, [f.at(-0.7, SILL, 0.02), f.at(0.7, SILL, 0.02), f.at(0.7, 8, 0.02), f.at(-0.7, 8, 0.02)], f.out);
    sink.face(white, [f.at(-0.75, 8, 0.02), f.at(0.75, 8, 0.02), f.at(0.75, BEAM, 0.02), f.at(-0.75, BEAM, 0.02)], f.out);
    return;
  }
  // The shallow box on the brick, open at the door and at the two side lights.
  const face = (u: Pt, v: Pt, w: Pt = [0, BOX], open: Parameters<typeof block>[6] = {}) => block(sink, white, f, u, v, w, { left: false, right: false, top: false, bottom: false, ...open });
  for (const s of [-1, 1]) {
    const at = (a: number, b: number): Pt => (s < 0 ? [-b, -a] : [a, b]);
    const outer = s < 0 ? { left: true } : { right: true }, inner = s < 0 ? { right: true } : { left: true };
    face(at(0.71, 1.11), [SILL, 8.66], [-0.06, BOX], inner);
    face(at(1.47, SIDE), [SILL, 8.66], [0, BOX], outer);
    face(at(1.11, 1.47), [SILL, 6.4]); face(at(1.11, 1.47), [8.47, 8.66]);
    // White casing, five panes and a sunk panel under them.
    const [a, b] = at(1.11, 1.47), t = 0.05;
    for (const [u, v] of [[[a, a + t], [6.4, 8.47]], [[b - t, b], [6.4, 8.47]], [[a + t, b - t], [6.4, 6.4 + t]], [[a + t, b - t], [8.47 - t, 8.47]]] as [Pt, Pt][]) block(sink, sash, f, u, v, [0.08, BOX + 0.012]);
    sink.face("glass", [f.at(a + 0.02, 6.42, 0.1), f.at(b - 0.02, 6.42, 0.1), f.at(b - 0.02, 8.45, 0.1), f.at(a + 0.02, 8.45, 0.1)]);
    sink.quiet = true;
    for (let i = 1; i < 5; i++) block(sink, sash, f, [a + t, b - t], [6.44 + i * 0.394, 6.46 + i * 0.394], [0.1, 0.13], { left: false, right: false });
    // Pilasters: a narrow fluted one at the edge and one behind the column, with plain caps and feet.
    for (const [c, half] of [[1.72, 0.11], [0.92, 0.12]]) {
      const g = f.shift(c * s, 0, BOX);
      block(sink, white, g, [-half, half], [SILL + 0.16, 8.36], [0, 0.03], { top: false, bottom: false });
      for (let i = -2; i <= 2; i++) block(sink, white, g, [i * half * 0.36 - half * 0.1, i * half * 0.36 + half * 0.1], [SILL + 0.26, 8.28], [0.03, 0.042]);
      for (const [v0, v1, d] of [[SILL, SILL + 0.1, 0.03], [SILL + 0.1, SILL + 0.16, 0.015], [8.3, 8.33, 0.012], [8.36, 8.55, 0.01], [8.55, 8.61, 0.035], [8.61, 8.655, 0.05]]) block(sink, white, g, [-half - d, half + d], [v0, v1], [0, 0.03 + d]);
    }
    // Eared moulding over the glass.
    block(sink, white, f, [Math.min(a, b) - 0.03, Math.max(a, b) + 0.03], [8.52, 8.555], [BOX, BOX + 0.03]);
    sink.quiet = false;
  }
  moulding(sink, white, sidePath, sides);
  for (const run of [[-SIDE, -FRIEZE], [FRIEZE, SIDE]]) dentils(sink, white, [on(run[0], BOX), on(run[1], BOX)], [8.875, 8.925], [0.02, 0.05], 0.066);
  // Over the door: the bar, the white frame of the lights and the wall up to the porch ceiling.
  face([-0.71, 0.71], [7.99, 8.075], [-0.06, 0.03], { bottom: true });
  for (const [u, v] of [[[-0.71, -0.66], [8.075, 8.475]], [[0.66, 0.71], [8.075, 8.475]], [[-0.66, 0.66], [8.075, 8.12]], [[-0.66, 0.66], [8.43, 8.475]]] as [Pt, Pt][]) block(sink, sash, f, u, v, [-0.03, 0.02]);
  face([-0.72, 0.72], [8.475, BEAM + 0.06], [-0.06, 0.012], { bottom: true });
  door(sink, f, sash);
  block(sink, stone, f, [-0.72, 0.72], [SILL, FOOT], [-0.06, 0.3], { bottom: false });

  // The little porch on two fluted columns.
  for (const s of [-1, 1]) {
    const g = f.shift(COLUMN.u * s, SILL, COLUMN.out), [x, y, z] = g.origin;
    block(sink, stone, g, [-0.23, 0.23], [0, 0.03], [-0.23, 0.23], { back: true, bottom: false });
    block(sink, white, g, [-0.2, 0.2], [0.03, 0.09], [-0.2, 0.2], { back: true, bottom: false });
    turnedShaft(sink, white, [x, y, z], [[0.09, 0.18], [0.11, 0.19], [0.135, 0.18], [0.14, 0.166], [0.16, 0.16], [0.17, 0.171], [0.19, 0.171], [0.2, 0.152], [0.225, 0.146]], 18);
    fluted(sink, white, g, [[0.22, 0.146], [1.1, 0.144], [2.57, 0.124]]);
    turnedShaft(sink, white, [x, y, z], [[2.57, 0.126], [2.58, 0.136], [2.6, 0.136], [2.61, 0.124]], 18);
    leafCapital(sink, white, g.shift(0, 2.61), 0.124, BEAM - SILL - 2.61, 0.195);
    const r = 0.18;
    low([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]);
  }
  for (const u of [-1.4, 1.4]) { const [x, z] = on(u, 0.1); low([[x - 0.45, z - 0.1], [x + 0.45, z - 0.1], [x + 0.45, z + 0.1], [x - 0.45, z + 0.1]]); }
  moulding(sink, white, porchPath, porch);
  dentils(sink, white, porchPath, [8.965, 9.02], [0.02, 0.055], 0.066);
  sink.face(white, [f.at(-FRIEZE, BEAM + 0.06, 0), f.at(FRIEZE, BEAM + 0.06, 0), f.at(FRIEZE, BEAM + 0.06, FRONT), f.at(-FRIEZE, BEAM + 0.06, FRONT)], [0, -1, 0]);
  block(sink, white, f, [-FRIEZE + 0.03, FRIEZE - 0.03], [BEAM, BEAM + 0.08], [FRONT - 0.26, FRONT - 0.03], { back: true, top: false });
  for (const s of [-1, 1]) block(sink, white, f, s < 0 ? [-FRIEZE + 0.03, -FRIEZE + 0.26] : [FRIEZE - 0.26, FRIEZE - 0.03], [BEAM, BEAM + 0.08], [BOX, FRONT - 0.26], { front: false, top: false });
  raised(sink, stone, f.shift(0, 8.805, FRONT), "1134", 0.115, { out: 0.012, gap: 0.16 });

  // Pediment: a sunk triangle, two sloped mouldings with their own dentils, and a small roof back to the brick.
  const half = FRIEZE + 0.255, foot = 9.225, peak = 9.81, lip = FRONT + 0.255, slope = (peak - foot) / half, thick = 0.15;
  sink.face(white, [f.at(-half + 0.2, foot, FRONT), f.at(half - 0.2, foot, FRONT), f.at(0, peak - thick, FRONT)], f.out);
  for (const s of [-1, 1]) {
    const rake = (d: number, w: number, end: number) => [f.at(half * s, foot - d * end, w), f.at(0, peak - d, w)];
    const strip = (d0: number, w0: number, d1: number, w1: number) => {
      const [a, b] = rake(d0, w0, 0), [c, d] = rake(d1, w1, 0);
      sink.face(white, [a, b, d, c], w0 === w1 ? f.out : [0, d1 > d0 ? 1 : -1, 0]);
    };
    strip(0.055, lip, 0, lip); strip(0.055, lip - 0.03, 0.055, lip); strip(thick - 0.03, lip - 0.05, 0.055, lip - 0.03);
    sink.face(white, [...rake(thick - 0.03, lip - 0.05, 0), ...rake(thick - 0.03, FRONT, 0).reverse()], [0, -1, 0]);
    sink.face(white, [...rake(0, lip, 0), ...rake(0, 0, 0).reverse()], [0, 1, 0]);
    sink.quiet = true;
    for (let u = 0.1; u < half - 0.32; u += 0.075) {
      const v = peak - thick - 0.012 - u * slope;
      block(sink, white, f, [Math.min(u * s, (u + 0.04) * s), Math.max(u * s, (u + 0.04) * s)], [v - 0.055 - 0.02, v], [FRONT, FRONT + 0.04], { top: false });
    }
    sink.quiet = false;
  }
  lantern(sink, f.shift(0, 0, 0.42));
};
