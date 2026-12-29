import { houseWalks } from "../houseWalks.ts";
import {
  beside, block, blocks, box, chimney, clapboard, facing, flat, gable, hallSite, lamp, open, paintedWood, punched, row, scanned,
  serviceDoor, shed, turnedShaft, wallShingles, type Finish, type Mass, type Opening, type Part, type Pt, type Vec,
} from "../kit/index.ts";
import { frontWalk } from "./parts/frontWalk.ts";
import { fireStair, frontDeck, rearDecks } from "./parts/thetaXiDeck.ts";
import { hedge } from "./parts/thetaXiHedge.ts";
import { bay, BAY, boxedEave, brow, letters, steepFace, type Slope, type Trim } from "./parts/thetaXiRoof.ts";

// 1146 12th Street. Roofs, eaves, decks and stairs come from the May 2020 laser scan, which puts the house 0.7 m south of
// the City outline. Fronts, bays, windows and colours were measured in two street views, and the back in one winter view.
const floor = 14.44;
const y = (scene: number) => scene - floor;
/** The street wall. Offsets along it are z, and offsets out of it run west. */
const west = -544.75, front = facing(west, floor, 0, 270);
const main = { north: 52.95, south: 61.55, east: -535.2 };

// Compared with the navy trim, white frames and snow beside it in both the front and the back view.
const siding = clapboard([0.225, 0.238, 0.285]), paint = wallShingles([0.225, 0.241, 0.295]);
const navy = paintedWood([0.03, 0.036, 0.06]), cream = paintedWood([0.37, 0.325, 0.26]), white: Finish = "paintedWood";
const steep = wallShingles([0.055, 0.044, 0.037], { stain: true, exposure: 0.14 });
const cover = blocks({
  lay: "lapped", high: 0.14, long: 0.3, gap: 0.004, rough: 0, vary: 0.16, joint: [0.05, 0.038, 0.032], butt: 0.006, ragged: 0.002, sheen: 0.95,
  grain: 0.35, relief: 0.2, grainWide: 0.3, grainHigh: 0.3, drift: 0.12, worn: 0, warp: 0.01,
  mix: [{ color: [0.185, 0.137, 0.112], share: 3 }, { color: [0.15, 0.112, 0.094], share: 2 }, { color: [0.215, 0.165, 0.138], share: 1 }],
});
const brick = blocks({ high: 0.068, long: 0.203, gap: 0.01, rough: 0.03, vary: 0.1, joint: [0.3, 0.26, 0.22], mix: [{ color: [0.2, 0.08, 0.055], share: 3 }, { color: [0.14, 0.055, 0.042], share: 2 }] });
const trim: Trim = { cover, steep, navy, cream, paint };

const sash = (w: number, h: number, more: Partial<Opening> = {}): Opening => punched({
  w, h, deep: 0.07, stone: 0.07, stoneFinish: white, sill: null, surround: { finish: navy, wide: 0.13, foot: true, out: 0.03 },
  sash: { finish: white, frame: 0.05, lights: [1, 1], bar: 0.022, hung: true }, ...more,
});
const plain = { surround: { finish: white, wide: 0.09, foot: true, out: 0.025 } } as const;
/** Small panes over one plain pane, as in both bays. */
const grid = { kind: "sash", finish: white, frame: 0.045, lights: [1, 1], transom: 0.5, upper: [3, 2], bar: 0.02 } as const;
const slider = (w: number, h: number, more: Partial<Opening> = {}) => sash(w, h, { cols: 2, stone: 0.05, fill: { kind: "sash", finish: white, frame: 0.045, lights: [1, 1] }, ...more });
const at = (x: number, ...zs: number[]) => beside(...zs.map((z): Pt => [x, z]));
const on = (z: number, ...xs: number[]) => beside(...xs.map((x): Pt => [x, z]));

