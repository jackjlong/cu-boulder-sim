import { facing, rect, type Face, type Kit, type Opening, type P2, type P3 } from "./kit.ts";
import { wallLamp } from "./koelbel.ts";
import { floors, wing } from "./openings.ts";

// The 1970 wing and the 2007 link that joins it to the front. The roof is a ring of tiled slopes round a sunken deck,
// with tall stone wedges at its north and south ends. Every slope is fitted to the 2020 scan.

const [west, east, north, south] = [610.65, 653.45, 281, 339.93];
const [lowWest, lowEast, lowNorth, lowSouth] = [611.8, 652.4, 282.1, 338.6];
const over = 0.5;
const band = { top: -3.9, foot: -4.32 };
const soffit = -5.02;
const slopeW = (x: number) => 2.86 + 0.501 * (x - 615.9);
const slopeE = (x: number) => 3.16 - 0.4955 * (x - 647.37);
const slopeS = (z: number) => 5.17 - 0.5019 * (z - 330.21);
const slopeN = (z: number) => 4.79 + 0.5006 * (z - 290.23);
const ridge = { w: 623, e: 641, y: 6.45 };
const wedge = { w: 622, e: 642, n: 298.5, s: 322.5, top: 9.04, foot: 5.98 };
const court = { x0: 627.2, x1: 636.8, z0: 302.6, z1: 318.9, deck: 0.03 };
const small = { x0: 627.8, x1: 635.8, z0: 335.8, z1: 341.55, deck: 0.08 };
const porch = { x: 605.04, z0: 293.9, z1: 301.35 };
const linkW = (x: number) => 2.405 + 0.66 * (x - 618.63);
const linkE = (x: number) => 2.652 - 0.657 * (x - 644.62);
export const link = { west: 615.45, east: 648.3, top: 4.32 };
export const arch = { x: 608.45, north: 343.9, south: 350.55, middle: 347.65 };
const archRoof = (z: number) => -2.5 + 0.6636 * (z - 346.96);

export function buildWing(k: Kit) {
  roofs(k);
  inner(k);
  walls(k);
  westPorch(k);
  links(k);
  archedPorch(k);
}

type Channel = { x0: number; x1: number; z0: number; z1: number };
const channelsW: Channel[] = [
  { x0: 612.5, x1: 614.7, z0: 301.8, z1: 331.2 },
  { x0: 612.5, x1: 614.7, z0: 289, z1: 293.2 },
];
const channelsE: Channel[] = [
  { x0: 649, x1: 651.3, z0: 301.8, z1: 319.8 },
  { x0: 649, x1: 651.3, z0: 327.5, z1: 331.5 },
  { x0: 649, x1: 651.3, z0: 289.9, z1: 293.1 },
];
const hole = ({ x0, x1, z0, z1 }: Channel): P2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

