import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { chapterHouses } from "../chapterHouses.ts";
import { sites as districts } from "../districts.ts";
import { placeName, sites } from "../map.ts";
import { landingPoint, SPAWN, WALK_LIMITS } from "../motion.ts";
import { plantCampus, rooted } from "../planting.ts";
import { pavedDepth } from "../rides/ground.ts";
import { clearOfBuses } from "../rides/route.ts";
import { createScooter } from "../rides/scooter.ts";
import { testGround, testRoads } from "../rides/testRoads.ts";
import { choiceFor, choices, viewOf } from "../screens/choices.ts";
import { buildProps, campusSites, collisionRings, openDoors, walkingSurface } from "../sites.ts";
import { campusWorld, withBlankCanvas } from "../testWorld.ts";
import { destination } from "../wayfinding/destination.ts";
import { facing } from "../wayfinding/facing.ts";
import { buildingOutlines } from "../wayfinding/label.ts";
import { walkingGrid } from "../wayfinding/routes.ts";
import { coreBuildings } from "../worlds/boulder/main-campus/core/footprints.ts";
import { boulderRoads } from "./boulderRoads.ts";
import { doorstep, lampPosts, lines } from "./lamps.ts";
import { turfMap } from "./paint.ts";

const pavedAt = pavedDepth(testRoads.values());
const turf = turfMap();

// Add the same stationary obstacles as createCampus. The test world alone has no trees or lamps.
const survey = JSON.parse(readFileSync(new URL("../../data/processed/boulder/main-campus/grounds/roads.geojson", import.meta.url), "utf8"));
const outdoors = withBlankCanvas(() => buildProps(testGround)), surface = walkingSurface(testGround, outdoors), doors = openDoors(surface);
const built = (x: number, z: number) => surface(x, z) - testGround(x, z);
const trees = plantCampus(campusSites, collisionRings(outdoors).planting).trees.filter(clearOfBuses).filter(rooted(built, doors));
const posts = lampPosts(lines(survey), campusWorld.rings, [...trees, ...doors.flatMap(doorstep), { ...SPAWN, clear: 6.5 }], (x, z) => built(x, z) > 0.06);
const trunks = [...trees.map(({ x, z, trunk }) => ({ x, z, r: Math.max(0.18, trunk) })), ...posts.map(({ x, z }) => ({ x, z, r: 0.13 }))];
const nearby = (x: number, z: number) => trunks.filter((p) => Math.abs(p.x - x) < 16 && Math.abs(p.z - z) < 16);

test("each chapter has one existing outline and one map result, outside the quick lists", () => {
  const buildings = [...coreBuildings, ...districts];
  assert.equal(sites.filter((site) => site.chapter).length, chapterHouses.length);
  assert(!choices.some((choice) => choice.landmark?.chapter));
  assert(sites.find((site) => site.name === "Delta Delta Delta")?.aliases?.includes("Tri Delta"));
  const broadway = sites.find((site) => site.chapter?.id === "way/210256190");
  assert.equal(broadway?.name, "Sigma Alpha Epsilon");
  assert(!broadway.aliases?.includes("Sigma Phi Epsilon"));
  for (const { id, name, address, kind } of chapterHouses) {
    const matches = buildings.filter((b) => b.id === id);
    assert.equal(matches.length, 1, name);
    const building = matches[0];
    const hits = sites.filter((site) => site.ring === building.ring || site.name === name);
    assert.equal(hits.length, 1, name);
    const [site] = hits;
    assert.equal(site.ring, building.ring, name);
    assert.equal(site.name, name);
    const aliases = site.aliases ?? "";
    assert(aliases.includes(address) && aliases.includes(kind), name);
    if (building.name && site !== broadway) assert(site.name === building.name || aliases.includes(building.name), building.name);
  }
});

test("each chapter walk and jump reaches the same clear spot facing its own building", () => {
  const outlines = buildingOutlines();
  const grid = walkingGrid({ ...campusWorld, trunks });
  for (const site of sites) {
    if (!site.chapter) continue;
    const { name, x, z, yaw } = site.chapter;
    const choice = choiceFor(site);
    assert.deepEqual(destination(choice.place, SPAWN), { name, x, z, target: "approach" });
    assert(grid.route(SPAWN, { x, z }), name);
    const view = viewOf(choice, { ...campusWorld, trees, trunks });
    assert(view && view.x === x && view.z === z && view.yaw === yaw, name);
    const at = landingPoint(view.x, view.z, { ...campusWorld, nearTrunks: nearby(x, z) });
    assert.deepEqual(at, { x, z }, name);
    assert.equal(placeName(at.x, at.z), name);
    assert.equal(facing(outlines, at, view.yaw), name);
  }
});

