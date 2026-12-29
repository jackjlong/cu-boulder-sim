import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { lampPosts } from "../ground/lamps.ts";
import { measured } from "../ground/land.ts";
import { lit } from "../kit/lit.ts";
import { drawHall } from "../kit/hall.ts";
import { Sink, type HallSite } from "../kit/index.ts";
import { advance, BODY_RADIUS, WALK } from "../motion.ts";
import { ringSet } from "../rings.ts";
import { collisionRings, drawnTreads, walkingSurface } from "../sites.ts";
import { withBlankCanvas } from "../testWorld.ts";
import { fitterWindows } from "./fitter.ts";
import { foxLights } from "./fox.ts";
import { sites } from "./west.ts";

const built = sites.map(site => ({ site }));
const { walker, camera } = collisionRings(built);
const world = { rings: walker, cameraRings: camera, nearTrunks: [] };
const height = walkingSurface(measured, built);

test("west shop walls and openings draw at both distances", () => {
  for (const site of sites.filter(site => "plan" in site) as HallSite[]) {
    for (const far of [true, false]) {
      const { sink, problems } = drawHall(site.plan, new Sink(far), measured);
      assert.deepEqual(problems, [], site.name);
      assert(sink.position.length && sink.position.list.subarray(0, sink.position.length).every(Number.isFinite));
    }
  }
});

function westFrom(x: number, z: number) {
  const p = { x, z }, speed = { x: 0, z: 0 };
  let last = height(x, z);
  for (let i = 0; i < 360; i++) {
    advance(p, speed, { x: -WALK, z: 0 }, 1 / 30, world);
    const next = height(p.x, p.z);
    assert(Math.abs(next - last) < 0.21, `step at ${p.x}, ${p.z} from ${last} to ${next}`);
    last = next;
  }
  return p.x - BODY_RADIUS;
}

test("the westward arrival reaches The Sink beside its patio", () => {
  assert(Math.abs(westFrom(-448.2, 10.4) + 470.53) < 0.03);
  assert(Math.abs(westFrom(-465, 13) + 467.92) < 0.03);
});

test("the two inset entrances lead to solid doors behind their street walls", () => {
  for (const z of [70.85, 71.8, 72.83, 73.8]) assert(Math.abs(westFrom(-466, z) + 472.29) < 0.03);
  for (const z of [54.91, 56.49, 58.07]) assert(Math.abs(westFrom(-466, z) + 473.17) < 0.03);
  assert(Math.abs(westFrom(-466, 66) + 470.49) < 0.03);
});

test("The Sink has a clear diagonal entry and a walkable aisle behind each row of chairs", () => {
  const blocked = ringSet(walker), solid = ringSet(camera);
  for (const [x, z] of [[-468.5, 13], [-475, 5.3]]) {
    assert(blocked(x, z));
    assert(!solid(x, z));
  }
  for (let i = 0; i <= 30; i++) {
    const d = i / 10;
    assert(!blocked(-469.8, 11.52 + d, BODY_RADIUS));
    assert(!blocked(-473.4 - d, 6.47, BODY_RADIUS));
    assert(!blocked(-471.29 + d, 7.87 - d, BODY_RADIUS));
  }
});

test("a walker can round the College counter and stand at the corner door", () => {
  const blocked = ringSet(walker);
  assert(blocked(-474, 141.61) && blocked(-468.65, 135));
  for (let i = 0; i <= 30; i++) {
    const d = i / 10;
    assert(!blocked(-471.1 + d, 139.61 + d, BODY_RADIUS));
    assert(!blocked(-473.5 - d, 140.73, BODY_RADIUS));
  }
});

