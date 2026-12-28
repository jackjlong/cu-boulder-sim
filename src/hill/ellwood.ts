import { asphaltShingles, block, facing, paintedRail, paintedWood, railing, turnedShaft, type Finish, type Part, type Pt } from "../kit/index.ts";
import { brick, creamBrick, plain } from "./kit.ts";

// Ellwood Building, 1211–15 13th. Origin is the centre of the arch at plaza height.
// Facing east, positive u leads north to Half Fast. The 2020 scan puts the
// landing at 9.02–9.05 and the sidewalk below its steps at 8.1.
export const deck = 9.04;
const f = facing(-474.8, deck, -34.45, 90);
const plan = (u: number, w: number): Pt => [-474.8 + w, -34.45 - u];
const box = (l: number, r: number, a: number, b: number) => [plan(l, a), plan(r, a), plan(r, b), plan(l, b)];
const brickPaving = brick([0.35, 0.17, 0.106]);
const coal = paintedRail(0x302d2a);
const fabric = [plain([0.025, 0.14, 0.55]), plain([0.68, 0.48, 0.25])];
export const shingles = asphaltShingles(0x716760);
const timber = paintedWood(0x524035);
const ivory = paintedWood(0xe8e1c8);
const blue = paintedWood(0x315979);

// The rise is spread over six bowed risers. The solid landing, the walking
// slope and the individual treads share the same curved edge.
export const plaza: Part = (site) => {
  const { sink, step, low } = site;
  const edge = (u: number, i: number) => 4.35 + i * 0.35 - 0.054 * u * u;
  step(box(-1.32, 1.32, -2.05, 0), () => deck, () => deck);
  const rise = 0.16, side = 2.04;
  // Apron between the bottom riser and the existing sidewalk. Follow the
  // crossfall with small panels to keep the corners at grade.
  for (let i = 0; i < 10; i++) {
    const u = -side + i * side / 5, v = u + side / 5;
    const under = (a: number, w: number) => f.at(a, site.ground(...plan(a, w)) - deck + 0.022, w);
    for (let j = 0; j < 3; j++) {
      const w = 5.7 + j * 0.81;
      sink.face("concrete", [under(u, w), under(v, w), under(v, w + 0.8), under(u, w + 0.8)], [0, 1, 0]);
    }
  }
  const level = (x: number, z: number) => Math.max(0, Math.min(6, (x + 474.8 - edge(-34.45 - z, 0)) / 0.35));
  step(box(-side, side, -0.1, 6.45), (x, z) => deck - level(x, z) * rise,
    (x, z) => deck - Math.ceil(level(x, z)) * rise);
  for (let i = 0; i < 6; i++) {
    const y = -rise * i;
    for (let j = 0; j < 16; j++) {
      const u = side * (j / 8 - 1), v = u + side / 8;
      const a = f.at(u, y, edge(u, i)), b = f.at(v, y, edge(v, i));
      sink.face(brickPaving, [a, b, f.at(v, y, i ? edge(v, i - 1) : 0), f.at(u, y, i ? edge(u, i - 1) : 0)], [0, 1, 0]);
      sink.face(brickPaving, [a, b, f.at(v, y - rise - 0.02, edge(v, i)), f.at(u, y - rise - 0.02, edge(u, i))], f.out);
      if (!sink.far) sink.face("buff", [a, b, f.at(v, y - 0.028, edge(v, i) + 0.018), f.at(u, y - 0.028, edge(u, i) + 0.018)], f.out);
    }
  }
  if (!sink.far) {
    for (const w of [4.05, 5.12, 6.19])
      block(sink, coal, f, [-0.025, 0.025], [-1, 0.95 - (w - 4.05) * 0.43], [w - 0.025, w + 0.025], { back: true });
    for (const sign of [-1, 1]) {
      const u = sign * 0.026;
      sink.face(coal, [f.at(u, 0.94, 3.94), f.at(u, -0.08, 6.32), f.at(u, 0, 6.32), f.at(u, 1.02, 3.94)], [0, 0, -sign]);
    }
    sink.face(coal, [f.at(-0.026, 1.02, 3.94), f.at(0.026, 1.02, 3.94), f.at(0.026, 0, 6.32), f.at(-0.026, 0, 6.32)], [0, 1, 0]);
  }
  low(box(-0.04, 0.04, 3.96, 6.33));
  for (const sign of [-1, 1]) {
    const outside = sign > 0 ? 8.12 : 7.08;
    const span = (a: number, b: number): [number, number] => sign > 0 ? [a, b] : [-b, -a];
    const range = span(side, outside);
    block(sink, "limestone", f, span(side, outside), [0, 0.055], [6.06, 6.47], { back: true });
    block(sink, creamBrick, f, range, [-1.8, -0.085], [0, 6.39], { bottom: false });
    block(sink, brickPaving, f, range, [-0.085, 0], [0, 6.39]);
    step(box(...range, 0, 6.39), () => deck, () => deck);
    low(box(...range, 6.21, 6.45));
    low(box(...span(outside - 0.08, outside + 0.08), 0, 6.33));
    railing({ path: [[-474.8, deck, -34.45 - sign * outside], [-468.47, deck, -34.45 - sign * outside], [-468.47, deck, -34.45 - sign * side]], finish: coal, gap: 0.112, stops: false })(site);
    for (const [u, w, size] of [[side + 0.18, 6.32, 0.72], [outside - 0.12, 6.32, 0.64], [outside - 0.12, 2.3, 0.44]]) {
      for (const [lo, hi, lip, finish] of [[-1.7, 1.24, 0, creamBrick], [1.24, 1.35, 0.065, "limestone"], [1.35, 1.39, 0.025, "buff"]] as const) {
        const r = size / 2 + lip;
        block(sink, finish, f, span(u - r, u + r), [lo, hi], [w - r, w + r], { back: true, bottom: false });
      }
      low(box(...span(u - size / 2, u + size / 2), w - size / 2, w + size / 2));
    }
  }
};

