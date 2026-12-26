import {
  arched, balcony, beside, block, box, chimney, even, facing, flat, gable, glassDoors, hallSite, hip, lamp, middle, paired, punched, row, scanned, steps, tall, triple, woodDoors,
  type Band, type FaceSpec, type Mass, type Part, type Row,
} from "../kit/index.ts";

// Baker Hall, 1937. Lyons sandstone under low tile roofs that step up from four long wings to a raised middle.
// Outline: survey way/28775916. Roofs: laser scan, 2020. Windows: photograph BKER-baker-cu, taken from the roof of a
// building to the south-east, with the camera solved to about 1 percent. It shows the south front, the east court and the
// roofs. A small photograph of the south entrance in ENR, 2014 (BKER-enr-south, 300 pixels wide) gives the south bay to
// about 0.3 m. The west side copies the east, and the north side copies the south. Both are guesses.

const floor = -1.7; // scan: ground from -5.1 at the south bay to -2.4 in the north court
const up = (y: number) => y - floor;

// Four storeys. The photograph gives the same sills on the south front and in the court, within 0.1 m.
const ground = up(-3.42), first = up(-0.72), second = up(2.12), third = up(4.87);
const small = punched({ w: 0.8, h: 1.22, surround: { wide: 0.12, out: 0.03 } });
const three = triple({ w: 4.0, h: 1.25, stone: 0.3, surround: { wide: 0.14, foot: true }, fill: { kind: "sash", lights: [2, 2] } });
/** The white window groups of the raised middle: 6.7 m over all, 8.7 to 10.9. */
const loft = triple({ w: 6.1, h: 1.85, stone: 0.34, deep: 0.14, surround: { wide: 0.28, foot: true, out: 0.05 }, fill: { kind: "sash", lights: [2, 3] } });
const gableLight = arched({ w: 0.62, h: 1.25, surround: { wide: 0.09, out: 0.02 }, fill: { kind: "sash", lights: [2, 3] } });

const bands: Band[] = [{ y: up(-1.82), high: 0.16, out: 0.04 }, { y: up(1.72), high: 0.18, out: 0.04 }];
/** So many storeys of small windows at these points. */
const storeys = (count: 3 | 4, points: (readonly [number, number])[]): Row[] => [row([ground, first, second, third].slice(0, count), beside(...points), small)];

const low = { eave: 3.95, pitch: 21.6, over: 0.4 }; // scan: ridge 6.3
const mid = { eave: 6.9, pitch: 20.6, over: 0.35 }; // scan: ridges 8.35 and 9.15

/** The four windows in each room beside the south entrance. */
const rooms = [-12.55, -10.45, -8.35, -6.25, 6.25, 8.35, 10.45, 12.55].map((d) => [258.46 + d, 0] as const);

