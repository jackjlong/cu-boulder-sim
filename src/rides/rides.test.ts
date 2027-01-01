import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera } from "three";
import { landingPoint, RUN, SPAWN } from "../motion.ts";
import { later } from "../people/paths.ts";
import { bone, newPlaced, place, type Pose } from "../people/skeleton.ts";
import { surfaces } from "../districts.ts";
import { campusWorld } from "../testWorld.ts";
import { bus, busStops, createBus, roadUnder, speedLimits, stopMarks } from "./busDriver.ts";
import { createRideCamera, openReach } from "./camera.ts";
import { courtesy, createCourtesy } from "./courtesy.ts";
import { createBike } from "./bike.ts";
import { createRoofs, type Crown, pavedDepth } from "./ground.ts";
import { board, createHoverboard, type RideInput, type RideWorld } from "./hoverboard.ts";
import { createJetpack } from "./jetpack.ts";
import { parkingSpots } from "./parked.ts";
import { atRail, footing, onBoard, onScooter } from "./pose.ts";
import { busLoop, clearOfBuses, TIGHTEST } from "./route.ts";
import { createScooter, scooter } from "./scooter.ts";
import { footrest, grips } from "./scooterModel.ts";
import { testGround, testRoads } from "./testRoads.ts";

const still: RideInput = { go: 0, steer: 0, fast: false, lift: 0 };
const flat = (extra: Partial<RideWorld> = {}): RideWorld => ({ rings: [], nearTrunks: [], elevationAt: () => 0, ...extra });
const box = (x0: number, z0: number, x1: number, z1: number) => [
  { x: x0, z: z0 },
  { x: x1, z: z0 },
  { x: x1, z: z1 },
  { x: x0, z: z1 },
];
/** A 20 m block, 12 m tall, with its near wall 30 m north of the start. */
const hall = box(-10, -50, 10, -30);
function hallRoofs() {
  const roofs = createRoofs({ left: -80, top: -80, right: 80, bottom: 80 });
  const at = (p: { x: number; z: number }) => ({ ...p, y: 12 });
  roofs.add(at(hall[0]), at(hall[1]), at(hall[2]));
  roofs.add(at(hall[0]), at(hall[2]), at(hall[3]));
  return roofs;
}
const inHall = (p: { x: number; z: number }) => p.x > -10 && p.x < 10 && p.z > -50 && p.z < -30;
type Ride = ReturnType<typeof createHoverboard> | ReturnType<typeof createScooter>;
function hold(ride: Ride, input: Partial<RideInput>, seconds: number, each?: () => void, hz = 60) {
  for (let i = 0; i < seconds * hz; i++) {
    ride.update(1 / hz, { ...still, ...input });
    each?.();
  }
}

// A new time of day or a new window size is drawn behind the open menu, in a frame that takes no time.
test("a frame that takes no time leaves every ride as it is", () => {
  const hills = flat({ elevationAt: (x, z) => 0.05 * z + 0.02 * x });
  const pack = createJetpack(hills);
  const rides = { hoverboard: createHoverboard(hills), scooter: createScooter(hills), bicycle: createBike(hills), jetpack: pack };
  for (const [name, ride] of Object.entries(rides)) {
    ride.place(3, -4, 0.3);
    if (ride === pack) pack.lift();
    const ahead = { ...still, go: 1, lift: 1, heading: 0.3 };
    for (let i = 0; i < 120; i++) {
      ride.update(1 / 60, ahead);
      const before = structuredClone(ride.state);
      ride.update(0, ahead);
      for (const [part, value] of Object.entries(before)) {
        const now = ride.state[part as keyof typeof ride.state];
        assert(typeof value === "number" ? Math.abs(now - value) < 1e-9 : Object.is(now, value), `${name}: ${part} was ${value} and is ${now}`);
      }
    }
  }
});

// Hoverboard

test("the hoverboard outruns a runner, boosts, and rides the same at 30 and 144 Hz", () => {
  const ends = [30, 60, 144].map((hz) => {
    const ride = createHoverboard(flat());
    ride.place(0, 0, 0);
    hold(ride, { go: 1 }, 4, undefined, hz);
    return ride.state;
  });
  for (const s of ends) {
    assert(s.speed > RUN * 1.6 && s.speed <= board.cruise + 0.01);
    assert(Math.abs(s.z - ends[1].z) < 0.4, "frame rate changes the ride");
    assert(Math.abs(s.x) < 1e-6);
  }
  const ride = createHoverboard(flat());
  ride.place(0, 0, 0);
  hold(ride, { go: 1, fast: true }, 6);
  assert(ride.state.speed > 23 && ride.state.speed <= board.boost + 0.01);
});