test("the curved ends of The Sink patios leave a direct route to the diagonal door", () => {
  const p = { x: -467.9, z: 4.58 }, speed = { x: 0, z: 0 };
  const forward = { x: -WALK / Math.SQRT2, z: WALK / Math.SQRT2 };
  for (let i = 0; i < 84; i++) advance(p, speed, forward, 1 / 30, world);
  const distance = Math.hypot(p.x + 471.71, p.z - 8.285);
  assert(Math.abs(distance - BODY_RADIUS) < 0.07, `stopped ${distance} m from the door`);
  const blocked = ringSet(walker);
  for (const [x, z] of [[-468.57, 10.97], [-472.93, 4.89]]) {
    assert(blocked(x, z));
    assert(!ringSet(camera)(x, z));
  }
});

test("1163 has a street door next to The Sink and a recessed studio door", () => {
  for (const z of [15.99, 21.2, 27.5]) assert(Math.abs(westFrom(-465, z) + 470.52) < 0.04);
  assert(Math.abs(westFrom(-465, 25.28) + 471.6) < 0.04);
  const blocked = ringSet(camera);
  assert(!blocked(-471, 25.28, BODY_RADIUS) && blocked(-471.7, 25.28));
});

test("the Kinsley courtyard leads past the bay to the door and the outside stairs reach the landing", () => {
  for (const [z, wall] of [[35.96, -475.6], [38.49, -478], [37.3, -469.21], [34.37, -475.06], [31.16, -471.32]]) {
    const start = z < 35 ? -470.83 : -466;
    assert(Math.abs(westFrom(start, z) - wall) < 0.04, `wall at ${z}`);
  }
  assert(ringSet(camera)(-470.7, 37.67));
  assert(Math.abs(height(-477.45, 38.49) - 15.82) < 0.01);
});

test("the Summit patio protects the seating and leaves the single door accessible", () => {
  for (const z of [43.74, 44.06, 44.38]) assert(Math.abs(westFrom(-466, z) + 470.52) < 0.04);
  const blocked = ringSet(walker);
  for (const z of [41.24, 47.8]) {
    assert(Math.abs(westFrom(-466, z) + 468.216) < 0.04);
    assert(!ringSet(camera)(-469.35, z));
  }
  for (const z of [40.34, 47.76]) assert(blocked(-469.35, z));
  for (let i = 0; i < 43; i++) {
    assert(!blocked(-469.4, 41.3 + i * 0.13, BODY_RADIUS));
  }
});

test("1143 has a clear path to each door between the two patios and along the ramp", () => {
  const blocked = ringSet(walker), wall = ringSet(camera);
  for (const z of [51.5, 61.5]) {
    assert(Math.abs(westFrom(-465, z) + 468.218) < 0.035);
    assert(!wall(-469.37, z));
  }
  for (const z of [54.91, 56.49, 58.07]) {
    for (let i = 0; i < 60; i++) assert(!blocked(-466.6 - i * 0.1, z, BODY_RADIUS));
    assert(wall(-473.19, z));
  }
  assert(!wall(-470.77, 55.7) && blocked(-470.77, 55.7));
});

test("the low side of 1143 climbs gently to the same level as the three doors", () => {
  const target = height(-472.5, 56.49);
  for (const z of [54.91, 56.49]) {
    let prev = height(-468.93, z);
    for (let i = 1; i <= 34; i++) {
      const next = height(-468.93 - i * 0.1, z);
      assert(next >= prev - 0.002 && next - prev < 0.055, `ramp at ${z}, step ${i}`);
      prev = next;
    }
    assert(Math.abs(prev - target) < 0.018);
  }
});

test("the Fox has an angled north counter, four entrance leaves and a south display return", () => {
  const blocked = ringSet(camera);
  assert(blocked(-471.55, 69.52) && !blocked(-470.83, 69.52));
  assert(blocked(-471.58, 75.22) && !blocked(-470.9, 75.22));
  assert(blocked(-470.54, 77) && !blocked(-470.44, 77));
  for (const z of [65.9, 71, 77.6]) {
    assert(blocked(-508.2, z) && !blocked(-508.27, z), "the rear wall continues under the gable");
  }
  for (const z of [70.85, 71.8, 72.83, 73.8]) {
    assert(!blocked(-471.83, z, BODY_RADIUS));
    assert(blocked(-472.3, z));
    assert(Math.abs(height(-471.82, z) - height(-471.53, 72.33)) < 0.012);
  }
});

