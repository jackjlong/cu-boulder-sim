import data from "../../data/processed/boulder/main-campus/core/folsom.json" with { type: "json" };
import { Shapes, type P3, type Stop } from "../interiors/collider.ts";
import { rampMesh, ramps, turfMesh } from "./field.ts";
import { GATE, wallGates } from "./gates.ts";
import type { Kit } from "./kit.ts";
import {
  aisleWidth, centre, chords, clear, club, concourse, cornerStairs, crossWalk, dalStand, eastEnd, fan, fanSpot, fanY, fieldWall, flightPlan,
  flights, link, lower, lowerAisles, lowerLimits, lowerR, lowerY, portal, portals, radiusAt, reach, shift, shoulder, southWalk, spotAt, suites, terrace,
  turfAt, upper, upperNorth, upperR, upperRows, upperWest, upperY, upWest, westEnd, westPaving, type Along, type P2,
} from "./plan.ts";
import { WALL, wallY } from "./rim.ts";

// What carries and stops the walker in the stadium. Rows are smooth slopes through the middle of each tread, so an aisle climbs
// evenly. Benches are left out, so that people can step between the rows.

const outline = data.outline as unknown as P2[];
const at = (u: Along, s: number, y: number): P3 => {
  const [x, z] = spotAt(u, s);
  return [x, y, z];
};
const arc = (from: Along, to: Along) => chords(from, to, 6.8, 6);

/** Height of the slope over the lower rows at a distance from the axis, and the same for the upper rows. */
const lowerLine = (first: number): [number, number][] => {
  const line: [number, number][] = [];
  for (let i = first; i < lower.rows; i += 2) line.push([lowerR(i) + lower.tread / 2, lowerY(i)]);
  line.push([lowerR(lower.rows - 1) + lower.tread / 2, lowerY(lower.rows - 1)]);
  return line;
};

