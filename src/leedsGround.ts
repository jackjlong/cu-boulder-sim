import site from "../data/processed/boulder/main-campus/leeds/site.json" with { type: "json" };
import type { Elevation } from "./masonry.ts";
import type { Species } from "./surfaces/index.ts";
import type { TreeInstance } from "./worlds/boulder/main-campus/landscape/types.ts";

// The ground around Leeds. Heights are the laser scan on a 1 m grid. Kerbs, paving and beds are traced from the
// 2025 aerial, laid flat over the scan. South of z = 417 the aerial is cut off and OpenStreetMap takes over.

const { x0, z0, columns, rows } = site;
export const leedsPatch = { x0, z0, x1: x0 + columns - 1, z1: z0 + rows - 1, columns, rows };

/**
 * Koelbel's model stands 0.3 m lower than the scan has it, at its eaves and at its south walk alike. Its photographs
 * were solved around the model, so the ground follows the building instead of the other way round.
 */
const SHIFT = -0.3;
/** The scan fades into the older ground over this many metres inside the edge. */
const FADE = 16;

const heights = new Float32Array(columns * rows);
{
  // Each height is a step from the point to its west, and the first of a row from the first of the row above.
  let first = 0;
  let y = 0;
  site.heights.forEach((step, i) => {
    y = i % columns ? y + step : (first += step);
    heights[i] = y / 100;
  });
}
function scan(x: number, z: number) {
  const u = Math.min(columns - 1.001, Math.max(0, x - x0));
  const v = Math.min(rows - 1.001, Math.max(0, z - z0));
  const i = Math.floor(u);
  const k = Math.floor(v) * columns + i;
  const across = (n: number) => heights[n] + (heights[n + 1] - heights[n]) * (u - i);
  return across(k) + (across(k + columns) - across(k)) * (v - Math.floor(v));
}
const ease = (t: number) => t * t * (3 - 2 * t);

/** Level ground in front of doors. The scan was flown before Rustandy's east court was laid. */
const pads = [
  { x0: 653, x1: 662, z0: 266, z1: 281, y: -8.5, ease: 10 },
  // The foot of the south steps. From the air a stair looks like a ramp.
  { x0: 629, x1: 635, z0: 375, z1: 388, y: -9.84, ease: 1.6 },
  // The threshold of the arched north-west entrance.
  { x0: 604, x1: 609, z0: 344, z1: 351, y: -8.5, ease: 4 },
];

export function gradeLeeds(base: Elevation): Elevation {
  const at = (x: number, z: number) => {
    const inside = Math.min(x - x0, z - z0, leedsPatch.x1 - x, leedsPatch.z1 - z);
    let y = base(x, z);
    y += (scan(x, z) + SHIFT - y) * ease(Math.max(0, Math.min(1, inside / FADE)));
    for (const pad of pads) {
      const dx = Math.max(pad.x0 - x, 0, x - pad.x1),
        dz = Math.max(pad.z0 - z, 0, z - pad.z1);
      const away = Math.hypot(dx, dz);
      if (away < pad.ease) y += (pad.y - y) * ease(1 - away / pad.ease);
    }
    return y;
  };
  // The walker stands on the drawn triangles, which meet on whole metres.
  const corners = new Float64Array(columns * rows).fill(NaN);
  const corner = (i: number, j: number) => {
    const k = j * columns + i;
    return Number.isNaN(corners[k]) ? (corners[k] = at(x0 + i, z0 + j)) : corners[k];
  };
  return (x, z) => {
    if (x < x0 || z < z0 || x > leedsPatch.x1 || z > leedsPatch.z1) return base(x, z);
    const i = Math.min(columns - 2, Math.floor(x - x0)),
      j = Math.min(rows - 2, Math.floor(z - z0));
    const u = x - x0 - i,
      v = z - z0 - j;
    const west = corner(i, j + 1),
      east = corner(i + 1, j);
    if (u + v <= 1) {
      const y = corner(i, j);
      return y + (east - y) * u + (west - y) * v;
    }
    const y = corner(i + 1, j + 1);
    return y + (west - y) * (1 - u) + (east - y) * (1 - v);
  };
}

type Line = [number, number][];

// ---- Traced from the aerial, in scene metres ---------------------------------
/** The traced points joined by a smooth curve through all of them, a point about every 40 cm. */
function curved(line: Line): Line {
  const out: Line = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b, c, d] = [line[Math.max(0, i - 1)], line[i], line[i + 1], line[Math.min(line.length - 1, i + 2)]];
    const parts = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.4));
    for (let k = 0; k < parts; k++) {
      const t = k / parts;
      const at = (n: 0 | 1) =>
        b[n] + 0.5 * t * (c[n] - a[n] + t * (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n] + t * (3 * (b[n] - c[n]) + d[n] - a[n])));
      out.push([at(0), at(1)]);
    }
  }
  out.push(line[line.length - 1]);
  return out;
}

