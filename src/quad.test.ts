import { test } from "node:test";
import assert from "node:assert/strict";
import { Box3, PerspectiveCamera, Vector3 } from "three";
import { layLand, measured } from "./ground/land.ts";
import { turfMap } from "./ground/paint.ts";
import { theaterRings } from "./halls/rippon.ts";
import { advance, cameraReach, CHASE, RUN } from "./motion.ts";
import { treeBlocker } from "./planting.ts";
import { ringSet } from "./rings.ts";
import { buildProps, campusSites, collisionRings, drawnTreads, gradedGround, walkingSurface } from "./sites.ts";
import { withBlankCanvas } from "./testWorld.ts";
import { cameraVolumes } from "./visibility.ts";
import { norlinScreens } from "./halls/norlin.ts";

// Doors, stairs and porches of the halls round the Norlin Quad, walked on the ground of the game.

const ground = layLand(gradedGround(measured)).elevationAt;
const built = withBlankCanvas(() => buildProps(ground));
const surface = walkingSurface(ground, built);
const treads = drawnTreads(ground, built);
const { walker, camera } = collisionRings(built);
const world = { rings: walker, cameraRings: camera, nearTrunks: [] };
type Point = { x: number; z: number };

/** One riser and the rise of the ground before it. The walker steps up that much at the foot of a stair. */
const RISER = 0.21;

/** Runs a straight line and gives the end, and the largest change of height in a tenth of a second. */
function run(from: Point, [dx, dz]: readonly [number, number], metres: number) {
  const p = { ...from }, v = { x: dx * RUN, z: dz * RUN };
  let jump = 0, last = surface(p.x, p.z);
  for (let gone = 0; gone < metres; gone += 0.1) {
    advance(p, { ...v }, v, 0.1 / RUN, world);
    const y = surface(p.x, p.z);
    jump = Math.max(jump, Math.abs(y - last));
    last = y;
  }
  return { ...p, y: last, jump };
}

test("the walker climbs Norlin's steps, enters the portico and stops at the doors in its back wall", () => {
  const p = run({ x: -48, z: -1.95 }, [1, 0], 28);
  assert(Math.abs(p.x - -23.42) < 0.02 && Math.abs(p.z - -1.95) < 0.02, JSON.stringify(p));
  assert(Math.abs(p.y - 1.62) < 0.01 && p.jump < RISER, JSON.stringify(p));
  // Along the porch behind the piers, and out again.
  for (const side of [-1, 1]) {
    const end = run({ x: -24.5, z: -1.95 }, [0, side], 20);
    assert(Math.abs(end.x - -24.5) < 0.01 && Math.abs(end.z - (side < 0 ? -15.55 : 11.65)) < 0.05, JSON.stringify(end));
  }
  assert(run({ x: -24, z: -1.95 }, [-1, 0], 14).x < -37.5);
});

test("benches, beds and the piers of the portico are solid", () => {
  assert(Math.abs(run({ x: -48, z: -8.15 }, [1, 0], 20).x - -40.46) < 0.02);
  assert(Math.abs(run({ x: -48, z: -18 }, [1, 0], 20).x - -35.62) < 0.02);
  // A pier stops both ways: from the steps and from inside.
  for (const [x, way, stop] of [[-30, 1, -27.39], [-24, -1, -25.25]] as const) {
    const p = run({ x, z: 5.52 }, [way, 0], 5);
    assert(Math.abs(p.x - stop) < 0.02, JSON.stringify(p));
  }
});

test("the camera has room behind a walker in the portico and never leaves it backwards", () => {
  assert.equal(cameraReach({ x: -26, z: -1.95 }, -Math.PI / 2, world, CHASE), CHASE);
  const p = { x: -24, z: -1.95 };
  assert(p.x + cameraReach(p, Math.PI / 2, world, CHASE) < -23);
});

test("both tower stairs of Old Main reach their doors, hold at the rails and lead down again", () => {
  for (const [x, z, way] of [[-212.3, -47.4, -1], [-212.7, -72.2, 1]] as const) {
    const foot = z - way * 9;
    const up = run({ x, z: foot }, [0, way], 12);
    assert(Math.abs(up.x - x) < 0.02 && Math.abs(Math.abs(up.z - z) - 0.42) < 0.05, JSON.stringify(up));
    assert(Math.abs(up.y - 5.4) < 0.01 && up.jump < RISER, JSON.stringify(up));
    const down = run(up, [0, -way], 9);
    assert(down.y < 3.6 && down.jump < RISER, JSON.stringify(down));
  }
});

