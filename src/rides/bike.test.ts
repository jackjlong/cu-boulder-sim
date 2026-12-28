import assert from "node:assert/strict";
import { test } from "node:test";
import { bicycleSize } from "../people/postures.ts";
import { bone, place, rest } from "../people/skeleton.ts";
import { bike, createBike, createLegs } from "./bike.ts";
import { onBike } from "./pose.ts";

const pedalling = { go: 1, steer: 0, fast: false, lift: 0 };
test("the bike rides the same at 30 and 144 frames a second, and its legs turn with the wheels", () => {
  const ends = [30, 144].map((hz) => {
    const ride = createBike({ rings: [], nearTrunks: [], elevationAt: () => 0 });
    ride.place(0, 0, 0);
    let turns = 0,
      phase = ride.legs.phase;
    for (let i = 0; i < 6 * hz; i++) {
      ride.update(1 / hz, { ...pedalling, fast: i > 3 * hz, steer: i > 5 * hz ? 1 : 0 });
      turns += (ride.legs.phase - phase + 1) % 1;
      phase = ride.legs.phase;
    }
    assert(ride.state.speed > 11.5 && ride.legs.standing > 0.95 && ride.legs.foot < 0.01, "it sprints standing up");
    return { x: ride.state.x, z: ride.state.z, turns };
  });
  assert(Math.hypot(ends[0].x - ends[1].x, ends[0].z - ends[1].z) < 0.6 && Math.abs(ends[0].turns - ends[1].turns) < 0.4);
  assert(ends[0].turns > 4 && ends[0].turns < 10, "a cadence that legs can follow");
});

test("the bike coasts a long way, runs on down a hill, slows on grass and stops in a few metres", () => {
  const go = (world: Partial<Parameters<typeof createBike>[0]>, start: number, input: typeof pedalling, seconds: number) => {
    const ride = createBike({ rings: [], nearTrunks: [], elevationAt: () => 0, ...world });
    ride.place(0, 0, 0);
    ride.state.speed = start;
    for (let i = 0; i < seconds * 60; i++) ride.update(1 / 60, input);
    return ride;
  };
  const coast = { ...pedalling, go: 0 };
  assert(go({}, 8, coast, 4).state.speed > 5, "it coasts");
  const hill = go({ elevationAt: (_x, z) => z * 0.1 }, 6, coast, 12).state.speed;
  assert(hill > bike.cruise + 1.5 && hill < 16, `${hill} m/s down a hill of one in ten`);
  const up = go({ elevationAt: (_x, z) => -z * 0.1 }, 0, pedalling, 10).state.speed;
  assert(up > 5 && up < bike.cruise - 0.3, `${up} m/s up it`);
  assert(go({ pavedAt: () => -9 }, 0, pedalling, 6).state.speed <= bike.lawn);
  const stop = go({}, 12, { ...pedalling, go: -1 }, 1.5).state;
  assert(stop.speed <= 0 && Math.hypot(stop.x, stop.z) < 9, "it brakes from a sprint within 9 m");
});

test("a hop clears the ground and lands again, and a bike at full speed does not pass a wall", () => {
  const ride = createBike({ rings: [], nearTrunks: [], elevationAt: () => 0 });
  ride.place(0, 0, 0);
  ride.hop();
  let top = 0;
  for (let i = 0; i < 60; i++) {
    ride.update(1 / 60, pedalling);
    top = Math.max(top, ride.state.y);
  }
  assert(top > 0.3 && top < 0.55 && !ride.state.airborne && ride.state.y < 0.05);
  const wall = [{ x: -20, z: -40 }, { x: 20, z: -40 }, { x: 20, z: -39.7 }, { x: -20, z: -39.7 }];
  for (const yaw of [0, 0.6]) {
    const fast = createBike({ rings: [wall], nearTrunks: [], elevationAt: () => 0 });
    fast.place(0, 0, yaw);
    for (let i = 0; i < 6 * 30; i++) {
      fast.update(1 / 30, { ...pedalling, fast: true });
      if (Math.abs(fast.state.x) < 20) assert(fast.state.z > -39.7, "through the wall");
    }
  }
});

test("feet stay on the pedals, hands on the grips and the rider over the saddle, however the bike rocks", () => {
  for (const standing of [0, 1])
    for (const steer of [-0.4, 0, 0.4])
      for (let phase = 0; phase < 1; phase += 0.05) {
        const { at } = place(onBike({ phase, standing, foot: 0, roll: 0, steer, speed: 8 }));
        for (const [name, k] of [["footL", -1], ["footR", 1]] as const) {
          const w = phase * Math.PI * 2 + (k > 0 ? Math.PI : 0);
          const [x, y, z] = at[bone[name]];
          const { crank, axle, pedals } = bicycleSize;
          assert(Math.abs(x - k * 0.11) < 0.04 && Math.abs(y - (axle + Math.cos(w) * crank)) < 0.16 && Math.abs(z - (pedals + 0.055 + rest[bone.footL * 3 + 2] - Math.sin(w) * crank)) < 0.03, `${name} at ${phase.toFixed(2)} standing ${standing}`);
        }
        assert(at[bone.pelvis][1] > bicycleSize.saddle.y + 0.04);
      }
});

test("another player's legs follow from the speed alone", () => {
  const { legs, update } = createLegs();
  const seen: number[] = [];
  for (let i = 0; i < 180; i++) update(1 / 60, Math.min(12, i * 0.1)), seen.push(legs.phase);
  assert(new Set(seen.map((v) => v.toFixed(2))).size > 60 && legs.standing > 0.8 && legs.foot < 0.01);
  for (let i = 0; i < 180; i++) update(1 / 60, Math.max(0, 12 - i * 0.12));
  assert(legs.foot > 0.95 && legs.standing < 0.05, "a foot goes down at rest");
});