function roofs(k: Kit) {
  const [x0, x1, z0, z1] = [west - over, east + over, north - over, south + over];
  const [hipN, hipS] = [292.45, 328.6];
  k.floor("tile", [[x0, z0], [wedge.w, hipN], [wedge.w, wedge.n], [ridge.w, wedge.n], [ridge.w, wedge.s], [wedge.w, wedge.s], [wedge.w, hipS], [x0, z1]], (x) => slopeW(x), channelsW.map(hole));
  k.floor("tile", [[x1, z0], [wedge.e, hipN], [wedge.e, wedge.n], [ridge.e, wedge.n], [ridge.e, wedge.s], [wedge.e, wedge.s], [wedge.e, hipS], [x1, z1]], (x) => slopeE(x), channelsE.map(hole));
  k.floor("tile", [[x0, z0], [x1, z0], [wedge.e, hipN], [wedge.e, wedge.n], [wedge.w, wedge.n], [wedge.w, hipN]], (_x, z) => slopeN(z));
  k.floor("tile", [[x0, z1], [wedge.w, hipS], [wedge.w, wedge.s], [wedge.e, wedge.s], [wedge.e, hipS], [x1, z1], [small.x1, z1], [small.x1, small.z0], [small.x0, small.z0], [small.x0, z1]], (_x, z) => slopeS(z));
  k.caps([x0, slopeW(x0), z0], [wedge.w, slopeW(wedge.w), hipN]);
  k.caps([x1, slopeE(x1), z0], [wedge.e, slopeE(wedge.e), hipN]);
  k.caps([x0, slopeW(x0), z1], [wedge.w, slopeW(wedge.w), hipS]);
  k.caps([x1, slopeE(x1), z1], [wedge.e, slopeE(wedge.e), hipS]);

  // Stone sides and tops of the wedges.
  for (const [z, foot, plane] of [[wedge.n, hipN, slopeN], [wedge.s, hipS, slopeS]] as const) {
    const side: P2[] = [[z, 5.6], [z, wedge.top - 0.05], [foot, plane(foot) - 0.05], [foot, 5.6]];
    k.sheet("stone", facing.W(wedge.w), side);
    k.sheet("stone", facing.E(wedge.e), side);
    k.caps([wedge.w, wedge.top, z], [wedge.e, wedge.top, z]);
    for (const [face, x] of [[facing.W(wedge.w), wedge.w], [facing.E(wedge.e), wedge.e]] as const) {
      const [a, b]: [P2, P2] = [[z, wedge.top], [foot, plane(foot)]];
      k.rake(face, a, b, 0.12, 0.2);
      k.caps([x, b[1], foot], [x, a[1], z], 0.12);
    }
    // The tall face over the court: stone, a louvre in the middle and a strip of windows.
    const inward = z === wedge.n ? facing.S(z) : facing.N(z);
    const strip: Opening = { a: 632, w: 17, y0: 4.5, y1: 5.9, set: 0.12, cols: 14, rows: 1, trim: null };
    const grille: Opening = { a: 632, w: 8, y0: 6.7, y1: 8.4, clear: true, set: 0.2 };
    k.wall("stucco", inward, rect(wedge.w, wedge.e, 3.9, wedge.top - 0.1), [strip, grille]);
    louvres(k, inward, grille);
    k.block("fascia", inward, wedge.w, wedge.e, wedge.top - 0.28, wedge.top - 0.02, 0, 0.14);
  }
  // Clerestory along the two long sides of the court.
  for (const [x, face] of [[ridge.w, facing.E(ridge.w)], [ridge.e, facing.W(ridge.e)]] as const) {
    k.wall("stucco", face, rect(wedge.n, wedge.s, 3.9, ridge.y), [{ a: 310.5, w: 22, y0: 4.45, y1: 5.85, set: 0.12, cols: 18, rows: 1, trim: null }]);
    k.block("fascia", face, wedge.n, wedge.s, ridge.y - 0.25, ridge.y, 0, 0.12);
    k.caps([x, ridge.y, wedge.n], [x, ridge.y, wedge.s]);
  }
  // Eaves. The west porch and the links break the line.
  const top = slopeW(west);
  const drip = (line: P2[], at: number) => k.eave(line, ...k.kick(line, at, 0.5, over, 0.23, 0.7), over, { ends: true, band: 0.2 });
  drip([[west, porch.z0 - 0.35], [west, north], [617.2, north]], top);
  drip([[641.3, north], [east, north], [east, south], [link.east + 0.35, south]], top - 0.02);
  drip([[link.west - 0.35, south], [west, south], [west, porch.z1 + 0.35]], top);

  // Strips of low windows sunk in the outer slopes.
  for (const [list, plane, face, s] of [[channelsW, slopeW, facing.W, 1], [channelsE, slopeE, facing.E, -1]] as const)
    for (const c of list) {
      const [out, back] = s > 0 ? [c.x0, c.x1] : [c.x1, c.x0];
      const high = plane(back);
      k.floor("membrane", hole(c), 0.05);
      const count = Math.max(2, Math.round((c.z1 - c.z0) / 3.1));
      const step = (c.z1 - c.z0) / count;
      const windows = Array.from({ length: count }, (_, i): Opening => ({ a: c.z0 + step * (i + 0.5), w: count === 2 ? 0.95 : 0.85, y0: 1.12, y1: 1.72, set: 0.1, cols: 1, rows: 1, trim: null }));
      k.wall("stucco", face(back), rect(c.z0, c.z1, 0.05, high), windows);
      k.sheet("stucco", (s > 0 ? facing.E : facing.W)(out), rect(c.z0, c.z1, 0.05, plane(out)));
      const end: P2[] = [[out, 0.05], [back, 0.05], [back, high], [out, plane(out)]];
      k.sheet("stucco", facing.S(c.z0), end);
      k.sheet("stucco", facing.N(c.z1), end);
      const line: P2[] = [[back, c.z1], [back, c.z0]];
      k.eave(s > 0 ? line : line.reverse(), high, 0.5, 0.22, { band: 0.16 });
      if (k.fine) k.block("lime", face(back), c.z0, c.z1, 1.0, 1.08, 0, 0.05);
    }
}

