import type { Hole, Kit } from "./kit.ts";
import { chords, club, concourse, eastColumns, reach, shift, shoulder, spotAt, undercroft, upEast, upper, upperNorth, upperR, type Along, type P2, type P3 } from "./plan.ts";
import { tubes } from "./street.ts";
import { rim, WALL, wallY } from "./rim.ts";
import { sweep } from "./stands.ts";

// The club on the east stand. Roofs and plan are from the scan. The street side is read from the 2006 and 2007
// photographs, and the field side from the 2025 and 2026 ones.

/** Heights on the field side. */
const field = { chairs: 9.2, soffit: 13.1, front: 13.35, glass0: 15.45, glass1: 17.75, roof: 20.8, lip: 21.5, box0: 20.5, box1: 22.7, boxRoof: 25.7, boxLip: 26.4 };
/** Bands of pale stone on the street side. */
const band = [8.1, 13.7, 19.25, 24.4];
const base = -14;
const deckY = -11.2;

/** Street front, from the survey, south to north. */
const south: P2[] = [[437.4, 4.2], [438.6, -6.4], [442, -16.6], [443.7, -23], [445.1, -31], [445.7, -36], [446.2, -40.5], [447.2, -48.6]];
const north: P2[] = [[449.9, -82], [450.2, -87.4], [450.4, -94], [450.5, -103], [450.5, -111], [450.4, -120.6]];
/** Suites stand one storey higher between these two lines. */
const tall = { south: -36, north: -94 };

const add = (p: P2, q: P2, t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
/** The same line moved into the building. */
function inset(line: P2[], by: number): P2[] {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(line.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // The line runs north with the street on its right.
    return [p[0] + ((b[1] - a[1]) / l) * by, p[1] - ((b[0] - a[0]) / l) * by];
  });
}
const at3 = ([x, z]: P2, y: number): P3 => [x, y, z];

export function eastClub(kit: Kit) {
  fieldSide(kit);
  streetSide(kit);
  towers(kit);
  roofLights(kit);
  under(kit);
}

function fieldSide(kit: Kit) {
  const f = field;
  const [from, to] = [shoulder, upperNorth];
  const us = chords(from, to, 3.3, 4.5);
  const { front } = club;
  const lounge = club.start + club.rows * club.tread;
  // Lounge glass at the back of the club chairs, then the soffit out to the nose of the overhang.
  sweep(kit, "clubglass", us, [[lounge, f.chairs - 0.05], [lounge, f.soffit]]);
  for (let i = 1; i < us.length; i++) {
    const p = (u: Along, r: number, y: number) => at3(spotAt(u, reach(u, r)), y);
    const [a, b] = [us[i - 1], us[i]];
    kit.quad("siding", p(a, front, f.front), p(b, front, f.front), p(b, lounge + 0.1, f.soffit), p(a, lounge + 0.1, f.soffit));
  }
  sweep(kit, "siding", us, [[front, f.front], [front, f.glass0]]);
  sweep(kit, "clubglass", us, [[front + 0.1, f.glass0], [front + 0.1, f.glass1]]);
  sweep(kit, "siding", us, [[front, f.glass1], [front, f.lip]]);
  sweep(kit, "siding", us, [[front, f.glass0], [front + 0.12, f.glass0]]);
  mullions(kit, us, front + 0.06, f.glass0, f.glass1);
  mullions(kit, us, lounge - 0.04, f.chairs, f.soffit);
  // Suite level.
  const box = chords(upEast(tall.south), upEast(tall.north), 3.3, 4.5);
  sweep(kit, "clubglass", box, [[front + 0.02, f.box0], [front + 0.02, f.box1]]);
  sweep(kit, "siding", box, [[front - 0.03, f.box1], [front - 0.03, f.boxLip]]);
  sweep(kit, "siding", box, [[front - 0.06, f.box0 - 0.12], [front - 0.06, f.box0], [front + 0.05, f.box0]]);
  mullions(kit, box, front - 0.02, f.box0, f.box1);
  // Ends of the overhang and of the suites, clad in the same panels.
  for (const [u, side] of [[from, -1], [to, 1]] as const) {
    const [p, q] = [spotAt(u, reach(u, front)), spotAt(u, reach(u, front + 17))];
    const [a, b] = side < 0 ? [p, q] : [q, p];
    kit.wall("siding", a, b, side < 0 ? [f.front, 12.9] : [12.9, f.front], f.lip);
  }
  for (const [z, side] of [[tall.south, -1], [tall.north, 1]] as const) {
    const u = upEast(z);
    const [p, q]: [P2, P2] = [spotAt(u, reach(u, front)), [z === tall.south ? 445.6 : 450.2, z]];
    const [a, b] = side < 0 ? [p, q] : [q, p];
    const l = Math.abs(q[0] - p[0]);
    const near = (s: number) => (side < 0 ? s : l - s);
    kit.wall("siding", a, b, f.roof - 0.1, f.boxLip, [{ s: near(1.9), y0: f.box0 + 0.6, y1: f.box1, w: 3, deep: 0.1, fill: "clubglass", bars: [3, 1] }]);
  }
  roofs(kit, us, box);
}

