import site from "../data/processed/boulder/main-campus/leeds/site.json" with { type: "json" };
import { drop, gradeLeeds as levelPaving, laid } from "./leeds/grounds.ts";
import type { Elevation } from "./site.ts";
import type { Species } from "./surfaces/index.ts";
import type { TreeInstance } from "./worlds/boulder/main-campus/landscape/types.ts";

// The ground around Leeds. Heights are the laser scan on a 1 m grid. Kerbs, paving and beds are traced from the
// 2025 aerial, laid flat over the scan. South of z = 417 the aerial is cut off and OpenStreetMap takes over.

const { x0, z0, columns, rows } = site;
/** Metre lines, and a pair 3 cm apart (1/32 m, exact in the buffers) wherever the ground drops at a wall. */
const lines = (first: number, count: number, drops: number[]) =>
  [...Array.from({ length: count }, (_, i) => first + i), ...drops.flatMap((at) => [Math.floor(at * 32) / 32, Math.ceil(at * 32) / 32])].sort((a, b) => a - b);
const xs = lines(x0, columns, [drop.x]);
const zs = lines(z0, rows, [drop.north, drop.south]);
export const leedsPatch = { x0, z0, x1: x0 + columns - 1, z1: z0 + rows - 1, xs, zs };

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

/** The last line at or before a value. Every line but the pairs is a metre from the next. */
function cell(list: number[], value: number) {
  let i = Math.min(list.length - 2, Math.floor(value - list[0]));
  while (i < list.length - 2 && list[i + 1] <= value) i++;
  return i;
}
/** Height on the drawn triangles, from the height of each corner. */
export function onTriangles(corner: (i: number, j: number) => number): Elevation {
  return (x, z) => {
    const i = cell(xs, x),
      j = cell(zs, z);
    const u = (x - xs[i]) / (xs[i + 1] - xs[i]),
      v = (z - zs[j]) / (zs[j + 1] - zs[j]);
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

/** The scan, levelled under the paving and courts of the new buildings. */
export function gradeLeeds(base: Elevation): Elevation {
  const at = levelPaving((x, z) => {
    const inside = Math.min(x - x0, z - z0, leedsPatch.x1 - x, leedsPatch.z1 - z);
    const y = base(x, z);
    return y + (scan(x, z) - y) * ease(Math.max(0, Math.min(1, inside / FADE)));
  });
  const corners = new Float64Array(xs.length * zs.length).fill(NaN);
  const drawn = onTriangles((i, j) => {
    const k = j * xs.length + i;
    return Number.isNaN(corners[k]) ? (corners[k] = at(xs[i], zs[j])) : corners[k];
  });
  return (x, z) => (x < x0 || z < z0 || x > leedsPatch.x1 || z > leedsPatch.z1 ? base(x, z) : drawn(x, z));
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
  // From the south steps to the drive.
  [[629.6, 384.6], [634, 384.6], [634, 388.4], [629.6, 388.4]],
  // Along the foot of the east terrace.
  [[661.9, 350.5], [664, 352.5], [663.7, 370], [663.4, 388], [663.1, 395], [661.8, 395]],
  // The paved court south-west of the building.
  [[565.6, 397.6], [565.6, 391], [567, 388.4], [579.6, 388.4], [579.6, 394], [583.6, 396], [583, 405.4], [572.8, 405.4], [572.6, 397.6]],
  // West lawn: the walk from Rustandy's doors, the one round the lawn, and the path along the north beds.
  curved([[587.4, 267], [582.4, 274], [576, 277.8], [570, 281.4], [560, 286.4], [553.6, 288.6]]).concat(
    curved([[546, 298.4], [553, 294.6], [560, 291], [570, 286], [580, 281], [587.4, 273.6]])),
  curved([[553, 320.4], [554.4, 325], [557, 330], [561, 336.2], [566, 341.6], [572, 345.6], [580, 348.4], [591.2, 349.6]]).concat(
    curved([[591.2, 354.4], [580, 354], [570, 351.6], [563, 348.2], [556.4, 340], [551.6, 334], [548.6, 328], [546.6, 322], [546.6, 320.4]])),
  [[556.2, 339.8], [566, 349.6], [561, 357], [556, 357]],
  [[540.2, 300.4], [549.7, 301], [549.7, 320.8], [540, 320.8]],
  [[548.4, 282.6], [553.8, 288.4], [553, 294.8], [546, 298.6], [540.4, 300.6], [540.4, 284]],
  curved([[572.4, 253], [566.6, 256.4], [561.6, 260.6], [555, 267.6], [551.4, 274], [548.4, 282.6]]).concat(
    curved([[553.6, 282.8], [555.4, 276], [558.6, 269.8], [564.6, 262.8], [572.4, 256.6]])),
];
const asphalt: Line[] = [
  [...northKerb, [663.1, 395], [668.5, 398], [676.4, 402.2], [690, 412.6], [694.4, 416.8], [680, 414.6], [674, 412.2], [670, 411.8], [667, 413.2], [665, 418], [600.8, 418]],
  // The drive along the east terrace, and the service yard behind its fence.
  [[663.4, 398], [663.7, 370], [664, 352.5], [661.8, 350.5], [652, 350.5], [652, 336.3], [681.6, 336.3], [681.3, 352.1], [670, 352.8], [669.6, 370], [668.5, 398.6]],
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
  [[624.4, 379.2], [628.6, 379.2], [628.6, 385.6], [626, 386.2]],
  [[635.2, 380.8], [637.6, 381], [637.2, 385], [635.2, 385.4]],
  // Either side of the long walk to the east.
  [[652, 253.6], [700, 254], [728.8, 254.4], [728.8, 260.6], [700, 259.9], [674, 258.9], [652, 258.8]],
  [[665, 263], [698, 262.6], [692, 270.5], [686, 277.4], [671, 277.2], [668.6, 272], [664, 270]],
  // Planted beds round the west lawn.
  curved([[552.8, 281.4], [554.4, 276.4], [558.4, 269.4], [564.6, 262.6], [571.6, 257.4]]).concat(
    curved([[571.6, 262], [576, 264], [584, 268.4], [588.6, 272]]), curved([[583.6, 274.6], [577, 271], [571.4, 267.4], [565.6, 271], [560.4, 275.4], [557, 281], [554.2, 284]])),
  curved([[551, 296.2], [558, 292.4], [566, 289], [564.6, 292.8], [559.4, 299.2], [555.2, 306], [553.2, 313], [552.6, 320]]).concat([[549.9, 320], [549.9, 300.6]]),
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
  // It also has the walks from before 2021 on the west lawn.
  fill("#0000ff", [[[541, 283], [555, 257], [572, 252], [598, 252], [598, 352], [562, 349], [541, 322]], [[600, 377], [610, 377], [650, 377], [663, 386], [663, 395.4], ...walkBack.filter(([x, z]) => x > 604.7 || z < 401)]]);
  const concrete = "#ffbaff";
  draw(concrete, 2.4, [
    [[592.4, 369.6], [597, 377.4], [601, 383.6], [603.4, 387], [606.8, 391.4], [610.6, 395.4]],
    [[603.4, 387], [600.4, 391], [596.6, 395.4], [592.4, 403.9]],
    [[603.2, 386.2], [605.8, 382.6]],
  ]);
  fill("#ff3cff", asphalt);
  fill(concrete, [...paving, ...laid.paving]);
  fill("#ff2dff", patches);
  fill("#000000", [...beds, ...laid.soil]);
  fill("#0000ff", lawns);
  draw("#ffe0ff", 0.11, stripes);
  // The turn arrow by the entrance.
  fill("#ffe0ff", [[[626, 396.8], [627.6, 396.2], [627.6, 396.62], [633.4, 396.7], [633.4, 397], [627.6, 396.98], [627.6, 397.4]]]);
  ctx.restore();
}

type Tree = [species: Species, x: number, z: number, height: number, radius: number, turned?: number];

/** Told apart in the photographs of the south entrance, from west to east. Places and sizes are solved from them. */
const known: Tree[] = [
  ["lilac", 610.4, 376.2, 4.2, 1.8], ["lilac", 613.4, 375.2, 4.8, 1.9], ["lilac", 616, 376.2, 4.6, 1.5],
  ["pine", 613.9, 382.8, 6.3, 2.2], ["pine", 621.2, 383.6, 8.6, 3.2], ["spruce", 626.9, 383, 7.7, 2.35],
  ["lilac", 629.4, 383.2, 3.4, 1.3], ["lilac", 635.6, 382.6, 4.4, 1.7], ["lilac", 638, 379.6, 4, 1.6],
  ["pine", 639.8, 384.2, 9.6, 3.9], ["locust", 646.6, 381.8, 6.6, 2.7], ["maple", 651.5, 383.5, 9.5, 3.2],
];
/** Seen from above in 2025, sizes guessed: shrubs in the beds and young trees round the west lawn. */
const added: Tree[] = [
  ["lilac", 615.6, 403.4, 0.8, 0.7], ["lilac", 660.4, 409.2, 2.1, 1.7, 0.8], ["lilac", 659.2, 412.4, 1.3, 1],
  ...[403.4, 406, 408.8, 411.4, 414, 416.6].map((z): Tree => ["lilac", 596.6, z, 1.25, 0.95]),
  ...([
    [581, 333.6], [587.4, 333.6], [577.6, 341.8], [583.4, 338.4], [587, 295.2], [588.4, 301.2], [575.4, 292.2], [577, 285.6], [583, 284.8],
    [572.6, 288.2], [565.6, 258.4], [570.6, 260.6], [577.4, 268.6], [561, 268.6], [556.4, 292.6], [562.4, 290.6],
  ] as const).map(([x, z], i): Tree => [i % 3 ? "locust" : "maple", x, z, 3.1 + (i % 4) * 0.3, 0.85 + (i % 3) * 0.12, 0.2]),
  // Beside the long walk to the east.
  ["ash", 709, 262.8, 8.6, 4.6], ["maple", 685.6, 268.4, 5.5, 2], ["maple", 690.4, 257.4, 4.2, 1.6], ["maple", 679.4, 257.6, 4, 1.5],
];
/** Trees of the 2020 scan that the new building, its courts or the traced ones replaced. */
const gone = (x: number, z: number) =>
  (x > 588 && x < 670 && z < 279) || (x > 588 && x < 612 && z < 345) || (x > 670 && z > 255 && z < 272) || (x < 667 && x > 645 && z > 318 && z < 345) ||
  (x > 667 && x < 682 && z > 336 && z < 350) || (x > 606 && x < 656 && z > 374 && z < 390);

/** Evergreens of the 2025 aerial among the scanned trees east of the wing. */
const evergreens: [Species, number, number][] = [
  ["pine", 670, 327.3], ["pine", 679.1, 333.3], ["pine", 672.8, 335.1], ["pine", 672.9, 277], ["pine", 676, 283.5], ["spruce", 658.8, 316.4], ["spruce", 667.2, 310.4],
];

/** Every tree and shrub on the measured ground. The scan gives place and size; for most the species is a guess. */
export function leedsTrees(): TreeInstance[] {
  const named = [...known, ...added].map(([species, x, z, height, crown, turned = 0.06]) => ({
    species, x, z, height, crown, turned, trunk: height * 0.018, mapped: true,
    form: species === "pine" || species === "spruce" ? "conifer" as const : "broadleaf" as const,
  }));
  const scanned = (site.trees as [number, number, number, number, string, number][]).filter(([x, z]) => !gone(x, z)).map(([x, z, height, crown, , chance]) => {
    const seen = evergreens.find(([, a, b]) => a === x && b === z)?.[0];
    const form = seen || chance > 0.33 ? "conifer" as const : "broadleaf" as const;
    // Low and wide is a shrub, not a small tree.
    const shrub = form === "broadleaf" && height < 5.5 && crown > height * 0.38;
    return { x, z, height, crown, trunk: height * 0.018, mapped: true, form, ...(seen ? { species: seen } : shrub && { species: "lilac" as const }) };
  });
  return [...named, ...scanned];
}