test("the hoverboard carves: it turns the way it is steered, leans in, slides a little, and turns wider at speed", () => {
  const radius = [false, true].map((fast) => {
    const ride = createHoverboard(flat());
    ride.place(0, 0, 0);
    hold(ride, { go: 1, fast }, 5);
    hold(ride, { go: 1, fast, steer: 1 }, 1);
    assert(ride.state.yaw < -0.5, "right is clockwise from above");
    assert(ride.state.lean < -0.2 && ride.state.lean >= -0.5);
    // A carve to the right still drifts to the left, outside the turn.
    assert(ride.state.slide < -0.3 && ride.state.slide > -6, "slide " + ride.state.slide);
    return Math.abs(ride.state.speed / ride.state.turn);
  });
  assert(radius[1] > radius[0] * 1.4);
});

test("the hoverboard brakes to a stop within 6 metres and does not creep", () => {
  const ride = createHoverboard(flat());
  ride.place(0, 0, 0);
  hold(ride, { go: 1 }, 4);
  const from = ride.state.z;
  let stopped = 0;
  hold(ride, { go: -1 }, 2, () => (stopped ||= ride.state.speed <= 0 ? from - ride.state.z : 0));
  assert(stopped > 1 && stopped < 6, "stopped in " + stopped);
  hold(ride, {}, 4);
  const rest = ride.state.z;
  hold(ride, {}, 2);
  assert(Math.abs(ride.state.z - rest) < 0.01);
});

test("a hop rises under a metre and a half, lands once and cannot be repeated in the air", () => {
  const ride = createHoverboard(flat());
  ride.place(0, 0, 0);
  hold(ride, { go: 1 }, 2);
  ride.hop();
  let top = 0,
    air = 0;
  hold(ride, { go: 1 }, 1.6, () => {
    top = Math.max(top, ride.state.y);
    if (ride.state.airborne) air += 1 / 60;
    // Pressing again in the air does nothing.
    if (ride.state.airborne) ride.hop();
  });
  assert(top > 0.8 && top < 1.5, "top " + top);
  assert(air > 0.6);
  hold(ride, {}, 2);
  assert(Math.abs(ride.state.y - board.hover) < 0.02 && !ride.state.airborne);
});

test("the hoverboard floats up a flight of steps without touching them", () => {
  // Ten 16 cm steps.
  const steps = (_x: number, z: number) => Math.max(0, Math.min(10, Math.floor((-z - 10) / 0.33))) * 0.16;
  const ride = createHoverboard(flat({ elevationAt: steps }));
  ride.place(0, 0, 0);
  let least = Infinity;
  hold(ride, { go: 1 }, 4, () => (least = Math.min(least, ride.state.y - steps(0, ride.state.z))));
  assert(least >= 0.09, "clearance " + least);
  assert(ride.state.z < -20);
});

test("the hoverboard stops at a wall on the ground, and climbs over the roof instead of into it", () => {
  const world = flat({ rings: [hall], roofs: hallRoofs() });
  const low = createHoverboard(world);
  low.place(0, 0, 0);
  hold(low, { go: 1, fast: true }, 6, () => assert(!inHall(low.state)));
  assert(low.state.z > -30);

  const high = createHoverboard(world);
  high.place(0, 0, 0);
  hold(high, { lift: 1 }, 3.2);
  assert(high.state.flying && high.state.y > 14);
  hold(high, { go: 1 }, 3);
  assert(inHall(high.state));
  // Coming down over the roof stops above it, and stepping off glides to open ground.
  hold(high, { lift: -1 }, 5);
  assert(high.state.y > 12.9 && high.state.flying);
  high.land();
  hold(high, {}, 14, () => assert(!inHall(high.state) || high.state.y > 12.8, "sank into the hall"));
  assert(!high.state.flying && !inHall(high.state) && high.state.y < 0.4);
});

test("on the way down from a roof the hoverboard rises over a parapet close by", () => {
  const roofs = hallRoofs(), at = (x: number, z: number) => ({ x, y: 14, z });
  roofs.add(at(8, -50), at(9, -50), at(9, -30));
  roofs.add(at(8, -50), at(9, -30), at(8, -30));
  const ride = createHoverboard(flat({ rings: [hall], roofs }));
  Object.assign(ride.state, { x: 6.6, y: 13.1, z: -40, flying: true });
  ride.land();
  hold(ride, {}, 14);
  assert(!ride.state.flying && !inHall(ride.state), `still at ${ride.state.x.toFixed(1)}, ${ride.state.y.toFixed(1)}`);
});

