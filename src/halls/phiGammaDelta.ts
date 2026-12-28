import {
  beside, block, blocks, box, facing, flat, hallSite, punched, row, scanned, serviceDoor, shed,
  type Band, type Finish, type Mass, type Part, type Pt, type Sink, type Vec,
} from "../kit/index.ts";
import { houseWalks } from "../houseWalks.ts";
import { red, redBrick, roofing, shingles, stone, white } from "./parts/fijiFinishes.ts";
import { bracket, gableWall, middle, peak, streetFront } from "./parts/fijiFront.ts";
import { balcony, frontPorch, porch } from "./parts/fijiPorch.ts";
import { ramp } from "./parts/fijiRamp.ts";
import { bar, solid, sweep, type Cut } from "./parts/fijiShapes.ts";
import { frontWalk } from "./parts/frontWalk.ts";

// Phi Gamma Delta, 1114 12th Street. Heights, roof planes and outlines are from the May 2020 laser scan. The street front is solved
// from six photographs of 2020 to 2022 whose cameras agree with the scan. The back and most of both sides are in no photograph:
// their shape is measured, and their windows and doors are a guess that continues the front.
const { floor } = porch, west = porch.wall, east = -530.3, north = 112.97, south = 121.6;
const ridge = { x: -536.34, y: 26.44 };
const above = (y: number) => y - floor;
/** The roof runs past both end walls to here, on two photographs as well as the scan. */
const verge = { north: 112.52, south: 121.84 };

const bases = [
  { to: -0.1, finish: stone as Finish, out: 0.03 }, { to: above(19.39), finish: redBrick as Finish }, { to: above(20.06), finish: white as Finish, out: 0.01 },
];
const edge = { cover: roofing, edge: white, soffit: white, gutter: null, caps: null } as const;

const sash = (w: number, h: number, casing: Finish, wide = 0.1) => punched({
  w, h, deep: 0.07, surround: { finish: casing, wide, out: 0.03 }, sill: { finish: casing, high: 0.07, out: 0.06, horn: 0.04 },
  sash: { finish: white, frame: 0.05, lights: [1, 1], hung: true },
});
const down = sash(0.92, 1.72, white), up = sash(0.88, 1.35, red), attic = sash(0.8, 0.95, red);
const on = (x: number, ...zs: number[]) => beside(...zs.map((z): Pt => [x, z]));
const at = (z: number, ...xs: number[]) => beside(...xs.map((x): Pt => [x, z]));

const main: Mass = {
  name: "house", outline: box(west, east, north, south), walls: shingles, bases,
  // A gambrel along the street: two slopes of 32 degrees over two steep ones.
  roof: scanned([
    [ridge.x, ridge.y, 117, 32.4, 270], [ridge.x, ridge.y, 117, 32.4, 90], [-541.4, 23.24, 117, 67, 270], [-531.2, 23.2, 117, 70, 90],
  ], { ...edge, over: 0.05, sideEaves: [["n", north - verge.north], ["s", verge.south - south]], thick: 0.11 }),
  faces: [
    { on: "w", rows: [
      row(0, on(west, 115.02), punched({ w: 1.72, h: 2.41, deep: 0.14, surround: null, sill: null, fill: { kind: "void" } })),
      // A pair of sashes with a wide post between them, on a rough stone sill.
      row(0.66, on(west, 119.285), punched({
        w: 1.65, h: 1.92, deep: 0.07, cols: 2, stone: 0.16, stoneFinish: white, barsBack: 0.02, surround: { finish: white, wide: 0.05, out: 0.02 },
        sill: { finish: "buffRock", high: 0.19, out: 0.07, horn: 0.07 }, sash: { finish: white, frame: 0.06, lights: [1, 1], hung: true },
      })),
    ] },
    // Guesses from here on.
    { on: "n", rows: [row(0.78, at(north, -536.6, -533), down), row(4.25, at(north, -536.4, -533.2), up), row(7.0, at(north, ridge.x), attic)] },
    { on: "s", rows: [row(0.78, at(south, -532.3), down), row(4.25, at(south, -537.4, -533.6), up), row(7.0, at(south, ridge.x), attic)] },
    { on: "e", rows: [row(0, on(east, 114.6), serviceDoor({ surround: { finish: white, wide: 0.1, out: 0.03 }, doors: { style: "panelled", finish: white } })), row(0.78, on(east, 117.2, 119.8), down)] },
  ],
};
/** One gabled block runs through the gambrel and makes the front and the back gable. */
const gables: Mass = {
  name: "cross gables", outline: box(gableWall, -530.18, 113.26, 121.16), foot: 20.05, walls: shingles,
  roof: scanned([[ridge.x, peak, middle, 40.6, 0], [ridge.x, peak, middle, 40.6, 180]], { ...edge, over: 0.31, overRake: 0.49, thick: 0.2 }),
  faces: [
    { on: "w", rows: [
      row(above(21.46), on(gableWall, 115.905), punched({ w: 0.97, h: 0.95, deep: 0.05, surround: null, sill: null, sash: { finish: white, frame: 0.05, lights: [1, 1], hung: true } })),
      row(above(20.28), on(gableWall, 118.54), punched({ w: 0.92, h: 1.99, deep: 0.09, surround: null, sill: null, fill: { kind: "void" } })),
      row(above(23.76), on(gableWall, 117.22), punched({ w: 1.08, h: 0.73, deep: 0.05, cols: 2, stone: 0.02, stoneFinish: white, barsBack: 0.02, surround: null, sill: null, sash: { finish: white, frame: 0.045, lights: [1, 1] } })),
    ] },
    { on: "e", rows: [row(4.25, on(-530.18, 115.6, 118.8), up), row(7.0, on(-530.18, middle), attic)] },
  ],
};
const lean = (name: string, outline: Pt[], roof: Mass["roof"], faces: Mass["faces"]): Mass => ({ name, outline, roof, faces, walls: shingles, bases });
const leanRoof = { cover: roofing, edge: white, soffit: white, gutter: null, caps: null, thick: 0.1 } as const;
const southBay = lean("south bay", box(-536.65, -534.15, 121.3, 122.1), shed({ ...leanRoof, eave: 20.04, pitch: 17.6, falls: "s", over: 0.35 }),
  [{ on: "s", rows: [row(0.78, at(122.1, -535.95, -534.85), sash(0.82, 1.72, white, 0.08))] }]);
