import { facing, rect, turned, type Kit, type Opening, type P2, type P3 } from "./kit.ts";
import { axis, flip, floors, koelbel } from "./openings.ts";

// The 2007 building: two gabled bays, the round porch, side wings with terraces, the dome and the louvred lanterns.
// Roof planes follow the 2020 scan. Walls and windows follow the photographs.

const west = 608.15;
const south = 369.75;
const north = 350.24;
const bay = { outer: 617.52, inner: 627.76, front: 376, ridge: 624.35, peak: 9.15, pitch: 0.68 };
const recess = { z: 371.5, eave: 7.02 };
const block = { west: 617.52, north: 343.9, ridge: 624, peak: 9 };
const roof = { top: 4.48, pitch: 0.66, over: 0.35, flat: 9.17 };
const well = { x: 627, z0: 346.8, z1: 357.3, deck: 4.35 };
const terrace = { x: 602, z0: 350.6, z1: 369.8, coping: -3.36, deck: -4.05 };
const footing = { west: -9.4, east: -13.6 };

const surroundPlinth: P2[] = [[0, -0.12], [0.06, -0.12], [0.06, 0.02], [0.02, 0.07], [0, 0.07]];

export function buildKoelbel(k: Kit) {
  for (const side of [1, -1] as const) half(k, side);
  entry(k);
  portico(k);
  middleRoof(k);
  dome(k);
}

