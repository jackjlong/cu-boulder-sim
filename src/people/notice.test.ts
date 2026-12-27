import assert from "node:assert/strict";
import test from "node:test";
import { campusWorld } from "../testWorld.ts";
import { gaitPose } from "./gait.ts";
import { attend, bearing, lookAside, lookUp, speaker, speaking, strollLook, strollSpeaker, unaware, type Notice, type Scene } from "./notice.ts";
import { createPaths, createWalkers, uphill, type Ground, type Walker } from "./paths.ts";
import { walkHolding } from "./postures.ts";
import { bone, newPlaced, place } from "./skeleton.ts";

const DT = 1 / 30;
const scene = (over: Partial<Scene> = {}): Scene => ({ time: 0, dt: DT, x: 0, z: 0, yaw: 0, own: 3, you: { x: 500, z: 500 }, met: null, bend: 0, friend: 0, ahead: false, phone: false, ...over });
/** A straight walk, `rise` metres up for each metre along it, with nothing beside it. */
const straight = (rise = 0) => createPaths({ rings: [], trunks: [], walks: [[[-60, 0], [60, 0]]], elevationAt: (x: number) => x * rise } as Ground);
function put(w: Walker, x: number, toward: 1 | -1, more: Partial<Walker> = {}) {
  // Edge 0 goes from node 0 in the west to node 1 in the east.
  Object.assign(w, { on: true, edge: 0, then: 0, to: toward > 0 ? 1 : 0, along: toward > 0 ? x + 60 : 60 - x, x, z: 0.3 * toward, yaw: -toward * Math.PI / 2, lane: 0.3, shift: 0, pace: 1.35, speed: 1.35, busy: false, ...more });
}
/** Two walkers alone on the straight walk. The first step fills the walk, so they are put in place after it. */
function two(paths = straight(), walk = 2) {
  const far = { x: 0, z: 40 }, walkers = createWalkers(paths, { walk, run: 0, ride: 0, seed: 5 });
  walkers.step(DT, far);
  for (const w of walkers.people) w.on = false;
  return { people: walkers.people, step: () => walkers.step(DT, far) };
}

test("a turned head leaves the stride alone", () => {
  for (const side of [-1, 1]) for (let i = 0; i < 12; i++) {
    const base = gaitPose(i / 12, 1.35), pose = lookAside(base, side), a = place(base, newPlaced()), b = place(pose, newPlaced());
    for (const k of [bone.footL, bone.footR, bone.handL, bone.handR, bone.chest]) assert.deepEqual(b.at[k], a.at[k]);
    assert.notDeepEqual(pose.turns[bone.head], base.turns[bone.head]);
  }
  const phone = walkHolding(0.3, 1.2, "phone"), up = lookUp(phone, gaitPose(0.3, 1.2));
  assert.deepEqual(up.turns[bone.armR], phone.turns[bone.armR]);
  assert.notDeepEqual(up.turns[bone.head], phone.turns[bone.head]);
});

test("bearings and head turns are to the right side", () => {
  assert.ok(Math.abs(bearing(0, 0, 0, { x: 1, z: 0 }) - Math.PI / 2) < 1e-9);
  // Yaw turns to the left, so someone who faces -x has -z on their right.
  assert.ok(Math.abs(bearing(0, 0, Math.PI / 2, { x: 0, z: -1 }) - Math.PI / 2) < 1e-9);
  const nose = (side: number) => { const q = lookAside(gaitPose(0, 1.35), side).turns[bone.head], o = gaitPose(0, 1.35).turns[bone.head]; return q[1] - o[1]; };
  assert.ok(nose(1) < 0 && nose(-1) > 0);
});

