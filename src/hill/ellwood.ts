import { asphaltShingles, beside, block, facing, open, paintedRail, paintedWood, punched, railing, row, turnedShaft, type Finish, type Frame, type Sink, type Mass, type Part, type Pt } from "../kit/index.ts";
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
const timber = paintedWood(0x504740);
const ivory = paintedWood(0xe8e1c8);
const blue = paintedWood(0x315979);
const eastPitch = (w: number) => 17.32 - deck - (w + 0.2) * Math.tan(34 * Math.PI / 180);

// The rise is spread over six bowed risers. The solid landing, the walking
// slope and the individual treads share the same curved edge.
export const plaza: Part = (site) => {
  const { sink, step, low } = site;
  const edge = (u: number, i: number) => 4.35 + i * 0.35 - 0.054 * u * u;
  step(box(-1.32, 1.32, -2.05, 0), () => deck, () => deck);
  const rise = 0.16, side = 2.04;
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
  // Three pipe rails. The side rails return into the piers at the street
  // and stand on the landing at the top. Keep both stair lanes walkable.
  for (const u of [-1.81, 0, 1.81]) {
    low(box(u - 0.04, u + 0.04, 3.96, 6.33));
    if (sink.far) continue;
    const height = (w: number) => 0.97 - (w - 3.97) * 0.43;
    const at = (w: number, h: number, d: number) => f.at(u + d, height(w) + h, w);
    for (const t of [-0.024, 0.024]) {
      sink.face(coal, [at(3.97, -0.024, t), at(6.31, -0.024, t), at(6.31, 0.024, t), at(3.97, 0.024, t)], [0, 0, -Math.sign(t)]);
      sink.face(coal, [at(3.97, t, -0.024), at(6.31, t, -0.024), at(6.31, t, 0.024), at(3.97, t, 0.024)], [0, Math.sign(t), 0]);
    }
    for (const w of u ? [3.97] : [3.97, 5.12, 6.31])
      block(sink, coal, f, [u - 0.024, u + 0.024], [-1, height(w) + 0.02], [w - 0.024, w + 0.024], { back: true });
    if (u) block(sink, coal, f, [u * 1.06 - 0.13, u * 1.06 + 0.13], [-0.06, -0.012], [6.29, 6.34], { back: true });
  }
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
      if (!sink.far) {
        // A low pitched cap and a collar on each painted masonry post.
        const post = f.shift(sign * u, 0, w), r = size / 2 + 0.025;
        block(sink, creamBrick, post, [-r, r], [1, 1.09], [-r, r], { back: true });
        for (const turn of [0, 90, 180, 270]) {
          const side = post.turned(turn);
          sink.face("limestone", [side.at(-r, 1.39, r), side.at(r, 1.39, r), side.at(0, 1.5)], [0, 1, 0]);
        }
      }
      low(box(...span(u - size / 2, u + size / 2), w - size / 2, w + size / 2));
    }
  }
};

export function umbrella(sink: Sink, table: Frame, radius: number, cloth: Finish) {
  turnedShaft(sink, "steel", table.origin, [[0.748, 0.055], [0.8, 0.022], [2.73, 0.022]], 8, true);
  const rim = (i: number, y: number) => table.at(radius * Math.cos(i * Math.PI / 4), y, radius * Math.sin(i * Math.PI / 4));
  for (let i = 0; i < 8; i++) {
    const a = rim(i, 2.12), b = rim(i + 1, 2.12), peak = table.at(0, 2.7);
    sink.face(cloth, [a, b, peak], [0, 1, 0]);
    sink.face(cloth, [a, b, peak], [0, -1, 0]);
    sink.face(cloth, [a, b, rim(i + 1, 2.05), rim(i, 2.05)], [a[0] - table.origin[0], 0, a[2] - table.origin[2]]);
    if (sink.far) continue;
    const rib = table.turned(90 - i * 45);
    for (const t of [-0.012, 0.012])
      sink.face(coal, [rib.at(t, 2.67), rib.at(t, 2.71), rib.at(t, 2.13, radius), rib.at(t, 2.09, radius)], [rib.right[0] * t, 0, rib.right[2] * t]);
    sink.face(coal, [rib.at(-0.012, 2.67), rib.at(0.012, 2.67), rib.at(0.012, 2.09, radius), rib.at(-0.012, 2.09, radius)], [0, -1, 0]);
  }
  if (sink.far) return;
  turnedShaft(sink, coal, table.origin, [[2.36, 0.025], [2.38, 0.068], [2.45, 0.068], [2.46, 0.025]], 8);
}