test("the walks between Leeds, the Events Center and Kittredge are on campus, the city is not", () => {
  for (const [x, z] of [[754, 536], [591, 270], [804, 202], [330, 540]]) assert.equal(placeName(x, z), "CU Boulder");
  for (const [x, z] of [[700, 0], [1100, 300], [150, 560]]) assert.equal(placeName(x, z), "Boulder");
});

test("beside the stadium the nearest facade names the place, and in the bowl the stadium does", () => {
  for (const [x, z, name] of [[257.07, 10.14, "Monarch of the Plains"], [263, -90, "Balch Fieldhouse"], [360, -80, "Folsom Field"], [332.8, 36.4, "Folsom Field"]] as const) assert.equal(placeName(x, z), name);
});

test("the Hill streets reach the ride map and follow the grade from Arapahoe to Baseline", () => {
  // USGS bare earth at 9th Street in campus metres. A clamped district grid loses this rise.
  assert(Math.abs(testGround(-1070, -499) + 7.94) < 0.5);
  assert(Math.abs(testGround(-946, 956) - 73.8) < 0.5);
  let metres = 0;
  const { left, right, top, bottom } = WALK_LIMITS;
  const world = { rings: campusWorld.rings, nearTrunks: [] as typeof trunks };
  // University at 9th and Arapahoe at 13th run down the island in the GIS.
  // Sample the westbound and eastbound lanes respectively, in metres from the line.
  const lane = new Map([[-10000837, -4], [-10005708, 4.7]]);
  assert(new Set(boulderRoads.map(({ id }) => id)).size >= 233);
  for (const { id, line, name } of boulderRoads) {
    assert(testRoads.has(id) && line.length >= 2, name + " " + id);
    for (let i = 1; i < line.length; i++) {
      const [[x, z], [u, v]] = [line[i - 1], line[i]];
      const length = Math.hypot(u - x, v - z);
      assert(length > 0, "empty segment on " + name);
      const steps = Math.ceil(length * 2);
      metres += length;
      const by = (lane.get(id) ?? 0) / length;
      const startX = x - (v - z) * by, startZ = z + (u - x) * by;
      let y = testGround(startX, startZ);
      // Sample cell centres, since the first or last vertex can lie on the cut at the map edge.
      for (let j = 0; j < steps; j++) {
        const t = (j + 0.5) / steps;
        const a = startX + (u - x) * t, b = startZ + (v - z) * t;
        const here = testGround(a, b);
        const at = name + " near " + a.toFixed(1) + ", " + b.toFixed(1);
        assert(a > left && a < right && b > top && b < bottom, "outside play at " + at);
        assert(pavedAt(a, b) > 0 && turf(a, b) === 0, "missing road at " + at);
        if (j % 20 === 0) world.nearTrunks = nearby(a, b);
        const p = landingPoint(a, b, world);
        assert(p.x === a && p.z === b, "blocked at " + at);
        assert(Math.abs(here - y) < 0.42 * length / steps, "too steep for a scooter at " + at);
        y = here;
      }
    }
  }
  assert(metres > 18000, metres + " m of streets and alleys");
});

test("the ride surface follows the Hill's islands and turnarounds", () => {
  assert(pavedAt(-994, -201) < 0, "University Avenue traffic island");
  assert(pavedAt(-549, -631) < 0, "Arapahoe Avenue traffic island");
  assert(pavedAt(-835, 688) > 0.5, "alley turnaround south of Lincoln Place");
});

