import {
  arched, beside, block, blocks, box, even, facing, from, gable, glassDoors, loggia, middle, punched, railing, row, scanned, serviceDoor, steps, vent, wall, woodDoors,
  type Band, type Edges, type FaceSpec, type Frame, type Sink, type Mass, type Part, type Pt, type Row,
} from "../kit/index.ts";
import { openHall } from "./parts/housing.ts";

// Farrand Hall, 1948. An H of Lyons sandstone around two courts, with four tall gabled blocks, each with two dovecote stacks.
// Outline: survey way/28775431. Roofs: laser scan, 2020. Windows: photographs "Farrand Hall, West side" and FRND-farrand-cu,
// with both cameras solved. They agree within 0.1 m on the storeys: 2.7 m apart.
// The hall has been under renovation since 2025 and no photograph of the new work was found, so this is the hall before it.
// The east court, the north and south sides follow the west side. GUESS.

const floor = 2.1;
const up = (y: number) => y - floor;

/** Red-brown split stone in flat courses. Photographs: green 0.66 and blue 0.44 of red in the sun. */
const stone = blocks({
  high: 0.1, long: 0.55, gap: 0.01, rough: 0.85, vary: 0.15, broken: true, joint: [0.17, 0.105, 0.068],
  mix: [
    { color: [0.43, 0.265, 0.165], share: 5 }, { color: [0.37, 0.205, 0.13], share: 3 }, { color: [0.51, 0.35, 0.21], share: 2 },
    { color: [0.28, 0.16, 0.105], share: 1.4 }, { color: [0.56, 0.43, 0.3], share: 0.8 },
  ],
});
const edges: Edges = { over: 0.38, overRake: 0.14, thick: 0.11, edge: "limestone", gutter: "limestone" };
const room = punched({ w: 0.9, h: 1.42, deep: 0.14, surround: { wide: 0.13, out: 0.03 }, sash: { lights: [2, 3] } });
const slit = punched({ w: 0.55, h: 1.46, deep: 0.14, surround: { wide: 0.13, out: 0.03 }, sash: { lights: [1, 3] } });
const big = arched({ w: 1.86, h: 2.95, deep: 0.3, surround: { finish: stone, wide: 0.42, out: 0.02, stones: 15 }, sill: { high: 0.16, out: 0.06 }, sash: { lights: [4, 3], transom: 0.31, upper: [2, 1], hung: false, finish: "black" } });

/** Storeys of rooms. The rooms on the outer sides sit 0.3 m lower in the photographs. */
const court = [10.92, 8.22, 5.53, 2.93, -0.38].map(up), outer = [7.9, 5.02, 2.25, -0.43, -3.1].map(up);
const bands: Band[] = [{ y: up(8.0), high: 0.2, out: 0.04 }, { y: up(2.1), high: 0.22, out: 0.05 }];

/** Stack with three holes along the court and one across. */
const stack = (x: number, z: number, top = 16.95, long = 3): Mass => {
  const eave = top - 0.45;
  return from(eave - 1.05, {
    name: "chimney", outline: box(x - 0.66, x + 0.66, z - long / 2, z + long / 2), foot: 6,
    roof: gable({ eave, pitch: 26, along: "n", over: 0.16, overRake: 0.1, thick: 0.1, gutter: null, edge: "limestone" }),
    faces: [
      { on: ["e", "w"], rows: [{ at: even(3, 0.25, 0.25), sill: 0, put: vent({ w: 0.46, h: 0.62, sill: { high: 0.08 } }) }] },
      { on: ["n", "s"], rows: [{ at: middle(), sill: 0, put: vent({ w: 0.46, h: 0.62, sill: { high: 0.08 } }), far: false }] },
    ],
  });
};
const span = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)] as const;
const rect = (x0: number, x1: number, z0: number, z1: number) => { const [w, e] = span(x0, x1), [n, s] = span(z0, z1); return box(w, e, n, s); };