// The tables have square tops over round umbrella weights. The outer
// pair of chairs leaves the aisle along the storefront clear.
export const tables: Part = ({ sink, low }) => {
  for (const [u, w, radius, color] of [[3.58, 4.53, 1.38, 0], [6.56, 4.41, 1.37, 1], [5.22, 2.05, 1.15, 0]]) {
    low(box(u - 0.95, u + 0.95, w - 0.49, w + 0.49));
    const table = f.shift(u, 0, w);
    turnedShaft(sink, coal, table.origin, [[0, 0.29], [0.048, 0.29], [0.085, 0.07], [0.17, 0.05], [0.7, 0.04], [0.74, 0.18]], 12);
    block(sink, coal, table, [-0.48, 0.48], [0.73, 0.77], [-0.48, 0.48], { back: true });
    block(sink, "glassOffice", table, [-0.457, 0.457], [0.77, 0.776], [-0.457, 0.457]);
    umbrella(sink, table, radius, fabric[color]);
    if (sink.far) continue;
    for (const s of [-1, 1]) {
      const chair = table.shift(s * 0.71).turned(-s * 90);
      block(sink, coal, chair, [-0.21, 0.21], [0.414, 0.445], [-0.2, 0.2], { back: true });
      for (const x of [-0.18, 0.18]) for (const z of [-0.17, 0.17])
        turnedShaft(sink, coal, chair.at(x, 0, z), [[0, 0.018], [0.035, 0.012], [0.42, 0.012]], 6);
      // Wrap the wire back around the seat in a shallow arc.
      for (let j = -4; j <= 4; j++) {
        const angle = j * 16;
        const wire = chair.shift(0, 0, -0.05).turned(angle);
        turnedShaft(sink, coal, wire.at(0, 0, 0.214), [[0.428, 0.008], [0.858, 0.008]], 5);
        if (j < 4) block(sink, coal, wire.turned(8), [-0.036, 0.036], [0.84, 0.865], [0.199, 0.224], { back: true });
      }
    }
  }
};

// The broad eyebrow and fanlight sit just clear of the clipped east pitch.
// Heights here are relative to the plaza, the roof equation uses scene metres.
export const roofDetails: Part = ({ sink }) => {
  // The rafter ends stop inside the hip. Extending the last full rafter
  // through the change of pitch would push its heel above the shingles.
  if (!sink.far) for (const sign of [-1, 1]) for (let i = 0; i < 7; i++) {
    const mid = sign * (4.58 + 0.63 * i);
    const end = (s: number, w: number, h: number) => f.at(mid + s * 0.058, eastPitch(w) - h, w);
    for (const s of [-1, 1])
      sink.face("boarding", [end(s, 0, 0.1), end(s, 0.69, 0.1), end(s, 0.69, 0.28), end(s, 0, 0.28)], [0, 0, -s]);
    sink.face("boarding", [end(-1, 0.69, 0.1), end(1, 0.69, 0.1), end(1, 0.69, 0.28), end(-1, 0.69, 0.28)], f.out);
    sink.face("boarding", [end(-1, 0, 0.28), end(1, 0, 0.28), end(1, 0.69, 0.28), end(-1, 0.69, 0.28)], [0, -1, 0]);
  }
  const dormer = -4.38, foot = eastPitch(dormer) - 0.08;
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
      const corner = (i: number, j: number) => f.at(mid + i * r, eastPitch(w + j * r) + offset, w + j * r);
      sink.face(finish, [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], [0, 1, 0]);
    };
    panel("metal", 0.51, 0.075);
    panel("glassOffice", 0.44, 0.092);
  }
};

// A shallow enclosed balcony. The sashes are cut into its walls, inside
// the three timber arches. Depths and mouldings are estimates from 13th.
const lights = [-3.03, -2.21, -0.92, 0, 0.92, 2.21, 3.03];
export const balcony: Mass = {
  name: "Ellwood balcony", outline: box(-3.75, 3.75, -0.08, 0.84),
  foot: deck + 3.92, walls: ivory, soffit: ivory, far: true,
  roof: open(deck + 7.34),
  faces: [{ on: "e", rows: [
    row(deck + 5.21, beside(...lights.map(u => plan(u, 0.84))),
      punched({ w: 0.71, h: 1.22, deep: 0.11, sill: null,
        surround: { wide: 0.042, out: 0.021, finish: timber },
        fill: { kind: "sash", finish: "whitePaint", frame: 0.05, hung: true } })),
  ] }],
};

