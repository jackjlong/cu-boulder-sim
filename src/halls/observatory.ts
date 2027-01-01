import { arc, beside, blocks, box, flat, glassDoors, hallSite, panel, plant, punched, row, scanned, turnedShaft, vents, woodDoors, type FaceSpec, type Mass, type Opening, type Pt, type ScanPlane } from "../kit/index.ts";
import { rim, roseSlabs, slitDome } from "./parts/kittredge.ts";

// Sommers-Bausch Observatory, 1953. A round house of thin stone under a skirt of tile, with a white dome that turns, a
// south wing with a single slope and a low deck for telescopes on the east. Outline: survey way/46938893. Heights: laser
// scan, 2020. Dome, north doors and round windows: photograph on Wikimedia Commons (refs observatory.jpg), camera solved to
// about 0.3 m. East porch: photograph OBSV-obsv-cu, sizes only. South and west sides are in no photograph and are guesses.

const floor = 2.15; // scan: the paving at the north doors
const up = (y: number) => y - floor;
const HUB: Pt = [670.4, 552], WALL = 9.4;

// The skirt of tile is a cone. The scan has 5.7 at the wall and 8 at the dome.
const cone: ScanPlane[] = [270, 285, 300, 315, 330, 345, 15, 30, 45, 60, 75].map((b) => {
  const [[x, z]] = arc(...HUB, WALL, b, b, 1);
  return [x, 5.72, z, 23.5, b];
});
const north: ScanPlane = [670.57, 6.18, 544.11, 22.9, 0], east: ScanPlane = [676.55, 6.66, 556.47, 23.8, 90];

const blind: Opening = punched({ w: 1.1, h: 1.9, deep: 0.2, surround: null, sill: { high: 0.1, out: 0.05, finish: "concrete" }, fill: { kind: "sash", frame: 0.05, lights: [1, 7], bar: 0.02 } });
const sash: Opening = punched({ w: 1.35, h: 1.55, deep: 0.16, surround: null, sill: { high: 0.1, out: 0.05, finish: "concrete" }, fill: { kind: "sash", frame: 0.07, lights: [1, 1], hung: true } });
const redPaint = blocks({ high: 60, long: 90, gap: 0, rough: 0, vary: 0, joint: [0.24, 0.045, 0.03], mix: [{ color: [0.24, 0.045, 0.03], share: 1 }] });

const west = arc(...HUB, WALL, 270, 330, 5), eastArc = arc(...HUB, WALL, 24, 66, 4);
const round: Pt[] = [...west, [666.6, 543.6], [666.6, 541.75], [673.3, 541.75], [673.4, 543.1], ...eastArc, [679.4, 549.2], [679.4, 562.9], [671, 562.9], [670, 556.4], [666.4, 555], [665, 552]];
const windows = (sides: number[]): FaceSpec[] => sides.map((on) => ({ on, rows: [row(up(3.05), (l) => [l / 2], blind)] }));

const dark = { gutter: "metal", edge: "metal", soffit: "boarding", over: 0.65, overRake: 0.4, thick: 0.16 } as const;

export const observatory = hallSite(
  {
    name: "Sommers-Bausch Observatory",
    floor,
    walls: roseSlabs,
    masses: [
      {
        name: "round house", outline: round, roof: scanned([...cone, north, east], { ...dark, flatAt: 7.95, flatCover: "gravel" }),
        faces: [
          ...windows([1, 3, 10, 11, 12]),
          { on: 7, rows: [row(up(2.21), beside([669.2, 0]), woodDoors({ w: 1.55, h: 2.4, deep: 0.25, surround: null, doors: { finish: redPaint } }))] },
          {
            on: 15,
            rows: [
              row(up(2), beside([0, 552.4]), { w: 3.4, h: 2.75, surround: null, fill: { kind: "room", deep: 2.2, ceiling: "boarding", back: [{ at: 1.7, put: glassDoors({ w: 1.9, h: 2.5, surround: null, doors: { leaf: 2.1 } }) }] } }),
              row(up(3), beside([0, 556.3]), sash),
            ],
          },
        ],
      },
      {
        name: "south wing", outline: box(662.2, 674.2, 562, 570.8), roof: scanned([[668.07, 7.01, 566.72, 11.8, 180], [665.38, 7.24, 562.16, 12.3, 0]], { cover: "gravel", over: 0.7, overRake: 0.4, gutter: "metal", edge: "metal", caps: null, thick: 0.18 }),
        faces: [
          { on: "s", rows: [row([up(1), up(3.9)], [2.2, 5.2, 8.2, 11], sash)] },
          { on: "w", rows: [row([up(1), up(3.9)], [2.6, 6.2], sash)] },
        ],
      },
      { name: "lift head", outline: box(670.6, 673.4, 559.9, 562.4), foot: 7, walls: "limestone", roof: flat({ y: 9.05 }) },
      // Scan: the deck is at 3.9, with a wall on its south edge.
      {
        name: "deck", outline: box(673.5, 690.4, 560, 569.9), walls: roseSlabs, roof: flat({ y: 3.87, cover: "concrete", coping: "concrete" }),
        faces: [{ on: "e", rows: [row(up(1), [2.5, 6.5], panel({ w: 1.4, h: 1.4, fill: { kind: "sash" } }))] }],
      },
    ] as Mass[],
    parts: [
      slitDome({ at: [670.1, 552], radius: 4, foot: 7.4, spring: 8.4, slit: 52, hatches: [[8, 24], [338, 24]] }),
      rim({ path: [[679.4, 560], [690.4, 560], [690.4, 569.9], [674.2, 569.9]], from: 3.87, to: 5.6, thick: 0.3, finish: roseSlabs }),
      ...[[683, 564], [686.5, 563.5], [686.5, 567.2]].map(([x, z]) => plant({ at: [x, z], y: 3.87, size: [0.7, 0.95, 0.7], kind: "house", finish: "concrete" })),
      vents({ at: [[674.6, 545.4]], y: 6.6, high: 0.75, radius: 0.1 }),
      vents({ at: [[672.6, 543.7], [676.9, 548.6]], y: 6.2, high: 0.7, radius: 0.07 }),
      // The flue on the north slope has a head like an H.
      ({ sink }) => {
        if (sink.far) return;
        const [x, y, z] = [667.6, 5.9, 544.2];
        turnedShaft(sink, "steel", [x, y - 0.4, z], [[0, 0.09], [1.6, 0.09]], 10);
        for (const s of [-1, 1]) turnedShaft(sink, "steel", [x + s * 0.24, y + 0.95, z], [[0, 0.11], [0.62, 0.11]], 10, true);
        turnedShaft(sink, "steel", [x, y + 1.15, z], [[0, 0.1], [0.12, 0.3], [0.2, 0.1]], 10);
      },
    ],
  },
  { footprints: [46938893], asDrawn: true },
);
