import { chapterHouses } from "../chapterHouses.ts";
import { houseWalks } from "../houseWalks.ts";
import {
  asphaltShingles, beside, box, clapboard, flat, gable, hallSite, paintedWood, punched, railing, row, scanned, steps, stucco, wallShingles, woodDoors,
  type Edges, type Mass, type Opening, type Pt, type Row,
} from "../kit/index.ts";
import { frontWalk } from "./parts/frontWalk.ts";
import { onWall } from "./parts/piBetaPhiFront.ts";
import { boards, gableCorner, letters, porch, shelf, skirt } from "./parts/tauKappaEpsilonFront.ts";
import { deck, holes, lid, pickets } from "./parts/tauKappaEpsilonYard.ts";

// 1127 Broadway. Walls, roofs and chimneys come from the May 2020 laser scan, and the windows and doors of all four sides from
// a measured plan of both floors fitted to it. Heights and trim are read from the 2025 chapter guide, an aerial and a picture
// of the alley, each solved to a camera. No photograph shows the front steps, the porch floor, the front door or the south
// wall. The heights of the openings nobody photographed follow those beside them.
const floor = 13; // the main floor. The one above is at 16
const up = (y: number) => y - floor;

/** Cream siding, brown-grey window casings and red-brown edges. */
const cream: [number, number, number] = [0.68, 0.575, 0.43];
const siding = clapboard(cream, { exposure: 0.12 }), shingles = wallShingles(cream, { exposure: 0.14 }), plain = paintedWood(cream);
const casing = paintedWood([0.3, 0.28, 0.25]), sash = paintedWood([0.62, 0.58, 0.5]), trim = paintedWood([0.105, 0.042, 0.038]);
const base = paintedWood([0.46, 0.37, 0.265]);
const plaster = stucco([0.52, 0.455, 0.385]), brown = paintedWood([0.075, 0.05, 0.038]);
const roofing = asphaltShingles([0.235, 0.21, 0.195]), wood = paintedWood([0.27, 0.215, 0.16], { worn: 2 });
const red = paintedWood([0.17, 0.03, 0.035]);

const edges: Edges = { cover: roofing, thick: 0.14, edge: trim, soffit: plain, gutter: null, over: 0.3, overRake: 0.25 };

/** A double-hung window in a flat casing. Windows side by side share the casing between them. */
const hung = (w: number, h: number, wide = 0.09): Opening => punched({
  w, h, deep: 0.09, surround: { finish: casing, wide, out: 0.028, moulded: false }, sill: { finish: casing, high: 0.06, out: 0.055, horn: wide },
  sash: { finish: sash, frame: 0.045, lights: [1, 1], hung: true },
});
/** The same in stucco, with a dark brown sill. */
const punch = (w: number, h: number): Opening => punched({
  w, h, deep: 0.13, surround: null, sill: { finish: brown, high: 0.09, out: 0.05, horn: 0.06 }, sash: { finish: sash, frame: 0.05, lights: [1, 1], hung: true },
});
const door = (w: number, h = 2.1, style: "panelled" | "glazed" = "glazed", finish = sash) =>
  woodDoors({ w, h, deep: 0.1, surround: { finish: casing, wide: 0.1, out: 0.028, moulded: false }, doors: { style, finish, leaves: 1, leaf: h - 0.02 } });
const atZ = (x: number, ...zs: number[]) => beside(...zs.map((z): Pt => [x, z]));
const atX = (z: number, ...xs: number[]) => beside(...xs.map((x): Pt => [x, z]));

const X = { front: -395.1, west: -407, square: -392.75, faceted: -393.87, rear: -419.85, rearEast: -409.25 };
const Z = { north: 81.5, south: 92.2 };
/** Sills and heights of the usual windows on both floors. */
const low = { sill: up(13.85), h: 1.5 }, high = { sill: up(16.6), h: 1.2 };
const trimBand = { y: 0.02, high: 0.1, out: 0.035, finish: plain }, plinth = { to: 0.02, finish: base };

