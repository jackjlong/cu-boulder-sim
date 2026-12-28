import { block, blocks, type Finish, type Frame, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { lit } from "../../kit/lit.ts";
import { ruled, stone, stroke, tudor } from "./triDeltaStone.ts";

// The front door, from the straight view of it that shows the number 1025. Its brick courses give the scale.
export const mouth = { half: 0.935, high: 3.02 };
const panel = { half: 0.775, back: -0.2, spring: 2.4, crown: 2.87, top: 2.95 };
const door = { half: 0.59, back: -0.5, spring: 2.36, crown: 2.66, foot: 0.21 };
const black: Finish = "black";
const rowlock = blocks({ high: 0.21, long: 0.07, gap: 0.01, rough: 0, vary: 0.25, joint: [0.5, 0.45, 0.38], mix: [{ color: [0.4, 0.2, 0.14], share: 3 }, { color: [0.14, 0.09, 0.075], share: 1 }, { color: [0.47, 0.32, 0.23], share: 2 }] });

const curve = (half: number, spring: number, crown: number, n = 7): Pt[] => tudor(half, crown - spring, n).map(([u, v]) => [u, v + spring]);

function portal(sink: Sink, f: Frame) {
  // Splayed jambs of large blocks. They carry on above the springing as far as the sunk panel.
  const courses = [0, 0.45, 0.9, 1.24, 1.78, 2.13, door.spring];
  for (const s of [-1, 1]) {
    for (let i = 1; i < courses.length; i++) {
      const [a, b] = [courses[i - 1], courses[i]], k = 0.93 + 0.05 * ((i * 5 + (s > 0 ? 2 : 0)) % 3) / 2;
      sink.tone = [k, k * 0.985, k * 0.96];
      sink.face(stone, [f.at(s * mouth.half, a + 0.006, 0), f.at(s * door.half, a + 0.006, door.back), f.at(s * door.half, b, door.back), f.at(s * mouth.half, b, 0)], [-s * f.right[0] + f.nx, 0, -s * f.right[2] + f.nz]);
      sink.tone = [0.5, 0.47, 0.42];
      sink.face(stone, [f.at(s * mouth.half, a, 0), f.at(s * door.half, a, door.back), f.at(s * door.half, a + 0.006, door.back), f.at(s * mouth.half, a + 0.006, 0)], [-s * f.right[0] + f.nx, 0, -s * f.right[2] + f.nz]);
    }
    sink.tone = [0.95, 0.94, 0.92];
    sink.face(stone, [f.at(s * mouth.half, door.spring, 0), f.at(s * panel.half, door.spring, panel.back), f.at(s * panel.half, panel.top, panel.back), f.at(s * mouth.half, mouth.high, 0)], [-s * f.right[0] + f.nx, 0, -s * f.right[2] + f.nz]);
  }
  sink.face(stone, [f.at(-mouth.half, mouth.high, 0), f.at(mouth.half, mouth.high, 0), f.at(panel.half, panel.top, panel.back), f.at(-panel.half, panel.top, panel.back)], [0, -1, 0]);
  sink.tone = [1, 1, 1];
  // Stone behind the arch and on top of the jambs closes the gaps between the rolls.
  sink.face(stone, [f.at(-1, 2.3, door.back - 0.01), f.at(1, 2.3, door.back - 0.01), f.at(1, mouth.high, door.back - 0.01), f.at(-1, mouth.high, door.back - 0.01)], f.out);
  for (const s of [-1, 1]) sink.face(stone, [f.at(s * mouth.half, door.spring, 0), f.at(s * door.half, door.spring, door.back), f.at(s, door.spring, door.back)], [0, 1, 0]);
  // The sunk panel over the arch.
  const outer = curve(panel.half, panel.spring, panel.crown);
  ruled(sink, stone, outer.map(([u, v]) => f.at(u, v, panel.back)), outer.map(([u]) => f.at(u, panel.top, panel.back)), f.out);
  // The arch steps back to the door in three rolls with hollows between them.
  const orders = [[0, 0], [0, 0.035], [0.12, 0.035], [0.14, -0.03], [0.3, -0.03], [0.32, 0.03], [0.44, 0.03], [0.46, -0.035], [0.72, -0.035], [0.74, 0.025], [0.88, 0.025], [0.9, 0], [1, 0]];
  const inner = curve(door.half, door.spring, door.crown);
  const line = ([t, proud]: number[]): Vec[] => outer.map(([u, v], i) => {
    const [x, y] = inner[i], mid = Math.hypot(u, 0.6);
    return f.at(u + (x - u) * t - (u / mid) * proud, v + (y - v) * t - (0.6 / mid) * proud, panel.back + (door.back - panel.back) * t + Math.max(0, proud) * 0.5);
  });
  orders.forEach((order, i) => {
    if (!i) return;
    const k = orders[i - 1][1] < 0 && order[1] < 0 ? 0.86 : 1;
    sink.tone = [k, k, k];
    ruled(sink, stone, line(orders[i - 1]), line(order), [f.nx * 0.6, -1, f.nz * 0.6]);
  });
  sink.tone = [1, 1, 1];
  // Tracery in the two corners: a large circle with a curl in it, and a small one toward the crown.
  const g = f.shift(0, 0, panel.back);
  sink.quiet = true;
  for (const s of [-1, 1]) {
    const arc = (u: number, v: number, r: number, from: number, to: number, n: number, wide: number) => {
      const p = (i: number): Pt => [s * (u + r * Math.cos(from + ((to - from) * i) / n)), v + r * Math.sin(from + ((to - from) * i) / n)];
      for (let i = 0; i < n; i++) stroke(sink, g, p(i), p(i + 1), wide, stone, 0.03);
    };
    arc(0.585, 2.79, 0.115, 0, 2 * Math.PI, 16, 0.02);
    arc(0.585, 2.8475, 0.0575, -Math.PI / 2, Math.PI / 2, 7, 0.018);
    arc(0.585, 2.7325, 0.0575, Math.PI / 2, 1.5 * Math.PI, 7, 0.018);
    arc(0.405, 2.875, 0.055, 0.2, 1.5 * Math.PI, 8, 0.016);
    stroke(sink, g, [s * 0.74, 2.5], [s * 0.74, 2.92], 0.02, stone, 0.03);
    stroke(sink, g, [s * 0.05, 2.925], [s * 0.74, 2.925], 0.02, stone, 0.03);
  }
  sink.quiet = false;
  // Stones that bond the jambs with the brick, long and short.
  for (const s of [-1, 1]) {
    for (const [i, [a, b, reach]] of [[0, 0.53, 1.03], [0.53, 0.87, 1.38], [0.87, 1.29, 1.12], [1.29, 1.45, 1.08], [1.45, 1.855, 1.01], [1.855, 2.19, 1.12], [2.19, 2.65, 1.34], [2.65, 3.24, 1.07]].entries()) {
      const k = 0.95 + 0.05 * ((i * 3) % 2);
      sink.tone = [k, k, k];
      block(sink, stone, f, s < 0 ? [-reach, -mouth.half] : [mouth.half, reach], [a + 0.006, b], [0, 0.014]);
    }
    sink.tone = [1, 1, 1];
  }
  block(sink, stone, f, [-1.07, 1.07], [mouth.high, 3.24], [0, 0.014], { left: false, right: false });
}

/** Square hood mould, whose ends turn round small diamond bosses. */
function hood(sink: Sink, f: Frame) {
  for (const [r, wide, out] of [[1.07, 0.05, 0.13], [1.02, 0.065, 0.075], [0.955, 0.05, 0.1]]) {
    const top = 3.24 - (1.07 - r);
    block(sink, stone, f, [-r, r], [top - wide, top], [0.01, out]);
    for (const s of [-1, 1]) {
      block(sink, stone, f, s < 0 ? [-r, -r + wide] : [r - wide, r], [2.6, top - wide], [0.01, out], { top: false });
      // The mould turns out below, round the diamond.
      const near = r - wide / 2, d = 1.07 - r, corner: Pt = [s * near, 2.62], low: Pt = [s * (1.14 - 0.02 * (d / 0.05)), 2.205 + d * 1.3], far: Pt = [s * (1.335 - d), 2.41];
      stroke(sink, f, corner, [s * (near - 0.0), 2.4 + d * 0.2], wide, stone, out, 0.01);
      stroke(sink, f, [s * (near - 0.0), 2.41 + d * 0.2], low, wide, stone, out, 0.01);
      stroke(sink, f, low, far, wide, stone, out, 0.01);
    }
  }
  for (const s of [-1, 1]) {
    const u = s * 1.165, v = 2.46;
    for (const [r, out] of [[0.115, 0.07], [0.072, 0.1]]) {
      const ring: Pt[] = [[u - r, v], [u, v - r], [u + r, v], [u, v + r]];
      sink.face(stone, ring.map(([x, y]) => f.at(x, y, out)), f.out);
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % 4], mid = f.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0), c = f.at(u, v, 0);
        sink.face(stone, [f.at(...p, 0), f.at(...q, 0), f.at(...q, out), f.at(...p, out)], [mid[0] - c[0], mid[1] - c[1], mid[2] - c[2]]);
      });
    }
    sink.tone = [0.45, 0.42, 0.38];
    block(sink, stone, f, [u - 0.022, u + 0.022], [v - 0.022, v + 0.022], [0.1, 0.103]);
    sink.tone = [1, 1, 1];
  }
}

