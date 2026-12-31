import { Kit } from "./kit.ts";
import {
  aisleWidth, bankY, centre, chairs, chords, clear, club, clubAisles, concourse, corner, cornerEnd, crossWalk, dalStand, dalSteps, eastEnd, fan, fanSpot, fanY,
  fieldWall, firstRow, flightPlan, flights, highWest, lower, lowerAisles, lowerLimits, lowerR, lowerSections, lowerY, metresPer,
  overSuites, portal, portals, radiusAt, reach, shift, shoulder, southWalk, spotAt, suites, terrace, link, turfAt, upper, upperAisles, upperNorth,
  upperR, upperRows, upperSections, upperWest, upperY, wallTop, westEnd, westPaving, upWest, type Along, type P2, type P3,
} from "./plan.ts";
import { rim } from "./rim.ts";

type Profile = readonly (readonly [r: number, y: number])[];
type Reach = (u: Along, r: number) => number;

const p3 = (u: Along, s: number, y: number): P3 => {
  const [x, z] = spotAt(u, s);
  return [x, y, z];
};
/** Sweep a section along the bowl. It shows the side toward the sky and the field when it climbs outward. */
export function sweep(kit: Kit, mat: string, us: readonly Along[], profile: Profile, at: Reach = reach) {
  for (let i = 1; i < us.length; i++) {
    const [a, b] = [us[i - 1], us[i]];
    for (let j = 1; j < profile.length; j++) {
      const [r0, y0] = profile[j - 1];
      const [r1, y1] = profile[j];
      kit.quad(mat, p3(a, at(a, r1), y1), p3(b, at(b, r1), y1), p3(b, at(b, r0), y0), p3(a, at(a, r0), y0));
    }
  }
}
/** The cut end of a stand, down to a level base. `side` 1 shows it to larger `u`, -1 to smaller. */
export function cheek(kit: Kit, mat: string, u: Along, profile: Profile, base: number | ((s: number) => number), side: 1 | -1, at: Reach = reach) {
  const foot = (s: number) => (typeof base === "number" ? base : base(s));
  for (let j = 1; j < profile.length; j++) {
    const [r0, y0] = profile[j - 1];
    const [r1, y1] = profile[j];
    const [s0, s1] = [at(u, r0), at(u, r1)];
    if (Math.abs(s1 - s0) < 1e-6) continue;
    const c = [p3(u, s0, foot(s0)), p3(u, s1, foot(s1)), p3(u, s1, y1), p3(u, s0, y0)] as const;
    if (side < 0) kit.quad(mat, c[0], c[1], c[2], c[3]);
    else kit.quad(mat, c[3], c[2], c[1], c[0]);
  }
}
/** The concrete of one row: worn and stained under the benches, clean on the aisles. */
function rowFloor(kit: Kit, gold: boolean, us: readonly Along[], profile: Profile, aisles: readonly Along[], at: Reach = reach) {
  const [from, to] = [us[0], us.at(-1)!];
  const run = (mat: string, a: Along, b: Along) => {
    if (b - a > 1e-4) sweep(kit, mat, [a, ...us.filter((u) => u > a + 0.02 && u < b - 0.02), b], profile, at);
  };
  let last = from;
  for (const [a, b] of clear(from, to, profile[0][0], aisles, aisleWidth / 2)) {
    run("concrete", last, a);
    run(gold ? "stained" : "worn", a, b);
    last = b;
  }
  run("concrete", last, to);
}
/** One plank on brackets along a row. */
function bench(kit: Kit, mat: string, us: readonly Along[], r: number, y: number, at: Reach = reach) {
  const [a, b, t, d] = [r + 0.33, r + 0.63, y + 0.44, 0.045];
  sweep(kit, mat, us, [[a, t - d], [a, t], [b, t]], at);
  sweep(kit, mat, us, [[b, t], [b, t - d]], at);
  // The end caps.
  cheek(kit, mat, us[0], [[a, t], [b, t]], t - d, -1, at);
  cheek(kit, mat, us.at(-1)!, [[a, t], [b, t]], t - d, 1, at);
  const m = r + 0.48;
  const length = Math.abs(us.at(-1)! - us[0]) * metresPer((us[0] + us.at(-1)!) / 2, r);
  const n = Math.max(1, Math.round(length / 1.9));
  for (let i = 0; i < n; i++) {
    const u = us[0] + ((us.at(-1)! - us[0]) * (i + 0.5)) / n;
    const s = at(u, m);
    const c = [p3(u, s - 0.09, y), p3(u, s + 0.05, y), p3(u, s + 0.13, t - d), p3(u, s - 0.13, t - d)] as const;
    kit.sheet("steel", c[0], c[1], c[2], c[3]);
  }
}

/** Half steps that turn an aisle into a stair, one block on every row. */
function aisle(kit: Kit, u: Along, rows: readonly number[], R: (i: number) => number, Y: (i: number) => number, at: Reach = reach) {
  for (const i of rows) {
    const r = R(i + 1) - 0.3;
    const y = Y(i);
    const h = (Y(i + 1) - y) / 2;
    if (!(h > 0.02)) continue;
    const us = [shift(u, -aisleWidth / 2, r), shift(u, aisleWidth / 2, r)];
    if (at(u, r) <= lowerNear(u, at) + 0.02) continue;
    sweep(kit, "step", us, [[r, y], [r, y + h], [R(i + 1), y + h]], at);
    cheek(kit, "step", us[0], [[r, y + h], [R(i + 1), y + h]], y, -1, at);
    cheek(kit, "step", us[1], [[r, y + h], [R(i + 1), y + h]], y, 1, at);
  }
}
const lowerNear = (u: Along, at: Reach) => (at === reach ? -Infinity : lowerLimits(u, true)[0]);
/** The rows of the lower tier stop at the field wall and at the suites. */
export const cut: Reach = (u, r) => {
  const [near, far] = lowerLimits(u, true);
  return Math.min(far, Math.max(near, reach(u, r)));
};

