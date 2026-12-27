import { box, flat, punched, ribbon, row, scanned, type Mass, type Opening } from "../kit/index.ts";
import { openHall } from "./parts/science.ts";

// Cooperative Institute for Research in Environmental Sciences (CIRES), 1987. Outline: survey way/205305291. Roofs: laser
// scan, 2020. The survey gives this name only to the link between Ekeley and Cristol, which stands over an open passage.
// The gabled front most people know as CIRES is the south-east block of the Ekeley outline.
// One solved photograph, CIRES-cires-cu (to 0.2 m), for the north half of the east side.
// Guesses: the south half of the east side, the west side, and the walls inside the passage.

const floor = 1.4;
const up = (y: number) => y - floor;
const stone = "limestone" as const, concrete = "concrete" as const;
const W = -56.85, E = -44.4, N = 89.8, S = 108.15, head = 6.42;
const flush = { finish: stone, wide: 0.02, head: 0.3, out: 0.03, foot: true } as const;
const opening = (w: number, h = 2.6, more: Partial<Opening> = {}): Opening => punched({ w, h, deep: 0.35, surround: flush, sill: null, fill: { kind: "sash", frame: 0.06, lights: [2, 3] }, ...more });
const strip = (w: number, cols: number) => ribbon({ w, h: 1.95, cols, stone: 0.07, stoneFinish: "metal", surround: { finish: stone, wide: 0.05, head: 0.02, out: 0.04, foot: true }, sill: null, fill: { kind: "sash", frame: 0.05, lights: [1, 2] } });

// Openings of the passage from the north, as the photograph gives them: narrow and wide by turns.
const gaps = [[91.27, 93.12], [94.46, 97.56], [99.3, 100.72], [101.7, 104.8]] as const;
const piers = [[N, gaps[0][0]], [gaps[0][1], gaps[1][0]], [gaps[1][1], gaps[2][0]], [gaps[2][1], gaps[3][0]], [gaps[3][1], S]] as const;
const legs = (w: number, e: number, name: string): Mass[] => piers.map(([n, s], i) => ({ name: name + " pier " + (i + 1), outline: box(w + 0.03, e - 0.03, n + 0.03, s - 0.03), roof: flat({ y: head + 0.35 }) }));

export const cires = openHall(
  {
    name: "Cooperative Institute for Research in Environmental Sciences Building", floor, walls: "sandstoneThin",
    masses: [
      {
        name: "link", foot: head, soffit: concrete,
        outline: [[W, N], [E, N], [E, S], [W, S], [W, 105.7], [-60.25, 105.7], [-60.25, 92.45], [W, 92.45]],
        roof: scanned([[-46.49, 14.77, 99.61, 21.9, 90], [-58, 14.94, 99.39, 22.4, 270], [-52, 15.35, 99, 0, 0]], { over: 0.45, edge: "metal" }),
        faces: [
          // Seen from outside the left end of the east side is the south.
          { on: 1, rows: [row(up(7.8), [(gaps[0][0] + gaps[0][1]) / 2, 96, 100.02, 103.25].map((z) => S - z).slice(0, 1), opening(1.95)), row(up(7.8), [S - 96, S - 103.25], opening(2.9, 2.6, { fill: { kind: "sash", frame: 0.06, lights: [3, 3] } })), row(up(7.8), [S - 100.02], opening(1.5)), row(up(11.75), [(S - N) / 2], strip(16.6, 10))] },
          { on: 5, rows: [row(up(7.8), [1.35, 11.9], opening(1.5)), row(up(11.1), [1.35, 11.9], opening(1.5, 1.9))] },
        ],
      },
      { name: "link deck", outline: box(-55.9, -48.05, N + 0.02, S - 0.02), foot: 15, walls: "metal", roof: flat({ y: 15.5, parapet: 0.08, coping: "metal" }) },
      {
        name: "west bay", foot: head, soffit: concrete, walls: concrete, outline: [[-60.2, 94.96], [-60.2, 102.88], [-61.5, 101.14], [-61.6, 97.34]], roof: flat({ y: 11.85, parapet: 0.15, coping: stone }),
        faces: [{ on: 2, rows: [row([up(7.4), up(9.7)], [1.9], ribbon({ w: 3.2, h: 1.7, cols: 3, sill: null, surround: null }))] }, { on: [1, 3], rows: [row([up(7.4), up(9.7)], [1.3], ribbon({ w: 1.7, h: 1.7, cols: 2, sill: null, surround: null }))] }],
      },
      ...legs(E - 1.05, E, "east"), ...legs(W, W + 1.05, "west"),
      ...[92.45, 98, 104.6].map((z, i) => ({ name: "bay pier " + (i + 1), outline: box(-60.22, -59.2, z + 0.03, z + 1.1), roof: flat({ y: head + 0.35 }) })),
      // Photo: a dark wall stands inside the passage, south of the open way through.
      { name: "stair in the passage", outline: box(-53.6, -48, 97.9, S - 0.03), roof: flat({ y: head + 0.35 }) },
    ],
    parts: [],
  },
  { footprints: ["Cooperative Institute for Research in Environmental Sciences Building"], clearPlanted: [[-44, -12, 86, 97]] },
);