/** Level blades across a dark opening. */
function louvres(k: Kit, face: Face, o: Opening) {
  const [l, r] = [o.a - o.w / 2, o.a + o.w / 2];
  k.sheet("mouth", face, rect(l, r, o.y0, o.y1), [], k.fine ? -0.18 : 0.02);
  if (!k.fine) return;
  for (let y = o.y0 + 0.05; y < o.y1; y += 0.2) k.quad("louvre", face.at(l, y, -0.02), face.at(r, y, -0.02), face.at(r, y + 0.15, -0.15), face.at(l, y + 0.15, -0.15), face.out);
}

/** The two sunken decks and the low slopes that lead down to them. */
function inner(k: Kit) {
  const { x0, x1, z0, z1, deck } = court;
  const [hi, lo] = [4.08, 2.43];
  const [a0, a1, b0, b1] = [ridge.w, ridge.e, wedge.n, wedge.s];
  k.tiles([[a0, hi, b0], [x0, lo, z0], [x0, lo, z1], [a0, hi, b1]]);
  k.tiles([[a1, hi, b0], [x1, lo, z0], [x1, lo, z1], [a1, hi, b1]]);
  k.tiles([[a0, hi, b0], [a1, hi, b0], [x1, lo, z0], [x0, lo, z0]]);
  k.tiles([[a0, hi, b1], [a1, hi, b1], [x1, lo, z1], [x0, lo, z1]]);
  for (const [p, q] of [[[a0, hi, b0], [x0, lo, z0]], [[a1, hi, b0], [x1, lo, z0]], [[a0, hi, b1], [x0, lo, z1]], [[a1, hi, b1], [x1, lo, z1]]] as [P3, P3][]) if (k.fine) k.bar("copper", p, q, 0.3, 0.03, false);
  k.floor("ballast", rect(x0, x1, z0, z1), deck);
  const panes = (from: number, to: number) => Array.from({ length: Math.floor((to - from) / 2.4) }, (_, i): Opening => ({ a: from + ((to - from) * (i + 0.5)) / Math.floor((to - from) / 2.4), w: 1.1, y0: 0.75, y1: 1.85, set: 0.12, cols: 2, rows: 1, trim: null }));
  // The eaves hang over the deck, so the walls stand back a little.
  const s = 0.35;
  k.wall("stucco", facing.E(x0 - s), rect(z0 - s, z1 + s, deck, lo + 0.1), panes(z0, z1));
  k.wall("stucco", facing.W(x1 + s), rect(z0 - s, z1 + s, deck, lo + 0.1), panes(z0, z1));
  k.wall("stucco", facing.S(z0 - s), rect(x0 - s, x1 + s, deck, lo + 0.1), panes(x0, x1));
  k.wall("stucco", facing.N(z1 + s), rect(x0 - s, x1 + s, deck, lo + 0.1), panes(x0, x1));
  k.floor("ballast", rect(x0 - s, x1 + s, z0 - s, z1 + s), deck - 0.01);
  // Counterclockwise from above, because the eaves face inward here.
  k.eave([[x0 - s, z0 - s], [x0 - s, z1 + s], [x1 + s, z1 + s], [x1 + s, z0 - s]], lo + 0.4 * s, 0.4, s, { closed: true, band: 0.16 });
  if (k.fine)
    for (const [x, z] of [[629, 305], [633.4, 306.3], [630.5, 310], [635, 311.6], [628.7, 314.2], [632.2, 316]] as const) {
      k.turn("plant", x, z, [[0.12, deck], [0.12, deck + 0.5], [0.2, deck + 0.52], [0.2, deck + 0.62], [0, deck + 0.7]], 10);
    }
  k.box("plant", 631, 633, deck, deck + 0.9, 311.8, 313.2);

  // The second, smaller well by the link.
  const w = small;
  k.floor("ballast", rect(w.x0, w.x1, w.z0, w.z1), w.deck);
  const valley = (y: number) => 330.21 + (5.17 - y) / 0.5019;
  k.tiles([[622.8, 4.48, valley(4.48)], [w.x0, 2.46, valley(2.46)], [w.x0, 2.46, 343.95], [622.8, 4.48, 343.95]]);
  k.tiles([[641.2, 4.55, valley(4.55)], [w.x1, 2.28, valley(2.28)], [w.x1, 2.28, 343.95], [641.2, 4.55, 343.95]]);
  k.sheet("stucco", facing.S(w.z0), rect(w.x0, w.x1, w.deck, 2.36));
  for (const [face, top] of [[facing.E(w.x0), 2.44], [facing.W(w.x1), 2.26]] as const) k.wall("stucco", face, rect(w.z0, w.z1, w.deck, top), [{ a: 338.6, w: 2.2, y0: 0.7, y1: 1.7, set: 0.12, cols: 3, rows: 1, trim: null }]);
}