const eaves = { cover, edge: navy, soffit: cream, gutter: null, caps: null, thick: 0.15 } as const;
const degrees = (rise: number) => (Math.atan(rise) * 180) / Math.PI;
const house: Mass = {
  name: "house", outline: box(west, main.east, main.north, main.south),
  // Two shallow planes, and a steep one that stays behind the curved shingles and meets the wall above its frieze. Ridges in
  // the scan are blunt, so the planes sit 5 cm low.
  roof: scanned([[-540, 23.27, 55, degrees(0.567), 270], [-540, 23.74, 55, degrees(0.566), 90], [west, 17.82, 55, degrees(4), 270]], { ...eaves, over: 0.04, overRake: 0.3, sideEaves: [["e", 0.2]] }),
  faces: [
    { on: "w", rows: [
      row(0, at(west, 55.215), { w: 0.92, h: 2.08, deep: 0.09, surround: null, sill: null, fill: { kind: "blind", finish: navy, panel: true } }),
      row(y(15.2), at(west, 59.29), sash(1.86, 1.8, { cols: 2, stone: 0.17, stoneFinish: navy })),
    ] },
    // Nobody photographed the south and north ends. The windows there repeat the front.
    { on: "s", rows: [row(y(15.2), on(main.south, -542.6, -535.9), sash(0.92, 1.6)), row(y(18.35), on(main.south, -542.3, -536.2), sash(0.92, 1.45))] },
    { on: "n", rows: [row(y(20.6), on(main.north, -540.2), sash(0.8, 1))] },
  ],
};
const link: Mass = {
  name: "link", outline: box(west, -539.75, 48.6, 53.3),
  roof: gable({ ...eaves, eave: 17.93, ridge: 20.2, along: "n", over: 0.02, sideEaves: [["e", 0.5]] }),
  faces: [
    { on: "w", rows: [row(y(14.98), at(west, 51.33), sash(2.62, 2, { cols: 2, stone: 0.08, surround: { finish: navy, wide: 0.15, foot: true, out: 0.03 }, fill: { kind: "sash", finish: white, frame: 0.06, lights: [1, 1] } }))] },
    { on: "e", rows: [row(y(15.08), at(-539.75, 51.05), sash(1.4, 1.5, { fill: grid }))] },
  ],
};
const wing: Mass = {
  name: "north wing", outline: box(west, -537.45, 41.65, 48.85),
  roof: gable({ ...eaves, eave: 19.32, ridge: 21.3, along: "n", over: 0.66, overRake: 0.3, sideEaves: [["e", 0.5], ["s", 0.55]] }),
  faces: [
    // A tree hides the north end of this wall. Its upper window repeats the one that shows.
    { on: "w", rows: [
      row(y(17.88), at(west, 47.23, 43.4), sash(0.5, 0.93, { fill: { kind: "sash", finish: white, frame: 0.04, lights: [2, 3], bar: 0.02 } })),
      row(y(15.25), at(west, 44.6), slider(1.06, 0.9)), row(y(15.25), at(west, 47.24), sash(0.5, 0.9)),
    ] },
    { on: "e", rows: [
      row(y(17.44), at(-537.45, 47.63), slider(1.8, 1.44, plain)),
      row(y(16.78), at(-537.45, 45.9, 44.72), { w: 0.92, h: 2.05, deep: 0.08, surround: { finish: navy, wide: 0.12, out: 0.03 }, sill: null, fill: { kind: "doors", finish: navy, leaves: 1, style: "flush" } }),
      row(y(17.85), at(-537.45, 43.08), slider(1.74, 1.02, plain)),
      row(y(15.05), at(-537.45, 47.75), sash(0.9, 1.2, plain)),
      row(y(14.22), at(-537.45, 45.9, 44.72), { w: 0.92, h: 2.03, deep: 0.08, surround: { finish: navy, wide: 0.12, out: 0.03 }, sill: null, fill: { kind: "doors", finish: navy, leaves: 1, style: "flush" } }),
      row(y(14.9), at(-537.45, 43.02), sash(1.7, 1.28, { cols: 2, ...plain })),
    ] },
    // Not photographed.
    { on: "n", rows: [row([y(15.1), y(17.75)], on(41.65, -543, -539.2), sash(0.9, 1.3))] },
  ],
};
// Behind the house. The scan gives these roofs, the walls below them are a guess.
const back: Mass = {
  name: "east wing", outline: box(-536.2, -530.05, 54.2, 60.6),
  roof: scanned([[-535, 20.774, 55, degrees(0.574), 0], [-535, 23.291, 55, degrees(0.545), 180], [-535, 17.82, 54.2, degrees(4), 0]], { ...eaves, over: 0.03, overRake: 0.33 }),
  faces: [{ on: "e", rows: [row(y(18.1), at(-530.05, 57.2), sash(1.5, 1.4, { cols: 2 }))] }],
};
const backLow: Mass = {
  name: "south lean-to", outline: box(-535.3, -530.05, 59.8, 63.25),
  roof: shed({ ...eaves, eave: 20.02, pitch: degrees(0.149), falls: "s", over: 0.45, overRake: 0.33 }),
  faces: [{ on: "s", rows: [row([y(15.1), y(18.1)], on(63.25, -533.9, -531.5), sash(0.92, 1.4))] }, { on: "e", rows: [row([y(15.1), y(18.1)], at(-530.05, 61.8), sash(0.92, 1.4))] }],
};
const flatRoof: Mass = {
  name: "flat wing", outline: box(-530.3, -525.35, 52.6, 58.5), roof: flat({ y: 17.1, parapet: 0.04, coping: navy, copingHigh: 0.16, copingOut: 0.16, wall: 0.2 }),
  faces: [
    { on: "n", rows: [row(y(14.95), on(52.6, -528.9, -526.7), sash(0.92, 1.4))] },
    { on: "e", rows: [row(y(13.75), at(-525.35, 57.2), serviceDoor({ doors: { finish: navy } })), row(y(14.95), at(-525.35, 54.6), sash(1.5, 1.4, { cols: 2 }))] },
  ],
};
const rearDormer: Mass = {
  name: "rear dormer", outline: box(-539, -534.95, 58.55, main.south), foot: 20,
  roof: gable({ ...eaves, eave: 23.17, ridge: 23.54, along: "e", over: 0.4, overRake: 0.22 }),
  faces: [{ on: "s", rows: [row(y(21.3), on(main.south, -537), slider(1.5, 1))] }],
};
const cricket: Mass = { name: "cricket", outline: box(-542.2, -540.2, 51.2, 53.3), foot: 17.5, roof: flat({ y: 20.02, parapet: 0.02, coping: cover, copingHigh: 0.06, copingOut: 0.02, wall: 0.1 }) };
const cellarShed: Mass = {
  name: "shed", outline: box(-539.9, -537.3, 48.6, 50.3),
  roof: shed({ ...eaves, eave: 16.1, pitch: 19, falls: "s", over: 0.28, overRake: 0.15, thick: 0.1 }),
  faces: [{ on: "s", rows: [row(y(13.75), on(50.3, -537.95), serviceDoor({ doors: { finish: "metal" } }))] }],
};
// The fire stair ends at a door in the steep north slope of the east wing.
const stairDoor: Mass = {
  name: "stair door", outline: box(-534.25, -532.8, 53.8, 55.6), foot: 17.6, roof: shed({ ...eaves, eave: 20.2, pitch: 6, falls: "n", over: 0.25, overRake: 0.12, thick: 0.1 }),
  faces: [{ on: "n", rows: [row(y(17.86), on(53.8, -533.55), serviceDoor({ doors: { finish: navy } }))] }],
};
const bays = [55.26, 59.28];
const bayWalls = bays.map((z): Mass => ({
  name: "bay", outline: box(west - BAY.out, -543.9, z - BAY.half, z + BAY.half), foot: 18.1, walls: paint, roof: open(20.2),
  faces: [{ on: "w", rows: [row(y(18.25), at(west - BAY.out, z), sash(1.4, 1.63, { cols: 2, stone: 0.05, surround: null, fill: grid }))] }],
}));

