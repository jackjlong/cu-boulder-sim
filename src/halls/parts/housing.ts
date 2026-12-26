import {
  arched, beside, block, blocks, box, even, facing, from, gable, hallSite, punched, row, scanned, serviceDoor, steps, vent, woodDoors,
  type Edges, type HallPlan, type Mass, type Opening, type Part, type Pt, type Roof, type Row,
} from "../../kit/index.ts";
import { area, inside, sidesOf } from "../../kit/plan.ts";

// Shared by Aden, Brackett, Cockerell, Crosman and Reed, 1957. They share a plan: a long bar of bedrooms, a low lounge across one
// end, a raised attic and dovecote chimneys where they meet, and a low bump at the far end. Each hall keeps its own measurements.

/** Thin split sandstone in tan, rose and ochre. Photograph "Aden hall" in the sun: green 0.70 and blue 0.52 of red, courses 7 to 14 cm. */
export const ledge = blocks({
  high: 0.09, long: 0.46, gap: 0.011, rough: 1, vary: 0.17, broken: true, joint: [0.13, 0.092, 0.066],
  mix: [
    { color: [0.42, 0.29, 0.18], share: 5 }, { color: [0.36, 0.22, 0.14], share: 2.5 }, { color: [0.5, 0.355, 0.185], share: 2 },
    { color: [0.25, 0.155, 0.1], share: 1.8 }, { color: [0.56, 0.44, 0.3], share: 0.8 },
  ],
});
/** Dressed rose stone in large slabs: Hallett's piers and Willard's panels. Photograph HLET-hallett-north, in shade: green 0.62 of red. */
export const rose = blocks({ high: 0.62, long: 1.1, gap: 0.006, rough: 0.05, vary: 0.08, joint: [0.16, 0.09, 0.08], mix: [{ color: [0.27, 0.155, 0.135], share: 3 }, { color: [0.24, 0.135, 0.12], share: 2 }] });
/** Cream painted gutters and pipes, and a thin mortar line under the tiles. */
export const edges: Edges = { over: 0.4, overRake: 0.1, thick: 0.1, edge: "limestone", gutter: "limestone" };
const pitch = 23.3; // scan: every main roof of the five, within half a degree
type Way = "n" | "e" | "s" | "w";
/** Roof planes that all meet the walls at one height. Each entry is the x or z of a wall. */
export const slopes = (eave: number, walls: Partial<Record<Way, number>>, more: Edges = {}): Roof =>
  scanned(
    (Object.entries(walls) as [Way, number][]).map(([way, at]) => [way === "e" || way === "w" ? at : 0, eave, way === "n" || way === "s" ? at : 0, pitch, { n: 0, e: 90, s: 180, w: 270 }[way]] as const),
    { ...edges, ...more },
  );
