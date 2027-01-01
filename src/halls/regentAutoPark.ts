import { beside, block, box, facing, flat, hallSite, louvred, row, scanned, vent, type Mass, type Part } from "../kit/index.ts";
import { pane, stone, tiles } from "./parts/engineering.ts";

// Regent AutoPark: open concrete decks with long level slots, a ramp in the middle, and four stair towers with steep single
// roofs, two of them side by side at the north-west. Outline: survey way/46938871. Decks, ramp and towers: laser scan, 2020.
// South front: the aerial of the Events Center published in 2018. The other three fronts repeat it: GUESS.

const floor = -21.8;
const up = (y: number) => y - floor;
const deck = -8.85, top = -7.55;
const ways = ["n", "e", "s", "w"] as const;
/** The slot of one bay on every floor. The lowest ones end below ground where the hill climbs. */
const slot = (w: number) => vent({ w, h: 1.28, deep: 0.55 });
const slots = [-11.08, -14.3, -17.55, -20.8];
const across = [[864.9, 867.4], [868.3, 875.6], [876.5, 889.2], [890.1, 902.8], [903.7, 911], [911.9, 919.2]], along = [[174, 184], [185, 195], [196, 206], [207, 217], [218, 228], [229, 238]];

const rows = (way: (typeof ways)[number]) => {
  const bays = way === "n" || way === "s" ? across : along, at = { n: 163.45, s: 242.5, w: 859, e: 924.8 }[way];
  return slots.flatMap((y) => bays.map(([a, b]) => row(up(y), beside(way === "n" || way === "s" ? [(a + b) / 2, at] : [at, (a + b) / 2]), slot(b - a))));
};
const strip = (name: string, w: number, e: number, n: number, s: number, faces: Mass["faces"]): Mass => ({ name, outline: box(w, e, n, s), roof: flat({ y: deck, cover: "concrete", coping: "concrete", copingHigh: 0.02, copingOut: 0 }), faces });

/** A stair tower: glass in front, stone panels on one flank, and one steep roof. */
const tower = (name: string, [w, e, n, s]: readonly [number, number, number, number], y: number, falls: 0 | 90 | 180 | 270): Mass => {
  const front = ({ 0: "s", 180: "n", 270: "e", 90: "w" } as const)[falls], flat = front === "s" || front === "n";
  const at = { n, s, e, w }[front], a = flat ? w : n, b = flat ? e : s;
  const flanks = flat ? (["e", "w"] as const) : (["n", "s"] as const);
  return {
    name, outline: box(w, e, n, s), walls: "concrete", roof: tiles([(w + e) / 2, y, (n + s) / 2, 37, falls]),
    faces: [
      { on: front, rows: [...[-10.2, -13.4, -16.6, -19.8].map((low) => pane(floor, [front, at, a + 0.35, b - 0.35], low, low + 3.1, 3)), row(up(-6.4), beside(flat ? [(a + b) / 2, at] : [at, (a + b) / 2]), louvred({ w: b - a - 0.7, h: 1.5, fill: { kind: "louvre", finish: "metal", pitch: 0.25 } }))] },
      ...flanks.map((on) => {
        const spot = { n, s, e, w }[on], from = (flat ? n : w) + 0.7, to = (flat ? s : e) - 0.7;
        return { on, rows: [-10.5, -14, -17.5].map((low) => stone(floor, [on, spot, from, to], low, low + 3)) };
      }),
    ],
  };
};

