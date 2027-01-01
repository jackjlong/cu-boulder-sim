import assert from "node:assert/strict";
import { test } from "node:test";
import { advance, RUN } from "../motion.ts";
import { createRoofs, type Crown, crownOf } from "./ground.ts";
import { createJetpack, jet, type JetInput, type JetWorld } from "./jetpack.ts";

const still: JetInput = { go: 0, steer: 0, fast: false, lift: 0, heading: 0 };
/** A 20 m block, 12 m tall, with its near wall 30 m north of the start. */
const hall = [{ x: -10, z: -50 }, { x: 10, z: -50 }, { x: 10, z: -30 }, { x: -10, z: -30 }];
const inHall = (p: { x: number; z: number }) => p.x > -10 && p.x < 10 && p.z > -50 && p.z < -30;
function hallWorld(high = 12): JetWorld {
  const roofs = createRoofs({ left: -200, top: -200, right: 200, bottom: 200 });
  const at = (p: { x: number; z: number }) => ({ ...p, y: high });
  roofs.add(at(hall[0]), at(hall[1]), at(hall[2]));
  roofs.add(at(hall[0]), at(hall[2]), at(hall[3]));
  roofs.keepAbove(() => 0, 0.9);
  return flat({ rings: [hall], roofs, standAt: roofs.standAt });
}
const flat = (extra: Partial<JetWorld> = {}): JetWorld => ({ rings: [], nearTrunks: [], elevationAt: () => 0, ...extra });
const bushes = (at: number[][], elevationAt: JetWorld["elevationAt"]) => {
  const all = at.map(([x, z]) => ({ x, z, r: 0.18, height: 0.8, crown: 0.6 }));
  return { nearTrunks: all, crowns: all.map((bush) => crownOf(bush, elevationAt(bush.x, bush.z))), elevationAt };
};
type Pack = ReturnType<typeof createJetpack>;
function hold(pack: Pack, input: Partial<JetInput>, seconds: number, each?: () => void, hz = 60) {
  for (let i = 0; i < Math.round(seconds * hz); i++) {
    pack.update(1 / hz, { ...still, ...input });
    each?.();
  }
}
/** In the air after a climb. The engines take their time to lift, so that comes on top. */
function up(world: JetWorld, seconds: number) {
  const pack = createJetpack(world);
  pack.place(0, 0, 0);
  pack.lift();
  hold(pack, { lift: 1 }, seconds + 0.6);
  return pack;
}

test("the jetpack flies the same at 30, 60 and 144 frames a second", () => {
  const ends = [30, 60, 144].map((hz) => {
    const pack = createJetpack(flat());
    pack.place(0, 0, 0);
    pack.lift();
    hold(pack, { lift: 1 }, 2, undefined, hz);
    hold(pack, { go: 1, fast: true, heading: 0.4 }, 3, undefined, hz);
    hold(pack, { go: 1, steer: 1, heading: 0.4 }, 1, undefined, hz);
    return { ...pack.state };
  });
  for (const s of ends) assert(Math.hypot(s.x - ends[1].x, s.y - ends[1].y, s.z - ends[1].z) < 0.8, "frame rate changes the flight");
});

test("it climbs with Space, hovers when that is let go, and stops at the ceiling", () => {
  const pack = up(flat(), 1);
  assert(pack.state.y > 4 && pack.state.on === "air");
  hold(pack, {}, 1.5);
  const height = pack.state.y;
  hold(pack, {}, 4);
  assert(Math.abs(pack.state.y - height) < 0.1 && Math.abs(pack.state.rise) < 0.05, "it holds its height");
  assert(pack.state.thrust > 0.3 && pack.state.thrust < 0.6);
  hold(pack, { lift: 1, fast: true }, 14);
  assert(pack.state.y > jet.ceiling - 2 && pack.state.y <= jet.ceiling + 0.1);
});

test("over lower ground Space holds the height above the ceiling, and C still comes down", () => {
  const pack = up(flat({ elevationAt: (x, z) => (z < -100 ? -60 : 0) }), 1);
  hold(pack, { lift: 1, fast: true }, 14);
  hold(pack, { go: 1 }, 16);
  const { y } = pack.state;
  assert(pack.state.z < -100 && y > 118);
  hold(pack, { lift: 1 }, 3, () => assert(pack.state.y > y - 2, "thrown down by Space"));
  hold(pack, { lift: -1 }, 3);
  assert(pack.state.y < y - 20);
});