test("flying at a wall slides along it, or rises over a roof within reach", () => {
  const world = flat({ rings: [hall], roofs: hallRoofs() });
  const ride = createHoverboard(world);
  ride.place(0, 0, 0.3);
  hold(ride, { lift: 1 }, 1.1);
  assert(ride.state.y > 3 && ride.state.y < 9);
  hold(ride, { go: 1, fast: true }, 6, () => assert(!inHall(ride.state) || ride.state.y > 12.8, "flew through the wall"));
});

test("at full speed neither ride passes through a wall or a trunk, even on a slow computer", () => {
  const thin = box(-30, -60.3, 30, -60);
  for (const make of [createHoverboard, createScooter])
    for (const hz of [12, 30, 144])
      for (const extra of [{ rings: [thin] }, { nearTrunks: [{ x: 0, z: -60, r: 0.18 }] }]) {
        const ride = make(flat(extra));
        ride.place(0, 0, 0);
        const away = () => ("rings" in extra ? ride.state.z + 60 : Math.hypot(ride.state.x, ride.state.z + 60) - 0.18);
        // Half a body is 0.42 m.
        hold(ride, { go: 1, fast: true }, 9, () => assert(away() > 0.41, `${make.name} went in at ${hz} Hz`), hz);
      }
});

test("the hoverboard has a ceiling, and a climb beside a wall eases out from under the eaves", () => {
  const open = createHoverboard(flat());
  open.place(0, 0, 0);
  hold(open, { lift: 1 }, 12);
  assert(open.state.y > board.ceiling - 1 && open.state.y <= board.ceiling + 0.1);
  hold(open, {}, 3);
  assert(open.state.y > board.ceiling - 1, "it holds its height");
  hold(open, { lift: -1 }, 9);
  assert(!open.state.flying && Math.abs(open.state.y - board.hover) < 0.1);

  const world = flat({ rings: [hall], roofs: hallRoofs() });
  const near = createHoverboard(world);
  near.place(0, -29.4, 0);
  hold(near, { lift: 1 }, 4);
  assert(near.state.flying && near.state.y > 12 && near.state.z > -29.4);
});

test("the flying board goes round treetops and never ends up inside one", () => {
  const crown: Crown = { x: 0, z: -25, y: 7, wide: 4, tall: 4.5 };
  const ride = createHoverboard(flat({ crowns: [crown] }));
  ride.place(0.4, 0, 0);
  hold(ride, { lift: 1 }, 1.4);
  hold(ride, { go: 1 }, 5, () => {
    const d = Math.hypot((ride.state.x - crown.x) / crown.wide, (ride.state.y + 0.9 - crown.y) / crown.tall, (ride.state.z - crown.z) / crown.wide);
    assert(d > 0.99, "inside the leaves");
  });
  assert(ride.state.z < -30);
});

// Scooter

test("the scooter steers, leans into the turn and widens it at speed", () => {
  const radius = [false, true].map((fast) => {
    const ride = createScooter(flat());
    ride.place(0, 0, 0);
    hold(ride, { go: 1, fast }, 7);
    assert(Math.abs(ride.state.speed - (fast ? scooter.fast : scooter.cruise)) < 0.1);
    hold(ride, { go: 1, fast, steer: -1 }, 1.5);
    assert(ride.state.yaw > 0.4 && ride.state.lean > 0.2 && ride.state.lean < 0.6);
    return ride.state.speed / ((ride.state.speed * Math.tan(ride.state.steer)) / scooter.wheelbase);
  });
  assert(radius[1] > radius[0] * 1.4);
});

test("the scooter brakes harder than it coasts, and is slower and rougher on grass", () => {
  const run = (input: Partial<RideInput>, paved = 1) => {
    const ride = createScooter({ ...flat(), pavedAt: () => (paved ? 1 : -5) });
    ride.place(0, 0, 0);
    hold(ride, { go: 1 }, 6);
    const speed = ride.state.speed;
    let shake = 0;
    hold(ride, { go: 1 }, 2, () => (shake += ride.state.shake));
    const start = ride.state.z;
    let distance = 0;
    hold(ride, input, 9, () => (distance = Math.max(distance, start - ride.state.z)));
    return { speed, shake, distance };
  };
  const brake = run({ go: -1 });
  assert(brake.distance > 2 && brake.distance < 5, "braked in " + brake.distance);
  assert(run({}).distance > brake.distance * 3);
  const grass = run({}, 0);
  assert(grass.speed < brake.speed * 0.75 && grass.shake > brake.shake * 3, JSON.stringify({ grass, brake }));
});