/** One half. `side` is 1 for the west half and -1 for its mirror image. */
function half(k: Kit, side: 1 | -1) {
  const m = side > 0 ? (x: number) => x : flip;
  const outer = side > 0 ? facing.W : facing.E;
  const inner = side > 0 ? facing.E : facing.W;
  const base = side > 0 ? footing.west : footing.east;
  const turn = (list: Opening[]) => list.map((o) => ({ ...o, a: m(o.a) }));
  /** A moulding runs clockwise, so the mirrored half lists its line the other way round. */
  const line = (points: P2[]) => {
    const out = points.map(([x, z]): P2 => [m(x), z]);
    return side > 0 ? out : out.reverse();
  };

  // ---- Walls
  const bayTop = (x: number) => bay.peak - bay.pitch * Math.abs(x - bay.ridge) - 0.06;
  const bayWall = (y0: number): P2[] => [[m(bay.outer), y0], [m(bay.inner), y0], [m(bay.inner), bayTop(bay.inner)], [m(bay.ridge), bayTop(bay.ridge)], [m(bay.outer), bayTop(bay.outer)]];
  k.wall("front", facing.S(bay.front), bayWall(base), turn(koelbel.bay));
  k.wall("front", facing.S(south), rect(m(west), m(bay.outer), base, 4.3), turn(koelbel.wing));
  k.wall("front", outer(m(west)), rect(north, south, -4.2, 4.3), koelbel.flank);
  k.wall("front", facing.N(north), rect(m(west), m(block.west), side > 0 ? -5 : base, 4.3), turn(koelbel.north));
  k.wall("front", outer(m(bay.outer)), rect(south, bay.front, base, bayTop(bay.outer)), koelbel.baySide);
  k.wall("front", inner(m(bay.inner)), rect(recess.z, bay.front, -0.1, bayTop(bay.inner)), koelbel.bayInner);
  k.wall("panels", inner(m(bay.inner)), rect(recess.z, bay.front, floors.two - 0.4, -0.1));
  k.wall("front", outer(m(block.west)), rect(block.north, north, -1.2, 4.55), koelbel.blockSide);
  // The gable on the north side stands over the link roof.
  k.sheet("front", facing.N(block.north), [[m(block.west), -1], [m(well.x), -1], [m(well.x), 6.9], [m(block.ridge), 8.94], [m(block.west), 4.5]]);

  // ---- Courses
  const belt = (points: P2[]) => k.run("lime", line(points), [[0, 0.22], [0.07, 0.24], [0.07, 0.36], [0.1, 0.38], [0.1, 0.43], [0, 0.46]]);
  belt([[bay.inner, recess.z], [bay.inner, bay.front], [bay.outer, bay.front], [bay.outer, south], [west, south], [west, 361.2]]);
  belt([[west, 358.8], [west, north], [block.west, north], [block.west, block.north]]);
  k.run("lime", line([[bay.inner, recess.z], [bay.inner, bay.front], [bay.outer, bay.front], [bay.outer, south], [west, south]]), surroundPlinth, { y: -7.48 });

  // ---- Roof
  const slab = (points: P3[]) => k.tiles(points.map(([x, y, z]): P3 => [m(x), y, z]));
  const [low, crest] = [roof.top - roof.pitch * roof.over, roof.flat];
  const run = (crest - low) / roof.pitch;
  const [x0, zs, zn] = [west - roof.over, south + roof.over, north - roof.over];
  const valley = (y: number) => zs - (y - low) / roof.pitch;
  const back = (y: number) => zn + (y - low) / roof.pitch;
  const bayLow = bay.peak - bay.pitch * (bay.ridge - bay.outer + roof.over);
  const bayOut = bay.outer - roof.over;
  slab([[x0, low, zs], [bayOut, low, zs], [bay.ridge, crest, zs - run], [x0 + run, crest, zs - run]]);
  slab([[x0, low, zn], [x0, low, zs], [x0 + run, crest, zs - run], [x0 + run, crest, zn + run]]);
  slab([[x0, low, zn], [x0 + run, crest, zn + run], [block.ridge, crest, zn + run], [block.west - roof.over, low, zn]]);
  // The bay's two slopes run back into the main roof.
  slab([[bayOut, bayLow, bay.front + 0.3], [bay.ridge, bay.peak, bay.front + 0.3], [bay.ridge, bay.peak, valley(bay.peak)], [bayOut, bayLow, valley(bayLow)]]);
  const inside = bay.inner + 0.12;
  const insideLow = bay.peak - bay.pitch * (inside - bay.ridge);
  const crown = recess.z - (bay.peak - recess.eave) / roof.pitch;
  slab([[bay.ridge, bay.peak, bay.front + 0.3], [inside, insideLow, bay.front + 0.3], [inside, insideLow, recess.z + 0.3], [bay.ridge, bay.peak, crown]]);
  const blockLow = block.peak - bay.pitch * (block.ridge - block.west + roof.over);
  slab([[block.west - roof.over, blockLow, block.north - 0.3], [block.ridge, block.peak, block.north - 0.3], [block.ridge, block.peak, back(block.peak)], [block.west - roof.over, blockLow, back(blockLow)]]);
  slab([[block.ridge, block.peak, block.north - 0.3], [well.x + 0.1, 6.9, block.north - 0.3], [well.x + 0.1, 6.9, well.z1], [block.ridge, block.peak, well.z1]]);

  // ---- Eaves and gables
  k.eave(line([[bay.outer, south], [west, south], [west, north], [block.west, north]]), roof.top, roof.pitch, roof.over);
  k.eave(line([[bay.outer, bay.front + 0.3], [bay.outer, south + 0.4]]), bay.peak - bay.pitch * (bay.ridge - bay.outer), bay.pitch, roof.over);
  k.eave(line([[block.west, north - 0.4], [block.west, block.north - 0.3]]), block.peak - bay.pitch * (block.ridge - block.west), bay.pitch, roof.over);
  const front = facing.S(bay.front);
  k.rake(front, [m(bayOut - 0.06), bayLow], [m(bay.ridge), bay.peak + 0.02], 0.3);
  k.rake(front, [m(bay.ridge), bay.peak + 0.02], [m(inside), insideLow], 0.3);
  const rear = facing.N(block.north);
  k.rake(rear, [m(block.west - roof.over - 0.06), blockLow], [m(block.ridge), block.peak + 0.02], 0.3);
  k.rake(rear, [m(block.ridge), block.peak + 0.02], [m(well.x + 0.1), 6.9], 0.3);
  // Gutter along the inner edge of the bay roof.
  k.bar("copper", [m(inside + 0.05), insideLow - 0.06, recess.z + 0.3], [m(inside + 0.05), insideLow - 0.06, bay.front + 0.3], 0.13, 0.13);
  const cap = (a: P3, b: P3) => k.caps([m(a[0]), a[1], a[2]], [m(b[0]), b[1], b[2]]);
  cap([x0, low, zs], [x0 + run, crest, zs - run]);
  cap([x0, low, zn], [x0 + run, crest, zn + run]);
  cap([bay.ridge, bay.peak, bay.front + 0.3], [bay.ridge, bay.peak, crown]);
  cap([block.ridge, block.peak, block.north - 0.3], [block.ridge, block.peak, well.z1]);
  if (k.fine) k.turn("frame", m(bay.ridge), bay.front + 0.24, [[0.05, bay.peak + 0.05], [0.13, bay.peak + 0.12], [0.14, bay.peak + 0.2], [0.08, bay.peak + 0.3], [0, bay.peak + 0.32]], 10, 0, Math.PI * 2, true);

  // ---- Downpipes
  const pipe = (x: number, z: number, top: number, foot: number, out: P2) => {
    if (!k.fine) return;
    const [ox, oz] = out;
    k.rod("copper", [[m(x) + ox * 0.42 * side, top, z + oz * 0.42], [m(x) + ox * 0.36 * side, top - 0.16, z + oz * 0.36], [m(x) + ox * 0.09 * side, top - 0.5, z + oz * 0.09], [m(x) + ox * 0.09 * side, foot, z + oz * 0.09]], 0.05, 8);
    for (let y = top - 0.8; y > foot; y -= 2.2) k.box("copper", m(x) - 0.075, m(x) + 0.075, y, y + 0.04, z - 0.075, z + 0.075);
  };
  pipe(west, 361.95, 4.15, terrace.deck, [-1, 0]);
  pipe(616.95, south, 4.15, -8.6, [0, 1]);

  sideTerrace(k, side);
  lantern(k, m(616.73));

  // Wall lamps by the south wing and vents.
  if (k.fine) {
    k.block("louvre", outer(m(west)), 354.1, 354.5, -4.05 + 0.4, -4.05 + 0.6, 0, 0.03);
    k.block("steel", facing.S(south), m(609) - 0.1, m(609) + 0.1, -7.95, -7.75, 0, 0.08);
  }
}