export function lowerTier(kit: Kit) {
  const { rows } = lower;
  for (const { from, to, gold } of lowerSections) {
    const us = chords(from, to, 3.3, 3);
    for (let i = lower.first; i < rows; i++) {
      const own = i < 0 ? us.filter((u) => Math.abs(u) >= 90 - 1e-6) : us;
      if (own.length < 2) continue;
      const [r0, r1, y] = [lowerR(i), lowerR(i + 1), lowerY(i)];
      const below = i === lower.first ? fieldWall.walk : i === 0 ? null : lowerY(i - 1);
      if (below !== null) rowFloor(kit, gold, own, [[r0, below], [r0, y]], lowerAisles, cut);
      else {
        // The first row round the south end stands on the level walk. On the straights it follows the rows in front.
        const turn = own.filter((u) => Math.abs(u) <= 90 + 1e-6);
        const straight = own.filter((u) => Math.abs(u) >= 90 - 1e-6);
        if (turn.length > 1) rowFloor(kit, gold, turn, [[r0, -20.6], [r0, y]], lowerAisles, cut);
        if (straight.length > 1) rowFloor(kit, gold, straight, [[r0, lowerY(-1)], [r0, y]], lowerAisles, cut);
      }
      rowFloor(kit, gold, own, [[r0, y], [r1, y]], lowerAisles, cut);
      for (const [a, b] of clear(own[0], own.at(-1)!, r0, lowerAisles, aisleWidth / 2 + 0.05)) {
        const span = [a, ...own.filter((u) => u > a + 0.02 && u < b - 0.02), b];
        // Leave out the stretches where the row runs into the field wall or under the suites.
        let part: Along[] = [];
        const finish = () => {
          if (part.length > 1) bench(kit, gold ? "gold" : "silver", part, r0, y);
          part = [];
        };
        for (const u of span) {
          const [near, far] = lowerLimits(u);
          const s = reach(u, r0);
          if (s > near - 0.12 && s + 0.66 < far + 0.05) part.push(u);
          else finish();
        }
        finish();
      }
    }
  }
  for (const u of lowerAisles) {
    const rowsHere = [...Array(rows - firstRow(u)).keys()].map((k) => k + firstRow(u)).filter((i) => {
      const [near, far] = lowerLimits(u);
      return reach(u, lowerR(i)) > near && reach(u, lowerR(i + 1)) < far;
    });
    aisle(kit, u, rowsHere, lowerR, (i) => (i >= rows ? (highWest(u) ? lowerY(rows) : crossWalk.y) : lowerY(i)), cut);
    // A yellow edge line on the first and last step, and a rail up the middle of every other stretch.
  }
  ends(kit);
  walks(kit);
}

/** The cut ends of the lower tier. */
function ends(kit: Kit) {
  const steps = (from: number, to: number): [number, number][] =>
    [...Array(to - from).keys()].flatMap((k): [number, number][] => [[lowerR(from + k), lowerY(from + k)], [lowerR(from + k + 1), lowerY(from + k)]]);
  const lip = (list: [number, number][]) => list.map(([r, y]): [number, number] => [r, y + 0.3]);
  const wall = (u: Along, side: 1 | -1, back: [number, number][]) => {
    // A low wall with a level top runs up the end of the rows.
    const outline = [...lip(steps(lower.first, lower.rows)), ...back];
    const inner = shift(u, -side * 0.25, 50);
    cheek(kit, "concrete", u, outline, -21, side, cut);
    cheek(kit, "concrete", inner, outline, -21, side > 0 ? -1 : 1, cut);
    for (let j = 1; j < outline.length; j++) {
      const [[r0, y0], [r1, y1]] = [outline[j - 1], outline[j]];
      const us = side > 0 ? [inner, u] : [u, inner];
      sweep(kit, "concrete", us, [[r0, y0], [r1, y1]], cut);
    }
  };
  wall(westEnd, -1, [[lowerR(lower.rows), westPaving + 0.3], [66, westPaving + 0.3]]);
  wall(eastEnd, 1, [[crossWalk.r0, crossWalk.y + 0.3]]);
}

