import assert from "node:assert/strict";
import { test } from "node:test";
import { Ray, Vector3 } from "three";
import { Collider } from "../interiors/collider.ts";
import { folsomRings } from "../folsom.ts";
import { doorways } from "../kit/hall.ts";
import { courts } from "./plaza.ts";
import { practice } from "./practice.ts";
import { advance, landingPoint, RUN, WALK, type Feet, type Indoors } from "../motion.ts";
import { northRings } from "../north.ts";
import { stadiumShapes } from "./access.ts";
import { eastClub } from "./club.ts";
import { folsomRooms } from "./folsomRooms.ts";
import { gradeBowl } from "./grade.ts";
import { Kit } from "./kit.ts";
import { centre, crossWalk, eastColumns, fan, lowerR, lowerY, midfield, outsideGate4, seatPlaces, seats, shoulder, spot, spotAt, terrace, turfAt, upper, upperR, upperY, upEast, type P2 } from "./plan.ts";
import { championsFan } from "./stands.ts";
import { struts } from "./street.ts";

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

test("straight on from where game day begins lies the way in and down to the front row", () => {
  const [x, z, yaw] = outsideGate4, v = { x: 0, z: 0 };
  const p: Feet = { x, y: street, z };
  for (let i = 0; i < 12 * 60; i++) advance(p, v, { x: -Math.sin(yaw) * RUN, z: -Math.cos(yaw) * RUN }, 1 / 60, world);
  near(p.y!, -16.76, 0.1, "front row");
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
  // Nothing is drawn across the last aisle in the west, the edge of the ramp beside it, the paving by Balch and the road under the bridge to Champions. The wall at the end of the paving is only 30 cm high.
  walk({ x: 286, y: -12.05, z: -152 }, [[303, -152], [280, -152]]);
  walk({ x: 303, y: -18.1, z: -172 }, [[297, -178]]);
  walk({ x: 262, y: -7.4, z: -148.5 }, [[271, -148.5], [272, -160], [274, -172], [274, -160]]);
  walk({ x: 453, y: -12.7, z: -138 }, [[430, -137]]);
});

test("the lawn by Balch neither hides the feet nor comes up through the paving", () => {
  // From the street the floor begins level with the ground, or a visitor would walk in under it.
  for (let z = -38; z < -30.8; z += 0.25) {
    let x = 257;
    while (bowl.floorAt(x, -7.3, z) === undefined) x += 0.02;
    near(gradeBowl(() => -7.35)(x, z), -7.62, 0.25, `ground at ${x.toFixed(1)}, ${z}`);
  }
  // Beside the way in the lawn itself carries the walker. No floor lies under it.
  for (const [x, z] of [[262, -40], [267, -41]]) assert.equal(bowl.floorAt(x, -7.3, z), undefined);
  for (let z = -166; z < -145; z += 3) assert(gradeBowl(() => -7)(270, z) < -7.1, `lawn over the paving at ${z}`);
});

test("the camera stays on the player's side of both ramps and of the halls beside the bowl", () => {
  for (const [x, y, z, x1, z1] of [[312.2, -17.5, -158, 315.6, -158], [360.6, -17.4, -160, 357.2, -160], [431, -10.1, -138.6, 431, -142], [335, -12.5, -205.2, 335, -201], [262, -5.8, -130.4, 262, -127]])
    assert(bowl.sweep(new Vector3(x, y, z), new Vector3(x1, y + 0.4, z1), 0.17) < 1, `through the wall beside ${x}, ${z}`);
});