type Corner = {
  side: "n" | "s"; end: "w" | "e";
  /** x of the low front, of the gable behind it, of the tall block's end and of its far side. */
  front: number; second: number; tall: number; back: number;
  /** z of the outer wall of the bar, of the court wall, of the tall block's outer wall, of the wing's end and of its low tip. */
  bar: number; court: number; high: number; wing: number; tip: number; frontCourt: number;
  /** x of the inner side of the wing and of the narrower tip's outer side. */
  inner: number; tipOut: number;
  /** Ridges of the low front, the second gable and the tall block, as [height, z]. */
  ridges: readonly (readonly [number, number])[];
  /** The two stacks. */
  stacks: readonly [number, number]; shoulder?: number;
};
const tilt = 22.2;
const loungeOffsets = [1.45, 4.05, 6.65];
function corner(o: Corner): Mass[] {
  const s = o.side === "s" ? 1 : -1, e = o.end === "e" ? 1 : -1;
  const street = o.side, yard = s > 0 ? "n" : "s", inward = e > 0 ? "w" : "e";
  const ridge = ([y, z]: readonly [number, number]) => scanned([[0, y, z, tilt, 0], [0, y, z, tilt, 180]], edges);
  const [low, mid, top] = o.ridges;
  const columns = (xs: number[], z: number) => beside(...xs.map((x) => [x, z] as Pt));
  const along = (zs: number[], x: number) => beside(...zs.map((z) => [x, z] as Pt));
  // Photograph: windows 1.1, 4.25 and 7.3 m in from the court corner's stack. The door has a small tiled hood.
  const three = [2.75, 5.9, 9.0].map((d) => o.tall - e * d);
  const relief = arched({ w: 1.2, h: 1.95, relief: true, surround: { finish: stone, wide: 0.3, out: 0.02, stones: 11 }, sill: null });
  const west = e < 0;
  const lounge = columns(loungeOffsets.map((d) => o.front + d), o.frontCourt);
  const yardRows: Row[] = [
    { at: columns(three, o.court), sill: court.slice(0, 4), put: room },
    { at: columns([three[0], three[2]], o.court), sill: court[4], put: room, far: false },
    { ...row(court[4], columns([three[0], three[2]], o.court), relief), far: false },
    // The centre window has a second relieving arch just below the upper string course.
    ...(west ? [{ ...row(court[2], columns([three[1]], o.court), relief), far: false }] : []),
    ...(west
      ? [row(up(-1.25), columns([three[1]], o.court), woodDoors({ w: 1.05, h: 2.15, surround: { wide: 0.22 }, doors: { leaves: 1 } }))]
      : [{ at: columns(three, o.court), sill: up(-3.1), put: room, far: false }]),
  ];
  const face = (zs: number[]): Row[] => [{ at: along(zs, o.tall), sill: outer.slice(1, 4), put: room }, ...(west && s > 0 ? [] : [{ at: along(zs, o.tall), sill: outer[4], put: room, far: false }])];
  const shoulder = o.shoulder ?? o.back;
  const midZ = (o.ridges[0][1]);
  return [
    {
      // Scan: ridge 15.05 to 15.15, off the middle, so the court eave stands higher.
      name: o.side + o.end + " tower",
      outline: rect(o.tall, shoulder, o.high, o.court), roof: west ? { ...ridge(top), pipe: "metal", pipes: [[s > 0 ? 0 : 2, s > 0 ? 1.55 : shoulder - o.tall - 1.55]] } : ridge(top), bands,
      faces: [
        { on: "all", rows: [] },
        { on: yard, rows: yardRows },
        { on: street, rows: [{ at: columns([o.tall - e * 3, o.tall - e * 9], o.high), sill: up(9.6), put: room }] },
        {
          on: o.end,
          rows: [
            row(up(9.95), along([top[1]], o.tall), loggia({ w: 1.2, h: 3.12, bays: 3, pier: 0.33, head: "round", deep: 1.5, columns: { radius: 0.13 }, surround: { finish: stone, wide: 0.32, out: 0.02, stones: 11 }, sill: { high: 0.14, out: 0.06 } })),
            row(up(8.0), along([top[1] + s * 0.2], o.tall), room),
            row(outer.slice(0, 4), along([o.high - s * 1.35], o.tall), room),
          ],
        },
        { on: inward, rows: [] },
      ],
    },
    {
      name: o.side + o.end + " wing", outline: rect(o.tall - e * 0.32, o.inner, o.wing, o.high - s * 0.6),
      roof: scanned([[o.tall, 7.2, 0, tilt, e > 0 ? 90 : 270], [o.inner, 7.2, 0, tilt, e > 0 ? 270 : 90]], edges), bands: [],
      faces: [
        { on: "all", rows: [] },
        { on: o.end, rows: face([o.wing - s * 2.75, o.wing - s * 7.25]) },
        { on: inward, rows: [{ at: along([1.9, 5, 8.1].map((d) => o.wing - s * d), o.inner), sill: outer.slice(1, 3), put: room }, { at: along([1.9, 5, 8.1].map((d) => o.wing - s * d), o.inner), sill: outer[3], put: room, far: false }, ...(west && s > 0 ? [] : [{ at: along([1.9, 5, 8.1].map((d) => o.wing - s * d), o.inner), sill: outer[4], put: room, far: false }])] },
        { on: street, rows: [row(up(5.02), columns([(o.tall + o.tipOut) / 2], o.wing), room)] },
      ],
    },
    {
      // Scan: a lean-to end that falls away from the wing, from 6.55 to 5.
      name: o.side + o.end + " tip", outline: rect(o.tipOut, o.inner, o.tip, o.wing - s), roof: scanned([[0, s > 0 ? 5.45 : 5.15, o.tip, 21.3, s > 0 ? 180 : 0]], edges), bands: [],
      faces: [{ on: "all", rows: [] }, { on: street, rows: [{ at: even(2, 0.6, 0.6), sill: outer.slice(2, 4), put: room, far: false }] }],
    },
    {
      name: o.side + o.end + " second gable", outline: rect(o.second, o.tall - e * 2, o.bar, o.court), roof: ridge(mid), bands: [],
      faces: [
        { on: "all", rows: [] },
        { on: o.end, rows: [row(up(5.32), along([mid[1] - s * 0.05], o.second), slit)] },
        { on: yard, rows: [{ at: columns([(o.second + o.tall) / 2], o.court), sill: [court[2], court[3]], put: room, far: false }] },
      ],
    },
    {
      name: o.side + o.end + " front", outline: rect(o.front, o.second - e * 2, o.bar, o.frontCourt), roof: ridge(low), bands: [],
      faces: [
        { on: "all", rows: [] },
        { on: o.end, rows: [row(up(-1.6 + (s < 0 ? 0.2 : 0)), along([midZ - 1.45, midZ + 1.45], o.front), big)] },
        { on: west ? street : [yard, street], rows: [{ ...row(up(-0.9), even(2, 1, 1), room), far: false }] },
        ...(west ? [{ on: yard, rows: [{
          ...row(up(-1.6), lounge, { ...big, w: 1.7, surround: { finish: stone, wide: 0.32, out: 0.035, stones: 13 } }),
          far: arched({ w: 1.7, h: 2.95, surround: null, sill: null }),
        }] }] : []),
      ],
    },
    ...o.stacks.map((x) => stack(x, o.court - (s > 0 ? -1 : 1) * 1.5)),
  ];
}