test("Macky's three front doors and both wing doors are reached from the walk", () => {
  // Up the front stairs from the street.
  for (const x of [-178, -162.4, -145.3]) {
    const p = run({ x, z: -103 }, [0, -1], 8);
    assert(Math.abs(p.x - x) < 0.02 && p.y > 2.05 && p.jump < RISER, JSON.stringify(p));
  }
  for (const x of [-168.6, -161.9, -155.2]) {
    const p = run({ x, z: -111 }, [0, -1], 9);
    assert(Math.abs(p.x - x) < 0.02 && Math.abs(p.z - -118.03) < 0.05 && p.jump < 0.1, JSON.stringify(p));
    // The sills lie at 2.55.
    assert(Math.abs(p.y - 2.55) < 0.2, JSON.stringify(p));
  }
  for (const [x, wall, way] of [[-207, -197.05, 1], [-117, -127, -1]] as const) {
    const p = run({ x, z: -121.5 }, [way, 0], 12);
    assert(Math.abs(Math.abs(p.x - wall) - 0.42) < 0.1 && Math.abs(p.y - 2.55) < 0.01 && p.jump < RISER, JSON.stringify(p));
  }
});

test("McKenna's arcade is open between its piers", () => {
  for (const z of [-128.65, -124.65, -120.65]) {
    const p = run({ x: -248, z }, [1, 0], 12);
    assert(Math.abs(p.x - -239.32) < 0.02 && Math.abs(p.y - 2.35) < 0.01 && p.jump < RISER, JSON.stringify(p));
  }
  for (const z of [-126.65, -122.65]) assert(Math.abs(run({ x: -248, z }, [1, 0], 12).x - -242.22) < 0.02);
  const p = run({ x: -240.2, z: -128.65 }, [0, 1], 12);
  assert(Math.abs(p.z - -118.52) < 0.02 && p.jump < 0.01, JSON.stringify(p));
});

test("no ground comes up through the floors of the open porches", () => {
  for (const [west, east, north, south, floor] of [[-26.9, -23.1, -15.9, 12, 1.62], [-241.7, -239, -129.9, -118.2, 2.35]])
    for (let x = west; x <= east; x += 0.35) for (let z = north; z <= south; z += 0.5) assert(ground(x, z) < floor, `${x}, ${z}`);
});

test("the outdoor theater is open from the rim down both aisles to the pit, up on the stage and off its back", () => {
  for (const side of [-1, 1]) {
    // Out from the middle between the first rows, then straight north.
    const turn = run({ x: -162 + side * 4, z: 161.57 }, [side * 0.5, -Math.sqrt(0.75)], 6.5), top = run(turn, [0, -1], 15);
    assert(turn.jump < RISER && top.jump < RISER && top.z < 141.1 && top.y > 6.2, JSON.stringify([turn, top]));
    // The steps up the bank, to the walk beside the stage.
    const bank = run({ x: -162.6 + side * 7.9, z: 163.9 }, [0, 1], 3.5);
    assert(bank.z > 167.3 && bank.y > 5.2 && bank.jump < RISER, JSON.stringify(bank));
  }
  const over = run({ x: -162.5, z: 159.8 }, [0, 1], 18);
  assert(over.z > 177.7 && over.jump < RISER, JSON.stringify(over));
  assert(Math.abs(surface(-162.5, 168) - 5.89) < 0.01);
  // Benches stop the walker from both sides.
  assert(Math.abs(run({ x: -162, z: 161 }, [0, -1], 4).z - 159.33) < 0.03);
  assert(Math.abs(run({ x: -162, z: 140.5 }, [0, 1], 4).z - 142.3) < 0.03);
});

test("no tree stands on the stones of the outdoor theater, and no grass grows through them", () => {
  const stones = ringSet([...theaterRings]), blocked = treeBlocker(campusSites), turf = turfMap();
  let n = 0;
  for (let x = -181; x < -144; x += 0.5) for (let z = 140; z < 178; z += 0.5) {
    if (!stones(x, z)) continue;
    n++;
    assert(blocked({ x, z, mapped: true }) && turf(x, z) === 0, `${x}, ${z}`);
  }
  assert(n > 2000, `${n} places`);
});