test("a scooter that ran into a tree can turn away and ride on", () => {
  const ride = createScooter({ ...flat(), nearTrunks: [{ x: 0, z: -12, r: 0.3 }] });
  ride.place(0, 0, 0);
  hold(ride, { go: 1 }, 4);
  assert(ride.state.speed < 0.1 && ride.state.z > -11.5);
  hold(ride, { go: 1, steer: 1 }, 1);
  hold(ride, { go: 1 }, 3);
  assert(ride.state.speed > 3 && ride.state.x > 3, "still stuck");
  // Even without steering it slips round a trunk that it meets off centre.
  const other = createScooter({ ...flat(), nearTrunks: [{ x: 0.1, z: -12, r: 0.3 }] });
  other.place(0, 0, 0);
  hold(other, { go: 1 }, 7);
  assert(other.state.z < -14, "held by the trunk at " + other.state.z);
});

test("the scooter will not climb stairs and rides down a kerb onto its wheels", () => {
  const stairs = (_x: number, z: number) => Math.max(0, Math.min(8, Math.floor((-z - 12) / 0.33))) * 0.16;
  const up = createScooter(flat({ elevationAt: stairs }));
  up.place(0, 0, 0);
  hold(up, { go: 1 }, 6);
  assert(up.state.z > -12.4 && up.state.y < 0.17);
  const kerb = (_x: number, z: number) => (z > -10 ? 0.13 : 0);
  const down = createScooter(flat({ elevationAt: kerb }));
  down.place(0, 0, 0);
  hold(down, { go: 1 }, 5, () => assert(down.state.y > kerb(0, down.state.z) - 0.07));
  assert(down.state.z < -20 && Math.abs(down.state.y) < 0.02);
});

// Bus

const route = busLoop();
const limits = speedLimits(route);
const marks = stopMarks(route);

test("the bus loop is closed, smooth and wide enough for a bus to steer", () => {
  assert(route.length > 2300 && route.length < 2500);
  for (let d = 0; d < route.length; d += 0.5) {
    const a = route.at(d),
      b = route.at(d + 0.5);
    assert(Math.hypot(a.x - b.x, a.z - b.z) < 0.6, "gap at " + d);
    assert(Math.abs(a.bend) < 1 / (TIGHTEST - 1), "too tight at " + d);
  }
});

test("the whole bus keeps to the paved right side of the street and clear of every wall", () => {
  const paved = pavedDepth(testRoads.values());
  const rings = campusWorld.rings;
  const driver = createBus(route, limits, marks, 0);
  let cut = 0,
    spots = 0;
  for (let i = 0; i < route.length * 2; i++) {
    driver.put(i / 2);
    i += 3;
    const { front, yaw } = driver.state;
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    for (const back of [-bus.nose + 0.4, 0, bus.wheelbase / 2, bus.wheelbase])
      for (const side of [-1.1, 1.1]) {
        const x = front.x + side * cos + back * sin,
          z = front.z - side * sin + back * cos;
        // The nose may swing over a kerb. The mapped streets have square corners
        // where the real kerbs are rounded, so a rear wheel may cut one a little.
        assert(paved(x, z) > (back < 0 ? -0.9 : -0.6), `off the street at ${x.toFixed(0)}, ${z.toFixed(0)}: ${paved(x, z).toFixed(2)}`);
        if (back >= 0 && paved(x, z) < -0.1) cut++;
        spots++;
      }
    for (const ring of rings) {
      if (Math.abs(ring[0].x - front.x) > 300 || Math.abs(ring[0].z - front.z) > 300) continue;
      for (const p of ring) {
        const dx = p.x - front.x,
          dz = p.z - front.z;
        const right = dx * cos - dz * sin,
          back = dx * sin + dz * cos;
        assert(!(Math.abs(right) < 1.6 && back > -bus.nose - 0.3 && back < bus.length - bus.nose + 0.3), "bus meets a wall");
      }
    }
  }
  assert(cut / spots < 0.005, `${cut} of ${spots} wheel marks are off the street`);
});