/** The bar behind the tall blocks, between the wings. */
const bar = (side: "n" | "s", street: number, yard: number): Mass => {
  const out = [425.3, 428.4, 431.55, 434.7, 437.85, 441].map((x) => [x, street] as Pt), low = side === "n";
  const rows: Row[] = [{ at: beside(...out), sill: outer.slice(0, 4), put: room }];
  if (low) rows.push({ at: beside(...out.filter(([x]) => Math.abs(x - 431.4) > 1)), sill: outer[4], put: room, far: false });
  rows.push(low ? row(up(-5.0), beside([431.3, street]), serviceDoor({ w: 1.6, h: 2.3, surround: { wide: 0.2 } })) : row(up(-3.9), beside([433.34, street]), glassDoors({ w: 1.7, h: 2.4 })));
  if (!low) rows[0] = { at: beside(...out), sill: outer.slice(0, 3), put: room };
  const inYard: FaceSpec = {
    on: low ? "s" : "n",
    rows: [
      { at: beside([423.75, yard], [426.45, yard]), sill: court.slice(1, 4), put: room },
      row(court[4], beside([424.85, yard]), room),
      row(up(-1.3), beside([426.55, yard]), glassDoors({ w: 1.05, h: 3.3, surround: null, doors: { leaves: 1, leaf: 2.2 } })),
    ],
  };
  return {
    name: side + " bar", outline: rect(420, 448, street, yard), bands,
    // Scan: ridge 12.1.
    roof: scanned(low ? [[0, 9.79, street, tilt, 0], [0, 10.1, yard, tilt, 180]] : [[0, 9.84, yard, tilt, 0], [0, 10, street, tilt, 180]], edges),
    faces: [{ on: "all", rows: [] }, { on: side, rows }, inYard],
  };
};