/** One corner of the hall: a long low wing, its narrower end, and the taller block behind it. */
type Corner = {
  name: string; court: "n" | "s"; street: "n" | "s"; out: "e" | "w";
  /** x of the end wall, of the step in the wing, of the tall gable, and the two sides of the head that faces the street. */
  end: number; step: number; tall: number; head: [number, number];
  /** z of the street wall, of the step behind it and of the court wall. */
  streetZ: number; stepZ: number; courtZ: number;
  /** Foot and height of the door near the corner. */
  door: [number, number];
};
const between = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)] as const;
function corner(o: Corner): Mass[] {
  const s = o.out === "e" ? 1 : -1, inward = o.out === "e" ? "w" : "e";
  const at = (d: number) => 258.41 + s * d;
  const boxed = (x0: number, x1: number, z0: number, z1: number) => { const [w, e] = between(x0, x1), [n, so] = between(z0, z1); return box(w, e, n, so); };
  const court = [29.55, 32.43, 35.3, 38.2, 41.1, 44].map((d) => [at(d), o.courtZ] as const); // photo: 2.88 m apart
  // The lowest windows stand behind hedges, so the far version goes without them.
  const courtRows: Row[] = [{ at: beside(...court), sill: [first, second], put: small }, { at: beside(...court), sill: ground, put: small, far: false }];
  const street = [22.7, 27.1, 31.5, 36, 40.1].map((d) => [at(d), o.streetZ] as const); // photo: 4.4 m apart
  const quad = beside(...[2.4, 5.4, 8.4, 11.2].map((d) => [0, o.streetZ + (o.street === "s" ? -d : d)] as const)); // photo: 3 m apart
  const rear = o.court === "s" ? 190.4 : 215.8;
  return [
    {
      name: o.name + " wing", outline: boxed(at(20.5), o.step, o.streetZ, o.courtZ), roof: hip(low), bands,
      faces: [
        { on: o.court, rows: courtRows },
        {
          on: o.street,
          rows: [
            ...storeys(3, street),
            // Photo: a door near the corner, with a tall window and a small iron balcony over it.
            row(up(o.door[0]), beside([at(43.2), 0]), woodDoors({ w: 1.1, h: o.door[1], surround: { wide: 0.2 }, doors: { leaves: 1 } })),
            row(up(-0.2), beside([at(43.2), 0]), punched({ w: 0.95, h: 2.45, surround: { wide: 0.16 }, sill: null, fill: { kind: "sash", lights: [2, 4] } })),
          ],
        },
        { on: o.out, rows: [row([ground, first, second], middle(), small)] },
      ],
    },
    {
      name: o.name + " end", outline: boxed(at(38), o.end, o.stepZ, o.courtZ), roof: hip(low), bands,
      faces: [{ on: o.court, rows: courtRows }, { on: o.out, rows: [row([ground, first, second], even(2, 0.6, 0.6), small)] }],
    },
    {
      name: o.name + " upper storey", outline: boxed(at(21), o.tall, o.stepZ, o.courtZ), roof: gable({ eave: mid.eave, pitch: mid.pitch, over: 0.35, overRake: 0.12, along: "e" }), bands,
      faces: [
        { on: o.court, rows: storeys(4, court.slice(0, 1)) },
        { on: o.street, rows: [row(up(5.3), beside([at(23.6), 0], [at(28.2), 0]), punched({ w: 0.6, h: 0.8 }))] },
        { on: o.out, rows: [row(up(6.1), middle(), gableLight)] },
      ],
    },
    {
      name: o.name + " head", outline: boxed(o.head[0], o.head[1], o.streetZ, rear), roof: hip(mid),
      // Photograph BKER-enr-south: the upper course runs right under the third-storey sills here.
      bands: [{ y: up(-1.95), high: 0.16, out: 0.04 }, { y: up(4.5), high: 0.2, out: 0.05 }],
      faces: [
        {
          on: o.street,
          rows: [
            row([third, second], beside([(o.head[0] + o.head[1]) / 2 - s * 0.05, 0]), three),
            row([first, ground], beside([(o.head[0] + o.head[1]) / 2 - s * 1.35, 0], [(o.head[0] + o.head[1]) / 2 + s * 1.35, 0]), small),
          ],
        },
        { on: inward, rows: [{ at: quad, sill: [first, second, third], put: small }, { at: quad, sill: ground, put: small, far: false }] },
      ],
    },
  ];
}

const side = (out: "e" | "w"): Mass[] => {
  const east = out === "e", s = east ? 1 : -1;
  const wall = east ? 283.91 : 232.92, inner = east ? 271.87 : 244.95, face = east ? 279.95 : 237.2, ridge = east ? 277.1 : 240.15;
  const [w, e] = between(wall, inner), [pw, pe] = between(face, inner);
  const along = beside(...[190.1, 193.13, 196.15, 209.7, 212.7, 215.2].map((z) => [0, z] as const)); // photo: 3.02 m apart
  const yard: FaceSpec["rows"] = [{ at: along, sill: [first, second, third], put: small }, { at: along, sill: ground, put: small, far: false }];
  return [
    {
      // Entrance block. Scan: 9.7 at the front, rising at 20 degrees into the middle roof. Photo: it stands out far enough
      // to stop the eave beside it. 0.36 m is a guess.
      name: out + " entrance", outline: east ? box(275.8, wall + 0.36, 200.35, 205.6) : box(wall - 0.36, 241, 200.2, 205.45),
      roof: { kind: "shed", eave: 9.7, pitch: 20.5, falls: out, over: 0.25, overRake: 0.1 }, bands,
      faces: [{
        on: out,
        rows: [
          row(up(6.65), middle(), arched({ w: 0.8, h: 1.75, surround: { wide: 0.1 }, sill: { high: 0.3, out: 0.12, horn: 0.2 }, fill: { kind: "sash", lights: [2, 4] } })),
          row(up(2.9), middle(), tall({ w: 1.2, h: 2.1 })),
          row(up(-2.75), beside([0, east ? 203.04 : 202.86]), woodDoors({ w: 1.9, h: 2.7, surround: { wide: 0.42, head: 0.6 } })),
        ],
      }],
    },
    // Scan: ridge 9.15.
    { name: out + " bar", outline: east ? box(w, e, 181.45, 224.28) : box(w, e, 181.6, 223.83), roof: hip({ ...mid, pipes: [[east ? 1 : 3, east ? 34.9 : 7.9]] }), bands, faces: [{ on: out, rows: yard }] },
    {
      // Scan: ridge 12.25, off the middle, so one eave is higher.
      name: out + " pavilion", outline: box(pw, pe, 190.55, 215.75),
      roof: scanned([[ridge, 12.25, 200, 20.3, 90], [ridge, 12.25, 200, 20.3, 270]], { over: 0.3, overRake: 0.12 }),
      faces: [
        { on: out, rows: [row(up(8.93), beside([0, 210.13], [0, 196.47]), loft)] },
        { on: east ? "w" : "e", rows: storeys(4, [192.6, 212.9].map((z) => [0, z] as const)).concat(row(up(8.2), beside([0, 192.6], [0, 212.9]), small)) },
      ],
    },
    ...[191.5, 214.8].map((z) => chimney({ at: [258.41 + s * (east ? 17.4 : 16.8), z], size: [3.45, 2.1], foot: 10.5, top: 14.5, openings: [3, 1] })),
  ];
};