// Fixed checkpoints on the city lines and the campus survey. The eastbound lane
// of Arapahoe crosses Boulder Creek, then turns down 38th to Marine on East Campus.
// Both ways on Broadway must ride over the pedestrian underpass at College.
const trips = {
  "9th Street": [[-1070, -499], [-1004, -259], [-994, -233], [-975, -201], [-958, -161], [-952, -138], [-951, -100], [-951, 125], [-949, 165], [-948, 359], [-947, 550], [-946, 956]],
  "10th Street": [[-771, -202], [-772, 154], [-770, 550], [-769, 955]],
  "11th Street": [[-664, 955], [-666, 550], [-667, 82], [-666, -264]],
  "12th Street": [[-561, -85], [-561, 355], [-559, 760], [-558, 956]],
  "13th Street to Baseline": [[-457, -1], [-457, 152], [-457, 356], [-456, 550], [-455, 760], [-455, 955]],
  "University Avenue to campus": [[-975, -198], [-666, -198], [-560, -203], [-440, -204], [-260, -205]],
  "College Avenue": [[-949, 156], [-775, 154], [-670, 153], [-562, 152], [-400, 152], [-365, 155]],
  "Baseline Road": [[-946, 956], [-558, 955], [490, 954], [604, 954], [627, 956]],
  "Euclid Avenue": [[-948, 359], [-665, 357], [-558, 357], [-150, 358]],
  "Aurora Avenue": [[-947, 550], [-670, 550], [-560, 551], [-203, 550]],
  "Pleasant Street": [[-450, -82], [-465, -87], [-530, -87], [-561, -85], [-666, -86], [-951, -85]],
  "Pennsylvania Avenue": [[-951, 0], [-772, -1], [-560, -1], [-460, -1]],
  "Arapahoe to East Campus": [
    [-1070, -499], [-1025, -509], [-783, -572], [-666, -600], [-555, -626], [-535, -631], [-490, -645], [-442, -654], [0, -657], [660, -660],
    [770, -654], [1050, -652], [1860, -654], [2066, -648], [2066, -595], [2065, -583], [2061, -573], [2055, -564], [2044, -556], [2030, -550], [1840, -549],
  ],
  "Broadway southbound": [
    [-666, -602], [-667, -591], [-652, -531], [-635, -466], [-585, -350], [-524, -203], [-488, -130], [-465, -87],
    [-422.61, -5.05], [-392, 51], [-365.21, 101.61], [-359.39, 113.27], [-354.39, 123.09], [-343.45, 139.92], [-327.26, 157.05], [-319.61, 164.81], [-282.95, 194.1],
  ],
  "Broadway northbound": [
    [-261.03, 195.59], [-304.79, 163.55], [-319.86, 150.43], [-332.72, 135.13], [-338.59, 125.84], [-357.8, 91.95],
    [-403.26, 6.38], [-433.88, -54.25], [-483, -146], [-512, -203], [-546, -284], [-561, -318], [-626, -468], [-660, -592], [-666, -602],
  ],
};

for (const [name, route] of Object.entries(trips)) test("ride " + name + " without leaving the street", () => {
  const world = { rings: campusWorld.rings, nearTrunks: [] as typeof trunks, elevationAt: testGround, pavedAt };
  const ride = createScooter(world), p = ride.state;
  const [[x, z], [u, v]] = route;
  ride.place(x, z, Math.atan2(x - u, z - v));
  let frames = 0;
  for (let i = 1; i < route.length; i++) {
    const [[a, b], [c, d]] = [route[i - 1], route[i]];
    const dx = c - a, dz = d - b, length = Math.hypot(dx, dz);
    // Aim five metres along the current line. Steer into the next bend before the intersection.
    for (let tick = 0; ; tick++) {
      const along = ((p.x - a) * dx + (p.z - b) * dz) / length;
      if (along > length - (i === route.length - 1 ? 0.3 : 4)) break;
      if (frames++ % 60 === 0) world.nearTrunks = nearby(p.x, p.z);
      const ahead = (along + 5) / length;
      const angle = Math.atan2(p.x - a - dx * ahead, p.z - b - dz * ahead) - p.yaw;
      const steer = Math.min(1, Math.max(-1, -4 * Math.atan2(Math.sin(angle), Math.cos(angle))));
      const x = p.x, z = p.z;
      ride.update(1 / 30, { go: 1, steer, fast: false, lift: 0, most: 4.5 });
      const at = p.x.toFixed(1) + ", " + p.z.toFixed(1);
      assert(tick < (length / 3 + 4) * 30, "stopped at " + at);
      assert(p.paved && pavedAt(p.x, p.z) > 0.9 && turf(p.x, p.z) === 0, "off the road at " + at);
      assert(Math.abs(testGround(p.x, p.z) - testGround(x, z)) < 0.25 * Math.hypot(p.x - x, p.z - z), "abrupt grade at " + at);
    }
  }
  const [endX, endZ] = route.at(-1)!;
  assert(Math.hypot(p.x - endX, p.z - endZ) < 1);
});