test("path lamps keep clear of the Fox marquee before the close hall loads", () => {
  const start = lit.lamps.length;
  try {
    withBlankCanvas(() => foxLights.build!(measured, new Group()));
    // The path offers a post at the doors first, then four metres either way.
    const path = { kind: "path", line: [[-467.3, 85.91], [-467.3, 57]], width: 2 };
    const under = ({ x, z }: { x: number; z: number }) => x < -467.4 - 0.23 * Math.abs(z - 71.8);
    assert(lampPosts([path], walker, []).some(under));
    assert(!lampPosts([path], walker, lit.lamps.slice(start)).some(under));
  } finally {
    lit.lamps.length = start;
  }
});

test("Tulagi has its own stair door and two doors along a slanted screen", () => {
  const wall = ringSet(camera);
  for (const [z, back] of [[80.525, -471.57], [82.91, -470.49], [85.85, -470.833], [88.405, -471.535], [92.35, -470.49]]) {
    assert(wall(back - 0.022, z) && !wall(back + 0.022, z), `wall at ${z}`);
  }
  assert(Math.abs(westFrom(-466, 80.525) + 471.57) < 0.035);
  assert(!wall(-470.9, 88.4, BODY_RADIUS));
  for (const z of [85.85, 88.405]) {
    const start = -470.49 - (z - 84.6) * 1.4 / 5.1;
    const door = { x: start, z }, length = Math.hypot(5.1, 1.4), dx = 5.1 / length, dz = 1.4 / length;
    const pos = { x: door.x + 3 * dx, z: door.z + 3 * dz }, speed = { x: 0, z: 0 };
    let y = height(pos.x, pos.z);
    for (let i = 0; i < 65; i++) {
      advance(pos, speed, { x: -WALK * dx, z: -WALK * dz }, 1 / 30, world);
      const next = height(pos.x, pos.z);
      assert(Math.abs(y - next) < 0.09);
      y = next;
    }
    assert(Math.abs(Math.hypot(pos.x - door.x, pos.z - door.z) - BODY_RADIUS) < 0.04);
  }
});

test("the north table stays behind the patio rail with an aisle back to the doors", () => {
  const blocked = ringSet(walker);
  assert(blocked(-469.81, 82.89) && !ringSet(camera)(-469.81, 82.89));
  for (let i = 0; i <= 30; i++) {
    assert(!blocked(-468.68, 82 + i * 0.1, BODY_RADIUS));
    assert(!blocked(-467.44, 81.42 + i * 0.1, BODY_RADIUS));
  }
});

test("Nana’s and The Fitter keep clear paths between the posts, rail and glazing", () => {
  const blocked = ringSet(walker), wall = ringSet(camera);
  for (const z of [99.212, 103.51]) {
    assert(Math.abs(westFrom(-466, z) + 471.24) < 0.03);
    assert(wall(-471.26, z) && !wall(-471.17, z));
  }
  for (const z of [95.24, 99.865, 104.16, 108.697]) {
    assert(blocked(-469.55, z) && !wall(-469.55, z));
  }
  assert(blocked(-468.32, 97) && !wall(-468.32, 97));
  for (let i = 0; i < 34; i++) assert(!blocked(-469.04, 94.49 + 0.09 * i, BODY_RADIUS));
  for (let i = 0; i < 101; i++) assert(!blocked(-467.65, 94.25 + 0.15 * i, BODY_RADIUS));
  assert(wall(-471.27, 106.2) && !wall(-471.13, 106.2));
});