function walls(k: Kit) {
  const top = 0.12;
  // Upper floor, hung out over the lower one on a concrete band.
  k.wall("stone", facing.W(west), rect(north, porch.z0, band.top, top), wing.westUpper);
  k.wall("stone", facing.W(west), rect(porch.z1, south, band.top, top), wing.westWide);
  k.wall("stone", facing.N(north), rect(west, 621.4, band.top, top));
  k.wall("stone", facing.N(north), rect(638, east, band.top, top));
  k.wall("stone", facing.E(east), rect(north, south, band.top, top), wing.eastUpper);
  k.wall("stone", facing.S(south), rect(west, link.west, band.top, top));
  k.wall("stone", facing.S(south), rect(link.east, east, band.top, top));
  // Splayed concrete sills below the windows run down to the band.
  const sills = (face: Face, list: Opening[]) => {
    for (const { a, w, y0 } of list) {
      if (!k.fine) continue;
      const p = face.at;
      const [l, r] = [a - w / 2, a + w / 2];
      const foot = band.top;
      k.quad("cast", p(l, y0 + 0.02, -0.4), p(r, y0 + 0.02, -0.4), p(r, foot, 0.05), p(l, foot, 0.05), face.out);
      k.tri("cast", p(l, y0 + 0.02, -0.4), p(l, foot, 0.05), p(l, foot, -0.4));
      k.tri("cast", p(r, y0 + 0.02, -0.4), p(r, foot, -0.4), p(r, foot, 0.05));
    }
  };
  sills(facing.W(west), [...wing.westUpper, ...wing.westWide]);
  sills(facing.E(east), wing.eastUpper);
  const ledge: P2[] = [[0, band.foot], [0.06, band.foot], [0.06, band.top - 0.02], [0, band.top]];
  k.run("concrete", [[west, porch.z0], [west, north], [621.4, north]], ledge);
  k.run("concrete", [[638, north], [east, north], [east, south], [link.east, south]], ledge);
  k.run("concrete", [[link.west, south], [west, south], [west, porch.z1]], ledge);
  // Sloped underside.
  const under = (a: P3, b: P3, c: P3, d: P3) => k.quad("cast", a, b, c, d, [0, -1, 0]);
  const f = band.foot;
  under([west - 0.06, f, north - 0.06], [west - 0.06, f, south + 0.06], [lowWest, soffit, lowSouth], [lowWest, soffit, lowNorth]);
  under([east + 0.06, f, north - 0.06], [east + 0.06, f, south + 0.06], [lowEast, soffit, lowSouth], [lowEast, soffit, lowNorth]);
  under([west - 0.06, f, north - 0.06], [east + 0.06, f, north - 0.06], [lowEast, soffit, lowNorth], [lowWest, soffit, lowNorth]);
  under([west - 0.06, f, south + 0.06], [east + 0.06, f, south + 0.06], [lowEast, soffit, lowSouth], [lowWest, soffit, lowSouth]);

  // Lower floors.
  const foot = -10.4;
  k.wall("stone", facing.W(lowWest), rect(lowNorth, 294.7, foot, soffit), wing.westLower.slice(0, 3));
  k.wall("stone", facing.W(lowWest), rect(294.7, 300.7, foot, soffit), wing.westDoors);
  k.wall("stone", facing.W(lowWest), rect(300.7, lowSouth, foot, soffit), wing.westLower.slice(3));
  k.wall("stone", facing.N(lowNorth), rect(lowWest, lowEast, foot, soffit));
  k.wall("stone", facing.S(lowSouth), rect(lowWest, link.west, foot, soffit));
  k.wall("stone", facing.E(lowEast), rect(lowNorth, lowSouth, -6.95, soffit), wing.eastLower);
  k.wall("stone", facing.S(lowSouth), rect(link.east, lowEast, -13.6, soffit));
  k.wall("concrete", facing.E(lowEast), rect(lowNorth, lowSouth, -13.6, -7.05), wing.eastBase);
  k.wall("concrete", facing.N(lowNorth), rect(lowWest, lowEast, -13.6, foot));
  k.run("cast", [[lowEast, lowNorth], [lowEast, lowSouth]], [[0, -7.1], [0.06, -7.08], [0.06, -6.97], [0, -6.9]]);
  // Low slot sills.
  if (k.fine) for (const { a, w, y0 } of wing.westLower) k.block("cast", facing.W(lowWest), a - w / 2, a + w / 2, y0 - 0.08, y0, -0.28, 0.03, "b");

  // Copper downpipes: from the gutter, across the band and down to the ground.
  if (!k.fine) return;
  const pipe = (s: 1 | -1, z: number, ground: number) => {
    const [x, l] = s < 0 ? [west, lowWest] : [east, lowEast];
    k.rod("copper", [[x + s * 0.5, -0.05, z], [x + s * 0.42, -0.2, z], [x + s * 0.11, -0.5, z], [x + s * 0.11, band.foot, z], [l + s * 0.1, soffit - 0.05, z], [l + s * 0.1, ground, z]], 0.05, 8);
    for (let y = -1; y > band.foot; y -= 1.4) k.box("copper", x + s * 0.09 - 0.07, x + s * 0.09 + 0.07, y, y + 0.04, z - 0.07, z + 0.07);
    for (let y = soffit - 0.6; y > ground; y -= 1.4) k.box("copper", l + s * 0.08 - 0.07, l + s * 0.08 + 0.07, y, y + 0.04, z - 0.07, z + 0.07);
  };
  for (const z of [320.7, 334.2]) pipe(-1, z, -8.2);
  for (const z of [287.9, 297.6, 313.5, 326.6, 336.3]) pipe(1, z, -12.2);
}

