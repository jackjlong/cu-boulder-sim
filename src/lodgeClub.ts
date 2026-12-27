import { BufferAttribute, BufferGeometry, ExtrudeGeometry, Group, Mesh, Path, Shape, type Material } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { finishSamples } from "./kit/finishes.ts";
import { Frame, Sink, block, turnedShaft, type Vec } from "./kit/mesh.ts";
import { plain } from "./surfaces/index.ts";

// The Lodge, 2900 Aurora Avenue: the low brick clubhouse north of the pool. Proportions come from two leasing
// photographs. The west wall is not in them, so its openings and the name sign there are our own design.
// Built in world x and z with the paving at y = 0. The caller lifts the group to the ground.

const WEST = 1412, EAST = 1421, NORTH = 589, SOUTH = 598;

/** Outer face of the brick, for collision. */
export const clubRing: number[][] = [[WEST, NORTH], [EAST, NORTH], [EAST, SOUTH], [WEST, SOUTH]];

/** The brick runs on below the paving, so a slope never opens a gap under it. */
const FOOT = -0.6;
const WALL = 2.8;
/** The seamed band: underside, top edge and the flat roof hidden behind it. */
const EAVE = 2.65, TOP = 3.88, DECK = 3.5;
/** The band hangs upright on the south and west. On the north and east it flares out over the wall. */
const eave = { west: WEST - 0.35, east: EAST + 0.8, north: NORTH - 0.8, south: SOUTH + 0.35 };
const FLARE = 0.75;
const crest = { ...eave, east: eave.east - FLARE, north: eave.north + FLARE };

// Seen from outside, u runs to the right from the left corner of each wall.
const south = new Frame([WEST, 0, SOUTH], 0, 1);
const west = new Frame([WEST, 0, NORTH], -1, 0);
const east = new Frame([EAST, 0, SOUTH], 1, 0);
const north = new Frame([EAST, 0, NORTH], 0, -1);

type Span = readonly [number, number];
type Opening = {
  u: Span;
  v: Span;
  /** Upright bars and rails, in metres from the left and from the bottom of the opening. */
  bars?: number[];
  rails?: number[];
  /** Above the opening: a pale panel up to the soffit, or a slim concrete lintel. */
  head?: "panel" | "lintel";
  sill?: boolean;
  fill?: "metal";
};
const GLASS = -0.14;

function wall(sink: Sink, f: Frame, length: number, openings: Opening[]) {
  const brick = (u0: number, u1: number, v0: number, v1: number) => {
    if (u1 - u0 > 1e-6 && v1 - v0 > 1e-6) sink.face("brick", [f.at(u0, v0), f.at(u1, v0), f.at(u1, v1), f.at(u0, v1)]);
  };
  let from = 0;
  for (const { u: [u0, u1], v: [v0, v1], bars = [], rails = [], head = "lintel", sill, fill } of openings) {
    brick(from, u0, FOOT, WALL);
    brick(u0, u1, FOOT, v0);
    from = u1;
    if (head === "panel") block(sink, "whitePaint", f, [u0, u1], [v1, WALL], [GLASS, -0.03], { top: false });
    else {
      brick(u0, u1, v1 + 0.14, WALL);
      block(sink, "concrete", f, [u0 - 0.12, u1 + 0.12], [v1, v1 + 0.14], [GLASS, 0.015]);
    }
    // Reveals. The frame covers the rest of the depth.
    const top = head === "panel" ? WALL : v1;
    sink.face("brick", [f.at(u0, v0, 0), f.at(u0, v0, GLASS), f.at(u0, top, GLASS), f.at(u0, top, 0)], f.right);
    sink.face("brick", [f.at(u1, v0, 0), f.at(u1, v0, GLASS), f.at(u1, top, GLASS), f.at(u1, top, 0)], [-f.right[0], 0, -f.right[2]]);
    sink.face("concrete", [f.at(u0, v0, GLASS), f.at(u1, v0, GLASS), f.at(u1, v0, 0), f.at(u0, v0, 0)], [0, 1, 0]);
    if (sill) block(sink, "concrete", f, [u0 - 0.08, u1 + 0.08], [v0 - 0.09, v0 + 0.015], [GLASS, 0.06]);

    sink.face(fill ? "metal" : "glassOffice", [f.at(u0, v0, GLASS), f.at(u1, v0, GLASS), f.at(u1, v1, GLASS), f.at(u0, v1, GLASS)]);
    const bar = (a: Span, b: Span, out = -0.07) => block(sink, "black", f, a, b, [GLASS, out]);
    bar([u0, u0 + 0.06], [v0, v1]);
    bar([u1 - 0.06, u1], [v0, v1]);
    bar([u0, u1], [v1 - 0.07, v1], -0.068);
    bar([u0, u1], [v0, v0 + 0.07], -0.068);
    for (const at of bars) bar([u0 + at - 0.03, u0 + at + 0.03], [v0, v1], -0.075);
    for (const at of rails) bar([u0, u1], [v0 + at - 0.028, v0 + at + 0.028], -0.08);
  }
  brick(from, length, FOOT, WALL);
}

