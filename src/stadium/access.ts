import data from "../../data/processed/boulder/main-campus/core/folsom.json" with { type: "json" };
import { Shapes, type P3, type Stop } from "../interiors/collider.ts";
import { northRings } from "../north.ts";
import { rampMesh, ramps, turfMesh } from "./field.ts";
import { balch } from "./balch.ts";
import { champions } from "./champions.ts";
import { dalWardHall } from "./dalHall.ts";
import { arches, GATE, HALF, pavilions, PROUD, wallGates } from "./gates.ts";
import type { Kit } from "./kit.ts";
import {
  aisleWidth, centre, chords, clear, club, concourse, corner, cornerEnd, bankY, crossWalk, dalStand, dalSteps, eastColumns, eastEnd, fan, fanSpot, fanY, fieldWall, flightPlan,
  flights, link, lower, lowerAisles, lowerLimits, lowerR, lowerY, midfield, pitch, portal, portals, radiusAt, reach, seats, shift, shoulder, southWalk, spotAt, suites, terrace,
  turfAt, undercroft, upper, upperNorth, upperR, upperRows, upperWest, upperY, upWest, wallTop, westBack, westEnd, westPaving, type Along, type P2, type Seat,
} from "./plan.ts";
import { plazaShapes } from "./plaza.ts";
import { practice } from "./practice.ts";
import { WALL, wallY } from "./rim.ts";
import { struts } from "./street.ts";