test("Shift is a burst of speed, the body tilts into it, and it glides to a stop", () => {
  const pack = up(flat(), 2);
  hold(pack, { go: 1 }, 3);
  assert(Math.abs(pack.state.speed - jet.cruise) < 0.5);
  const easy = pack.state.pitch;
  hold(pack, { go: 1, fast: true }, 0.8);
  assert(pack.state.speed > 24, "a burst: " + pack.state.speed);
  hold(pack, { go: 1, fast: true }, 2.5);
  assert(pack.state.speed > jet.boost - 0.7 && pack.state.speed <= jet.boost + 0.01);
  assert(pack.state.pitch < easy - 0.25 && pack.state.pitch > -1.06, "head first at speed");
  const from = pack.state.z;
  hold(pack, {}, 5);
  assert(pack.state.speed < 0.2 && from - pack.state.z < 30, "glides " + (from - pack.state.z));
  assert(Math.abs(pack.state.pitch) < 0.05);
});

test("the keys push along the view, and the body leans the way it goes", () => {
  const pack = up(flat(), 1);
  // Looking east, forward is +x and right is +z.
  hold(pack, { go: 1, heading: -Math.PI / 2 }, 2);
  assert(pack.state.x > 10 && Math.abs(pack.state.z) < 0.1);
  const { x } = pack.state;
  hold(pack, { steer: 1, heading: -Math.PI / 2 }, 2);
  assert(pack.state.z > 6 && pack.state.lean < -0.15 && pack.state.x < x + 12);
  // Ahead with a side key also brings the view round, for a player without a mouse. Right is clockwise.
  hold(pack, { go: 1, steer: 1, heading: -Math.PI / 2 }, 1);
  assert(pack.state.turn < -0.6);
});

test("C brings it down to a soft landing on the feet", () => {
  const pack = up(flat(), 5);
  assert(pack.state.y > 40);
  let last = 0,
    seconds = 0;
  hold(pack, { lift: -1 }, 9, () => {
    if (pack.state.on !== "air") return;
    last = -pack.state.rise;
    seconds += 1 / 60;
  });
  assert.equal(pack.state.on, "ground");
  assert(last > 0.5 && last < 2, "touched down at " + last);
  assert(seconds < 7, "took " + seconds);
  assert(pack.state.y === 0 && pack.state.thrust < 0.01);
  // At full speed over the ground it flares and touches down at a run.
  const fast = up(flat(), 1);
  hold(fast, { go: 1, fast: true }, 2);
  let pace = 0;
  hold(fast, { go: 1, lift: -1 }, 5, () => fast.state.on === "air" && (pace = fast.state.speed));
  assert(fast.state.on === "ground" && pace < RUN, "ran out at " + pace);
});

test("it lands and stands on a roof, takes off again, and stepping off there brings the wearer to open ground", () => {
  const pack = up(hallWorld(), 2.2);
  hold(pack, { go: 1 }, 3.3);
  hold(pack, {}, 1);
  assert(inHall(pack.state), "over the hall at " + pack.state.z);
  hold(pack, { lift: -1 }, 4);
  assert.equal(pack.state.on, "roof");
  assert(Math.abs(pack.state.y - 12) < 0.03);
  const { x, z } = pack.state;
  hold(pack, {}, 3);
  assert(pack.state.x === x && pack.state.z === z && Math.abs(pack.state.y - 12) < 0.03);
  hold(pack, { lift: 1 }, 1.6);
  assert(pack.state.y > 14, "it takes off from the roof");
  hold(pack, { lift: -1 }, 4);
  assert(Math.abs(pack.state.y - 12) < 0.03, "and lands there again");
  pack.land();
  hold(pack, {}, 14, () => assert(!inHall(pack.state) || pack.state.y > 11.9, "sank into the hall"));
  assert(!inHall(pack.state) && pack.state.y === 0 && pack.state.thrust < 0.01);
});

