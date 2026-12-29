import { beside, chimney, hallSite, open, paintedWood, punched, row, type Mass, type Opening, type Part, type Row } from "../kit/index.ts";
import { houseHedges } from "./parts/houseHedges.ts";
import { arches, band, door, doorFoot, facade, second, small } from "./parts/sigmaAlphaEpsilonFront.ts";
import { ironwork } from "./parts/sigmaAlphaEpsilonIron.ts";
import { arch, archWindow, brick, casement, cornice, iron, northwest, onEnd, rear, southeast, spot, stone, walls, white } from "./parts/sigmaAlphaEpsilonTrim.ts";
import { patioGrade, roof, yard } from "./parts/sigmaAlphaEpsilonYard.ts";

// Sigma Alpha Epsilon, 1005 Broadway, a flat-roofed house of tan brick. The 2020 scan gives the walls, roof, chimneys and
// landings, photographs of the Broadway front and northwest corner their openings, and one aerial those at the rear,
// good to about 20 cm. The rear window at the northwest corner of the ground floor is hidden by a tree there and comes from the 2021 plan.
const floor = doorFoot;

/** An empty hole for a window drawn by a part, and the plain window that stands in for it from afar. */
function hole(foot: number, wide: number, high: number, where: readonly (readonly [u: number, w: number])[], more: Partial<Opening> = {}, lights: readonly [number, number] = [2, 3]): Row {
  const sill = { finish: onEnd, high: 0.115, out: 0.05, horn: 0.07 };
  const put: Opening = { w: wide, h: high, deep: 0.11, surround: null, sill, fill: { kind: "void" }, ...more };
  return {
    ...row(foot - floor, beside(...where.map(([u, w]) => spot(u, w))), put),
    far: punched({ w: wide - 0.16, h: high, head: more.head, sill: null, surround: more.head ? null : { finish: white, wide: 0.07, out: 0.02 }, sash: { finish: white, frame: 0.09, lights } }),
  };
}
const inStone: Partial<Opening> = { surround: { finish: stone, wide: 0.02, out: 0.028 }, sill: null };
const tall = (foot: number, where: readonly (readonly [number, number])[]) => hole(foot, 2 * arch.half, arch.crown - foot, where, { ...inStone, head: "round", deep: 0.2 }, [2, 4]);
const exit = (foot: number, high: number, wide: number, u: number, w: number, finish: Opening["fill"] & { kind: "doors" }) =>
  row(foot - floor, beside(spot(u, w)), punched({ w: wide, h: high, deep: 0.1, sill: null, surround: { finish: finish.finish, wide: 0.07, out: 0.02 }, fill: finish }));

const at = (us: readonly number[], w: number) => us.map((u) => [u, w] as const), along = (ws: readonly number[], u: number) => ws.map((w) => [u, w] as const);
// Windows of the rear, in pairs, single and small, on both upper floors.
const behind = { pairs: [[17.25, [4.4, 1.63, -1, -5.68]], [14.2, [4.3, 1.65, -0.95, -5.65]]], single: -7.55, small: [[18.12, 0.4], [15.18, 0.42]], bath: [9.22, 8.1, 7], living: 7.5 } as const;
/** The corner photograph sees the front half of the northwest end at a slant. Behind the chimney the 2021 floor plan gives an arch and a bath window on each floor. */
const north = { at: -2.7, top: 16.85, high: 1.25, arches: [-2.7, -8.5], bath: -8 };
/**
 * The southeast end, from an old photograph of the corner fitted to the scan. The 2021 plan has the same three arches and two
 * rows of three. A slit between two of the windows is only in the old picture, so it is left out.
 */
const south = { arches: [-2.35, -5.35, -8.4], at: [-2.35, -5.4, -8.45] };
const tanPaint = paintedWood([0.33, 0.27, 0.19], { worn: 2 });
const stoneDoor = (u: number, wide: number, fill: Opening["fill"]) =>
  row(9.42 - floor, beside(spot(u, walls.rear)), punched({ w: wide, h: 3.05, head: "round", deep: 0.3, sill: null, surround: { finish: stone, wide: 0.32, out: 0.03, stones: 11 }, fill }));