function mullions(kit: Kit, us: readonly Along[], r: number, y0: number, y1: number) {
  for (let i = 1; i < us.length; i++) {
    const [p, q] = [spotAt(us[i - 1], reach(us[i - 1], r)), spotAt(us[i], reach(us[i], r))];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.max(1, Math.round(l / 1.6));
    for (let k = 0; k < n; k++) kit.bar("pale", at3(add(p, q, k / n), y0), at3(add(p, q, k / n), y1), 0.07, 0.07, 4, false);
    for (const y of [y0 + 0.04, y0 + (y1 - y0) * 0.38, y1 - 0.04]) kit.bar("pale", at3(p, y), at3(q, y), 0.06, 0.06, 4, false);
  }
}

function roofs(kit: Kit, us: readonly Along[], box: readonly Along[]) {
  const f = field;
  const { front } = club;
  const lip = (list: readonly Along[], r: number, y0: number, y1: number) => {
    // Inside of the parapet and its top.
    sweep(kit, "siding", list, [[r, y1], [r + 0.3, y1]]);
    sweep(kit, "siding", list, [[r + 0.3, y1], [r + 0.3, y0]]);
  };
  lip(us, front, f.roof, f.lip);
  lip(box, front - 0.03, f.boxRoof, f.boxLip);
  const edge = (list: readonly Along[]) => list.map((u): P2 => spotAt(u, reach(u, front + 0.2)));
  const [si, ni] = [inset(south, 5.2), inset(north, 4.4)];
  // One flat deck for the whole club, and one for the suites above it.
  kit.plate("deck", [...edge(us), [446, -129.4], ...ni.slice().reverse(), [443, -80], [441.6, -49], ...si.slice().reverse(), [430.8, 0], [420.5, 0.6]], f.roof);
  kit.plate("deck", [...edge(box), ...ni.slice(1, 3).reverse(), ni[0], [441, -80], [441, -49], ...si.slice(6).reverse(), [441.2, tall.south]], f.boxRoof);
  // Dark panels on the decks, plant behind a screen and the penthouse between the towers.
  for (const [x0, x1, z0, z1, y] of [[431, 441, -91, -76.5, f.boxRoof], [430.5, 439, -51.5, -38, f.boxRoof], [432, 443, -34, -22, f.roof], [431.5, 434.6, -125, -97, f.roof]] as const)
    kit.box("solar", (x0 + x1) / 2, (z0 + z1) / 2, y + 0.12, y + 0.2, x1 - x0, z1 - z0);
  kit.box("deck", 436.6, -64.4, f.boxRoof, 31.4, 3.8, 3.6, 0, "b");
  kit.box("siding", 430.5, -59.5, f.boxRoof, 28.3, 0.3, 7, 0, "b");
  kit.box("siding", 433, -58, f.boxRoof, 28.3, 6, 0.3, 0, "b");
  for (const z of [-71, -58.6]) {
    kit.box("pale", 435, z, f.boxRoof, f.boxRoof + 2.6, 3.4, 2.6, 0, "b");
    kit.bar("steel", [435, f.boxRoof + 2.6, z], [435, f.boxRoof + 3, z], 1.9, 1.9, 12);
  }
}

const tallWindow = (s: number, y: number): Hole => ({ s, y0: y + 0.75, y1: y + 4.05, w: 1.35, deep: 0.28, bars: [2, 3], sill: "trim", fill: "clubglass" });
const smallWindow = (s: number, y: number): Hole => ({ s, y0: y + 1.3, y1: y + 3.1, w: 1.25, deep: 0.28, bars: [2, 2], sill: "trim", fill: "clubglass" });

