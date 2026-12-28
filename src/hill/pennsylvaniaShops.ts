import { beside, block, blocks, dormer, facing, flat, glassDoors, hip, paintedRail, paintedWood, punched, railing, row, shed, storefront, turnedShaft, type Mass, type Part, type Pt } from "../kit/index.ts";
import { umbrella } from "./ellwood.ts";
import { creamBrick, patio, plain, windows } from "./kit.ts";
import { seating } from "./pennsylvaniaParts.ts";
import { step } from "./plan.ts";
import type { Sign } from "./signs.ts";

// 1203–07 13th. The two flat display fronts sit behind three piers.
// Each pair of doors shares a head with the windows on both sides.
const glass = -468.82, edge = -468.33, south = -11.8;
const bays = [-22, -15.28];
const piers = [[-25.49, -25.18], [-18.82, -18.46], [-12.1, south]];
const head = 12.22;
const iron = paintedRail(0x313538), aluminum = paintedRail(0xd0cec0);
const teal = paintedWood(0x157b82);
const grey = blocks({ long: 0.34, high: 0.055, gap: 0.007, rough: 0, vary: 0.045,
  joint: [0.065, 0.076, 0.076], mix: [{ color: [0.124, 0.155, 0.154], share: 1 }] });
const fronts = bays.flatMap(z => {
  const floor = step([glass, z]), sill = floor + 0.83;
  return [
    row(floor, beside([glass, z]), glassDoors({ w: 2, h: head - floor, deep: 0.08, surround: null,
      doors: { leaf: 2.13, leaves: 2, finish: aluminum } })),
    row(sill, beside([glass, z - 2.09], [glass, z + 2.09]), storefront({ w: 2.08, h: head - sill, cols: 1, deep: 0.08,
      fill: { kind: "sash", finish: aluminum, glass: "glassOffice", frame: 0.038, transom: (head - floor - 2.16) / (head - sill) } })),
  ];
});

const wing: Mass = {
  name: "13th and Pennsylvania", walls: grey, outline: [[-477.36, -25.42], [glass, -25.49], [glass, south], [-477.36, south]],
  roof: flat({ y: 13.18, parapet: 0.29, copingHigh: 0.1, copingOut: 0.04, coping: "concrete", cover: "gravel" }),
  faces: [
    { on: "e", rows: fronts },
    { on: "s", rows: [
      row(10.56, beside([-470.04, south], [-474.4, south]), punched({ w: 1.12, h: 1.12, deep: 0.2,
        surround: { wide: 0.074, finish: "steel", out: 0.105 }, sill: { finish: "steel", high: 0.06, out: 0.24 },
        fill: { kind: "sash", finish: aluminum } })),
      row(10.24, beside([-475.94, south]), punched({ w: 0.84, h: 1.94, surround: null, sill: null,
        fill: { kind: "sash", finish: teal, lights: [2, 4] } })),
    ] },
    { on: "n", rows: [row(10.32, beside([-473.79, -25.45], [-471.88, -25.46]),
      punched({ w: 1.38, h: 1.18, surround: null, sill: null, fill: { kind: "sash", finish: iron, lights: [3, 1] } }))] },
  ],
};

// Follow the two setbacks in the walking and camera boundary.
export const shopLine: Pt[] = piers.flatMap(([a, b]): Pt[] =>
  [[glass, a], [edge, a], [edge, b], [glass, b]]).slice(1, -1);