// Thin metal café furniture with two sizes of eight-panel umbrella.
export const tables: Part = ({ sink, low }) => {
  for (const [u, w, radius, color] of [[3.58, 4.53, 1.38, 0], [6.56, 4.41, 1.37, 1], [5.22, 2.05, 1.15, 0]]) {
    low(box(u - 0.89, u + 0.89, w - 0.63, w + 0.63));
    const origin = f.at(u, 0, w);
    turnedShaft(sink, coal, origin, [[0, 0.33], [0.06, 0.33], [0.1, 0.06], [0.73, 0.06], [0.73, 0.52], [0.78, 0.52], [0.78, 0.026], [2.83, 0.026]], 12);
    const rim = (i: number, y: number) => f.at(u + radius * Math.cos(i * Math.PI / 4), y, w + radius * Math.sin(i * Math.PI / 4));
    for (let i = 0; i < 8; i++) {
      const a = rim(i, 2.22), b = rim(i + 1, 2.22), peak = f.at(u, 2.85, w);
      sink.face(fabric[color], [a, b, peak], [0, 1, 0]);
      sink.face(fabric[color], [a, b, peak], [0, -1, 0]);
      sink.face(fabric[color], [a, b, rim(i + 1, 2.15), rim(i, 2.15)], [a[0] - origin[0], 0, a[2] - origin[2]]);
    }
    if (sink.far) continue;
    for (const s of [-1, 1]) {
      const mid = u + s * 0.76;
      block(sink, coal, f, [mid - 0.22, mid + 0.22], [0.41, 0.45], [w - 0.22, w + 0.22], { back: true });
      for (const du of [-0.19, 0.19]) for (const dw of [-0.19, 0.19])
        block(sink, coal, f, [mid + du - 0.015, mid + du + 0.015], [0, du * s > 0 ? 0.84 : 0.41], [w + dw - 0.015, w + dw + 0.015], { back: true });
      for (const y of [0.63, 0.78]) block(sink, coal, f, [mid + s * 0.19 - 0.014, mid + s * 0.19 + 0.014], [y, y + 0.06], [w - 0.21, w + 0.21], { back: true });
    }
  }
};