function streetSide(kit: Kit) {
  for (const line of [south, north]) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const mid = (a[1] + b[1]) / 2;
      const high = mid < tall.south && mid > tall.north;
      const top = high ? 3 : 2;
      const eave = high ? 24.6 : a[1] > -7 ? 18.5 : 20.2;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(l / 4.8));
      const holes: Hole[] = [];
      for (let k = 0; k < n; k++) {
        const s = ((k + 0.5) * l) / n;
        for (const d of [-0.95, 0.95]) {
          holes.push(tallWindow(s + d, band[0]));
          if (high) holes.push(smallWindow(s + d, band[1]), smallWindow(s + d, band[2]));
        }
      }
      const { at } = kit.wall("panels", a, b, band[0], eave, holes);
      for (let k = 0; k <= top; k++) if (band[k] < eave - 0.4) kit.slab("trim", at, 0, l, band[k] - 0.05, band[k] + 0.5, 0, 0.14);
      kit.slab("trim", at, 0, l, eave - 0.55, eave, 0, 0.18);
      for (let k = 0; k <= n; k++) kit.slab("trim", at, Math.max(0, (k * l) / n - 0.28), Math.min(l, (k * l) / n + 0.28), band[0] + 0.45, eave - 0.55, 0, 0.12);
      kit.quad("under", at(0, band[0] - 0.05, -9), at(l, band[0] - 0.05, -9), at(l, band[0] - 0.05), at(0, band[0] - 0.05));
      // Open steel frame below, on a cast plinth.
      const posts = n;
      for (let k = 0; k <= posts; k++) {
        const s = Math.min(l - 0.2, Math.max(0.2, (k * l) / posts));
        kit.bar("steel", at(s, base, -0.4), at(s, band[0], -0.4), 0.42, 0.5);
        kit.bar("steel", at(s, deckY, -7.4), at(s, band[0], -7.4), 0.42);
        if (k === posts) break;
        const s1 = Math.min(l - 0.2, ((k + 1) * l) / posts);
        const [y0, y1] = [3.9, band[0] - 0.35];
        if ((i + k) % 2) {
          kit.bar("steel", at(s, y0, -0.4), at((s + s1) / 2, y1, -0.4), 0.26);
          kit.bar("steel", at((s + s1) / 2, y1, -0.4), at(s1, y0, -0.4), 0.26);
        } else kit.bar("steel", at((s + s1) / 2, y0, -0.4), at((s + s1) / 2, y1, -0.4), 0.22);
      }
      for (const y of [3.75, band[0] - 0.3]) kit.bar("steel", at(0, y, -0.4), at(l, y, -0.4), 0.3, 0.45);
      kit.slab("trim", at, 0, l, base, -8.7, -0.35, 0);
      kit.slab("trim", at, 0, l, -8.7, -8.4, -0.45, 0.12);
    }
    // Tile falls to the street eave from a ridge inside.
    const out = inset(line, -0.55);
    const deep = line === south ? 5.2 : 4.4;
    const inn = inset(line, deep);
    for (let i = 1; i < line.length; i++) {
      const mid = (line[i - 1][1] + line[i][1]) / 2;
      const high = mid < tall.south && mid > tall.north;
      const eave = high ? 24.75 : line[i - 1][1] > -7 ? 18.7 : 20.35;
      const ridge = high ? 27.2 : line[i - 1][1] > -7 ? 22.8 : 23.1;
      kit.roof([at3(out[i - 1], eave - 0.25), at3(out[i], eave - 0.25), at3(inn[i], ridge), at3(inn[i - 1], ridge)]);
      kit.wall("siding", inn[i], inn[i - 1], high ? field.boxRoof : field.roof, ridge);
      // Closed ends where the roof changes height.
      for (const [j, k] of [[i - 1, 0], [i, 1]] as const) {
        const tri: P3[] = [at3(line[j], field.roof - 3), at3(inn[j], field.roof - 3), at3(inn[j], ridge - 0.2), at3(line[j], eave)];
        if (k) kit.sheet("panels", tri[0], tri[1], tri[2], tri[3]);
        else kit.sheet("panels", tri[3], tri[2], tri[1], tri[0]);
      }
    }
  }
}