/** An up-and-down wall light, as on the piers beside the pool. */
function sconce(sink: Sink, f: Frame, u: number) {
  block(sink, "black", f, [u - 0.05, u + 0.05], [1.84, 1.98], [0, 0.07]);
  turnedShaft(sink, "black", f.at(u, 1.76, 0.12), [[0, 0.03], [0, 0.055], [0.3, 0.055], [0.3, 0.03]], 10, true);
}

/** Pull bars stand on two short posts. */
function pull(sink: Sink, f: Frame, u: number) {
  block(sink, "steel", f, [u - 0.014, u + 0.014], [0.85, 1.35], [-0.02, 0.008], { back: true });
  for (const v of [0.92, 1.27]) block(sink, "steel", f, [u - 0.01, u + 0.01], [v, v + 0.02], [-0.07, -0.02]);
}

/** One side of the standing seam band. `start` and `end` are how far the top edge draws in at each end. */
function band(sink: Sink, a: Vec, along: Vec, out: Vec, length: number, start: number, end: number, flare: number) {
  const at = (s: number, h: number, proud = 0): Vec => [
    a[0] + along[0] * s + out[0] * (proud - flare * h),
    EAVE + (TOP - EAVE) * h,
    a[2] + along[2] * s + out[2] * (proud - flare * h),
  ];
  const rise = TOP - EAVE;
  const front: Vec = [out[0] * rise, flare, out[2] * rise];
  sink.face("black", [at(0, 0), at(length, 0), at(length - end, 1), at(start, 1)], front);
  const count = Math.round(length / 0.41), pitch = length / count, half = 0.013, proud = 0.038;
  for (let i = 1; i < count; i++) {
    const s = i * pitch;
    // Seams near a hip stop just short of it, so that none shows past the corner.
    const h = Math.min(1, start ? (s - 0.06) / start : 1, end ? (length - s - 0.06) / end : 1);
    sink.face("black", [at(s - half, 0, proud), at(s + half, 0, proud), at(s + half, h, proud), at(s - half, h, proud)], front);
    for (const side of [-1, 1])
      sink.face("black", [at(s + side * half, 0), at(s + side * half, 0, proud), at(s + side * half, h, proud), at(s + side * half, h)], [along[0] * side, 0, along[2] * side]);
  }
}