/** Kerb between the south drive and the walk in front of Koelbel, from west to east. */
const northKerb = curved([
  [600.8, 404.2], [605.8, 403.4], [607.6, 401.8], [609.4, 399.2], [611.6, 396.4], [613.4, 395.2], [616.4, 394.2],
  [620.2, 393.6], [623.4, 393], [624.7, 392], [625.8, 390.7], [627.4, 389.4], [629.2, 388.8], [631.2, 388.6],
  [633.6, 388.6], [635.6, 389], [637.1, 390.2], [638.2, 391.9], [639.2, 393.2], [641, 394.1], [646, 394.7],
  [652, 395.6], [657.4, 397], [660.4, 397.4], [662, 396.8], [663.1, 395],
]);
/** Lawn side of that walk. */
const walkBack = curved([
  [661.6, 395.2], [656.2, 394.7], [652, 394.1], [647, 392.9], [645.3, 391.3], [641.2, 390.8], [639.6, 389.4],
  [638.6, 387.9], [636.4, 386.8], [633.6, 386], [629.8, 386], [627, 387], [625, 388], [623.6, 389.6], [622.2, 391.1],
  [618, 391.5], [612.6, 393], [610.6, 394], [608.4, 396.4], [604.6, 401.4], [598.4, 401.4], [598.4, 418], [600.8, 418],
]);
/** Island between the drive and the parking rows. */
const islandKerb = curved([
  [612.6, 408], [612.6, 402.9], [613.7, 401.6], [618, 401], [622, 400.6], [624, 400.9], [625.4, 402], [628, 403.9],
  [630, 404.4], [632.2, 404.4], [634.4, 403.9], [636.2, 402.8], [637.8, 401.3], [640.4, 400.8], [646, 401.6],
  [650.2, 402.6], [656, 403.6], [660.4, 405.3], [663.2, 407.8], [664.4, 410.4], [663.6, 412.9], [661.2, 414.5],
  [656.9, 414.5],
]);
const eastKerbs: Line[] = [
  [[663.1, 395], [663.4, 388], [663.7, 370], [664, 352.5]],
  [[669.9, 352.5], [669.6, 370], [669, 388], [668.5, 398]],
  [[668.5, 398], [671.4, 399.4], [676.4, 402.2], [683, 406.8], [690, 412.6], [694.4, 416.8]],
];
/** Kerb stones: 16 cm wide, 13 cm tall. */
export const kerbs: Line[] = [northKerb, islandKerb, ...eastKerbs];