/** Field wall, the walks at the foot of the rows and the walk between the tiers. */
function walks(kit: Kit) {
  const { s, walk, back } = fieldWall;
  const plain: Reach = (_u, r) => r;
  for (const [from, to] of [[westEnd + 18, -90], [90, eastEnd]] as const) {
    const us = chords(from, to, 3, 6);
    for (let i = 1; i < us.length; i++) {
      const [a, b] = [us[i - 1], us[i]], [ya, yb] = [wallTop(a), wallTop(b)];
      kit.quad("wallpaint", p3(a, s, ya), p3(b, s, yb), p3(b, s, -20.7), p3(a, s, -20.7));
      kit.quad("wallpaint", p3(a, s + 0.16, ya), p3(b, s + 0.16, yb), p3(b, s, yb), p3(a, s, ya));
      kit.quad("wallpaint", p3(a, s + 0.16, walk), p3(b, s + 0.16, walk), p3(b, s + 0.16, yb), p3(a, s + 0.16, ya));
    }
    sweep(kit, "concrete", us, [[s + 0.16, walk], [back, walk]], plain);
    kit.rail("gold", us.map((u) => p3(u, s + 0.08, wallTop(u))), { high: 0.45, mids: 0, gap: 3 });
    const far = from === 90 ? to : from;
    cheek(kit, "wallpaint", far, [[s, wallTop(far)], [s + 0.16, wallTop(far)]], -20.7, far === from ? -1 : 1, plain);
  }
  // South end: the walk in front of the first row stands on a black wall, with stairs to the field at both ends.
  const { half, wall, y } = southWalk;
  const us = chords(-half, half);
  sweep(kit, "wallpaint", us, [[wall, -20.7], [wall, y + 0.12], [wall + 0.2, y + 0.12]]);
  sweep(kit, "wallpaint", us, [[wall + 0.2, y + 0.12], [wall + 0.2, y]]);
  sweep(kit, "concrete", us, [[wall + 0.2, y], [lower.start, y]]);
  kit.rail("black", us.map((u) => p3(u, wall + 0.1, y + 0.12)), { high: 0.95, mids: 1, gap: 2.2 });
  for (const side of [-1, 1] as const) cornerRows(kit, side);

  // The walk between the tiers, with a low wall behind the last row.
  const { r0, r1 } = crossWalk;
  const cross = chords(-90, eastEnd, 3.3, 3);
  sweep(kit, "concrete", cross, [[r0, lowerY(lower.rows - 1)], [r0, crossWalk.y], [r1, crossWalk.y]]);
  for (const [a, b] of clear(-90 + 0.5, eastEnd - 0.4, r0, lowerAisles, aisleWidth / 2 + 0.1)) {
    const run = [a, ...cross.filter((u) => u > a + 0.02 && u < b - 0.02), b];
    const [t, d] = [crossWalk.y + 0.86, 0.14];
    sweep(kit, "goldwall", run, [[r0 + 0.02, crossWalk.y - 0.2], [r0 + 0.02, t], [r0 + 0.02 + d, t]]);
    sweep(kit, "goldwall", run, [[r0 + 0.02 + d, t], [r0 + 0.02 + d, crossWalk.y]]);
    cheek(kit, "goldwall", a, [[r0 + 0.02, t], [r0 + 0.02 + d, t]], crossWalk.y - 0.2, -1);
    cheek(kit, "goldwall", b, [[r0 + 0.02, t], [r0 + 0.02 + d, t]], crossWalk.y - 0.2, 1);
  }
  // North end of that walk: a wall down to the ground between the stand and Champions.
  // West side, from the end of the upper tier to the suites, and north of them: level paving to Balch's wall.
  const south = chords(-90 - 10.4, -90, 3, 3);
  sweep(kit, "concrete", south, [[r0, lowerY(lower.rows - 1)], [r0, crossWalk.y], [62.9, crossWalk.y]]);
  const north = chords(westEnd, upWest(suites.north), 3, 4);
  const past = lowerR(lower.rows);
  const y1 = lowerY(lower.rows);
  sweep(kit, "concrete", north, [[past, lowerY(lower.rows - 1)], [past, y1], [past + 0.66, y1], [past + 0.66, westPaving]]);
}

/** The front rows past the turn, their black end wall, and the stair by the field wall down to the turf. */
export function cornerRows(kit: Kit, side: 1 | -1) {
  const { row, landing, foot, s0, s1, steps } = corner;
  const p = (s: number, y: number, z: number): P3 => [centre.x + side * s, y, z];
  const from = centre.z;
  for (let i = row; i < 0; i++) {
    const [a, b, y] = [i === row ? s0 : lowerR(i), lowerR(i + 1), lowerY(i)];
    const [za, zb] = i === row ? [landing, landing] : a < southWalk.wall - 0.01 ? [corner.end, corner.end] : [cornerEnd(a), cornerEnd(b)];
    kit.sheet("concrete", p(a, y, from), p(a, y, za), p(b, y, zb), p(b, y, from));
    if (i > row) kit.sheet("concrete", p(a, lowerY(i - 1), from), p(a, lowerY(i - 1), Math.max(za, i === row + 1 ? landing : za)), p(a, y, za), p(a, y, from));
    kit.sheet("wallpaint", p(a, -20.6, za), p(b, -20.6, zb), p(b, y, zb), p(a, y, za));
    if (i === row) continue;
    const end = Math.min(za, zb) - 0.35;
    kit.box("gold", centre.x + side * (a + 0.48), (from + end) / 2, y + 0.395, y + 0.44, 0.3, end - from);
    for (let z = from + 0.9; z < end; z += 1.9) kit.sheet("steel", p(a + 0.39, y, z), p(a + 0.53, y, z), p(a + 0.61, y + 0.395, z), p(a + 0.35, y + 0.395, z));
  }
  kit.sheet("wallpaint", p(s1, -20.6, corner.end), p(s1, -20.6, landing), p(s1, lowerY(row), landing), p(s1, lowerY(row), corner.end));
  const top = lowerY(row), base = turfAt(centre.x + s0) - 0.02;
  for (let k = 1; k < steps; k++) {
    const [z0, z1] = [landing + ((foot - landing) * (k - 1)) / (steps - 1), landing + ((foot - landing) * k) / (steps - 1)];
    const y = top + ((base - top) * k) / steps;
    kit.box("step", centre.x + (side * (s0 + s1)) / 2, (z0 + z1) / 2, base - 0.4, y, s1 - s0, z1 - z0, 0, "b");
  }
  // The field wall goes on beside the stair and comes down with it.
  const wall = [[from, wallTop(side * 90)], [landing, top + 0.25], [foot, base + 0.95]] as const;
  for (let i = 1; i < wall.length; i++) {
    const [[z0, y0], [z1, y1]] = [wall[i - 1], wall[i]];
    for (const s of [fieldWall.s, s0]) kit.sheet("wallpaint", p(s, -20.7, z0), p(s, -20.7, z1), p(s, y1, z1), p(s, y0, z0));
    kit.sheet("wallpaint", p(fieldWall.s, y0, z0), p(fieldWall.s, y1, z1), p(s0, y1, z1), p(s0, y0, z0));
  }
  kit.sheet("wallpaint", p(fieldWall.s, -20.7, foot), p(s0, -20.7, foot), p(s0, base + 0.95, foot), p(fieldWall.s, base + 0.95, foot));
  const { half, wall: edge, y: walk } = southWalk;
  const at = (s: number, y: number): P3 => p(s, y, cornerEnd(s) - 0.05);
  kit.rail("black", [p(s1, base, foot), p(s1, top, landing), p(s1, top, corner.end), p(edge - 0.05, lowerY(-5), corner.end)], { high: 0.98, mids: 1, gap: 1.3 });
  // The walk stands higher than the front rows. The first metre has a rail, and people step down behind it.
  kit.rail("black", [at(edge * Math.sin((half * Math.PI) / 180) + 0.2, walk), at(35.4, walk)], { high: 0.95, mids: 1, gap: 1.2 });
  cheek(kit, "wallpaint", side * half, [[edge, walk], [lower.start, walk]], -20.7, side);
}

