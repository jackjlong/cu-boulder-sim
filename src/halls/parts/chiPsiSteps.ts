import { apron } from "../../chiPsiWalk.ts";
import { block, box, railing, steps, turnedShaft, type Frame, type Part, type Sink, type Vec } from "../../kit/index.ts";
import { columnInset, columnOffsets, wallColumns } from "./chiPsiPortico.ts";

// The 2020 survey gives the ends of the flight. Seven risers, a dark runner and white rails
// are visible in the daylight and night views. The walk across the lawn is estimated.
const half = 1.25, tread = 0.27, count = 7;
const bottom = 14.17, depth = 3.6;

// The rails turn out onto the pad. Each section joins the next with the same four corners.
function stairRail(sink: Sink, f: Frame, side: number, landing: number, foot: number, rise: number) {
  const white = "whitePaint", bars = 14;
  const section = (i: number) => {
    const t = i / bars, w = landing + t * (foot + 0.18 - landing);
    const u = side * (1.12 + 0.28 * t ** 5);
    const y = 0.9 - count * rise * t * t * (3 - 2 * t);
    return { u, w, y };
  };
  for (let i = 0; i <= bars; i++) {
    const here = section(i), { u, w, y } = here, r = i === 0 || i === bars ? 0.024 : 0.009;
    block(sink, white, f, [u - r, u + r], [i === bars ? -count * rise : y - 0.78, y], [w - r, w + r], { back: true, top: false });
    if (i === 0) continue;
    const last = section(i - 1);
    for (const offset of [0, -0.76]) {
      const edge = (p: typeof last, x: number, v: number) => f.at(p.u + x, p.y + offset + v, p.w);
      const r = offset ? 0.013 : 0.024;
      for (const sign of [-1, 1]) {
        const b = sign * r;
        sink.face(white, [edge(last, -r, b), edge(last, r, b), edge(here, r, b), edge(here, -r, b)], [0, sign, 0]);
        sink.face(white, [edge(last, b, -r), edge(last, b, r), edge(here, b, r), edge(here, b, -r)], [0, 0, sign]);
      }
    }
  }
}

export function lodgeApproach(f: Frame): Part {
  const [x, floor, z] = f.origin, rise = (floor - bottom) / count;
  const foot = x - apron.east, landing = foot - (count - 1) * tread;
  const stair = steps({ at: [x, z], faces: "w", wide: half * 2, top: floor, landing, bottom, tread, riser: rise, cheeks: null, rails: null });
  return (site) => {
    const { sink, step, wall, low } = site;
    stair(site);
    for (const [offsets, out] of [[columnOffsets, depth - columnInset], [wallColumns.offsets, wallColumns.out]] as const)
      for (const u of offsets) wall(box(x - out - 0.34, x - out + 0.34, z + u - 0.34, z + u + 0.34));

    for (const side of [-1, 1]) {
      const a = side < 0 ? -6.17 : half, b = side < 0 ? -half : 6.17;
      block(sink, "buff", f, [a, b], [-1.9, -0.14], [0, landing - 0.04], { bottom: false });
      block(sink, "concrete", f, [a, b], [-0.14, 0], [0, landing]);
      step(box(x - landing, x, z + a, z + b), () => floor);
      low(box(x - foot - 0.18, x - landing, z + side * 1.15 - 0.03, z + side * 1.15 + 0.03));
      low(box(x - landing, x - landing + 0.13, z + a, z + b));
      low(box(x - landing, x, z + side * 6.1 - 0.05, z + side * 6.1 + 0.05));
      const rail = (path: Vec[]) => railing({ path, high: 0.86, gap: 0.14, finish: "whitePaint", stops: false })(site);
      if (!sink.far) stairRail(sink, f, side, landing, foot, rise);
      // Two low stone bowls at the lawn edge, with size and position estimated from the stair photo.
      const px = apron.west + 0.13, pz = z + side * 3.61, py = site.ground(px, pz);
      low(box(px - 0.24, px + 0.24, pz - 0.24, pz + 0.24));
      if (!sink.far) {
        block(sink, "buff", f.shift(pz - z, py - floor, x - px), [-0.29, 0.29], [-0.12, 0.09], [-0.29, 0.29], { back: true, bottom: false });
        turnedShaft(sink, "concrete", [px, py, pz], [[0.09, 0.19], [0.13, 0.19], [0.19, 0.12], [0.28, 0.13], [0.35, 0.25], [0.5, 0.32], [0.54, 0.34], [0.54, 0.29], [0.47, 0.26]]);
        turnedShaft(sink, "dark", [px, py, pz], [[0.47, 0.26]], 16, true);
      }
      rail([f.at(side * 2.63, 0, 2.9), f.at(side * 4.62, 0, 2.9)]);
      rail([f.at(side * 5.99, 0, 0.6), f.at(side * 5.99, 0, 2.57)]);
    }

    // Each strip turns down over the nosing of its tread.
    if (!sink.far) {
      sink.tone = [0.043, 0.096, 0.072];
      for (let i = 0; i < count; i++) {
        const w = landing + i * tread, y = -rise * i;
        block(sink, "concrete", f, [-0.77, 0.77], [y - rise, y + 0.009], [i ? w - tread : w - 0.44, w + 0.03], { bottom: false });
      }
      sink.tone = [1, 1, 1];
    }
    // The path in the ground survey already reaches this spot from the sidewalk.
    // A wider pad takes its last metre across the full width of the flight.
    block(sink, "concrete", f, [-apron.half, apron.half], [bottom - floor - 0.3, bottom - floor], [foot - 0.08, x - apron.west], { bottom: false });
    step(box(apron.west, apron.east, z - apron.half, z + apron.half), () => bottom);
    // Continue the kit's walking slope down the last riser. The shoe stays on the pad until the edge.
    step(box(apron.east - tread, apron.east, z - half, z + half),
      (x) => bottom + rise * (1 + (x - apron.east) / tread), () => bottom);
  };
}