export function stadiumShapes() {
  const s = new Shapes();
  const strip = (stop: Stop, us: readonly Along[], line: readonly (readonly [number, number])[], where: (u: Along, r: number) => number = reach) => {
    for (let i = 1; i < us.length; i++)
      for (let j = 1; j < line.length; j++) {
        const [a, b] = [us[i - 1], us[i]], [[r0, y0], [r1, y1]] = [line[j - 1], line[j]];
        const [a0, a1, b0, b1] = [where(a, r0), where(a, r1), where(b, r0), where(b, r1)];
        if (a1 - a0 < 1e-6 && b1 - b0 < 1e-6) continue;
        s.face(stop, [at(a, a0, y0), at(a, a1, y1), at(b, b1, y1), at(b, b0, y0)]);
      }
  };
  /** Upright sheet along the bowl between two heights. */
  const wall = (stop: Stop, us: readonly Along[], r: number, y0: number, y1: number, where: (u: Along, r: number) => number = reach) =>
    s.fence(stop, us.map((u) => at(u, where(u, r), y0)), y1 - y0);
  /** The same across the bowl, along a line of distances and heights. */
  const across = (stop: Stop, u: Along, line: readonly (readonly [number, number])[], y0: number, over: number, where: (u: Along, r: number) => number = reach) => {
    for (let j = 1; j < line.length; j++) {
      const [[r0, a], [r1, b]] = [line[j - 1], line[j]];
      const [s0, s1] = [where(u, r0), where(u, r1)];
      if (s1 - s0 > 1e-6) s.face(stop, [at(u, s0, y0), at(u, s1, y0), at(u, s1, b + over), at(u, s0, a + over)]);
    }
  };
  const plain = (_: Along, r: number) => r;
  const flat = (stop: Stop, ring: readonly P2[], y: number) => s.face(stop, ring.map(([x, z]): P3 => [x, y, z]));

  // The field, the bank and the ramps carry what is drawn.
  const drawn = { quad: (_: string, ...c: P3[]) => s.face("floor", c), box: () => {} } as unknown as Kit;
  turfMesh(drawn);
  rampMesh(drawn);
  field();
  lowerRows();
  crossing();
  upperRowsAndConcourse();
  north();
  outside();
  return s;

  function field() {
    const { s: side, top, walk, back } = fieldWall;
    for (const [from, to] of [[westEnd + 18, -90], [90, eastEnd]] as const) {
      const us = arc(from, to);
      wall("wall", us, side + 0.08, -20.8, top, plain);
      wall("block", us, side + 0.08, top, top + 0.45, plain);
      strip("floor", us, [[side, walk], [back, walk]], plain);
      const end = from === 90 ? 90 : -90, way = Math.sign(end);
      // Two steps from the corner up to the walk behind the wall.
      const [a, b] = [end, shift(end - way * 0.001, -way * 1.4, 31)];
      s.face("floor", [at(a, side, walk), at(a, back, walk), at(b, back, turfAt(at(b, back, 0)[0]) - 0.02), at(b, side, turfAt(at(b, side, 0)[0]) - 0.02)]);
      const far = from === 90 ? to : from;
      s.face("wall", [at(far, side, -20.8), at(far, back, -20.8), at(far, back, top + 0.5), at(far, side, top + 0.5)]);
    }
    const { half, wall: r, y } = southWalk;
    const us = arc(-half, half);
    wall("wall", us, r + 0.1, -20.8, y);
    wall("block", us, r + 0.1, y, y + 1.07);
    strip("floor", us, [[r, y], [lower.start + 0.33, lowerY(0)]]);
    for (const w of [-1, 1]) {
      const { from, to, r0, r1 } = cornerStairs;
      const foot = turfAt(centre.x + 36) - 0.02;
      const order = (a: number, b: number) => (w > 0 ? [a, b] : [-b, -a]);
      const mid = [from, (from + to) / 2, to];
      for (let i = 1; i < 3; i++) {
        const y0 = y + ((foot - y) * (i - 1)) / 2, y1 = y + ((foot - y) * i) / 2;
        const [a, b] = [w * mid[i - 1], w * mid[i]];
        s.face("floor", [at(a, r0, y0), at(a, r1 + 0.4, y0), at(b, r1 + 0.4, y1), at(b, r0, y1)]);
        s.face("block", [at(a, r0 + 0.05, -20.8), at(b, r0 + 0.05, -20.8), at(b, r0 + 0.05, y1 + 1), at(a, r0 + 0.05, y0 + 1)]);
      }
      s.face("wall", [at(w * from, r, -20.8), at(w * from, r0, -20.8), at(w * from, r0, y + 1.07), at(w * from, r, y + 1.07)]);
      // The rows above the stair, and the end of the rows on the straight.
      const above = order(from, 90);
      wall("wall", chords(above[0], above[1], 4), lower.start + 0.02, -20.8, lower.foot);
      wall("block", chords(above[0] + (w > 0 ? 0.8 : 0), above[1] - (w > 0 ? 0 : 0.8), 4), lower.start + 0.05, lower.foot, lower.foot + 1.07);
      across("wall", w * 90, lowerLine(lower.first).filter(([q]) => q < lower.start + 0.4), -20.8, 1, (u, q) => Math.max(back, Math.min(lower.start, reach(u, q))));
    }
  }

  function lowerRows() {
    for (const [from, to, first] of [[westEnd, -90, lower.first], [-90, 90, 0], [90, eastEnd, lower.first]] as const) {
      const line = lowerLine(first);
      const cut = (u: Along, r: number) => {
        // Just inside the last joint, so a run takes the limits of its own side.
        const [near, far] = lowerLimits(Math.min(to - 0.01, Math.max(from + 0.01, u)));
        return Math.min(far, Math.max(near, reach(u, r)));
      };
      const joints = [...arc(from, to), upWest(suites.north), upWest(suites.south)].filter((u) => u >= from && u <= to).sort((a, b) => a - b);
      // Rows that are cut by the field wall or the suites end at the height they have there.
      const heightAt = (r: number) => {
        const i = Math.max(1, line.findIndex(([q]) => q >= r));
        const [[r0, y0], [r1, y1]] = [line[i - 1], line[i]];
        return y0 + ((y1 - y0) * Math.max(0, Math.min(r1, r) - r0)) / (r1 - r0);
      };
      const point = (u: Along, r: number): P3 => {
        const w = cut(u, r);
        return at(u, w, Math.abs(w - reach(u, r)) < 1e-6 ? heightAt(r) : heightAt(radiusAt(u, w)));
      };
      for (let i = 1; i < joints.length; i++)
        for (let j = 1; j < line.length; j++) s.face("floor", [point(joints[i - 1], line[j - 1][0]), point(joints[i - 1], line[j][0]), point(joints[i], line[j][0]), point(joints[i], line[j - 1][0])]);
      if (first < 0) {
        // The foot of the rows on the walk.
        const end = from < -90 ? westEnd : eastEnd;
        across("wall", end, [...line, [crossWalk.r0, crossWalk.y]], -21, 1.05, cut);
      }
    }
    const last = lowerR(lower.rows - 1) + lower.tread / 2;
    // From the last row up to the walk between the tiers.
    strip("floor", arc(-90 - 10.4, eastEnd), [[last, lowerY(lower.rows - 1)], [crossWalk.r0 + 0.15, crossWalk.y]]);
    strip("floor", arc(westEnd, upWest(suites.north)), [[last, lowerY(lower.rows - 1)], [lowerR(lower.rows) + 0.5, westPaving], [lowerR(lower.rows) + 1.2, westPaving]]);
    // The suites.
    const [x, z0, z1] = [centre.x - suites.face - 0.1, suites.north, suites.south];
    s.box("wall", 268, x, -10, 10, z0, z1);
  }

  function crossing() {
    const { y, r0, r1 } = crossWalk;
    strip("floor", arc(-90 - 10.4, eastEnd), [[r0, y], [r1 + 0.2, y]]);
    for (const [a, b] of clear(-90, eastEnd, r0, lowerAisles, aisleWidth / 2 + 0.1)) wall("block", [a, ...arc(-90, eastEnd).filter((u) => u > a + 0.1 && u < b - 0.1), b], r0 + 0.1, y - 0.6, y + 0.86);
    for (const { foot, head } of flights) {
      const { r0: f0, r1: f1, landing } = flightPlan;
      const way = Math.sign(head - foot), start = shift(head, -way * landing, 62), end = shift(head, way * landing, 62);
      const line = [[foot, y], [start, upper.foot], [end, upper.foot]] as const;
      for (let i = 1; i < 3; i++) {
        const [[a, ya], [b, yb]] = [line[i - 1], line[i]];
        const q = (u: Along, r: number, h: number) => at(u, reach(u, r), h);
        s.face("floor", [q(a, f0, ya), q(a, upper.start + 0.35, ya), q(b, upper.start + 0.35, yb), q(b, f0, yb)]);
        s.face("block", [q(a, f0, y), q(b, f0, y), q(b, f0, yb + 1), q(a, f0, ya + 1)]);
      }
      s.face("block", [at(end, reach(end, f0), y), at(end, reach(end, f1 + 0.2), y), at(end, reach(end, f1 + 0.2), upper.foot + 1), at(end, reach(end, f0), upper.foot + 1)]);
    }
  }

  function upperRowsAndConcourse() {
    const heads = flights.map((f) => f.head);
    const slope = (from: number, to: number) => {
      const line: [number, number][] = [];
      for (let i = from; i < to; i += 4) line.push([upperR(i) + upper.tread / 2, upperY(i)]);
      line.push([upperR(to - 1) + upper.tread / 2, upperY(to - 1)]);
      return line;
    };
    const { rows, half, head } = portal;
    const y = concourse.y;
    const soffit = (r: number) => upper.foot + ((r - upper.start) * upper.rise) / upper.tread - 0.42;
    for (const [from, to] of [[upperWest, shoulder], [shoulder, upperNorth]] as const) {
      const n = upperRows((from + to) / 2);
      const back = upperR(rows);
      for (const [a, b] of clear(from, to, upper.start, portals, half))
        strip("floor", [a, ...arc(from, to).filter((u) => u > a + 0.1 && u < b - 0.1), b], [[upper.start - 0.1, upper.foot], [upper.start + 0.34, upper.foot], [back, upperY(rows) - upper.rise / 2]]);
      strip("floor", arc(from, to), [[back, upperY(rows) - upper.rise / 2], ...slope(rows, n)]);
      const last = upperR(n - 1) + upper.tread / 2;
      if (n === upper.south) {
        const deck = upperY(n - 1) + 0.3;
        strip("floor", arc(from, to), [[last, upperY(n - 1)], [last + 0.8, deck], [WALL - 0.4, deck]]);
        wall("wall", arc(from, to), WALL - 0.45, deck - 0.6, wallY.top);
      } else {
        strip("floor", arc(from, to), [[last, upperY(n - 1)], [club.wall, upperY(n - 1)]]);
        wall("wall", arc(from, to), club.wall, -8, club.top + 0.2);
        // Side of the taller rows above the south end.
        across("block", from, slope(upper.south, n), -8, 1.05);
      }
      // Below: the floor, the raking ceiling, the wall behind the first rows and the outer wall.
      const outer = n === upper.south ? WALL - 0.62 : 86.6;
      strip("floor", arc(from, to), [[upper.start - 0.2, y], [outer + 0.1, y]]);
      strip("lid", arc(from, to), [[back, soffit(back)], [upperR(n), soffit(upperR(n))], [outer, soffit(upperR(n))]]);
      for (const [a, b] of clear(from, to, back + 0.34, portals, half)) wall("wall", [a, ...arc(from, to).filter((u) => u > a + 0.1 && u < b - 0.1), b], back + 0.34, y - 0.3, soffit(back) + 0.2);
      if (n !== upper.south) wall("wall", arc(from, to), outer, y - 0.3, 6);
    }
    for (const u of portals) {
      const [a, b] = [shift(u, -half, 64), shift(u, half, 64)];
      const back = upperR(rows);
      for (const v of [a, b]) across("wall", v, [[upper.start - 0.15, upper.foot], [back, upperY(rows)], [back + 0.36, upperY(rows)]], y - 0.2, 1);
      wall("block", [a, b], back + 0.02, head, upperY(rows) + 1);
      strip("lid", [a, b], [[back, head], [back + 0.4, head]]);
    }
    // Front wall of the upper tier and its rail.
    for (const [a, b] of clear(upperWest, upperNorth, upper.start, portals, half)) {
      wall("wall", [a, ...arc(upperWest, upperNorth).filter((u) => u > a + 0.1 && u < b - 0.1), b], upper.start - 0.05, y - 0.2, upper.foot - 0.05);
      for (const [p, q] of clear(a, b, upper.start, heads, 0.75)) wall("block", [p, ...arc(p, q).slice(1, -1), q], upper.start - 0.05, upper.foot - 0.05, upper.foot + 1.07);
    }
    for (const [u, n] of [[upperWest, upper.south], [upperNorth, upper.east]] as const) {
      across("wall", u, [[upper.start - 0.1, upper.foot], ...slope(0, n), [n === upper.south ? WALL + 0.4 : 87, upperY(n - 1) + 0.3]], -14, 1.1);
    }

    // The street wall, open at three gates.
    const w = ((GATE.width / 2) / WALL) * (180 / Math.PI);
    let u: Along = upperWest;
    for (const g of [...wallGates.map(({ u: v }) => v), Infinity]) {
      const to = Math.min(g - w, shoulder);
      const run = chords(u, to, 3.4);
      wall("wall", run, WALL + 0.02, -10, wallY.top);
      wall("wall", run, WALL - 0.62, y - 0.3, 3);
      if (g === Infinity) break;
      for (const v of [g - w, g + w]) s.face("wall", [at(v, WALL - 0.62, -9), at(v, WALL + 0.42, -9), at(v, WALL + 0.42, 2), at(v, WALL - 0.62, 2)]);
      strip("lid", [g - w, g + w], [[WALL - 0.62, GATE.top], [WALL + 0.4, GATE.top]], plain);
      // The floor falls from the concourse to the pavement through the gate.
      s.face("floor", [at(g - w, WALL - 3, y), at(g + w, WALL - 3, y), at(g + w, WALL + 1.2, wallY.ground + 0.05), at(g - w, WALL + 1.2, wallY.ground + 0.05)]);
      u = g + w;
    }
    for (const c of [-65, -40.8, -13.6, 13.6, 40.8]) {
      wall("block", [c - 4.2, c, c + 4.2], WALL - 3.3, y, y + 1.1, plain);
      for (const v of [c - 4.3, c + 4.3]) s.face("wall", [at(v, WALL - 3.3, y), at(v, WALL - 0.6, y), at(v, WALL - 0.6, y + 3.3), at(v, WALL - 3.3, y + 3.3)]);
    }
    for (let v = upperWest + 3.2; v < shoulder - 1; v += 6.8) {
      if ([-26.5, 0, 26.5, -52.8, 52.8, -76.5].some((p) => Math.abs(p - v) < 1.6)) continue;
      for (const r of [68.2, 74.6]) post(at(v, r, y), 0.3);
    }
  }

  function post([x, y, z]: P3, half: number) {
    s.box("block", x - half, x + half, y, y + 3, z - half, z + half);
  }

  function north() {
    // Paving at the gate beside Balch and behind the north-west rows.
    flat("floor", [[273.5, -45], [274.3, -34.2], [259.8, -30.2], [258.6, -30.2], [258.6, -39.2], [270.7, -40]], -7.62);
    flat("floor", [[270.7, -40], [270.7, -55.6], [273.5, -55.5], [273.5, -45]], -7.62);
    flat("floor", [[275.4, suites.north], [275.4, -168.4], [268, -168.8], [266.9, -143.9], [271, -143.9], [271, suites.north]], westPaving);
    // Rows below Champions, their walls, and the terrace above them.
    const n = 18;
    const on = (t: number, k: number, y: number): P3 => {
      const [x, z] = fanSpot(t, k / n);
      return [x, y, z];
    };
    const line = [[0, fanY(0)], [0.5 / fan.rows, fanY(0)], [(fan.rows - 0.5) / fan.rows, fanY(fan.rows - 1)], [1, fan.y1]] as const;
    for (let k = 1; k <= n; k++) {
      for (let j = 1; j < line.length; j++) {
        const [[t0, y0], [t1, y1]] = [line[j - 1], line[j]];
        s.face("floor", [on(t0, k - 1, y0), on(t0, k, y0), on(t1, k, y1), on(t1, k - 1, y1)]);
      }
      s.face("wall", [on(0, k - 1, -21), on(0, k, -21), on(0, k, fan.y0 + 1.07), on(0, k - 1, fan.y0 + 1.07)]);
    }
    for (const k of [0, n]) s.face("wall", [on(0, k, -21), on(1, k, -21), on(1, k, fan.y1 + 1), on(0, k, fan.y0 + 1)]);
    for (let i = 1; i < terrace.length; i++) flat("floor", [terrace[i - 1][0], terrace[i][0], terrace[i][1], terrace[i - 1][1]], fan.y1);
    flat("floor", [terrace[17][1], terrace[18][1], [406.9, -143.1]], fan.y1);
    // Down from the terrace to the walk between the tiers.
    const { west, east, north: n0, south: s0, steps } = link;
    flat("floor", [[west, n0], [east, n0], [east, s0], [west, s0]], crossWalk.y);
    s.face("floor", [[steps.x0, crossWalk.y, steps.z0], [steps.x1, crossWalk.y, steps.z0], [steps.x1, fan.y1, steps.z1 - 0.05], [steps.x0, fan.y1, steps.z1 - 0.05]]);
    s.fence("wall", [[394.5, -21, -139.65], [399.2, -21, -139.65], [399.2, -21, -140.4], [400, -21, -143.1]], 15.5);
    s.fence("wall", [[406.4, -21, -143.1], [406.4, -21, n0], [east, -21, n0], [east, -21, s0]], 14.4);
    // Champions, which stands west of its survey outline.
    s.fence("wall", ([[383.7, -200.7], [383.7, -192.2], [378.5, -183.9], [377.28, -178.11], [392.48, -170.44], [403.15, -161.15], [406.81, -146.44], [406.9, -143], [433, -143]] as P2[]).map(([x, z]): P3 => [x, -21, z]), 30);
    // Dal Ward's stand is reached from inside that building, so its outside is a wall here.
    const d = dalStand;
    s.fence("wall", ([[d.west, d.north], [d.west, d.south], [d.east, d.south], [d.east, d.north]] as P2[]).map(([x, z]): P3 => [x, -21, z]), 9);
  }

  function outside() {
    // Sides of the two ramps.
    const west = ramps.west.rows.map(({ x0, z }): P3 => [x0, -21, z]);
    s.fence("wall", [[298.1, -21, -148.2], ...west], 9.5);
    s.fence("wall", ramps.east.rows.filter(({ z }) => z < -168).map(({ x1, z }): P3 => [x1, -21, z]), 9);
    // Ends of the pit beside the rows.
    s.fence("wall", [[366.5, -21, -139.7], [377.5, -21, -140.3]], 9);
    // Outside edges that follow the survey: the club on the street side, the back of the north rows, and Balch.
    const run = (from: number, to: number) => s.fence("wall", outline.slice(from, to + 1).map(([x, z]): P3 => [x, -21, z]), 30);
    run(29, 76);
    run(143, 164);
    s.fence("wall", [[298.2, -21, -151], [296, -21, -166.6], [276.58, -21, -169.63]], 15.2);
  }
}