test("on the way down from a roof it rises over a parapet or a chimney close by", () => {
  const world = hallWorld(), roofs = createRoofs({ left: -200, top: -200, right: 200, bottom: 200 });
  const slab = (west: number, east: number, y: number) => {
    const [a, b, c, d] = [[west, -50], [east, -50], [east, -30], [west, -30]].map(([x, z]) => ({ x, y, z }));
    roofs.add(a, b, c);
    roofs.add(a, c, d);
  };
  slab(-10, 10, 12);
  slab(4, 5, 13.6);
  roofs.keepAbove(() => 0, 0.9);
  const pack = createJetpack({ ...world, roofs, standAt: roofs.standAt });
  Object.assign(pack.state, { x: 2.6, y: 12, z: -40, on: "roof" });
  pack.land();
  hold(pack, {}, 14);
  assert(pack.state.on === "ground" && !inHall(pack.state), `still at ${pack.state.x.toFixed(1)}, ${pack.state.y.toFixed(1)}`);
});

test("at full speed it slides along a wall and never enters one, whatever the frame rate", () => {
  for (const hz of [12, 30, 144])
    for (const heading of [0, 0.35, -0.8]) {
      const pack = up(hallWorld(40), 1.2);
      let furthest = 0;
      hold(pack, { go: 1, fast: true, heading }, 6, () => {
        assert(!inHall(pack.state) || pack.state.y > 39.9, `in the wall at ${hz} Hz`);
        furthest = Math.max(furthest, Math.hypot(pack.state.x, pack.state.z));
      }, hz);
      if (heading) assert(furthest > 45, `stuck at ${furthest} heading ${heading}, ${hz} Hz`);
      // Turning round always gets away.
      hold(pack, { go: 1, heading: Math.PI }, 3, undefined, hz);
      assert(pack.state.z > -20 || Math.abs(pack.state.x) > 12, `held by the wall at ${hz} Hz`);
    }
});

test("flying level it rises over a roof that is only a little higher", () => {
  const pack = up(hallWorld(), 0.8);
  assert(pack.state.y < 9);
  hold(pack, { go: 1, fast: true }, 3, () => assert(!inHall(pack.state) || pack.state.y > 11.9));
  assert(pack.state.z < -55, "stopped at " + pack.state.z);
});

test("under a roof it eases into the open before it climbs, and never goes up through it", () => {
  const pack = createJetpack(hallWorld());
  // An outline kept a metre back leaves a porch to stand in.
  const world = { ...hallWorld(), rings: [] };
  const porch = createJetpack(world);
  porch.place(0, -31.5, 0);
  porch.lift();
  hold(porch, { lift: 1 }, 4, () => assert(!inHall(porch.state) || porch.state.y < 11 || porch.state.y > 11.9));
  assert(porch.state.y > 13 && porch.state.z > -30);
  pack.place(0, -29.4, 0);
  pack.lift();
  hold(pack, { lift: 1 }, 3);
  assert(pack.state.y > 13, "a wall close by does not hold it down");
});

test("it goes round treetops and trunks", () => {
  const crown: Crown = { x: 0, z: -25, y: 7, wide: 4, tall: 4.5 };
  const pack = up(flat({ crowns: [crown] }), 0.8);
  pack.state.x = 0.3;
  hold(pack, { go: 1, fast: true }, 4, () => {
    const { x, y, z } = pack.state;
    assert(Math.hypot((x - crown.x) / crown.wide, (y + 1 - crown.y) / crown.tall, (z - crown.z) / crown.wide) > 0.95, "in the leaves");
  });
  assert(pack.state.z < -35, "held at " + pack.state.z);
});

test("the roof map gives feet the slope itself and not the top of each square", () => {
  const roofs = createRoofs({ left: -20, top: -20, right: 20, bottom: 20 });
  const at = (x: number, z: number) => ({ x, y: 10 + 0.5 * x - 0.25 * z, z });
  roofs.add(at(-8, -8), at(8, -8), at(8, 8));
  roofs.add(at(-8, -8), at(8, 8), at(-8, 8));
  for (const [x, z] of [[0, 0], [2.3, -3.1], [-4.7, 4.2]]) assert(Math.abs(roofs.standAt(x, z) - at(x, z).y) < 0.06, `${roofs.standAt(x, z)} for ${at(x, z).y}`);
  assert.equal(roofs.standAt(15, 0), -Infinity);
});