/** A thin copper roof on the wall, over the middle window. */
const canopy = (o: { x: number; z: number; y: number; wide: number; deep: number }): Part => ({ sink }) => {
  const f = facing(o.x, 0, o.z, 180);
  block(sink, "limestone", f, [-o.wide / 2 + 0.12, o.wide / 2 - 0.12], [o.y - 0.16, o.y], [0, o.deep - 0.15]);
  block(sink, "copper", f, [-o.wide / 2, o.wide / 2], [o.y, o.y + 0.16], [0, o.deep]);
};

export const baker = hallSite(
  {
    name: "Baker Hall",
    floor,
    walls: "sandstone",
    masses: [
      {
        // Scan: ridge 12.95 at z 203, with hips at both ends.
        name: "middle", outline: box(237.4, 279.8, 196.27, 209.95),
        roof: scanned([[258.17, 11.72, 199.76, 21.3, 0], [258.42, 11.62, 206.15, 21.2, 180], [279.9, 11.19, 203, 20.3, 90], [237.42, 11.36, 203, 20.5, 270]], { over: 0.35 }), bands,
        faces: [
          { on: "n", rows: [{ at: beside(...[247.4, 250.6, 253.8, 263, 266.2, 269.4].map((x) => [x, 0] as const)), sill: [first, second, third, up(8.2)], put: small }, row(up(-2.25), beside([258.37, 0]), glassDoors({ w: 2.2, h: 3 })), row([up(2.0), up(5.0)], beside([258.37, 0]), tall({ w: 1.5, h: 1.8 }))] },
          { on: "s", rows: [{ at: beside(...[247.4, 250.6, 253.8, 263, 266.2, 269.4].map((x) => [x, 0] as const)), sill: up(8.2), put: small }] },
        ],
      },
      { name: "roof house", outline: box(256.6, 261.25, 204.6, 210.05), foot: 10.6, roof: scanned([[258.5, 14.72, 206.3, 20.5, 180], [258.5, 14.72, 206.3, 20, 0]], { over: 0.15, gutter: null }), faces: [{ on: "s", rows: [row(up(11.6), middle(-1.2, 1.2), small)] }] },
      ...corner({ name: "south-east", court: "n", street: "s", out: "e", end: 307.23, step: 303.45, tall: 289.2, head: [271.87, 279.8], streetZ: 228.72, stepZ: 224.28, courtZ: 216.7, door: [-3, 2.4] }),
      ...corner({ name: "south-west", court: "n", street: "s", out: "w", end: 210.04, step: 213.56, tall: 227.6, head: [236.95, 244.95], streetZ: 228.22, stepZ: 223.83, courtZ: 216.73, door: [-3, 2.4] }),
      ...corner({ name: "north-east", court: "s", street: "n", out: "e", end: 307.14, step: 303.6, tall: 289.25, head: [271.87, 279.9], streetZ: 177.0, stepZ: 181.45, courtZ: 188.97, door: [-2.55, 2.1] }),
      ...corner({ name: "north-west", court: "s", street: "n", out: "w", end: 209.86, step: 213.48, tall: 227.6, head: [236.95, 244.95], streetZ: 177.04, stepZ: 181.6, courtZ: 188.87, door: [-2.49, 2.1] }),
      ...side("e"),
      ...side("w"),
      {
        // The south entrance. Photograph BKER-enr-south: a flat-topped bay with a triple light, a copper canopy and a
        // limestone ground floor, between two lower rooms. Scan: roofs at 5.45, ground at -5.1.
        name: "south bay", outline: box(253.37, 263.65, 215, 221.48), roof: flat({ y: 5.45, parapet: 0.75, coping: "limestone" }),
        bases: [{ to: up(-2.5), finish: "limestone", out: 0.03 }], bands: [{ y: up(4.95), high: 0.24, out: 0.12 }, { y: up(-2.5), high: 0.2, out: 0.3 }],
        faces: [
          {
            on: "s",
            rows: [
              row(up(2.75), middle(), triple({ w: 6.1, h: 1.85, stone: 0.58, deep: 0.18, surround: { wide: 0.32, foot: true }, fill: { kind: "sash", lights: [4, 3] } })),
              row(up(-1.22), middle(-2.19, 2.19), punched({ w: 0.98, h: 1.75, surround: { wide: 0.16 }, fill: { kind: "sash", lights: [3, 3] } })),
              row(up(-2.2), middle(), punched({ w: 1.8, h: 3.0, surround: { wide: 0.24 }, sill: null, rail: 0.95, fill: { kind: "sash", lights: [4, 4] } })),
              row(up(-4.65), middle(-3.74, -2.18, 2.18, 3.74), punched({ w: 1.07, h: 1.95, surround: null, fill: { kind: "sash", lights: [1, 1] } })),
              row(up(-5.08), middle(), glassDoors({ w: 1.85, h: 2.2, deep: 0.4, surround: null, doors: { leaf: 2.1 } })),
            ],
          },
          { on: ["e", "w"], rows: [] },
        ],
      },
      {
        name: "south rooms", outline: box(244.95, 271.87, 209, 216.95), roof: flat({ y: 5.45, parapet: 0.6, coping: "limestone" }),
        bands: [{ y: up(4.85), high: 0.2, out: 0.06 }, { y: up(-2.3), high: 0.18, out: 0.04 }],
        faces: [{
          on: "s",
          rows: [
            row(up(2.2), beside([249.16, 0], [267.76, 0]), paired({ w: 7.5, h: 2.25, cols: 4, stone: 0.55, deep: 0.18, surround: { wide: 0.25, foot: true }, fill: { kind: "sash", lights: [3, 3] } })),
            row(up(-1.1), beside(...rooms), punched({ w: 1.1, h: 1.95, fill: { kind: "sash", lights: [2, 3] } })),
            { ...row(up(-3.95), beside(...rooms), punched({ w: 0.95, h: 1.05, surround: null, fill: { kind: "sash", lights: [2, 1] } })), far: false },
          ],
        }],
      },
    ],
    parts: [
      canopy({ x: 258.51, z: 221.48, y: 1.2, wide: 6.6, deep: 0.85 }),
      ...[-1.35, 1.35].map((d) => lamp({ at: [258.51 + d, 221.51], faces: "s", style: "wall", y: -3.5 })),
      ...[[301.61, 228.72, "s"], [215.21, 228.22, "s"], [301.61, 177, "n"], [215.21, 177.04, "n"]].map(([x, z, faces]) => balcony({ at: [x as number, z as number], faces: faces as string, y: -0.2, wide: 1.7, deep: 0.55 })),
      steps({ at: [301.61, 228.72], faces: "s", wide: 1.7, top: -3, landing: 1.1, cheeks: null, rails: null }), // scan: ground -3.6 here
      steps({ at: [284.27, 203.04], faces: "e", wide: 3, top: -2.75, landing: 1.4, cheeks: null, rails: null }),
      steps({ at: [232.56, 202.86], faces: "w", wide: 3, top: -2.75, landing: 1.4, cheeks: {} }),
      steps({ at: [258.37, 196.27], faces: "n", wide: 3.4, top: -2.25, landing: 1.5, cheeks: null, rails: null }),
    ],
  },
  { footprints: ["Baker Hall"] },
);