function roof(sink: Sink) {
  const wide = eave.east - eave.west, deep = eave.south - eave.north;
  band(sink, [eave.west, 0, eave.south], [1, 0, 0], [0, 0, 1], wide, 0, FLARE, 0);
  band(sink, [eave.west, 0, eave.north], [0, 0, 1], [-1, 0, 0], deep, FLARE, 0, 0);
  band(sink, [eave.east, 0, eave.south], [0, 0, -1], [1, 0, 0], deep, 0, FLARE, FLARE);
  band(sink, [eave.east, 0, eave.north], [-1, 0, 0], [0, 0, -1], wide, FLARE, 0, FLARE);
  const level = (finish: "black" | "whitePaint", y: number, box: typeof eave, up: number) =>
    sink.face(finish, [[box.west, y, box.north], [box.east, y, box.north], [box.east, y, box.south], [box.west, y, box.south]], [0, up, 0]);
  level("black", EAVE, eave, -1);

  // A drip edge along the foot and a coping along the top, on all four sides.
  const rim = (box: typeof eave, v: Span, w: Span) => {
    const x = box.east - box.west, z = box.south - box.north;
    for (const [origin, nx, nz, length] of [
      [[box.west, 0, box.south], 0, 1, x],
      [[box.west, 0, box.north], -1, 0, z],
      [[box.east, 0, box.south], 1, 0, z],
      [[box.east, 0, box.north], 0, -1, x],
    ] as [Vec, number, number, number][])
      block(sink, "black", new Frame(origin, nx, nz), [-w[1], length + w[1]], v, w, { back: true });
  };
  rim(eave, [EAVE - 0.03, EAVE + 0.07], [-0.05, 0.05]);
  rim(crest, [TOP - 0.05, TOP + 0.035], [-0.22, 0.05]);
  // The pale membrane turns up the back of the parapet.
  const inner = { west: crest.west + 0.2, east: crest.east - 0.2, north: crest.north + 0.2, south: crest.south - 0.2 };
  level("whitePaint", DECK, inner, 1);
  for (const [x0, z0, x1, z1, front] of [
    [inner.west, inner.south, inner.east, inner.south, [0, 0, -1]],
    [inner.west, inner.north, inner.east, inner.north, [0, 0, 1]],
    [inner.west, inner.north, inner.west, inner.south, [1, 0, 0]],
    [inner.east, inner.north, inner.east, inner.south, [-1, 0, 0]],
  ] as [number, number, number, number, Vec][])
    sink.face("whitePaint", [[x0, DECK, z0], [x1, DECK, z1], [x1, TOP, z1], [x0, TOP, z0]], front);

  // Air handlers and vents, low enough to stay out of sight from the path.
  for (const [x, z, w, d, h] of [[1417.4, 591.4, 1.5, 1.1, 0.8], [1414.6, 592, 1, 1, 0.7]]) {
    const f = new Frame([x, DECK, z], 0, 1);
    block(sink, "steel", f, [-w / 2, w / 2], [0.1, h], [-d / 2, d / 2], { back: true });
    block(sink, "metal", f, [-w / 2 + 0.05, w / 2 - 0.05], [0, 0.1], [-d / 2 + 0.05, d / 2 - 0.05], { back: true, top: false });
    for (let i = 0; i < 5; i++) block(sink, "metal", f, [-w / 2 + 0.1, w / 2 - 0.1], [0.2 + i * 0.09, 0.24 + i * 0.09], [d / 2, d / 2 + 0.015]);
    turnedShaft(sink, "metal", [x, DECK + h, z], [[0, 0.36], [0.06, 0.36], [0.06, 0.3], [0.02, 0.3]], 16, true);
  }
  for (const [x, z] of [[1419.6, 594.6], [1413.6, 595.4], [1416.2, 595.9]])
    turnedShaft(sink, "steel", [x, DECK, z], [[0, 0.06], [0.42, 0.06], [0.42, 0.11], [0.5, 0.11]], 10, true);
}

// ---- Lettering: our own geometric capitals, one unit tall and drawn with a single stroke weight ----

const STROKE = 0.165;
type Glyph = { width: number; shape: Shape };
const outline = (points: number[][]) => {
  const shape = new Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  return shape;
};
const arc = (x: number, rx: number, ry: number, from: number, to: number, steps: number) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [x + Math.cos(a) * rx, 0.5 + Math.sin(a) * ry];
  });