// The broad eyebrow and fanlight sit just clear of the clipped east pitch.
// Heights here are relative to the plaza, the roof equation uses scene metres.
export const roofDetails: Part = ({ sink }) => {
  const plane = (w: number) => 17.32 - deck - (w + 0.2) * Math.tan(34 * Math.PI / 180);
  const dormer = -4.38, foot = plane(dormer) - 0.08;
  const at = (u: number, w: number, y = 0) => f.at(u, foot + 1.29 - Math.abs(u) * 0.39 + y, w);
  for (const s of [-1, 1]) {
    const end = 3.48 * s;
    sink.face("boarding", [at(0, dormer + 0.58, -0.075), at(end, dormer + 0.58, -0.075), at(end, dormer - 0.2, -0.075), at(0, dormer - 0.2, -0.075)], [0, -1, 0]);
    sink.face(shingles, [at(0, dormer + 0.58), at(end, dormer + 0.58), at(end, dormer - 2.1), at(0, dormer - 2.1)], [0, 1, 0]);
    sink.face("wood", [at(0, dormer + 0.58), at(end, dormer + 0.58), at(end, dormer + 0.58, -0.12), at(0, dormer + 0.58, -0.12)], f.out);
    for (let i = 0; i < 6; i++) {
      const u = s * (0.23 + 0.56 * i), h = foot + 1.26 - Math.abs(u) * 0.39;
      block(sink, "boarding", f, [u - 0.064, u + 0.064], [h - 0.16, h], [dormer, dormer + 0.5], { back: true });
    }
  }
  // A continuous backing closes the gap between the timber gable and the roof.
  sink.face(timber, [at(-3.48, dormer), at(0, dormer), at(3.48, dormer)], f.out);
  const arc = (i: number, r: number) => f.at(1.32 * r * Math.cos(i * Math.PI / 24), foot + 0.72 * r * Math.sin(i * Math.PI / 24), dormer + 0.045);
  for (let i = 0; i < 24; i++) {
    sink.face("glass", [arc(i, 1), arc(i + 1, 1), arc(0, 0)], f.out);
    sink.face(ivory, [arc(i, 1), arc(i + 1, 1), arc(i + 1, 1.1), arc(i, 1.1)], f.out);
  }
  for (const u of [-0.68, 0, 0.68]) block(sink, timber, f, [u - 0.03, u + 0.03], [foot, foot + (u ? 0.62 : 0.72)], [dormer + 0.05, dormer + 0.1]);
  for (const [mid, w] of [[-1.63, -0.95], [1.63, -0.95], [0, -3.27]]) {
    const panel = (finish: Finish, r: number, offset: number) => {
      const corner = (i: number, j: number) => f.at(mid + i * r, plane(w + j * r) + offset, w + j * r);
      sink.face(finish, [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], [0, 1, 0]);
    };
    panel("metal", 0.51, 0.075);
    panel("glassOffice", 0.44, 0.092);
  }
};

export const trim: Part = ({ sink }) => {
  // Low hipped canopy over the shops, with a second shed over the bay.
  for (const [half, depth, y, inset] of [[7.36, 1.32, 3.89, 1.12], [4.33, 1.63, 7.66, 0.22]]) {
    block(sink, ivory, f, [-half, half], [y - 0.19, y - 0.07], [-0.07, depth]);
    block(sink, timber, f, [-half, half], [y - 0.07, y], [-0.07, depth + 0.07]);
    const a = (s: number) => f.at(s * half, y, depth + 0.07);
    const b = (s: number) => f.at(s * (half - inset), y + 0.54, -0.13);
    sink.face(shingles, [a(-1), a(1), b(1), b(-1)], [0, 1, 0]);
    for (const s of [-1, 1]) sink.face(shingles, [a(s), b(s), f.at(s * half, y, -0.13)], [0, 1, 0]);
  }
  block(sink, "limestone", f, [-0.15, 0.15], [3.19, 3.58], [0.02, 0.15]);
  block(sink, ivory, f, [-4.1, 4.1], [4.58, 4.67], [0.94, 1.15]);
  for (let i = -5; i <= 5; i++)
    block(sink, ivory, f, [0.78 * i - 0.08, 0.78 * i + 0.08], [7.26, 7.49], [0.87, 1.57], { back: true });
  for (const s of [-1, 1]) {
    // Projecting sills and transoms to the paired sashes.
    for (const u of [s * 5.22, s * 6.82])
      block(sink, ivory, f, [u - 0.55, u + 0.55], [6.64, 6.69], [-0.13, 0.012]);
    const mid = s * 3.93;
    block(sink, coal, f, [mid - 2.34, mid + 2.34], [2.7, 3.66], [-0.07, 0.164]);
    block(sink, "limestone", f, [s * 6.03 - 1.5, s * 6.03 + 1.5], [4.64, 4.8], [-0.06, 0.16]);
    for (const u of [s * 4.22, s * 7.76])
      block(sink, "metal", f, [u - 0.063, u + 0.063], [4, 7.68], [0, 0.16]);
    for (const u of [s * 1.07, s * 3.01])
      block(sink, blue, f, [u - 0.81, u + 0.81], [3.85, 3.97], [0.94, 1.015]);
  }
};
