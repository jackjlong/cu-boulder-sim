import assert from "node:assert/strict";
import test from "node:test";
import { layLand, measured } from "../ground/land.ts";
import { campusSites, gradedGround } from "../sites.ts";
import { campusWorld } from "../testWorld.ts";
import { footAt, gaitPose, roll, strideAt } from "./gait.ts";
import { dice } from "./dice.ts";
import { createPaths, createWalkers, REACH, type Ground } from "./paths.ts";
import * as postures from "./postures.ts";
import { ANKLE, bone, BONES, matrices, newPlaced, place, type Pose } from "./skeleton.ts";
import { plain, rise, type Mood, type Sums } from "./rise.ts";
import { benches, createSpots } from "./spots.ts";

const SPAWN = { x: -100.75, z: -1.12 };
const ground = { ...campusWorld, elevationAt: () => 0 } as unknown as Ground;
const paths = createPaths(ground);

test("a foot that carries weight neither slides nor sinks", () => {
  for (const speed of [1.15, 1.35, 1.95, 3, 5.4]) {
    const stride = strideAt(speed);
    let spot: number | null = null, before = false;
    for (let i = 0; i <= 480; i++) {
      const f = footAt(i / 240, speed);
      if (f.down) {
        // The body has moved on by `i / 240` strides. The flat sole's place must not have moved with it.
        const here = f.flat + (i / 240) * stride;
        if (before) assert.ok(Math.abs(here - spot!) < 1e-6, `slides ${here - spot!} m at ${speed} m/s`);
        spot = here;
        assert.ok(roll(f.pitch)[1] >= ANKLE - 0.035, "the ankle is too near the ground");
      }
      before = f.down;
    }
  }
});

test("every posture keeps its feet above the floor and its bones whole", () => {
  const all: [string, Pose][] = [];
  for (let i = 0; i < 24; i++) {
    const t = i / 1.5, p = i / 24;
    all.push(["stand", postures.stand(t)], ["talk", postures.talk(t)], ["phone", postures.phone(t)], ["kick", postures.kick(p * 1.5)], ["cycle", postures.cycle(p)], ["scooter", postures.scooter({ t, steer: p * 2 - 1 })], ["hoverboard", postures.hoverboard({ t, steer: p * 2 - 1, crouch: p })], ["rail", postures.holdRail({ t })], ["walk", gaitPose(p, 1.3)]);
    for (const doing of ["rest", "phone", "read", "talk", "wheel"] as const) all.push(["sit " + doing, postures.sit(t, { doing })]);
    for (const doing of ["rest", "read", "lounge"] as const) all.push(["lawn " + doing, postures.lawn(t, { doing })]);
    for (const doing of ["arms", "clap", "fist", "jump"] as const) all.push(["cheer " + doing, postures.cheer(t, { doing })]);
  }
  const rows = new Float32Array(BONES * 12);
  for (const [name, pose] of all) {
    const placed = place(pose, newPlaced());
    matrices(placed, rows);
    assert.ok(rows.every(Number.isFinite), name + " has a broken bone");
    for (const b of [bone.footL, bone.footR]) assert.ok(placed.at[b][1] > 0.03, `${name}: ankle at ${placed.at[b][1]}`);
  }
});

test("walkers stay off walls and out of the player for two minutes", () => {
  const walkers = createWalkers(paths), player = { ...SPAWN };
  let counted = 0, near = 0, inWall = 0, jumps = 0, met = 0;
  const old = walkers.people.map(() => ({ x: 0, z: 0, trips: -1 }));
  for (let i = 0; i < 120 * 30; i++) {
    // The player strolls east across the quad.
    player.x += 1.4 / 30;
    walkers.step(1 / 30, player);
    for (const [k, w] of walkers.people.entries()) {
      if (!w.on) continue;
      if (old[k].trips === w.trips && Math.hypot(w.x - old[k].x, w.z - old[k].z) > 0.35) jumps++;
      Object.assign(old[k], { x: w.x, z: w.z, trips: w.trips });
      if (Math.hypot(w.x - player.x, w.z - player.z) < 0.5) met++;
      if (i % 15) continue;
      counted++;
      if (Math.hypot(w.x - player.x, w.z - player.z) < REACH.to) near++;
      if (paths.blocked(w.x, w.z, 0.18)) inWall++;
    }
  }
  assert.ok(near / (240 * walkers.people.length) > 0.8, `only ${near} of ${240 * walkers.people.length} are near`);
  assert.ok(inWall / counted < 0.002, `${inWall} of ${counted} are in a wall`);
  assert.equal(jumps, 0);
  assert.equal(met, 0);
});

test("nobody walks up a wall, and a stair stays open", () => {
  const over = (elevationAt: Ground["elevationAt"]) => createPaths({ rings: [], trunks: [], walks: [[[0, 0], [10, 0]]], elevationAt });
  assert.equal(over((x) => (x < 5 ? 0 : 3)).clear(0), false);
  assert.equal(over((x) => Math.max(0, x - 4) * 0.6).clear(0), true);
  // The underpass from the round plaza to the Hill: the ground there is the road over the tunnel, 2.9 m up.
  const real = createPaths({ ...campusWorld, elevationAt: layLand(gradedGround(measured, campusSites)).elevationAt });
  const face = real.edges.findIndex((e) => e.length < 4 && Math.hypot(real.nodes[e.a].x + 330.1, real.nodes[e.a].z - 131.7) < 0.5);
  assert.ok(face >= 0, "the walk through the underpass is gone from the map");
  assert.equal(real.clear(face), false);
});

test("the same places have the same people, clear of walls and walks", () => {
  const lawn = [[[-300, -120], [200, -120], [200, 120], [-300, 120]]];
  const a = createSpots(paths, lawn, benches).near(SPAWN.x, SPAWN.z, 104, 150), b = createSpots(paths, lawn, benches).near(SPAWN.x + 5, SPAWN.z, 104, 150);
  assert.ok(a.length > 15, `${a.length} people`);
  const shared = new Map(b.map((s) => [s.id, s]));
  for (const s of a) if (shared.has(s.id)) assert.deepEqual(shared.get(s.id), s);
  for (const s of a) if (!s.id.startsWith("b")) assert.ok(!paths.blocked(s.x, s.z, 0.35), s.id);
});

test("fans mostly sit, all get up for a score, and rise once as a wave passes", () => {
  const d = dice(4), fans = Array.from({ length: 2000 }, () => ({ luck: d(), taste: d(), angle: d(), stands: d() < 0.12 ? 1 : 0 }));
  const calm: Mood<number> = { time: 40, mood: 0.06, cheer: 0, wave: 0, waving: 0 };
  const up = (f: (typeof fans)[number], mood: Partial<Mood<number>>) => rise(plain as Sums<number>, f.luck, f.taste, f.angle, f.stands, { ...calm, ...mood });
  const share = (mood: Partial<Mood<number>>, over: number) => fans.filter((f) => up(f, mood) > over).length / fans.length;
  const standing = share({}, 0.4);
  assert.ok(standing > 0.1 && standing < 0.3, `${standing} are on their feet at rest`);
  assert.ok(share({ cheer: 1 }, 0.45) > 0.99);
  for (const f of fans.filter((f) => !f.stands).slice(0, 100)) {
    let rises = 0, before = false;
    for (let i = 0; i <= 1000; i++) {
      const now = up(f, { mood: 0, waving: 1, wave: i / 1000 + 0.5 }) > 0.6;
      if (now && !before) rises++;
      before = now;
    }
    assert.ok(rises >= 1 && rises <= 2, `${rises} rises in one lap`);
  }
});
