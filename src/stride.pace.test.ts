import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { RUN, WALK, advance } from "./motion.ts";
import { strideAt } from "./people/gait.ts";
import { bone, place } from "./people/skeleton.ts";
import { createStride } from "./stride.ts";

const rates = [30, 60, 120], moments = Array.from({ length: 16 }, (_, i) => 1 + i * 0.05);
const RISE = 0.155, GOING = 0.34, STEPS = 12;
type Height<T> = (x: number, z: number) => T;
const level: [Height<number>, Height<number | null>] = [() => 0, () => null];
/** Twelve steps from z = -2, up or down, with level ground at both ends. */
function flight(way: 1 | -1): typeof level {
  const along = (z: number) => (-z - 2) / GOING, height = (n: number) => way * RISE * Math.max(0, Math.min(STEPS, n));
  return [(_x, z) => height(along(z)), (_x, z) => along(z) <= -1 || along(z) > STEPS ? null : height(Math.ceil(along(z)))];
}

/** Drive the real acceleration. Gives the fastest drawn ankle in metres a second, the lowest hips and the longest time off the ground. */
function drive(hz: number, seconds: number, [grade, treads]: typeof level, command: (t: number) => [x: number, z: number]) {
  const group = new Group(), stride = createStride(group, grade, treads), v = { x: 0, z: 0 };
  const worst = { ankle: 0, low: 9, air: 0 };
  let before: number[][] | undefined, air = 0;
  for (let i = 0; i < hz * seconds; i++) {
    const [x, z] = command(i / hz);
    advance(group.position, v, { x, z }, 1 / hz, { rings: [], nearTrunks: [] });
    group.position.y = grade(group.position.x, group.position.z);
    const { pose, facing } = stride.animate(1 / hz, Math.hypot(v.x, v.z)), rig = place(pose);
    const c = Math.cos(facing), s = Math.sin(facing), p = group.position;
    const ankles = [bone.footL, bone.footR].map((joint) => { const [x, y, z] = rig.at[joint]; return [x * c + z * s + p.x, y + p.y, z * c - x * s + p.z]; });
    if (i < 2) continue;
    if (before) ankles.forEach((at, k) => { worst.ankle = Math.max(worst.ankle, Math.hypot(...at.map((n, j) => n - before![k][j])) * hz); });
    worst.low = Math.min(worst.low, pose.pelvis[1]);
    air = stride.feet().some((foot) => foot.down) ? 0 : air + 1 / hz;
    worst.air = Math.max(worst.air, air);
    before = ankles;
  }
  return worst;
}

test("ankle speed stays bounded on level stops, restarts and turns at 30, 60 and 120 Hz", () => {
  for (const speed of [WALK, RUN]) for (const hz of rates) for (const t of moments) {
    // The fastest swing of the steady gait, with a little room.
    const most = speed === RUN ? 14.5 : 8;
    const stop = drive(hz, 2.6, level, (now) => [0, now < t ? -speed : 0]);
    assert.ok(stop.low > 0.77, `hips at ${stop.low} in a stop from ${speed} m/s at ${t}, ${hz} Hz`);
    assert.ok(stop.air < 0.25, `${stop.air} s in the air in a stop`);
    const again = drive(hz, 2.6, level, (now) => [0, now < t || now > t + 0.25 ? -speed : 0]);
    const turns = [Math.PI / 2, Math.PI].map((a) => drive(hz, 2.6, level, (now) => now < t ? [0, -speed] : [Math.sin(a) * speed, -Math.cos(a) * speed]));
    for (const { ankle } of [stop, again, ...turns]) assert.ok(ankle < most, `${speed} m/s at ${t}, ${hz} Hz: ankle at ${ankle} m/s`);
  }
});

test("stopping or turning back on a flight keeps the hips up", () => {
  for (const speed of [WALK, RUN]) for (const hz of rates) for (const way of [1, -1] as const) for (let k = 0; k < 12; k++) {
    const stop = drive(hz, 4, flight(way), (t) => [0, (t + k * 0.09) % 1.1 < 0.7 ? -speed : 0]);
    const back = drive(hz, 4, flight(way), (t) => [0, (t + k * 0.14) % 1.7 < 1.1 ? -speed : speed]);
    for (const { low } of [stop, back]) assert.ok(low > 0.65, `${speed} m/s, ${way > 0 ? "up" : "down"} at ${hz} Hz: hips at ${low}`);
  }
});

test("a 2.3 m/s walk keeps a foot on a long flight", () => {
  for (const hz of rates) for (const way of [1, -1]) {
    const group = new Group(), rise = RISE / GOING;
    const stride = createStride(group, (_x, z) => -z * way * rise, (_x, z) => Math.ceil(-z * way / GOING) * RISE);
    for (let i = 0; i < hz * 6; i++) {
      group.position.z = -i * 2.3 / hz;
      group.position.y = -group.position.z * way * rise;
      stride.animate(1 / hz, 2.3);
      if (i > hz) assert.ok(stride.feet().some((foot) => foot.down), `both feet off a flight at ${i / hz} s, ${hz} Hz`);
    }
  }
});

test("a 7.1 m/s sprint lengthens its steps rather than hurrying them", () => {
  const cadence = 120 * 7.1 / (strideAt(7.1) * 0.94);
  assert.ok(cadence > 210 && cadence < 235, `${cadence} steps a minute`);
});