/** A stone tower with a gable roof whose ridge runs along x, square to the street. The two sides may differ in height. */
function gableTower(kit: Kit, x0: number, x1: number, z0: number, z1: number, eaves: readonly [north: number, south: number], ridge: number, m: number, foot: number, holes: Hole[], over = 0.35) {
  const [e0, e1] = eaves;
  kit.wall("sandstone", [x1, z1], [x1, z0], foot, [e1, e0], holes);
  kit.wall("sandstone", [x0, z0], [x0, z1], 8, [e0, e1]);
  kit.wall("sandstone", [x0, z1], [x1, z1], foot, e1);
  kit.wall("sandstone", [x1, z0], [x0, z0], foot, e0);
  for (const [x, s] of [[x1, 1], [x0, -1]]) {
    const c: P3[] = [[x, e1, z1], [x, e0, z0], [x, ridge - 0.12, m]];
    if (s > 0) kit.tri("sandstone", c[0], c[1], c[2]);
    else kit.tri("sandstone", c[2], c[1], c[0]);
  }
  const [a, b] = [x0 - 0.3, x1 + 0.3];
  const [d0, d1] = [((ridge - e0) * over) / (m - z0), ((ridge - e1) * over) / (z1 - m)];
  kit.roof([[a, e1 - d1, z1 + over], [b, e1 - d1, z1 + over], [b, ridge, m], [a, ridge, m]]);
  kit.roof([[b, e0 - d0, z0 - over], [a, e0 - d0, z0 - over], [a, ridge, m], [b, ridge, m]]);
  kit.ridge([a, ridge, m], [b, ridge, m]);
}

/** Middle of the open bays that have a gate, from the 2006 photograph. */
const gateAt = [-28, -107];
/** Roundels with the buffalo: in the open bays, and on the portal. */
export const roundels: { x: number; y: number; z: number; r: number; both?: boolean }[] = [
  ...gateAt.map((z) => ({ x: 447.6, y: -0.4, z, r: 1.35, both: true })),
  ...[-55.5, -72.7].map((z) => ({ x: 451.14, y: 4.7, z, r: 0.95 })),
];