const bayX = 426.6, mid = 297.85;
/** The flights beside the curved bay: from the foot in the court, along the wall and up to the deck. [x, z] of both edges. */
const sweep: readonly { y: number; near: Pt; far: Pt }[] = (() => {
  // Scan: treads from -1.1 at x 423 to 1.3 at z 295.6.
  const nodes: [number, Pt, Pt][] = [
    [-1.35, [422.7, 291.35], [422.7, 292.75]], [-0.5, [424.9, 291.45], [424.6, 292.85]], [0.1, [426.4, 292.1], [425.4, 293.35]], [0.62, [427.0, 293.3], [425.75, 294.05]], [1.3, [426.75, 295.65], [425.75, 295.65]],
  ];
  const count = 17, out: { y: number; near: Pt; far: Pt }[] = [];
  for (let i = 0; i <= count; i++) {
    const y = -1.35 + (2.65 * i) / count;
    const k = Math.max(1, nodes.findIndex(([top]) => top >= y - 1e-9)), [y0, a0, b0] = nodes[k - 1], [y1, a1, b1] = nodes[k], t = (y - y0) / (y1 - y0);
    const blend = (p: Pt, q: Pt): Pt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    out.push({ y, near: blend(a0, a1), far: blend(b0, b1) });
  }
  return out;
})();
/** The two diagonal glazing bars above the transom, visible from the field. */
function fan(sink: Sink, f: Frame, radius: number) {
  for (const sign of [-1, 1]) {
    const d = radius / Math.sqrt(2);
    sink.face("black", [f.at(-0.022, 0), f.at(0.022, 0), f.at(sign * d + 0.022, d), f.at(sign * d - 0.022, d)], f.out);
  }
}

/** The header photo shows the crown and stepped joints below the landing. Spring height and lower infill estimated. */
function landingArch(sink: Sink, f: Frame) {
  const spring = -0.63, radius = 1.12;
  const at = (i: number, r: number, depth: number) => {
    const angle = i * Math.PI / 16;
    return f.at(r * Math.cos(angle), spring + r * Math.sin(angle), depth);
  };
  for (let i = 0; i < 16; i++) {
    sink.face("glass", [f.at(0, spring, 0.025), at(i, radius, 0.025), at(i + 1, radius, 0.025)], f.out);
    sink.face("buff", [at(i, radius, 0.08), at(i, 1.58, 0.08), at(i + 1, 1.58, 0.08), at(i + 1, radius, 0.08)], f.out);
    sink.face("limestone", [at(i, 1.58, 0.11), at(i, 1.58, 0), at(i + 1, 1.58, 0), at(i + 1, 1.58, 0.11)]);
    const a = i + 0.025, b = i + 0.975;
    sink.face("limestone", [at(a, radius, 0.11), at(a, 1.58, 0.11), at(b, 1.58, 0.11), at(b, radius, 0.11)], f.out);
    sink.face("buff", [at(a, radius, 0.02), at(a, radius, 0.11), at(b, radius, 0.11), at(b, radius, 0.02)]);
  }
  fan(sink, f.shift(0, spring, 0.05), radius);
  block(sink, "black", f, [-0.018, 0.018], [spring, spring + radius], [0.025, 0.06]);
  block(sink, "black", f, [-radius, radius], [spring - 0.06, spring], [0, 0.07]);
  for (const side of [-1, 1]) {
    for (let i = -3; i <= 4; i++) {
      const y = spring + i * 0.34;
      const cut = Math.sqrt(1.58 ** 2 - Math.max(0, y - spring) ** 2);
      const width = 2.2 - Math.max(radius, cut);
      const left = side < 0 ? -2.2 : 2.2 - width;
      block(sink, "limestone", f, [left, left + width], [y, y + 0.32], [0, 0.065]);
    }
  }
}

