import assert from "node:assert/strict";
import test from "node:test";
import { sit, type Seat } from "./postures.ts";
import { bone, place, spin, type Placed, type Vec } from "./skeleton.ts";

const doings = ["rest", "phone", "read", "talk"] as const, legs = ["even", "ahead", "crossed"] as const;
const apart = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const seats: Seat[] = [0.45, 0.67].flatMap((height) => doings.flatMap((doing) => legs.map((l) => ({ height, doing, legs: l }))));
function each(seat: Seat, look: (now: Placed, before: Placed, t: number) => void) {
  const loop = seat.doing === "talk" ? 8 : 16;
  let before = place(sit(0, seat));
  for (let i = 1; i <= loop * 30; i++) {
    const now = place(sit(i / 30, seat));
    look(now, before, i / 30);
    before = now;
  }
}

test("sitters stay on the seat with their feet still, move smoothly and loop without a jump", () => {
  for (const seat of seats) {
    const name = JSON.stringify(seat), start = place(sit(0, seat));
    each(seat, (now, before, t) => {
      assert.ok(Math.abs(now.at[bone.pelvis][1] - seat.height! - 0.098) < 1e-9 && Math.abs(now.at[bone.pelvis][0]) < 0.015, name);
      for (const foot of [bone.footL, bone.footR]) assert.ok(apart(now.at[foot], start.at[foot]) < 1e-6, `${name}: a foot slides at ${t}`);
      for (const joint of [bone.head, bone.handL, bone.handR]) assert.ok(apart(now.at[joint], before.at[joint]) < 0.8 / 30, `${name}: jumps at ${t}`);
    });
    const end = place(sit(seat.doing === "talk" ? 8 : 16, seat));
    end.at.forEach((p, i) => assert.ok(apart(p, start.at[i]) < 1e-6, name + " does not loop"));
    end.turns.forEach((q, i) => assert.ok(Math.abs(q.reduce((sum, v, k) => sum + v * start.turns[i][k], 0)) > 1 - 1e-9, name + " does not loop"));
  }
});

test("hands and knees go round a table top", () => {
  for (const seat of seats) {
    const top = seat.height! + 0.28, under = seat.height! + 0.24;
    each(seat, (now, _before, t) => {
      for (const [k, hand] of [[-1, bone.handL], [1, bone.handR]]) {
        const knuckles = now.at[hand + 1], tip = spin(now.turns[hand + 1], [0.055 * k, -0.08, -0.008]);
        for (const [, y, z] of [now.at[hand], knuckles, [knuckles[0] + tip[0], knuckles[1] + tip[1], knuckles[2] + tip[2]]])
          assert.ok(z > -0.24 || y > top || y < under, `${JSON.stringify(seat)}: a hand is in the table at ${t}`);
      }
      for (const knee of [bone.shinL, bone.shinR]) assert.ok(now.at[knee][1] < seat.height! + 0.2, JSON.stringify(seat));
    });
  }
});

test("a talker with crossed legs mostly listens while the other speaks", () => {
  // The food court seats its first pair 1.7 s apart.
  const raised = (t: number, l: "even" | "crossed") => place(sit(t, { doing: "talk", legs: l })).at[bone.handR][1] > 0.85;
  let both = 0, one = 0;
  for (let t = 0; t < 8; t += 0.1) {
    const a = raised(t, "even"), b = raised(t + 1.7, "crossed");
    if (a && b) both++;
    else if (a || b) one++;
  }
  assert.ok(one > 40 && both === 0, `${one} apart, ${both} together`);
});