function towers(kit: Kit) {
  const slit = (s: number, y: number): Hole => ({ s, y0: y, y1: y + 1.9, w: 0.7, arch: true, deep: 0.25, fill: "clubglass", trim: "trim" });
  // The pair on each side of the middle bay.
  for (const [x1, z0, z1, e0, e1, m, pair] of [[449.6, -81.9, -69.8, 27.9, 30, -74.4, 2.4], [447.9, -58.4, -46.3, 30, 27.9, -53.8, 9.7]]) {
    const s = z1 - m;
    gableTower(kit, 440.8, x1, z0, z1, [e0, e1], 33, m, base, [slit(pair - 0.62, 22.4), slit(pair + 0.62, 22.4), { s, y0: 26.6, y1: 27.7, w: 0.5, deep: 0.3, fill: "dark" }], 0.25);
  }
  // Middle bay with balconies over a limestone portal.
  const [a, b]: [P2, P2] = [[449.1, -58.4], [449.3, -69.8]];
  const l = 11.4;
  const { at } = kit.wall("panels", a, b, 7.2, 28.4, [
    { s: l / 2, y0: 10.4, y1: 13.2, w: 2.2, deep: 0.3, bars: [3, 3], fill: "clubglass" },
    { s: l / 2, y0: 15.2, y1: 17.8, w: 1.7, deep: 0.3, bars: [2, 3], sill: "trim", fill: "clubglass" },
    { s: l / 2, y0: 20.1, y1: 23.2, w: 1.9, deep: 0.3, bars: [2, 3], fill: "clubglass" },
  ]);
  kit.wall("panels", [447.8, -58.4], a, 7.2, 28.4);
  for (const y of [13.7, 19.25, 24.4]) kit.slab("trim", at, 0, l, y - 0.05, y + 0.45, 0, 0.14);
  for (const s of [2.6, l - 2.6]) kit.slab("trim", at, s - 0.28, s + 0.28, 7.2, 28.2, 0, 0.12);
  kit.roof([[449.6, 28.2, -58.4], [449.8, 28.2, -69.8], [447.4, 29.75, -69.8], [447.4, 29.75, -58.4]]);
  kit.roof([[447.4, 29.75, -58.4], [447.4, 29.75, -69.8], [440.4, 29.45, -69.8], [440.4, 29.45, -58.4]]);
  // Glazed bridge to Champions. The scan gives its plan and top. Its sides and depth are a guess.
  for (const [p, q] of [[[443.2, -133], [443.2, -141.7]], [[438.6, -141.7], [438.6, -133]]] as [P2, P2][]) kit.wall("panels", p, q, 7.2, 10.8, [1.5, 4.35, 7.2].map((s): Hole => ({ s, y0: 8.2, y1: 10.2, w: 2.3, deep: 0.2, bars: [2, 1], fill: "clubglass" })));
  kit.plate("deck", [[438.4, -141.7], [443.4, -141.7], [443.4, -133], [438.4, -133]], 10.95, 10.75, "trim", [], true);
  kit.plate("trim", [[438.4, -141.7], [443.4, -141.7], [443.4, -133], [438.4, -133]], 7.3, 6.9, "trim", [], true);
  for (const [y, half, out] of [[9.8, 7.4, 2.4], [19.85, 4.8, 2.2]] as const) {
    const n = 14;
    const curve = (k: number, r: number): P2 => {
      const s = l / 2 - half + (2 * half * k) / n;
      const o = r * out * Math.sqrt(Math.max(0.12, 1 - ((s - l / 2) / half) ** 2 * 0.88));
      const [x, , z] = at(s, 0, o);
      return [x, z];
    };
    const ring = [...Array(n + 1).keys()].map((k) => curve(k, 1));
    const [e0, e1] = [at(l / 2 + half, 0, 0), at(l / 2 - half, 0, 0)];
    kit.plate("trim", [...ring, [e0[0], e0[2]], [e1[0], e1[2]]], y, y - 0.5, "trim", [], true);
    kit.rail("black", ring.map((p) => at3(p, y)), { high: 1.05, mids: 0, gap: 0.16, size: 0.03 });
  }
  // The portal stands 1.4 m proud, with a tall arched window set in rose stone.
  const foot = -12.6;
  const face = 451.1;
  const [p, q]: [P2, P2] = [[face, -52.3], [face, -75.9]];
  const w = 23.6;
  const portal = kit.wall("trim", p, q, foot, 7.2, [
    { s: w / 2, y0: -11.4, y1: 2.5, w: 10.8, deep: 0.35, fill: "sandstone" },
    ...[3.2, w - 3.2].flatMap((s): Hole[] => [{ s, y0: -9, y1: -6.6, w: 0.95, deep: 0.25, bars: [1, 3] }, { s, y0: -3.6, y1: -1.2, w: 0.95, deep: 0.25, bars: [1, 3] }]),
  ]);
  kit.wall("trim", [449, p[1]], p, foot, 7.2);
  kit.wall("trim", q, [449, q[1]], foot, 7.2);
  kit.slab("trim", portal.at, -0.3, w + 0.3, 6.6, 7.2, -1.8, 0.35);
  kit.quad("trim", portal.at(0, 7.2, 0.1), portal.at(w, 7.2, 0.1), portal.at(w, 7.2, -2.2), portal.at(0, 7.2, -2.2));
  // The window and the doors sit in front of the rose stone.
  const inner = (s: number, y: number, o = 0) => portal.at(s, y, -0.35 + o);
  const mid = w / 2, spring = -2.4, sill = -10.6, half = 1.5;
  const arch = (r: number, o: number) => [...Array(15).keys()].map((i): P3 => inner(mid + r * Math.cos((Math.PI * i) / 14), spring + r * Math.sin((Math.PI * i) / 14), o));
  const glassRim = [inner(mid - half, sill, 0.03), inner(mid + half, sill, 0.03), ...arch(half, 0.03)];
  for (let i = 2; i < glassRim.length; i++) kit.tri("clubglass", glassRim[0], glassRim[i - 1], glassRim[i]);
  const [ai, ao] = [arch(half, 0.16), arch(half + 0.5, 0.16)];
  for (let i = 1; i < ai.length; i++) kit.quad("trim", ai[i - 1], ao[i - 1], ao[i], ai[i]);
  for (const s of [-half - 0.5, half]) kit.slab("trim", inner, mid + s, mid + s + 0.5, sill - 0.8, spring, 0, 0.16);
  for (let k = 0; k <= 5; k++) {
    const s = -half + (k * 2 * half) / 5;
    kit.slab("frame", inner, mid + s - 0.035, mid + s + 0.035, sill, spring + Math.sqrt(Math.max(0, half * half - s * s)), 0.03, 0.1);
  }
  for (let y = sill + 0.9; y < spring + 0.2; y += 0.9) kit.slab("frame", inner, mid - half, mid + half, y - 0.035, y + 0.035, 0.03, 0.1);
  // Smooth rose bands down both sides of the recess, and a lower plinth.
  for (const s of [-5.4, 4.1]) kit.slab("panels", inner, mid + s, mid + s + 1.3, sill - 0.8, 2.5, 0, 0.05);

  // Pale arched gates in the open bays on both sides, each under a hanging roundel.
  for (const z of gateAt) {
    const x = 451.2, d = 1.1, h = 2.7;
    const { at: g } = kit.wall("trim", [x, z + h], [x, z - h], base, -7.2, [{ s: h, y0: base + 1, y1: -8.1, w: 2.6, arch: true, deep: 0.6, fill: "dark" }]);
    kit.box("trim", x - 0.88, z, base, -7.2, d - 0.66, 2 * h, 0, "b");
    kit.wall("trim", [x - 0.66, z + h], [x, z + h], base, -7.2);
    kit.wall("trim", [x, z - h], [x - 0.66, z - h], base, -7.2);
    kit.slab("trim", g, -0.12, 2 * h + 0.12, -7.45, -7.05, -d, 0.12, true);
    kit.bar("steel", [447.6, 3.7, z], [447.6, 1, z], 0.05);
  }

  // North tower.
  gableTower(kit, 436.2, 450.6, -132.7, -121.2, [26.6, 26.6], 29.3, -126.95, base, [
    { s: 5.9, y0: 10.2, y1: 13, w: 1.2, deep: 0.3, bars: [2, 3], fill: "clubglass" }, { s: 5.9, y0: 0, y1: 2.8, w: 1.2, deep: 0.3, bars: [2, 3], fill: "clubglass" },
  ]);
  // South tower: four corners and a slanting ridge read off the scan.
  const s = southTower;
  const walls: [P2, P2, number, number][] = [[s.a, s.d, 28.2, 27.2], [s.d, s.c, 27.2, 25.2], [s.c, s.b, 25.2, 25.2], [s.b, s.a, 25.2, 28.2]];
  for (const [m, n, y0, y1] of walls) {
    const length = Math.hypot(n[0] - m[0], n[1] - m[1]);
    const windows: Hole[] = m === s.d
      ? [{ s: length / 2, y0: 15.4, y1: 20.6, w: 1.7, deep: 0.35, bars: [2, 4], fill: "clubglass" }]
      : m === s.a ? [{ s: length / 2 + 1, y0: 15.8, y1: 19.6, w: 1.5, deep: 0.35, bars: [2, 3], fill: "clubglass" }] : [];
    kit.wall("sandstone", m, n, base, [y0, y1], windows);
  }
  const [P, Q] = s.ridge;
  kit.tri("sandstone", at3(s.d, 27.2), at3(s.c, 25.2), at3(P, 29.1));
  kit.tri("sandstone", at3(s.b, 25.2), at3(s.a, 28.2), at3(Q, 29.1));
  const over = (p: P2, y: number, by: number): P3 => {
    const m: P2 = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
    const l1 = Math.hypot(p[0] - m[0], p[1] - m[1]);
    return [p[0] + ((p[0] - m[0]) / l1) * by, y, p[1] + ((p[1] - m[1]) / l1) * by];
  };
  kit.roof([over(s.d, 27.1, 0.4), over(P, 29.3, 0.4), over(Q, 29.3, 0.4), over(s.a, 28.1, 0.4)]);
  kit.roof([over(s.c, 25, 0.4), over(s.b, 25, 0.4), over(Q, 29.3, 0.4), over(P, 29.3, 0.4)]);
  kit.ridge(over(P, 29.3, 0.4), over(Q, 29.3, 0.4));
  // Lower wing between the tower and the street front, with a tile roof that falls to the east.
  const wing: P2[] = [s.c, [433.7, 12.4], [438.4, 3.4], [436.9, 3]];
  kit.wall("sandstone", wing[0], wing[1], base, [21.4, 18], [{ s: 4, y0: 10.2, y1: 13.6, w: 1.3, deep: 0.3, bars: [2, 3], fill: "clubglass" }, { s: 4, y0: 1, y1: 4.4, w: 1.3, deep: 0.3, bars: [2, 3], fill: "clubglass" }]);
  kit.wall("sandstone", wing[1], wing[2], base, 18);
  kit.roof([[425.6, 21.9, 11.6], [434.3, 17.85, 12.9], [439.2, 17.85, 3.4], [430, 22.9, 0.8]]);
}