/** Two curved limestone flights up to a deck, with stone balustrades, under the great arch. */
const grandStair: Part = ({ sink, low, step }) => {
  const foot = -1.9, deck = 1.3;
  for (const s of [-1, 1]) {
    const p = ([x, z]: Pt): Pt => [x, mid + s * (z - mid)];
    for (let i = 1; i < sweep.length; i++) {
      const a = sweep[i - 1], b = sweep[i];
      const ring = [p(a.near), p(a.far), p(b.far), p(b.near)];
      const across: Pt = [b.near[0] - a.near[0], (b.near[1] - a.near[1]) * s];
      step(ring, () => b.y);
      low([ring[1], ring[2], [ring[2][0] - 0.1, ring[2][1]], [ring[1][0] - 0.1, ring[1][1]]]);
      if (sink.far) continue;
      sink.face("concrete", ring.map(([x, z]) => [x, b.y, z]), [0, 1, 0]);
      sink.face("concrete", [[ring[0][0], a.y, ring[0][1]], [ring[1][0], a.y, ring[1][1]], [ring[1][0], b.y, ring[1][1]], [ring[0][0], b.y, ring[0][1]]], [-across[0], 0, -across[1]]);
      // The outer edge: stone below the treads, then the balustrade's foot and hand rail.
      const [q0, q1] = [ring[1], ring[2]], away: Pt = [q0[0] - ring[0][0], q0[1] - ring[0][1]];
      sink.face(stone, [[q0[0], foot, q0[1]], [q1[0], foot, q1[1]], [q1[0], b.y, q1[1]], [q0[0], b.y, q0[1]]], [away[0], 0, away[1]]);
      for (const [edge0, edge1] of [[ring[1], ring[2]], [ring[0], ring[3]]] as const) {
        if (edge0 === ring[0] && i > 8) continue; // The wall takes over here.
        const long = Math.hypot(edge1[0] - edge0[0], edge1[1] - edge0[1]);
        const f = facing(edge0[0], 0, edge0[1], (Math.atan2(edge1[1] - edge0[1], edge1[0] - edge0[0]) * 180) / Math.PI + 180);
        const lift = (u: number) => a.y + ((b.y - a.y) * u) / long;
        const bar = (v0: number, v1: number, w: number) => {
          for (const d of [-1, 1]) sink.face("limestone", [f.at(0, lift(0) + v0, w * d), f.at(-long, lift(long) + v0, w * d), f.at(-long, lift(long) + v1, w * d), f.at(0, lift(0) + v1, w * d)], [f.nx * d, 0, f.nz * d]);
          sink.face("limestone", [f.at(0, lift(0) + v1, -w), f.at(-long, lift(long) + v1, -w), f.at(-long, lift(long) + v1, w), f.at(0, lift(0) + v1, w)], [0, 1, 0]);
        };
        bar(0.02, 0.2, 0.12);
        bar(0.84, 1.0, 0.14);
        // Square stone posts divide the runs of narrow iron pickets.
        const post = i === 1 || i === 8 || i === 14;
        const r = post ? 0.105 : 0.018;
        for (const u of post ? [long / 2] : [long / 4, 3 * long / 4])
          block(sink, post ? "limestone" : "black", f, [-u - r, -u + r], [lift(u) + 0.16, lift(u) + 0.88], [-r, r], { back: true, top: false, bottom: false });
      }
    }
  }
  if (sink.far)
    for (const s of [-1, 1]) {
      // From afar each flight is a sloped walk with one solid rail.
      const at = (i: number, edge: "near" | "far", y: number): [number, number, number] => [sweep[i][edge][0], sweep[i].y + y, mid + s * (sweep[i][edge][1] - mid)];
      for (const [i, j] of [[0, 6], [6, 12], [12, 17]]) {
        sink.face("concrete", [at(i, "near", 0), at(i, "far", 0), at(j, "far", 0), at(j, "near", 0)], [0, 1, 0]);
        for (const d of [-1, 1]) sink.face("limestone", [at(i, "far", 0), at(j, "far", 0), at(j, "far", 1), at(i, "far", 1)], [-0.6 * d, 0, -0.8 * s * -d]);
        const low = (k: number): [number, number, number] => [at(k, "far", 0)[0], foot, at(k, "far", 0)[2]];
        sink.face(stone, [low(i), low(j), at(j, "far", 0), at(i, "far", 0)], [-0.6, 0, 0.8 * s]);
      }
    }
  const f = facing(425.75, 0, mid, 270), half = 2.2;
  block(sink, "concrete", f, [-half, half], [deck - 0.2, deck], [-1.4, 0.05]);
  block(sink, "limestone", f, [-half, half], [foot, deck - 0.2], [-1.4, 0], { top: false });
  block(sink, "limestone", f, [-half, half], [deck, deck + 0.18], [-0.24, 0]);
  block(sink, "limestone", f, [-half, half], [deck + 0.84, deck + 1], [-0.26, 0.02]);
  for (const u of [-half + 0.15, 0, half - 0.15]) block(sink, "limestone", f, [u - 0.15, u + 0.15], [deck, deck + 0.9], [-0.27, 0.03], { back: true });
  if (!sink.far) for (let u = -half + 0.45; u < half - 0.3; u += 0.16) if (Math.abs(u) > 0.2) block(sink, "black", f, [u - 0.018, u + 0.018], [deck + 0.16, deck + 0.86], [-0.14, -0.1], { back: true, top: false, bottom: false });
  if (!sink.far) landingArch(sink, f);
  step([[425.7, mid - half], [427.4, mid - half], [427.4, mid + half], [425.7, mid + half]], () => deck);
  low([[425.45, mid - half], [425.75, mid - half], [425.75, mid + half], [425.45, mid + half]]);
};