test("the bus drives one whole loop, slows for bends, and opens its doors at every stop in order", () => {
  const driver = createBus(route, limits, marks, marks[0] - 40);
  const { state } = driver;
  const visits: { stop: number; miss: number }[] = [];
  let seconds = 0,
    phase = state.phase,
    before = 0,
    jolt = 0;
  while (visits.length < busStops.length + 1 && seconds < 900) {
    driver.update(1 / 30);
    seconds += 1 / 30;
    jolt = Math.max(jolt, Math.abs(state.speed - before) * 30);
    before = state.speed;
    const { bend } = route.at(state.distance);
    assert(state.speed ** 2 * Math.abs(bend) < 1.9, "too fast round a bend");
    assert(state.speed <= bus.top + 0.05);
    if (state.door > 0) assert.equal(state.speed, 0, "doors open on the move");
    if (state.phase === "opening" && phase !== "opening")
      visits.push({ stop: state.next, miss: Math.abs(state.distance - marks[state.next]) });
    phase = state.phase;
  }
  assert.deepEqual(visits.map((v) => v.stop), [0, 1, 2, 3, 4, 5, 6, 7, 0]);
  assert(visits.every((v) => v.miss < 0.5));
  assert(jolt < 13, "jolt " + jolt);
  // Three buses share the loop, so the wait is at most a third of this.
  assert(seconds < 560, "loop takes " + seconds);
});

test("the bus stops short of somebody in the road, waits, and drives on when they leave", () => {
  const driver = createBus(route, limits, marks, marks[3] + 40);
  for (let i = 0; i < 300; i++) driver.update(1 / 30);
  assert(driver.state.speed > 6);
  const ahead = route.at(driver.state.distance + 24);
  const people = [{ x: ahead.x, z: ahead.z }];
  for (let i = 0; i < 300; i++) driver.update(1 / 30, people);
  assert(driver.state.speed === 0 && driver.state.phase === "driving");
  const nose = Math.hypot(ahead.x - driver.state.front.x, ahead.z - driver.state.front.z) - bus.nose;
  assert(nose > 1 && nose < 6, "stopped " + nose + " m away");
  for (let i = 0; i < 150; i++) driver.update(1 / 30, []);
  assert(driver.state.speed > 2);
  // Somebody on the pavement does not hold it up.
  const beside = route.at(driver.state.distance + 20);
  const kerb = [{ x: beside.x + 4 * Math.cos(beside.yaw), z: beside.z - 4 * Math.sin(beside.yaw) }];
  for (let i = 0; i < 90; i++) driver.update(1 / 30, kerb);
  assert(driver.state.speed > 5);
});

test("the bus brakes in time for somebody who walks out in front of it, and still opens its doors where somebody waits", () => {
  const nose = (s: ReturnType<typeof createBus>["state"], p: { x: number; z: number }) => {
    const x = p.x - s.front.x, z = p.z - s.front.z;
    return { side: Math.abs(x * Math.cos(s.yaw) - z * Math.sin(s.yaw)), back: x * Math.sin(s.yaw) + z * Math.cos(s.yaw) };
  };
  for (const start of [marks[3] + 40, marks[1] + 60, marks[6] + 50]) {
    const driver = createBus(route, limits, marks, start);
    for (let i = 0; i < 300; i++) driver.update(1 / 30);
    // They reach the lane when the bus would.
    const lane = route.at(driver.state.distance + 17), p = { x: lane.x + 3.6 * Math.cos(lane.yaw), z: lane.z - 3.6 * Math.sin(lane.yaw), yaw: lane.yaw + Math.PI / 2, speed: 1.4 };
    for (let i = 0; i < 150; i++) {
      Object.assign(p, later(p, 1 / 30));
      driver.update(1 / 30, [p, later(p, 1.2)]);
      const { side, back } = nose(driver.state, p);
      assert(side > bus.width / 2 || back < -bus.nose || back > bus.length - bus.nose, `touched at ${driver.state.speed.toFixed(1)} m/s`);
    }
  }
  for (const mark of marks) {
    const driver = createBus(route, limits, marks, mark - 60), at = route.at(mark + bus.nose), waits = { x: at.x + 2.3 * Math.cos(at.yaw), z: at.z - 2.3 * Math.sin(at.yaw) };
    for (let i = 0; i < 1500 && driver.state.phase === "driving"; i++) driver.update(1 / 30, [waits]);
    assert.equal(driver.state.phase, "opening");
  }
});