export const southTower = {
  a: [422.9, 0.2] as P2, b: [430, 0.6] as P2, c: [424.9, 11.3] as P2, d: [415.7, 6.3] as P2,
  ridge: [[420.6, 8], [424.2, 1.3]] as [P2, P2],
};

function roofLights(kit: Kit) {
  for (const [a, b] of [[[437.6, -123], [437.6, -99]], [[425.1, -6], [431.6, -30]]] as [P2, P2][]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.round(l / 6.5);
    // Toward the field.
    const [fx, fz] = [-Math.abs((b[1] - a[1]) / l), ((b[0] - a[0]) / l) * Math.sign(a[1] - b[1]) * -1];
    for (let i = 0; i <= n; i++) {
      const [x, z] = add(a, b, i / n);
      kit.bar("steel", [x, 20.8, z], [x, 29.6, z], 0.36, 0.36, 8);
      kit.bar("steel", [x - fx * 1.7, 20.8, z - fz * 1.7], [x, 28.1, z], 0.16);
    }
    for (const y of [27.9, 29.6]) kit.bar("steel", [a[0], y, a[1]], [b[0], y, b[1]], 0.22);
    // From afar the lamps run together.
    const m = kit.far ? 4 : Math.round(l / 1.05);
    for (const y of [28.4, 29.4])
      for (let i = 0; i < m; i++) {
        const [x, z] = add(a, b, (i + 0.5) / m);
        if (kit.far) {
          const [p, q] = [add(a, b, i / m), add(a, b, (i + 1) / m)];
          kit.bar("lamp", [p[0], y, p[1]], [q[0], y, q[1]], 0.5);
          continue;
        }
        kit.bar("lamp", [x + fx * 0.12, y + 0.05, z + fz * 0.12], [x + fx * 0.62, y - 0.18, z + fz * 0.62], 0.62, 0.62, 8);
        kit.bar("frame", [x, y + 0.12, z], [x + fx * 0.14, y + 0.05, z + fz * 0.14], 0.4);
      }
  }
}