/** Limestone balusters between the columns of a loggia. */
const balusters = (x: number, z: number, faces: "e" | "w"): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(x, 0, z, faces === "e" ? 90 : 270);
  for (const bay of [-1.53, 0, 1.53]) {
    block(sink, "limestone", f, [bay - 0.6, bay + 0.6], [10.78, 10.92], [-0.26, -0.08], { back: true });
    block(sink, "limestone", f, [bay - 0.6, bay + 0.6], [9.95, 10.05], [-0.24, -0.1], { back: true });
    for (let i = -2; i <= 2; i++) block(sink, "limestone", f, [bay + i * 0.23 - 0.05, bay + i * 0.23 + 0.05], [10.05, 10.78], [-0.22, -0.12], { back: true, top: false, bottom: false });
  }
};
/** Oval stone shield, and the pale panels under the arched windows. */
const shield = (x: number, z: number, y: number, faces: "e" | "w"): Part => ({ sink }) => {
  const f = facing(x, 0, z, faces === "e" ? 90 : 270);
  for (const d of [-1.45, 1.45]) block(sink, "buff", f, [d - 0.93, d + 0.93], [y - 4.95, y - 4.25], [0, 0.02], { left: false, right: false, top: false, bottom: false });
  if (sink.far) return;
  for (const d of [-1.45, 1.45]) fan(sink, f.shift(d, y - 2.1, -0.266), 0.89);
  const ring = (r: number, w: number) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return f.at(Math.cos(a) * 0.29 * r, y + Math.sin(a) * 0.45 * r, w); });
  const outer = ring(1, 0), lip = ring(0.9, 0.09);
  for (let i = 0; i < 12; i++) { const j = (i + 1) % 12, a = ((i + 0.5) / 12) * Math.PI * 2; sink.face("limestone", [outer[i], outer[j], lip[j], lip[i]], [f.nx * 0.5 + f.right[0] * Math.cos(a), Math.sin(a), f.nz * 0.5 + f.right[2] * Math.cos(a)]); }
  sink.face("limestone", lip, [f.nx, 0, f.nz]);
};
const board = (x: number, y: number, z: number): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(x, 0, z, 270);
  block(sink, "limestone", f, [-0.58, 0.58], [y - 0.16, y + 0.16], [0, 0.03]);
  block(sink, "redAshlar", f, [-0.54, 0.54], [y - 0.12, y + 0.12], [0.03, 0.045]);
};
const hood = (z: number, faces: "n" | "s"): Mass => {
  const s = faces === "s" ? 1 : -1;
  return { name: "hood", outline: rect(415.0, 417.6, z - s * 0.5, z + s * 1.0), foot: 1.02, soffit: "boarding", walls: "limestone", roof: scanned([[0, 1.15, z + s, 24, faces === "s" ? 180 : 0]], { ...edges, over: 0.15, gutter: null }), far: true };
};