/** A one-storey wing with an open deck on top. */
function sideTerrace(k: Kit, side: 1 | -1) {
  const m = side > 0 ? (x: number) => x : flip;
  const outer = side > 0 ? facing.W : facing.E;
  const base = side > 0 ? footing.west : footing.east;
  const { z0, z1, coping, deck } = terrace;
  const x = side > 0 ? terrace.x : 661.8;
  const wall = m(west);
  const band = coping - 0.89;
  const line = (points: P2[]) => (side > 0 ? points : [...points].reverse());
  k.wall("front", outer(x), rect(z0, z1, base, band), side > 0 ? koelbel.terraceWest : koelbel.terraceEast);
  k.wall("front", facing.S(z1), rect(x, wall, base, band), koelbel.terraceEnd.map((o) => ({ ...o, a: m(o.a) })));
  k.wall("front", facing.N(z0), rect(x, wall, base, band), koelbel.terraceEnd.map((o) => ({ ...o, a: m(o.a) })));
  // Smooth limestone band and coping.
  const rim: P2[] = [[wall, z1], [x, z1], [x, z0], [wall, z0]];
  k.run("lime", line(rim), [[0, band - 0.02], [0.05, band], [0.05, coping - 0.16], [0.1, coping - 0.13], [0.1, coping - 0.02], [-0.02, coping], [-0.5, coping], [-0.5, deck]]);
  k.floor("paving", [[x, z0], [wall, z0], [wall, z1], [x, z1]], deck);
  if (k.fine) {
    k.run("copper", line([[wall, z1 - 0.5], [x + side * 0.5, z1 - 0.5], [x + side * 0.5, z0 + 0.5], [wall, z0 + 0.5]]), [[-0.03, deck + 0.12], [-0.03, deck]], { ends: false });
    k.block("lime", outer(wall), z0 + 0.5, z1 - 0.5, deck, -3.5, 0, 0.05);
  }
  const at = (px: number, pz: number): P3 => [px, deck, pz];
  k.rail([at(wall - side * 0.1, z1 - 0.55), at(x + side * 0.55, z1 - 0.55), at(x + side * 0.55, z0 + 0.55), at(wall - side * 0.1, z0 + 0.55)], { high: 1.07, post: 1.55, drop: -0.35 });
  // Limestone quoins at the free corners and at the house.
  const quoin = (corner: P2, sx: number, sz: number, wide: number) => {
    const [qx, qz] = corner;
    const d = 0.05;
    for (const [face, a, s] of [
      [sx < 0 ? facing.W(qx) : facing.E(qx), qz, -sz],
      [sz < 0 ? facing.N(qz) : facing.S(qz), qx, -sx],
    ] as const)
      for (let y = band, i = 0; y > base; y -= 0.62, i++) {
        const w = k.fine ? wide * (i % 2 ? 0.94 : 1) : wide;
        k.block("lime", face, a - s * d, a + s * w, Math.max(base, y - (k.fine ? 0.612 : 0.62)), y, 0, d, "b");
      }
  };
  quoin([x, z1], -side, 1, 0.82);
  quoin([x, z0], -side, -1, 0.82);
  // Water table under the windows.
  k.run("lime", line(rim), surroundPlinth, { y: side > 0 ? -7.4 : -7.4 });
  if (side < 0 && k.fine) k.block("louvre", outer(x), 362, 363, -9.8, -9.2, 0, 0.04);
}

