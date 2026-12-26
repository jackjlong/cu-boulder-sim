import { beside, block, box, facing, hallSite, open, punched, row, turnedShaft, type FaceSpec, type Mass, type Pt } from "../kit/index.ts";
import { deck, dresser, grille, joints, pane, posts, recess, spot, stone, tiles, withCourt } from "./parts/engineering.ts";

// Engineering Center Office Tower, 1965. Four office blocks turn around a tall core, each with a stair of its own.
// Outline: survey way/205668780. Roofs: laser scan, 2020. Windows: photographs west2013, tower2025 and plaza2006, and the
// aerial of 2019, cameras solved to about 0.2 m. The north faces and the glass under the blocks are partly hidden: GUESS.

const floor = -13.7; // scan: the east court
const under = -7.65; // photo: where the offices end, over a storey of glass that stands back
const storeys = (top: number, count: number) => Array.from({ length: count }, (_, i) => top - 3.09 * i);
const west = storeys(11.5, 6), south = storeys(8.45, 5); // photo: heads of the glass. The south and east blocks are one floor lower
const own = dresser(floor);
const { dress } = own;
/** A window near each end and a pair in the middle. */
const four = (a: number, b: number) => [a + 1.35, (a + b) / 2 - 0.78, (a + b) / 2 + 0.78, b - 1.35];
/** The square lights of a stair, one on each landing. */
const landings = (stretch: Parameters<typeof pane>[1], tops: readonly number[]) => tops.map((top) => pane(floor, stretch, top - 1.8, top));

const glassUnder = (name: string, w: number, e: number, n: number, s: number, ways: readonly ("n" | "e" | "s" | "w")[]): Mass => ({
  name: name + ", glass storey", outline: box(w, e, n, s), roof: open(under + 0.05), walls: "boards",
  bases: [{ to: 2.95, finish: "boards", out: 0 }],
  faces: ways.map((way): FaceSpec => {
    const stretch = [way, { n, e, s, w }[way], way === "n" || way === "s" ? w : n, way === "n" || way === "s" ? e : s] as const;
    return { on: way, rows: [...recess(floor, [stretch], -13.5, -10.9), ...recess(floor, [stretch], -10.4, under - 0.1)].flatMap(({ rows }) => rows ?? []) };
  }),
});
const corners = (w: number, e: number, n: number, s: number): Pt[] => [[w + 0.24, n + 0.24], [e - 0.24, n + 0.24], [e - 0.24, s - 0.24], [w + 0.24, s - 0.24]];

const slot = (w: number, h: number) => punched({ w, h, deep: 0.25, surround: null, sill: null, fill: { kind: "louvre", finish: "metal", pitch: 0.25 } });