test("it lands on an open field inside a stadium, and comes down there to be taken off", () => {
  // The whole block is a building on the map, with nothing over it.
  const field = (x: number, z: number) => inHall({ x, z });
  const world = flat({ rings: [hall], yard: field });
  const pack = createJetpack(world);
  pack.perch(0, -40, 0);
  hold(pack, { lift: 1 }, 2);
  assert(pack.state.y > 5);
  hold(pack, { lift: -1 }, 4);
  assert(pack.state.on === "roof" && Math.hypot(pack.state.x, pack.state.z + 40) < 0.1, "it stands where it came down");
  hold(pack, { lift: 1 }, 2);
  pack.land();
  hold(pack, {}, 5);
  assert(!pack.state.landing && field(pack.state.x, pack.state.z), "let off on the field");
});

test("flying low, it rises over the people in its way", () => {
  const heads = (x: number, z: number) => (Math.hypot(x, z + 40) < 1.2 ? 1.9 : -Infinity);
  for (const fast of [false, true]) {
    const pack = up(flat({ headsAt: heads }), 0.2);
    let least = Infinity;
    hold(pack, { go: 1, fast }, 5, () => {
      if (heads(pack.state.x, pack.state.z) > 0) least = Math.min(least, pack.state.y);
    });
    assert(least > 1.9 && least < 9, `feet ${least} m over the ground above a head`);
  }
});

test("a takeoff builds: the thrust comes first, then the feet leave slowly, and a run shortens the wait", () => {
  const wait = (vx: number) => {
    const pack = createJetpack(flat());
    pack.place(0, 0, 0);
    pack.lift(vx, 0);
    let seconds = 0,
      thrust = 0,
      load = 0;
    while (pack.state.y < 0.02 && seconds < 2) {
      hold(pack, { lift: 1 }, 1 / 60);
      seconds += 1 / 60;
      thrust = pack.state.thrust;
      load = Math.max(load, pack.state.load);
    }
    assert(thrust > 0.6, `leaves the ground at ${thrust}`);
    return { pack, seconds, load };
  };
  const { pack, seconds, load } = wait(0);
  assert(seconds > 0.35 && seconds < 0.65 && load > 0.9, `${seconds} s with the knees bent ${load}`);
  hold(pack, { lift: 1 }, 0.3);
  assert(pack.state.y < 0.9, "it is heavy at first");
  hold(pack, { lift: 1 }, 1);
  assert(pack.state.y > 5 && pack.state.load < 0.05, "then it goes");
  assert(wait(7).seconds < seconds - 0.15);
});

test("taken off under a porch roof behind a rail, it comes down right there", () => {
  // The open ground is south of the porch, and the rail lets nobody through to it.
  const world = { ...hallWorld(5), rings: [[{ x: -30, z: -29.6 }, { x: 30, z: -29.6 }, { x: 30, z: -29.5 }, { x: -30, z: -29.5 }]] };
  // Once in the open, and once between shrubs.
  for (const more of [{}, bushes([[-1.1, -31.5], [1.1, -31.5]], () => 0)]) {
    const pack = createJetpack({ ...world, ...more });
    pack.place(0, -31.5, 0);
    pack.lift();
    hold(pack, { lift: 1 }, 1);
    assert(pack.state.y > 0.3 && pack.state.y < 1, "the roof holds it down at " + pack.state.y);
    pack.land();
    hold(pack, {}, 6);
    assert(pack.state.on === "ground" && pack.state.z < -29.6, `${pack.state.on} at ${pack.state.y.toFixed(2)}, ${pack.state.z.toFixed(2)}`);
  }
});

/** Three trees as they stand on campus. */
const crownsOfThree = () =>
  [{ x: 2.2, z: 0.6, height: 12.4, crown: 3.1 }, { x: -2.7, z: 1.6, height: 13.5, crown: 3.4 }, { x: 1.2, z: -3.4, height: 14.6, crown: 3.3 }].map((tree) => crownOf(tree, 0));
/** Somebody takes the pack off right over the gap between them. */
function amongTreetops() {
  const pack = createJetpack(flat({ crowns: crownsOfThree() }));
  pack.place(0, 0, 0);
  Object.assign(pack.state, { y: 11.2, on: "air" });
  pack.land();
  return pack;
}

test("treetops that stand close together do not hold a landing", () => {
  const pack = amongTreetops();
  hold(pack, {}, 8);
  assert(pack.state.on === "ground", `hangs ${pack.state.y.toFixed(1)} m up`);
});