/** The west canopy: the tiled slope runs on over a deep concrete frame on two piers. */
function westPorch(k: Kit) {
  const { x, z0, z1 } = porch;
  const edge = x - 0.4;
  k.floor("tile", [[edge, z0 - 0.25], [west - over + 0.02, z0 - 0.25], [west - over + 0.02, z1 + 0.25], [edge, z1 + 0.25]], (px) => slopeW(px));
  k.eave([[x, z1 + 0.1], [x, z0 - 0.1]], slopeW(x), 0.501, 0.4, { ends: true, band: 0.14 });
  const beam = -5.02;
  const pierX: P2 = [606.15, 607.55];
  for (const [face, s] of [[facing.N(z0), -1], [facing.S(z1), 1]] as const) {
    const openings: Opening[] = [{ a: 608.55, w: 0.62, y0: -3.35, y1: -1.62, set: 0.45, cols: 1, rows: 1, trim: null }];
    k.wall("stone", face, [[x, band.top], [west, band.top], [west, slopeW(west) - 0.1], [x, slopeW(x) - 0.1]], openings);
    k.rake(face, [edge, slopeW(edge)], [west, slopeW(west)], 0.2, 0.16);
    // Concrete frame: a beam with a sloped nose, and a pier.
    const outline: P2[] = [[x, band.top], [x, band.foot], [pierX[0], beam], [pierX[0], -10], [pierX[1], -10], [pierX[1], beam], [lowWest, beam], [lowWest, band.top]];
    k.slab("concrete", face, outline, -0.62, 0.05, [], true);
    if (k.fine) {
      const p = face.at;
      k.quad("cast", p(608.24, -3.33, -0.42), p(608.86, -3.33, -0.42), p(608.86, band.top, 0.06), p(608.24, band.top, 0.06), face.out);
    }
  }
  const front = facing.W(x);
  k.wall("stone", front, rect(z0, z1, band.top, slopeW(x) - 0.05));
  k.sheet("concrete", front, rect(z0 - 0.05, z1 + 0.05, band.foot, band.top), [], 0.05);
  k.quad("cast", [x - 0.05, band.foot, z0 - 0.05], [x - 0.05, band.foot, z1 + 0.05], [pierX[0], beam, z1 + 0.05], [pierX[0], beam, z0 - 0.05], [0, -1, 0]);
  // Edge beam and ceiling inside the frame.
  k.box("cast", pierX[0], pierX[0] + 0.35, beam - 0.12, beam + 0.2, z0, z1, "u");
  k.floor("cast", rect(pierX[0], lowWest, z0, z1), beam + 0.1, [], true);
  if (!k.fine) return;
  k.block("panels", front, 296.55, 297.95, band.foot + 0.1, band.foot + 0.34, 0.05, 0.08);
  k.rod("copper", [[x - 0.45, slopeW(x) - 0.25, z1 + 0.02], [x - 0.12, slopeW(x) - 0.55, z1 + 0.02], [x - 0.12, band.foot + 0.05, z1 + 0.02], [pierX[0] - 0.08, beam - 0.1, z1 + 0.02], [pierX[0] - 0.08, -8.35, z1 + 0.02]], 0.05, 8);
  // Door leaves in the glass wall: two pairs with pale steel frames.
  const doors = facing.W(lowWest);
  for (const a of [296.55, 298.85]) {
    for (const s of [-0.5, 0.5]) {
      const m = a + s * 0.98;
      k.slab("steel", doors, rect(m - 0.46, m + 0.46, floors.two + 0.02, -5.8), -0.09, -0.03, [rect(m - 0.34, m + 0.34, floors.two + 0.3, -7.05), rect(m - 0.34, m + 0.34, -6.93, -5.92)]);
      k.rod("steel", [doors.at(m - s * 0.72, -7.25, -0.03), doors.at(m - s * 0.72, -7.25, 0.05), doors.at(m - s * 0.72, -6.8, 0.05), doors.at(m - s * 0.72, -6.8, -0.03)], 0.013, 6);
    }
  }
  // Lights in the ceiling.
  for (const z of [295.6, 297.6, 299.6]) for (const px of [608, 610]) k.box("lamp", px - 0.1, px + 0.1, beam + 0.07, beam + 0.1, z - 0.1, z + 0.1);
}