function pierced(outer: number[][], inner: number[][]) {
  const shape = outline(outer), hole = new Path();
  inner.forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y)));
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}
function capitals(): Record<string, Glyph> {
  const s = STROKE, m = (1 - s) / 2, n = m + s;
  const o = 0.5, i = o - s;
  // G: its bar runs in from the right at mid height and turns down into the bowl.
  const lip = (-Math.asin(s / i) * 180) / Math.PI;
  return {
    T: { width: 0.72, shape: outline([[0.36 - s / 2, 0], [0.36 + s / 2, 0], [0.36 + s / 2, 1 - s], [0.72, 1 - s], [0.72, 1], [0, 1], [0, 1 - s], [0.36 - s / 2, 1 - s]]) },
    H: { width: 0.76, shape: outline([[0, 0], [s, 0], [s, m], [0.76 - s, m], [0.76 - s, 0], [0.76, 0], [0.76, 1], [0.76 - s, 1], [0.76 - s, n], [s, n], [s, 1], [0, 1]]) },
    E: { width: 0.62, shape: outline([[0, 0], [0.62, 0], [0.62, s], [s, s], [s, m], [0.56, m], [0.56, n], [s, n], [s, 1 - s], [0.62, 1 - s], [0.62, 1], [0, 1]]) },
    L: { width: 0.58, shape: outline([[0, 0], [0.58, 0], [0.58, s], [s, s], [s, 1], [0, 1]]) },
    O: { width: 1, shape: pierced(arc(o, o, o, 0, 345, 23), arc(o, i, i, 0, 345, 23)) },
    D: { width: 0.86, shape: pierced([[0, 0], ...arc(0.36, o, o, -90, 90, 14), [0, 1]], [[s, s], ...arc(0.36, i, i, -90, 90, 14), [s, 1 - s]]) },
    G: { width: 1, shape: outline([...arc(o, o, o, 42, 360, 24), [o + 0.02, 0.5], [o + 0.02, 0.5 - s], ...arc(o, i, i, 360 + lip, 42, 22)]) },
  };
}

/** Standing letters on the west band, centred at `z` with their feet at `y` and their backs at `x`. */
function lettering(text: string, x: number, y: number, z: number, size: number, thick: number) {
  const glyphs = capitals(), parts: BufferGeometry[] = [];
  let pen = 0;
  for (const letter of text) {
    if (letter === " ") {
      pen += 0.36;
      continue;
    }
    const { width, shape } = glyphs[letter];
    parts.push(new ExtrudeGeometry(shape, { depth: thick / size, bevelEnabled: false }).translate(pen, 0, 0));
    pen += width + 0.17;
  }
  const length = (pen - 0.17) * size;
  // The quarter turn takes the front of the letters to the west and their reading direction to the south.
  const geometry = mergeGeometries(parts).scale(size, size, size).rotateY(-Math.PI / 2).translate(x, y, z - length / 2);
  return { geometry, length };
}

/** Meshes of everything in a sink, one for each finish. */
function meshes(sink: Sink, material: (finish: string) => Material) {
  const position = new BufferAttribute(sink.position.done(), 3);
  const normal = new BufferAttribute(sink.normal.done(), 3);
  const color = new BufferAttribute(sink.color.done(), 4, true);
  return [...sink.batches.values()].map(({ finish, index }) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", position);
    geometry.setAttribute("normal", normal);
    geometry.setAttribute("color", color);
    geometry.setIndex(new BufferAttribute(index.done(), 1));
    // Leave each finish only the corners it uses, so bounds and later merging stay honest.
    const own = geometry.toNonIndexed();
    return new Mesh(own, material(String(finish)));
  });
}

