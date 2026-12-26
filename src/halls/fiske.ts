import { arc, flat, glassDoors, hallSite, plant, ribbon, row, storefront, vents, type Mass, type Opening, type Pt } from "../kit/index.ts";
import { batter, blinds, board, geodesic, redSlabs, rim, seat, warmConcrete } from "./parts/kittredge.ts";

// Fiske Planetarium, 1975. A low concrete drum with a silver dome of folded panels, a high block with leaning walls of
// thin stone beside the doors, and a low wing with a ribbon of frosted glass. Outline: survey way/46938901. Heights: laser
// scan, 2020. West front: photograph of 2022 (Wikimedia Commons, fiske-2022), camera solved to about 0.3 m. The north-west
// walls stand behind trees in every photograph. Their lean is from the scan and their stone is a guess. The south and east
// sides are guesses as well, and they are nearly buried in the hill.

const floor = -7.35;
const up = (y: number) => y - floor;
const concrete = warmConcrete;
const CENTRE: Pt = [633.1, 565.1], R = 14.45;
const westArc = arc(...CENTRE, R, 198, 308, 24);

const plain = { coping: concrete } as const;
const frosted = (w: number, cols: number): Opening => ribbon({ w, h: 0.77, cols, deep: 0.12, stone: 0.05, sill: { high: 0.07, out: 0.1, horn: 0, finish: concrete }, fill: { kind: "sash", frame: 0.03, glass: blinds } });

// The poster wall and the leaning stone beside it.
const toe: readonly [Pt, Pt] = [[599.92, 558.33], [603.67, 565.08]];
const head: readonly [Pt, Pt] = [[605.4, 560.5], [608.2, 565.15]];
const stoneTop = -3.1;
/** A point of the block's north-west wall, by its share from west to east. */
const nw = (t: number): Pt => [605.4 + 16.8 * t, 560.5 - 13.2 * t];

const masses: Mass[] = [
  {
    name: "high block", outline: [[605.4, 560.5], [622.2, 547.3], [625.9, 552.3], [624.5, 556], [620, 565.5], [612.4, 565.4], [608.2, 565.15]],
    roof: flat({ y: -2.1, parapet: 0.13, wall: 0.35, copingHigh: 0.02, copingOut: 0, ...plain }), walls: concrete,
  },
  {
    name: "drum", walls: concrete,
    outline: [
      [622.8, 547.19], [625.4, 546.08], [633.47, 541.31], [639.56, 552.46], [642.05, 553.91], [644.58, 556.56], [646.51, 559.88], [647.28, 563.79], [647.25, 567.08], [645.95, 570.94],
      [649.72, 573.15], [657.7, 586.5], [649.6, 586.5], [649.2, 585.8], [640, 585.8], [640, 585.2], [638, 585.2], [634.8, 579.6], [629, 579.3], ...westArc, [625.9, 552.3],
    ],
    roof: flat({ y: -0.45, ...plain }),
  },
  { name: "penthouse", outline: [[632.3, 550.2], [636.8, 547.2], [638.9, 551.2], [634.3, 553.6]], foot: -0.6, walls: concrete, roof: flat({ y: 1.45, ...plain }) },
  {
    name: "canopy", outline: [[612.43, 565.3879], [619.2, 565.4881], [619.2, 569.5], [614.55, 569.09]], foot: -5.05, soffit: concrete, walls: concrete,
    roof: flat({ y: -3.6, parapet: 0.25, wall: 0.3, copingHigh: 0.05, copingOut: 0, ...plain }),
  },
  {
    name: "low wing", walls: concrete,
    outline: [[613.25, 565.4], [620, 565.5], [625, 572], [636, 578], [640, 585.2], [621.93, 585.16], [613.26, 570.2], [614.55, 569.09], [615.15, 568.73]],
    roof: flat({ y: -3.7, parapet: 0.4, wall: 0.3, copingHigh: 0.05, copingOut: 0.14, ...plain }),
    faces: [
      { on: 5, bands: [{ y: up(-4.39), high: 1.09, out: 0.14, finish: concrete }], rows: [row(up(-5.16), [2.5], frosted(3.9, 2)), row(up(-5.16), [7.7], frosted(5.6, 3)), row(up(-5.16), [13.75], frosted(5.7, 3))] },
      { on: 4, bands: [{ y: up(-4.39), high: 1.09, out: 0.14, finish: concrete }], rows: [row(up(-5.16), [3.4], frosted(5.7, 3)), row(up(-5.16), [9.4], frosted(5.7, 3)), row(up(-5.16), [15.2], frosted(5.2, 3))] },
      {
        on: 8, bases: [{ to: up(-4.7), finish: "black", out: 0.01 }],
        rows: [
          row(0, [1.9], glassDoors({ w: 1.95, h: 2.28, deep: 0.05, surround: null, doors: { leaf: 2.1, finish: "black" } })),
          row(0, [0.48], storefront({ w: 0.8, h: 2.28, cols: 1, deep: 0.05, fill: { kind: "sash", finish: "black", lights: [1, 1] } })),
          row(0, [3.32], storefront({ w: 0.8, h: 2.28, cols: 1, deep: 0.05, fill: { kind: "sash", finish: "black", lights: [1, 1] } })),
        ],
      },
    ],
  },
  { name: "south-east porch", outline: [[649.6, 586.4], [657.6, 586.4], [658.29, 587.53], [650.23, 587.78]], walls: concrete, roof: flat({ y: -3.7, ...plain }) },
  {
    // Survey and scan: a porch on the south side, 3.6 below the drum's roof. No picture shows it, so it stays plain.
    name: "south porch", outline: [[640, 585], [646, 585], [646, 587.66], [641.3, 587.6]], walls: concrete, roof: flat({ y: -3.6, ...plain }),
  },
];

