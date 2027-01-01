import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { osmNumber } from "./districts.ts";
import { doorstep } from "./ground/lamps.ts";
import { Vector3 } from "three";
import { inPatches, lampPosts, lines } from "./ground/lamps.ts";
import { holdHour, hourNow, onSetting, settings, tidy } from "./screens/settings.ts";
import { addLight, campusTime, night, sunAt } from "./surfaces/index.ts";
import { lightMap, SIDE, SLOTS, SQUARE } from "./surfaces/lamps.ts";
import { moonAt, setHour } from "./surfaces/light.ts";
import { sunLight } from "./surfaces/sky.ts";

const roads = JSON.parse(readFileSync("data/processed/boulder/main-campus/grounds/roads.geojson", "utf8"));

test("night has a moon that is weaker than the sun, and the day comes back as it was", () => {
  const at = (when: string | Date) => (setHour(sunAt(new Date(when), new Vector3())), { night: night.value, sun: sunLight.value.g });
  const day = at(campusTime), dark = at("2025-09-27T03:30:00Z");
  assert(day.night === 0 && dark.night === 1);
  assert(dark.sun > 0.05 && dark.sun < day.sun / 4, "moonlight " + dark.sun);
  assert(moonAt.y > 0.4, "the moon stands too low to light a walk");
  assert.deepEqual(at(campusTime), day);
});

test("a place holds the night while somebody is there, and then the player's own hour comes back", () => {
  const told: string[] = [];
  onSetting((key) => told.push(key));
  assert.equal(tidy({ hour: "night" }).hour, "night");
  const party = holdHour("night"), field = holdHour("evening");
  assert.equal(hourNow(), "evening");
  field();
  field();
  assert.equal(hourNow(), "night");
  party();
  assert.equal(hourNow(), settings.hour);
  assert.equal(told.filter((key) => key === "hour").length, 4);
});

test("each square of ground lists the lights that reach it, strongest first, and no more than fit", () => {
  const map = lightMap(), of = (x: number, z: number) => [...map.ids.slice((Math.floor(z / SQUARE) * SIDE + Math.floor(x / SQUARE)) * SLOTS)].slice(0, SLOTS);
  map.add(1, 100, 100, 20, 5);
  map.add(2, 104, 100, 20, 50);
  assert.deepEqual(of(101, 101).slice(0, 3), [2, 1, 0]);
  // No part of a square that a light reaches may miss it, or its edge would show.
  for (let a = 0; a < 6.28; a += 0.1) assert(of(100 + 19.9 * Math.cos(a), 100 + 19.9 * Math.sin(a)).includes(1));
  assert(!of(140, 100).includes(1));
  for (let id = 3; id < 40; id++) map.add(id, 101, 101, 20, id);
  assert.equal(new Set(of(101, 101)).size, SLOTS);
  assert(of(101, 101).includes(39) && !of(101, 101).includes(3));
  // Off the map.
  map.add(50, -5, -5, 10, 1);
  map.add(51, -500, 9000, 10, 1);
});

test("a light can be moved, changed and taken away, and its place is used again", () => {
  for (let i = 0; i < 5000; i++) {
    const light = addLight({ at: [0, 1, 0], strength: 2, reach: 5 });
    light.move(3, 1, 3);
    light.set(0xff0000, 4);
    light.remove();
    light.remove();
  }
});

test("lamp posts leave doors, stairs and tunnels free", () => {
  const door = { x: 0, y: 0, z: 0, nx: 0, nz: 1, wide: 2 };
  // A walk that runs past a door 5 m out, climbs a stair and goes on. One post would stand on the stair and one at its foot.
  const walk = { kind: "path", width: 2, line: [[-65, 5], [65, 5]] }, stair = (x: number) => x > 27 && x < 53;
  const guess = lampPosts([walk], [], []), posts = lampPosts([walk], [], doorstep(door), stair);
  const before = ({ x, z }: { x: number; z: number }) => z > 0 && z < 8.5 && Math.abs(x) < 1.6;
  const foot = ({ x }: { x: number }) => !stair(x) && (stair(x - 1.1) || stair(x + 1.1));
  assert(guess.some(before) && guess.some(({ x }) => stair(x)) && guess.some(foot), "this walk does not test anything");
  assert(posts.length > 1 && !posts.some(before) && !posts.some(({ x }) => stair(x)) && !posts.some(foot));

  // The districts repeat the tunnels of the survey without saying so.
  const under = new Set(roads.features.filter((f: any) => f.properties.tunnel).map((f: any) => osmNumber(f.properties.osm_id)));
  assert(under.size > 5);
  for (const { id } of lines(roads) as { id?: number }[]) assert(!under.has(id), `tunnel ${id} would get lamp posts on the road above`);
});

test("lamp posts stand beside the walks, off the paving, clear of walls and trunks", () => {
  const wall = [{ x: -90, z: 20 }, { x: -60, z: 20 }, { x: -60, z: 50 }, { x: -90, z: 50 }];
  const trees = [{ x: -110, z: -20 }, { x: -101, z: -1, clear: 11 }];
  const ways = lines(roads), posts = lampPosts(ways, [wall], trees);
  const quad = posts.filter(({ x, z }) => Math.hypot(x + 100, z) < 120);
  assert(posts.length > 1000 && posts.length < 2400, posts.length + " posts");
  assert(quad.length > 20, quad.length + " on the Quad");
  for (const { x, z } of posts) {
    assert(!(x > -90 && x < -60 && z > 20 && z < 50), "a post in a hall");
    for (const tree of trees) assert(Math.hypot(tree.x - x, tree.z - z) >= (tree.clear ?? 1.9));
  }
  for (const { x, z } of quad)
    for (const { line, width } of ways)
      for (let i = 1; i < line.length; i++) {
        const [[a, b], [c, d]] = [line[i - 1], line[i]], [dx, dz] = [c - a, d - b];
        const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
        assert(Math.hypot(x - a - dx * t, z - b - dz * t) > width / 2, `a post on the paving at ${x}, ${z}`);
      }
});

test("eight lamp posts in a row of the list stand near each other", () => {
  const posts = lampPosts(lines(roads), [], []), sorted = inPatches(posts);
  assert.deepEqual(new Set(sorted), new Set(posts));
  assert.equal(sorted.length, posts.length);
  const wide = (list: typeof posts) => {
    const all: number[] = [];
    for (let i = 0; i + 8 <= list.length; i += 8) { const some = list.slice(i, i + 8), span = (of: (p: (typeof posts)[number]) => number) => Math.max(...some.map(of)) - Math.min(...some.map(of)); all.push(Math.hypot(span((p) => p.x), span((p) => p.z))); }
    return all.sort((a, b) => a - b)[all.length >> 1];
  };
  assert(wide(sorted) < wide(posts) / 3, `${wide(sorted)} m across, and ${wide(posts)} m unsorted`);
});