export function upperTier(kit: Kit) {
  const { rows: cutRows, half, head } = portal;
  const heads = flights.map((f) => f.head);
  for (const { from, to, gold } of upperSections) {
    for (const [a0, b0] of from < shoulder && to > shoulder ? ([[from, shoulder], [shoulder, to]] as const) : ([[from, to]] as const)) {
      const us = chords(a0, b0);
      const rows = upperRows((a0 + b0) / 2);
      for (let i = 0; i < rows; i++) {
        const [r0, r1, y] = [upperR(i), upperR(i + 1), upperY(i)];
        const spans = i < cutRows ? clear(a0, b0, r0, portals, half) : ([[a0, b0]] as [Along, Along][]);
        for (const [a, b] of spans) {
          const run = [a, ...us.filter((u) => u > a + 0.02 && u < b - 0.02), b];
          rowFloor(kit, gold, run, i ? [[r0, upperY(i - 1)], [r0, y], [r1, y]] : [[r0, y], [r1, y]], upperAisles);
        }
        for (const [a, b] of spans.flatMap(([p, q]) => clear(p, q, r0, upperAisles, aisleWidth / 2 + 0.05))) {
          const run = [a, ...us.filter((u) => u > a + 0.02 && u < b - 0.02), b];
          if ((b - a) * metresPer(a, r0) > 0.5) bench(kit, gold ? "cream" : "white", run, r0, y);
        }
      }
    }
  }
  for (const u of upperAisles) {
    const n = upperRows(u);
    const near = portals.some((p) => Math.abs(p - u) * metresPer(u, 64) < half + aisleWidth / 2);
    aisle(kit, u, [...Array(n - (near ? cutRows : 0)).keys()].map((k) => k + (near ? cutRows : 0)), upperR, upperY);
    // A handrail in the middle of the stair, broken so that people can cross.
    for (let i = near ? cutRows : 1; i + 3 < n; i += 5)
      kit.rail("steel", [p3(u, reach(u, upperR(i) + 0.3), upperY(i)), p3(u, reach(u, upperR(i + 3) + 0.3), upperY(i + 3))], { high: 0.92, mids: 0, gap: 3, size: 0.045, sides: 5 });
  }
  // The front wall and its rail, open at the portals and at the head of each flight.
  const front = upper.start;
  const top = upper.foot + 0.12;
  for (const [a, b] of clear(upperWest, upperNorth, front, portals, half)) {
    const us = [a, ...chords(upperWest, upperNorth).filter((u) => u > a + 0.02 && u < b - 0.02), b];
    sweep(kit, "goldwall", us, [[front - 0.15, crossWalk.y - 0.1], [front - 0.15, top], [front + 0.05, top]]);
    sweep(kit, "goldwall", us, [[front + 0.05, top], [front + 0.05, upper.foot]]);
    for (const [p, q] of clear(a, b, front, heads, 0.75))
      kit.rail("steel", [p, ...chords(p, q).slice(1, -1), q].map((u) => p3(u, reach(u, front - 0.05), top)), { high: 0.95, mids: 2, gap: 2.2 });
  }
  for (const p of portals) {
    const [a, b] = [shift(p, -half, front), shift(p, half, front)];
    const back = upperR(cutRows);
    const steps = [...Array(cutRows).keys()].flatMap((i): [number, number][] => [[upperR(i), upperY(i)], [upperR(i + 1), upperY(i)]]);
    const side: Profile = [[front - 0.15, top], [front, top], ...steps, [back + 0.3, upperY(cutRows - 1)]];
    cheek(kit, "concrete", a, side, crossWalk.y - 0.1, 1);
    cheek(kit, "concrete", b, side, crossWalk.y - 0.1, -1);
    // Lintel under the row above.
    sweep(kit, "goldwall", [a, b], [[back, head], [back, upperY(cutRows) + 0.1], [back + 0.06, upperY(cutRows) + 0.1]]);
    kit.quad("concrete", p3(a, reach(a, back), head), p3(b, reach(b, back), head), p3(b, reach(b, back + 0.4), head), p3(a, reach(a, back + 0.4), head));
    const rail = (u: Along, r: number, y: number) => p3(u, reach(u, r), y);
    for (const [u, s] of [[a, -1], [b, 1]] as const) {
      const v = shift(u, 0.06 * s, front);
      kit.rail("steel", [rail(v, front, upperY(0)), rail(v, back, upperY(cutRows))], { high: 0.98, mids: 2, gap: 1.4 });
    }
    kit.rail("steel", [rail(a, back + 0.05, upperY(cutRows) + 0.05), rail(b, back + 0.05, upperY(cutRows) + 0.05)], { high: 0.98, mids: 2, gap: 1.3 });
    sweep(kit, "concrete", [a, b], [[front - 0.2, crossWalk.y], [back + 0.4, concourse.y]]);
  }
  for (const f of flights) flight(kit, f.foot, f.head);

  // Paving from the last row of the south end to the parapet of the street wall.
  const us = chords(upperWest, shoulder);
  const last = upperR(upper.south);
  const deck = upperY(upper.south - 1) + 0.3;
  for (let i = 1; i < us.length; i++) {
    const [a, b] = [us[i - 1], us[i]];
    kit.quad("concrete", p3(a, last, deck), p3(b, last, deck), p3(b, last, deck - 0.3), p3(a, last, deck - 0.3));
    kit.quad("concrete", p3(a, rim(a) - 0.45, deck), p3(b, rim(b) - 0.45, deck), p3(b, last, deck), p3(a, last, deck));
  }
  const steps = (from: number, to: number): [number, number][] =>
    [...Array(to - from).keys()].flatMap((k): [number, number][] => [[upperR(from + k), upperY(from + k)], [upperR(from + k + 1), upperY(from + k)]]);
  // The west end is a stone wall with a coping. The step up to the taller east rows shows its concrete side.
  const lip = (list: [number, number][], up: number) => list.map(([r, y]): [number, number] => [r, y + up]);
  const west = lip([...steps(0, upper.south), [rim(upperWest), deck + 0.3]], 0.85);
  cheek(kit, "sandstone", upperWest - 0.35, west, -8.6, -1);
  cheek(kit, "concrete", upperWest, west, concourse.y - 0.3, 1);
  sweep(kit, "precast", [upperWest - 0.35, upperWest], west);
  const north = lip([...steps(0, upper.east), [85.45, upperY(31)]], 1);
  cheek(kit, "sandstone", upperNorth + 0.4, north, -13, 1);
  cheek(kit, "concrete", upperNorth, north, concourse.y - 0.3, -1);
  sweep(kit, "precast", [upperNorth, upperNorth + 0.4], north);
}