test("there is a floor underfoot wherever somebody presses on beside the field, the ramps and the rows", () => {
  // Each of these led under the turf, a ramp or a stand, or off a high edge. The way to go is in degrees from east, by south.
  const from: [what: string, x: number, z: number, near: number, way: number][] = [
    ["off the east side of the turf", 364, -143, -20.3, 0], ["south from the foot of the east ramp", 368.2, -149.5, -20.1, 90], ["south from the foot of the west ramp", 302, -149.5, -20.1, 90],
    ["off the west ramp by Dal Ward", 307.5, -175, -17.6, 0], ["off its bend", 310, -167.5, -18.5, -50], ["from there to the end of the rows", 302.6, -163.4, -18.8, 165], ["off the east ramp by Dal Ward", 365.5, -175, -18.3, 180], ["off its bend", 362.5, -168.5, -18.6, 220],
    ["under the rows by Champions", 373.8, -169.5, -18.5, -80], ["from the front rows to the south walk", 300.6, -39, -17.4, 90], ["the same in the east", 372, -39, -17.4, 90],
    ["over the rail of the stair to the field", 304.6, -36.6, -18.5, 180], ["the same in the east", 368, -36.6, -18.5, 0], ["behind the field wall", 304.9, -104, -19.85, 185], ["the same in the east", 367.7, -104, -19.85, -5],
    ["up the steps in Dal Ward's stand", 322.6, -150, -19.1, -90], ["aside from those steps", 321.4, -157.2, -16.7, -20], ["the same in the east", 351.4, -157.2, -16.7, 200],
    ["off the terrace at Champions", 378, -174, -6.6, 200], ["over the rail in front of its rows", 374.2, -146, -14.8, 140], ["over the end of the east rows", 390, -138.4, -11.4, -90],
    ["over the end of the west rows", 285.5, -166.3, -11, -90], ["off the paving behind them", 273, -164, -7.1, 0], ["over the low wall beside them", 276.5, -166.5, -7.1, 0],
    ["from the gate beside Balch to the rows", 274.6, -53.4, -7.6, 0], ["from there to the end of the upper tier", 271, -36, -7.6, 90], ["beside the steps at Champions", 403.6, -142.7, -7.6, 180], ["between Balch and the paving", 272.4, -121, -7.1, 180],
    ["off the side of the steps at Champions", 401.2, -141.4, -7, -90], ["from there between the two stands", 399.3, -140.02, -6.6, 180],
    ["over the north end of the upper tier", 412.6, -128.3, -1.6, -90], ["along the last row of the east stand", 410.3, -3.2, 4.3, 120], ["over the rail of the level floor at Champions", 409, -140.5, -7.7, 90],
    ["over the rail of the upper court", 458, -168.5, -12.7, -90], ["over the side of the stairs below it", 458.5, -184.6, -19.2, -90], ["from that court to the practice hall", 471.5, -174.8, -12.7, -112],
  ];
  for (const [what, x, z, y, way] of from) for (const speed of [WALK, RUN]) for (const jumps of [false, true]) for (const turn of [-30, -12, 0, 12, 30]) {
    const p: Feet = { x, y: bowl.floorAt(x, y, z), z, lift: 0 }, v = { x: 0, z: 0 }, a = ((way + turn) * Math.PI) / 180, go = { x: Math.cos(a) * speed, z: Math.sin(a) * speed };
    for (let t = 0; t < 2; t += 1 / 60) {
      p.lift = jumps ? Math.max(0, 6.2 * (t % 0.8) * (0.72 - (t % 0.8))) : 0;
      advance(p, v, go, 1 / 60, world);
      const floor = bowl.floorAt(p.x, p.y!, p.z);
      assert(floor !== undefined && floor > p.y! - 1.2, `${what}: nothing under ${[p.x, p.y!, p.z].map((n) => n.toFixed(2))}`);
      p.y = floor;
    }
  }
});

test("nobody who stops where two pieces of floor meet falls through the seam", () => {
  const seams: [what: string, from: number, to: number, r: number, wide: number, y: number][] = [
    ["the south walk and the first row", -78, 78, 37.6, 0.4, -16.7], ["the concourse inside the gates", -70, 60, 74.6, 0.4, -7.7], ["the last row by Balch's gate", -100, -91, 58.4, 1, -7.8], ["the paving and the last row", -212, -191, 59.6, 2, -7.4],
  ];
  for (const [what, from, to, r, wide, y] of seams) for (let u = from; u < to; u += 0.7) for (let q = r - wide; q < r + wide; q += 0.01) {
    const [x, z] = spot(u, q), floor = bowl.floorAt(x, y + 0.4, z);
    assert(floor !== undefined && floor > y - 1.2, `${what}: no floor at ${x.toFixed(2)}, ${z.toFixed(2)}`);
  }
});