/** The louvred lantern on each side of the roof. */
function lantern(k: Kit, cx: number) {
  const [z0, z1] = [357.45, 362.75];
  const half = 1.62;
  const [foot, eave, peak] = [8.4, 11.42, 12.5];
  const pitch = (peak - eave) / 2;
  k.run("frame", [[cx - half, z1], [cx - half, z0], [cx + half, z0], [cx + half, z1]], [[0.06, foot], [0.06, 9.3], [0, 9.36]], { closed: true });
  const top = (x: number) => peak - 0.16 - pitch * Math.abs(x - cx);
  const louvre = (a: number, w: number, y1: number): Opening => ({ a, w, y0: 9.6, y1, set: 0.16, clear: true });
  const fill = (face: ReturnType<typeof facing.S>, o: Opening) => {
    k.sheet("mouth", face, rect(o.a - o.w / 2, o.a + o.w / 2, o.y0, o.y1), [], k.fine ? -0.15 : 0.02);
    if (!k.fine) return;
    for (let y = o.y0 + 0.06; y < o.y1 - 0.05; y += 0.17) {
      const p = face.at;
      const [l, r] = [o.a - o.w / 2, o.a + o.w / 2];
      k.quad("louvre", p(l, y, -0.02), p(r, y, -0.02), p(r, y + 0.13, -0.13), p(l, y + 0.13, -0.13), face.out);
      k.quad("louvre", p(l, y, -0.02), p(r, y, -0.02), p(r, y - 0.02, -0.02), p(l, y - 0.02, -0.02), face.out);
    }
    for (const a of [o.a - o.w / 2 + 0.03, o.a + o.w / 2 - 0.03, ...(o.w > 1.5 ? [o.a - o.w / 6, o.a + o.w / 6] : [])]) k.block("louvre", face, a - 0.03, a + 0.03, o.y0, o.y1, -0.14, 0.01, "bud");
  };
  for (const face of [facing.S(z1), facing.N(z0)]) {
    const o = louvre(cx, 2.05, 11.1);
    k.wall("front", face, [[cx - half, foot], [cx + half, foot], [cx + half, top(cx + half)], [cx, top(cx)], [cx - half, top(cx - half)]], [o]);
    fill(face, o);
    k.rake(face, [cx - 2.02, eave - 0.02], [cx, peak + 0.02], 0.32, 0.26);
    k.rake(face, [cx, peak + 0.02], [cx + 2.02, eave - 0.02], 0.32, 0.26);
  }
  for (const [s, face] of [[-1, facing.W(cx - half)], [1, facing.E(cx + half)]] as const) {
    const list = [0, 1, 2, 3, 4].map((i) => louvre(z0 + 0.61 + i * 1.02, 0.74, 10.95));
    k.wall("front", face, rect(z0, z1, foot, top(cx + half)), list);
    for (const o of list) fill(face, o);
    k.tiles([[cx, peak, z0 - 0.32], [cx, peak, z1 + 0.32], [cx + s * 2, eave, z1 + 0.32], [cx + s * 2, eave, z0 - 0.32]], 0.07);
    k.covers([cx + s * 2, eave, z0 - 0.3], [cx + s * 2, eave, z1 + 0.3], [-s, pitch, 0]);
    k.box("fascia", cx + s * half, cx + s * 1.98, eave - 0.24, eave - 0.05, z0 - 0.3, z1 + 0.3);
  }
  k.caps([cx, peak, z1 + 0.32], [cx, peak, z0 - 0.32], 0.12);
}

/** The recessed wall between the bays, above and below the balcony. */
function entry(k: Kit) {
  const face = facing.S(recess.z);
  const [l, r] = [bay.inner, flip(bay.inner)];
  k.wall("front", face, rect(l, r, -0.1, recess.eave - 0.1), koelbel.recess);
  k.run("lime", [[r, recess.z], [l, recess.z]], [[0, 0.22], [0.07, 0.24], [0.07, 0.36], [0.1, 0.38], [0.1, 0.43], [0, 0.46]], { ends: false });
  k.eave([[r, recess.z], [l, recess.z]], recess.eave, roof.pitch, 0.4);
  // Polished red stone behind the columns, with a limestone base and a tall door frame.
  k.wall("panels", face, rect(l, r, floors.two, -1.3), koelbel.entry);
  k.run("lime", [[r, recess.z], [axis + 1.4, recess.z]], [[0.05, floors.two], [0.05, floors.two + 0.42], [0.02, floors.two + 0.47], [0, floors.two + 0.47]], { ends: false });
  k.run("lime", [[axis - 1.4, recess.z], [l, recess.z]], [[0.05, floors.two], [0.05, floors.two + 0.42], [0.02, floors.two + 0.47], [0, floors.two + 0.47]], { ends: false });
  k.frame("lime", face, [[axis + 0.975, floors.two], [axis + 0.975, -1.95], [axis - 0.975, -1.95], [axis - 0.975, floors.two]], [[0, -0.05], [0, 0.07], [0.1, 0.07], [0.12, 0.11], [0.3, 0.11], [0.33, 0.17], [0.42, 0.17], [0.42, 0]]);
  if (!k.fine) return;
  // A pair of doors with glazed panels, a transom of three lights and a dark panel above.
  const d = -0.24;
  k.sheet("frame", face, rect(axis - 0.975, axis + 0.975, floors.two, -5.35), [rect(axis - 0.93, axis - 0.35, -6.0, -5.45), rect(axis - 0.29, axis + 0.29, -6.0, -5.45), rect(axis + 0.35, axis + 0.93, -6.0, -5.45), ...[-1, 1].flatMap((s) => [0, 1].flatMap((c) => [0, 1, 2].map((q) => {
    const x = axis + s * (0.27 + c * 0.35);
    return rect(x - 0.13, x + 0.13, -7.35 + q * 0.42, -7.0 + q * 0.42);
  })))], d + 0.04);
  for (const s of [-1, 1]) {
    k.rod("steel", [face.at(axis + s * 0.09, -7.25, d + 0.04), face.at(axis + s * 0.09, -7.25, d + 0.12), face.at(axis + s * 0.09, -6.85, d + 0.12), face.at(axis + s * 0.09, -6.85, d + 0.04)], 0.014, 6);
    k.block("steel", face, axis + s * 0.5 - 0.42, axis + s * 0.5 + 0.42, floors.two + 0.02, floors.two + 0.24, d + 0.04, d + 0.05);
  }
  k.block("frame", face, axis - 0.01, axis + 0.01, floors.two, -6.05, d + 0.04, d + 0.06);
  for (const x of [axis - 0.55, axis + 0.55]) k.block("frame", face, x - 0.3, x + 0.3, -4.95, -4.05, -0.26, -0.2);
  // Wall lanterns either side of the door.
  for (const x of [axis - 1.95, flip(axis - 1.95)]) wallLamp(k, face, x, -6.2);
}