export function lodgeClub(): Group {
  const group = new Group();
  group.name = "lodge-club";
  const sink = new Sink();

  // South, toward the pool: a serving window, double doors and a glazed overhead door between brick piers.
  wall(sink, south, EAST - WEST, [
    { u: [1, 3.05], v: [1.02, 2.3], bars: [1.025], head: "panel" },
    { u: [4.05, 5.85], v: [0.02, 2.3], bars: [0.9], rails: [0.26], head: "panel" },
    { u: [6.07, 8.15], v: [0.02, 2.3], bars: [1.04], rails: [0.46, 0.91, 1.37, 1.82], head: "panel" },
  ]);
  for (const side of [-0.09, 0.09]) pull(sink, south, 4.95 + side);
  block(sink, "metal", south, [0.9, 3.15], [1, 1.05], [GLASS, 0.36]);
  for (const u of [1.15, 2.025, 2.9]) block(sink, "black", south, [u - 0.02, u + 0.02], [0.78, 1], [0, 0.26]);
  for (const u of [0.5, 3.55, 8.58]) sconce(sink, south, u);

  // West, toward the footpath: the entrance under the name, and a wide window.
  wall(sink, west, SOUTH - NORTH, [
    { u: [1, 3.4], v: [0.85, 2.3], bars: [0.8, 1.6], sill: true },
    { u: [4.55, 6.65], v: [0.02, 2.36], bars: [1.05], rails: [0.26] },
  ]);
  pull(sink, west, 5.48);
  for (const u of [4.15, 7.05]) sconce(sink, west, u);

  // East: the tall slot of the photograph, and a second one beside it.
  wall(sink, east, SOUTH - NORTH, [
    { u: [3.1, 3.95], v: [0.95, 2.45], rails: [0.95], sill: true },
    { u: [6.1, 6.95], v: [0.95, 2.45], rails: [0.95], sill: true },
  ]);

  // North, toward the parking: a service door and two high windows.
  wall(sink, north, EAST - WEST, [
    { u: [1, 2], v: [0.02, 2.15], rails: [1.05], fill: "metal" },
    { u: [3.6, 4.8], v: [1.6, 2.25], bars: [0.6], sill: true },
    { u: [6.2, 7.4], v: [1.6, 2.25], bars: [0.6], sill: true },
  ]);
  block(sink, "steel", north, [1.82, 1.9], [0.98, 1.02], [-0.07, 0.01]);
  sconce(sink, north, 2.35);
  // Downpipes at the back corners.
  for (const u of [0.25, 8.75]) block(sink, "black", north, [u - 0.045, u + 0.045], [0.12, EAVE], [0.02, 0.1], { back: true });

  roof(sink);
  // A solid core stops sunlight from passing through the shell onto the ground.
  const core = new Frame([WEST + 0.2, 0, SOUTH - 0.2], 0, 1);
  block(sink, "dark", core, [0, EAST - WEST - 0.4], [FOOT, DECK - 0.1], [NORTH - SOUTH + 0.4, 0], { back: true });

  // The name stands on a smooth panel over the seams, with a cedar strip below it.
  const name = lettering("THE LODGE", eave.west - 0.105, 3.08, NORTH + 5.6, 0.54, 0.05);
  const sign = new Frame([eave.west, 0, NORTH + 5.6], -1, 0), half = name.length / 2 + 0.3;
  block(sink, "black", sign, [-half, half], [2.88, 3.78], [0, 0.1]);

  // Cedar: the strip, and the orange post between the doors by the pool.
  const cedar = new Sink();
  block(cedar, "wood", sign, [-half, half], [2.83, 2.88], [0, 0.115]);
  block(cedar, "wood", south, [5.85, 6.07], [0, WALL], [-0.16, 0.06]);

  // The kit's own finishes, so the brick matches the rest of campus and no new shaders are built.
  const finishes = new Map<string, Material>();
  for (const child of finishSamples().children) {
    const { material } = child as Mesh<BufferGeometry, Material>;
    if (!finishes.has(material.name)) finishes.set(material.name, material);
  }
  const kit = (finish: string) => {
    const material = finishes.get("kit-" + finish);
    if (!material) throw new Error("The kit has no finish " + finish);
    return material;
  };
  const stained = plain({ name: "lodge-cedar", color: 0xb4602c, roughness: 0.7 });
  const letters = new Mesh(name.geometry, plain({ name: "lodge-letters", color: 0xf3ecdd, roughness: 0.55 }));
  group.add(...meshes(sink, kit), ...meshes(cedar, () => stained), letters);
  for (const mesh of group.children as Mesh[]) {
    mesh.name ||= "lodge-club-" + (mesh.material as Material).name.replace("kit-", "");
    mesh.castShadow = mesh.receiveShadow = true;
  }
  letters.name = "lodge-club-name";
  return group;
}