test("from the walk between the tiers to the terrace at Champions and down its rows", () => {
  const u = upEast(-134);
  const p: Feet = { x: spot(u, 60)[0], y: crossWalk.y, z: -134 };
  walk(p, [[401, -137], [403.4, -138.4], [403.4, -141], [399.6, -141], [401, -146]]);
  near(p.y!, -6.6, 0.02, "terrace");
  walk(p, [[396, -160], [386.86, -163.81], [376.6, -151.08]]);
  assert(p.y! < -9 && p.y! > -14.9);
  // That was an aisle. Between two of them the chairs hold.
  assert.throws(() => walk({ x: 382.65, y: bowl.floorAt(382.65, -9, -152.01)!, z: -152.01 }, [[378.62, -148.72]]), /stuck/);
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

test("walls close the ends of the stands, seen from the ramp, the concourse and the rows", () => {
  const ray = new Ray(), [a, b, c, hit] = [0, 0, 0, 0].map(() => new Vector3()), along = (from: P2, to: P2, k: number, y: number) => new Vector3(from[0] + (to[0] - from[0]) * k, y, from[1] + (to[1] - from[1]) * k);
  const end: [P2, P2] = [spotAt(shoulder, 77.6), spotAt(shoulder, 87)];
  for (const [draw, x, y, z, line, at] of [
    [championsFan, 364, -17, -178, [fan.low[0], fan.high[0]], [-18, -16]], [championsFan, 364, -17, -178, terrace[0], [-18, -16]], [eastClub, 410.3, -6, -12.1, end, [-7, -3]], [eastClub, 408.5, 5.4, -7, end, [6.6]], [eastClub, 430, -10, -138, [[425.6, -129.45], [427.4, -129.45]], [-11, -9]],
  ] as [(kit: Kit) => void, number, number, number, [P2, P2], number[]][]) {
    const kit = new Kit();
    draw(kit);
    // Only the upper end of the east wall stands above the rows.
    for (const k of at[0] > 0 ? [0.9, 0.95] : [0.1, 0.5, 0.9]) for (const high of at) {
      const to = along(...line, k, high);
      ray.set(new Vector3(x, y, z), to.clone().sub(new Vector3(x, y, z)).normalize());
      const far = ray.origin.distanceTo(to);
      const drawn = [...kit.buckets.values()].some(({ point }) => {
        for (let i = 0; i < point.length; i += 9) if (ray.intersectTriangle(a.fromArray(point, i), b.fromArray(point, i + 3), c.fromArray(point, i + 6), true, hit) && hit.distanceTo(ray.origin) < far + 0.1) return true;
      });
      assert(drawn, `open at ${to.toArray().map((n) => n.toFixed(1))}`);
    }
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
  for (const [from, to, y = street] of [
    [spotAt(20, 84), spotAt(20, 70)], [[456, -40], [430, -40]], [spotAt(-40.8, 84), spotAt(-40.8, 79)], [spotAt(13.6, 84), spotAt(13.6, 79)], [spotAt(1.4, 82), spotAt(1.4, 78)],
    // The club, Champions and Dal Ward's street front are drawn in front of their survey.
    [[425, -137.5], [425, -141], -11.6], [[338.5, -204.9], [338.5, -202.5], -14], [[320, -203.5], [320, -201.8], -13.9], [[277.9, -168.2], [277.2, -166.5], -7.9],
    [[413, 2], [418.6, 5], street], [[437.5, 14], [435.1, 9.2], -11], [[451, -42.5], [447.3, -47.2], -11.3], [[454.5, -49.5], [449.1, -53.5], -11.3], [[455, -28], [451, -28], -11.3], [[439, -137], [439, -132.6], -11.6], [[272, -35], [274.1, -32.1], -7.6], [[417.5, -135.5], [412.5, -135.5], -11.4], [[372, -178], [376.7, -176], -18.2],
    // In under the courts from the lowest one.
    [[463.5, -185], [463.5, -181], -20.3], [[461.4, -184.5], [461.4, -181], -20.3],
    // A column in the east concourse, a team bench, a goal post, a lamp mast and the rows at the foot of the west ramp.
    [spotAt(eastColumns[0], 71), spotAt(eastColumns[0], 68.6), crossWalk.y], [[311, -91.6], [308, -91.6], -20.2], [[336.4, -35], [336.4, -29.5], -20], [[260, -21], [257.6, -23.3], -7.6], [[308, -150.2], [303.9, -150.2], -20.1],
  ] as [P2, P2, number?][]) assert.throws(() => walk({ x: from[0], y, z: from[1] }, [to], RUN), /stuck/, `into the wall at ${to}`);
  for (const [u, r, y, to] of [[95, 31.9, bowl.floorAt(...on(95, 31.9))!, 25], [20, 36, -16.76, 30], [20, 63.4, upper.foot, 58]]) {
    const [x, z] = spot(u, r);
    const p: Feet = { x, y, z };
    assert.throws(() => walk(p, [spotAt(u, to)], RUN), /stuck/, `rail at ${u}`);
  }
});

test("whoever comes down in a team bench, a table or a goal post can walk away", () => {
  for (const [x, z, a, b] of [[centre.x - 28.45, midfield.z - 1.75, 0.3, 1.7], [centre.x + 28.4, midfield.z - 16, 0.4, 1.2], [midfield.x, -29.36, 0.3, 0.3]])
    for (let dx = -a; dx <= a; dx += 0.1)
      for (let dz = -b; dz <= b; dz += 0.2) {
        const at = landingPoint(x + dx, z + dz, world, turfAt(x));
        const ways = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const go = { x: Math.sin((i * Math.PI) / 4) * WALK, z: Math.cos((i * Math.PI) / 4) * WALK }, v = { x: 0, z: 0 }, p = { ...at };
          for (let t = 0; t < 0.6; t += 1 / 60) advance(p, v, go, 1 / 60, world);
          return Math.hypot(p.x - at.x, p.z - at.z);
        });
        assert(Math.max(...ways) > 0.8 && Math.hypot(at.x - x - dx, at.z - z - dz) < 1.2, `held at ${(x + dx).toFixed(2)}, ${(z + dz).toFixed(2)}`);
      }
});

test("the camera stops before the columns of the south board and of the concourse, and before the bison", () => {
  const stops = (from: Vector3, to: Vector3) => (1 - bowl.sweep(from, to, 0.17)) * from.distanceTo(to);
  for (const { x, z } of struts)
    for (let a = 0; a < 2 * Math.PI; a += Math.PI / 12) {
      const from = new Vector3(x + 4 * Math.sin(a), street + 1.52, z + 4 * Math.cos(a));
      // Not through the wall of the stadium behind them.
      if (Math.hypot(from.x - centre.x, from.z - centre.z) < 80.5) continue;
      assert(stops(from, new Vector3(x, street + 2.4, z)) > 0.5, `the column at ${x.toFixed(1)}`);
    }
  // Nor does it slip past close beside one, which would cover a third of the picture.
  for (const { x, z } of struts)
    for (const side of [-0.65, 0.65]) assert(stops(new Vector3(x + side, street + 1.52, z + 5), new Vector3(x + side, street + 2.4, z - 1)) > 1, `beside the column at ${x.toFixed(1)}`);
  const [a, , c] = northRings[0], bison = new Vector3((a.x + c.x) / 2, street + 2.4, (a.z + c.z) / 2);
  for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) assert(stops(new Vector3(bison.x + dx, street + 1.52, bison.z + dz), bison) > 1.4, "the bison");
  // A walker between the two rows under the stands, with a column behind.
  for (const u of [-20.4, -13.6, -6.8, 6.8, 13.6, 20.4])
    for (const r of [68.2, 74.6]) {
      const [[x, z], [cx, cz]] = [spotAt(u, 71.4), spotAt(u, r)];
      assert(stops(new Vector3(x, -6.2, z), new Vector3(cx, -5.3, cz)) > 0.4, `the column at ${u} degrees, ${r} m`);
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

test("nobody jumps over a food counter into its booth", () => {
  for (const slant of [0, 0.5, 1]) for (let far = 70.5; far < 73.6; far += 0.05) {
    const a = (13.6 * Math.PI) / 180 + slant, go = { x: Math.sin(a) * RUN, z: Math.cos(a) * RUN }, v = { ...go }, [x, z] = spotAt(13.6 - 3 * slant, far), p: Feet = { x, y: -7.72, z, lift: 0 };
    for (let t = 0; t < 0.72; t += 1 / 60) {
      p.lift = 6.2 * t * (0.72 - t);
      advance(p, v, go, 1 / 60, world);
    }
    const r = Math.hypot(p.x - 336.3, p.z + 45);
    assert(r < 74.2, `from ${far.toFixed(2)} to ${r.toFixed(2)} m`);
  }
});

test("nobody who jumps over the field wall by its stair and turns back in the air lands behind it, or stays under the turf", () => {
  for (const w of [-1, 1]) for (const turn of [0.25, 0.4]) for (let z = -46; z < -37; z += 0.25) for (const q of [31.2, 31.8, 32.3]) {
    const x = 336.3 + w * q, p: Feet = { x, y: bowl.floorAt(x, -18, z)!, z }, v = { x: -w * RUN, z: 0 };
    let falling = 0;
    for (let t = 0; t < 1.2; t += 1 / 60) {
      p.lift = Math.max(0, 6.2 * t * (0.72 - t));
      advance(p, v, { x: t < turn ? -w * RUN : w * RUN, z: 0 }, 1 / 60, world);
      const floor = bowl.floorAt(p.x, p.y!, p.z) ?? -21.4;
      falling = floor < p.y! - 0.5 ? falling + 20 / 60 : 0;
      p.y = falling ? Math.max(floor, p.y! - falling / 60) : floor;
    }
    assert(p.y! > -19.6 || Math.abs(p.x - 336.3) < 30.5, `from ${x.toFixed(1)}, ${z} to ${p.x.toFixed(1)}, ${p.y!.toFixed(1)}`);
  }
  for (const [x, z] of [[336, -36], [310, -60], [362, -130], [318, -36]]) {
    const p: Feet = { x, y: -22, z };
    walk(p, [[x + 1, z]]);
    near(p.y!, turfAt(x + 1), 0.05, `field at ${x}, ${z}`);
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
