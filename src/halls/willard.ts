import {
  beside, block, blocks, box, even, facing, from, gable, glassDoors, middle, panel, punched, ramp, row, scanned, serviceDoor, steps, vent, wall,
  type Base, type Edges, type FaceSpec, type Mass, type Opening, type Part, type Pt, type Row, type ScanPlane,
} from "../kit/index.ts";
import { rose, openHall } from "./parts/housing.ts";

// Willard Hall, 1954. An H like its neighbours, but plainer: a concrete base, two storeys of small windows in split stone,
// and a limestone top storey with wide windows and red panels between them.
// Outline: survey way/28775935. Roofs: laser scan, 2020. Windows: photographs "Willard Hall West side" (camera solved) and
// WLRD-willard-cu. They show the west court. The other sides follow its rhythm of 3.13 m. GUESS. All doors but the front one are
// in the survey only.

const floor = -0.46; // photo: foot of the front door
const up = (y: number) => y - floor;

/** Tan split stone. Photograph: green 0.70 and blue 0.52 of red in the sun. */
const stone = blocks({
  high: 0.085, long: 0.6, gap: 0.01, rough: 0.8, vary: 0.13, broken: true, joint: [0.17, 0.115, 0.08],
  mix: [
    { color: [0.44, 0.31, 0.215], share: 5 }, { color: [0.38, 0.24, 0.165], share: 3 }, { color: [0.52, 0.385, 0.26], share: 2 },
    { color: [0.31, 0.19, 0.13], share: 1.3 }, { color: [0.55, 0.45, 0.35], share: 0.8 },
  ],
});
const edges: Edges = { over: 0.42, overRake: 0.16, thick: 0.12, edge: "limestone", gutter: "limestone" };
const top = punched({ w: 2.02, h: 1.76, deep: 0.16, surround: null, sill: { high: 0.1, out: 0.05 }, sash: { lights: [3, 4], frame: 0.06 } });
const red = panel({ w: 0.72, h: 1.76, deep: 0.03, fill: { kind: "blind", finish: rose } });
const room = punched({ w: 0.9, h: 1.45, deep: 0.16, surround: { wide: 0.13, out: 0.025 }, sash: { lights: [1, 4] } });
const cellar = punched({ w: 0.88, h: 0.66, deep: 0.16, surround: null, sill: null, sash: { lights: [1, 2] } });
const square = (w: number, h: number): Opening => punched({ w, h, deep: 0.16, surround: { wide: 0.13, out: 0.025 }, sash: { lights: [2, 3] } });

const bases: Base[] = [{ to: up(-0.52), finish: "concrete", out: 0.05 }];
/** With the limestone top storey. */
const storeys: Base[] = [...bases, { to: up(5.32), finish: stone }, { to: up(7.75), finish: "limestone", out: 0.03 }];
const step = 3.13;
/** Rooms at one spacing: `count` of them from a survey point along x or z. */
const run = (from: Pt, count: number, along: "x" | "z") => Array.from({ length: count }, (_, i) => (along === "x" ? [from[0] + step * i, from[1]] : [from[0], from[1] + step * i]) as Pt);
const rooms = (points: Pt[], along: "x" | "z", low = true): Row[] => {
  const between = points.slice(1).map(([x, z]) => (along === "x" ? [x - step / 2, z] : [x, z - step / 2]) as Pt);
  return [
    { at: beside(...points), sill: up(5.45), put: top },
    { at: beside(...between), sill: up(5.45), put: red, far: false },
    { at: beside(...points), sill: [up(0.3), up(2.9)], put: room },
    ...(low ? [{ at: beside(...points), sill: up(-1.5), put: cellar, far: false }] : []),
  ];
};
/** Three holes on the long side and one on the short. `size` is east to west, then north to south. */
const stack = (x: number, z: number, size: readonly [number, number], peak: number): Mass => {
  const [w, d] = size, eave = peak - 0.42, wide = w > d;
  const hole = vent({ w: 0.42, h: 0.72, sill: { high: 0.1 } });
  return from(eave - 1.1, {
    name: "chimney", outline: box(x - w / 2, x + w / 2, z - d / 2, z + d / 2), foot: 8,
    roof: gable({ eave, pitch: 26, along: wide ? "e" : "n", over: 0.18, overRake: 0.12, thick: 0.1, gutter: null, edge: "limestone" }),
    faces: [{ on: wide ? ["n", "s"] : ["e", "w"], rows: [{ at: even(3, 0.25, 0.25), sill: 0, put: hole }] }, { on: wide ? ["e", "w"] : ["n", "s"], rows: [{ at: middle(), sill: 0, put: hole }] }],
  });
};
const atticWindow = square(0.86, 1.3);