const masses: Mass[] = [
  tower("south stair", [860.1, 864.8, 243.6, 249], -3.05, 0),
  tower("north-west stair", [858.9, 864.2, 158.8, 163.7], -2.85, 180),
  tower("west stair", [852.9, 858.4, 164.9, 169.6], -2.85, 270),
  tower("north-east stair", [920.9, 925, 158.2, 163.6], -2.7, 180),
  tower("east stair", [924.9, 930.9, 238.9, 242.9], -2.95, 270),
  // Level landings between the towers and the decks.
  { name: "south landing", outline: box(859.3, 865.3, 242.3, 243.9), roof: flat({ y: -5.65, coping: "concrete" }) },
  { name: "north-west landing", outline: box(858.3, 864.1, 163.5, 168.6), roof: flat({ y: -5.7, coping: "concrete" }) },
  { name: "north-east landing", outline: box(921.1, 924.95, 163.3, 166), roof: flat({ y: -5.75, coping: "concrete" }) },
  { name: "east landing", outline: box(923.4, 925.1, 238.9, 242.6), roof: flat({ y: -5.7, coping: "concrete" }) },
  // The top deck, in four strips round the ramp.
  strip("deck, west", 859, 876, 172.1, 242.5, [{ on: "w", rows: rows("w") }, { on: "s", rows: rows("s").filter((_, i) => i % 6 < 2) }]),
  strip("deck, east", 906.9, 924.8, 163.45, 242.5, [{ on: "e", rows: rows("e") }, { on: "s", rows: rows("s").filter((_, i) => i % 6 === 5) }, { on: "n", rows: rows("n").filter((_, i) => i % 6 === 5) }]),
  strip("deck, south", 875.9, 907, 226, 242.5, [{ on: "s", rows: rows("s").filter((_, i) => i % 6 === 2 || i % 6 === 3) }]),
  strip("deck, north", 867.7, 907, 163.45, 176, [{ on: "n", rows: rows("n").filter((_, i) => i % 6 > 1 && i % 6 < 4) }]),
  { name: "deck, north-west corner", outline: [[859.2, 172.2], [867.8, 163.5], [876, 163.5], [876, 172.2]], roof: flat({ y: deck, cover: "concrete", coping: "concrete", copingHigh: 0.02, copingOut: 0 }) },
  { name: "ramp", outline: box(875.9, 907, 175.9, 226.1), walls: "concrete", roof: scanned([[891.39, -10.35, 201.61, 3.05, 180]], { cover: "concrete", over: 0, overRake: 0, gutter: null, caps: null, thick: 0.02 }) },
];

/** Walls along the edges of the top deck and beside the ramp. */
const parapet = (x0: number, z0: number, x1: number, z1: number, high = top): Part => ({ sink }) => {
  const long = Math.hypot(x1 - x0, z1 - z0), turn = (Math.atan2(x1 - x0, -(z1 - z0)) * 180) / Math.PI;
  block(sink, "concrete", facing((x0 + x1) / 2, 0, (z0 + z1) / 2, turn + 90), [-long / 2, long / 2], [deck - 0.05, high], [-0.15, 0.15], { back: true, bottom: false });
};
const lights: Part = ({ sink }) => {
  if (sink.far) return;
  for (const x of [868, 891.4, 915.8]) for (const z of [180, 207, 234]) {
    const y = x === 891.4 && z < 226 ? -11.8 : deck;
    block(sink, "metal", facing(x, 0, z, 0), [-0.06, 0.06], [y, -3.6], [-0.06, 0.06], { back: true });
    block(sink, "metal", facing(x, 0, z, 0), [-0.9, 0.9], [-3.6, -3.42], [-0.18, 0.18], { back: true });
  }
};

export const regentAutoPark = hallSite(
  {
    name: "Regent AutoPark", floor, walls: "concrete", masses,
    parts: [
      lights,
      // The towers stand outside the surveyed outline.
      ({ wall }) => masses.slice(0, 5).forEach(({ outline }) => wall(outline)),
      parapet(859.17, 172.3, 859.17, 242.3), parapet(859.02, 242.33, 924.8, 242.33), parapet(924.63, 163.6, 924.63, 242.2), parapet(867.9, 163.62, 924.6, 163.62), parapet(867.85, 163.6, 859.1, 172.3),
      parapet(876, 176, 876, 232), parapet(906.9, 176, 906.9, 232), parapet(876.2, 226, 906.7, 226, -7.4),
    ],
  },
  { footprints: [46938871], asDrawn: true },
);