/** A bronze box lantern with a pale lens. */
export function wallLamp(k: Kit, face: ReturnType<typeof facing.S>, a: number, y: number) {
  k.block("lamp", face, a - 0.1, a + 0.1, y - 0.18, y + 0.18, 0.06, 0.22, "");
  k.block("iron", face, a - 0.13, a + 0.13, y + 0.18, y + 0.24, 0, 0.26);
  k.block("iron", face, a - 0.12, a + 0.12, y - 0.23, y - 0.18, 0, 0.24);
  for (const s of [-1, 1]) k.block("iron", face, a + s * 0.1 - 0.012, a + s * 0.1 + 0.012, y - 0.18, y + 0.18, 0.05, 0.235);
  k.block("iron", face, a - 0.11, a + 0.11, y - 0.01, y + 0.01, 0.05, 0.23);
}

/** The curved porch: four columns, a carved band, the balcony and the steps. */
function portico(k: Kit) {
  const hub = { x: axis, z: 376.6 };
  const [from, sweep] = [-Math.PI / 2 - 0.14, Math.PI + 0.28];
  const sides = k.fine ? 56 : 14;
  // Architrave, frieze, string and parapet. The frieze takes the lettering.
  const band: P2[] = k.fine
    ? [[3.3, -1.27], [4.14, -1.27], [4.14, -1.12], [4.18, -1.1], [4.18, -0.95], [4.25, -0.91], [4.29, -0.85], [4.22, -0.82], [4.22, -0.2], [4.26, -0.17], [4.35, -0.12], [4.35, -0.05], [4.24, -0.02], [4.24, 0.28], [4.28, 0.32], [4.37, 0.36], [4.37, 0.47], [4.33, 0.5], [3.88, 0.5], [3.88, -0.02]]
    : [[3.3, -1.27], [4.2, -1.27], [4.25, 0.5], [3.88, 0.5], [3.88, -0.02]];
  k.turn("lime", hub.x, hub.z, band, sides, from, sweep);
  const arc = (r: number, n: number, a = from, s = sweep): P2[] => Array.from({ length: n + 1 }, (_, i) => [hub.x + Math.sin(a + (s * i) / n) * r, hub.z + Math.cos(a + (s * i) / n) * r]);
  const [l, r] = [bay.inner, flip(bay.inner)];
  k.floor("paving", [[r, recess.z], [l, recess.z], ...arc(3.9, 24)], -0.02);
  k.floor("soffit", [[r, recess.z], [l, recess.z], ...arc(3.32, 24)], -1.27, [], true);
  k.rail(arc(3.82, k.fine ? 14 : 5, -1.5, 3).map(([x, z]): P3 => [x, -0.02, z]), { high: 1.05, post: 1.7, drop: -0.25 });
  // Tuscan columns on square plinths. Three drums show as fine joints.
  for (const angle of [-92, -30, 30, 92]) {
    const t = (angle * Math.PI) / 180;
    const [x, z] = [hub.x + Math.sin(t) * 3.72, hub.z + Math.cos(t) * 3.72];
    if (!k.fine) {
      k.turn("lime", x, z, [[0.5, floors.two], [0.44, -1.27]], 8);
      continue;
    }
    const y = floors.two;
    const shaft = Array.from({ length: 9 }, (_, i): P2 => [0.455 - 0.06 * (i / 8) ** 1.8, y + 0.66 + (i / 8) * 5.42]);
    k.turn("lime", x, z, [[0.62, y], [0.62, y + 0.42], [0.58, y + 0.46]], 28);
    k.turn("lime", x, z, [[0.52, y + 0.46], [0.565, y + 0.49], [0.575, y + 0.53], [0.555, y + 0.57], [0.5, y + 0.59], [0.5, y + 0.62], [0.455, y + 0.66]], 28, 0, Math.PI * 2, true);
    k.turn("lime", x, z, shaft, 28, 0, Math.PI * 2, true);
    const c = y + 6.08;
    k.turn("lime", x, z, [[0.395, c], [0.44, c + 0.02], [0.44, c + 0.07], [0.4, c + 0.09], [0.4, c + 0.24], [0.45, c + 0.28], [0.53, c + 0.4], [0.55, c + 0.42]], 28);
    k.turn("lime", x, z, [[0.6, c + 0.42], [0.6, -1.27]], 28);
    k.turn("lime", x, z, [[0.4, c + 0.42], [0.6, c + 0.42]], 28);
    for (const h of [1.9, 3.3, 4.7]) k.turn("soffit", x, z, [[0.452 - 0.035 * (h / 6), y + h], [0.452 - 0.035 * (h / 6), y + h + 0.012]], 28);
  }
  // Ring lantern on a long rod.
  if (k.fine) {
    const z = hub.z + 0.6;
    const y = -4.15;
    k.rod("iron", [[axis, -1.27, z], [axis, y + 1.15, z]], 0.02, 6);
    k.turn("iron", axis, z, [[0, -1.42], [0.09, -1.38], [0.12, -1.27]], 10);
    k.turn("iron", axis, z, [[0, y + 1.05], [0.07, y + 1.1], [0.06, y + 1.2], [0, y + 1.24]], 8);
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 3 + 0.3;
      const [x, q] = [axis + Math.sin(t) * 0.78, z + Math.cos(t) * 0.78];
      if (i % 2 === 0) k.rod("iron", [[axis, y + 1.12, z], [axis + Math.sin(t) * 0.7, y + 0.1, z + Math.cos(t) * 0.7]], 0.01, 5);
      k.turn("lamp", x, q, [[0.115, y - 0.27], [0.115, y + 0.17]], 10);
      k.turn("iron", x, q, [[0.13, y + 0.16], [0.13, y + 0.21], [0.06, y + 0.27], [0, y + 0.28]], 10);
      k.turn("iron", x, q, [[0, y - 0.31], [0.12, y - 0.29], [0.125, y - 0.25]], 10);
      k.turn("iron", x, q, [[0.12, y - 0.07], [0.125, y - 0.05], [0.12, y - 0.03]], 10);
    }
    k.turn("iron", axis, z, [[0.6, y - 0.1], [0.68, y - 0.1], [0.68, y + 0.06], [0.6, y + 0.06], [0.6, y - 0.1]], 24);
  }
  // Landing, steps and the sloped cheeks.
  const y = floors.two;
  k.turn("front", hub.x, hub.z, [[4.72, -10.2], [4.72, y - 0.14]], sides, from, sweep);
  k.turn("lime", hub.x, hub.z, [[4.72, y - 0.14], [4.8, y - 0.13], [4.8, y]], sides, from, sweep);
  k.floor("paving", [[r, recess.z], [l, recess.z], ...arc(4.8, 24)], y);
  k.box("paving", axis - 2.1, axis + 2.1, -10.2, y, hub.z + 4, steps.top, "bd");
  const rise = (y - steps.foot) / steps.count;
  for (let i = 1; i < steps.count; i++) k.box("cast", axis - 2.1, axis + 2.1, -10.2, y - rise * i, steps.top + (i - 1) * steps.tread, steps.top + i * steps.tread, "bd");
  const end = steps.top + (steps.count - 1) * steps.tread;
  for (const side of [-1, 1]) {
    const x = axis + side * 2.46;
    const face = facing.E(x);
    const outline: P2[] = [[steps.top - 0.75, -10.3], [steps.top - 0.75, y + 0.34], [steps.top - 0.2, y + 0.34], [end + 0.05, steps.foot + 0.42], [end + 0.62, steps.foot + 0.42], [end + 0.62, -10.3]];
    k.slab("front", face, outline, -0.31, 0.31, [], true);
    const top: P2[] = outline.slice(1, 5).map(([z, h]): P2 => [z, h]);
    k.slab("lime", face, [[top[0][0], top[0][1]], top[1], top[2], [top[3][0] + 0.06, top[3][1]], [top[3][0] + 0.06, top[3][1] + 0.13], [top[2][0] + 0.03, top[2][1] + 0.13], [top[1][0] + 0.03, top[1][1] + 0.13], [top[0][0], top[0][1] + 0.13]], -0.37, 0.37, [], true);
  }
  if (k.fine) {
    // One rail down the middle right, doubled as in the photograph.
    const x = axis + 0.62;
    const top: P3 = [x, y, steps.top - 0.1];
    const foot: P3 = [x, steps.foot, end + 0.1];
    k.rail([top, foot], { high: 0.92, post: 1.05, picket: 9, drop: 0 });
    k.rod("iron", [[x, y + 0.92, steps.top - 0.1], [x, y + 0.92, steps.top - 0.45], [x, y, steps.top - 0.45]], 0.024, 6);
  }
}
/** The south steps, between the landing and the walk. */
export const steps = { top: 381.4, foot: -9.42, count: 9, tread: 0.42, half: 2.1 };