/** The narrow link between the wing and the 2007 front. */
function links(k: Kit) {
  const valley = (y: number) => 330.21 + (5.17 - y) / 0.5019;
  const [w, e] = [link.west - 0.35, link.east + 0.35];
  const [rw, re] = [621.53, 642.08];
  k.floor("tile", [[w, south + 0.45], [rw, valley(link.top)], [rw, 343.95], [617.5, 343.95], [617.5, 350.24], [w, 350.24]], (x) => linkW(x));
  k.floor("tile", [[e, south + 0.45], [re, valley(link.top)], [re, 343.95], [646.34, 343.95], [646.34, 350.24], [e, 350.24]], (x) => linkE(x));
  k.floor("membrane", [[rw, valley(link.top)], [622.8, valley(4.48)], [622.8, 343.95], [rw, 343.95]], (x) => link.top + 0.12 * (x - rw));
  k.floor("membrane", [[re, valley(link.top)], [641.2, valley(4.55)], [641.2, 343.95], [re, 343.95]], (x) => link.top + 0.26 * (re - x));
  k.caps([rw, link.top, valley(link.top)], [rw, link.top, 343.9]);
  k.caps([re, link.top, valley(link.top)], [re, link.top, 343.9]);
  const drip = (line: P2[], at: number) => k.eave(line, ...k.kick(line, at, 0.66, 0.35, 0.2, 0.6), 0.35, { band: 0.2 });
  drip([[link.west, 350.24], [link.west, south]], linkW(link.west));
  drip([[link.east, south], [link.east, 350.24]], linkE(link.east));
  k.wall("front", facing.W(link.west), rect(lowSouth, 350.24, -9.4, 0.2), [...wing.linkWest, ...wing.northWest]);
  k.wall("front", facing.E(link.east), rect(lowSouth, 350.24, -13.6, 0.1), [...wing.linkEast, { a: 342, w: 3, y0: -12.35, y1: -9.8, set: 0.25, clear: true, trim: { mat: "lime", side: 0.25, head: 0.25, proud: 0.12, foot: 0 } }, { a: 348.1, w: 1.05, y0: -12.35, y1: -10.15, set: 0.2, clear: true, trim: { mat: "lime", side: 0.2, head: 0.2, proud: 0.1, foot: 0 } }]);
  // A roll-up door and a plain steel door to the service yard.
  const yard = facing.E(link.east);
  k.sheet("plant", yard, rect(340.5, 343.5, -12.35, -9.8), [], k.fine ? -0.2 : 0.02);
  k.sheet("frame", yard, rect(347.57, 348.63, -12.35, -10.15), [], k.fine ? -0.15 : 0.02);
  if (!k.fine) return;
  for (let y = -12.2; y < -9.85; y += 0.16) k.block("plant", yard, 340.5, 343.5, y, y + 0.02, -0.2, -0.17);
  k.block("steel", yard, 348.45, 348.52, -11.3, -11.18, -0.15, -0.08);
  wallLamp(k, yard, 346.9, -10.4);
  k.rod("copper", [[link.west - 0.4, -0.1, 340.2], [link.west - 0.09, -0.45, 340.2], [link.west - 0.09, -8.2, 340.2]], 0.05, 8);
  k.rod("copper", [[link.east + 0.4, -0.1, 340.2], [link.east + 0.09, -0.45, 340.2], [link.east + 0.09, -12.2, 340.2]], 0.05, 8);
}

