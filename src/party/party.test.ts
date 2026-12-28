import assert from "node:assert/strict";
import { test } from "node:test";
import { inside } from "../kit/plan.ts";
import { LEG, newPlaced, place, bone } from "../people/skeleton.ts";
import { hillSites } from "../hill/index.ts";
import { testRoom } from "../together/testShared.ts";
import { layLand, measured } from "../ground/land.ts";
import { gradedGround } from "../sites.ts";
import { createMeter, dropAfter, FULL } from "./meter.ts";
import { moves, partyMove } from "./moves.ts";
import { drawBar, DROPS, LOOP, partOf, RATE, STEP, untilDrop } from "./music.ts";
import { booth, floor, middle, onFloor } from "./place.ts";
import { dancePlaces } from "./spots.ts";
import { partyYard } from "./site.ts";

const FOUR = Array.from({ length: 193 }, (_, i) => i / 24);

test("every dance keeps its feet on the ground or above it, and moves without a jerk", () => {
  for (const [m, name] of moves.entries())
    for (const style of [0, 3]) {
      let before: number[] | undefined;
      for (const beat of FOUR) {
        const at = place(partyMove(beat, style, m), newPlaced()).at, feet = [at[bone.footL], at[bone.footR]];
        for (const foot of feet) assert(foot[1] > 0.03 && foot[1] < 0.5, `${name} has a foot at ${foot[1].toFixed(3)} m`);
        assert(at[bone.head][1] > 1.2 && LEG > 0);
        const hands = [...at[bone.handL], ...at[bone.handR], ...feet.flat()];
        if (before) hands.forEach((v, i) => assert(Math.abs(v - before![i]) < 0.16, `${name} jumps ${Math.abs(v - before![i]).toFixed(2)} m at beat ${beat.toFixed(2)}`));
        before = hands;
      }
    }
});

test("the body is low on the beat and high between beats", () => {
  for (const m of [3, 6]) {
    const height = (beat: number) => partyMove(beat, 0, m).pelvis[1];
    for (let beat = 0; beat < 8; beat++) assert(height(beat + 0.1) < height(beat + 0.55), `${moves[m]} on beat ${beat}`);
  }
});

test("guests stand close but not inside one another, on the floor and clear of the DJ", () => {
  const places = dancePlaces();
  assert(places.length >= 55, `${places.length} dancers`);
  for (const [i, p] of places.entries()) {
    assert(onFloor(p.x, p.z, 0.4) && p.x < booth.x - booth.deep / 2 - 0.4, `a dancer at ${p.x}, ${p.z}`);
    assert(Math.hypot(p.x - middle.x, p.z - middle.z) > 0.9, "the player has a free place");
    for (const q of places.slice(i + 1)) assert(Math.hypot(p.x - q.x, p.z - q.z) > 0.55);
  }
  assert(floor[0] < middle.x && middle.x < floor[1]);
});

test("nothing in the yard stands in the way from the gate to the floor", () => {
  const site = hillSites.find(({ name }) => name === "Party on the Hill")!, { low } = site.props!(layLand(gradedGround(measured)).elevationAt);
  assert(partyYard()!.bulbs.length > 80);
  for (const [[x0, z0], [x1, z1]] of [[[-698.4, -98.9], [-704.2, -99.9]], [[-704.2, -99.9], [-707.4, -99.6]], [[-707.4, -99.6], [middle.x, middle.z]]])
    for (let t = 0; t <= 1; t += 0.05) for (const ring of low!) assert(!inside(ring.map(({ x, z }) => [x, z] as [number, number]), x0 + (x1 - x0) * t, z0 + (z1 - z0) * t));
});

test("the set never stops, and says when the next drop comes", () => {
  for (const bar of [0, 23, 24, 47, 48, 63, 64 * 5 + 30]) {
    const drop = bar + untilDrop(bar);
    assert(drop > bar && DROPS.includes((drop % STEP) as 24 | 48), `after ${bar} comes ${drop}`);
    assert(partOf(drop % STEP) === "drop" && partOf((drop - 1) % STEP) === "build");
    assert.equal(dropAfter(bar + 0.01), drop);
  }
  const level = (bar: number) => { const [left] = drawBar(bar); let sum = 0; for (let i = 0; i < RATE; i++) sum += left[i] ** 2; return Math.sqrt(sum / RATE); };
  const drop = level(49), pause = level(41);
  assert(pause > 0.01 && drop > pause * 1.5, `drop ${drop.toFixed(3)}, break ${pause.toFixed(3)}`);
  assert.deepEqual(drawBar(5)[0].slice(0, 2000), drawBar(5 + LOOP * 1000)[0].slice(0, 2000));
});

test("two players fill one meter, and both get the big drop once", () => {
  const room = testRoom(), base = STEP * 1000, seats = ["One", "Two"].map((name) => {
    const shared = room.join(name), meter = createMeter();
    shared.hear("party", (from, [when, hits]) => meter.hear(from, when, hits, now));
    return { shared, meter, big: 0 };
  });
  let now = base;
  // Each presses on every third beat, from bar 0 to 32.
  for (let beat = base * 4; beat < (base + 32) * 4; beat += 0.25) {
    const before = now; now = beat / 4;
    for (const s of seats) {
      if (beat % 3 === 0) { s.meter.press(beat); s.shared.tell("party", s.meter.own, true); }
      if (s.meter.update(now, before)) s.big++;
    }
    room.pass(121);
  }
  assert.deepEqual(seats.map(({ big }) => big), [1, 1]);
  assert.equal(seats[0].meter.big, base + 24);
  assert(Math.abs(seats[0].meter.level - seats[1].meter.level) <= 1 / FULL, "both see the same meter");
  // Off the beat nothing counts, and neither does the same beat twice.
  const alone = createMeter();
  assert(!alone.press(10.4) && alone.press(11.05) && !alone.press(11.1));
  alone.hear(3, NaN, 5, 99); alone.hear(3, 0, -4, 99); alone.hear(3, 1e9, 9, 99);
  assert.equal(alone.level, 1 / FULL);
});