test("two bushes on the bank of the creek do not hold a landing", () => {
  const creek = [{ x: -30, z: 0.3 }, { x: 30, z: 0.3 }, { x: 30, z: 30 }, { x: -30, z: 30 }];
  const bank = (_: number, z: number) => Math.max(0, Math.min(1.6, (0.6 - z) * 0.35));
  const bushes = [-0.4, 0.4].map((x) => ({ x, z: 0, r: 0.18, height: 0.8, crown: 0.6 }));
  const pack = createJetpack(flat({ rings: [creek], nearTrunks: bushes, crowns: bushes.map((bush) => crownOf(bush, bank(0, 0))), elevationAt: bank }));
  pack.place(0, 2, 0);
  Object.assign(pack.state, { y: 3, on: "air" });
  pack.land();
  pack.state.landing = { x: 0.2, z: -7.7 };
  hold(pack, {}, 6);
  assert(pack.state.on === "ground", `hangs at ${pack.state.z.toFixed(2)}`);
});

/** Whoever stands here can take a few steps in some direction. */
const leadsOn = (world: JetWorld, at: { x: number; z: number }) =>
  [0, 1, 2, 3, 4, 5, 6, 7].some((i) => {
    const p = { x: at.x, z: at.z },
      pace = { x: 3 * Math.cos((i * Math.PI) / 4), z: 3 * Math.sin((i * Math.PI) / 4) };
    advance(p, { ...pace }, pace, 1, world);
    return Math.hypot(p.x - at.x, p.z - at.z) > 1;
  });

test("bushes along the creek do not shut in whoever lands between them", () => {
  // As they stand at the foot of 17th Street. A body fits between the water and the three in front, and no step leads out.
  const creek = [{ x: -30, z: -1.4 }, { x: 30, z: 2.8 }, { x: 30, z: 20 }, { x: -30, z: 20 }];
  const row = [[0.4, 0.4], [-0.4, 0.4], [0, -0.7], [1.8, 0.4], [0.5, -1.9]];
  const world = flat({ rings: [creek], ...bushes(row, (_, z) => Math.max(-0.5, -0.4 * z)) });
  assert(!leadsOn(world, { x: 0, z: -0.04 }), "the gap is closed");
  const pack = createJetpack(world),
    { state } = pack;
  for (let x = -0.5; x < 1; x += 0.1)
    for (const y of [1, 2, 3, 4]) {
      pack.place(x, 1.9, 0);
      Object.assign(state, { y, on: "air" });
      pack.land();
      // More bushes up the slope send it further.
      state.landing = { x: 0.2, z: -7 };
      hold(pack, {}, 8);
      assert(state.on === "ground" && leadsOn(world, state), `from ${x.toFixed(1)}, ${y} m up: ${state.on} at ${state.x.toFixed(2)}, ${state.z.toFixed(2)}`);
    }
});

test("coming down through treetops over a bed of bushes, it goes on to where a step is possible", () => {
  const bed = Array.from({ length: 19 * 19 }, (_, i) => [((i % 19) - 9) * 1.1, (Math.floor(i / 19) - 9) * 1.1]);
  const under = bushes(bed, () => 0);
  const world = flat({ ...under, crowns: [...under.crowns, ...crownsOfThree()] });
  assert(!leadsOn(world, { x: 0.55, z: 0.55 }), "the gaps in the bed are closed");
  const pack = createJetpack(world);
  for (const y of [9, 11.2, 13]) {
    pack.place(0, 0, 0);
    Object.assign(pack.state, { y, on: "air" });
    pack.land();
    // The spot without the bed, where the treetops hold it.
    pack.state.landing = { x: 2.3, z: 5.5 };
    hold(pack, {}, 10);
    assert(pack.state.on === "ground" && leadsOn(world, pack.state), `from ${y} m: ${pack.state.on} at ${pack.state.x.toFixed(2)}, ${pack.state.z.toFixed(2)}`);
  }
});

test("over a hedge inside the outline of a stadium it goes on to clear floor", () => {
  const outline = [{ x: -40, z: -60 }, { x: 40, z: -60 }, { x: 40, z: 60 }, { x: -40, z: 60 }];
  const hedge = Array.from({ length: 20 }, (_, i) => [0, (i - 10) * 1.2]);
  const world = flat({ rings: [outline], yard: () => true, ...bushes(hedge, () => 0) });
  for (const y of [0.9, 1.3, 2, 6]) {
    const pack = createJetpack(world);
    pack.place(0.2, 0.5, 0);
    Object.assign(pack.state, { y, on: "air" });
    pack.land();
    hold(pack, {}, 5);
    assert(pack.state.on !== "air" && Math.abs(pack.state.x) > 1, `from ${y} m: ${pack.state.on} at ${pack.state.x.toFixed(2)}, ${pack.state.y.toFixed(2)} m up`);
  }
});