/** One wing with its raised attics. `street` is the outer wall and `court` the wall to the courts. */
function wing(o: { side: "n" | "s"; street: number; court: number; planes: ScanPlane[]; attic: { street: number; court: number; planes: ScanPlane[]; link: ScanPlane; linkStreet: number }; x: [number, number]; bump: [number, number]; bumpZ: [number, number]; streetRows: Row[]; ends: FaceSpec[] }): Mass[] {
  const north = o.side === "n", [w, e] = o.x, [bw, be] = o.bump, [z0, z1] = o.bumpZ;
  const n = north ? o.street : o.court, s = north ? o.court : o.street, yard = north ? "s" : "n";
  const a = o.attic, atticBox = (x0: number, x1: number, z = a.street) => box(x0, x1, Math.min(z, a.court), Math.max(z, a.court));
  const lights = (xs: number[]) => beside(...xs.map((x) => [x, a.court] as Pt));
  const yardX = [364.15, 367.28, 370.41, 373.54, 376.7, 379.8, 382.93], eastX = [401.9, 405, 408.1, 411.25, 414.4, 417.5, 420.6];
  return [
    {
      name: o.side + " wing",
      outline: [[w, n], [e, n], [e, z0], [be, z0], [be, z1], [e, z1], [e, s], [w, s], [w, z1], [bw, z1], [bw, z0], [w, z0]],
      roof: scanned(o.planes, edges), bases: storeys,
      faces: [
        { on: "all", rows: [], bases: storeys },
        { on: o.side, rows: o.streetRows },
        { on: yard, rows: [...rooms(yardX.map((x) => [x, o.court] as Pt), "x"), ...rooms(eastX.map((x) => [x, o.court] as Pt), "x")] },
        // The bumps at both ends hold the stairs.
        { on: [2, 4, 5, 8, 10, 11], rows: [] },
        ...o.ends,
      ],
    },
    ...([[380.45, 388.65], [397.2, 405.5]] as const).map(([x0, x1], i): Mass => ({
      name: o.side + " attic", outline: atticBox(x0, x1), foot: 7.5, roof: scanned(a.planes, { ...edges, over: 0.3 }),
      faces: [{ on: "all", rows: [] }, { on: [o.side, yard], rows: [row(up(9.26), lights(i ? [399, 401.9, 404.5] : [381.45, 384.4, 387.05]), atticWindow)] }],
    })),
    { name: o.side + " link", outline: atticBox(388, 398, a.linkStreet), foot: 7.5, roof: scanned([a.planes[north ? 1 : 0], a.link], { ...edges, over: 0.2 }), faces: [{ on: "all", rows: [] }] },
    stack(387.95, north ? 367 : 411.4, [1.35, 3], 14.85),
    stack(398.55, north ? 367 : 411.4, [1.35, 3], 14.75),
  ];
}
const end = (z: number, out: "e" | "w"): FaceSpec => ({ on: out === "e" ? 3 : 9, rows: [row([up(0.3), up(2.9)], beside([0, z - 1.1], [0, z + 1.1]), square(0.9, 1.45)), row(up(5.4), beside([0, z - 1.1], [0, z + 1.1]), square(0.9, 0.95))] });
const streetX = Array.from({ length: 17 }, (_, i) => 367.4 + step * i);
const lowDoor = (x: number, z: number, y: number): Row => row(up(y), beside([x, z]), serviceDoor({ w: 1.05, h: 2.15, surround: { wide: 0.16 } }));