const stairBay = lean("north stair", box(-540.25, -538.05, 112.5, 113.2), shed({ ...leanRoof, eave: 22.31, pitch: 11, falls: "n", over: 0.5 }),
  [{ on: "n", rows: [row(1.9, at(112.5, -539.15), sash(0.75, 1.2, white, 0.08)), row(3.95, at(112.5, -539.15), sash(0.75, 0.95, red, 0.08))] }]);

const brownBrick = blocks({
  high: 0.068, long: 0.208, gap: 0.009, rough: 0.3, vary: 0.2, joint: [0.24, 0.2, 0.17],
  mix: [{ color: [0.17, 0.09, 0.068], share: 3 }, { color: [0.2, 0.115, 0.09], share: 2 }, { color: [0.12, 0.07, 0.057], share: 1 }],
});
const stack = (name: string, outline: Pt[], top: number, walls: Finish, foot?: number): Mass =>
  ({ name, outline, foot, walls, roof: flat({ y: top - 0.16, parapet: 0.09, wall: 0.2, coping: "concrete", copingHigh: 0.07, copingOut: 0.045 }) });
const southStack = stack("south chimney", box(-540.2, -539, 121.43, 121.86), 26.54, redBrick);
const middleStack = stack("middle chimney", box(-537.38, -536.02, 114.8, 116.3), 27.5, brownBrick, 24);

const flared: Cut[] = [[0.34, 20.04], [0.34, 20.08], [0.16, 20.28], [0.06, 20.5], [0, 20.78]];
/** Curved ends of the steep slopes, as x and height: over the street, and along the whole back. */
const curves = {
  front: [[-542.2, 21.36], [-542.35, 21.03], [-542.5, 20.74], [-542.7, 20.46], [-542.95, 20.22], [-543.17, 20.03]] as Cut[],
  back: [[-530.38, 20.95], [-530.1, 20.45], [-529.8, 20.18], [-529.45, 19.93]] as Cut[],
};

/** The skirt between the storeys on both ends: a moulded white cornice under a flare of shingles. */
function skirts(sink: Sink) {
  const cornice: Cut[] = sink.far ? [[0, 19.38], [0.34, 20.04]]
    : [[0, 19.38], [0.07, 19.38], [0.07, 19.46], [0.045, 19.46], [0.045, 19.9], [0.1, 19.93], [0.2, 20], [0.34, 20.04]];
  const lines: Pt[][] = [
    [[east, north], [-538.05, north]], [[-538.05, north], [-538.05, 112.5], [-540.25, 112.5], [-540.25, north]], [[-540.25, north], [west, north]],
    [[west, south], [-540.2, south]], [[-539, south], [-536.65, south]], [[-534.15, south], [east, south]],
  ];
  for (const line of lines) {
    sweep(sink, white, line, cornice);
    sweep(sink, shingles, line, sink.far ? [flared[0], flared[1], flared[4]] : flared, false);
  }
}