const { front: f, rear: r, northwest: nw, southeast: se } = walls;
const main: Mass = {
  name: "house", outline: [spot(nw, f), spot(se, f), spot(se, r), spot(nw, r)], roof: open(18.72),
  faces: [
    { on: 0, rows: [
      hole(band.foot, band.wide, band.high, at(band.at, f), { ...inStone, deep: 0.16 }), hole(second.foot, second.wide, second.high, at(second.at, f)),
      { ...hole(small.foot, small.wide, small.high, at(small.at, f), {}, [1, 3]) }, tall(8.86, at(arches, f)), tall(doorFoot, at([door], f)),
    ] },
    { on: 3, rows: [
      hole(north.top, 1, north.high, along([north.at], nw)), hole(second.foot, second.wide, second.high, along([north.at], nw)), tall(9, along(north.arches, nw)),
      hole(17.3, 0.6, 0.8, along([north.bath], nw), {}, [1, 1]), hole(14.35, 0.6, 0.85, along([north.bath], nw), {}, [1, 1]),
      exit(16.44, 1.75, 0.88, nw, -4.5, { kind: "doors", finish: tanPaint, leaves: 1, style: "glazed" }), exit(13.52, 1.8, 0.84, nw, -4.4, { kind: "doors", finish: tanPaint, leaves: 1, style: "panelled" }),
    ] },
    { on: 2, rows: [
      ...behind.pairs.map(([foot, us]) => hole(foot, 1.9, 1.26, at(us, r), {}, [4, 3])), ...behind.pairs.map(([foot]) => hole(foot, 0.95, 1.26, [[behind.single, r]])),
      ...behind.small.map(([foot, high]) => hole(foot, 0.56, high, at(behind.bath, r), {}, [1, 1])),
      ...[16.47, 13.57].map((y) => exit(y, 1.95, 0.9, -8.72, r, { kind: "doors", finish: white, leaves: 1, style: "glazed" })),
      tall(9, [[behind.living, r]]), stoneDoor(1.65, 1.6, { kind: "doors", finish: iron, leaves: 2, style: "glazed", leaf: 2.15 }), stoneDoor(-0.9, 1.6, { kind: "doors", finish: iron, leaves: 2, style: "glazed", leaf: 2.15 }),
      stoneDoor(-7, 1.7, { kind: "doors", finish: white, leaves: 2, style: "panelled", leaf: 2.15 }),
    ] },
    { on: 1, rows: [hole(north.top, 1.05, north.high, along(south.at, se)), hole(second.foot, second.wide, second.high, along(south.at, se)), tall(9, along(south.arches, se))] },
  ],
};
const stack = (u: number, w: number, size: readonly [number, number], foot: number, top: number) => chimney({ at: spot(u, w), size, foot, top, turn: 36.5, style: "plain", walls: brick });
const chimneys = [stack(10.52, -6.03, [1.06, 1.45], 8, 21.45), stack(-3.27, -10.65, [1.45, 1.3], 8, 21.15), stack(-9.73, -3.42, [0.94, 0.95], 18.9, 21.4)];

/** Windows that the parts draw in the holes above. */
const windows: Part = ({ sink }) => {
  north.arches.forEach((w, i) => archWindow(sink, northwest.shift(-w), 9, 6 + i));
  south.arches.forEach((w, i) => archWindow(sink, southeast.shift(w), 9, [1, 6, 0][i]));
  archWindow(sink, rear.shift(-behind.living), 9, 2);
  if (sink.far) return;
  casement(sink, northwest.shift(-north.at, north.top), 1, north.high, { kind: 5 });
  casement(sink, northwest.shift(-north.at, second.foot), second.wide, second.high, { kind: 1 });
  casement(sink, northwest.shift(-north.bath, 17.3), 0.6, 0.8, { leaves: 1, rows: 1 });
  casement(sink, northwest.shift(-north.bath, 14.35), 0.6, 0.85, { leaves: 1, rows: 1 });
  south.at.forEach((w, i) => {
    casement(sink, southeast.shift(w, north.top), 1.05, north.high, { kind: [4, 0, 6][i] });
    casement(sink, southeast.shift(w, second.foot), second.wide, second.high, { kind: [3, 7, 1][i] });
  });
  for (const [foot, us] of behind.pairs) {
    for (const u of us) for (const s of [-1, 1]) casement(sink, rear.shift(-u + s * 0.475, foot), 0.95, 1.26, { kind: Math.round(Math.abs(u * 7 + foot)) % 8 });
    casement(sink, rear.shift(-behind.single, foot), 0.95, 1.26);
  }
  for (const [foot, high] of behind.small) for (const u of behind.bath) casement(sink, rear.shift(-u, foot), 0.56, high, { leaves: 1, rows: 1 });
};

// Low shrubs beside the patio, from the northwest photograph and low returns in the scan.
// Each entry gives u, w, height and radius. Depths and the shapes of the crowns are estimates.
const shrubs = [
  [2.5, 4.1, 0.78, 0.68], [5.8, 2.6, 1, 0.82], [-6.1, 2.35, 0.95, 1.05], [-2.1, 3.75, 0.8, 0.7],
  [6.5, 1.4, 0.42, 0.6], [8.2, 1, 0.42, 0.5], [5, 4.4, 0.5, 0.57], [-4.4, 3.7, 0.4, 0.85],
];
export const sigmaAlphaEpsilon = hallSite({
  name: "Sigma Alpha Epsilon", floor, walls: brick, masses: [main, ...chimneys],
  parts: [({ sink }) => { cornice(sink); roof(sink); facade(sink); ironwork(sink); }, windows, yard],
}, {
  footprints: ["way/210256190"], ownWalls: true, grade: patioGrade,
  rings: [main, ...chimneys.slice(0, 2)].map(({ outline }) => outline.map(([x, z]) => ({ x, z }))),
  low: shrubs.map(([u, w, , radius]) => {
    const [x, z] = spot(u, w), r = radius * 0.5;
    return [{ x: x - r, z: z - r }, { x: x + r, z: z - r }, { x: x + r, z: z + r }, { x: x - r, z: z + r }];
  }),
  props: (ground) => {
    const crowns = shrubs.map(([u, w, h, radius]) => {
      const [x, z] = spot(u, w), foot = ground(x, z);
      return { west: x - radius, east: x + radius, north: z - radius, south: z + radius, foot, top: foot + h, rounded: true };
    });
    // Overlap a taller centre and two lower clumps. Keep one rounded crown at a distance.
    const close = crowns.flatMap(({ west, east, north, south, foot, top }) => {
      const x = (west + east) / 2, z = (north + south) / 2, r = east - x;
      return [[0, 0, 0.64, 1], [0.54, 0.26, 0.44, 0.76], [-0.51, -0.32, 0.48, 0.83]].map(([dx, dz, size, high]) => ({
        west: x + (dx - size) * r, east: x + (dx + size) * r, north: z + (dz - size) * r, south: z + (dz + size) * r,
        foot, top: foot + (top - foot) * high,
      }));
    });
    return { group: houseHedges(close, crowns, 36) };
  },
});