const paving: Line[] = [
  [...northKerb, ...walkBack],
  [
    ...islandKerb, [656.4, 411.2], [650, 411.2], [650, 406.6], [627.4, 406.6], [627.4, 411.8], [621, 411.8],
    [621, 418], [617, 418], [617, 408],
  ],
  [[668.5, 398], [671.4, 399.4], [676.4, 402.2], [683, 406.8], [690, 412.6], [694.4, 416.8], [696.8, 415.2], [688.5, 408.8], [676, 400], [668.6, 396.4]],
  // Steps to the drive, and the walks that cross the lawn to the west.
  [[629.2, 380.5], [634.6, 380.5], [634.6, 388.4], [629.2, 388.4]],
  // Rustandy's east court, and the level terrace between its west face and the lawn.
  [[648, 261.4], [664, 261.4], [673, 262.4], [664, 268], [662.6, 281], [653, 281], [648, 270]],
  [[596.6, 285], [612, 285], [612, 338], [598.2, 338], [596.6, 332]],
  [[596, 256], [622, 256], [622, 283], [598, 283], [596, 276]],
  // The bicycle pad on the west lawn.
  [[568.6, 388.6], [573.4, 388.6], [573.4, 395.4], [568.6, 395.4]],
];
const asphalt: Line[] = [
  [...northKerb, [663.1, 395], [668.5, 398], [676.4, 402.2], [690, 412.6], [694.4, 416.8], [680, 414.6], [674, 412.2], [670, 411.8], [667, 413.2], [665, 418], [600.8, 418]],
  [[663.4, 398], [663.7, 370], [664, 352.4], [652, 351.6], [651.6, 338.4], [683, 337], [683.6, 352.6], [670, 353.4], [669.6, 370], [668.5, 398.6]],
];
/** Newer or sealed asphalt, darker than the rest. */
const patches: Line[] = [
  Array.from({ length: 24 }, (_, i) => [631.4 + 4.05 * Math.cos((i * Math.PI) / 12), 396.9 + 4.05 * Math.sin((i * Math.PI) / 12)]),
  [[638.4, 395.3], [653.6, 397.8], [653.4, 399.7], [646, 399.3], [638.3, 398.6]],
  [[622.4, 393.9], [626.9, 394], [625, 397.6], [622.6, 398.5]],
  [[659.4, 397.6], [662.2, 397.2], [665, 402.6], [662.6, 404], [658.2, 404.4]],
  [[666.7, 389.5], [668.8, 389.5], [668.7, 392.3], [666.6, 392.2]],
  [[615.6, 397.4], [617.6, 396.8], [617.8, 398.6], [614.2, 400]],
  [[665.6, 404.9], [669.4, 406.2], [669, 407.4], [665.4, 406]],
];
const beds: Line[] = [
  // On the island.
  [[613.4, 402.4], [618.2, 401.7], [618.2, 403.6], [616.8, 405.2], [613.4, 405.2]],
  [[620.6, 409.4], [622.4, 406.9], [626, 405.8], [627, 406.4], [627, 411.4], [620.6, 411.4]],
  [[656.6, 406.2], [659.6, 405.6], [662.4, 407.4], [663.9, 410.4], [663, 412.6], [660.8, 414], [657, 414]],
  // Along the west side of the parking rows.
  [[594.8, 402], [598.4, 402], [598.4, 418], [594.8, 418]],
  // Beside the south steps.
  [[624.4, 381.6], [628.6, 381.4], [628.6, 385.6], [626, 386.2]],
  [[635.2, 380.8], [637.6, 381], [637.2, 385], [635.2, 385.4]],
  // Between the west walk and the terrace.
  [[594.1, 286], [596.4, 286], [596.4, 332], [594.1, 332]],
  [[597, 282.2], [611.8, 282.2], [611.8, 285], [597, 285]],
  // North of the long walk to the east, and beside the new court.
  [[655, 252.6], [700, 253], [745, 252.4], [745, 258.6], [700, 259.6], [668, 259.6], [655, 259]],
  [[680, 264.8], [699, 264.4], [694, 270], [686, 278.6], [679, 276.6], [676, 270]],
  [[651.6, 264.8], [660, 264.6], [661.4, 266.4], [651.6, 267.6]],
  // The round garden on the west lawn.
  Array.from({ length: 24 }, (_, i) => [570.3 + 6.6 * Math.cos((i * Math.PI) / 12), 364.3 + 6.6 * Math.sin((i * Math.PI) / 12)]),
];
const lawns: Line[] = [[[651.8, 403.3], [656, 404], [655.8, 405.3], [651.8, 405.2]]];

const stripes: Line[] = [
  ...[631.7, 634.4, 637.1, 639.8, 642.5, 645.2, 647.9].map((x): Line => [[x, 406.7], [x, 411.4]]),
  ...[414.2, 416.9].flatMap((z): Line[] => [[[621.2, z], [625.6, z]], [[651, z], [655.6, z]]]),
  ...[0, 1, 2, 3, 4, 5].map((i): Line => [[650.7 + i * 0.95, 411], [650.7 + i * 0.95, 409.4]]),
  ...[0, 1, 2, 3, 4, 5].map((i): Line => [[650.7 + i * 0.95, 405.2], [650.7 + i * 0.95, 406.9]]),
  // Hatched aisles beside the accessible stalls.
  ...[600.9, 612.7].flatMap((x) =>
    [406.4, 410.4, 414.4].flatMap((z): Line[] => [
      [[x, z], [x + 4.3, z]],
      [[x, z + 1.7], [x + 4.3, z + 1.7]],
      ...[0, 1, 2, 3, 4].map((i): Line => [[x + i * 0.85, z], [x + i * 0.85 + 0.85, z + 1.7]]),
    ]),
  ),
];

/**
 * Paint the traced ground over the surveyed walks. Red is paving, and green tells which: about a quarter for asphalt,
 * more for concrete, less for darker asphalt. No blue means bark mulch.
 */