/** The flat top, the slopes over the entry and the north gables, and the well behind the dome. */
function middleRoof(k: Kit) {
  const { flat, pitch, over } = roof;
  const [l, r] = [bay.inner, flip(bay.inner)];
  const crown = recess.z - (bay.peak - recess.eave) / pitch;
  const low = recess.eave - pitch * 0.4;
  k.tiles([[l - 0.1, low, recess.z + 0.4], [r + 0.1, low, recess.z + 0.4], [flip(bay.ridge), bay.peak, crown], [bay.ridge, bay.peak, crown]]);
  const run = (flat - (roof.top - pitch * over)) / pitch;
  const [x0, zs, zn] = [west - over + run, south + over - run, north - over + run];
  const [w0, w1] = [well.x, flip(well.x)];
  const lid: P2[] = [[x0, zn], [block.ridge, zn], [w0, zn], [w0, well.z1], [w1, well.z1], [w1, zn], [flip(block.ridge), zn], [flip(x0), zn], [flip(x0), zs], [flip(bay.ridge), zs], [flip(bay.ridge), crown], [bay.ridge, crown], [bay.ridge, zs], [x0, zs]];
  k.floor("membrane", lid, flat - 0.02);
  if (k.fine) {
    k.caps([bay.ridge, bay.peak + 0.02, crown], [flip(bay.ridge), bay.peak + 0.02, crown]);
    for (const m of [(x: number) => x, flip]) {
      k.caps([m(x0), flat, zs], [m(bay.ridge), flat, zs]);
      k.caps([m(x0), flat, zn], [m(x0), flat, zs]);
      k.caps([m(x0), flat, zn], [m(block.ridge), flat, zn]);
    }
  }
  // Well behind the dome, with pink stucco sides.
  k.floor("membrane", [[w0, well.z0], [w1, well.z0], [w1, well.z1], [w0, well.z1]], well.deck);
  k.sheet("stucco", facing.E(w0), rect(well.z0 - 5.6, well.z1, well.deck, 6.95));
  k.sheet("stucco", facing.W(w1), rect(well.z0 - 5.6, well.z1, well.deck, 6.95));
  k.sheet("stucco", facing.N(well.z1), rect(w0, w1, well.deck, flat));
  // North slope between the gables. It stands alone, with a plain back.
  const [y0, y1, z0, z1] = [5.95, 9.3, 341.2, well.z0];
  k.tiles([[w0 - 0.05, y0, z0], [w1 + 0.05, y0, z0], [w1 + 0.05, y1, z1], [w0 - 0.05, y1, z1]]);
  k.sheet("stucco", facing.S(z1), rect(w0, w1, well.deck, y1 - 0.05));
  k.sheet("stucco", facing.N(z0 + 0.35), rect(w0, w1, 0, y0 + 0.1), koelbelWellWindows.map((o) => [[o - 0.55, 1.2], [o + 0.55, 1.2], [o + 0.55, 2.6], [o - 0.55, 2.6]] as P2[]));
  for (const o of koelbelWellWindows) k.window("stucco", facing.N(z0 + 0.35), { a: o, w: 1.1, y0: 1.2, y1: 2.6, set: 0.12, cols: 2, rows: 1, trim: null });
  for (const face of [facing.W(w0), facing.E(w1)])
    k.sheet("front", face, [[z0 + 0.35, 4], [block.north + 0.1, 4], [block.north + 0.1, 7.45], [z0 + 0.35, 6.1]]);
  k.eave([[w0, z0 + 0.35], [w1, z0 + 0.35]], y0 + 0.21, 0.598, 0.35);
  k.caps([w0, y1, z1 - 0.05], [w1, y1, z1 - 0.05]);
  k.box("fascia", w0, w1, y1 - 0.3, y1, z1, z1 + 0.06);
  // Air handler and duct in the well, and small vents on the flat roof.
  k.box("plant", 628.1, 630.6, well.deck + 0.3, well.deck + 1.9, 348, 350.4);
  k.box("plant", 630.6, 633.6, well.deck + 0.6, well.deck + 1.2, 348.6, 349.5);
  if (!k.fine) return;
  k.box("plant", 628, 630.7, well.deck, well.deck + 0.3, 347.9, 350.5);
  k.turn("steel", 634.6, 349.4, [[0.45, well.deck], [0.45, well.deck + 1.1], [0.55, well.deck + 1.15], [0.55, well.deck + 1.35], [0, well.deck + 1.45]], 16);
  for (const [x, z] of [[621, 360], [623.2, 361.4], [640.5, 360.2], [643.5, 361.2], [628, 363.8], [636.5, 364.4]] as const) {
    k.turn("plant", x, z, [[0.09, flat - 0.02], [0.09, flat + 0.42], [0.14, flat + 0.43], [0.14, flat + 0.5], [0, flat + 0.54]], 10);
    k.turn("plant", x, z, [[0.24, flat - 0.02], [0.1, flat + 0.12]], 10);
  }
  k.box("plant", 625.6, 626.6, flat - 0.02, flat + 0.35, 359.4, 360.4);
}
const koelbelWellWindows = [629, 631.92, 634.84];