test("the soles meet each drawn step at Norlin, Old Main, Macky, Hellems, Henderson and both theaters", () => {
  // The middle of each stair from its foot to its landing, and how many levels it has, landing included.
  const stairs: Record<string, [from: [number, number], to: [number, number], steps: number]> = {
    Norlin: [[-34.6, -1.95], [-31, -1.95], 6],
    "Old Main, south": [[-212.3, -41.8], [-212.3, -46.5], 12],
    "Old Main, north": [[-212.7, -76.6], [-212.7, -73], 13],
    "Macky, front": [[-162.4, -106.75], [-162.4, -109], 5],
    "Macky, wing": [[-123.95, -121.5], [-126.6, -121.5], 8],
    Hellems: [[-162.6, 103.6], [-162.6, 109], 7],
    Henderson: [[-147.6, 208.8], [-147.6, 208], 3],
    "University Theatre": [[-214.8, 40.6], [-214.8, 45.3], 9],
    "Mary Rippon, aisle": [[-154.75, 154.5], [-154.75, 144], 12],
  };
  for (const [name, [from, to, steps]] of Object.entries(stairs)) {
    const levels = new Set<string>();
    for (let i = 0; i <= 400; i++) {
      const x = from[0] + ((to[0] - from[0]) * i) / 400, z = from[1] + ((to[1] - from[1]) * i) / 400;
      const y = treads(x, z), under = surface(x, z) - (y ?? NaN);
      // The walker follows the edges of the steps, so a sole goes down by up to one riser and never up.
      assert(y !== null && under > -0.03 && under < 0.2, `${name}: ${y} at ${x.toFixed(2)}, ${z.toFixed(2)}, walked at ${surface(x, z).toFixed(2)}`);
      levels.add(y.toFixed(2));
    }
    assert(levels.size >= steps, `${name} has ${levels.size} levels: ${[...levels].join(" ")}`);
  }
});

test("Norlin hides the stadium from the start screen, and nothing once the camera is beside it", () => {
  const ring = campusSites.find(({ name }) => name === "Folsom Field")!.rings!.flat();
  const xs = ring.map(({ x }) => x), zs = ring.map(({ z }) => z);
  const feet = ring.map(({ x, z }) => ground(x, z));
  const stadium = new Box3(new Vector3(Math.min(...xs), Math.min(...feet) - 1, Math.min(...zs)), new Vector3(Math.max(...xs), Math.max(...feet) + 30, Math.max(...zs)));
  const shows = (x: number, z: number) => {
    const eye = new PerspectiveCamera(60, 16 / 9, 0.1, 5000), view = cameraVolumes(undefined, norlinScreens);
    eye.position.set(x, ground(x, z) + 2, z);
    eye.rotation.y = -Math.PI / 2;
    view.update(eye);
    return view.box(stadium);
  };
  // The camera of the start screen stands 6.2 m behind the walker.
  assert(!shows(-106.95, -1.12));
  assert(shows(100, -1.12));
});

test("the open ground under bridges, overhangs and arches is open, and leads to the doors there", () => {
  // Between Visual Arts and the museum, under the Discovery Learning Center, up the stair and through CASE, and past the power plant.
  for (const [x, z, way, far] of [[55.5, 162, [0, -1], 24], [766, 158, [1, 0], 26], [40, 297, [0.1, -0.995], 52], [163, 156, [0, -1], 66]] as const) {
    const end = run({ x, z }, way, far);
    assert(Math.hypot(end.x - x, end.z - z) > far - 1 && end.jump < RISER, JSON.stringify([x, z, end]));
  }
  // Up to the glass of Regent, and to the doors behind the arches of the UMC and the columns of Visual Arts.
  for (const [x, z, way, far, stop, y] of [[323.45, 450, 1, 14, 462.08, 5.68], [330.95, 450, 1, 14, 462.08, 5.68], [323.45, 503, -1, 20, 485.42, 5.68], [330.95, 503, -1, 20, 485.42, 5.68], [-40, 248, -1, 14, 236.42, 7.42], [30, 172, -1, 14, 163.5, -0.9]] as const) {
    const end = run({ x, z }, [0, way], far);
    assert(Math.abs(end.z - stop) < 0.06 && Math.abs(end.y - y) < 0.06 && end.jump < RISER, JSON.stringify([x, z, end]));
  }
  assert.equal(cameraReach({ x: -40, z: 236.6 }, 0, world, CHASE), CHASE);
  // The piers between the arches hold from both sides.
  assert(Math.abs(run({ x: -55.3, z: 243 }, [0, -1], 6).z - 239.17) < 0.03 && Math.abs(run({ x: -55.3, z: 237 }, [0, 1], 4).z - 237.88) < 0.03);
});