/** Steel stair from the cross walk to the first row of the upper tier. */
function flight(kit: Kit, foot: Along, head: Along) {
  const { r0, r1, landing } = flightPlan;
  const way = Math.sign(head - foot);
  const top = upper.foot;
  const start = shift(head, -way * landing, 62);
  const n = 11;
  const uAt = (k: number) => foot + ((start - foot) * k) / n;
  const yAt = (k: number) => crossWalk.y + ((top - crossWalk.y) * k) / n;
  const order = (a: number, b: number) => (a < b ? [a, b] : [b, a]);
  for (let k = 1; k <= n; k++) {
    const us = order(uAt(k - 1), k === n ? shift(head, way * landing, 62) : uAt(k) + (uAt(1) - uAt(0)) * 0.1);
    const y = yAt(k);
    sweep(kit, "steel", us, [[r0, y - 0.05], [r0, y], [r1, y], [r1, y - 0.05]]);
    sweep(kit, "steel", us, [[r1, y - 0.05], [r0, y - 0.05]]);
    const u = uAt(k - 1);
    cheek(kit, "steel", u, [[r0, y], [r1, y]], yAt(k - 1) + 0.03, way > 0 ? -1 : 1);
  }
  const far = shift(head, way * landing, 62);
  for (const r of [r0, r1]) {
    const line = [p3(foot, reach(foot, r), crossWalk.y), p3(start, reach(start, r), top)];
    kit.bar("steel", [line[0][0], line[0][1] - 0.02, line[0][2]], [line[1][0], line[1][1] - 0.12, line[1][2]], 0.06, 0.26);
    kit.rail("steel", r === r0 ? [...line, p3(far, reach(far, r), top)] : line, { high: 0.98, mids: 2, gap: 1.4 });
  }
  kit.rail("steel", [p3(far, reach(far, r0), top), p3(far, reach(far, r1), top)], { high: 0.98, mids: 2, gap: 1.4 });
  for (const u of [start, far]) for (const r of [r0 + 0.08, r1 - 0.08]) kit.bar("steel", p3(u, reach(u, r), crossWalk.y), p3(u, reach(u, r), top - 0.05), 0.12);
}

