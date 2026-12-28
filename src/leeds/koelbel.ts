import { facing, rect, turned, type Face, type Kit, type Opening, type P2, type P3 } from "./kit.ts";
import { lit } from "../kit/lit.ts";
import { axis, flip, floors, koelbel } from "./openings.ts";

// The 2007 building: two gabled bays, the round porch, side wings with terraces, the dome and the louvred lanterns.
// Roof planes follow the 2020 scan. Walls and windows follow the photographs.

const west = 608.15;
const south = 370;
const north = 350.24;
const bay = { outer: 617.52, inner: 627.76, front: 376, ridge: 624.35, peak: 9.15, pitch: 0.66 };
const recess = { z: 371.5, eave: 7.02 };
const block = { west: 617.52, north: 343.9, ridge: 624.35, peak: 9.13, inner: 0.48 };
const roof = { top: 4.48, pitch: 0.66, over: 0.33, flat: 9.17 };
const well = { x: 627, z0: 346.8, z1: 357.3, deck: 4.35 };
/** Height of the north block's inner slope beside the well. */
const brink = block.peak - block.inner * (well.x - block.ridge);
/** How far a gable's tiles pass the wall. The scan shows them nearly flush. */
const verge = 0.08;
const terrace = { x: 602, z0: 350.5, z1: 369.8, coping: -3.36, deck: -4.05 };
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
  k.wall("front", facing.S(south), rect(m(west), m(bay.outer), base, 4.4), turn(koelbel.wing));
  k.wall("front", outer(m(west)), rect(north, south, -4.2, 4.4), koelbel.flank);
  // The end walls of the terrace meet the house a little inside its corners.
  for (const [z0, z1] of [[south - 0.4, south], [north, north + 0.45]]) k.sheet("front", outer(m(west)), rect(z0, z1, base, -4.19));
  k.wall("front", facing.N(north), rect(m(west), m(block.west), base, 4.4), turn(koelbel.north));
  k.wall("front", outer(m(bay.outer)), rect(south, bay.front, base, bayTop(bay.outer)), koelbel.baySide);
  k.wall("front", inner(m(bay.inner)), rect(recess.z, bay.front, -0.1, bayTop(bay.inner)), koelbel.bayInner);
  // Below the balcony the bay turns the corner in smooth limestone.
  k.sheet("lime", inner(m(bay.inner)), rect(recess.z, bay.front, floors.two - 0.4, -0.1));
  k.block("lime", facing.S(bay.front), m(bay.inner - 0.42), m(bay.inner), floors.two - 0.4, -0.6, 0, 0.05);
  if (k.fine) for (let y = floors.two + 0.42; y < -1.4; y += 1.12) k.block("joint", inner(m(bay.inner)), recess.z, bay.front, y, y + 0.012, 0, 0.003);
  k.wall("front", outer(m(block.west)), rect(block.north, north, -1.2, 4.55), koelbel.blockSide);
  // The gable on the north side stands over the link roof.
  k.sheet("front", facing.N(block.north), [[m(block.west), -1], [m(well.x), -1], [m(well.x), brink - 0.06], [m(block.ridge), block.peak - 0.06], [m(block.west), block.peak - bay.pitch * (block.ridge - block.west) - 0.06]]);

  // ---- Courses
  const belt = (points: P2[]) => k.run("lime", line(points), [[0, 0.22], [0.07, 0.24], [0.07, 0.36], [0.1, 0.38], [0.1, 0.43], [0, 0.46]]);
  belt([[bay.inner, recess.z], [bay.inner, bay.front], [bay.outer, bay.front], [bay.outer, south], [west, south], [west, 361.2]]);
  belt([[west, 358.8], [west, north], [block.west, north], [block.west, block.north]]);
  k.run("lime", line([[bay.inner, recess.z], [bay.inner, bay.front], [bay.outer, bay.front], [bay.outer, south], [west, south]]), surroundPlinth, { y: -7.48 });

  // ---- Roof
  const slab = (points: P3[]) => k.tiles(points.map(([x, y, z]): P3 => [m(x), y, z]));
  // The main slopes start at the wall. The flatter lowest courses, laid by `kick`, cover the overhang.
  const [low, crest] = [roof.top, roof.flat];
  const run = (crest - low) / roof.pitch;
  const [x0, zs, zn] = [west, south, north];
  const valley = (y: number) => zs - (y - low) / roof.pitch;
  const back = (y: number) => zn + (y - low) / roof.pitch;
  const bayLow = bay.peak - bay.pitch * (bay.ridge - bay.outer + roof.over);
  const bayOut = bay.outer - roof.over;
  slab([[x0, low, zs], [bayOut, low, zs], [bay.ridge, crest, zs - run], [x0 + run, crest, zs - run]]);
  slab([[x0, low, zn], [x0, low, zs], [x0 + run, crest, zs - run], [x0 + run, crest, zn + run]]);
  slab([[x0, low, zn], [x0 + run, crest, zn + run], [block.ridge, crest, zn + run], [block.west - roof.over, low, zn]]);
  // The bay's two slopes run back into the main roof.
  slab([[bayOut, bayLow, bay.front + verge], [bay.ridge, bay.peak, bay.front + verge], [bay.ridge, bay.peak, valley(bay.peak)], [bayOut, bayLow, valley(bayLow)]]);
  const inside = bay.inner + 0.12;
  const insideLow = bay.peak - bay.pitch * (inside - bay.ridge);
  const crown = recess.z - (bay.peak - recess.eave) / roof.pitch;
  slab([[bay.ridge, bay.peak, bay.front + verge], [inside, insideLow, bay.front + verge], [inside, insideLow, recess.z + 0.3], [bay.ridge, bay.peak, crown]]);
  const blockLow = block.peak - bay.pitch * (block.ridge - block.west + roof.over);
  slab([[block.west - roof.over, blockLow, block.north - verge], [block.ridge, block.peak, block.north - verge], [block.ridge, block.peak, back(block.peak)], [block.west - roof.over, blockLow, back(blockLow)]]);
  slab([[block.ridge, block.peak, block.north - verge], [well.x + 0.1, brink, block.north - verge], [well.x + 0.1, brink, well.z1], [block.ridge, block.peak, well.z1]]);

  // ---- Eaves and gables
  const drip = (points: P2[], top: number, pitch: number) => {
    const path = line(points);
    k.eave(path, ...k.kick(path, top, pitch, roof.over), roof.over, { band: 0.19 });
  };
  drip([[bay.outer, south], [west, south], [west, north], [block.west, north]], roof.top, roof.pitch);
  drip([[bay.outer, bay.front + verge], [bay.outer, south + 0.4]], bay.peak - bay.pitch * (bay.ridge - bay.outer), bay.pitch);
  drip([[block.west, north - 0.4], [block.west, block.north - verge]], block.peak - bay.pitch * (block.ridge - block.west), bay.pitch);
  // Dark metal valleys where the gables run back into the hips.
  if (k.fine)
    for (const [ridge, peak, foot, ends] of [[bay.ridge, bay.peak, 4.62, valley], [block.ridge, block.peak, 4.62, back]] as const) {
      const at = (y: number): P3 => [m(ridge - (peak - y) / bay.pitch), y + 0.05, ends(y)];
      k.bar("slate", at(foot), at(peak), 0.3, 0.03, false);
    }
  const front = facing.S(bay.front);
  k.rake(front, [m(bayOut - 0.06), bayLow], [m(bay.ridge), bay.peak + 0.02], verge, 0.28);
  k.rake(front, [m(bay.ridge), bay.peak + 0.02], [m(inside), insideLow], verge, 0.28);
  const rear = facing.N(block.north);
  k.rake(rear, [m(block.west - roof.over - 0.06), blockLow], [m(block.ridge), block.peak + 0.02], verge, 0.28);
  k.rake(rear, [m(block.ridge), block.peak + 0.02], [m(well.x + 0.1), brink], verge, 0.28);
  // Gutter along the inner edge of the bay roof.
  k.bar("copper", [m(inside + 0.05), insideLow - 0.06, recess.z + 0.3], [m(inside + 0.05), insideLow - 0.06, bay.front + verge], 0.13, 0.13);
  const cap = (a: P3, b: P3) => k.caps([m(a[0]), a[1], a[2]], [m(b[0]), b[1], b[2]]);
  cap([x0, low, zs], [x0 + run, crest, zs - run]);
  cap([x0, low, zn], [x0 + run, crest, zn + run]);
  cap([bay.ridge, bay.peak, bay.front + verge], [bay.ridge, bay.peak, crown]);
  cap([block.ridge, block.peak, block.north - verge], [block.ridge, block.peak, well.z1]);
  if (k.fine) k.turn("frame", m(bay.ridge), bay.front + 0.02, [[0.05, bay.peak + 0.05], [0.1, bay.peak + 0.1], [0.11, bay.peak + 0.17], [0.06, bay.peak + 0.24], [0, bay.peak + 0.26]], 10, 0, Math.PI * 2, true);

  // The gutters empty through short spouts that turn back into the wall. No pipes show on the stone.
  const spout = (x: number, z: number, y: number, [ox, oz]: P2) => {
    if (k.fine) k.rod("copper", [[m(x + ox * 0.4), y, z + oz * 0.4], [m(x + ox * 0.36), y - 0.2, z + oz * 0.36], [m(x + ox * 0.12), y - 0.4, z + oz * 0.12], [m(x - ox * 0.02), y - 0.46, z - oz * 0.02]], 0.045, 7);
  };
  spout(west, south - 0.8, 4.35, [-1, 0]);
  spout(west, north + 0.8, 4.35, [-1, 0]);
  spout(west + 0.8, south, 4.35, [0, 1]);
  spout(bay.outer, bay.front - 0.7, 4.5, [-1, 0]);

  sideTerrace(k, side);
  lantern(k, m(616.92));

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
  k.wall("front", facing.N(z0), rect(x, side > 0 ? wall + 0.4 : wall, base, band), koelbel.terraceEnd.map((o) => ({ ...o, a: m(o.a) })));
  // Smooth limestone band and coping.
  const rim: P2[] = [[wall, z1], [x, z1], [x, z0], [wall, z0]];
  k.run("lime", line(rim), [[0, band - 0.02], [0.05, band], [0.05, coping - 0.16], [0.1, coping - 0.13], [0.1, coping - 0.02], [-0.02, coping], [-1, coping], [-1, deck]]);
  k.floor("paving", [[x, z0], [wall, z0], [wall, z1], [x, z1]], deck);
  if (k.fine) {
    k.run("copper", line([[wall, z1 - 1], [x + side, z1 - 1], [x + side, z0 + 1], [wall, z0 + 1]]), [[-0.03, deck + 0.12], [-0.03, deck]], { ends: false });
    k.block("lime", outer(wall), z0 + 1, z1 - 1, deck, -3.5, 0, 0.05);
    // Joints between the stones of the band.
    const [ja, jb] = [side > 0 ? x : wall, side > 0 ? wall : x];
    for (const face of [facing.S(z1), facing.N(z0)]) for (let a = ja + 2.05; a < jb - 0.6; a += 2.05) k.block("joint", face, a, a + 0.012, band, coping - 0.16, 0.05, 0.053);
    for (let a = z0 + 2.4; a < z1 - 0.6; a += 2.4) k.block("joint", outer(x), a, a + 0.012, band, coping - 0.16, 0.05, 0.053);
  }
  const at = (px: number, pz: number): P3 => [px, deck, pz];
  k.rail([at(wall - side * 0.1, z1 - 0.8), at(x + side * 0.8, z1 - 0.8), at(x + side * 0.8, z0 + 0.8), at(wall - side * 0.1, z0 + 0.8)].map(([a, , c]): P3 => [a, coping, c]), { high: 0.62, post: 1.55, drop: 0 });
  // Limestone corner stones, long and short in turn, on two courses of smooth pink stone. A plain pier ends each
  // wall where it meets the house.
  const sill = -7.42;
  const stack = (face: Face, a: number, s: number, wide: number, d: number) => {
    const step = (band - sill) / 5;
    for (let i = 0; i < 5; i++) k.block("lime", face, a, a + s * (wide + (i % 2 ? 0 : 0.24)), sill + i * step + (k.fine ? 0.006 : 0), sill + (i + 1) * step - (k.fine ? 0.006 : 0), 0, d, "b");
    k.block("blush", face, a, a + s * (wide + 0.12), base, sill - 0.1, 0, d, "b");
  };
  const d = 0.05;
  for (const [z, face] of [[z1, facing.S(z1)], [z0, facing.N(z0)]] as const) {
    stack(face, x - side * d, side, 0.86, d);
    stack(face, wall, -side, 0.52, d);
    stack(outer(x), z + (z === z1 ? d : -d), z === z1 ? -1 : 1, 0.62, d);
  }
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
  const lip = 0.13;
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
    k.rake(face, [cx - 2.02, eave - 0.02], [cx, peak + 0.02], lip, 0.24);
    k.rake(face, [cx, peak + 0.02], [cx + 2.02, eave - 0.02], lip, 0.24);
    k.block("blush", face, cx - half, cx + half, 11.1, 11.36, 0, 0.03);
    for (const s of [-1, 1]) k.block("blush", face, cx + s * 1.13, cx + s * half, 11.0, 11.1, 0, 0.03);
  }
  for (const [s, face] of [[-1, facing.W(cx - half)], [1, facing.E(cx + half)]] as const) {
    const list = [0, 1, 2, 3, 4].map((i) => louvre(z0 + 0.61 + i * 1.02, 0.74, 10.95));
    k.wall("front", face, rect(z0, z1, foot, top(cx + half)), list);
    for (const o of list) fill(face, o);
    k.block("blush", face, z0, z1, 10.95, 11.24, 0, 0.03);
    k.tiles([[cx, peak, z0 - lip], [cx, peak, z1 + lip], [cx + s * 2, eave, z1 + lip], [cx + s * 2, eave, z0 - lip]], 0.07);
    k.covers([cx + s * 2, eave, z0 - lip], [cx + s * 2, eave, z1 + lip], [-s, pitch, 0]);
    k.box("fascia", cx + s * half, cx + s * 1.98, eave - 0.24, eave - 0.05, z0 - lip + 0.02, z1 + lip - 0.02);
  }
  k.caps([cx, peak, z1 + lip], [cx, peak, z0 - lip], 0.12);
}