/** Floors and walls below the club: the concourse slab, its back wall, and the open undercroft toward the street. */
function under(kit: Kit) {
  const { y } = concourse;
  const us = chords(shoulder, upperNorth, 4, 6);
  const back = 86.6;
  const front = upperR(4);
  const soffit = (r: number) => upper.foot + ((r - upper.start) * upper.rise) / upper.tread - 0.42;
  const p = (u: Along, r: number, h: number): P3 => at3(spotAt(u, reach(u, r)), h);
  for (let i = 1; i < us.length; i++) {
    const [a, b] = [us[i - 1], us[i]];
    kit.quad("hallfloor", p(a, back, y), p(b, back, y), p(b, front - 0.4, y), p(a, front - 0.4, y));
    const last = upperR(upper.east);
    kit.quad("halltop", p(a, front, soffit(front)), p(b, front, soffit(front)), p(b, last, soffit(last)), p(a, last, soffit(last)));
    kit.quad("halltop", p(a, last, soffit(last)), p(b, last, soffit(last)), p(b, back, soffit(last)), p(a, back, soffit(last)));
    // Back wall of the concourse, and its other side toward the street.
    const top = 4.2;
    kit.quad("hall", p(b, back, y - 0.05), p(a, back, y - 0.05), p(a, back, top), p(b, back, top));
    kit.sheet("hallfloor", p(b, back - 0.07, y - 0.02), p(a, back - 0.07, y - 0.02), p(a, back - 0.07, y + 0.16), p(b, back - 0.07, y + 0.16));
    kit.sheet("hallfloor", p(a, back - 0.07, y + 0.16), p(b, back - 0.07, y + 0.16), p(b, back, y + 0.16), p(a, back, y + 0.16));
    kit.quad("shade", p(a, back + 0.3, deckY - 1), p(b, back + 0.3, deckY - 1), p(b, back + 0.3, 13), p(a, back + 0.3, 13));
    // Undercroft floors.
    kit.quad("under", p(a, back + 0.3, 3.7), p(a, back + 9, 3.7), p(b, back + 9, 3.7), p(b, back + 0.3, 3.7));
    kit.quad("floor", p(a, back + 9, 3.8), p(b, back + 9, 3.8), p(b, back + 0.3, 3.8), p(a, back + 0.3, 3.8));
    kit.quad("under", p(a, back + 9, 3.7), p(a, back + 9, 3.8), p(b, back + 9, 3.8), p(b, back + 9, 3.7));
  }
  kit.plate("floor", [[411.5, -3], ...us.map((u): P2 => spotAt(u, reach(u, back + 0.2))), [450, -128], ...north.slice().reverse(), [449.6, -58], ...south.slice().reverse(), [431, 12], [414, 7.6]], wallY.ground - 0.02);
  for (const u of eastColumns) {
    kit.bar("halltop", p(u, front - 0.3, soffit(front) - 0.6), p(u, 84.4, soffit(84.4) - 0.4), 0.5, 0.75);
    tubes(kit, p, u + 3.3 < upperNorth - 1 ? u + 3.3 : u - 3.3, soffit);
    for (const r of [68.6, 76.4]) kit.bar("halltop", p(u, r, y), p(u, r, soffit(r) - 0.4), 0.6);
    kit.bar("steel", p(u, back + 8, wallY.ground - 0.1), p(u, back + 8, 13), 0.4);
  }
  // Wall behind the first rows, open at the portals.
  const gaps = [79.5, upEast(-50.5), upEast(-67.8), upEast(-85), upEast(-102.3), upEast(-119.7)];
  let u: Along = shoulder;
  const run = (a: Along, b: Along, y0: number) => {
    const list = chords(a, b, 3.4, 6);
    for (let i = 1; i < list.length; i++) {
      const [m, n] = [list[i - 1], list[i]];
      kit.wall("hall", spotAt(m, reach(m, front + 0.34)), spotAt(n, reach(n, front + 0.34)), y0, soffit(front + 0.34) + 0.1);
      if (y0 > y) continue;
      const s = front + 0.41;
      kit.sheet("hallfloor", p(m, s, y - 0.02), p(n, s, y - 0.02), p(n, s, y + 0.16), p(m, s, y + 0.16));
      kit.sheet("hallfloor", p(m, s, y + 0.16), p(n, s, y + 0.16), p(n, s - 0.07, y + 0.16), p(m, s - 0.07, y + 0.16));
    }
  };
  for (const g of gaps) {
    const w = g < 90 ? 1.08 : 1.25;
    run(u, g - w, y - 0.05);
    run(g - w, g + w, -5.05);
    u = g + w;
  }
  run(u, upperNorth, y - 0.05);
  const high = soffit(upperR(upper.east));
  kit.sheet("hall", p(upperNorth - 0.05, front, y - 0.05), p(upperNorth - 0.05, back, y - 0.05), p(upperNorth - 0.05, back, high), p(upperNorth - 0.05, front, soffit(front)));
  kit.bar("hall", p(upperNorth - 0.15, front + 0.4, y - 0.05), p(upperNorth - 0.15, front + 0.4, soffit(front + 0.4)), 0.35);
  kit.bar("hall", p(upperNorth - 0.15, back - 0.1, y - 0.05), p(upperNorth - 0.15, back - 0.1, 4), 0.35);
  // Its foot down to the lawn. From there one looks up through the floor.
  kit.sheet("precast", p(upperNorth - 0.05, 85, -13), p(upperNorth - 0.05, back + 0.3, -13), p(upperNorth - 0.05, back + 0.3, y), p(upperNorth - 0.05, 85, y));
  // Sandstone end wall beside the first tall section, seen from the plaza, with doors at its foot.
  const [p0, p1] = [spotAt(shoulder, rim(shoulder)), spotAt(shoulder, 87)];
  // Nobody walks under the club: iron fences close both ends.
  kit.fence("black", p1, undercroft.south, () => wallY.ground);
  kit.fence("black", undercroft.north, undercroft.tower, () => -11.45);
  kit.wall("sandstone", p0, p1, wallY.foot, [2.4, 7.4], [
    { s: 5.6, y0: -2.6, y1: 2.2, w: 1.5, deep: 0.35, bars: [1, 6], sill: "precast" },
    { s: 5, y0: wallY.ground, y1: -5.5, w: 3.6, deep: 0.5, bars: [4, 1] },
  ]);
  kit.bar("precast", at3(p0, 2.45), at3(p1, 7.45), 0.5, 0.16);
  // Its other side above the rows, and the end of the concourse.
  kit.wall("precast", p1, p0, [3.9, -0.1], [7.4, 2.4]);
  const last = upperR(upper.east), inner = WALL - 0.62, end = (r: number) => spotAt(shift(shoulder, concourse.short, r), r);
  for (const [a, b, ra, rb] of [[end(back), end(last), last, last], [end(last), end(inner), last, inner], [end(inner), spotAt(shoulder, inner), inner, inner]] as const) kit.wall("hall", a, b, y - 0.05, [soffit(ra) + 0.02, soffit(rb) + 0.02]);
}