/** Club chairs above the last row of the east stand, on a wall of their own. */
export function clubSeats(kit: Kit) {
  const { from, wall, top, rows, start, tread, foot, rise } = club;
  const us = chords(from, upperNorth, 3.3, 4.5);
  const last = upperY(upper.east - 1);
  sweep(kit, "concrete", us, [[upperR(upper.east), last], [wall, last]]);
  sweep(kit, "precast", us, [[wall, last], [wall, top], [wall + 0.22, top]]);
  sweep(kit, "precast", us, [[wall + 0.22, top], [wall + 0.22, foot]]);
  sweep(kit, "concrete", us, [[wall + 0.22, foot], [start, foot]]);
  for (let i = 0; i < rows; i++) {
    const [r, y] = [start + i * tread, foot + i * rise];
    sweep(kit, "concrete", us, i ? [[r, y - rise], [r, y], [r + tread, y]] : [[r, y], [r + tread, y]]);
    for (const [a, b] of clear(from + 0.5, upperNorth - 0.4, r, clubAisles, 0.6)) chairRow(kit, a, b, r + 0.42, y);
    for (const u of clubAisles) {
      const e = [shift(u, -0.55, r), shift(u, 0.55, r)];
      if (i + 1 < rows) sweep(kit, "step", e, [[r + tread - 0.36, y], [r + tread - 0.36, y + rise / 2], [r + tread, y + rise / 2]]);
    }
  }
}
/** Dark folding chairs with their seats up, drawn as a run of backs and seats. */
function chairRow(kit: Kit, a: Along, b: Along, r: number, y: number) {
  const n = Math.max(1, Math.floor(((b - a) * metresPer((a + b) / 2, r)) / 0.56));
  const step = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const [p, q] = [a + step * (i + 0.05), a + step * (i + 0.95)];
    const s0 = reach(p, r), s1 = reach(q, r);
    const back = (u: Along, s: number, lean: number, h: number) => p3(u, s + lean, y + h);
    kit.sheet("chair", back(q, s1, 0.36, 0.38), back(p, s0, 0.36, 0.38), back(p, s0, 0.46, 0.86), back(q, s1, 0.46, 0.86));
    kit.quad("chair", back(p, s0, 0, 0.44), back(q, s1, 0, 0.44), back(q, s1, 0.36, 0.4), back(p, s0, 0.36, 0.4));
    kit.quad("chair", back(p, s0, 0.36, 0.4), back(q, s1, 0.36, 0.4), back(q, s1, 0, 0.44), back(p, s0, 0, 0.44));
    kit.sheet("chair", back(q, s1, 0.2, 0), back(p, s0, 0.2, 0), back(p, s0, 0.2, 0.4), back(q, s1, 0.2, 0.4));
  }
}

/** One chair at a plan position, looking along `yaw`. */
export function chair(kit: Kit, x: number, y: number, z: number, yaw: number, w = 0.48) {
  // Its own frame: `f` toward the back, `r` to the side.
  const [bx, bz] = [Math.sin(yaw), Math.cos(yaw)];
  const at = (side: number, back: number, h: number): P3 => [x + bz * side + bx * back, y + h, z - bx * side + bz * back];
  const k = w / 2;
  kit.sheet("chair", at(-k, 0.18, 0.36), at(k, 0.18, 0.36), at(k, 0.28, 0.86), at(-k, 0.28, 0.86));
  kit.sheet("chair", at(-k, -0.2, 0.44), at(k, -0.2, 0.44), at(k, 0.18, 0.41), at(-k, 0.18, 0.41));
  kit.sheet("chair", at(-k, 0.05, 0), at(k, 0.05, 0), at(k, 0.05, 0.41), at(-k, 0.05, 0.41));
}