/** The recessed wall between the bays, above and below the balcony. */
function entry(k: Kit) {
  const face = facing.S(recess.z);
  const [l, r] = [bay.inner, flip(bay.inner)];
  k.wall("front", face, rect(l, r, -0.1, recess.eave - 0.1), koelbel.recess);
  k.run("lime", [[r, recess.z], [l, recess.z]], [[0, 0.22], [0.07, 0.24], [0.07, 0.36], [0.1, 0.38], [0.1, 0.43], [0, 0.46]], { ends: false });
  k.eave([[r, recess.z], [l, recess.z]], recess.eave, roof.pitch, 0.4);
  // Polished red stone behind the columns, with a limestone base and a tall door frame.
  k.wall("panels", face, rect(l, r, floors.two, -1.2), koelbel.entry);
  k.run("lime", [[r, recess.z], [axis + 1.4, recess.z]], [[0.05, floors.two], [0.05, floors.two + 0.42], [0.02, floors.two + 0.47], [0, floors.two + 0.47]], { ends: false });
  k.run("lime", [[axis - 1.4, recess.z], [l, recess.z]], [[0.05, floors.two], [0.05, floors.two + 0.42], [0.02, floors.two + 0.47], [0, floors.two + 0.47]], { ends: false });
  k.frame("lime", face, [[axis + 0.975, floors.two], [axis + 0.975, -1.95], [axis - 0.975, -1.95], [axis - 0.975, floors.two]], [[0, -0.05], [0, 0.07], [0.1, 0.07], [0.12, 0.11], [0.3, 0.11], [0.33, 0.17], [0.42, 0.17], [0.42, 0]]);
  if (!k.fine) return;
  // The deep rail across the balcony window, and the joints of its stone surround at the spring and half way up.
  k.block("frame", face, axis - 0.9, axis + 0.9, 2, 2.38, -0.24, -0.17);
  for (const t of [0, Math.PI / 4, (3 * Math.PI) / 4, Math.PI]) {
    const at = (r: number): P2 => [axis + Math.cos(t) * r, 3.72 + Math.sin(t) * r];
    k.seam("joint", face, at(0.99), at(1.24), 0.143);
  }
  panelJoints(k, face, l, r);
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

/**
 * Pale joints between the red stone slabs behind the columns. The courses are uneven: two photographs, of 2007 and
 * 2025, show the same rhythm. They are fixed here to the door head and the dark panel over the door.
 */
function panelJoints(k: Kit, face: Face, l: number, r: number) {
  const [door, near, far, foot] = [1.395, 2.16, 3.28, floors.two + 0.47];
  // Window surrounds from bottom to top.
  const trims: P2[] = [[-7.65, -5.55], [-3.9, -1.75]];
  const d = 0.004;
  for (const s of [-1, 1]) {
    const edge = s > 0 ? r - axis : axis - l;
    const level = (y: number, a: number, b: number) => k.seam("joint", face, [axis + s * a, y], [axis + s * b, y], d, 0.01);
    const upright = (a: number, y0: number, y1: number) => k.seam("joint", face, [axis + s * a, y0], [axis + s * a, y1], d, 0.01);
    for (const y of [-1.95, -2.52, -3.08, -3.65, -4.48, -5.13, -5.81, -6.39, -6.97]) {
      if (trims.some(([y0, y1]) => y > y0 && y < y1)) {
        level(y, door, near);
        level(y, far, edge);
      } else level(y, door, edge);
    }
    upright((door + near) / 2, foot, -1.55);
    // The outer line is hidden by the columns: a guess from the inner one.
    for (const a of [near, far]) upright(a, trims[0][1], trims[1][0]);
  }
}

/** A bronze box lantern with a pale lens. */
export function wallLamp(k: Kit, face: ReturnType<typeof facing.S>, a: number, y: number) {
  const [lx, ly, lz] = face.at(a, y, 0.2);
  if (k.fine) lit.lamps.push({ x: lx, y: ly, z: lz, style: "wall" });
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
    ? [[3.3, -1.27], [4.17, -1.27], [4.17, -1.19], [4.21, -1.16], [4.21, -1.09], [4.17, -1.07], [4.17, -0.26], [4.2, -0.24], [4.2, -0.17], [4.15, -0.14], [4.15, 0.31], [4.2, 0.34], [4.25, 0.38], [4.25, 0.46], [4.21, 0.5], [3.86, 0.5], [3.86, -0.02]]
    : [[3.3, -1.27], [4.2, -1.27], [4.25, 0.5], [3.88, 0.5], [3.88, -0.02]];
  k.turn("lime", hub.x, hub.z, band, sides, from, sweep);
  const arc = (r: number, n: number, a = from, s = sweep): P2[] => Array.from({ length: n + 1 }, (_, i) => [hub.x + Math.sin(a + (s * i) / n) * r, hub.z + Math.cos(a + (s * i) / n) * r]);
  const [l, r] = [bay.inner, flip(bay.inner)];
  k.floor("paving", [[r, recess.z], [l, recess.z], ...arc(3.9, 24)], -0.02);
  k.floor("lime", [[r, recess.z], [l, recess.z], ...arc(3.32, 24)], -1.27, [], true);
  // A plain cornice closes the wall against the ceiling.
  k.run("lime", [[r, recess.z], [l, recess.z]], [[0, -1.55], [0.06, -1.53], [0.06, -1.42], [0.12, -1.36], [0.12, -1.27]], { ends: false });
  // The balcony rail is ten straight panels, each with its own end posts, so the posts stand in pairs.
  const corners = arc(3.82, k.fine ? 10 : 5, -1.51, 3.02);
  if (k.fine)
    for (let i = 1; i < corners.length; i++) {
      const [[ax, az], [bx, bz]] = [corners[i - 1], corners[i]];
      const gap = 0.035 / Math.hypot(bx - ax, bz - az);
      const at = (t: number): P3 => [ax + (bx - ax) * t, -0.02, az + (bz - az) * t];
      k.rail([at(gap), at(1 - gap)], { high: 0.9, post: 1.7, drop: -0.25 });
    }
  else k.rail(corners.map(([x, z]): P3 => [x, -0.02, z]), { high: 0.9 });
  if (k.fine) {
    // Joints of the curved stone. Those of the two mouldings fall half way between those of the flat courses.
    const joint = (degrees: number, radius: number, y0: number, y1: number) => {
      const t = (degrees * Math.PI) / 180;
      k.seam("joint", turned(hub.x + Math.sin(t) * radius, hub.z + Math.cos(t) * radius, t), [0, y0], [0, y1], 0.004);
    };
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const flat = side * (i + 0.5) * 24.5;
        joint(flat, 4.17, -1.07, -0.26);
        joint(flat, 4.15, -0.14, 0.31);
        if (side < 0 && i === 0) continue;
        joint(side * i * 24.5, 4.21, -1.16, -1.09);
        joint(side * i * 24.5, 4.2, -0.24, -0.17);
      }
  }
  // Tuscan columns on low round pedestals. Each shaft is five equal drums, and each drum is two halves.
  for (const angle of [-92, -30, 30, 92]) {
    const t = (angle * Math.PI) / 180;
    const [x, z] = [hub.x + Math.sin(t) * 3.72, hub.z + Math.cos(t) * 3.72];
    if (!k.fine) {
      k.turn("lime", x, z, [[0.5, floors.two], [0.44, -1.27]], 8);
      continue;
    }
    const y = floors.two;
    const foot = 0.55;
    const drum = (6.4 - foot) / 5;
    const radius = (h: number) => 0.525 - 0.055 * ((h - foot) / (6.35 - foot)) ** 1.8;
    const shaft = Array.from({ length: 9 }, (_, i): P2 => {
      const h = foot + (i / 8) * (6.35 - foot);
      return [radius(h), y + h];
    });
    k.turn("blush", x, z, [[0.615, y], [0.615, y + 0.08], [0.575, y + 0.11], [0.57, y + 0.44], [0.6, y + 0.46], [0.625, y + 0.48], [0.625, y + 0.535], [0.6, y + foot], [0.5, y + foot]], 32);
    k.turn("lime", x, z, shaft, 32, 0, Math.PI * 2, true);
    const c = y + 6.35;
    k.turn("lime", x, z, [[0.47, c], [0.5, c + 0.015], [0.5, c + 0.05], [0.47, c + 0.065], [0.47, c + 0.2], [0.51, c + 0.24], [0.55, c + 0.31]], 32);
    k.turn("lime", x, z, [[0.57, c + 0.31], [0.57, -1.27]], 32);
    k.turn("lime", x, z, [[0.4, c + 0.31], [0.57, c + 0.31]], 32);
    for (let i = 1; i < 5; i++) {
      const h = foot + drum * i;
      k.turn("joint", x, z, [[radius(h) + 0.004, y + h], [radius(h) + 0.004, y + h + 0.012]], 32);
    }
    // The upright joint faces a little inward. The one behind it is a guess.
    const inward = (-Math.sign(angle) * (Math.abs(angle) > 60 ? 33.75 : 11.25) * Math.PI) / 180;
    for (const turn of [inward, inward + Math.PI])
      for (let i = 1; i < shaft.length; i++) {
        const at = ([r, h]: P2, s: number): P3 => [x + Math.sin(turn) * (r + 0.004) + Math.cos(turn) * s, h, z + Math.cos(turn) * (r + 0.004) - Math.sin(turn) * s];
        k.quad("joint", at(shaft[i - 1], -0.006), at(shaft[i - 1], 0.006), at(shaft[i], 0.006), at(shaft[i], -0.006), [Math.sin(turn), 0, Math.cos(turn)]);
      }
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
  for (let i = 1; i < steps.count; i++) {
    const [at, z] = [y - rise * i, steps.top + i * steps.tread];
    k.box("cast", axis - 2.1, axis + 2.1, -10.2, at - 0.05, z - steps.tread - 0.02, z - 0.03, "bdu");
    k.box("cast", axis - 2.1, axis + 2.1, at - 0.05, at, z - steps.tread - 0.03, z, "b");
  }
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
    // Two bars with short uprights between them, on four posts, closed by a level loop at each end.
    const x = axis + 0.62;
    const top: P3 = [x, y, steps.top - 0.1];
    const foot: P3 = [x, steps.foot, end + 0.1];
    const [high, deep, loop] = [0.92, 0.245, 0.3];
    const at = (t: number, h: number): P3 => [x, top[1] + (foot[1] - top[1]) * t + h, top[2] + (foot[2] - top[2]) * t];
    const out = ([, h, z]: P3, by: number): P3 => [x, h, z + by];
    const ring = [out(at(0, high), -loop), at(0, high), at(1, high), out(at(1, high), loop), out(at(1, high - deep), loop), at(1, high - deep), at(0, high - deep), out(at(0, high - deep), -loop)];
    ring.forEach((p, i) => k.rod("iron", [p, ring[(i + 1) % ring.length]], 0.022, 6, true));
    // Posts stand on the landing, the third and sixth treads and the walk.
    const stand = [top[1], top[1] - rise * 3, top[1] - rise * 6, foot[1]];
    const place = [0, 2.5, 5.5].map((n, i) => (i ? (steps.top + n * steps.tread - top[2]) / (foot[2] - top[2]) : 0)).concat(1);
    place.forEach((t, i) => {
      const head = at(t, high);
      k.bar("iron", [x, stand[i] - 0.02, head[2]], head, 0.042, 0.042, false);
      if (i) for (const n of [1, 2, 3]) {
        const s = place[i - 1] + ((t - place[i - 1]) * n) / 4;
        k.bar("iron", at(s, high - deep), at(s, high), 0.02, 0.02, false);
      }
    });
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
  k.sheet("stucco", facing.E(w0), rect(well.z0 - 5.6, well.z1, well.deck, brink - 0.04));
  k.sheet("stucco", facing.W(w1), rect(well.z0 - 5.6, well.z1, well.deck, brink - 0.04));
  k.sheet("stucco", facing.N(well.z1), rect(w0, w1, well.deck, flat));
  // North slope between the gables. It stands alone, with a plain back.
  const [y0, y1, z0, z1] = [5.95, 9.3, 341.2, well.z0];
  k.tiles([[w0 - 0.05, y0, z0], [w1 + 0.05, y0, z0], [w1 + 0.05, y1, z1], [w0 - 0.05, y1, z1]]);
  k.sheet("stucco", facing.S(z1), rect(w0, w1, well.deck, y1 - 0.05));
  k.sheet("stucco", facing.N(z0 + 0.35), rect(w0, w1, 0, y0 + 0.1), koelbelWellWindows.map((o) => [[o - 0.55, 1.2], [o + 0.55, 1.2], [o + 0.55, 2.6], [o - 0.55, 2.6]] as P2[]));
  for (const o of koelbelWellWindows) k.window("stucco", facing.N(z0 + 0.35), { a: o, w: 1.1, y0: 1.2, y1: 2.6, set: 0.12, cols: 2, rows: 1, trim: null });
  for (const face of [facing.W(w0), facing.E(w1)])
    k.sheet("front", face, [[z0 + 0.35, 4], [block.north + 0.1, 4], [block.north + 0.1, 7.62], [z0 + 0.35, 6.14]]);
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
const koelbelWellWindows = [axis - 2.92, axis, axis + 2.92];

/** The octagon, its windows and the tiled shell with eight ribs. */
function dome(k: Kit) {
  const z = 355.84;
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
    k.wall("front", face, rect(-half, half, foot, 13.2), [{ a: 0, w: 0.92, y0: 10.4, y1: 12.42, cols: 1, rows: 1, set: 0.2, trim: { mat: "lime", side: 0.2, head: 0.2, proud: 0.08, foot: 0.12 } }]);
  }
  k.run("lime", plan, [[0, 9.5], [0.1, 9.55], [0.1, 10.12], [0.05, 10.18], [0, 10.18]], { closed: true });
  k.run("lime", plan, [[0, 13.12], [0.06, 13.12], [0.06, 13.5], [0.09, 13.53], [0.09, 13.66], [0.17, 13.7], [0.17, 13.86], [0.13, 13.89], [-0.4, 13.93]], { closed: true });
  // Eight curved segments. Distance from the middle of a side to the axis, and height, read from the scan.
  const shell: P2[] = [[3.46, 13.86], [3.4, 14.25], [3.27, 14.62], [3.1, 15], [2.91, 15.35], [2.7, 15.7], [2.43, 16.05], [2.11, 16.38], [1.73, 16.72], [1.33, 17.02], [0.94, 17.3], [0.6, 17.5]];
  const [radius, base] = [shell[0][0], shell[0][1]];
  const pick = k.fine ? shell : shell.filter((_, i) => i % 3 === 0);
  const rows = pick.length - 1;
  const at = (i: number, j: number, lift = 0): P3 => {
    const [cx, cz] = corner(i, pick[j][0] + lift);
    return [cx, pick[j][1] + lift, cz];
  };
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < rows; j++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const mid: P3 = [(a[0] + c[0]) / 2 - axis, 2, (a[2] + c[2]) / 2 - z];
      k.quad("dome", a, b, c, d, mid);
    }
  for (let i = 0; i < 8; i++) for (let j = 0; j < rows; j++) k.bar("slate", at(i, j, 0.04), at(i, j + 1, 0.04), 0.3, 0.15, j === 0);
  if (k.fine) {
    k.run("frame", clockwise(Array.from({ length: 8 }, (_, i) => corner(i, radius - 0.02))), [[0, base - 0.02], [0.1, base], [0.1, base + 0.1], [0, base + 0.13]], { closed: true });
    // Rounded cover ends along the foot of each segment.
    for (let i = 0; i < 8; i++) {
      const [p, q] = [corner(i, radius + 0.04), corner(i + 1, radius + 0.04)];
      for (let n = 1; n < 12; n++) {
        const [x, v] = [p[0] + ((q[0] - p[0]) * n) / 12, p[1] + ((q[1] - p[1]) * n) / 12];
        k.rod("dome", [[x, base + 0.1, v], [x + (axis - x) * 0.045, base + 0.42, v + (z - v) * 0.045]], 0.075, 6, true);
      }
    }
  }
  const top = shell[shell.length - 1][1];
  k.turn("slate", axis, z, [[0.86, top - 0.12], [0.8, top + 0.04], [0.56, top + 0.16], [0.52, top + 0.3], [0.6, top + 0.33], [0.6, top + 0.41], [0.42, top + 0.5], [0, top + 0.54]], k.fine ? 24 : 8);
}