const trim: Part = ({ sink, low }) => {
  const f = facing(glass, 0, south, 90);
  for (const [a, b] of piers)
    block(sink, grey, f, [south - b, south - a], [8.5, head], [-0.02, edge - glass]);
  block(sink, grey, f, [0, 13.69], [head, 13.47], [0, edge - glass]);
  block(sink, "concrete", f, [-0.035, 13.73], [13.47, 13.57], [0.04, 0.53]);
  for (const z of bays) {
    const b = facing(glass, step([glass, z]), z, 90);
    for (const s of [-1, 1]) {
      const mid = 2.09 * s;
      block(sink, aluminum, b, [mid - 1.062, mid + 1.062], [0.79, 0.84], [-0.04, 0.056]);
      block(sink, aluminum, b, [s * 1.025 - 0.031, s * 1.025 + 0.031], [0.8, head - b.origin[1]], [0, 0.018]);
    }
    block(sink, aluminum, b, [-0.99, 0.99], [-0.12, 0.012], [-0.09, 0.075]);
  }
  // The lunch counter occupies only the north display. Keep its seats
  // tucked against the wall so both doors still open onto the walk.
  const counter = facing(glass, step([glass, -24.1]), -24.1, 90);
  low([[glass, -25.1], [glass + 0.81, -25.1], [glass + 0.81, -23.14], [glass, -23.14]]);
  block(sink, iron, counter, [-1, 1], [0.95, 1.02], [-0.04, 0.44], { back: true });
  block(sink, teal, counter, [-1, 1], [0.965, 1.017], [0.44, 0.462]);
  for (const [i, color] of [0x8d9b4b, 0xeab130, 0xc65339].entries()) {
    const u = (i - 1) * 0.62, base = step([glass + 0.6, -24.1 - u]) - counter.origin[1];
    turnedShaft(sink, iron, counter.at(u, 0, 0.6),
      [[base - 0.045, 0.14], [base + 0.035, 0.14], [base + 0.07, 0.047], [0.65, 0.047], [0.69, 0.13]], 10);
    turnedShaft(sink, paintedRail(color), counter.at(u, 0, 0.6), [[0.68, 0.144], [0.71, 0.17], [0.75, 0.17]], 12, true);
  }
  if (sink.far) return;
  // Pickup ledge and the tracks for the sliding service sash.
  const hatch = facing(-470.04, 10.56, south, 180);
  block(sink, iron, hatch, [-0.72, 0.72], [-0.094, -0.056], [0, 0.36], { back: true });
  block(sink, aluminum, hatch, [-0.023, 0.023], [0, 1.12], [-0.19, -0.125], { back: true });
  for (const u of [-0.88, 0.88]) block(sink, iron, counter, [u - 0.023, u + 0.023], [-0.16, 0.95], [0.34, 0.39], { back: true });
  for (const [i, color] of [0xc84229, 0xe69735, 0x9bbd8b, 0xbb3827, 0xe0a549].entries()) {
    const at = f.at(0.54 + i * 0.52, head, 0.255);
    turnedShaft(sink, iron, at, [[-0.41, 0.011], [0, 0.011]], 5);
    turnedShaft(sink, paintedRail(color), at, [[-0.34, 0.034], [-0.23, 0.114], [-0.17, 0.114], [-0.08, 0.048]], 8, true);
  }
  for (const x of [-473.79, -471.88]) {
    const grille = facing(x, 10.32, -25.49, 0);
    for (let i = -4; i <= 4; i++)
      block(sink, iron, grille, [i * 0.15 - 0.009, i * 0.15 + 0.009], [-0.04, 1.22], [0, 0.025], { back: true });
    for (const y of [0.09, 1.09]) block(sink, iron, grille, [-0.73, 0.73], [y, y + 0.03], [-0.075, 0.03], { back: true });
  }
};

// Only the southeast corner has a clearly visible guard. The two raised
// shapes behind it follow the scan. Their exact fittings are uncertain.
const roof: Part = site => {
  for (const [x, z, w, d, y] of [[-472.48, -14.11, 0.95, 3.28, 14.3], [-473.55, -17.27, 0.56, 0.62, 14.02]]) {
    const f = facing(x, 0, z, 0);
    block(site.sink, "steel", f, [-w / 2, w / 2], [13.17, y - 0.065], [-d / 2, d / 2], { back: true });
    block(site.sink, iron, f, [-w / 2 - 0.03, w / 2 + 0.03], [y - 0.065, y], [-d / 2 - 0.03, d / 2 + 0.03], { back: true });
  }
  if (site.sink.far) return;
  for (const y of [13.84, 14.01, 14.18]) {
    block(site.sink, iron, facing(-468.48, y, -11.9, 90), [0, 6.74], [-0.007, 0.007], [-0.007, 0.007], { back: true });
    block(site.sink, iron, facing(-477.28, y, -11.9, 180), [0, 8.8], [-0.007, 0.007], [-0.007, 0.007], { back: true });
  }
  railing({ path: [[-477.28, 13.57, -11.9], [-468.48, 13.57, -11.9], [-468.48, 13.57, -18.64]], high: 0.84, finish: iron, gap: 0.155, stops: false })(site);
};

// The change of roof height at x = -477 places the café in the older
// house, behind the shops. Its entrance and bay project into the patio.
const eaves = { cover: "shingle", edge: "whitePaint", soffit: "whitePaint", gutter: "metal", caps: null } as const;
const upper = punched({ w: 1.07, h: 1.78, surround: { wide: 0.092, finish: "whitePaint" }, sill: null,
  fill: { kind: "sash", finish: "whitePaint", transom: 0.49, upper: [3, 2], glass: "glassHome" } });