const frontGable: Mass = {
  name: "front gable", outline: box(-399.2, X.front, 85.7, Z.south), walls: siding, bases: [plinth], bands: [trimBand],
  roof: gable({ ...edges, eave: 20.86 - 3.25 * 0.8098, ridge: 20.86, along: "e" }),
  faces: [
    { on: "e", bands: [trimBand, { y: up(17.87), high: 0.18, out: 0.022, finish: plain }], rows: [
      // The door is a guess: people stand in front of it in the only picture of the porch.
      row(0, atZ(X.front, 87.36), door(0.98, 2.15, "panelled", brown)), row(low.sill, atZ(X.front, 89.02), hung(0.6, low.h, 0.07)),
      row(high.sill, atZ(X.front, 89.02), hung(0.6, high.h, 0.07)), row(high.sill, atZ(X.front, 87.82, 86.98), hung(0.75, high.h)),
      row(up(19.15), atZ(X.front, 88.95), hung(0.64, 0.44)),
    ] },
    { on: "s", rows: [row(low.sill, atX(Z.south, -397.48), hung(1.1, low.h)), row(high.sill, atX(Z.south, -397.3), hung(1.2, high.h))] },
  ],
};
const three = [91.92, 91.02, 90.12], two = [-394.58, -393.51];
const squareBay: Mass = {
  name: "square bay", outline: box(-395.4, X.square, 89.4, 92.65), walls: plain, bases: [plinth],
  roof: scanned([[X.square, 18.57, 91, 8, 90], [-394, 18.57, 89.4, 11, 0], [-394, 18.57, 92.65, 11, 180]], { ...edges, over: 0.36, overRake: 0.36 }),
  faces: [
    { on: "e", rows: [row(low.sill, atZ(X.square, ...three), hung(0.76, low.h, 0.07)), row(up(16.62), atZ(X.square, ...three), hung(0.76, 1.36, 0.07))] },
    { on: ["n", "s"], rows: [row(low.sill, atX(91, ...two), hung(0.76, low.h, 0.07)), row(up(16.62), atX(91, ...two), hung(0.76, 1.36, 0.07))] },
  ],
};
const facets: Pt[] = [[X.front, 85.65], [X.faceted, 84.42], [X.faceted, 82.78], [X.front, 81.55]];
const facetedBay: Mass = {
  name: "faceted bay", outline: [[-397, 85.65], ...facets, [-397, 81.55]], walls: plain, bases: [plinth],
  roof: scanned([[X.faceted, 18.6, 83.6, 4.5, 90]], edges),
  faces: [
    { on: 2, rows: [row(low.sill, atZ(X.faceted, 83.6), hung(1.06, low.h, 0.13)), row(high.sill, atZ(X.faceted, 83.6), hung(1.06, 1.12, 0.13))] },
    { on: [1, 3], rows: [row(low.sill, (length) => [length / 2], hung(0.94, low.h, 0.13)), row(high.sill, (length) => [length / 2], hung(0.94, 1.12, 0.13))] },
  ],
};

const main: Mass = {
  name: "main house", outline: box(-403, X.front, Z.north, Z.south), walls: siding,
  roof: scanned([[-399.05, 20.85, 87, 33.9, 90], [-399.05, 20.85, 87, 32.8, 270]], { ...edges, sideEaves: [["e", 0], ["w", 0]] }),
  // The gable ends are shingled above the eaves. North is a photograph, south is a guess.
  faces: [
    { on: "n", walls: shingles, bases: [{ to: up(18.4), finish: siding }], rows: [row(high.sill, atX(Z.north, -402, -401.21), hung(0.66, high.h, 0.07))] },
    { on: "s", walls: shingles, bases: [plinth, { to: up(18.4), finish: siding }], rows: [row(low.sill, atX(Z.south, -402.36), hung(0.95, low.h)), row(high.sill, atX(Z.south, -401.6), hung(1.05, high.h))] },
  ],
};
/** The west slope is much flatter from here on. */
const westPart: Mass = {
  name: "west part", outline: box(X.west, -400.6, Z.north, Z.south), walls: siding, bases: [plinth], roof: scanned([[-404.05, 19, 87, 12, 270]], edges),
  faces: [
    { on: "n", rows: [row(high.sill, atX(Z.north, -405.61, -404.74, -403.89), hung(0.7, high.h, 0.08))] },
    { on: "s", rows: [
      row(0, atX(Z.south, -403.69), door(0.83)), row(up(16), atX(Z.south, -405.85, -404.08), door(0.7, 2.05)), row(high.sill, atX(Z.south, -405.03), hung(0.62, high.h, 0.05)),
    ] },
    { on: "w", rows: [
      row(low.sill, atZ(X.west, 91.61, 90.96, 90.3), hung(0.53, low.h, 0.06)), row(low.sill, atZ(X.west, 82.25), hung(0.68, 1.2)),
      row(high.sill, atZ(X.west, 91.14, 90.21, 89.28), hung(0.77, high.h, 0.08)), row(up(16), atZ(X.west, 85.82), door(0.72, 2.05)), row(high.sill, atZ(X.west, 85.05), hung(0.58, high.h, 0.06)),
    ] },
  ],
};
const westGable: Mass = {
  name: "west gable", foot: 17.8, outline: box(X.west, -399.5, 83.43, 89.23), walls: siding, roof: gable({ ...edges, eave: 20.4 - 2.9 * 0.7, ridge: 20.4, along: "e" }),
};