function leaf(sink: Sink, wall: Frame) {
  const f = wall.shift(0, 0, door.back);
  // A brick sill course stands under the door.
  block(sink, rowlock, f, [-door.half, door.half], [0, door.foot], [0, 0.09]);
  const arch = curve(door.half, door.spring, door.crown);
  sink.face(black, [f.at(-door.half, door.foot, 0), f.at(door.half, door.foot, 0), ...[...arch].reverse().map(([u, v]) => f.at(u, v, 0))], f.out);
  // Frame round the leaf, and the leaf itself a little in front of the fixed panel in the arch.
  for (const s of [-1, 1]) block(sink, black, f, s < 0 ? [-door.half, -0.55] : [0.55, door.half], [door.foot, door.spring], [0, 0.07]);
  block(sink, black, f, [-0.55, 0.55], [door.foot, 2.375], [0, 0.03]);
  const d = f.shift(-0.01, 0, 0.03);
  const strip = (a: Pt, b: Pt, wide = 0.022, out = 0.016) => stroke(sink, d, a, b, wide, black, out);
  sink.quiet = true;
  stroke(sink, f, [-0.17, 2.41], [0, 2.47], 0.018, black, 0.035);
  stroke(sink, f, [0, 2.47], [0.17, 2.41], 0.018, black, 0.035);
  stroke(sink, f, [-0.2, 2.405], [0.2, 2.405], 0.018, black, 0.035);
  const [l, r] = [-0.355, 0.355], ribs = [-0.122, 0.122];
  strip([l, 0.54], [l, 1.17]); strip([r, 0.54], [r, 1.17]);
  strip([l, 1.17], [l, 2.25]); strip([r, 1.17], [r, 2.25]);
  strip([l, 2.25], [l + 0.075, 2.32]); strip([r, 2.25], [r - 0.075, 2.32]); strip([l + 0.075, 2.32], [r - 0.075, 2.32]);
  for (const v of [0.54, 1.04, 1.17, 1.485, 2.115]) strip([l, v], [r, v]);
  for (const u of ribs) { strip([u, 0.54], [u, 1.04]); strip([u, 1.17], [u, 2.32]); }
  // Leaded diamonds left and right.
  for (const [a, b] of [[l + 0.015, ribs[0] - 0.015], [ribs[1] + 0.015, r - 0.015]]) {
    sink.face("glass", [d.at(a, 1.5, 0.004), d.at(b, 1.5, 0.004), d.at(b, 2.1, 0.004), d.at(a, 2.1, 0.004)], d.out);
    const w = b - a, h = 0.6 / 4;
    for (let i = 0; i < 4; i++) for (const [p, q] of [[[a, 0], [a + w / 2, h / 2]], [[a + w / 2, h / 2], [b, h]], [[a, h], [a + w / 2, h / 2]], [[a + w / 2, h / 2], [b, 0]]] as [Pt, Pt][]) {
      const y = 1.5 + i * h;
      stroke(sink, d, [p[0], p[1] + y], [q[0], q[1] + y], 0.008, "steel", 0.008);
    }
  }
  // The middle light holds three coloured triangles, one above the other.
  sink.face("glass", [d.at(ribs[0] + 0.012, 1.5, 0.004), d.at(ribs[1] - 0.012, 1.5, 0.004), d.at(ribs[1] - 0.012, 2.1, 0.004), d.at(ribs[0] + 0.012, 2.1, 0.004)], d.out);
  for (const [i, tone] of ([[0.05, 0.13, 0.36], [0.95, 0.78, 0.09], [1.25, 1.28, 1.3]] as Vec[]).entries()) {
    const y = 1.5 + i * 0.2;
    sink.tone = tone;
    sink.face("whitePaint", [d.at(-0.1, y + 0.004, 0.007), d.at(0.1, y + 0.004, 0.007), d.at(0, y + 0.197, 0.007)], d.out);
    sink.tone = [1, 1, 1];
  }
  // Mail slot, knob and lock.
  block(sink, black, d, [-0.13, 0.13], [1.065, 1.145], [0, 0.02]);
  block(sink, "steel", d, [0.43, 0.49], [1.2, 1.26], [0, 0.055]);
  sink.tone = [1.1, 0.75, 0.35];
  block(sink, "steel", d, [0.445, 0.485], [1.0, 1.04], [0, 0.025]);
  sink.tone = [1, 1, 1];
  sink.quiet = false;
}