test("the road under the loop is no steeper than a bus can take", () => {
  for (let d = 0; d < route.length; d += 2) {
    const a = route.at(d),
      b = route.at(d + bus.wheelbase);
    const grade = Math.abs(testGround(b.x, b.z) - testGround(a.x, a.z)) / bus.wheelbase;
    assert(grade < 0.22, `grade ${grade.toFixed(2)} at ${a.x.toFixed(0)}, ${a.z.toFixed(0)}`);
  }
});

test("the road never comes through the bus body, and no tree stands in its way", () => {
  const driver = createBus(route, limits, marks, 0);
  let float = 0;
  for (let d = 0; d < route.length; d += 2) {
    driver.put(d);
    const { front, rear, yaw } = driver.state;
    const held = roadUnder(driver.state, testGround);
    for (const z of [-2.5, -1.5, 0.9, 3.6, 5.5, 9.7]) {
      const y = held.front + ((held.rear - held.front) * z) / bus.wheelbase;
      assert(testGround(front.x + z * Math.sin(yaw), front.z + z * Math.cos(yaw)) < y + 0.3, `ground in the bus at ${front.x.toFixed(0)}, ${front.z.toFixed(0)}`);
    }
    float = Math.max(float, held.front - testGround(front.x, front.z), held.rear - testGround(rear.x, rear.z));
  }
  assert(float < 0.35, "wheels " + float + " off the road");
  const on = route.at(700);
  assert(!clearOfBuses(on));
  assert(clearOfBuses({ x: on.x + 4 * Math.cos(on.yaw), z: on.z - 4 * Math.sin(on.yaw) }));
});

test("somebody who gets off at any stop, by either door, stands on clear ground", () => {
  for (const [i, mark] of marks.entries()) {
    const driver = createBus(route, limits, marks, mark);
    driver.put(mark);
    const { front, yaw } = driver.state;
    for (const back of [-1.55, 5.15]) {
      const x = front.x + 2.5 * Math.cos(yaw) + back * Math.sin(yaw),
        z = front.z - 2.5 * Math.sin(yaw) + back * Math.cos(yaw);
      const p = landingPoint(x, z, campusWorld);
      assert(Math.hypot(p.x - x, p.z - z) < 0.05, `${busStops[i].name}: the door opens onto something`);
      assert(Math.abs(testGround(x, z) - testGround(front.x, front.z)) < 0.75, `${busStops[i].name}: a drop at the door`);
    }
  }
});

// Around campus

test("scooters stand level at the edge of a walk, clear of walls and streets, near every place listed", () => {
  const walkAt = pavedDepth(surfaces.streets.filter((s) => s.kind !== "road").concat(campusWorld.walks.map((line, id) => ({ id, kind: "path", width: 2.4, line }))));
  const streetAt = pavedDepth(testRoads.values());
  const spots = parkingSpots({ rings: campusWorld.rings, trunks: [], elevationAt: testGround, walkAt, streetAt });
  assert(spots.length >= 15, "only " + spots.length);
  assert.equal(new Set(spots.map((s) => s.near)).size, 12);
  // The first thing a new player reads is how to walk, not how to ride.
  assert(spots.every((s) => Math.hypot(s.x - SPAWN.x, s.z - SPAWN.z) > 5));
  for (const [i, s] of spots.entries()) {
    assert(walkAt(s.x, s.z) > 0.2 && streetAt(s.x, s.z) < -0.5, s.near);
    const p = landingPoint(s.x, s.z, campusWorld);
    assert(Math.hypot(p.x - s.x, p.z - s.z) < 0.01, s.near + " is in a wall");
    for (const other of spots.slice(0, i)) assert(Math.hypot(other.x - s.x, other.z - s.z) >= 2);
  }
});

test("the roof map drops paths and steps, keeps roofs, and the camera stops short of one", () => {
  const roofs = hallRoofs();
  const step = { x: 20, z: 20, y: 0.5 };
  roofs.add(step, { ...step, x: 24 }, { ...step, z: 24 });
  assert(roofs.topAt(21, 21) > 0);
  roofs.keepAbove(() => 0, 0.9);
  assert.equal(roofs.topAt(21, 21), -Infinity);
  assert(Math.abs(roofs.topAt(0, -40) - 12) < 0.05);
  // Looking south from beyond the hall, the arm would back into its far side.
  const reach = openReach({ x: 0, y: 5, z: -53 }, 0, 0.27, 8, roofs.topAt);
  assert(reach < 3 && reach > 1, "reach " + reach);
  assert.equal(openReach({ x: 0, y: 16, z: -53 }, 0, 0.27, 8, roofs.topAt), 8);
});