export function paintLeeds(ctx: CanvasRenderingContext2D) {
  const fill = (style: string, shapes: Line[]) => {
    ctx.fillStyle = style;
    for (const shape of shapes) {
      ctx.beginPath();
      for (const [x, z] of shape) ctx.lineTo(x, z);
      ctx.fill();
    }
  };
  const draw = (style: string, width: number, lines: Line[]) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    for (const line of lines) {
      ctx.beginPath();
      for (const [x, z] of line) ctx.lineTo(x, z);
      ctx.stroke();
    }
  };
  ctx.save();
  ctx.lineCap = "butt";
  // The survey draws the sidewalk through the evergreens, so the lawn is laid again behind the traced one.
  fill("#0000ff", [[[600, 377], [610, 377], [650, 377], [663, 386], [663, 395.4], ...walkBack.filter(([x, z]) => x > 604.7 || z < 401)]]);
  const concrete = "#ffbaff";
  draw(concrete, 2.4, [
    [[592.4, 369.6], [597, 377.4], [601, 383.6], [603.4, 387], [606.8, 391.4], [610.6, 395.4]],
    [[603.4, 387], [600.4, 391], [596.6, 395.4], [592.4, 403.9]],
    [[603.2, 386.2], [605.8, 382.6]],
  ]);
  fill("#ff3cff", asphalt);
  fill(concrete, paving);
  fill("#ff2dff", patches);
  fill("#000000", beds);
  fill("#0000ff", lawns);
  draw("#ffe0ff", 0.11, stripes);
  // The turn arrow by the entrance.
  fill("#ffe0ff", [[[626, 396.8], [627.6, 396.2], [627.6, 396.62], [633.4, 396.7], [633.4, 397], [627.6, 396.98], [627.6, 397.4]]]);
  ctx.restore();
}

/** Street furniture seen in the photographs of the south entrance: place and the way it faces, in radians. */
export const leedsBenches: [number, number, number][] = [[614.6, 387.6, 0.25], [625.2, 385.7, 0.2], [644.3, 385.6, -0.15]];
export const leedsBollards: [number, number][] = [[624.55, 402.35], [630.02, 401.2], [636.2, 401.9]];
/** From the dome photograph. Heights are guessed at the campus standard. */
export const leedsLamps: [number, number][] = [[589.6, 397.6], [600.2, 384.8], [609.4, 398.2], [642.8, 391.9]];

type Tree = [species: Species, x: number, z: number, height: number, radius: number, turned?: number];

/** Told apart in the photographs of the south entrance, from west to east. Places and sizes are solved from them. */
const known: Tree[] = [
  ["lilac", 611.4, 380.4, 4.2, 1.9], ["lilac", 614.4, 379.4, 5, 2], ["lilac", 617.4, 381, 5, 1.9],
  ["pine", 613.9, 382.8, 6.3, 2.2], ["pine", 621.2, 383.6, 8.6, 3.2], ["spruce", 626.9, 383, 7.7, 2.35],
  ["lilac", 629.4, 383.2, 3.4, 1.3], ["lilac", 635.6, 382.6, 4.4, 1.7], ["lilac", 638, 379.6, 4, 1.6],
  ["pine", 639.8, 384.2, 9.6, 3.9], ["locust", 646.6, 381.8, 6.6, 2.7], ["maple", 651.5, 383.5, 9.5, 3.2],
];
/** Seen from above in 2025, sizes guessed: shrubs in the beds and young trees on the west terrace. */
const added: Tree[] = [
  ["lilac", 615.6, 403.4, 0.8, 0.7], ["lilac", 660.4, 409.2, 2.1, 1.7, 0.8], ["lilac", 659.2, 412.4, 1.3, 1],
  ...[403.4, 406, 408.8, 411.4, 414, 416.6].map((z): Tree => ["lilac", 596.6, z, 1.25, 0.95]),
  ...[289, 297.5, 306, 314.5, 323].map((z): Tree => ["locust", 595.3, z, 4.6, 1.5, 0.35]),
];
/** Trees of the 2020 scan that the new building, its courts or the traced ones replaced. */
const gone = (x: number, z: number) =>
  (x > 588 && x < 672 && z < 283) || (x > 588 && x < 612 && z < 345) || (x > 606 && x < 656 && z > 374 && z < 390);

/** Every tree and shrub on the measured ground. The scan gives place and size; for most the species is a guess. */
export function leedsTrees(): TreeInstance[] {
  const named = [...known, ...added].map(([species, x, z, height, crown, turned = 0.06]) => ({
    species, x, z, height, crown, turned, trunk: height * 0.018, mapped: true,
    form: species === "pine" || species === "spruce" ? "conifer" as const : "broadleaf" as const,
  }));
  const scanned = (site.trees as [number, number, number, number, string, number][]).filter(([x, z]) => !gone(x, z)).map(([x, z, height, crown, , chance]) => {
    const form = chance > 0.33 ? "conifer" as const : "broadleaf" as const;
    // Low and wide is a shrub, not a small tree.
    const shrub = form === "broadleaf" && height < 5.5 && crown > height * 0.38;
    return { x, z, height, crown, trunk: height * 0.018, mapped: true, form, ...(shrub && { species: "lilac" as const }) };
  });
  return [...named, ...scanned];
}