/** The four poster cases stand on the wall east of the slanted edge. */
const cases = [607.9, 609.1, 610.3, 611.5];

export const fiske = hallSite(
  {
    name: "Fiske Planetarium",
    floor,
    walls: concrete,
    masses,
    parts: [
      geodesic({ at: [633.4, 565.2], centre: -5.7, valley: 12.72, peak: 13.18, floor: -0.45, times: 5 }),
      rim({ path: [[640, 585.2], [638, 585.2], [634.8, 579.6], [629, 579.3], ...westArc, [625.9, 552.3], [623.8, 549]], from: -0.62, to: 0.5, out: 0.045, finish: concrete }),
      rim({ path: arc(633.1, 565.1, 14.3, 58, 108, 10), from: -0.45, to: 0.35, finish: concrete }),
      batter({ foot: toe, head, top: stoneTop, finish: redSlabs, ends: [true, false] }),
      // Its end stands in one plane with the poster wall, with a slanted concrete edge on the stone.
      ({ sink, ground }) => {
        const y = ground(...toe[1]), [a, d] = [toe[1], head[1]];
        sink.face(concrete, [[a[0], y - 0.6, a[1]], [d[0] + 0.02, y - 0.6, d[1]], [d[0] + 0.02, stoneTop, d[1]], [a[0], y + 0.35, a[1]]], [0, 0, 1]);
        const back = (p: Pt, w: number): Pt => [p[0] - 0.486 * w, p[1] - 0.874 * w];
        const [b, c] = [back(a, 0.42), back(d, 0.42)], lift = 0.05;
        sink.face(concrete, [[a[0], y + 0.35 + lift, a[1]], [d[0], stoneTop + lift, d[1]], [c[0], stoneTop + lift, c[1]], [b[0], y + 0.35 + lift, b[1]]], [-0.8, 0.6, 0.4]);
        sink.face(concrete, [[c[0], stoneTop + lift, c[1]], [b[0], y + 0.35 + lift, b[1]], [b[0], y + 0.3, b[1]], [c[0], stoneTop - 0.05, c[1]]], [-0.486, 0, -0.874]);
      },
      batter({ foot: [[609.22, 553.61], toe[0]], head: [nw(0.36), head[0]], top: stoneTop, finish: redSlabs, ends: [true, false] }),
      batter({ foot: [[614.86, 548.71], [608.46, 552.24]], head: [nw(0.66), nw(0.33)], top: stoneTop, finish: redSlabs }),
      batter({ foot: [[622.8, 542.59], [614.26, 547.38]], head: [nw(1), nw(0.62)], top: stoneTop, finish: redSlabs }),
      // Stone under the ribbon windows, on a footing that climbs with the ground.
      batter({ foot: [[612.95, 570.95], [621.35, 585.45]], head: [[613.55, 570.68], [621.78, 584.9]], top: -5.24, finish: redSlabs, rise: 0.3 }),
      batter({ foot: [[622.0, 585.86], [639.3, 585.9]], head: [[622.1, 585.2], [639.3, 585.24]], top: -5.24, finish: redSlabs, rise: 0.3 }),
      ...cases.map((x, i) => board({ at: [x, 565.17 + (x - 607.9) * 0.034], faces: 180, y: -6.45, wide: 0.85, high: 1.35, tone: ([[0.3, 0.45, 0.72], [0.2, 0.22, 0.36], [0.62, 0.3, 0.36], [0.36, 0.6, 0.78]] as const)[i] })),
      // Two low stone seats beside the walk, from the same photograph.
      seat({ from: [594.4, 570.3], to: [598.8, 569.5], high: 0.55 }),
      seat({ from: [603, 573.1], to: [599.1, 577.3], high: 0.55 }),
      board({ at: [598.7, 562.6], faces: 245, y: -6.75, wide: 1.9, high: 0.85, posts: true }),
      plant({ at: [626.9, 577], y: -0.45, size: [1.2, 0.8, 1.2] }),
      vents({ at: [[642, 578], [645.5, 580], [631, 546]], y: -0.45, high: 0.6, radius: 0.12 }),
    ],
  },
  { footprints: [46938901] },
);