// The scan puts the north wall at z 79.38, 40 cm from the wall of 1135 Broadway. Its building stands further south in the
// game, so this wall stays 15 cm clear of it.
const sun = { west: -400.8, east: -397.6, north: 79.57 };
const sunWindows = (x: number, h = 0.8): Row[] => [row(low.sill, atZ(x, 81.0, 80.11), hung(h, low.h, 0.045)), row(high.sill, atZ(x, 81.0, 80.11), hung(h, high.h, 0.045))];
const sunroom: Mass = {
  name: "sunroom", outline: box(sun.west, sun.east, sun.north, 82.4), walls: siding, bases: [plinth], bands: [trimBand],
  roof: scanned([[-399.2, 19.35, 80.6, 23.5, 90], [-399.2, 19.35, 80.6, 23.5, 270], [-399.2, 19.35, 80.6, 28, 0]], { ...edges, sideEaves: [["n", 0.07]], pipe: trim, pipes: [[1, 2.76]] }),
  faces: [{ on: "e", rows: sunWindows(sun.east) }, { on: "w", rows: sunWindows(sun.west) }],
};
const laundry: Mass = { name: "laundry", outline: box(-406.7, -402.1, 80.18, 82), walls: siding, roof: scanned([[-404, 15.41, 80.35, 20, 0]], { ...edges, over: 0.15, overRake: 0.1 }) };
const connector: Mass = {
  name: "connector", outline: box(-409.6, -406.7, 82.96, 88.5), walls: siding, roof: flat({ y: 16.04, coping: trim }),
  faces: [{ on: "s", rows: [row(0, atX(88.5, -408.65), door(0.8))] }, { on: "n", rows: [row(low.sill, atX(82.96, -408.32, -407.36), hung(0.8, 1.3, 0.06))] }],
};
const link: Mass = {
  name: "upstairs link", foot: 15.7, outline: box(-409.6, -406.7, 82.37, 84.71), walls: siding, roof: scanned([[-408.1, 18.53, 83.1, 3.5, 0]], { ...edges, over: 0.1, overRake: 0.1 }),
  faces: [{ on: "s", rows: [row(high.sill, atX(84.71, -408.85, -408.15), hung(0.56, high.h, 0.06))] }, { on: "n", rows: [row(high.sill, atX(82.37, -408.85, -408.05), hung(0.62, high.h, 0.06))] }],
};
const projection: Mass = { name: "south projection", outline: box(-406.9, -404.2, 91.8, 93.3), walls: siding, bases: [plinth], roof: flat({ y: 15.72, coping: trim }) };