test("people glance at the player once and look on", () => {
  const n: Notice = unaware(), you = { x: 2.5, z: -3.5 };
  let looked = 0, step = 0, side = 0;
  for (let i = 0; i < 300; i++) {
    const before = n.turned;
    attend(n, scene({ time: i * DT, you }));
    step = Math.max(step, Math.abs(n.turned - before));
    if (n.turned > 0) { looked += DT; side = n.side; }
    assert.ok(Math.abs(n.gaze) <= 1);
  }
  assert.equal(side, 1);
  assert.ok(looked > 1 && looked < 2.6, `looked for ${looked} s`);
  assert.ok(step < 0.1, "the head snaps");
  assert.equal(n.turned, 0);
});

test("a head never jumps from one side to the other", () => {
  const n = unaware();
  let side = 0, before = 0;
  for (let i = 0; i < 400; i++) {
    attend(n, scene({ time: i * DT, bend: Math.floor(i / 23) % 2 ? 1 : -1 }));
    if (n.side !== side) assert.ok(before < 0.1 && n.turned < 0.1, "changed sides while turned");
    side = n.side; before = n.turned;
  }
});

test("walkers know the corner ahead before they get to it", () => {
  const paths = createPaths({ rings: [], trunks: [], walks: [[[-30, 0], [0, 0], [0, 30]]], elevationAt: () => 0 } as Ground);
  const { people, step } = two(paths, 1), w = people[0];
  put(w, -12, 1, { along: 18, corner: Math.PI / 2, then: 1 });
  w.to = 1;
  let first = NaN;
  for (let i = 0; i < 400 && w.edge === 0; i++) { step(); if (w.bend && Number.isNaN(first)) first = w.x; }
  // East and then south, toward +z, is a turn to the right.
  assert.ok(first < -2 && first > -5, `first looked at ${first} m`);
  assert.equal(w.edge, 1);
});

test("two people head on pass without touching or stopping", () => {
  for (const gap of [-0.3, -0.1, 0, 0.1, 0.3]) {
    const { people: [a, b], step } = two();
    put(a, -9, 1, { z: 0, lane: 0 });
    put(b, 9, -1, { z: gap, lane: -gap });
    let near = 9, slowest = 9;
    for (let i = 0; i < 360; i++) { step(); near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z)); slowest = Math.min(slowest, a.speed, b.speed); }
    assert.ok(a.x > 3 && b.x < -3, "they did not pass");
    assert.ok(near > 0.45, `${near} m apart from ${gap}`);
    assert.ok(slowest > 0.7, `slowed to ${slowest} m/s from ${gap}`);
  }
});

test("where ways cross one eases off and the other walks on", () => {
  const paths = createPaths({ rings: [], trunks: [], walks: [[[-40, 0], [40, 0]], [[3, -40], [3, 40]]], elevationAt: () => 0 } as Ground);
  const { people: [a, b], step } = two(paths);
  put(a, -5, 1, { along: 35, to: 1, z: 0, lane: 0 });
  // Down the other walk, to reach the crossing at about the same time.
  Object.assign(b, { on: true, edge: 1, then: 1, to: 3, along: 32.3, x: 3, z: -7.7, yaw: Math.PI, lane: 0, shift: 0, pace: 1.35, speed: 1.35, busy: false });
  const slow = [9, 9];
  let near = 9;
  for (let i = 0; i < 260; i++) { step(); slow[0] = Math.min(slow[0], a.speed); slow[1] = Math.min(slow[1], b.speed); near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z)); }
  assert.ok(near > 0.5, `${near} m apart`);
  assert.ok(Math.min(...slow) < 1.15 && Math.max(...slow) > 1.2, `slowest ${slow}`);
});