/** Dressed red panels and their capping beside the front door. */
const portalPanels: Part = ({ sink }) => {
  const f = facing(385.43, 0, 389.4, 270);
  for (const [a, b] of [[-1.95, -1.18], [1.18, 1.95]] as const) block(sink, rose, f, [a, b], [-0.5, 2.28], [0, 0.1]);
  block(sink, "limestone", f, [-1.18, -1.1], [-0.46, 2.2], [0, 0.12]);
  block(sink, "limestone", f, [1.1, 1.18], [-0.46, 2.2], [0, 0.12]);
  if (sink.far) return;
  block(sink, "redAshlar", facing(385.43, 0, 391.95, 270), [-0.48, 0.48], [0.98, 1.26], [0, 0.04]);
};

const spineTop = [378.85, 382.1, 396.72, 399.95].map((z) => [385.4, z] as Pt);
export const willard = openHall(
  {
    name: "Willard Hall",
    floor,
    walls: stone,
    masses: [
      {
        name: "middle", outline: box(385.43, 398.97, 371, 407.5), roof: scanned([[390.19, 9.96, 0, 22.7, 270], [396.12, 9.34, 0, 22.6, 90]], edges), bases,
        faces: [
          {
            on: "w",
            rows: [
              row(up(5.72), beside([0, 385.4], [0, 389.45], [0, 393.45]), square(1.02, 1.3)),
              row(up(3.2), beside([0, 375.4], ...spineTop, [0, 385.4], [0, 389.45], [0, 393.42], [0, 403]), square(1.02, 1.38)),
              row(up(5.72), beside([0, 375.2], ...spineTop, [0, 403]), punched({ w: 1.95, h: 1.3, deep: 0.16, surround: { wide: 0.13, out: 0.025 }, sash: { lights: [3, 3] } })),
              row(up(0.08), beside([0, 375.2], [0, 378.85], [0, 382.1], [0, 396.6], [0, 399.6], [0, 402.9]), square(1.35, 1.95)),
              row(up(0.18), beside([0, 385.4], [0, 393.38]), square(0.98, 1.4)),
              { ...row(up(-1.62), beside([0, 375.2], [0, 378.85], [0, 382.1], [0, 393.35], [0, 396.6], [0, 400]), cellar), far: false },
              row(floor - floor, beside([0, 389.35]), glassDoors({ w: 2.2, h: 2.6, deep: 0.35, surround: null, doors: { leaves: 2, leaf: 2.15 } })),
            ],
          },
          { on: "e", rows: rooms(run([398.97, 376.2], 2, "z"), "z").concat(rooms(run([398.97, 398.6], 2, "z"), "z")) },
        ],
      },
      {
        // Scan: the back of the middle rises to a ridge at 12.2, off the middle.
        name: "back block", outline: box(388, 401.12, 382.74, 395.46), roof: scanned([[390.19, 9.96, 0, 22.7, 270], [397.6, 11.43, 0, 21, 90]], edges), bases,
        faces: [
          { on: "all", rows: [] },
          { on: "e", rows: [{ at: beside([0, 384.6], [0, 387], [0, 391.2], [0, 393.6]), sill: [up(0.3), up(2.9), up(5.55), up(8.1)], put: room }, row([up(2.9), up(5.55)], beside([0, 389.1]), room), row(up(-2.9), beside([0, 389.1]), glassDoors({ w: 2, h: 2.6 }))] },
        ],
      },
      ...wing({
        side: "n", street: 359.87, court: 373.25, x: [362.4, 422.33], bump: [360.54, 424.01], bumpZ: [364.17, 369.06],
        planes: [[393, 8.6, 362.52, 22.5, 0], [374.62, 8.57, 370.54, 22.2, 180], [364.56, 8.37, 366.67, 22.2, 270], [420.46, 8.28, 366.53, 22.3, 90]],
        attic: { street: 363.4, court: 370.1, linkStreet: 364.4, planes: [[383.35, 11.87, 365.07, 21.6, 0], [392.43, 11.69, 368.4, 21, 180]], link: [392.44, 10.68, 366.46, 31.3, 0] },
        streetRows: [...rooms(streetX.map((x) => [x, 359.87] as Pt), "x"), lowDoor(364.87, 359.87, -1.5), lowDoor(420.3, 359.87, -2.7)],
        ends: [end(366.6, "e"), end(366.6, "w")],
      }),
      ...wing({
        side: "s", street: 418.55, court: 405.05, x: [362.42, 422.24], bump: [360.47, 423.97], bumpZ: [409.25, 414.3],
        planes: [[409.85, 8.68, 407.94, 22.5, 0], [392.48, 8.5, 415.95, 22.2, 180], [364.04, 8.17, 411.67, 21.9, 270], [421, 8.05, 411.61, 21.9, 90]],
        attic: { street: 415, court: 408.3, linkStreet: 414, planes: [[392.49, 11.76, 410.03, 21, 0], [383.47, 11.75, 413.39, 20.4, 180]], link: [392.45, 10.58, 411.95, 31, 180] },
        streetRows: [...rooms(streetX.map((x) => [x, 418.55] as Pt), "x"), lowDoor(363.75, 418.55, -1.5), lowDoor(420.4, 418.55, -2.1)],
        ends: [end(411.8, "e"), end(411.8, "w")],
      }),
      stack(394.6, 383.75, [3, 1.35], 14.3),
      stack(394.6, 394.7, [3, 1.35], 14.3),
      // Photograph: a small tiled hood over the front door.
      { name: "hood", outline: box(384.2, 385.6, 387.8, 391.1), foot: 2.22, soffit: "boarding", walls: "limestone", roof: scanned([[384.2, 2.42, 0, 24, 270]], { over: 0.12, overRake: 0.06, thick: 0.08, gutter: null, edge: "limestone" }) },
    ],
    parts: [
      portalPanels,
      // The scan shows the walk rising 0.9 m to the door between two walls.
      ramp({ path: [[385.4, -0.46, 389.4], [382.6, -0.46, 389.4], [375.5, -1.32, 389.4]], wide: 2.7, wall: stone }),
      ...[387.85, 390.95].map((z) => wall({ from: [385.4, z], to: [383.2, z], thick: 0.35, top: 0.05, finish: stone })),
      wall({ from: [363, 374.2], to: [363, 388.4], thick: 0.32, top: -0.48, finish: "concrete", cap: null }),
      wall({ from: [363, 392.4], to: [363, 404.2], thick: 0.32, top: -0.5, finish: "concrete", cap: null }),
      ...([[364.87, 359.87, "n", -1.5], [420.3, 359.87, "n", -2.7], [363.75, 418.55, "s", -1.5], [420.4, 418.55, "s", -2.1]] as const).map(([x, z, faces, top]) => steps({ at: [x, z], faces, wide: 1.6, top, landing: 1.1, cheeks: null, rails: null })),
      steps({ at: [401.12, 389.1], faces: "e", wide: 3, top: -2.9, landing: 1.4, cheeks: null, rails: null }),
    ],
  },
  {
    footprints: ["Willard Hall"], clear: [[360, 386, 377, 401]],
    // The photographs show open ground here, and the last places are doorsteps. Trees of the survey stay.
    clearPlanted: [[353, 361, 385, 392], { x: 420.3, z: 357.5, r: 2.5 }],
  },
);