/** Rows of the stucco block: middle and width of each opening from the plan. */
const lower = (put: readonly (readonly [number, number])[], z: number, sill = 13.2, h = 1.42): Row[] => put.map(([x, w]) => row(up(sill), atX(z, x), punch(w, h)));
const rear: Mass = {
  name: "rear block", outline: box(X.rear, X.rearEast, Z.north, 92.35), walls: plaster,
  roof: scanned([[-414.75, 19.23, 87, 5.9, 270]], { ...edges, cover: "gravel", edge: plaster, soffit: plaster, over: 0, overRake: 0, sideEaves: [["w", 0.22]], gutter: sash, pipe: plaster, pipes: [[3, 0.16], [3, 1.76]] }),
  faces: [
    { on: "n", rows: [
      ...lower([[-417.82, 1], [-416.62, 0.99], [-415.49, 0.99], [-412.95, 0.99], [-411.87, 0.99], [-410.77, 0.99]], Z.north),
      ...lower([[-417.9, 0.9], [-416.91, 0.9], [-415.92, 0.9], [-415.01, 0.38], [-414.38, 0.43], [-413.35, 1], [-412.24, 1], [-411.12, 0.98]], Z.north, 16.2, 1.5),
    ] },
    { on: "s", rows: [
      ...lower([[-417.87, 1], [-416.77, 1], [-415.73, 1], [-413.12, 0.92], [-412.13, 0.92], [-411.1, 0.92]], 92.35),
      ...lower([[-418.03, 0.88], [-417, 0.88], [-416.04, 0.86], [-414.88, 0.54], [-414.11, 0.45], [-412.81, 0.93], [-411.85, 0.93], [-410.76, 0.93]], 92.35, 16.2, 1.5),
    ] },
    // The alley. The camera of its photograph is good to about 30 cm on the lower floor.
    { on: "w", rows: [
      row(up(16.85), atZ(X.rear, 82.4, 85.45, 88.62, 91.55), punch(0.84, 0.9)), row(up(16.85), atZ(X.rear, 86.55, 87.5), punch(0.5, 1.02)),
      row(up(13.7), atZ(X.rear, 82.55, 85.55, 88.68, 91.6), punch(0.84, 0.8)), row(up(13.7), atZ(X.rear, 86.63, 87.6), punch(0.5, 0.95)),
    ] },
    { on: "e", rows: [
      row(low.sill, atZ(X.rearEast, 91.44, 90.53, 89.61), punch(0.82, 1.4)), row(low.sill, atZ(X.rearEast, 82.17), punch(0.7, 1.1)),
      row(high.sill, atZ(X.rearEast, 91.28, 90.21, 89.11), punch(0.98, 1.2)), row(up(16), atZ(X.rearEast, 87.03), door(0.83, 2.05)), row(high.sill, atZ(X.rearEast, 82.65), punch(0.53, 1.1)),
    ] },
  ],
};
/** Parapets climb in steps toward the house. The east end of the south one is a guess: a tree hid it from the scan. */
const parapet = (west: number, east: number, north: number, south: number, y: number): Mass =>
  ({ name: "parapet", foot: 18.3, outline: box(west, east, north, south), walls: plaster, roof: flat({ y: y - 0.02, cover: plaster, coping: plaster, parapet: 0.001, wall: 0.1, copingHigh: 0.02, copingOut: 0.012 }) });
const parapets = [
  parapet(X.rear, -416, Z.north, Z.north + 0.25, 19.2), parapet(-416, -413, Z.north, Z.north + 0.25, 19.55), parapet(-413, X.rearEast, Z.north, Z.north + 0.25, 19.92),
  parapet(X.rearEast - 0.25, X.rearEast, Z.north + 0.25, 92.1, 19.97), parapet(X.rear, -414, 92.1, 92.35, 19.29), parapet(-414, X.rearEast, 92.1, 92.35, 19.85),
];
const stack = (name: string, outline: Pt[], foot: number, top: number, walls: Mass["walls"]): Mass => ({ name, foot, outline, walls, roof: flat({ y: top - 0.04, cover: "dark", coping: walls, parapet: 0.001, wall: 0.16, copingHigh: 0.04, copingOut: 0.012 }) });
const gableStack = { at: [-399.42, 82.12] as Pt, half: [0.57, 0.5] as const };
const [cx, cz] = gableStack.at, [hx, hz] = gableStack.half;
const alleyStacks = [[82.9, 84.8], [89.1, 90.9]] as const;
const stacks = [
  stack("gable chimney", box(cx - hx, cx + hx, cz - hz, cz + hz), 19, 22.1, plain),
  stack("north chimney", box(-403.3, -402.2, 80.85, 81.8), 11.8, 20.7, plaster),
  ...alleyStacks.map(([a, b]) => stack("alley chimney", box(-420.3, -419.1, a, b), 11.8, 20.75, plaster)),
];