/** The stand in front of Dal Ward: chairs in the middle, terraces with counters at the sides. */
export function northStand(kit: Kit) {
  const { west, east, north, south, walk, bank, terraces } = dalStand;
  const base = -20.8;
  const block = (mat: string, x0: number, x1: number, z0: number, z1: number, y: number) =>
    kit.box(mat, (x0 + x1) / 2, (z0 + z1) / 2, base, y, x1 - x0, Math.abs(z1 - z0), 0, "bn");
  const deep = (bank.z0 - bank.z1) / bank.rows;
  // Walk at the foot of the chairs, behind a black wall.
  block("concrete", 323.2, 349.6, south, bank.z0, -19.07);
  for (let i = 0; i < bank.rows; i++) {
    const z = bank.z0 - i * deep;
    block("concrete", 323.2, 349.6, z, z - deep, bankY(i));
    for (const x of [324.4, 336.1, 348.7]) {
      if (i + 1 < bank.rows) kit.box("step", x, z - deep + 0.18, bankY(i), (bankY(i) + bankY(i + 1)) / 2, 1.4, 0.36, 0, "bn");
    }
  }
  block("concrete", 323.2, 349.6, bank.z1, -170.7, walk);
  if (!kit.far) for (const seat of chairs()) if (seat.section >= 121 && seat.section <= 124) chair(kit, seat.x, seat.y, seat.z, seat.yaw);
  for (const [x0, x1] of terraces.blocks) {
    for (const [i, { z0, z1, y }] of terraces.steps.entries()) {
      block("concrete", x0, x1, z0, z1, y);
      // A pale counter on a black front before every terrace.
      // It stops short of the steps that come up from the terrace below.
      const gap = i + 1 < terraces.steps.length ? 1.25 : 0, [c0, c1] = x0 < 330 ? [x0, x1 - gap] : [x0 + gap, x1];
      kit.box("black", (c0 + c1) / 2, z0 - 0.06, y, y + 0.72, c1 - c0, 0.08, 0, "b");
      kit.box("white", (c0 + c1) / 2, z0 - 0.22, y + 0.72, y + 0.78, c1 - c0, 0.46);
      if (i) kit.rail("black", [[x0 + 0.05, y, z0 - 0.4], [x0 + 0.05, y, z1 + 0.1]], { high: 1 });
      // Steps between the terraces, on the side by the chairs.
      const up = terraces.steps[i - 1];
      if (!up) continue;
      const x = x0 < 330 ? x1 - 0.6 : x0 + 0.6;
      const n = 7;
      for (let k = 1; k < n; k++) kit.box("step", x, z1 + 0.28 * (n - k) - 0.14, y, y + ((up.y - y) * k) / n, 1.1, 0.28, 0, "b");
    }
  }
  kit.box("wallpaint", (west + east) / 2, south + 0.1, base, -18.95, east - west, 0.2, 0, "b");
  for (const x of [west + 0.1, east - 0.1])
    for (const [i, { z0, z1, y }] of terraces.steps.entries()) {
      // The west side of the lowest terrace is open at the steps from the ramp.
      const from = x < 330 && i === 4 ? dalSteps.landing[1] : z0;
      kit.box("precast", x, (from + z1) / 2, base, y + 0.35, 0.2, from - z1, 0, "b");
    }
  const { x0: s0, x1: s1, landing, foot, top, low, count } = dalSteps, tread = (landing[1] - foot) / count;
  kit.box("concrete", (s0 + s1) / 2, (landing[0] + landing[1]) / 2, base, top, s1 - s0, landing[0] - landing[1], 0, "bn");
  for (let k = 0; k < count; k++) kit.box("step", (s0 + s1) / 2, foot + (k + 0.5) * tread, base, low + ((top - low) * (k + 1)) / (count + 1), s1 - s0, tread, 0, "bn");
  kit.rail("black", [[s1 - 0.02, top, landing[0] - 0.03], [s0 + 0.05, top, landing[0] - 0.03], [s0 + 0.05, top, landing[1]], [s0 + 0.05, low + 0.1, foot]], { high: 1 });
  kit.rail("black", [[west + 0.1, walk, north + 0.2], [west + 0.1, walk, -162]], { high: 1.07, mids: 3 });
  kit.rail("black", [[east - 0.1, walk, -162], [east - 0.1, walk, north + 0.2]], { high: 1.07, mids: 3 });
  kit.rail("black", [[325.2, walk, bank.z1 - 0.15], [335.3, walk, bank.z1 - 0.15]], { high: 1 });
  kit.rail("black", [[336.9, walk, bank.z1 - 0.15], [347.9, walk, bank.z1 - 0.15]], { high: 1 });
  kit.rail("black", [[west, -18.95, south + 0.1], [east, -18.95, south + 0.1]], { high: 0.95, mids: 2, gap: 2.4 });
}

/** Level floor from the walk between the tiers to Champions, the steps up to the terrace, and the wide stair up from the street. */
function linkFloor(kit: Kit) {
  const { steps, stair, floor: ring } = link, y0 = crossWalk.y;
  kit.plate("concrete", ring, y0, -12.4, "concrete");
  const [w, d] = [steps.z0 - steps.z1, (steps.x1 - steps.x0) / steps.count];
  for (let i = 0; i < steps.count; i++) kit.box("step", (steps.x0 + steps.x1 - i * d) / 2, (steps.z0 + steps.z1) / 2, y0 - 0.2, y0 + ((fan.y1 - y0) * (i + 1)) / (steps.count + 1), steps.x1 - i * d - steps.x0, w, 0, "bw");
  for (const z of [steps.z0 - 0.08, (steps.z0 + steps.z1) / 2, steps.z1 + 0.08]) kit.rail("black", [[steps.x1, y0, z], [steps.x0, fan.y1, z]], { high: 0.95, mids: 1, gap: 1 });
  const { x0, x1, x2, x3, z0, z1, mid, foot } = stair;
  for (const [a, b, ya, yb] of [[x0, x1, y0, mid], [x2, x3, mid, foot]] as const) {
    const n = Math.round((ya - yb) / 0.165);
    for (let i = 1; i < n; i++) kit.box("step", a + ((b - a) * (i - 0.5)) / (n - 1), (z0 + z1) / 2, foot - 1, ya + ((yb - ya) * i) / n, (b - a) / (n - 1), z0 - z1, 0, "b");
  }
  kit.box("step", (x1 + x2) / 2, (z0 + z1) / 2, foot - 1, mid, x2 - x1, z0 - z1, 0, "b");
  for (const z of [z0 - 0.1, (z0 * 2 + z1) / 3, (z0 + z1 * 2) / 3, z1 + 0.1]) kit.rail("black", [[x0, y0, z], [x1, mid, z], [x2, mid, z], [x3, foot, z]], { high: 0.95, mids: 0, gap: 1.6 });
  // Planter beside the stair, and the rails along the edge of the floor.
  kit.box("precast", (x0 + x3) / 2, (z1 - 137.6) / 2, foot - 1, -9.3, x3 - x0, z1 + 137.4, 0, "b");
  for (const line of [[[414.4, -143], [414.4, -138.1], [404.8, -138.1], [404.8, z1]], [[398, -139.2], [402, -139.2]]]) kit.rail("black", line.map(([x, z]): P3 => [x, y0, z]), { high: 1.07, mids: 3 });
  kit.quad("concrete", ...(link.corner.map(([x, z]): P3 => [x, fan.y1, z]) as [P3, P3, P3, P3]));
  kit.sheet("concrete", [398.3, y0, -139.3], [400.4, y0, -139.3], [400.4, fan.y1, -139.3], [398.3, fan.y1, -139.3]);
  kit.sheet("concrete", [steps.x0, y0, steps.z1], [steps.x0, y0, -143.1], [steps.x0, fan.y1, -143.1], [steps.x0, fan.y1, steps.z1]);
  kit.sheet("concrete", [steps.x0, y0, -143.1], [406.9, y0, -143.1], [406.9, fan.y1, -143.1], [steps.x0, fan.y1, -143.1]);
  kit.rail("black", [[398.3, fan.y1, -139.4], [steps.x0, fan.y1, -139.4]], { high: 1.07, mids: 3 });
  kit.rail("black", [[steps.x0, fan.y1, steps.z1], [steps.x0, fan.y1, -143], [406.8, fan.y1, -143]], { high: 1.07, mids: 3 });
}