/** Three black letters on a pale stone, the house number, the lantern and two small floodlights. */
function sign(sink: Sink, f: Frame) {
  block(sink, stone, f, [-0.52, 0.5], [3.755, 4.085], [0, 0.012]);
  for (const u of [-0.335, -0.01, 0.315]) {
    const g = f.shift(u, 3.79, 0.012), tri = (half: number, low: number, high: number): Pt[] => [[-half, low], [half, low], [0, high]];
    const big = tri(0.15, 0, 0.26), hole = tri(0.058, 0.05, 0.15);
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      sink.face(black, [g.at(...big[i], 0.03), g.at(...big[j], 0.03), g.at(...hole[j], 0.03), g.at(...hole[i], 0.03)], g.out);
      const mid = g.at((big[i][0] + big[j][0]) / 2, (big[i][1] + big[j][1]) / 2 - 0.09, 0), c = g.at(0, 0, 0);
      sink.face(black, [g.at(...big[i], 0), g.at(...big[j], 0), g.at(...big[j], 0.03), g.at(...big[i], 0.03)], [mid[0] - c[0], mid[1] - c[1], mid[2] - c[2]]);
    }
  }
  const digit = (u: number, ...lines: Pt[][]) => lines.forEach((line) => line.slice(1).forEach((p, i) => stroke(sink, f, [u + line[i][0], 3.6 + line[i][1]], [u + p[0], 3.6 + p[1]], 0.043, black, 0.022)));
  const round = (cu: number, cv: number, a: number, b: number, from: number, to: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => {
    const t = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cu + a * Math.cos(t), cv + b * Math.sin(t)];
  });
  digit(-0.29, [[-0.035, 0.11], [0.005, 0.135], [0.005, 0.015]], [[-0.04, 0.012], [0.05, 0.012]]);
  digit(-0.1, round(0, 0.075, 0.04, 0.06, 0, 360, 12));
  digit(0.085, [...round(0, 0.1, 0.04, 0.035, 170, -40, 7), [-0.04, 0.018], [0.048, 0.018]]);
  digit(0.27, [[0.045, 0.135], [-0.03, 0.135], [-0.036, 0.08], ...round(-0.002, 0.052, 0.042, 0.04, 100, -150, 8)]);

  // The lantern hangs from the wall on a short arm and tapers toward its foot.
  const g = f.shift(0.02, 3.06, 0.22), ring = (r: number, y: number): Vec[] => [[-r, r], [r, r], [r, -r], [-r, -r]].map(([u, w]) => g.at(u, y, w));
  block(sink, black, f, [-0.04, 0.08], [3.32, 3.48], [0, 0.02]);
  block(sink, black, f, [0.005, 0.035], [3.385, 3.41], [0, 0.22]);
  block(sink, black, g, [-0.075, 0.075], [-0.01, 0.015], [-0.075, 0.075], { back: true });
  const [low, high] = [ring(0.07, 0.015), ring(0.13, 0.3)], roof = [ring(0.15, 0.3), ring(0.055, 0.39)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, side = [low[i], low[j], high[j], high[i]], m = side.reduce((a, p) => [a[0] + p[0] / 4, a[1], a[2] + p[2] / 4] as Vec, [0, 0, 0] as Vec), out: Vec = [m[0] - g.origin[0], 0, m[2] - g.origin[2]];
    sink.face("glass", side, out);
    sink.face(black, [roof[0][i], roof[0][j], roof[1][j], roof[1][i]], [out[0], 1, out[2]]);
    // Corner bars.
    const p = low[i], q = high[i], t = 0.011;
    for (const [dx, dz] of [[t, 0], [0, t]]) for (const s of [-1, 1]) sink.face(black, [[p[0] - dx, p[1], p[2] - dz], [p[0] + dx, p[1], p[2] + dz], [q[0] + dx, q[1], q[2] + dz], [q[0] - dx, q[1], q[2] - dz]], [s * dz, 0, s * dx]);
  }
  sink.face(black, roof[0], [0, -1, 0]);
  block(sink, black, g, [-0.055, 0.055], [0.39, 0.42], [-0.055, 0.055], { back: true });
  block(sink, black, g, [-0.018, 0.018], [0.42, 0.5], [-0.018, 0.018], { back: true });
  block(sink, stone, g, [-0.02, 0.02], [0.03, 0.17], [-0.02, 0.02], { back: true });
  const [x, y, z] = g.at(0, 0.15, 0.08);
  lit.lamps.push({ x, y, z, style: "wall" });
  for (const s of [-1, 1]) {
    block(sink, black, f, [s * 0.84 - 0.012, s * 0.84 + 0.012], [3.3, 3.36], [0, 0.1]);
    block(sink, black, f.shift(s * 0.87, 3.37, 0.1).turned(-s * 25), [-0.03, 0.03], [-0.035, 0.035], [-0.07, 0.07], { back: true });
  }
}

/** The whole doorway. `f` stands at the foot of the wall, in the middle of the door, at the height of the landing. */
export function entry(sink: Sink, f: Frame) {
  if (sink.far) {
    // One plain frame round the dark opening.
    for (const s of [-1, 1]) sink.face(stone, [f.at(s * 1.12, 0, 0.02), f.at(s * 0.68, 0, 0.02), f.at(s * 0.68, 2.4, 0.02), f.at(s * 1.12, 2.4, 0.02)], f.out);
    sink.face(stone, [f.at(-1.12, 2.4, 0.02), f.at(1.12, 2.4, 0.02), f.at(1.07, 3.24, 0.02), f.at(-1.07, 3.24, 0.02)], f.out);
    return;
  }
  portal(sink, f);
  hood(sink, f);
  leaf(sink, f);
  sign(sink, f);
}
