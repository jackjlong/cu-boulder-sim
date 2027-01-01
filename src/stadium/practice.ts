import {
  arched, box, even, gable, glassDoors, hallSite, middle, panel, punched, row, scanned, storefront, type Band, type FaceSpec, type HallPlan, type Mass, type Part, type Pt, type Vec,
} from "../kit/index.ts";

// Indoor Practice Facility, 2016. Roof, walls and ground: laser scan, 2020. East side, solar panels and the skylight along the ridge:
// CHMP-champions-aerial-ne. North gable: CHMP-ipf-champions-aerial. South gable: IPRC-eaststand-ipf-from-field.
// The survey ring stands 1.5 m west and 1 m north of the scan, so the building follows the scan.

const floor = -12;
const up = (y: number) => y - floor;
const pale = "limestone" as const;
const band = (y: number, high = 0.25): Band => ({ y: up(y), high, out: 0.08, finish: pale });
const planes = [[496.37, -0.13, -146.93, 22.8, 270], [532.56, 1.22, -155.02, 22.6, 90]] as const;
const hall: Pt[] = [[478, -204.1], [491.5, -204.1], [491.5, -210.4], [541, -210.4], [541, -204.1], [553.6, -204.1], [553.6, -83.4], [478, -83.4]];

const gableEnd = (sill: number, w: number): FaceSpec["rows"] => [
  row(sill, middle(w > 18 ? 0 : 0), arched({ w, h: up(3.6) - sill, deep: 0.5, surround: { finish: pale, wide: 0.6, out: 0.08, stones: 25 }, sash: { lights: [8, 6], frame: 0.12, bar: 0.06 } })),
];
const lights = punched({ w: 3.4, h: 2.3, deep: 0.2, cols: 3, stone: 0.1, stoneFinish: "metal", surround: null, sash: { lights: [1, 1] } });
const masses: Mass[] = [
  {
    name: "practice hall", outline: hall, walls: pale, roof: scanned(planes, { over: 0.6, overRake: 0.5 }), bases: [{ to: up(-9.7), finish: "sandstone", out: 0.1 }],
    faces: [
      { on: 2, rows: gableEnd(up(-12.2), 16.4), bases: [{ to: up(-21), finish: pale, out: 0.12 }, { to: up(-8.2), finish: "sandstone", out: 0.06 }], bands: [band(-8.3)] },
      { on: 6, rows: gableEnd(up(-8.6), 15), bases: [{ to: up(-9), finish: "sandstone", out: 0.08 }], bands: [band(-9)] },
      { on: 5, rows: [row(up(-11.6), even(15, 18, 12), lights)], bases: [{ to: up(-13.2), finish: "sandstone", out: 0.1 }], bands: [band(-13.2, 0.18)] },
      { on: 7, rows: [row(up(-10.6), even(12, 14, 4), punched({ w: 2.4, h: 1.6, surround: null, sash: { lights: [3, 1] } }))], bases: [{ to: up(-11), finish: "sandstone", out: 0.08 }] },
      { on: [0, 4], walls: "sandstone", rows: [row(up(-11), middle(), punched({ w: 2.2, h: 2.4, surround: null }))] },
    ],
  },
  {
    // One pair of doors opens on the lower court, the other on the upper one. See plaza.ts.
    name: "entrance", outline: box(469.1, 480, -187.9, -176), roof: gable({ eave: -8.1, ridge: -5.84, along: "e", over: 0.4 }),
    faces: [{ on: "w", rows: [row(up(-20.2), [3.15], storefront({ w: 5, h: 4, cols: 4, fill: { kind: "doors", style: "glazed", leaf: 2.4 } })), row(up(-14.6), middle(), panel({ w: 6, h: 3.4 }))] }, { on: "s", rows: [row(up(-12.7), [3], glassDoors({ w: 2, h: 2.8 }))] }],
  },
];

/** Something laid on the roof between two lines of the slope. */
const laid = (slope: 0 | 1, x0: number, x1: number, z0: number, z1: number, high: number, finish: "black" | "glassOffice" | "steel"): Part => ({ sink }) => {
  const [px, py, , deg, fall] = planes[slope];
  const y = (x: number) => py - (x - px) * Math.tan((deg * Math.PI) / 180) * (fall === 90 ? 1 : -1) + high;
  const t = Math.tan((deg * Math.PI) / 180) * (fall === 90 ? 1 : -1);
  const top: Vec[] = [[x0, y(x0), z1], [x1, y(x1), z1], [x1, y(x1), z0], [x0, y(x0), z0]];
  sink.face(finish, top, [t, 1, 0]);
  for (const z of [z0, z1]) sink.face(finish, [[x0, y(x0) - high, z], [x1, y(x1) - high, z], [x1, y(x1), z], [x0, y(x0), z]], [0, 0, z === z1 ? 1 : -1]);
  for (const x of [x0, x1]) sink.face(finish, [[x, y(x) - high, z0], [x, y(x) - high, z1], [x, y(x), z1], [x, y(x), z0]], [x === x1 ? 1 : -1, 0, 0]);
};
/** Dark panels in a grid with narrow gaps. */
const solar = (slope: 0 | 1, x0: number, x1: number, z0: number, z1: number, across: number, along: number): Part => (site) => {
  const { far } = site.sink;
  const [m, n] = far ? [1, 1] : [across, along];
  const [w, l] = [(x1 - x0) / m, (z1 - z0) / n], gap = far ? 0 : 0.06;
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) laid(slope, x0 + i * w + gap, x0 + (i + 1) * w - gap, z0 + j * l + gap, z0 + (j + 1) * l - gap, 0.22, "black")(site);
};

export const practiceId = "way/377378436";
const plan: HallPlan = {
  name: "Indoor Practice Facility", floor, masses,
  parts: [solar(1, 521, 545.5, -190.5, -148.5, 6, 9), solar(1, 521, 545.5, -146, -101, 6, 9), solar(0, 500.5, 511.5, -190, -147, 3, 9), solar(0, 500.5, 511.5, -145, -103, 3, 9), laid(0, 512.4, 515, -193, -100, 0.55, "glassOffice")],
};
export const practice = hallSite(plan, { footprints: [practiceId] });