/** The steep slopes curve outward at the foot. */
function flares(sink: Sink) {
  const curve = (cut: Cut[], z0: number, z1: number) => {
    const [tip, low] = cut[cut.length - 1], wall = cut === curves.front ? west : east, way = Math.sign(tip - wall), under = low - 0.1;
    const both = (x: number, y: number): Vec[] => [[x, y, z0], [x, y, z1]];
    for (let i = 1; i < cut.length; i++) sink.face(roofing, [...both(...cut[i - 1]), ...both(...cut[i]).reverse()], [0, 1, 0]);
    sink.face(white, [...both(tip, under), ...both(tip, low).reverse()], [way, 0, 0]);
    sink.face(white, [...both(tip, under), ...both(wall, under).reverse()], [0, -1, 0]);
    if (sink.far) return;
    for (const [z, s] of [[z0, -1], [z1, 1]])
      for (let i = 1; i < cut.length; i++) {
        const [[a, b], [c, d]] = [cut[i - 1], cut[i]], plane = z < north ? north : z > south ? south : z;
        if (plane === z) {
          sink.face(roofing, [[a, b, z], [c, d, z], [c, under, z], [a, under, z]], [0, 0, s]);
          continue;
        }
        // The open end has a thin white edge. Behind it the shingles of the end wall, with their skirt, reach up to the slope.
        sink.face(white, [[a, b, z], [c, d, z], [c, d - 0.06, z], [a, b - 0.09, z]], [0, 0, s]);
        const roof = (x: number) => b + ((d - b) * (x - a)) / (c - a) - 0.01;
        for (const [[o0, y0], [o1, y1]] of [...flared.slice(1).map((p, k) => [flared[k], p]), [flared[4], [0, 21.4]]]) {
          const ring: Pt[] = [[a, y0], [c, y0], [c, y1], [a, y1]], kept: Pt[] = [];
          ring.forEach((p, k) => {
            const q = ring[(k + 1) % 4], f = roof(p[0]) - p[1], g = roof(q[0]) - q[1];
            if (f >= 0) kept.push(p);
            if (f * g < 0) kept.push([p[0] + ((q[0] - p[0]) * f) / (f - g), p[1] + ((q[1] - p[1]) * f) / (f - g)]);
          });
          const out = (y: number) => o0 + ((o1 - o0) * (y - y0)) / (y1 - y0 || 1);
          sink.face(shingles, kept.map(([x, y]): Vec => [x, y, plane + s * out(y)]), [0, 0.01, s]);
        }
        if (Math.min(b, d) < 20.9) sink.face(white, [[a, 20.04, plane], [c, 20.04, plane], [c, 20.04, plane + s * 0.34], [a, 20.04, plane + s * 0.34]], [0, -1, 0]);
      }
  };
  curve(curves.front, verge.north, 113.3);
  curve(curves.front, 121.12, verge.south);
  curve(curves.back, north - 0.34, south + 0.34);
}

/** Red boards under the ends of the upper slopes. */
function verges(sink: Sink) {
  for (const [z, s] of [[verge.north, 1], [verge.south, -1]])
    for (const x of [-541.4, -531.2])
      bar(sink, red, [x, ridge.y - 0.6346 * Math.abs(x - ridge.x) - 0.13, z + s * 0.01], [ridge.x, ridge.y - 0.13, z + s * 0.01], 0.04, 0.17);
}

const shell: Part = ({ sink }) => {
  skirts(sink);
  flares(sink);
  verges(sink);
  bracket(sink, south - 0.08, 20.05, west);
  if (sink.far) return;
  // A corbelled course, and the iron rod that ties the chimney to the front gable.
  solid(sink, redBrick, [-540.23, -538.97], [26.2, 26.34], [121.4, 121.89]);
  bar(sink, "black", [-539.7, 25.45, 121.43], [-539.7, 25.1, 118.8], 0.022);
  block(sink, "concrete", facing(-539.6, 0, 121.86, 180), [-0.62, 0.62], [15.8, 16.62], [0, 0.03]);
};

const outlines = [main, southStack, southBay, stairBay].map(({ outline }) => outline.map(([x, z]) => ({ x, z })));
export const phiGammaDelta = hallSite({
  name: "Phi Gamma Delta", floor, walls: shingles,
  masses: [main, gables, southStack, middleStack, southBay, stairBay],
  parts: [shell, streetFront, frontPorch, balcony, ramp, frontWalk(houseWalks.find(({ house }) => house === "Phi Gamma Delta")!)],
}, { footprints: [329232018], ownWalls: true, rings: outlines });