const solid = [frontGable, squareBay, facetedBay, main, westPart, sunroom, laundry, connector, projection, rear, ...stacks.slice(1)];
const walks = houseWalks.filter(({ house }) => house === "Tau Kappa Epsilon");
const steer = { z: 87.3, x: X.front + 1.65 };
/** West edge of the sidewalk, which runs along Broadway. */
const fence = (z: number): Pt => [-386.35 + 0.5 * (z - 80), z];

const e = onWall("e", X.square), n = onWall("n", 89.4), s = onWall("s", 92.65);
const flare = { trim, soffit: plain, mould: casing };
export const tauKappaEpsilon = hallSite({
  name: "Tau Kappa Epsilon", floor, walls: siding,
  masses: [frontGable, squareBay, facetedBay, main, westPart, westGable, sunroom, laundry, link, connector, projection, rear, ...parapets, ...stacks],
  parts: [
    skirt({ ...flare, line: [[-395.4, 92.65], [X.square, 92.65], [X.square, 89.4], [X.front, 89.4]], top: 16.55, foot: 15.98, out: 0.2, finish: siding }),
    skirt({ ...flare, line: facets, top: 16.5, foot: 15.87, out: 0.24, finish: shingles }),
    boards({ finish: plain, foot: floor + 0.02, top: 15.86, walls: [
      [e, -92.65, -89.4, three.map((z) => [-z - 0.36, -z + 0.36])], [n, 392.75, 395.1, two.map((x) => [-x - 0.36, -x + 0.36])], [s, -395.4, -392.75, two.map((x) => [x - 0.36, x + 0.36])],
    ] }),
    gableCorner({ x: X.front, siding: shingles, trim, pipe: sash }),
    shelf({ x: X.front, z: 88.95, half: 0.6, y: 19.72, finish: trim }),
    porch({ x: X.front, z: steer.z, half: 1.5, out: 1.7, roof: roofing, trim, paint: plain, floor }),
    letters({ x: X.front, z: steer.z, y: 16.2, finish: red }),
    // Plain concrete steps and iron rails. Their number follows from the ground in the scan.
    steps({ at: [steer.x, steer.z], faces: "e", wide: 1.7, top: floor, landing: 0.12, tread: 0.3, finish: "concrete", cheeks: null }),
    ...[-1, 1].map((k) => railing({ path: [[X.front + 0.1, floor, steer.z + k * 1.36], [X.front + 1.05, floor, steer.z + k * 1.36], [steer.x, floor, steer.z + k * 0.78]], high: 0.92, gap: 0.13, finish: "paintedRail" })),
    steps({ at: [-403.69, Z.south], faces: "s", wide: 1.1, top: floor, landing: 0.6, finish: "concrete", cheeks: null, rails: null }),
    steps({ at: [-408.65, 88.5], faces: "s", wide: 1, top: floor, landing: 0.6, finish: "concrete", cheeks: null, rails: null }),
    ...walks.map((walk) => frontWalk(walk)),
    deck({ west: -407.3, east: -402.3, north: Z.south, south: 94.4, y: 16, wood }),
    lid({ at: gableStack.at, half: gableStack.half, y: 22.1 }),
    // Two vents show in the base of the square bay, and three slots at the top of each alley chimney.
    holes("n", 89.4, [[-393.66, 12.7, 0.3, 0.22], [-394.25, 12.7, 0.3, 0.22]]),
    ...alleyStacks.map(([a, b]) => holes("w", -420.3, [-0.33, 0, 0.33].map((d) => [(a + b) / 2 + d, 20.28, 0.11, 0.34] as const))),
    pickets({ runs: [[fence(80), fence(85.2)], [fence(87), fence(93.6)]] }),
  ],
}, {
  footprints: [chapterHouses.find(({ name }) => name === "Tau Kappa Epsilon")!.id], ownWalls: true,
  rings: solid.map(({ outline }) => outline.map(([x, z]) => ({ x, z }))),
});