const slope: Slope = [[0.73, 17.62], [0.45, 17.74], [0.2, 17.88], [0, 18.07], [-0.13, 18.36], [-0.23, 18.9], [-0.33, 19.7], [-0.42, 20.4], [-0.49, 20.95]].map(([w, h]): Pt => [w, y(h)]);
// The low roof beside the house has the same foot, and then a slope of 43 degrees.
const linkFoot: Slope = [...slope.slice(0, 3), [0, y(18.03)], [-0.2, y(18.2)], [-0.3, y(18.29)]];
const facade: Part = (site) => {
  const { sink } = site;
  steepFace(sink, front, slope, [52.58, 61.87], trim, [-1, 1]);
  steepFace(sink, front, linkFoot, [48.35, 52.58], { ...trim, steep: cover }, []);
  boxedEave(sink, front, slope[0], [48.35, 61.87], [48.6, main.south], trim);
  brow(sink, front, [-0.27, y(20.8)], 0.567, 0.62, [52.6, 61.87], trim);
  for (const z of bays) bay(sink, front.shift(z), y, trim);
  letters(sink, front, y);
  // The same slope on the north side of the east wing.
  const rear = facing(0, floor, 54.2, 0);
  steepFace(sink, rear, [...slope.slice(0, 7), [-0.4, y(20.4)] as Pt].map(([w, v]): Pt => [w * 0.92, v]), [529.72, 535.2], trim, [-1]);
  brow(sink, rear, [-0.22, y(20.46)], 0.574, 0.6, [529.72, 535.2], trim);
  boxedEave(sink, rear, [slope[0][0] * 0.92, slope[0][1]], [529.72, 535.2], [530.05, 535.2], trim);
  // Small roofs across the foot of both gables of the north wing.
  for (const [z, way] of [[48.85, 180], [41.65, 0]]) {
    const g = facing(-541.1, floor, z, way), half = 4.34, tuck = 3.28; // its top corners end under the main slope
    sink.face(cover, [g.at(-half, y(19.08), 0.64), g.at(half, y(19.08), 0.64), g.at(tuck, y(19.46), 0), g.at(-tuck, y(19.46), 0)]);
    block(sink, navy, g, [-half, half], [y(18.93), y(19.08)], [0.55, 0.64], { top: false });
    for (const s of [-1, 1]) {
      const n: Vec = [s * g.right[0], 0.6, s * g.right[2]];
      sink.face(navy, [g.at(s * half, y(18.93), 0), g.at(s * half, y(18.93), 0.64), g.at(s * half, y(19.08), 0.64), g.at(s * half, y(19.08), 0)], n);
      sink.face(cover, [g.at(s * half, y(19.08), 0.64), g.at(s * half, y(19.08), 0), g.at(s * tuck, y(19.46), 0)], n);
    }
    sink.face(cream, [g.at(-half, y(18.95), 0.55), g.at(half, y(18.95), 0.55), g.at(half, y(18.95), 0), g.at(-half, y(18.95), 0)], [0, -1, 0]);
  }
  // Metal vent on the ridge.
  const vent = facing(-538.4, 0, 53.08, 270);
  block(sink, "metal", vent, [-0.42, 0.42], [22.2, 23.92], [-0.42, 0.42], { back: true, bottom: false });
  if (sink.far) return;
  block(sink, navy, vent, [-0.47, 0.47], [23.88, 23.96], [-0.47, 0.47], { back: true });
  block(sink, "steel", vent, [-0.13, 0.13], [23.96, 24.16], [-0.13, 0.13], { back: true });
  block(sink, "steel", vent, [-0.2, 0.2], [24.16, 24.32], [-0.2, 0.2], { back: true });
  // Frieze boards under the eaves of the wing.
  block(sink, cream, front, [41.65, 48.85], [y(18.96), y(19.16)], [0, 0.03]);
  block(sink, cream, facing(-537.45, floor, 0, 90), [-48.85, -41.65], [y(18.99), y(19.15)], [0, 0.03]);
  // Front door: navy boards with a cap, a keypad, the lamp, the bell and the letter box.
  for (const [a, b] of [[54.62, 54.755], [55.675, 55.9]]) block(sink, navy, front, [a, b], [0, y(16.52)], [0, 0.04]);
  block(sink, navy, front, [54.62, 55.9], [y(16.52), y(16.68)], [0, 0.04]);
  block(sink, navy, front, [54.52, 55.98], [y(16.68), y(16.8)], [0, 0.09]);
  block(sink, "steel", front, [54.8, 54.87], [y(15.58), y(15.8)], [-0.1, -0.05]);
  block(sink, "steel", front, [54.79, 54.93], [y(15.46), y(15.49)], [-0.09, -0.02]);
  block(sink, paintedWood([0.28, 0.02, 0.016]), front, [56.41, 56.53], [y(16.82), y(16.94)], [0, 0.06]);
  block(sink, "black", front, [55.96, 56.21], [y(15.61), y(15.89)], [0, 0.1]);
  // A bell-shaped lamp over the door. The kit's own lamp is hidden in the wall behind it and carries the light at night.
  lamp({ at: [west + 0.25, 55.27], faces: "w", y: 16.85, style: "wall" })(site);
  block(sink, "metal", front, [55.21, 55.33], [y(16.94), y(17.12)], [0.03, 0.06]);
  block(sink, "metal", front, [55.255, 55.285], [y(17.05), y(17.08)], [0.05, 0.22]);
  const [lx, , lz] = front.at(55.27, 0, 0.22);
  turnedShaft(sink, "metal", [lx, 16.86, lz], [[0, 0.15], [0.03, 0.145], [0.12, 0.085], [0.17, 0.045], [0.24, 0.03]], 14, true);
  sink.tone = [1.3, 1.1, 0.75];
  turnedShaft(sink, "limestone", [lx, 16.8, lz], [[0, 0.03], [0.03, 0.055], [0.08, 0.05]], 10);
  sink.tone = [1, 1, 1];
  // Downpipes: two on the lower wall, and two that follow the curve of the shingles.
  for (const z of [48.76, 61.12]) block(sink, white, front, [z - 0.04, z + 0.04], [y(z < 50 ? 13.7 : 14.44), y(17.4)], [0.03, 0.1], { bottom: false });
  for (const z of [52.82, 61.5]) for (let i = 1; i < slope.length; i++) {
    const [w0, v0] = slope[i - 1], [w1, v1] = slope[i], o = 0.06, a = z - 0.035, b = z + 0.035;
    sink.face(white, [front.at(a, v0, w0 + o), front.at(b, v0, w0 + o), front.at(b, v1, w1 + o), front.at(a, v1, w1 + o)]);
    for (const [u, s] of [[a, -1], [b, 1]]) sink.face(white, [front.at(u, v0, w0 + o), front.at(u, v1, w1 + o), front.at(u, v1, w1 - 0.03), front.at(u, v0, w0 - 0.03)], [0, 0, s]);
  }
};