test("taking off with a wall close behind, the picture tilts down without a leap", () => {
  const roofs = hallRoofs(), camera = new PerspectiveCamera(55);
  const view = createRideCamera({ rings: [hall], cameraRings: [hall], nearTrunks: [], elevationAt: () => 0, topAt: roofs.topAt }, { matches: false });
  let last = 0;
  for (let i = 0; i < 54; i++) {
    const y = Math.max(0, i - 4) / 6;
    view.follow(camera, 1 / 60, { focus: { x: 0, y, z: -27 }, yaw: Math.PI, tilt: 0.06, arm: 6.2, pace: 0, high: y, lean: 0 });
    if (i) assert(Math.abs(camera.rotation.x - last) < 0.2, `from ${last.toFixed(2)} to ${camera.rotation.x.toFixed(2)} at ${y.toFixed(1)} m`);
    last = camera.rotation.x;
  }
  assert(last < -1.2, "the lens hangs in the wall: " + last);
});

test("the roof map gives the same tops cell by cell as a pass over all of it", () => {
  const slope = (x: number, z: number) => 0.05 * x - 0.03 * z;
  const area = { left: -20, top: -20, right: 20, bottom: 20 };
  const build = () => {
    const roofs = createRoofs(area);
    // Pieces from below the ground to well above it, some over others.
    for (let n = 0; n < 60; n++) {
      const x = -20 + ((n * 7) % 37), z = -20 + ((n * 11) % 35), y = slope(x, z) + (n % 12) * 0.2 - 0.4;
      roofs.add({ x, y, z }, { x: x + 5, y: y + 0.3, z }, { x, y, z: z + 5 });
    }
    return roofs;
  };
  const raw = build(), roofs = build();
  const eager = new Map<string, number>();
  let dropped = 0, kept = 0;
  for (let x = -19.5; x < 20; x++)
    for (let z = -19.5; z < 20; z++) {
      const top = raw.topAt(x, z);
      const low = top < slope(x, z) + 0.9;
      eager.set(x + "," + z, low ? -Infinity : top);
      if (top > -Infinity) low ? dropped++ : kept++;
    }
  assert(dropped > 50 && kept > 50, `${dropped} dropped, ${kept} kept`);
  let asked = 0;
  roofs.keepAbove((x, z) => (asked++, slope(x, z)), 0.9);
  assert.equal(asked, 0);
  // Wide reads first, so a cell is met in the middle of others. Then every cell alone.
  for (const reach of [1.6, 0, 0])
    for (let x = -19.5; x < 20; x++)
      for (let z = -19.5; z < 20; z++) {
        let top = -Infinity;
        const far = Math.floor(reach + 0.5);
        for (let dx = -far; dx <= far; dx++) for (let dz = -far; dz <= far; dz++) top = Math.max(top, eager.get(x + dx + "," + (z + dz)) ?? -Infinity);
        assert.equal(roofs.topAt(x, z, reach), top);
      }
  assert.equal(asked, dropped + kept, "each cell is held against the ground once");
});

test("riders keep both feet on the deck and their hands on the bars and the rail", () => {
  const joints = (pose: Pose) => place(pose, newPlaced()).at;
  for (const t of [0, 3, 7]) {
    for (const angle of [-0.45, 0, 0.45]) {
      const at = joints(onScooter(t, angle, 0.3));
      for (const [name, k] of [["handL", -1], ["handR", 1]] as const) {
        const [x, y, z] = at[bone[name]];
        const half = grips.wide - 0.045;
        const away = Math.hypot(x - k * half * Math.cos(angle), y + footrest - grips.y, z + footing - (grips.z - k * half * Math.sin(angle)));
        assert(away < 0.13, `${name} is ${away.toFixed(2)} m from its grip at ${angle}`);
      }
      for (const name of ["footL", "footR"] as const) assert(Math.abs(at[bone[name]][0]) < 0.1 && at[bone[name]][1] < 0.12);
    }
    for (const steer of [-1, 0, 1]) {
      const at = joints(onBoard({ t, steer, crouch: 0.4 }));
      for (const name of ["footL", "footR"] as const) assert(Math.abs(at[bone[name]][2]) < 0.4 && at[bone[name]][1] < 0.12);
    }
    const [x, y, z] = joints(atRail(t, 0.37, 0.1))[bone.handR];
    assert(Math.hypot(x - 0.45, y - 1.97, z + 0.08) < 0.13, `hand at ${x}, ${y}, ${z}`);
  }
});