const house: Mass = {
  name: "Pennsylvania house", walls: creamBrick,
  outline: [[-495.96, -25.35], [-477.36, -25.42], [-477.36, -11.74], [-495.9, -11.68]],
  roof: hip({ ...eaves, eave: 17.81, pitch: 26, over: 0.58 }),
  faces: [
    { on: "s", rows: [
      row(14.62, beside(...[-493.72, -490.32, -487, -484.94, -482, -479.06].map(x => [x, -11.7] as Pt)), upper),
      windows(["s", -11.7], 10.72, [-493.72, -490.32], 1.54, 2.02, teal),
    ] },
    { on: "e", rows: [row(14.62, beside([-477.36, -22.7], [-477.36, -19.55], [-477.36, -17.82], [-477.36, -14.46]), upper)] },
    { on: "w", rows: [windows(["w", -495.93], 14.65, [-22, -18.5, -15])] },
  ],
};
const entry: Mass = {
  name: "Café entrance", walls: creamBrick,
  outline: [[-483.4, -11.86], [-477.41, -11.86], [-477.41, -11.13], [-483.4, -11.13]],
  roof: shed({ ...eaves, eave: 13.26, pitch: 17, falls: "s", over: 0.23, overRake: 0.14 }),
  faces: [{ on: "s", rows: [
    row(step([-478.58, -11.13]), beside([-478.58, -11.13]), glassDoors({ w: 1.19, h: 2.6, deep: 0.24, surround: null, doors: { leaves: 1, finish: teal } })),
    row(10.45, beside([-481.28, -11.13]), storefront({ w: 3.12, h: 2.18, cols: 2, stoneFinish: "metal",
      fill: { kind: "sash", finish: "metal", lights: [3, 4] } })),
  ] }],
};
const bay: Mass = {
  name: "Café bay", walls: paintedWood(0x664631),
  outline: [[-488.12, -11.85], [-483.64, -11.85], [-484.52, -10.48], [-487.24, -10.48]],
  roof: hip({ ...eaves, eave: 13.16, pitch: 23, over: 0.22 }),
  faces: [1, 2, 3].map(on => ({ on, rows: [
    row(10.83, on === 2 ? 1.36 : 0.815, storefront({ w: on === 2 ? 2.42 : 1.36, h: 2.02, cols: on === 2 ? 3 : 2,
      stoneFinish: teal, fill: { kind: "sash", finish: teal, transom: 0.33, upper: [2, 2] } })),
    row(10.18, on === 2 ? 1.36 : 0.815, punched({ w: on === 2 ? 2.32 : 1.22, h: 0.4, surround: null, sill: null,
      fill: { kind: "blind", finish: teal, panel: true } })),
  ] })),
};
const dormers = (["s", "e", "w"] as const).map((faces, i) =>
  dormer({ faces, at: ([[-486.1, -11.71], [-477.36, -18.68], [-495.92, -18.55]] as const)[i],
    wide: 2.98, deep: 3.44, foot: 17.12, sill: 18.15, eave: 19.73, walls: creamBrick,
    roof: hip({ ...eaves, eave: 19.73, pitch: 24, over: 0.25 }),
    put: storefront({ w: 2.29, h: 1.21, cols: 3, stoneFinish: "whitePaint", sash: { finish: "whitePaint", hung: true, transom: 0 } }) }));

const cafeTables = [-490.4, -485.88, -481.32];
export const shopMasses = [wing, house, entry, bay, ...dormers];
export const shopParts: Part[] = [
  trim, roof, seating(cafeTables, -9.39),
  patio([[-492, -11.61], [-492, -8.61], [-479.93, -8.61]]),
  ({ sink, wall }) => {
    if (!sink.far) for (const x of cafeTables)
      umbrella(sink, facing(x, step([x, -9.39]), -9.39, 180), x === -485.88 ? 1.01 : 1.26, plain([0.76, 0.54, 0.31]));
    wall(entry.outline);
    wall(bay.outline);
    block(sink, "limestone", facing(-486.61, 0, -11.69, 180), [-9.24, 9.24], [14.47, 14.63], [-0.07, 0.09]);
    block(sink, "limestone", facing(-477.36, 0, -18.58, 90), [-6.84, 6.84], [14.47, 14.63], [0, 0.09]);
  },
];

const fascia = (text: string, z: number, w: number, ground: string, ink?: string): Sign => ({
  text, at: [edge, z], up: 12.86 - step([edge + 0.6, z]), w, h: 0.56, faces: "e", out: 0.075, ground, ink,
});
export const shopNames: Sign[] = [
  fascia("GINGER PIG", -13.67, 2.69, "#173779", "#ffcd38"),
  fascia("INSOMNIA COOKIES", -18.64, 4.26, "#302441"),
  fascia("RUSH BOWLS", -23.49, 2.65, "#363936", "#ffb354"),
  { text: "1203", at: [glass, -14.79], up: 2.36, w: 0.41, h: 0.16, faces: "e", out: -0.044, ink: "#263338", ground: "#efe9de" },
  { text: "WARM COOKIES", at: [glass, -17.37], up: 1.55, w: 1.64, h: 0.3, faces: "e", out: -0.044, ground: "#332b41" },
  { text: "SMOOTHIES", at: [glass, -24.09], up: 1.88, w: 1.23, h: 0.25, faces: "e", out: -0.044, ground: "#223230" },
  { text: "CAFÉ AION", at: [-478.77, -11.13], up: 3, w: 2.12, h: 0.47, faces: "s", out: 0.1, ink: "#f4d476" },
];