export const engineeringTower = hallSite(
  {
    name: "Engineering Center Office Tower",
    floor,
    walls: "boards",
    masses: [
      ...withCourt({
        name: "core",
        bands: joints(floor, 18.0),
        faces: [
          { on: "s", bands: joints(floor, 18.0), rows: [grille(floor, ["s", 159.6, 646.4, 647.9], 16.6, 18.0)] },
          { on: "e", rows: [grille(floor, ["e", 650.7, 148, 150.45], 16.05, 18.3)] },
        ],
      }, [638.1, 650.7, 146.6, 159.6], [644.1, 26.76, 152.7, 26.7, 0], [639.2, 648.2, 152.8, 156.8], {
        low: 20.65, court: 25.06, // scan: the roof is 30.2 at the south and 23.9 at the north
        upper: {
          s: [
            { on: "s", rows: [grille(floor, ["s", 159.6, 638.5, 643.85], 22.35, 24.8, 5), grille(floor, ["s", 159.6, 644.65, 649.9], 22.35, 24.8, 5), row(27.5 - floor, beside([646.45, 159.6], [647.7, 159.6], [649, 159.6]), slot(0.32, 1.9))] },
            { on: "w", rows: [row(22.55 - floor, beside(spot("w", 638.1, 158.19)), slot(0.98, 3))] },
          ],
          w: [{ on: "w", rows: [row(22.55 - floor, beside(...[152.85, 154.4, 156.19].map((z) => spot("w", 638.1, z))), slot(0.98, 3))] }],
          e: [{ on: "e", rows: [row(22 - floor, beside(...[153.7, 155.3, 156.9].map((z) => spot("e", 650.7, z))), slot(0.34, 1.9))] }],
        },
      }),
      {
        name: "west block", outline: box(625.5, 639, 141.8, 153.4), roof: tiles([631.3, 15.43, 147.7, 26.4, 0]),
        faces: [
          // Photo: this block stands on the plaza, so its stone runs down one floor more.
          { on: "s", rows: [...dress(["s", 153.4, 625.5, 638.1], storeys(11.5, 7), four(625.5, 638.1)), pane(floor, ["s", 153.4, 627.5, 630.7], 13.35, 15.55, 2), pane(floor, ["s", 153.4, 633.6, 636.8], 13.35, 15.55, 2)] },
          { on: "n", rows: dress(["n", 141.8, 625.5, 638.1], storeys(11.5, 7), four(625.5, 638.1)) },
          { on: "w", rows: [...dress(["w", 625.5, 149.85, 153.4], storeys(11.5, 7), [], { ends: [0.05, 0.9] }), ...dress(["w", 625.5, 141.8, 146.95], storeys(11.5, 7), [], { ends: [0.42, 0.05] })] },
        ],
      },
      {
        name: "west stair", outline: box(619.5, 626, 146.95, 149.85), roof: tiles([622.4, 16.73, 147.8, 25.2, 180]),
        bands: joints(floor, 12.0, 8.9, 5.8, 2.7, -0.4, -3.5, -7.0),
        faces: [{ on: "w", bands: joints(floor, 12.0, 8.9, 5.8, 2.7, -0.4, -3.5, -7.0), rows: landings(["w", 619.5, 147.6, 149.4], [13.65, 10.55, 7.5, 4.1, 1.3, -2.1, -5.8]) }],
      },
      ...withCourt({
        name: "south block", foot: under, soffit: "boards",
        faces: [
          { on: "e", rows: dress(["e", 644.3, 159.6, 172.25], south, [160.95, 165.15, 166.7, 170.9]) },
          { on: "w", rows: dress(["w", 632.85, 159.6, 172.25], south, [160.9, 165.15, 166.7, 170.9]) },
          { on: "s", rows: [...dress(["s", 172.25, 632.85, 638.1], south, [], { ends: [0.42, 0.05] }), ...dress(["s", 172.25, 641.2, 644.3], south, [], { ends: [0.05, 0.42] })] },
        ],
      }, [632.85, 644.3, 158.6, 172.25], [639, 12.29, 166.4, 26.2, 180], [636.2, 641.2, 166.2, 169.8], { low: 9.05, court: 9.56 }),
      {
        name: "south stair", outline: box(638.1, 641.2, 171, 178), roof: tiles([639, 12.29, 166.4, 26.2, 180]),
        bands: joints(floor, 1.6, -1.5, -4.6),
        faces: [{ on: "s", rows: landings(["s", 178, 638.8, 640.5], [4.2, 1.1, -2, -5.1]) }],
      },
      {
        name: "east block", outline: box(650, 662.6, 152.9, 165.55), foot: under, soffit: "boards", roof: tiles([656.9, 12.73, 159.4, 26.6, 180]),
        faces: [
          { on: "s", rows: dress(["s", 165.55, 650, 662.6], south, [651.3, 655.5, 657.02, 661.3]) },
          { on: "w", rows: dress(["w", 650, 159.6, 165.55], south, [162.6]) },
          { on: "n", rows: dress(["n", 152.9, 655.3, 662.6], storeys(8.45, 5), [659]) },
        ],
      },
      {
        name: "east laboratory", outline: box(661.6, 674.9, 152.9, 165.55), roof: tiles([669, 3.65, 159.5, 26.4, 0]),
        faces: [
          { on: "s", rows: [pane(floor, ["s", 165.55, 663.9, 667.1], 0.85, 3.1, 2), pane(floor, ["s", 165.55, 670.1, 673.3], 0.85, 3.1, 2), ...dress(["s", 165.55, 662.6, 674.9], [-0.95, -4.04, -7.13], [664.1, 667.4, 668.92, 673.5])] },
          { on: "e", rows: [stone(floor, ["e", 674.9, 162, 165.1], -3.1, -0.66), stone(floor, ["e", 674.9, 162, 165.1], -6.15, -3.75)] },
        ],
      },
      {
        name: "east stair", outline: box(674, 680.9, 158.8, 161.9), roof: tiles([677.1, 4.64, 159.6, 25.9, 180]),
        faces: [{ on: "e", rows: landings(["e", 680.9, 159.45, 161.25], [1.1, -2.28, -5.4]) }],
      },
      ...withCourt({
        name: "north block", foot: under, soffit: "boards",
        faces: [
          { on: "e", rows: dress(["e", 655.25, 134.55, 147.35], west, four(134.55, 147.35)) },
          { on: "w", rows: dress(["w", 643.8, 134.55, 146.6], west, [135.5, 140.1, 141.65]) },
          { on: "n", rows: [...dress(["n", 134.55, 650.25, 655.25], west, [653.9], { ends: [0.05, 0.42] }), ...dress(["n", 134.55, 643.8, 647.3], west, [], { ends: [0.42, 0.05] })] },
        ],
      }, [643.8, 655.25, 134.55, 148], [649.5, 15.27, 140, 26.2, 0], [646.8, 652.8, 137.2, 140.2], { low: 12.15, court: 12.59 }),
      {
        name: "north stair", outline: box(647.3, 650.2, 128.5, 136), roof: tiles([649.5, 15.27, 140, 26.2, 0]),
        faces: [{ on: "n", rows: landings(["n", 128.5, 647.85, 649.65], [7.2, 4.1, 1, -2.1, -5.2, -8.3]) }],
      },
      { name: "lobby between the blocks", outline: box(643.5, 651, 158, 165.8), roof: deck(-6.3), faces: [{ on: "s", rows: [pane(floor, ["s", 165.8, 644.8, 649.6], -13.4, -7.2, 4)] }] },
      glassUnder("south block", 633.3, 643.85, 159, 171.8, ["w", "s", "e"]),
      glassUnder("east block", 650.8, 663, 153.35, 165.1, ["n", "s", "w"]),
      glassUnder("north block", 644.25, 654.8, 135, 147.5, ["n", "e", "w"]),
    ],
    parts: [
      own.hoods,
      // Photo of 2025: pale fins stand in the vents of the west face.
      ({ sink }) => { for (const z of [152.85, 154.4, 156.19, 158.19]) block(sink, "concrete", facing(638.1, 0, z, 270), [-0.25, 0.25], [22.85, 25.4], [-0.2, 0.22]); },
      ({ sink }) => { if (!sink.far) turnedShaft(sink, "steel", [639.3, 28.8, 157.3], [[0, 0.05], [3, 0.04], [6.8, 0.02]], 6); },
      posts([...corners(632.85, 644.3, 159.6, 172.25).slice(2), [633.09, 159.84], ...corners(650.35, 662.6, 152.9, 165.55).slice(2), ...corners(643.8, 655.25, 134.55, 147.35)], floor - 0.8, under + 0.02),
    ],
  },
  { footprints: ["Engineering Center Office Tower"] },
);