/** The main floor is this far under the eave of the bar in all five. Photographs: within 0.1 m. */
export const underEave = 5.45;
/** Sills above the main floor. */
export const sills = { upper: 3.67, lower: 0.85, ground: -1.95 };
export const bedroom = punched({ w: 0.98, h: 1.45, deep: 0.14, surround: { wide: 0.12, out: 0.025 }, sash: { lights: [2, 3] } });
export const narrow = punched({ w: 0.6, h: 1.45, deep: 0.14, surround: { wide: 0.12, out: 0.025 }, sash: { lights: [1, 3] } });
export const cellar = (w = 0.98, h = 0.5): Opening => punched({ w, h, surround: { wide: 0.1, out: 0.02 }, sash: { lights: [2, 1] } });
/** The tall lounge windows: small panes over a low fixed light. */
export const lounge = (w = 1.45, h = 1.95): Opening => punched({ w, h, deep: 0.16, surround: { wide: 0.17, out: 0.035 }, sash: { lights: [3, 1], transom: 0.68, upper: [3, 2] } });
export const atticLight = punched({ w: 0.62, h: 0.66, surround: { wide: 0.09, out: 0.02 }, sash: { lights: [2, 1] } });
/** Three small windows on each side of the raised attic. */
export function attic(o: { name?: string; outline: readonly Pt[]; along: "n" | "e"; eave: number; foot: number; windows: readonly number[]; on: string; more?: Mass["faces"] }): Mass {
  const north = o.along === "n";
  return {
    name: "attic", outline: o.outline, foot: o.foot,
    roof: gable({ eave: o.eave, pitch: 20.5, along: o.along, ...edges, over: 0.25, gutter: null }),
    faces: [
      { on: north ? ["e", "w"] : ["n", "s"], rows: [] },
      { on: o.on, rows: [row(sills.upper + 4.28, beside(...o.windows.map((d) => (north ? [0, d] : [d, 0]) as Pt)), atticLight)] },
      ...(o.more ?? []),
    ],
  };
}
/** A dovecote stack of plain stone, with small round-headed holes right under its tile cap. `size` is east to west, then north to south. */
export function stack(o: { at: Pt; size: readonly [number, number]; foot: number; top: number; holes: readonly [wide: number, narrow: number] }): Mass {
  const [w, d] = o.size, eave = o.top - 0.42, wide = w >= d ? ["n", "s"] : ["e", "w"], short = w >= d ? ["e", "w"] : ["n", "s"];
  const hole = (width: number) => vent({ w: width, h: 0.78, head: "round" });
  return from(eave - 1.0, {
    name: "chimney", outline: box(o.at[0] - w / 2, o.at[0] + w / 2, o.at[1] - d / 2, o.at[1] + d / 2), foot: o.foot,
    roof: gable({ eave, pitch: 24, along: w >= d ? "e" : "n", over: 0.14, overRake: 0.1, thick: 0.07, gutter: null, edge: "limestone" }),
    faces: [{ on: wide, rows: [{ at: even(o.holes[0], 0.3, 0.3), sill: 0, put: hole(0.32) }] }, { on: short, rows: [{ at: even(o.holes[1]), sill: 0, put: hole(0.44) }] }],
  });
}
/** A small name board of red stone with a pale edge. `y` is the scene height of its middle. */
export const board = (at: Pt, faces: Way, y: number, wide = 0.95): Part => ({ sink }) => {
  if (sink.far) return;
  const f = facing(at[0], 0, at[1], { n: 0, e: 90, s: 180, w: 270 }[faces]);
  block(sink, "limestone", f, [-wide / 2 - 0.03, wide / 2 + 0.03], [y - 0.18, y + 0.18], [0, 0.03]);
  block(sink, "redAshlar", f, [-wide / 2, wide / 2], [y - 0.15, y + 0.15], [0.03, 0.045]);
};
/** A brown square downpipe on a wall. */
export const pipe = (at: Pt, faces: Way, top: number): Part => ({ sink, ground }) => {
  if (sink.far) return;
  const f = facing(at[0], 0, at[1], { n: 0, e: 90, s: 180, w: 270 }[faces]);
  block(sink, "metal", f, [-0.05, 0.05], [ground(at[0], at[1]) - 0.1, top - 0.45], [0.03, 0.12], { back: true });
  block(sink, "metal", f, [-0.05, 0.05], [top - 0.47, top - 0.37], [0.03, 0.42], { back: true });
};
/** The service side of Crosman and Reed: single windows with narrow pairs between them, in metres from the service door. */
export const service = {
  single: [3.35, 11.2, 15.4, 24.2, 28, 36.4, 41],
  narrow: [6.4, 8.1, 18.9, 20.8, 31.4, 33.3],
};
/** Three storeys of that pattern. `point` turns metres from the door into a survey point. */
export const serviceRows = (point: (d: number) => Pt): Row[] => [
  { at: beside(...service.single.map(point)), sill: [sills.ground, sills.lower, sills.upper], put: bedroom },
  { at: beside(...service.narrow.map(point)), sill: [sills.ground, sills.lower, sills.upper], put: narrow },
];
/** The service door under a relieving arch, with a window over it. */
export const serviceEntry = (at: Pt, foot: number): Row[] => [
  row(foot, beside(at), serviceDoor({ w: 1.0, h: 2.14, surround: { wide: 0.16, out: 0.03 } })),
  row(foot, beside(at), arched({ w: 1.5, h: 3.0, relief: true, sill: null, surround: { finish: ledge, wide: 0.4, out: 0.02, stones: 11 } })),
  row(2.37, beside(at), punched({ w: 1.0, h: 1.36, surround: { wide: 0.12, out: 0.025 } })),
];
/** The front door under the porch, panelled in red stone. */
export const frontDoor = (w = 1.3): Opening => woodDoors({ w, h: 2.12, deep: 0.2, surround: { wide: 0.16, out: 0.04, moulded: false }, doors: { style: "glazed", leaves: w > 1.6 ? 2 : 1, leaf: 2.1 } });
/** Two short flights with a landing between them, stone walls beside them and pipe rails. */
export function flights(o: { at: Pt; faces: Way; wide: number; top: number; landing: number; first?: number; between?: number }): Part[] {
  const [x, z] = o.at, first = o.first ?? 3, drop = first * 0.16, run = o.landing + (first - 1) * 0.32;
  const [dx, dz] = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[o.faces];
  const look = { faces: o.faces, wide: o.wide, cheeks: { wide: 0.36, high: 0.3, finish: ledge }, rails: "sides" as const };
  return [
    steps({ ...look, at: [x, z], top: o.top, landing: o.landing, bottom: o.top - drop }),
    steps({ ...look, at: [x + dx * run, z + dz * run], top: o.top - drop, landing: o.between ?? 1.3 }),
  ];
}

