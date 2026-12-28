import { test } from "node:test";
import assert from "node:assert/strict";
import { gaitPose } from "../people/gait.ts";
import { BALL_R, BOARD, fly, inward, outward, RIM, shoot, THREE, type Arena, type V } from "./ball.ts";
import { gymCourts } from "./court.ts";
import { JUMP } from "./moves.ts";
import { createPlayer, GREEN, type News } from "./play.ts";

const arena: Arena = { hoop: { x: 0, z: 0, floor: 0, yaw: 0 }, ground: () => 0, spring: 0.82 };
const spots: V[] = [];
for (const far of [1.4, 2.5, 4.2, THREE + 0.3, 8, 10.5]) for (const a of [-70, -35, 0, 20, 60]) {
  const r = (a * Math.PI) / 180;
  spots.push([far * Math.sin(r), 2.5, far * Math.cos(r)]);
}
/** Shoot from a place and let the ball fly for some seconds. */
function thrown(from: V, error: number, luck: number, hz = 60) {
  const f = shoot(from, error, luck);
  for (let i = 0; i < 4 * hz; i++) fly(f, arena, 1 / hz);
  return f;
}

test("a green release goes in from every place on the court, whatever the luck and the frame rate", () => {
  for (const from of spots) for (const luck of [-1, 0, 1]) for (const hz of [24, 60, 144])
    assert.equal(thrown(from, 0, luck, hz).result, "made", `from ${from} at ${hz} a second`);
});

test("the farther off the release, the fewer go in", () => {
  const share = (error: number) => {
    let made = 0, all = 0;
    for (const from of spots) for (const luck of [-0.9, -0.4, 0.1, 0.5, 0.95]) for (const s of [-1, 1]) { all++; if (thrown(from, error * s, luck).result === "made") made++; }
    return made / all;
  };
  const [some, few, none] = [0.15, 0.45, 1].map(share);
  assert.ok(some >= few && few >= none, `${some} ${few} ${none}`);
  assert.ok(some > 0.3 && none < 0.1, `${some} ${few} ${none}`);
});

test("the ball never passes through the glass, the ring or the floor", () => {
  for (const from of spots) for (const error of [-0.9, -0.4, 0.3, 0.7]) {
    const f = shoot(from, error, 0.3);
    let was = f.p[2];
    for (let i = 0; i < 300; i++) {
      fly(f, arena, 1 / 60);
      const [x, y, z] = f.p;
      assert.ok(y > BALL_R - 0.02, "above the floor");
      if (Math.abs(x) < BOARD.half - 0.05 && y > BOARD.low + 0.05 && y < BOARD.high - 0.05 && was > BOARD.z) assert.ok(z > BOARD.z + BALL_R * 0.6, `behind the glass at ${f.p}`);
      const ring = Math.hypot(Math.hypot(x, z) - RIM.r, y - RIM.y);
      assert.ok(ring > BALL_R * 0.75, `inside the iron at ${f.p}`);
      was = z;
    }
  }
});

test("the goals of the Rec stand over their courts and face each other", () => {
  assert.equal(gymCourts.length, 6);
  for (const { hoop } of gymCourts) {
    const line = outward(hoop, [0, 0, 4.19]);
    assert.ok(Math.abs(line[2] + 201.2) < Math.abs(hoop.z + 201.2), "the free throw line is nearer to the middle");
    inward(hoop, line).forEach((v, i) => assert.ok(Math.abs(v - [0, 0, 4.19][i]) < 1e-9));
  }
});

/** Somebody who runs at the ring from `far` away and presses the key, for `hold` seconds. */
function play(far: number, speed: number, hold: number, side = 0, press = 0.5) {
  const news: News[] = [], player = createPlayer((n) => news.push(n), { luck: () => 0.5 }), dt = 1 / 60;
  const body = { x: side, y: 0, z: far, yaw: Math.atan2(side, far), vx: 0, vz: 0 };
  let top = 0, gap = 0, before: V | undefined, downAt = -1;
  for (let i = 0; i < 60 * 6; i++) {
    const t = i * dt, d = Math.hypot(body.x, body.z);
    if (!player.act) { const go = downAt < 0 ? speed : 0; body.vx = (-body.x / d) * go; body.vz = (-body.z / d) * go; }
    if (downAt < 0 && t >= press) { player.press(body, [arena], body.yaw); downAt = t; }
    if (downAt >= 0 && t >= downAt + hold) player.release();
    const move = player.drive(dt);
    if (move) { body.vx = move.vx; body.vz = move.vz; }
    body.x += body.vx * dt; body.z += body.vz * dt; body.y = move?.lift ?? 0;
    top = Math.max(top, body.y);
    player.animate(gaitPose(0, 0), body, dt);
    const { ball } = player;
    if (before && !player.flight) gap = Math.max(gap, Math.hypot(...ball.map((v, k) => v - before![k])));
    before = [...ball];
    body.y = 0;
  }
  const loose = news.find((n): n is Extract<News, { type: "loose" }> => n.type === "loose");
  const scored = news.find((n): n is Extract<News, { type: "scored" | "missed" }> => n.type === "scored");
  return { news, loose, scored, top, gap, player };
}

test("a shot let go in the green scores two inside the line and three outside", () => {
  for (const [far, points] of [[4.2, 2], [THREE + 0.5, 3]] as const) {
    const { loose, scored } = play(far, 0, JUMP.best);
    assert.ok(loose && scored && loose.green, `from ${far}`);
    assert.equal(scored.points, points);
  }
  assert.ok(!play(THREE + 0.5, 0, JUMP.best - GREEN - 0.25).scored, "far too early");
});

test("a run at the ring ends in a dunk and a walk in a layup, and both score", () => {
  const dunk = play(8, 5.4, 0.2), lay = play(4, 2.6, 0.2, 1);
  assert.equal(dunk.loose?.kind, "dunk");
  assert.equal(lay.loose?.kind, "lay");
  for (const { scored } of [dunk, lay]) assert.equal(scored?.points, 2);
  assert.ok(dunk.top > 0.9 && dunk.top < 1.5, `the dunk rises ${dunk.top}`);
  assert.ok(dunk.news.some((n) => n.type === "slam") && dunk.news.some((n) => n.type === "land"));
});

test("the ball never jumps from one place to another while somebody has it", () => {
  for (const { gap } of [play(4.2, 0, JUMP.best), play(8, 5.4, 0.2), play(4, 2.6, 0.2)]) assert.ok(gap < 0.4, `${gap} m in one frame`);
});