/** The rows below Champions Center, fanned about the corner of the field. */
export function championsFan(kit: Kit) {
  const n = kit.far ? 6 : 18;
  const edge = (t: number) => [...Array(n + 1).keys()].map((i) => fanSpot(t, i / n));
  const up = ([x, z]: P2, y: number): P3 => [x, y, z];
  const strip = (mat: string, a: P2[], ya: number, b: P2[], yb: number) => {
    for (let i = 1; i < a.length; i++) kit.quad(mat, up(a[i - 1], ya), up(a[i], ya), up(b[i], yb), up(b[i - 1], yb));
  };
  for (let i = 0; i < fan.rows; i++) {
    const [t0, t1] = [i / fan.rows, (i + 1) / fan.rows];
    const [a, b] = [edge(t0), edge(t1)];
    strip("concrete", a, i ? fanY(i - 1) : -20.8, a, fanY(i));
    strip("concrete", a, fanY(i), b, fanY(i));
  }
  strip("concrete", edge(1), fanY(fan.rows - 1), edge(1), fan.y1);
  for (const s of kit.far ? [] : fan.aisles)
    for (let i = 0; i < fan.rows; i++) {
      const w = 0.045;
      const [p, q] = [Math.max(0, s - w), Math.min(1, s + w)];
      const u = (i + 1) / fan.rows;
      for (const k of [1, 2]) {
        const t = (i + k / 3) / fan.rows, y = fanY(i) + ((fan.y1 - fan.y0) / fan.rows) * (k / 3);
        const [a, b, c, d] = [fanSpot(t, p), fanSpot(t, q), fanSpot(u, q), fanSpot(u, p)];
        kit.quad("step", up(a, fanY(i)), up(b, fanY(i)), up(b, y), up(a, y));
        kit.quad("step", up(a, y), up(b, y), up(c, y), up(d, y));
        kit.quad("step", up(b, fanY(i)), up(c, fanY(i)), up(c, y), up(b, y));
        kit.quad("step", up(d, fanY(i)), up(a, fanY(i)), up(a, y), up(d, y));
      }
    }
  if (!kit.far) for (const seat of chairs()) if (seat.section >= 125 && seat.section < 300) chair(kit, seat.x, seat.y, seat.z, seat.yaw);
  // Terrace to the foot of the building, and the steps from it to the walk between the tiers.
  for (let i = 1; i < terrace.length; i++) kit.quad("concrete", up(terrace[i - 1][0], fan.y1), up(terrace[i][0], fan.y1), up(terrace[i][1], fan.y1), up(terrace[i - 1][1], fan.y1));
  kit.tri("concrete", up(terrace[17][1], fan.y1), up(terrace[18][1], fan.y1), up([406.9, -143.1], fan.y1));
  linkFloor(kit);
  // Rails at the front and along both ends.
  kit.rail("black", edge(0).map((p) => up(p, fan.y0)), { high: 1.07, mids: 3, gap: 2 });
  for (const s of [0, 1]) kit.rail("black", [up(fanSpot(0, s), fan.y0 + 0.2), up(fanSpot(1, s), fan.y1)], { high: 1, mids: 1, gap: 2 });
  // The end of the terrace, high over the ramp.
  kit.rail("black", terrace[0].map((p) => up(p, fan.y1)), { high: 1, mids: 1, gap: 2 });
  // The two ends fall to the ground as plain concrete walls.
  for (const [s, side] of [[0, -1], [1, 1]] as const)
    for (let i = 0; i < fan.rows; i++) {
      const [a, b] = [fanSpot(i / fan.rows, s), fanSpot((i + 1) / fan.rows, s)];
      const y = fanY(i);
      const c = [up(a, -20.8), up(b, -20.8), up(b, y + 0.2), up(a, y + 0.2)] as const;
      if (side > 0) kit.quad("concrete", c[0], c[1], c[2], c[3]);
      else kit.quad("concrete", c[3], c[2], c[1], c[0]);
    }
  // So does the end of the terrace, up to the corner of the building.
  const [rows, building] = terrace[0];
  kit.quad("concrete", up(building, fan.y1), up(building, -20.8), up(rows, -20.8), up(rows, fan.y1));
}
export { overSuites, radiusAt };