/** The outer edges of several outlines laid over each other. Holes are filled, because nobody can get into them. */
export function joined(outlines: readonly (readonly Pt[])[]): Pt[][] {
  const eps = 0.002;
  const key = ([x, z]: Pt) => `${Math.round(x * 200)},${Math.round(z * 200)}`;
  const sides = outlines.flatMap(sidesOf);
  const next = new Map<string, Pt[]>();
  for (const { a, b, length, nx, nz } of sides) {
    const ux = (b[0] - a[0]) / length, uz = (b[1] - a[1]) / length;
    // Cut the side wherever another one crosses or touches it.
    const cuts = [0, length];
    for (const o of sides) {
      const du = (o.b[0] - o.a[0]) * nx + (o.b[1] - o.a[1]) * nz, from = (o.a[0] - a[0]) * nx + (o.a[1] - a[1]) * nz;
      for (const p of [o.a, o.b]) if (Math.abs((p[0] - a[0]) * nx + (p[1] - a[1]) * nz) < eps) cuts.push((p[0] - a[0]) * ux + (p[1] - a[1]) * uz);
      const t = -from / du;
      if (Math.abs(du) > eps && t > 0 && t < 1) cuts.push((o.a[0] + (o.b[0] - o.a[0]) * t - a[0]) * ux + (o.a[1] + (o.b[1] - o.a[1]) * t - a[1]) * uz);
    }
    const at = cuts.filter((d) => d >= 0 && d <= length).sort((p, q) => p - q).filter((d, i, all) => !i || d - all[i - 1] > eps * 2);
    for (let i = 1; i < at.length; i++) {
      const middle = (at[i - 1] + at[i]) / 2, out: Pt = [a[0] + ux * middle + nx * eps, a[1] + uz * middle + nz * eps];
      if (outlines.some((o) => inside(o, out[0], out[1]))) continue;
      const [p, q] = [at[i - 1], at[i]].map((d): Pt => [a[0] + ux * d, a[1] + uz * d]);
      const known = next.get(key(p)) ?? [];
      if (!known.some((k) => key(k) === key(q))) next.set(key(p), [...known, q]);
    }
  }
  const rings: Pt[][] = [];
  while (next.size) {
    const first = next.keys().next().value!, ring: Pt[] = [];
    for (let k = first; ; ) {
      const ways = next.get(k);
      if (!ways) throw new Error("The outline of a hall does not close at " + k);
      const to = ways.pop()!;
      if (!ways.length) next.delete(k);
      ring.push(to);
      k = key(to);
      if (k === first) break;
    }
    rings.push(ring);
  }
  const straight = (ring: Pt[]) => ring.filter((p, i) => {
    const o = ring.at(i - 1)!, q = ring[(i + 1) % ring.length];
    return Math.abs((p[0] - o[0]) * (q[1] - p[1]) - (p[1] - o[1]) * (q[0] - p[0])) > 0.001;
  });
  // Outer edges run the way of `sidesOf`, against the clock. Edges of holes run the other way.
  return rings.filter((ring) => area(ring) < 0).map(straight);
}
/**
 * A hall whose walls stop people only where they stand on the ground, so that they can walk under porches, hoods and arches.
 * `decks` names masses that people walk on top of: they do not stop anyone, and `rings` should hold the parapets on them.
 */
export function openHall(plan: HallPlan, rest: Parameters<typeof hallSite>[1] = {}, decks: readonly string[] = []) {
  const standing = plan.masses.filter((m) => m.foot === undefined && !decks.includes(m.name ?? "")).map((m) => m.outline);
  return hallSite(plan, { ...rest, ownWalls: true, rings: [...joined(standing).map((ring) => ring.map(([x, z]) => ({ x, z }))), ...(rest.rings ?? [])] });
}
