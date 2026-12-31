import assert from "node:assert/strict";
import { test } from "node:test";
import { Collider } from "../interiors/collider.ts";
import { folsomRings } from "../folsom.ts";
import { doorways } from "../kit/hall.ts";
import { advance, RUN, WALK, type Feet, type Indoors } from "../motion.ts";
import { stadiumShapes } from "./access.ts";
import { folsomRooms } from "./folsomRooms.ts";
import { crossWalk, lowerR, lowerY, midfield, seatPlaces, seats, spot, spotAt, turfAt, upper, upperR, upperY, upEast, type P2 } from "./plan.ts";
import { courts } from "./plaza.ts";
import { practice } from "./practice.ts";

const bowl = new Collider(stadiumShapes());
const street = -8.1;
const indoors: Indoors = {
  within: (x, z) => folsomRooms.plan.some(([west, east, north, south]) => x > west && x < east && z > north && z < south),
  owns: (ring) => ring === folsomRings[0],
  floorAt: (x, y, z) => bowl.floorAt(x, y, z),
  push: (p, low, high, r) => bowl.push(p, low, high, r),
};
const world = { rings: folsomRings, nearTrunks: [], indoors };

/** Walk through some points. Fails when the walker gets stuck or falls. */
function walk(p: Feet, to: readonly P2[], speed = WALK) {
  const v = { x: 0, z: 0 };
  for (const [x, z] of to) {
    let time = 0;
    while (Math.hypot(x - p.x, z - p.z) > 0.25) {
      const far = Math.hypot(x - p.x, z - p.z);
      const before = p.y!;
      advance(p, v, { x: ((x - p.x) / far) * speed, z: ((z - p.z) / far) * speed }, 1 / 60, world);
      // Outside the walls the ground is the street.
      if (bowl.floorAt(p.x, p.y!, p.z) === undefined) p.y = p.z > 0 ? street : before;
      assert(p.y! > before - 0.4, `fell from ${before.toFixed(2)} to ${p.y!.toFixed(2)} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
      assert((time += 1 / 60) < 90, `stuck at ${p.x.toFixed(2)}, ${p.y!.toFixed(2)}, ${p.z.toFixed(2)} on the way to ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  return p;
}
const near = (a: number, b: number, by: number, what: string) => assert(Math.abs(a - b) < by, `${what}: ${a} is not ${b}`);
const on = (u: number, r: number): [number, number, number] => {
  const [x, z] = spot(u, r);
  return [x, -18, z];
};
/** Points along the bowl at one radius. */
const round = (from: number, to: number, r: number) => {
  const n = Math.ceil(Math.abs(to - from) / 4);
  return Array.from({ length: n + 1 }, (_, i) => spot(from + ((to - from) * i) / n, r));
};

for (const [gate, portal] of [[0, 0], [27.2, 26.5], [-27.2, -26.5]])
  test(`in by the gate at ${gate} degrees, along the concourse, to the rows and down to the field`, () => {
    const [x, z] = spotAt(gate, 83);
    const p: Feet = { x, y: street, z };
    walk(p, [spotAt(gate, 75), spotAt(gate, 71)]);
    near(p.y!, -7.72, 0.05, "concourse floor");
    walk(p, [...round(gate, portal, 71), spotAt(portal, 66), spotAt(portal, 60.5)]);
    near(p.y!, crossWalk.y, 0.05, "walk between the tiers");
    const side = gate < 0 ? -1 : 1;
    const aisle = side * 65.9;
    walk(p, [...round(portal, aisle, 59.9), spot(aisle, lowerR(16)), spot(aisle, 36)]);
    near(p.y!, -16.76, 0.1, "walk in front of the rows");
    walk(p, [...round(aisle, side * 77, 37.5), spotAt(side * 83, 37.8), spotAt(side * 87, 37.8), [336.3 + side * 31.6, -42], [336.3 + side * 31.6, -32], [336, -60]], RUN);
    near(p.y!, turfAt(336), 0.03, "field");
  });

test("up a steel stair and to the last row of the upper tier", () => {
  const p: Feet = { x: spotAt(24, 60)[0], y: crossWalk.y, z: spotAt(24, 60)[1] };
  walk(p, [spotAt(27.5, 60.9), spotAt(28.2, 62), spotAt(32.8, 62), spotAt(32.8, 64), spotAt(32.8, upperR(19) + 0.35)]);
  near(p.y!, upperY(19), 0.15, "last row");
  const q: Feet = { ...p };
  assert.throws(() => walk(q, [spotAt(32.8, 80)]), /stuck/, "the parapet holds");
});

test("in beside Balch, and down both ramps to the field", () => {
  const p: Feet = { x: 257.6, y: -7.6, z: -34 };
  walk(p, [[264, -36], [272.5, -42], spotAt(-88, 60), spotAt(-80.5, 60)]);
  near(p.y!, crossWalk.y, 0.05, "walk between the tiers");
  for (const [from, by] of [[[300, -200], [[300, -185], [302, -172], [306, -155], [306, -144]]], [[375, -200], [[375, -185], [369, -171], [365, -155], [364, -144.5]]]] as [P2, P2[]][]) {
    const w: Feet = { x: from[0], y: bowl.floorAt(from[0], -14, from[1])!, z: from[1] };
    walk(w, [...by, [336, -100]], RUN);
    near(w.y!, turfAt(336), 0.03, "field");
  }
});

test("from the walk between the tiers to the terrace at Champions and down its rows", () => {
  const u = upEast(-134);
  const p: Feet = { x: spot(u, 60)[0], y: crossWalk.y, z: -134 };
  walk(p, [[401, -137], [403.4, -138.4], [403.4, -141], [399.6, -141], [401, -146]]);
  near(p.y!, -6.6, 0.02, "terrace");
  walk(p, [[396, -160], [387.5, -165], [381, -154]]);
  assert(p.y! < -9 && p.y! > -14.9);
  // And from the same walk down the wide stair to the street.
  const q: Feet = { x: 403, y: crossWalk.y, z: -131.6 };
  walk(q, [[413.6, -131.6]]);
  near(q.y!, -11.25, 0.05, "foot of the stair");
});

test("each door of the indoor practice hall opens on one level court", () => {
  const doors = doorways(practice.plan);
  assert.equal(doors.length, 2);
  for (const { x, y, z, nx, nz, wide } of doors)
    for (const u of [-0.5, 0, 0.5]) {
      const px = x + nx * 0.5 - nz * wide * u, pz = z + nz * 0.5 + nx * wide * u;
      const levels = courts.filter(({ area: [w, e, n, s] }) => px > w && px < e && pz > n && pz < s).map((court) => court.y);
      assert.equal(levels.length, 1, `courts at ${px.toFixed(1)}, ${pz.toFixed(1)}`);
      near(levels[0], y, 0.15, "court in front of the door");
    }
});

test("down the courts between Champions and the practice hall", () => {
  const p: Feet = { x: 465, y: -12.7, z: -145 };
  walk(p, [[465.2, -160], [465.2, -174], [465, -180], [463, -180], [453, -180], [453.5, -184], [463, -184], [463, -196]]);
  near(p.y!, -20.3, 0.05, "lower court");
  walk(p, [[463, -184], [453.5, -184], [453, -180], [463, -180], [465.2, -174], [465.2, -150]]);
  near(p.y!, -12.7, 0.05, "upper court");
  assert.throws(() => walk({ x: 455, y: -12.7, z: -165 }, [[455, -175]], RUN), /stuck/, "the rail holds");
});

test("walls hold from outside, and the field wall and the front rail hold from above", () => {
  for (const [from, to] of [[spotAt(20, 84), spotAt(20, 70)], [[456, -40], [430, -40]]] as [P2, P2][]) {
    const p: Feet = { x: from[0], y: street, z: from[1] };
    assert.throws(() => walk(p, [to], RUN), /stuck/);
  }
  for (const [u, r, y, to] of [[95, 31.9, bowl.floorAt(...on(95, 31.9))!, 25], [20, 36, -16.76, 30], [20, 63.4, upper.foot, 58]]) {
    const [x, z] = spot(u, r);
    const p: Feet = { x, y, z };
    assert.throws(() => walk(p, [spotAt(u, to)], RUN), /stuck/, `rail at ${u}`);
  }
});

test("the seat list covers the stands, and every bench has a floor under it", () => {
  let n = 0, kinds: Record<string, number> = {};
  const sections = new Set<number>();
  for (const seat of seats()) {
    kinds[seat.kind] = (kinds[seat.kind] ?? 0) + 1;
    sections.add(seat.section);
    if (n++ % 41 || seat.kind === "chair") continue;
    const y = bowl.floorAt(seat.x, seat.y, seat.z);
    assert(y !== undefined && Math.abs(y - seat.y) < 0.35, `seat ${JSON.stringify(seat)} floor ${y}`);
  }
  console.log(n, kinds, sections.size, "sections");
  assert(n > 42000 && n < 54000, String(n));
  assert(lowerY(31) < crossWalk.y);
});

test("the packed seats are x, y, z, yaw, and everyone looks toward the field", () => {
  const list = seatPlaces();
  assert.equal(list.length % 4, 0);
  assert(list.length / 4 > 40000);
  for (let i = 0; i < list.length; i += 4) {
    const [x, , z, yaw] = list.subarray(i, i + 4);
    // Yaw 0 looks to -z and a quarter turn looks to -x. Seats near the ends look across the field, so aim at the nearest part of it.
    const aim = [midfield.x - x, Math.max(-125, Math.min(-45, z)) - z];
    const ahead = (-Math.sin(yaw) * aim[0] - Math.cos(yaw) * aim[1]) / Math.hypot(aim[0], aim[1]);
    assert(ahead > 0.6, `seat ${i / 4} at ${x}, ${z} looks away, ${ahead}`);
  }
});

test("a bench stops a step across the rows, and the way along a row stays open", () => {
  const all = [...seats()];
  for (const number of [103, 110, 118, 212]) {
    const own = all.filter((seat) => seat.section === number), row = own.filter((seat) => seat.row === own[own.length >> 1].row), // Well away from an aisle.
      middle = row.findIndex((a, i) => row[i - 7] && row[i + 7] && Math.hypot(row[i - 7].x - row[i + 7].x, row[i - 7].z - row[i + 7].z) < 6.9), seat = row[middle], ahead = [-Math.sin(seat.yaw), -Math.cos(seat.yaw)];
    // Standing in front of a bench, facing the field.
    const stand = (): Feet => ({ x: seat.x + ahead[0] * 0.42, y: seat.y, z: seat.z + ahead[1] * 0.42 });
    const to = (far: number): P2 => [seat.x + ahead[0] * far, seat.z + ahead[1] * far];
    assert.throws(() => walk(stand(), [to(2.6)]), /stuck/, `down in ${number}`);
    assert.throws(() => walk(stand(), [to(-2)]), /stuck/, `up in ${number}`);
    const beside = row[middle + 5];
    walk(stand(), [[beside.x + ahead[0] * 0.42, beside.z + ahead[1] * 0.42]]);
  }
});

test("up from the west ramp onto Dal Ward's stand, by its terraces and by the chairs, to the walk along the building", () => {
  const p: Feet = { x: 308, y: bowl.floorAt(308, -19, -151.6)!, z: -151.6 };
  // Finish the turn on the landing, south of the rail at z = -148.1.
  // Turning 25 cm short of -148.2 leads behind it at a brisk walk.
  walk(p, [[312.1, -151.4], [312.15, -147.9], [314, -147.9]]);
  near(p.y!, -19.1, 0.05, "lowest terrace");
  const chairs: Feet = { ...p };
  walk(p, [[322.6, -147.9], [322.6, -154.4], [322.6, -161.9], [322.6, -166]]);
  near(p.y!, -13.98, 0.1, "top terrace");
  walk(chairs, [[324.4, -148], [324.4, -165], [336, -167], [358, -166]]);
  near(chairs.y!, -13.98, 0.05, "walk along the building");
  assert.throws(() => walk({ ...chairs }, [[358, -172]]), /stuck/, "the building holds");
});