/** The arched north-west porch under a lean-to roof that climbs the end of the main block. */
function archedPorch(k: Kit) {
  const { x, north: n, south: end, middle } = arch;
  const [edge, topZ] = [n - 0.3, 350.24];
  const roof = (z: number) => archRoof(z);
  k.tiles([[x - 0.14, roof(edge), edge], [link.west, roof(edge), edge], [link.west, roof(topZ), topZ], [x - 0.14, roof(topZ), topZ]]);
  const line: P2[] = [[x - 0.12, n], [link.west, n]];
  k.eave(line, ...k.kick(line, roof(n), 0.6636, 0.3, 0.2, 0.5), 0.3, { ends: true, band: 0.18 });
  const face = facing.W(x);
  const gable: P2[] = [[n, -9.4], [n, roof(n) - 0.05], [end, roof(end) - 0.05], [end, -9.4]];
  k.sheet("front", facing.S(end), rect(x, 608.2, -4.2, roof(end) - 0.05));
  // The arch springs from long limestone blocks that sit on two round columns and run back into the wall.
  const [r, spring, under] = [1.05, -5.08, -5.43];
  const [a0, a1] = [345, 350.24];
  const arc = (steps: number, from = 0): P2[] => Array.from({ length: steps + 1 }, (_, i) => [middle + Math.cos((Math.PI * i) / steps) * r, spring + from + Math.sin((Math.PI * i) / steps) * r]);
  const cut: P2[] = [[a0, floors.two], [a1, floors.two], [a1, under], [middle + r, under], ...arc(20), [middle - r, under], [a0, under]];
  k.sheet("front", face, gable, [cut]);
  k.rake(face, [n - 0.34, roof(n - 0.34)], [topZ, roof(topZ)], 0.13, 0.28);
  const deep = 0.55;
  // The ceiling follows the slope near the eave and is level beyond it.
  const lid = (z: number) => Math.min(-3.5, roof(z) - 0.14);
  const bend = 346.96 + (-3.5 + 2.5 + 0.14) / 0.6636;
  k.sheet("front", facing.E(x + deep), [[n, -9.4], [n, lid(n)], [bend, -3.5], [topZ, -3.5], [topZ, -9.4]], [cut]);
  k.frame("lime", face, arc(k.fine ? 24 : 8), [[0, -deep], [0, 0.03], [0.09, 0.05], [0.11, 0.09], [0.24, 0.09], [0.27, 0.13], [0.4, 0.13], [0.4, 0]]);
  for (const s of [-1, 1]) {
    const [near, far] = [middle + s * r, s < 0 ? 344.77 : 350.42];
    k.block("lime", face, near, far, under, spring - 0.09, -deep, 0.09, "");
    k.block("lime", face, near, far, spring - 0.09, spring, -deep, 0.14, "");
    const cz = middle + s * (r + 0.46);
    const y = floors.two;
    k.turn("lime", x + 0.24, cz, [[0.38, y], [0.38, y + 0.16], [0.36, y + 0.18], [0.355, y + 0.24], [0.31, y + 0.27], [0.295, y + 0.32], [0.265, under - 0.3], [0.3, under - 0.28], [0.3, under - 0.23], [0.265, under - 0.21], [0.265, under - 0.12], [0.33, under - 0.04], [0.33, under]], k.fine ? 24 : 6);
    k.sheet("front", facing[s < 0 ? "S" : "N"](s < 0 ? a0 : a1), rect(x, x + deep, y, under));
  }
  // North wall: a window and an open doorway.
  const side = facing.N(n);
  k.wall("front", side, rect(x, link.west, -9.4, roof(n) - 0.06), [
    { a: 612.45, w: 1.25, y0: -7.45, y1: -5.72, set: 0.2, cols: 4, rows: 4, trim: { mat: "lime", side: 0.22, head: 0.22, proud: 0.1 } },
    { a: 609.95, w: 1.55, y0: floors.two, y1: -5.66, set: 0.5, clear: true, trim: { mat: "lime", side: 0.24, head: 0.24, proud: 0.12, foot: 0 } },
  ]);
  k.sheet("front", facing.S(n + 0.5), rect(x, link.west, -9.4, lid(n + 0.5)), [rect(609.175, 610.725, floors.two, -5.66)]);
  k.quad("lime", [x, lid(n), n], [link.west, lid(n), n], [link.west, -3.5, bend], [x, -3.5, bend], [0, -1, 0]);
  k.floor("lime", rect(x, link.west, bend, topZ), -3.5, [], true);
  k.floor("paving", rect(x - 0.1, link.west, n, topZ), floors.two);
  // The wall of the main block closes the south side.
  k.sheet("front", facing.N(topZ - 0.02), rect(x, link.west, -9.4, -3.5));
  if (!k.fine) return;
  k.block("lime", facing.N(topZ - 0.02), x + deep, link.west, floors.two, floors.two + 0.42, 0, 0.05);
  k.rod("iron", [[x + 1.7, -3.5, middle], [x + 1.7, -4.25, middle]], 0.015, 5);
  k.turn("lamp", x + 1.7, middle, [[0.14, -4.75], [0.14, -4.32]], 8);
  k.turn("iron", x + 1.7, middle, [[0.16, -4.32], [0.16, -4.26], [0.03, -4.14], [0, -4.13]], 8);
  k.turn("iron", x + 1.7, middle, [[0, -4.82], [0.15, -4.79], [0.155, -4.75]], 8);
  const doors = facing.W(link.west);
  for (const a of [344.72, 347.95, 350]) wallLamp(k, doors, a, -6.2);
  for (const a of [346.03, 346.17, 349.4]) k.rod("steel", [doors.at(a, -7.25, -0.09), doors.at(a, -7.25, -0.01), doors.at(a, -6.8, -0.01), doors.at(a, -6.8, -0.09)], 0.013, 6);
}