test("rides pass people who come toward them, go the same way or follow, without touching or pushing them along", () => {
  for (const make of [createScooter, createHoverboard])
    for (const fast of [false, true])
      for (const keepsLine of [false, true])
        for (const [name, along, pace, asides] of [
          ["toward", 40, -1.4, [0]],
          ["same way", 12, 1.3, [0]],
          ["same way, quicker", 6, 1.6, [-0.2]],
          ["a pair", 30, -1.3, [-0.35, 0.35]],
          ["a pair the same way", 10, 1.3, [-0.35, 0.35]],
          ["behind", -0.56, 5, [0]],
          ["standing", 25, 0, [0.1]],
        ] as const) {
          const what = `${make.name} ${name}${fast ? " fast" : ""}${keepsLine ? " on a line" : ""}`;
          const ride = make(flat());
          ride.place(0, 0, 0);
          const people = asides.map((x) => ({ x, z: -along }));
          let nearest = 9,
            pushed = 0;
          for (let t = 0; t < 10; t += 1 / 60) {
            for (const p of people) {
              p.z -= pace / 60;
              // As in people/paths.ts: nobody stands inside the player.
              const dx = p.x - ride.state.x,
                dz = p.z - ride.state.z,
                away = Math.hypot(dx, dz);
              nearest = Math.min(nearest, away);
              if (away >= 0.56) continue;
              if (name !== "behind") pushed += 0.56 - away;
              Object.assign(p, { x: ride.state.x + (dx / away) * 0.56, z: ride.state.z + (dz / away) * 0.56 });
            }
            // A player who keeps to the middle of a walk with small corrections.
            const off = Math.atan2(ride.state.x, 2.2 + ride.state.speed * 0.42) - ride.state.yaw;
            const steer = keepsLine && Math.abs(off) > 0.05 ? -Math.sign(off) : 0;
            ride.update(1 / 60, { ...still, go: 1, fast, ...courtesy(ride.state, people, steer) });
          }
          const gone = Math.hypot(ride.state.x, ride.state.z);
          assert(gone > 38, `${what}: only ${gone.toFixed(1)} m in 10 s`);
          assert(nearest > 0.45, `${what}: passed at ${nearest.toFixed(2)} m`);
          assert(pushed < 0.4, `${what}: pushed somebody ${pushed.toFixed(2)} m`);
        }
});

test("with only W held a ride goes round one person after another and comes back to its own line", () => {
  for (const make of [createScooter, createHoverboard]) {
    const ride = make(flat()), care = createCourtesy();
    ride.place(0, 0, 0);
    // All stand a little to the left, so each is passed on the right.
    const people = Array.from({ length: 8 }, (_, i) => ({ x: -0.1 + i * 0.5, z: -4 - i * 5 }));
    let most = 0;
    for (let t = 0; t < 14; t += 1 / 60) {
      ride.update(1 / 60, care({ ...still, go: 1 }, ride.state, people));
      most = Math.max(most, Math.abs(ride.state.yaw));
      for (const p of people) assert(Math.hypot(p.x - ride.state.x, p.z - ride.state.z) > 0.45, `${make.name} ran into somebody`);
    }
    assert(most < 1.2, `${make.name} turned ${most.toFixed(2)} away`);
    assert(Math.abs(ride.state.yaw) < 0.06, `${make.name} goes on at ${ride.state.yaw.toFixed(2)}`);
    // Whoever steers chooses a new line.
    for (let t = 0; t < 1; t += 1 / 60) ride.update(1 / 60, care({ ...still, go: 1, steer: 1 }, ride.state, people));
    const chosen = ride.state.yaw;
    for (let t = 0; t < 2; t += 1 / 60) ride.update(1 / 60, care({ ...still, go: 1 }, ride.state, people));
    assert(chosen < -0.3 && Math.abs(ride.state.yaw - chosen) < 0.35, `${make.name} turned back from ${chosen.toFixed(2)} to ${ride.state.yaw.toFixed(2)}`);
  }
});

test("with nowhere to go around, a ride slows to a creep before somebody in front", () => {
  const s = createScooter(flat());
  s.place(0, 0, 0);
  const person = { x: 0, z: -30 };
  while (s.state.z - person.z > 1.1) s.update(1 / 60, { ...still, go: 1, fast: true, ...courtesy(s.state, [person], 0, () => true) });
  assert(s.state.speed < 2.6, "still at " + s.state.speed);
});