const balconyTrim: Part = ({ sink }) => {
  block(sink, ivory, f, [-3.8, 3.8], [7.34, 7.45], [-0.08, 1.03]);
  block(sink, ivory, f, [-3.85, 3.85], [3.94, 4.32], [0.83, 0.98]);
  for (const [mid, half] of [[-2.62, 1.01], [0, 1.47], [2.62, 1.01]]) {
    block(sink, blue, f, [mid - half + 0.16, mid + half - 0.16], [4.48, 4.95], [0.84, 0.86]);
    const arc = (i: number, w: number) => {
      const t = Math.PI * i / 16;
      return f.at(mid - half * Math.cos(t), 6.49 + 0.52 * Math.sin(t), w);
    };
    for (let i = 0; i < 16; i++) {
      const a = arc(i, 1.04), b = arc(i + 1, 1.04);
      sink.face(timber, [a, b, [b[0], deck + 7.36, b[2]], [a[0], deck + 7.36, a[2]]], f.out);
      sink.face(timber, [a, b, arc(i + 1, 0.83), arc(i, 0.83)], [0, -1, 0]);
    }
  }
  for (const [lo, hi, out] of [[4.29, 4.38, 1.01], [5.08, 5.19, 1.07], [7.21, 7.38, 1.11]])
    block(sink, timber, f, [-3.8, 3.8], [lo, hi], [0.83, out]);
  for (const u of [-3.64, -1.54, 1.54, 3.64]) {
    block(sink, timber, f, [u - 0.17, u + 0.17], [4.34, 5.13], [0.82, 1.02]);
    const post = (s: number, h: number, w: number) => f.at(u + s * (0.15 - h * 0.051), 5.17 + h, w);
    sink.face(timber, [post(-1, 0, 1), post(1, 0, 1), post(1, 1.36, 1), post(-1, 1.36, 1)], f.out);
    for (const s of [-1, 1])
      sink.face(timber, [post(s, 0, 1), post(s, 0, 0.83), post(s, 1.36, 0.83), post(s, 1.36, 1)], [0, 0, -s]);
    block(sink, timber, f, [u - 0.21, u + 0.21], [6.42, 6.55], [0.82, 1.08]);
  }
  if (sink.far) return;
  for (const u of [-2.62, -0.88, 0.88, 2.62])
    block(sink, blue, f, [u - 0.7, u + 0.7], [4.05, 4.19], [0.98, 1]);
  for (let i = -5; i <= 5; i++)
    block(sink, ivory, f, [0.73 * i - 0.064, 0.73 * i + 0.064], [7.27, 7.46], [1.04, 1.42], { back: true });
};

export const trim: Part = (site) => {
  const { sink } = site;
  balconyTrim(site);
  // Low hipped canopy over the shops, with a second shed over the bay.
  for (const [half, depth, y, inset] of [[7.36, 0.98, 3.89, 1.12], [4.28, 1.47, 7.63, 0.22]]) {
    block(sink, ivory, f, [-half, half], [y - 0.19, y - 0.07], [-0.07, depth]);
    block(sink, timber, f, [-half, half], [y - 0.07, y], [-0.07, depth + 0.07]);
    const a = (s: number) => f.at(s * half, y, depth + 0.07);
    const b = (s: number) => f.at(s * (half - inset), y + 0.54, -0.13);
    sink.face(shingles, [a(-1), a(1), b(1), b(-1)], [0, 1, 0]);
    for (const s of [-1, 1]) sink.face(shingles, [a(s), b(s), f.at(s * half, y, -0.13)], [0, 1, 0]);
  }
  block(sink, "limestone", f, [-0.15, 0.15], [3.19, 3.58], [0.02, 0.15]);
  for (const s of [-1, 1]) {
    const mid = s * 3.93;
    block(sink, coal, f, [mid - 2.34, mid + 2.34], [2.7, 3.66], [-0.07, 0.164]);
    block(sink, "limestone", f, [s * 5.91 - 1.44, s * 5.91 + 1.44], [4.64, 4.8], [-0.06, 0.16]);
    block(sink, "metal", f, [s * 4.22 - 0.063, s * 4.22 + 0.063], [4, 7.68], [0, 0.16]);
    if (sink.far) continue;
    // Spring blocks, a projecting sill below each shop and recessed soffit lights.
    block(sink, "limestone", f, [s * 1.45 - 0.17, s * 1.45 + 0.17], [2.58, 2.72], [-0.11, 0.115]);
    // The paired windows have an undivided transom over two sliding lights.
    for (const u of [s * 5.14, s * 6.68])
      block(sink, "whitePaint", f, [u - 0.55, u + 0.55], [5.65, 5.7], [-0.17, -0.09]);
    const display = mid - 0.57;
    block(sink, "steel", f, [display - 1.55, display + 1.55], [0.18, 0.24], [-0.13, 0.055]);
    for (const u of [mid - 1.99, mid + 1.99])
      turnedShaft(sink, "steel", f.at(u, 3.56, 0.73), [[0, 0.087], [0.09, 0.04], [0.14, 0.04]], 10, true);
  }
  if (sink.far) return;
  // The narrow service arch north of the shop has been filled in.
  block(sink, "limestone", f, [7.34, 7.64], [2.94, 3.21], [-0.07, 0.11]);
  block(sink, "metal", f, [7.4, 7.58], [2.41, 2.62], [-0.075, 0.12]);
  block(sink, "limestone", f, [7.42, 7.56], [2.39, 2.42], [0.02, 0.11]);
  // The aluminum door pull stands off the stile on two short feet.
  for (const y of [0.78, 1.38])
    block(sink, "steel", f, [5.88, 5.923], [y - 0.017, y + 0.017], [-0.21, -0.079], { back: true });
  block(sink, "steel", f, [4.92, 6.06], [0.01, 0.032], [-0.19, 0.048]);
  block(sink, "steel", f, [5.06, 5.92], [0.94, 0.978], [-0.205, -0.148]);
};