// What carries and stops the walker in the stadium. Rows are smooth slopes through the middle of each tread, so an aisle climbs
// evenly. A bench is one low sheet along its middle: it stops a step across the rows and leaves room to walk along them.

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
  // Steps under the turf. Whoever gets below it all the same comes up again.
  for (let y = -20.6; y > -22.5; y -= 0.5) {
    flat("floor", [[305.9, -149.6], [366.7, -149.6], [366.7, centre.z], [305.9, centre.z]], y);
    strip("floor", arc(-90, 90), [[0, y], [34.4, y]], plain);
  }
  field();
  lowerRows();
  crossing();
  upperRowsAndConcourse();
  north();
  outside();
  plazaShapes(s);
  benches();
  return s;

  function field() {
    const { s: side, walk, back } = fieldWall;
    const upright = (stop: Stop, a: P3, b: P3, y0: number, h: number) => s.face(stop, [[a[0], y0, a[2]], [b[0], y0, b[2]], [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]]]);
    for (const [from, to] of [[westEnd + 18, -90], [90, eastEnd]] as const) {
      const us = arc(from, to);
      for (let i = 1; i < us.length; i++) {
        const [a, b] = [us[i - 1], us[i]].map((u) => at(u, side + 0.08, wallTop(u)));
        upright("wall", a, b, -20.8, 0);
        s.face("block", [a, b, [b[0], b[1] + 0.45, b[2]], [a[0], a[1] + 0.45, a[2]]]);
      }
      // A little under the first row, which bows away from the walk in the middle.
      strip("floor", us, [[side, walk], [back + 0.4, walk]], plain);
      const far = from === 90 ? to : from, top = wallTop(far);
      s.face("wall", [at(far, side, -20.8), at(far, back, -20.8), at(far, back, top + 0.5), at(far, side, top + 0.5)]);
    }
    const { half, wall: r, y } = southWalk;
    const us = arc(-half, half);
    wall("wall", us, r + 0.1, -20.8, y);
    wall("block", us, r + 0.1, y, y + 1.07);
    // Too high for a jump at both ends, where there is no way out of the gap behind the stairs to the field.
    for (const from of [-half, half - 10]) wall("block", arc(from, from + 10), r + 0.1, y, y + 1.6);
    // On under the first row, whose joints are elsewhere, so no gap stays between the two.
    strip("floor", us, [[r, y], [lower.start + 0.33, lowerY(0)], [lower.start + 0.45, lowerY(0)]]);
    // The front rows past the turn, and the stair by the field wall.
    const { row, end, landing, foot, s1 } = corner;
    const top = lowerY(row), base = turfAt(centre.x + 31.6) - 0.02;
    const rows: [number, number][] = [[lowerR(row + 1), lowerY(row + 1)], ...lowerLine(row + 1).filter(([q]) => q < lower.start)];
    rows.push([lower.start + 0.33, lowerY(0)]);
    for (const w of [-1, 1]) {
      const p = (q: number, h: number, z: number): P3 => [centre.x + w * q, h, z];
      for (let i = 1; i < rows.length; i++) {
        const [[q0, y0], [q1, y1]] = [rows[i - 1], rows[i]];
        s.face("floor", [p(q0, y0, centre.z), p(q1, y1, centre.z), p(q1, y1, cornerEnd(q1)), p(q0, y0, cornerEnd(q0))]);
      }
      // Out to the middle of the wall, or a jump along it slips in between.
      s.face("floor", [p(side, top, centre.z), p(s1 + 0.1, top, centre.z), p(s1 + 0.1, top, landing), p(side, top, landing)]);
      s.face("floor", [p(side, top, landing), p(s1, top, landing), p(s1, base, foot), p(side, base, foot)]);
      // The lowest rows of the straight end more than a step below the landing.
      s.face("floor", [p(side, top - 0.7, centre.z - 1), p(s1, top - 0.7, centre.z - 1), p(s1, top, centre.z), p(side, top, centre.z)]);
      const line: [number, number][] = [[centre.z, wallTop(90)], [landing, top + 0.25], [foot, base + 0.95]];
      for (let i = 1; i < line.length; i++) upright(i > 1 ? "block" : "wall", p(side + 0.08, line[i - 1][1], line[i - 1][0]), p(side + 0.08, line[i][1], line[i][0]), -20.8, 0.45);
      // Too high for a jump, because there is no way out of the gap behind. Over the field wall one could turn back in the air and land there.
      const edge = [p(side + 0.08, top - 0.7, centre.z - 1), p(side + 0.08, top, centre.z), p(side + 0.08, top, landing), p(side + 0.08, base, foot)];
      for (let i = 1; i < edge.length; i++) upright("block", edge[i - 1], edge[i], -20.8, 1.6);
      upright("block", p(s1, top, end), p(s1, top, landing), -20.8, 1.6);
      upright("block", p(s1, top, landing), p(s1, base, foot), -20.8, 1.6);
      upright("block", p(s1, top, end), p(r, lowerY(-4), end), -20.8, 1.6);
      // As far as the walk is more than a step above the rows.
      upright("block", p(r, y, end), p(36.3, y, cornerEnd(36.3)), -20.8, 1);
    }
    // Team benches, their tables and the padded goal posts, where `furniture` draws them.
    const thing = (x: number, z: number, a: number, b: number, high: number) => {
      // The core inside pushes out whoever comes down in one from the air.
      for (const [u, w] of [[a, b], [Math.max(0.02, a - 0.27), b - 0.27]]) s.box("block", x - u, x + u, -21, turfAt(x) + high, z - w, z + w);
    };
    for (const w of [-1, 1]) {
      const x = centre.x + w * 28.4;
      for (let i = 0; i < 8; i++) thing(x + w * 0.05, midfield.z + (i - 3.5) * 3.5, 0.23, 1.6, 0.9);
      for (const z of [-16, 16]) thing(x, midfield.z + z, 0.38, 1.1, 1.28);
    }
    for (const z of [pitch.north - 1.98, pitch.south + 1.98]) thing(midfield.x, z, 0.28, 0.28, 2.35);
  }

  function lowerRows() {
    for (const [from, to, first] of [[westEnd, -90, lower.first], [-90, 90, 0], [90, eastEnd, lower.first]] as const) {
      const line = lowerLine(first);
      const cut = (u: Along, r: number) => {
        // Just inside the last joint, so a run takes the limits of its own side.
        const [near, far] = lowerLimits(Math.min(to - 0.01, Math.max(from + 0.01, u)), true);
        // The rows end at the field wall. Their floor goes on to its middle, as in the corners.
        return Math.min(far, Math.max(near === corner.s0 ? fieldWall.s : near, reach(u, r)));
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
      // The side of the west stand along the ramp, from the end of the field wall.
      if (from === westEnd) {
        const side = [[304.42, -19.3, -147.6] as P3, ...joints.filter((u) => u < westEnd + 18).reverse().map((u) => point(u, line[0][0]))];
        for (let i = 1; i < side.length; i++) {
          const [[ax, ay, az], [bx, by, bz]] = [side[i - 1], side[i]];
          s.face("wall", [[ax, -21, az], [bx, -21, bz], [bx, by, bz], [ax, ay, az]]);
          s.face("block", [[ax, ay, az], [bx, by, bz], [bx, by + 1.6, bz], [ax, ay + 1.6, az]]);
        }
      }
      if (first < 0) {
        // The foot of the rows on the walk.
        const end = from < -90 ? westEnd : eastEnd;
        across("wall", end, [...line, [crossWalk.r0, crossWalk.y]], -21, 1.05, cut);
        across("block", end, [...line, [crossWalk.r0, crossWalk.y]], -21, 1.6, cut);
      }
    }
    const last = lowerR(lower.rows - 1) + lower.tread / 2;
    // From the last row up to the walk between the tiers.
    // Both begin a row further down, because their joints lie elsewhere and would leave a gap.
    const top = [[last - lower.tread, lowerY(lower.rows - 2)], [last, lowerY(lower.rows - 1)]] as const;
    strip("floor", arc(-90 - 10.4, eastEnd), [...top, [crossWalk.r0 + 0.15, crossWalk.y]]);
    strip("floor", arc(westEnd, upWest(suites.north)), [...top, [lowerR(lower.rows) + 0.5, westPaving], [lowerR(lower.rows) + 2.7, westPaving]]);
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
        // Side of the taller rows above the south end, too high for a jump into the wall below, and the end of the concourse.
        across("block", from, [...slope(upper.south, n), [87, upperY(n - 1)]], -8, 1.6);
        const end = shift(from, concourse.short, 82);
        across("wall", end, [[WALL - 0.62, soffit(WALL - 0.62)], [upperR(n), soffit(upperR(n))], [86.7, soffit(upperR(n))]], y - 0.3, 0);
        wall("wall", [from, end], WALL - 0.62, y - 0.3, soffit(WALL - 0.62));
      }
      // Below: the floor, the raking ceiling, the wall behind the first rows and the outer wall.
      const outer = n === upper.south ? WALL - 0.62 : 86.6;
      // The floor stops short of the wall at the gates, where it falls to the pavement. It goes on a little under the next piece, whose joints are elsewhere.
      const south = n === upper.south;
      strip("floor", arc(from, to), [[upper.start - 0.2, y], [south ? WALL - 2.76 : outer + 0.1, y]]);
      if (south) for (const [a, b] of clear(from, to, WALL, wallGates.map((g) => g.u), GATE.width / 2)) strip("floor", [a, ...arc(from, to).filter((u) => u > a + 0.1 && u < b - 0.1), b], [[WALL - 2.88, y], [outer + 0.1, y]]);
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
    for (const [u, out, n] of [[upperWest, upperWest - 0.35, upper.south], [upperNorth, upperNorth + 0.4, upper.east]] as const) {
      // Both faces of the end walls, too high for a jump: beyond them it goes 11 m down and in under the rows.
      for (const [stop, v, high] of [["wall", u, 1.1], ["block", u, 1.7], ["wall", out, 1.1]] as const) across(stop, v, [[upper.start - 0.1, upper.foot], ...slope(0, n), [n === upper.south ? WALL + 0.4 : 87, upperY(n - 1) + 0.3]], -14, high);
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
      s.face("floor", [at(g - w, WALL - 2.88, y), at(g + w, WALL - 2.88, y), at(g + w, WALL + 0.6, wallY.ground + 0.05), at(g - w, WALL + 0.6, wallY.ground + 0.05)]);
      u = g + w;
    }
    // Fronts of the pavilions, open at the gates and slanted at the sides to slide past, and the porches between them as far as their glass.
    for (const { k, u: c } of pavilions) {
      const front = k % 2 ? [[2, 0], [2, 1.85], [1.65, 1.85], [1.65, 1.25], [0, 1.25]] : [[2.2, -PROUD], [HALF, 0], [arches.has(k) ? w : 0, 0]];
      for (const side of [-1, 1]) s.fence("wall", front.map(([v, out]) => at(c + side * v, WALL + PROUD + out, -10)), 5.2);
    }
    // Food counters, too high for a jump into the booth.
    for (const c of [-65, -40.8, -13.6, 13.6, 40.8]) {
      wall("block", [c - 4.3, c + 4.3], WALL - 3.49, y, y + 1.7, plain);
      for (const v of [c - 4.3, c + 4.3]) s.face("wall", [at(v, WALL - 3.3, y), at(v, WALL - 0.6, y), at(v, WALL - 0.6, y + 3.3), at(v, WALL - 3.3, y + 3.3)]);
    }
    for (let v = upperWest + 3.2; v < shoulder - 1; v += 6.8) {
      if ([-26.5, 0, 26.5, -52.8, 52.8, -76.5].some((p) => Math.abs(p - v) < 1.6)) continue;
      for (const r of [68.2, 74.6]) post(at(v, r, y), 0.3);
    }
    for (const u of eastColumns) for (const r of [68.6, 76.4]) post(at(u, reach(u, r), y), 0.3);
  }

  /** Low sheets where the seat list has benches, and chairs below Champions, high enough to stop a step down from the row above. Eight places share one, or fewer where the row bends.
   * The short front rows past the turn have none: the only way from the south walk to the stairs down to the field leads over them. */
  function benches() {
    let run: Seat[] = [];
    const solid = ({ kind, section }: Seat) => kind === "bench" || (section >= 125 && section < 200);
    const close = () => {
      if (run.length > 1) {
        const a = run[0], b = run.at(-1)!, l = Math.hypot(b.x - a.x, b.z - a.z), k = 0.12 / l;
        s.fence("block", [[a.x - (b.x - a.x) * k, a.y, a.z - (b.z - a.z) * k], [b.x + (b.x - a.x) * k, b.y, b.z + (b.z - a.z) * k]], 0.85);
      }
      run = [];
    };
    for (const seat of seats()) {
      if (seat.section < 200 && seat.row <= 1 - lower.first && seat.z > centre.z && Math.abs(seat.x - centre.x) > 3.6 * (seat.z - centre.z)) { close(); continue; }
      const last = run.at(-1);
      if (last && (!solid(seat) || seat.row !== last.row || seat.section !== last.section || Math.hypot(seat.x - last.x, seat.z - last.z) > 0.7 || run.length > 8)) {
        const near = solid(seat) && seat.row === last.row && Math.hypot(seat.x - last.x, seat.z - last.z) < 0.7;
        close();
        // The next sheet begins where this one ends.
        if (near) run.push(last);
      }
      if (solid(seat)) run.push(seat);
    }
    close();
  }

  function post([x, y, z]: P3, half: number) {
    s.box("wall", x - half, x + half, y, y + 3, z - half, z + half);
  }

  function north() {
    // Paving at the gate beside Balch and behind the north-west rows.
    // It begins where the ground has come down to it. Beside it the lawn stands higher and carries the walker.
    flat("floor", [[268.6, -38.5], [270.7, -40], [273.5, -45], [274.3, -34.2], [261.3, -30.6], [258.6, -30.7], [258.6, -36], [260.8, -38.2]], -7.62);
    // On to the end wall of the upper tier. West of here the ground itself is as high.
    flat("floor", [[261.8, -31.2], [274.3, -34.7], [274.9, -31.9], [261.8, -29.2]], -7.62);
    flat("floor", [[270.7, -40], [270.7, -55.6], [273.5, -55.5], [273.5, -45]], -7.62);
    flat("floor", [[275.4, suites.north], [275.4, -168.4], [268, -168.8], [266.9, westBack.z0], [westBack.x1, westBack.z0], [westBack.x1, westBack.z1], [270, westBack.z1], [270, suites.north]], westPaving);
    s.box("wall", westBack.x0, westBack.x1, -10, 0, westBack.z0, westBack.z1);
    // The low wall at its north end is a step. Where the lawn beside it is deeper than that, nobody gets over the edge or in under it.
    flat("floor", [[270.3, -167.5], [275.4, -167.5], [275.4, -167.25], [270.3, -167.25]], westPaving + 0.3);
    for (const edge of [[[270.6, -168.7], [268, -168.8], [267.5, -157]], [[275.4, -168.4], [275.4, -167.5], [278.1, -167.5]]]) s.fence("block", edge.map(([x, z]): P3 => [x, -21, z]), 21 + westPaving + 1.6);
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
    // Too high for a jump: from the pit in front and from under the rows there is no way back. The end of the terrace drops 12 m to the ramp.
    s.fence("block", [on(1, 0, fan.y1), ...Array.from({ length: n + 1 }, (_, k) => on(0, k, fan.y0)), on(1, n, fan.y1)], 1.6);
    s.fence("block", terrace[0].map(([x, z]): P3 => [x, fan.y1, z]), 1.6);
    s.fence("wall", terrace[0].map(([x, z]): P3 => [x, -21, z]), 14.4);
    for (let i = 1; i < terrace.length; i++) flat("floor", [terrace[i - 1][0], terrace[i][0], terrace[i][1], terrace[i - 1][1]], fan.y1);
    flat("floor", [terrace[17][1], terrace[18][1], [406.9, -143.1]], fan.y1);
    // Down from the terrace to the level floor, and from there to the street.
    const { steps, stair, floor, corner: tip } = link, y = crossWalk.y;
    flat("floor", tip, fan.y1);
    flat("floor", floor, y);
    flat("floor", [[398, -129.9], [404.7, -129.9], [404.7, -129.5], [398, -129.5]], y);
    // Open ground on two sides of the terrace's end: between the steps and the wall beside them, and a slot between the two stands.
    s.fence("block", [[steps.x0, y, steps.z1], [steps.x1, y, steps.z1], [steps.x1, y, -143.1], [steps.x0, y, -143.1], [steps.x0, y, steps.z1]], 2.7);
    s.fence("block", [[398.3, y, -140.5], [398.3, y, -139.3]], 2.7);
    const slope = (x0: number, x1: number, y0: number, y1: number, za: number, zb: number) => s.face("floor", [[x0, y0, za], [x1, y1, za], [x1, y1, zb], [x0, y0, zb]]);
    slope(steps.x0 - 0.05, steps.x1, fan.y1, y, steps.z0, steps.z1);
    const { x0, x1, x2, x3, z0, z1, mid, foot } = stair;
    slope(x0 - 0.05, x1, y, mid, z0, z1);
    slope(x1, x2, mid, mid, z0, z1);
    slope(x2, x3, mid, foot, z0, z1);
    slope(x3, 415.5, foot, foot, z0, z1);
    s.fence("wall", [[394.5, -21, -139.65], [398.2, -21, -139.65], [398.2, -21, -139.25], [402, -21, -139.25]], 15.5);
    s.fence("wall", [[steps.x0, -21, steps.z1], [steps.x0, -21, -143.1], [406.9, -21, -143.1]], 15.5);
    // Too high for a jump: into the planter, or between the stair and the upper tier, where there is no way out either.
    for (const [stop, high] of [["wall", 14.4], ["block", 15]] as const) {
      s.fence(stop, [[406.9, -21, -143.1], [414.45, -21, -143.1], [414.45, -21, -138.05], [404.75, -21, -138.05], [404.75, -21, z1], [414.2, -21, z1]], high);
      s.fence(stop, [[404.75, -21, z0], [414.2, -21, z0]], high);
    }
    s.fence("wall", [[x3, -21, z1], [x3, -21, -138.05]], 11.7);
    // Champions, which stands west of its survey outline.
    s.fence("wall", ([[383.7, -200.7], [383.7, -192.2], [378.5, -183.9], [377.28, -178.11], [392.48, -170.44], [403.15, -161.15], [406.81, -146.44], [406.9, -143], [433, -143]] as P2[]).map(([x, z]): P3 => [x, -21, z]), 30);
    dalRows();
  }

  /** Dal Ward's stand: terraces on both sides, chairs between them, and the walk along the building. */
  function dalRows() {
    const { west, east, south, walk, bank, terraces } = dalStand, back = -170.65;
    const level = (x0: number, x1: number, z0: number, z1: number, y: number) => flat("floor", [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y);
    const line = (x0: number, z0: number, x1: number, z1: number, y: number, high: number, stop: Stop = "block") => s.fence(stop, [[x0, y, z0], [x1, y, z1]], high);
    for (const [x0, x1] of terraces.blocks) {
      const left = x0 < 330, on = left ? x1 - 0.6 : x0 + 0.6, [c0, c1] = left ? [x0, x1 - 1.25] : [x0 + 1.25, x1];
      for (const [i, { z0, z1, y }] of terraces.steps.entries()) {
        // Out to the rail in front, where people stand to look at the field.
        level(x0 - 0.3, x1 + 0.3, z0 + 0.3, z1, y);
        // The side wall as it is drawn, for the camera. On the ramps one walks right beside it.
        line(left ? west : east, left && i === 4 ? dalSteps.landing[1] : z0, left ? west : east, z1, -21, 21.35 + y, "wall");
        const above = terraces.steps[i - 1];
        if (above) {
          line(c0, z1, c1, z1, y, above.y - y + 0.8, "wall");
          s.face("floor", [[on - 0.65, y, z1 + 1.96], [on + 0.65, y, z1 + 1.96], [on + 0.65, above.y, z1], [on - 0.65, above.y, z1]]);
          // These steps have an open side and nothing behind them. Close both, or a way leads under the next terrace.
          line(left ? c1 : c0, z1 + 1.3, left ? c1 : c0, z1, y, 1.6);
          line(left ? c1 : x0, z1, left ? x1 : c0, z1, y, above.y - y);
          // Side of the terraces by the chairs, too high for a jump. The lowest one meets the walk along the foot.
          line(left ? x1 : x0, Math.min(z0, bank.z0), left ? x1 : x0, z1, y - 2, above.y - y + 3.2);
        }
        line(x0, z0 - 0.9, c0 === x0 ? c1 : x1, z0 - 0.9, y, 0.85);
      }
    }
    const bankLine = [[south, -19.07], [bank.z0, -19.07], [bank.z1, bank.y1], [bank.z1 - 0.3, walk], [back, walk]] as const;
    for (let i = 1; i < bankLine.length; i++) { const [[z0, y0], [z1, y1]] = [bankLine[i - 1], bankLine[i]]; s.face("floor", [[323.2, y0, z0], [349.6, y0, z0], [349.6, y1, z1], [323.2, y1, z1]]); }
    const deep = (bank.z0 - bank.z1) / bank.rows;
    for (const [x0, x1] of bank.blocks) {
      for (let i = 0; i < bank.rows; i++) line(x0, bank.z0 - (i + 0.7) * deep, x1, bank.z0 - (i + 0.7) * deep, bankY(i), 0.8);
      line(x0, bank.z1 - 0.15, x1, bank.z1 - 0.15, walk, 1);
    }
    for (const [x0, x1] of terraces.blocks) level(x0, x1, terraces.steps[0].z1, back, walk);
    line(west, back, east, back, walk - 1, 9, "wall");
    line(west, south + 0.1, east, south + 0.1, -21, 3.05);
    line(west, south + 0.1, east, south + 0.1, -21, 2.05, "wall");
    const { x0, x1, landing, foot, top, low } = dalSteps;
    line(east, south, east, back, -21, 8.8);
    line(west, landing[1], west, back, -21, 8.8);
    level(x0, west + 0.4, landing[0], landing[1], top);
    s.face("floor", [[x0, top, landing[1]], [x1, top, landing[1]], [x1, low, foot], [x0, low, foot]]);
    for (const [z0, z1] of [[landing[0], landing[1]], [landing[1], foot]]) line(x0, z0, x0, z1, -21, 3);
    line(x0, landing[0], west, landing[0], -21, 3);
  }

  function outside() {
    // The columns of the south board and the bison beside Balch stop the walker with rings of their own. These keep the camera out,
    // with a wide berth at the columns, or one of them fills half the picture.
    for (const { x, z } of struts) s.box("lid", x - 0.8, x + 0.8, wallY.ground - 0.5, 4.5, z - 0.44, z + 0.44);
    const [a, , c] = northRings[0];
    s.box("lid", a.x, c.x, wallY.ground - 0.5, wallY.ground + 3.4, a.z, c.z);
    // Sides of the two ramps.
    // The west one has a low wall under the rows, then a bank, and from there on it is a step above the lawn.
    const edge = ramps.west.rows.map(({ x0, z }): P3 => [x0, -21, z]);
    s.fence("wall", [[298.1, -21, -148.2], ...edge.slice(0, 4)], 3);
    s.fence("wall", [[300.7, -21, -164.3], ...edge.slice(3, 5)], 9.5);
    const open = ramps.west.rows.slice(4);
    for (let i = 1; i < open.length; i++) { const [p, q] = [open[i - 1], open[i]]; s.face("floor", [[p.x0, p.y, p.z], [q.x0, q.y, q.z], [q.x0 - 0.35, q.y - 0.5, q.z], [p.x0 - 0.35, p.y - 0.5, p.z]]); }
    s.fence("wall", [[fan.high[0][0], -21, fan.high[0][1]], ...ramps.east.rows.filter(({ z }) => z < -168).map(({ x1, z }): P3 => [x1, -21, z])], 9);
    // Their edges along Dal Ward, where the ground beside the paving is lower.
    s.fence("block", ramps.west.rows.filter(({ z }) => z <= -166).map(({ x1, y, z }): P3 => [x1, y - 1, z]), 3);
    s.fence("block", ramps.east.rows.filter(({ z }) => z <= -168).map(({ x0, y, z }): P3 => [x0, y - 1, z]), 3);
    // Ends of the pit beside the rows, its side by the turf, and the foot of the west ramp under the stand.
    s.fence("wall", [[366.5, -21, -139.7], [377.5, -21, -140.3]], 9);
    s.fence("block", [[366.72, -21, -139.6], [366.72, -21, -148.12], [369.75, -21, -148.12]], 3);
    s.fence("block", [[298.1, -21, -148.12], [304.42, -21, -148.12]], 3);
    // The first rows of the west stand come out over the ramp beside the field wall.
    s.fence("block", [[305.8, -21, -149.35], [304.8, -21, -150.2], [303.6, -21, -151.4]], 3);
    // Two lamp masts on their bases.
    for (const z of [-23.58, -128.06]) s.box("block", 256.6, 258.25, -9, -4, z - 0.85, z + 0.85);
    // Outside edges that follow the survey: the club on the street side, the back of the north rows, and Balch.
    const run = (line: P2[]) => s.fence("wall", line.map(([x, z]): P3 => [x, -21, z]), 30);
    // From the end wall of the east rows, because the survey cuts across them, and straight along the fences at both ends of the undercroft.
    // The survey also counts the bridge to Champions, 19 m above the road.
    run([spotAt(shoulder, 87), undercroft.south, ...outline.slice(33, 69), undercroft.tower, undercroft.north, outline[76]]);
    run(outline.slice(148, 165));
    // The halls beside the bowl as they are drawn. In places they stand in front of their mapped outlines.
    for (const { masses } of [balch.plan, champions, dalWardHall, practice.plan])
      for (const { outline: line, foot = -21 } of masses) if (foot < 0) s.fence("wall", [...line, line[0]].map(([x, z]): P3 => [x, foot, z]), 9 - foot);
    // The club is drawn in front of its survey in places: the south tower and its wing, the towers with the portal, the north tower, and two pale gates.
    run([[422.9, 0.2], [415.7, 6.3], [424.9, 11.3], [433.7, 12.4], [438.4, 3.4], [438.6, -6.4], [442, -16.6]]);
    run([[447, -46.3], [447.9, -46.3], [447.9, -52.3], [451.1, -52.3], [451.1, -75.9], [449, -75.9]]);
    run([[450.6, -121.2], [450.6, -132.7], [436.2, -132.7]]);
    for (const z of [-28, -107]) s.box("wall", 450.3, 451.2, -21, -7.2, z - 2.7, z + 2.7);
  }
}