test("a displaced path lamp keeps clear of The Fitter's doorstep", () => {
  const start = lit.lamps.length;
  try {
    withBlankCanvas(() => fitterWindows.build!(measured, new Group()));
    const path = { kind: "path", width: 2, line: [[-464.9, 8.36], [-465.11, 11.78], [-467.07, 16], [-467.45, 109.76], [-467.22, 147.31]] };
    const trees = [{ x: -465.7, z: 97.5 }];
    const doorway = ({ x, z }: { x: number; z: number }) => x < -468 && Math.abs(z - 103.5) < 1;
    assert(lampPosts([path], walker, trees).some(doorway));
    assert(!lampPosts([path], walker, [...trees, ...lit.lamps.slice(start)]).some(doorway));
  } finally {
    lit.lamps.length = start;
  }
});

test("1119 has a recessed double entrance and a separate door inside the low rail", () => {
  const wall = ringSet(camera), blocked = ringSet(walker);
  for (const z of [110.04, 111.093]) {
    assert(Math.abs(westFrom(-466.5, z) + 471.38) < 0.025);
    assert(wall(-471.4, z) && !wall(-471.32, z));
    assert(!wall(-470.93, z, BODY_RADIUS));
  }
  for (const z of [109.411, 111.755, 113.82, 116.51]) assert(wall(-470.5, z) && !wall(-470.39, z));
  assert(blocked(-468.835, 115.31) && !wall(-468.835, 115.31));
  for (let i = 0; i <= 90; i++) {
    assert(!blocked(-469.68, 112.89 + 0.05 * i, BODY_RADIUS));
    assert(!blocked(-467.436, 109.11 + 0.1 * i, BODY_RADIUS));
  }
  assert(Math.abs(westFrom(-469.61, 116.52) + 470.48) < 0.026);
});

test("both three-step crossings lead from the road to the upper shop walk", () => {
  const sole = drawnTreads(measured, built);
  for (const [x, z, door] of [[-463.418, 72.131, -472.29], [-464.426, 103.51, -471.24]]) {
    assert(Math.abs(westFrom(-448, z) - door) < 0.04);
    let last = height(x - 0.025, z);
    for (const u of [0.18, 0.53, 0.882]) {
      const y = sole(x + u, z);
      assert(y !== null && last - y > 0.1 && last - y < 0.15);
      last = y;
    }
    assert(Math.abs(last - height(x + 1.08, z)) < 0.015);
  }
});

test("the walk passes behind the trees, bins and bicycles, and the north ramp opens at both ends", () => {
  const blocked = ringSet(walker);
  for (let i = 0; i <= 709; i++) {
    const z = 48.76 + 0.1 * i;
    const x = -467.27 - 0.92 * Math.min(1, Math.max(0, (2.86 - Math.abs(z - 110)) / 1.55));
    assert(!blocked(x, z, BODY_RADIUS), `walk at ${x} ${z}`);
    assert(Math.hypot(x + 467.25, z - 110) > BODY_RADIUS + 0.37);
    assert(Math.abs(height(x, z) - height(x, z - 0.1)) < 0.063);
  }
  for (let i = 0; i <= 59; i++) {
    const x = -463.59, z = 62.24 + 0.1 * i;
    assert(!blocked(x, z, BODY_RADIUS));
    assert(Math.abs(height(x, z) - height(x, z + 0.1)) < 0.019);
  }
  assert(blocked(-464.43, 55.3) && !ringSet(camera)(-464.43, 55.3));
  assert(!blocked(-463.5, 68.83, BODY_RADIUS));
});

test("the raised walk meets the lower pavement without an unguarded curb", () => {
  const blocked = ringSet(walker);
  for (const [a, b] of [[47, 49.2], [93.9, 94.5], [99.4, 99.9], [116.7, 119.4]])
    for (let z = a; z < b; z += 0.1) for (let x = -464.627; x < -462; x += 0.139) {
      if (blocked(x, z, BODY_RADIUS)) continue;
      for (const [dx, dz] of [[0.1, 0], [0, 0.1]]) if (!blocked(x + dx, z + dz, BODY_RADIUS)) {
        assert(Math.abs(height(x + dx, z + dz) - height(x, z)) < 0.055, `drop at ${x} ${z}`);
      }
    }
});