test("with leaves as far as it can see, it comes down through them right there", () => {
  const pack = createJetpack(flat({ crowns: [{ x: 0, y: 6, z: 0, wide: 140, tall: 4 }] }));
  pack.place(0, 0, 0);
  Object.assign(pack.state, { y: 14, on: "air" });
  pack.land();
  hold(pack, {}, 10);
  assert(pack.state.on === "ground", `hangs ${pack.state.y.toFixed(1)} m up`);
});

test("low over the rows of a stadium nobody is thrown out across the stands", () => {
  // The roof map has one height for a whole square, so it can stand half a metre over the feet, as an eave does.
  const outline = [{ x: -40, z: -60 }, { x: 40, z: -60 }, { x: 40, z: 60 }, { x: -40, z: 60 }];
  const row = (x: number) => (x < 0 ? -Infinity : 1.1 + Math.floor(x) * 0.6);
  const rows = { topAt: (x: number, _: number, reach = 0) => row(x + reach) };
  const world = flat({ rings: [outline], roofs: rows, standAt: (x) => row(x) - 0.5 + (x - Math.floor(x) - 1) / 2, yard: (x) => x < 0 });
  for (const keys of [{ go: 1 }, { go: 1, steer: 1 }, { go: 1, fast: true }, { steer: -1 }])
    for (const heading of [-Math.PI / 2, -1, -2.2]) {
      const pack = createJetpack(world);
      pack.place(-6, 0, heading);
      Object.assign(pack.state, { y: 6, on: "air" });
      let { x, z } = pack.state;
      hold(pack, { ...keys, heading, lift: -1 }, 4, () => {
        const jump = Math.hypot(pack.state.x - x, pack.state.z - z);
        assert(jump < 0.7, `thrown ${jump.toFixed(1)} m from ${x.toFixed(1)}, ${z.toFixed(1)}`);
        ({ x, z } = pack.state);
      });
    }
});

test("held on the wall in front of the stands, it picks another spot", () => {
  // As at Folsom: each row is half a metre higher than the last, and the floor starts in the middle of a square of the roof map.
  const row = (x: number) => (x < 0 ? -Infinity : 2.14 + Math.floor(x) / 2);
  const floor = (x: number) => (x < 0.5 ? 0 : 1.7 + x / 2);
  const roofs = { topAt: (x: number, _: number, reach = 0) => row(x + reach) };
  const standAt = (x: number) => row(x) + (x - Math.floor(x) - 1) / 2;
  for (let x = 0.1; x < 3; x += 0.1) {
    const pack = createJetpack(flat({ elevationAt: floor, roofs, standAt, yard: (at) => row(at) < floor(at) + 1 }));
    pack.place(x, 0, 0);
    Object.assign(pack.state, { y: 9, on: "air" });
    pack.land();
    hold(pack, {}, 8);
    assert(pack.state.on === "roof", `from ${x.toFixed(1)} it hangs at ${pack.state.x.toFixed(2)}`);
  }
});

test("taking over in the middle of the leaves throws nobody out of them, and outside they hold again", () => {
  const pack = amongTreetops();
  let last = { ...pack.state };
  const smooth = () => {
    const { x, y, z } = pack.state;
    assert(Math.hypot(x - last.x, y - last.y, z - last.z) < 0.5, `thrown from ${last.y.toFixed(1)} to ${y.toFixed(1)}`);
    last = { ...pack.state };
    if (pack.state.landing && y < 8) pack.stay();
  };
  hold(pack, {}, 8, smooth);
  assert(pack.state.on === "air" && !pack.state.landing && pack.state.y > 4, `${pack.state.on} at ${pack.state.y.toFixed(1)}`);
  hold(pack, { lift: 1 }, 2, smooth);
  assert(pack.state.y > 15, "held at " + pack.state.y.toFixed(1));
  // Back over the gap.
  Object.assign(pack.velocity, { x: 0, z: 0 });
  last = Object.assign(pack.state, { x: 0, z: 0 });
  last = { ...last };
  hold(pack, { lift: -1 }, 5, smooth);
  assert(pack.state.y > 10, "through the leaves to " + pack.state.y.toFixed(1));
});