const grounded = [house, link, wing, back, backLow, flatRoof, cellarShed];
const site = hallSite({
  name: "Theta Xi", floor, walls: siding,
  masses: [house, link, wing, back, backLow, flatRoof, rearDormer, cricket, cellarShed, stairDoor, ...bayWalls, chimney({ at: [-537.8, 61.92], size: [1.5, 0.78], foot: 13.6, top: 24.5, style: "plain", walls: brick })],
  parts: [
    facade, frontDeck(west, floor), rearDecks(-537.45, 16.76, 14.2), fireStair(16.76, { x: [-534.05, -533.05], z: 53.8, y: 17.86 }),
    ...houseWalks.filter(({ house: name }) => name === "Theta Xi").map((walk) => frontWalk(walk)),
  ],
}, {
  footprints: [407732596], ownWalls: true,
  rings: grounded.map(({ outline }) => outline.map(([x, z]) => ({ x, z }))),
});
// The hedge is planted outside the kit, which has no leaves.
export const thetaXi: typeof site = {
  ...site,
  build: (ground, base) => {
    const model = site.build!(ground, base);
    model.group.add(hedge([
      { from: [-550.12, 49.4], to: [-550.12, 54.4], spread: 0.32, dense: 21 }, { from: [-550.12, 56.25], to: [-550.12, 61.3], spread: 0.32, dense: 21 },
      { from: [-549.6, 49.7], to: [-545, 49.7], spread: 0.3, dense: 14 }, { from: [-549.6, 60.92], to: [-545, 60.92], spread: 0.3, dense: 14 },
    ], 13.94));
    return model;
  },
};