/** The octagon, its windows and the tiled shell with eight ribs. */
function dome(k: Kit) {
  const z = 355.7;
  const inset = 3.55;
  const spring = 13.75;
  const half = inset * Math.tan(Math.PI / 8);
  const corner = (i: number, r = inset): P2 => {
    const t = Math.PI / 8 - (i * Math.PI) / 4;
    const d = r / Math.cos(Math.PI / 8);
    return [axis + Math.sin(t) * d, z + Math.cos(t) * d];
  };
  // Clockwise from above.
  const ring = Array.from({ length: 8 }, (_, i) => corner(i)).reverse();
  const clockwise = (points: P2[]) => {
    let sum = 0;
    points.forEach(([x, q], i) => {
      const [u, v] = points[(i + 1) % points.length];
      sum += x * v - u * q;
    });
    return sum > 0 ? points : [...points].reverse();
  };
  const plan = clockwise(ring);
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4;
    const face = turned(axis + Math.sin(t) * inset, z + Math.cos(t) * inset, t);
    const foot = Math.cos(t) < -0.3 ? well.deck : 9;
    k.wall("front", face, rect(-half, half, foot, 13.2), [{ a: 0, w: 1, y0: 10.62, y1: 12.62, cols: 2, rows: 2, set: 0.2, trim: { mat: "lime", side: 0.27, head: 0.52, crown: true, proud: 0.1, foot: 0.2 } }]);
  }
  k.run("lime", plan, [[0, 9.55], [0.16, 9.6], [0.16, 10.1], [0.08, 10.2], [0, 10.22]], { closed: true });
  k.run("lime", plan, [[0, 13.05], [0.1, 13.08], [0.1, 13.3], [0.16, 13.34], [0.16, 13.5], [0.3, 13.6], [0.4, 13.68], [0.4, 13.82], [0.3, 13.86], [-0.4, 13.9]], { closed: true });
  // Eight curved segments, as laid: covers run straight up between the ribs.
  const [radius, rise, base] = [3.72, 4.18, spring + 0.1];
  const rows = k.fine ? 14 : 5;
  const at = (i: number, j: number, lift = 0): P3 => {
    const a = (j / rows) * (Math.PI / 2) * 0.93;
    const [cx, cz] = corner(i, (radius + lift) * Math.cos(a));
    return [cx, base + Math.sin(a) * (rise + lift), cz];
  };
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < rows; j++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const mid: P3 = [(a[0] + c[0]) / 2 - axis, 2, (a[2] + c[2]) / 2 - z];
      k.quad("dome", a, b, c, d, mid);
    }
  for (let i = 0; i < 8; i++) for (let j = 0; j < rows; j++) k.bar("frame", at(i, j, 0.03), at(i, j + 1, 0.03), 0.3, 0.16, j === 0);
  if (k.fine) {
    k.run("frame", clockwise(Array.from({ length: 8 }, (_, i) => corner(i, 3.7))), [[0, base - 0.02], [0.1, base], [0.1, base + 0.1], [0, base + 0.13]], { closed: true });
    // Rounded cover ends along the foot of each segment.
    for (let i = 0; i < 8; i++) {
      const [p, q] = [corner(i, 3.76), corner(i + 1, 3.76)];
      for (let n = 1; n < 12; n++) {
        const [x, v] = [p[0] + ((q[0] - p[0]) * n) / 12, p[1] + ((q[1] - p[1]) * n) / 12];
        k.rod("dome", [[x, base + 0.1, v], [x + (axis - x) * 0.012, base + 0.55, v + (z - v) * 0.012]], 0.075, 6, true);
      }
    }
  }
  const top = base + Math.sin((Math.PI / 2) * 0.93) * rise;
  k.turn("frame", axis, z, [[0.62, top - 0.14], [0.62, top + 0.06], [0.5, top + 0.12], [0.5, top + 0.2], [0.3, top + 0.28], [0, top + 0.31]], k.fine ? 20 : 8);
}
