import { houseWalks } from "../houseWalks.ts";
import {
  beside, block, blocks, box, facing, gable, hallSite, middle, open, punched, row, serviceDoor,
  type Finish, type Mass, type Part, type Pt,
} from "../kit/index.ts";
import type { Specimen } from "../site.ts";
import { ENTRY, entry, porch, shutter, soldiers, wallVent } from "./parts/alphaChiOmegaFront.ts";
import { portico } from "./parts/alphaChiOmegaPortico.ts";
import { ducts, flatRoof } from "./parts/alphaChiOmegaRoof.ts";
import { frontWalk } from "./parts/frontWalk.ts";

// 1162 12th Street. Walls, parapet, portico roof and the sills of all three floors come from the May 2020 laser scan.
// The front follows a winter view from the northwest. Dark shutters and mouldings follow the 2019 photographs.
const west = -543.46, east = -520.12, north = 9.96, south = 36.2, top = 20.97;
const floor = 12.94, front = facing(west, floor, 23.08, 270);
const white: Finish = "whitePaint";
const red = blocks({
  high: 0.068, long: 0.203, gap: 0.01, rough: 0.03, vary: 0.09, joint: [0.35, 0.285, 0.23],
  mix: [{ color: [0.178, 0.059, 0.038], share: 6 }, { color: [0.115, 0.044, 0.032], share: 4 }, { color: [0.255, 0.088, 0.052], share: 1 }],
});
const solid = (color: readonly [number, number, number]) => blocks({ high: 30, long: 30, gap: 0, rough: 0.02, vary: 0, joint: color, mix: [{ color, share: 1 }] });
const lintel = { brick: solid([0.145, 0.05, 0.034]), mortar: solid([0.35, 0.285, 0.23]) };
const navy = solid([0.032, 0.045, 0.07]);
const shingles = blocks({
  high: 0.14, long: 0.32, gap: 0.006, rough: 0.4, vary: 0.25, joint: [0.018, 0.017, 0.017],
  mix: [{ color: [0.05, 0.047, 0.046], share: 3 }, { color: [0.034, 0.032, 0.033], share: 2 }],
});

// Sliding windows in white frames. The lowest row is shorter, as in the winter view.
const slider = (h: number) => punched({
  w: 1.62, h, cols: 2, deep: 0.09, stone: 0.05, stoneFinish: white, surround: { finish: white, wide: 0.09, out: 0.03 },
  sill: { finish: white, high: 0.09, out: 0.05, horn: 0.09 }, sash: { finish: white, frame: 0.045, lights: [1, 1] },
});
const tallOne = slider(1.1), low = slider(0.86);
const rows = (at: ReturnType<typeof beside>) => [row([5.08, 2.23], at, tallOne), row(0, at, low)];
const bays = [-10.33, -6.1, 6.1, 10.33];
const along = (...xs: number[]) => beside(...xs.map((x): Pt => [x, north]));
const main: Mass = {
  name: "house", outline: box(west, east, north, south), roof: open(top - 0.13),
  faces: [
    { on: "w", rows: [
      ...rows(middle(...bays)),
      row(0, middle(), { w: ENTRY.wide, h: ENTRY.high, deep: 0.2, surround: null, sill: null, fill: { kind: "void" } }),
      row(2.8, middle(), punched({
        w: 1.94, h: 2, cols: 2, deep: 0.12, stone: 0.06, stoneFinish: white, sill: null,
        surround: { finish: white, wide: 0.12, out: 0.035, moulded: true }, sash: { finish: white, frame: 0.07, lights: [1, 1] },
      })),
    ] },
    // The scan shows the sills here. Nobody photographed these walls, so the windows repeat the front without shutters.
    { on: ["n", "s"], rows: rows(along(-541.2, -536.7, -532.1, -527.4, -522.9)) },
    { on: "e", rows: rows(beside([east, 12.4], [east, 20], [east, 24.4], [east, 30], [east, 34.2])) },
  ],
};
// Scan: a low gabled porch at the back. Its walls and door are a guess.
const backPorch: Mass = {
  name: "back porch", outline: box(east - 0.2, -517.85, 14.35, 18.65),
  roof: gable({ eave: 14.28, ridge: 14.87, along: "e", over: 0.12, overRake: 0.12, thick: 0.12, cover: shingles, edge: white, gutter: null, caps: null }),
  faces: [{ on: "e", rows: [row(-1.45, middle(), serviceDoor({ doors: { finish: "metal" } }))] }],
};
const stairHouse: Mass = {
  name: "roof stair", outline: box(-525.2, east - 0.35, 15.2, 18.15), foot: 20, roof: open(22.68),
  faces: [{ on: "w", rows: [row(7.55, middle(0.6), serviceDoor({ doors: { finish: "metal" }, h: 1.95 }))] }],
};