const west = { end: "w" as const, front: 398.17, second: 406.06, tall: 410.45, back: 423.2 }, east = { end: "e" as const, front: 468.7, second: 461, tall: 457.15, back: 444.45, shoulder: 441.2 };
const north = { side: "n" as const, bar: 272.8, court: 284.66, high: 270.25, frontCourt: 282.55 }, south = { side: "s" as const, bar: 322.2, court: 310.24, high: 324.85, frontCourt: 312.65 };

/**
 * The west court. Scan: level at -2.35, and from 418.6 on a terrace at -1.35, up to the walls. The bare ground here is only guessed
 * from the walk in front, up to 3 m too low. Two short slopes lead up to the terrace in line with the front steps.
 */
const slopesUp = [[290.8, 293.2], [302.4, 304.9]] as const;
const courtGround = (base: (x: number, z: number) => number) => (x: number, z: number) => {
  const side = x < 407 ? 2.4 : 0;
  if (x < 398.2 || x > 428 || z < 284.2 - side || z > 310.7 + side) return base(x, z);
  // The front steps climb this part themselves.
  if (x < 401.3 && [292.4, 303.75].some((mid) => Math.abs(z - mid) < 1.1)) return base(x, z);
  const on = slopesUp.some(([a, b]) => z > a && z < b);
  return -2.35 + (on ? Math.min(1, Math.max(0, (x - 417.2) / 2.8)) : x > 418.6 ? 1 : 0);
};

/** The edge of the terrace. From afar only the side that faces the court. */
const ledge = (a: number, b: number): Part => (o) => {
  const x = 418.6, half = 0.21, top = -1.1;
  o.low([[x - half, a], [x + half, a], [x + half, b], [x - half, b]]);
  if (o.sink.far) o.sink.face(stone, [[x, -2.9, a], [x, -2.9, b], [x, top, b], [x, top, a]], [-1, 0, 0]);
  else wall({ from: [x, a], to: [x, b], thick: half * 2, top, foot: -2.9, finish: stone, solid: false })(o);
};

