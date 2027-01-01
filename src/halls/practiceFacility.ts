import { beside, box, flat, glassDoors, hallSite, ribbon, row, serviceDoor, type Mass } from "../kit/index.ts";
import { duct, joints, pane, run, solar, stone, tiles } from "./parts/engineering.ts";

// Basketball and Volleyball Practice Facility, 2011: a tall concrete gym north of the Events Center, with a lower wing of
// stone and tile on Regent Drive. Outline: survey way/206682696. Roofs: laser scan, 2020. Roof, panels and south and east
// sides: the aerial of the Events Center published in 2018. The street sides are plain: GUESS.

const floor = -12.8;
const up = (y: number) => y - floor;
const strip = (w: number, h: number, cols: number) => ribbon({ w, h, cols, deep: 0.14, stone: 0.08, sill: null, fill: { kind: "sash", frame: 0.06, transom: 0.4, glass: "glassOffice" } });
const wing = (z: number) => run(834, 8, 4.1).filter((x) => x < 864).flatMap((x) => [pane(floor, ["n", z, x - 0.8, x + 0.8], -11.2, -9.2, 2), pane(floor, ["n", z, x - 0.8, x + 0.8], -7.6, -5.4, 2)]);

const masses: Mass[] = [
  {
    name: "gym", outline: box(865.3, 894.2, 353.5, 390.2), roof: flat({ y: -0.12, parapet: 0.42, cover: "concrete", coping: "concrete" }),
    faces: [
      { on: "n", rows: [row(up(-5.2), beside([875.2, 353.5]), strip(16.5, 2.6, 11)), stone(floor, ["n", 353.5, 866.4, 884.4], -17.6, -11.4)] },
      { on: "e", bands: joints(floor, -4.4, -8.6), rows: [row(up(-12.65), beside([894.2, 383.6]), serviceDoor({ w: 1, h: 2.2 }))] },
    ],
  },
  { name: "stone corner", outline: box(884.85, 895, 351.35, 357.1), walls: "sandstoneThin", roof: flat({ y: -1.75, parapet: 0.12, coping: "concrete" }), faces: [{ on: "n", rows: [row(up(-14), beside([889.9, 351.35]), strip(3.4, 9.5, 2))] }] },
  { name: "south strip", outline: box(865.3, 888.9, 389.6, 392), roof: flat({ y: -2.58, parapet: 0.12, coping: "concrete" }) },
  // The wing on the drive: two long tile roofs with a flat roof between them.
  { name: "north roof, west end", walls: "sandstoneThin", outline: box(830.8, 843.8, 348.9, 356.9), roof: tiles([849.63, -2.816, 351.35, 31.8, 0], [835.83, -2.246, 355.23, 30.4, 180]), faces: [{ on: "n", rows: wing(348.9).slice(0, 6) }, { on: "w", rows: [pane(floor, ["w", 830.8, 351.9, 353.9], -7.6, -5, 2)] }] },
  { name: "north roof", walls: "sandstoneThin", outline: box(843.8, 865.5, 348.9, 354.3), roof: tiles([849.63, -2.816, 351.35, 31.8, 0]), faces: [{ on: "s", walls: "concrete" }, { on: "n", rows: wing(348.9).slice(6) }] },
  { name: "south roof", walls: "sandstoneThin", outline: [[827.8, 371.2], [865.5, 371.2], [865.5, 379.3], [841, 379.3], [841, 381.2], [827.8, 381.2]], roof: tiles([846.02, -1.865, 374.21, 31.6, 0], [841.65, -0.932, 378.74, 30.5, 180]), faces: [{ on: 5, rows: [pane(floor, ["w", 827.8, 377.2, 379.4], -4.2, -2.4, 2)] }] },
  { name: "middle", walls: "sandstoneThin", outline: box(831, 865.5, 354, 371.5), roof: flat({ y: -4.77, parapet: 0.38, cover: "gravel", coping: "concrete" }) },
  { name: "south deck", walls: "sandstoneThin", outline: [[835.2, 379], [865.5, 379], [865.5, 385.6], [844.2, 385.6], [842.1, 387.4], [835.2, 380.4]], roof: flat({ y: -2.55, parapet: 0.12, cover: "gravel", coping: "concrete" }) },
  // Low roofs at the street.
  {
    name: "entry", walls: "sandstoneThin", outline: box(825.6, 831.3, 357, 371.5), roof: tiles([828.27, -7.109, 364.24, 26.3, 270]),
    faces: [{ on: "w", rows: [row(up(-12.55), beside([825.6, 364.62]), glassDoors({ w: 5.6, h: 3.3, deep: 0.25, surround: null, doors: { leaves: 2, leaf: 2.3, upper: [4, 1], finish: "metal" } }))] }],
  },
  { name: "south gable", walls: "sandstoneThin", outline: box(820.2, 829.4, 368.6, 376.5), roof: tiles([823.9, -6.479, 370.94, 33.4, 0], [823.26, -5.797, 374.91, 31.8, 180]), faces: [{ on: "w", rows: [pane(floor, ["w", 820.2, 371.2, 374.2], -11, -8.2, 3)] }] },
  { name: "north gable", walls: "sandstoneThin", outline: box(824.2, 831.3, 353.3, 360.5), roof: tiles([826.75, -6.327, 354.96, 31.4, 0], [826.15, -6.788, 357.88, 33.3, 180]), faces: [{ on: "w", rows: [pane(floor, ["w", 824.2, 355.3, 358.1], -11, -8.6, 3)] }] },
];

export const practiceFacility = hallSite(
  {
    name: "Basketball and Volleyball Practice Facility", floor, walls: "boards", masses,
    parts: [
      solar(-0.1, [[868.4, 890.9, 354.6, 388.4]], [[873.2, 875, 358.5, 360], [885, 888.4, 358.2, 361.7], [873.2, 875, 376.3, 379.9], [885, 888.6, 376.5, 380.3]]),
      solar(-4.75, [[846, 864.4, 358.2, 370.6], [833.4, 846, 364.4, 370.6]]),
      duct(885.8, 887.8, 359, 361, -0.12, 0.35, "limestone"), duct(885.8, 887.8, 377.4, 379.4, -0.12, 0.35, "limestone"),
      duct(860.2, 862, 386, 389, -8, 0.3, "limestone"),
    ],
  },
  { footprints: [206682696], asDrawn: true },
);