test("a friend drops behind for someone coming and catches up again", () => {
  const d = straight(), seed = [...Array(60).keys()].find((k) => createWalkers(d, { walk: 3, run: 0, ride: 0, seed: k }).people[1].leader)!;
  const walkers = createWalkers(d, { walk: 3, run: 0, ride: 0, seed }), [a, friend, b] = walkers.people, far = { x: 0, z: 40 };
  walkers.step(DT, far);
  put(a, -9, 1);
  put(friend, -9, 1, { z: a.z + friend.beside });
  // In the friend's way.
  put(b, 9, -1, { z: a.z + friend.beside, lane: -(a.z + friend.beside) });
  b.leader = null;
  let file = 0, near = 9, back = 0;
  for (let i = 0; i < 420; i++) {
    const x = friend.x;
    walkers.step(DT, far);
    file = Math.max(file, a.file);
    near = Math.min(near, Math.hypot(b.x - friend.x, b.z - friend.z));
    if (friend.x < x - 0.002) back++;
  }
  assert.ok(file > 0.5, `${file} behind`);
  assert.ok(near > 0.4, `${near} m from the friend`);
  assert.equal(back, 0, "the friend walked backwards");
  assert.equal(a.file, 0);
  assert.ok(Math.abs(Math.hypot(a.x - friend.x, a.z - friend.z) - 0.62) < 0.12, "side by side again");
});

test("a climb slows people a little and a phone does too", () => {
  assert.equal(uphill(0), 1);
  assert.equal(uphill(-0.05), 1);
  assert.ok(uphill(0.08) < 0.92 && uphill(0.5) >= 0.75 && uphill(-0.5) >= 0.75);
  const pace = (rise: number, busy = false) => {
    const { people: [a], step } = two(straight(rise), 1);
    put(a, -40, 1, { busy });
    const x = a.x;
    for (let i = 0; i < 900; i++) step();
    return (a.x - x) / 30;
  };
  const flat = pace(0);
  assert.ok(Math.abs(flat - 1.35) < 0.06, `${flat} m/s`);
  assert.ok(pace(0.08) < flat * 0.93);
  assert.ok(pace(0, true) < flat * 0.92);
});

test("one of a group speaks at a time, and nobody talks alone", () => {
  assert.equal(speaker(4, 9, 1), -1);
  for (const many of [2, 3, 4]) {
    const turns = Array.from({ length: many }, () => 0);
    for (let n = 0; n < 400; n++) turns[speaker(n, 77, many)]++;
    for (const t of turns) assert.ok(t > 400 / many / 2, `${turns}`);
    let last = Array.from({ length: many }, (_, who) => speaking(0, who, 77, many));
    for (let i = 1; i < 6000; i++) {
      const now = last.map((_, who) => speaking(i * DT, who, 77, many));
      assert.ok(Math.abs(now.reduce((a, b) => a + b, 0) - 1) < 1e-9);
      now.forEach((v, k) => assert.ok(Math.abs(v - last[k]) < 0.12, "a pose snaps"));
      last = now;
    }
  }
  let listener = 0, talker = 0, quiet = 0;
  for (let i = 0; i < 4000; i++) {
    const t = i * 0.4, who = strollSpeaker(t, 12);
    if (who < 0) { quiet++; continue; }
    if (strollLook(t, 12, who as 0 | 1)) talker++;
    if (strollLook(t, 12, (1 - who) as 0 | 1)) listener++;
  }
  assert.ok(quiet > 200 && listener > talker * 1.3, `${listener} ${talker} ${quiet}`);
});

test("on the real walks people rarely walk through each other", () => {
  const paths = createPaths({ ...campusWorld, elevationAt: () => 0 } as unknown as Ground), walkers = createWalkers(paths), people = walkers.people, player = { x: -100.75, z: -1.12 };
  assert.equal(people.length, 103);
  let through = 0;
  for (let i = 0; i < 90 * 30; i++) {
    player.x += 1.4 * DT;
    walkers.step(DT, player);
    if (i % 3) continue;
    for (let a = 0; a < people.length; a++) for (let b = a + 1; b < people.length; b++)
      if (people[a].on && people[b].on && Math.hypot(people[a].x - people[b].x, people[a].z - people[b].z) < 0.3) through++;
  }
  // The same count was over 100 when they looked only one second ahead.
  assert.ok(through < 60, `${through}`);
});