export const farrand = openHall(
  {
    name: "Farrand Hall",
    floor,
    walls: stone,
    masses: [
      {
        name: "curved bay",
        outline: [[430, 292.75], [430, 302.95], [427.3, 302.95], [426.85, 301.4], [bayX, 300.35], [bayX, 295.35], [426.85, 294.3], [427.3, 292.75]],
        roof: scanned([[bayX, 10.88, 0, 1, 270]], { cover: "gravel", over: 0.06, overRake: 0.06, thick: 0.2, edge: "limestone", gutter: null }),
        bands: [{ y: up(9.62), high: 0.95, out: 0.03 }, { y: up(8.0), high: 0.2, out: 0.04 }],
        faces: [
          { on: "all", rows: [] },
          {
            on: 4,
            rows: [
              row(court[1], middle(-1.9, 1.9), room),
              // The great arch. Photograph: pale stones up to 7.6. Trees hide the doors in it. GUESS.
              row(up(1.3), middle(), glassDoors({ w: 3, h: 5.3, head: "round", deep: 0.5, surround: { wide: 0.85, out: 0.06, stones: 17 }, doors: { leaves: 2, leaf: 2.5, upper: [4, 3] } })),
            ],
          },
        ],
      },
      {
        // Scan: tile rises from 9.9 on the west to a flat top at 12.3.
        name: "spine", outline: box(427.44, 439.25, 283, 312), bands,
        roof: scanned([[427.44, 9.91, 0, 22.1, 270], [439.25, 10.45, 0, 22, 90]], { ...edges, flatAt: 12.3 }),
        faces: [
          { on: "all", rows: [] },
          {
            on: "w",
            rows: [
              { at: beside(...[286.6, 290.75, 304.95, 309.1].map((z) => [0, z] as Pt)), sill: court.slice(1, 4), put: room },
              row(up(-0.1), beside([0, 286.6], [0, 309.1]), arched({ w: 1, h: 1.45, surround: { wide: 0.16 }, sash: { lights: [2, 3], hung: false } })),
            ],
          },
          { on: "e", rows: [{ at: beside(...[287.3, 290.45, 293.6, 296.75, 299.9, 303.05, 306.2].map((z) => [0, z] as Pt)), sill: court.slice(1, 4), put: room }, { at: beside(...[287.3, 290.45, 293.6, 296.75, 299.9, 303.05, 306.2].map((z) => [0, z] as Pt)), sill: [court[4], up(-3.1)], put: room, far: false }] },
        ],
      },
      bar("n", north.bar, north.court),
      bar("s", south.bar, south.court),
      ...corner({ ...west, ...north, wing: 261.68, tip: 258.03, inner: 422.3, tipOut: 415.22, ridges: [[3.75, 277.74], [8.24, 282.1], [15.05, 278.6]], stacks: [411.11, 422.3] }),
      ...corner({ ...west, ...south, wing: 333.15, tip: 336.62, inner: 422.7, tipOut: 415.27, ridges: [[3.75, 317.4], [8.24, 313.1], [15.12, 316.33]], stacks: [411.11, 422.3] }),
      ...corner({ ...east, ...north, wing: 261.7, tip: 258.17, inner: 444.65, tipOut: 451.7, ridges: [[3.75, 277.74], [8.24, 282.1], [15.05, 278.6]], stacks: [446.3, 456.49] }),
      ...corner({ ...east, ...south, wing: 333.48, tip: 337, inner: 444.5, tipOut: 451.62, ridges: [[3.75, 317.4], [8.24, 313.1], [15.12, 316.33]], stacks: [446.3, 456.49] }),
      hood(north.court, "s"),
      hood(south.court, "n"),
    ],
    parts: [
      grandStair,
      ({ sink }) => {
        if (sink.far) return;
        for (const { side, frontCourt } of [north, south]) {
          for (const d of loungeOffsets) {
            const f = facing(west.front + d, 0, frontCourt, side === "n" ? 180 : 0);
            fan(sink, f.shift(0, 0.42, -0.266), 0.81);
            block(sink, "buff", f, [-0.85, 0.85], [-2.45, -1.76], [0, 0.025]);
          }
        }
      },
      ...([[410.45, 278.6, "w"], [410.45, 316.33, "w"], [457.15, 278.6, "e"], [457.15, 316.33, "e"]] as const).map(([x, z, f]) => balusters(x, z, f)),
      ...([[398.17, 277.74, 2.72, "w"], [398.17, 317.4, 2.52, "w"], [468.7, 277.74, 2.72, "e"], [468.7, 317.4, 2.52, "e"]] as const).map(([x, z, y, f]) => shield(x, z, y, f)),
      board(398.17, 1.2, 313.55),
      // Scan: the court stands 1.4 m over the walk in front of it, behind a wall with two short flights through it.
      ...([[282.6, 291.3], [293.5, 302.4], [305.1, 312.6]] as const).map(([a, b]) => wall({ from: [398.25, a], to: [398.25, b], thick: 0.42, top: -1.75, finish: stone })),
      ...([292.4, 303.75] as const).map((z) => steps({ at: [401.6, z], faces: "w", wide: 1.8, top: -2.35, landing: 0.4, tread: 0.38, finish: "redAshlar", cheeks: { wide: 0.35, high: 0.35, finish: stone, level: true }, rails: null })),
      // Scan: the edge of the terrace, 0.25 m above it.
      ...([[284.66, slopesUp[0][0]], [slopesUp[0][1], slopesUp[1][0]], [slopesUp[1][1], 310.24]] as const).map(([a, b]) => ledge(a, b)),
      steps({ at: [416.2, north.court], faces: "s", wide: 1.7, top: -1.25, landing: 1.1, cheeks: null, rails: null }),
      steps({ at: [416.2, south.court], faces: "n", wide: 1.7, top: -1.25, landing: 1.1, cheeks: null, rails: null }),
      steps({ at: [433.34, south.bar], faces: "s", wide: 2.6, top: -3.9, landing: 1.3, cheeks: null, rails: null }),
      steps({ at: [431.3, north.bar], faces: "n", wide: 2.4, top: -5, landing: 1.2, cheeks: null, rails: null }),
      railing({ path: [[399.2, -2.3, 294.6], [399.2, -2.3, 301.6]], high: 0.9, gap: 2 }),
    ],
  },
  {
    footprints: ["Farrand Hall"], clear: [[393, 427, 293, 303]], grade: courtGround,
    // The photographs show open ground here. Trees of the survey stay.
    clearPlanted: [[360, 378, 306, 337], [361, 370, 266, 275]],
  },
);
