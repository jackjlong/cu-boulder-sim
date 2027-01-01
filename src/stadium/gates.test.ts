import assert from "node:assert/strict";
import { test } from "node:test";
import { streetView, wallGates } from "./gates.ts";
import { Kit } from "./kit.ts";
import { centre, outsideGate4, seats, type P3 } from "./plan.ts";
import { WALL, wallY } from "./rim.ts";
import { streetWall } from "./street.ts";

const fans = [...seats()];
/** Triangles of the wall with its closed windows and doors, and the box round each. */
const stones = (() => {
  const kit = new Kit(), list: { at: number[]; low: number[]; high: number[] }[] = [];
  streetWall(kit);
  for (const { point } of kit.buckets.values())
    for (let i = 0; i < point.length; i += 9) {
      const at = point.slice(i, i + 9), side = (pick: (...v: number[]) => number) => [0, 1, 2].map((k) => pick(at[k], at[k + 3], at[k + 6]));
      list.push({ at, low: side(Math.min), high: side(Math.max) });
    }
  return list;
})();
/** Whether a stone stands between two places, or the street in front of the wall. */
function blocked(from: P3, to: P3) {
  const d = to.map((v, k) => v - from[k]), down = (wallY.ground - from[1]) / d[1];
  if (down > 0 && down < 1 && Math.hypot(from[0] + d[0] * down - centre.x, from[2] + d[2] * down - centre.z) > WALL) return true;
  const low = from.map((v, k) => Math.min(v, to[k])), high = from.map((v, k) => Math.max(v, to[k]));
  return stones.some(({ at: [ax, ay, az, bx, by, bz, cx, cy, cz], low: l, high: h }) => {
    if (l.some((v, k) => v > high[k]) || h.some((v, k) => v < low[k])) return false;
    const e = [bx - ax, by - ay, bz - az], f = [cx - ax, cy - ay, cz - az], s = [from[0] - ax, from[1] - ay, from[2] - az];
    const p = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], det = e[0] * p[0] + e[1] * p[1] + e[2] * p[2];
    if (Math.abs(det) < 1e-9) return false;
    const u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det, q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]];
    const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det, t = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det;
    return u >= 0 && v >= 0 && u + v <= 1 && t > 0 && t < 1;
  });
}
const plaza = { x: outsideGate4[0], y: -5.4, z: outsideGate4[1] + 3.5 };

test("from the plaza the street wall hides nearly the whole crowd", () => {
  const hidden = streetView(plaza)!, left = fans.filter((f) => !hidden(f.x, f.y, f.z));
  assert(left.length < 2500, `${left.length} of ${fans.length} fans are still drawn`);
});

test("only fans behind stone are left out", () => {
  const eyes = [
    plaza, { ...plaza, x: 352, z: 47 }, { ...plaza, x: 306, z: 52 }, { x: 371, y: -6.3, z: 41 }, { x: 262, y: -5, z: 8 }, { x: 402, y: -6, z: 30 },
    { x: 336.3, y: 1.9, z: 84 }, { x: 318, y: -1, z: 132 }, { x: 250, y: 2, z: 120 }, { x: 430, y: 0, z: 90 }, { x: 336.3, y: -6, z: 34 },
  ];
  // The crowd is only chosen again when the eye has moved by 0.77 m. Until then the choice has to hold.
  const steps: P3[] = [[0, 0, 0], [0.77, 0, 0], [-0.77, 0, 0], [0, 0.77, 0], [0, -0.77, 0], [0, 0, 0.77], [0, 0, -0.77]];
  eyes.forEach((eye, n) => {
    const hidden = streetView(eye);
    assert(hidden, `no test for the eye at ${eye.x}, ${eye.z}`);
    for (let i = n; i < fans.length; i += 239) {
      const { x, y, z } = fans[i], step = steps[i % steps.length], from: P3 = [eye.x + step[0], eye.y + step[1], eye.z + step[2]];
      if (hidden(x, y, z)) for (const up of [0.3, 1.2, 2.2]) assert(blocked(from, [x, y + up, z]), `from ${from} the fan at ${x.toFixed(1)}, ${z.toFixed(1)} can be seen`);
    }
  });
});

test("fans behind an open gate and above the wall stay", () => {
  // Straight in through each arch at the height of a walker's eyes.
  for (const { u, at, out } of wallGates) {
    const eye = { x: at[0] + out[0] * 12, y: wallY.ground + 1.7, z: at[1] + out[1] * 12 }, hidden = streetView(eye)!;
    const ahead = fans.filter((f) => Math.abs((f.x - at[0]) * out[1] - (f.z - at[1]) * out[0]) < 2 && f.y < -12);
    assert(ahead.length > 20 && ahead.every((f) => !hidden(f.x, f.y, f.z)), `gate at ${u} degrees`);
  }
  assert.equal(streetView({ x: centre.x, y: 9, z: 60 }), undefined, "from the air");
  assert.equal(streetView({ x: centre.x, y: -6, z: centre.z + WALL - 4 }), undefined, "inside");
  assert.equal(streetView({ x: 300, y: -6, z: -230 }), undefined, "from the north");
});
