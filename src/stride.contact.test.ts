import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { RUN, WALK, advance, createJump } from "./motion.ts";
import { ANKLE, BALL, HEEL, bone, place, spin } from "./people/skeleton.ts";
import { createStride } from "./stride.ts";

type Height<T> = (x: number, z: number) => T;
type Ground = { grade: Height<number>; treads: Height<number | null> };
const RISE = 0.155, GOING = 0.34, STEPS = 12;
const level: Ground = { grade: () => 0, treads: () => null };
const ramp: Ground = { grade: (_x, z) => -z * 0.1, treads: () => null };
/** Twelve steps from z = -2, up or down, with level ground at both ends. */
function flight(way: 1 | -1): Ground {
  const along = (z: number) => (-z - 2) / GOING;
  const height = (n: number) => way * RISE * Math.max(0, Math.min(STEPS, n));
  return {
    grade: (_x, z) => height(along(z)),
    treads: (_x, z) => along(z) <= -1 || along(z) > STEPS ? null : height(Math.ceil(along(z))),
  };
}

/** Drive the real acceleration and jump, and measure the drawn soles after the legs are solved. */
function measure(hz: number, seconds: number, { grade, treads }: Ground, command: (t: number) => [x: number, z: number], jumpAt = Infinity) {
  const group = new Group(), stride = createStride(group, grade, treads), jump = createJump();
  const v = { x: 0, z: 0 }, empty = { rings: [], nearTrunks: [] };
  const under = (x: number, z: number) => treads(x, z) ?? grade(x, z);
  const worst = { slide: 0, gap: 0, hips: 9, landing: 0 };
  // The first frame after a spawn or teleport only resets the figure. Its legs are solved from the next one on.
  for (let i = 0; i < 2; i++) stride.animate(1 / hz, 0);
  let before: { heel: number[]; ball: number[]; ankle: number[]; down: boolean }[] | undefined, jumped = false;
  for (let i = 0; i < hz * seconds; i++) {
    const t = i / hz;
    if (!jumped && t >= jumpAt) { jump.begin(); jumped = true; }
    const flying = jump.airborne;
    jump.update(1 / hz);
    const [x, z] = command(t);
    advance(group.position, v, { x, z }, 1 / hz, empty);
    group.position.y = grade(group.position.x, group.position.z) + jump.height;
    const { pose, facing } = stride.animate(1 / hz, Math.hypot(v.x, v.z), jump.height);
    const rig = place(pose), c = Math.cos(facing), s = Math.sin(facing), plants = stride.feet();
    const feet = [bone.footL, bone.footR].map((joint, k) => {
      const point = (up: number, ahead: number) => {
        const o = spin(rig.turns[joint], [0, up, -ahead]);
        const [px, py, pz] = rig.at[joint].map((n, j) => n + o[j]);
        return [px * c + pz * s + group.position.x, py + group.position.y, pz * c - px * s + group.position.z];
      };
      return { heel: point(-ANKLE, -HEEL), ball: point(-ANKLE, BALL), ankle: point(0, 0), down: plants[k].down && !jump.height };
    });
    if (before) feet.forEach((foot, k) => {
      const old = before![k];
      if (flying && !jump.airborne) worst.landing = Math.max(worst.landing, Math.hypot(...foot.ankle.map((n, j) => n - old.ankle[j])));
      if (!foot.down) return;
      // The lower end of the sole rests on the ground, neither floating nor sunk.
      worst.gap = Math.max(worst.gap, Math.abs(Math.min(...[foot.heel, foot.ball].map((p) => p[1] - under(p[0], p[2])))));
      // A foot rolls about its heel or its ball, so one of them holds still.
      if (old.down) worst.slide = Math.max(worst.slide, Math.min(...(["heel", "ball"] as const).map((end) => Math.hypot(foot[end][0] - old[end][0], foot[end][2] - old[end][2]))));
    });
    worst.hips = Math.min(worst.hips, pose.pelvis[1]);
    before = feet;
  }
  return worst;
}

const rates = [30, 60, 120];
const weave = (speed: number, turn: number) => (t: number): [number, number] => [Math.sin(t * turn) * speed, -Math.cos(t * turn) * speed];

for (const [name, speed] of [["walking", WALK], ["running", RUN]] as const) {
  test(`${name} soles stay put on flights, their landings and turns over a slope`, () => {
    for (const hz of rates) for (const [place, ground, command] of [
      ["up", flight(1), () => [0, -speed]],
      ["down", flight(-1), () => [0, -speed]],
      ["up at an angle", flight(1), () => [speed * 0.5, -speed * 0.866]],
      ["down at an angle", flight(-1), () => [speed * 0.5, -speed * 0.866]],
      ["turning on a ramp", ramp, weave(speed, 2.2)],
      ["turning on the level", level, weave(speed, 2.2)],
    ] as [string, Ground, (t: number) => [number, number]][]) {
      const { slide, gap } = measure(hz, 5, ground, command);
      assert.ok(slide < 0.001, `${place} at ${hz} Hz: slid ${slide} m`);
      assert.ok(gap < 0.001, `${place} at ${hz} Hz: ${gap} m off the ground`);
    }
  });
}

test("stopping or turning back on a flight never leaves the hips hanging from a far foot", () => {
  for (const hz of rates) {
    const stop = (speed: number) => (t: number): [number, number] => [0, t % 1.1 < 0.7 ? -speed : 0];
    const back = (t: number): [number, number] => [0, t % 1.7 < 1.1 ? -WALK : WALK];
    for (const [name, way, command] of [["running up", 1, stop(RUN)], ["running down", -1, stop(RUN)], ["turning back", -1, back]] as const) {
      const { hips } = measure(hz, 6, flight(way), command);
      assert.ok(hips > 0.6, `${name} at ${hz} Hz: hips at ${hips} m`);
    }
  }
});

test("a moving jump lands on a foot that keeps its place while the other swings through", () => {
  for (const speed of [WALK, RUN]) for (const hz of rates) for (let i = 0; i < 8; i++) {
    const { landing, slide, gap } = measure(hz, 2.5, level, () => [0, -speed], 0.7 + i * 0.05);
    // Body travel over the frame, plus what the feet close as they touch down.
    const most = speed * 1.5 / hz + 0.05 + 1 / hz;
    assert.ok(landing < most, `${speed} m/s at ${hz} Hz: a foot moved ${landing} m on landing, limit ${most}`);
    assert.ok(slide < 0.001 && gap < 0.001, `slid ${slide} m, ${gap} m off the ground`);
  }
});