const deck = (x: number) => 20.44 - 0.0151 * (x + 543);
const facade: Part = ({ sink, ground }) => {
  portico(sink, front, shingles);
  entry(sink, front);
  for (const u of bays) {
    for (const [foot, high, head] of [[5.01, 1.28, 6.27], [2.16, 1.28, 3.42], [-0.07, 1.02, 0.95]]) {
      for (const s of [-1, 1]) shutter(sink, front.shift(u + s * 1.2, foot), 0.46, high, navy);
      soldiers(sink, front.shift(u, head + 0.01), 0.92, lintel);
    }
    // One is clear below each window of the north bay. The rest repeat it.
    for (const v of [4.12, 1.25]) wallVent(sink, front.shift(u, v));
  }
  for (const s of [-1, 1]) shutter(sink, front.shift(s * 1.36, 2.8), 0.46, 2.08, navy);
  soldiers(sink, front.shift(0, 4.92), 1.08, lintel, 0.15);
  block(sink, "metal", facing(-522.65, 0, 16.7, 0), [-2.62, 2.62], [22.66, 22.74], [-1.52, 1.52], { back: true });
  if (sink.far) return;
  sink.face("buff", [front.at(-0.11, 4.92, 0.02), front.at(0.11, 4.92, 0.02), front.at(0.125, 5.23, 0.02), front.at(-0.125, 5.23, 0.02)], front.out);
  // Downpipe south of the portico.
  const pipe = front.shift(7.62), foot = ground(west - 0.1, 30.7) - floor;
  block(sink, "metal", pipe, [-0.045, 0.045], [foot, top - floor - 0.15], [0.03, 0.12], { back: true, top: false, bottom: false });
  for (let v = 0.4; v < 7.8; v += 1.8) block(sink, "metal", pipe, [-0.07, 0.07], [v, v + 0.04], [0, 0.13]);
};
// Scan: a raised bed behind a low wall keeps the ground up along the north side.
const bed: Part = ({ sink, low: stop }) => {
  const f = facing(-532, 0, 7.75, 0);
  block(sink, "concrete", f, [-11.6, 11.2], [10.6, 12.2], [-0.2, 0], { back: true });
  sink.tone = [0.35, 0.27, 0.2];
  sink.face("gravel", [f.at(-11.4, 12.12, -0.2), f.at(11, 12.12, -0.2), f.at(11, 12.47, -2.21), f.at(-11.4, 12.47, -2.21)], [0, 1, 0]);
  sink.tone = [1, 1, 1];
  for (const u of [-11.6, 11]) block(sink, "concrete", f, [u, u + 0.2], [10.6, 12.2], [-2.21, -0.2], { front: false });
  stop(box(-543.2, -520.4, 7.7, north));
};

export const alphaChiOmega = hallSite({
  name: "Alpha Chi Omega", floor, walls: red, masses: [main, backPorch, stairHouse],
  parts: [
    facade, porch(front, red), bed,
    flatRoof({ outer: { west, east, north, south }, court: { west: -530.36, east: -523.4, north: 20.55, south: 25.65 }, top, deck, walls: red, floor: 14.4 }),
    ducts([
      [-526, -525.05, 20.2, 26.3, 21.85, 0.5], [-525.05, -523.95, 20.5, 26.2, 21.42, 0.45], [-525.05, -519.15, 26.2, 28.5, 21.62, 0.55],
      [-521.95, -521.15, 20.3, 26.2, 21.85, 0.5], [-523.2, -521.95, 24, 26.2, 21.75, 0.5],
    ], deck),
    // The same metal box runs down the east wall.
    ({ sink }) => block(sink, "steel", facing(-519.6, 0, 27.35, 90), [-1.15, 1.15], [11.4, 21.1], [-0.5, 0.48]),
    ...houseWalks.filter(({ house }) => house === "Alpha Chi Omega").map((walk) => frontWalk(walk)),
  ],
}, {
  footprints: [-19763555], ownWalls: true,
  // Two street trees are smaller in the 2020 scan than on the tree map, where they would hide the front.
  clear: [{ x: -554, z: 11.1, r: 1 }, { x: -554.2, z: 27.3, r: 1 }],
  // Hedges beside the steps and along the front. The scan gives place and height, and the species is a guess.
  trees: ([
    [-546.2, 18.4, 1.45, 0.68], [-546.2, 19.4, 1.4, 0.66], [-546.2, 20.4, 1.35, 0.64], [-546.2, 25.8, 1.35, 0.64], [-546.2, 26.8, 1.4, 0.66], [-546.2, 27.8, 1.45, 0.68],
    [-544.9, 14.3, 2, 0.85], [-545, 15.6, 1.8, 0.8], [-544.9, 30.4, 1.7, 0.8], [-544.9, 31.6, 1.7, 0.8],
  ] as const).map(([x, z, height, crown]): Specimen => ({ x, z, height, crown, species: "lilac" })).concat([
    { x: -555.2, z: 11.1, height: 3.9, crown: 1.6 }, { x: -554.8, z: 27.4, height: 3.6, crown: 1.3 },
  ]),
  rings: [main, backPorch].map(({ outline }) => outline.map(([x, z]) => ({ x, z }))),
});
