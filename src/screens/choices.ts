import { chapterRoomEntry } from "../interiors/sigmaNu/index.ts";
import { lobbyEntry } from "../interiors/rec/roof.ts";
import { hellemsEntry } from "../interiors/hellems/index.ts";
import { c4cEntry } from "../interiors/c4c/index.ts";
import { diningEntry } from "../interiors/foodCourt.ts";
import { norlinEntry } from "../interiors/norlinLibrary.ts";
import { codeOf, sites, stops, type Landmark, type Stop } from "../map.ts";
import { interiors } from "../interiors/list.ts";
import { busStops } from "../rides/busDriver.ts";
import { ringSet } from "../rings.ts";
import { destination, type Place } from "../wayfinding/destination.ts";
import { picked, standBefore, type Front, type Surroundings, type View } from "./arrival.ts";

// What can be picked on the map: sights, halls, bus stops and the other campuses.

export type { View };
export type Group = "sights" | "halls" | "bus" | "far";
export type Choice = {
  id: string;
  title: string;
  code: string;
  group: Group;
  /** Where the guide leads. */
  place: Place;
  landmark?: Landmark;
  stop?: Stop;
  /** Where a jump lands inside, for a building with rooms. */
  inside?: View;
};

const FAR = new Set(["creek", "east", "seec", "village", "cinc", "hill", "sink", "sigma-nu"]);
/** The first things to see, best first. The rest follow in the order of the list. */
const FIRST = ["leeds", "quad", "folsom", "portico", "old-main", "umc", "varsity"];
const named = new Map(sites.map((site) => [site.name, site]));

const leeds = interiors.find(({ name }) => name.startsWith("Leeds"));
const southDoor = leeds?.doors.find(({ name, way }) => name && way === "z");
const rooms: Record<string, View> = {
  ...(southDoor && { leeds: { x: southDoor.x, z: southDoor.z - 3.4, yaw: 0, pitch: 0.02 } }),
  umc: diningEntry,
  rec: lobbyEntry,
  c4c: c4cEntry,
  portico: norlinEntry,
  "sigma-nu": chapterRoomEntry,
  // The walk above the south stands, with the whole field ahead.
  folsom: { x: 336.3, z: 20, yaw: 0, pitch: -0.05 },
};
const hallRooms: Record<string, View> = { HLMS: hellemsEntry };
const spot = (name: string, { x, z }: { x: number; z: number }): Place => ({
  name,
  ring: [[x - 1, z - 1], [x + 1, z - 1], [x + 1, z + 1], [x - 1, z + 1]],
  entrances: [{ x, z }],
});

const sights = stops.map((stop): Choice => {
  const landmark = stop.of ? named.get(stop.of) : undefined;
  return {
    id: stop.id,
    title: stop.title,
    code: codeOf(stop.of ?? ""),
    group: FAR.has(stop.id) ? "far" : "sights",
    place: landmark ?? spot(stop.title, stop),
    landmark,
    stop,
    inside: rooms[stop.id],
  };
});
const order = ({ id }: Choice) => (FIRST.indexOf(id) + 1 || FIRST.length + 1);
sights.sort((a, b) => order(a) - order(b));

const viewed = new Map(sights.map((choice) => [choice.landmark, choice]));
const HOUSING = /^(Newton|Athens|Marine|Faculty Staff) /;
/** Where Main Campus and its south side lie. Farther halls belong to the other campuses. */
const near = ([x, z]: number[]) => x > -420 && x < 990 && z > -300 && z < 930;
const halls: Choice[] = [];
for (const site of sites) {
  const code = codeOf(site.name);
  if (!code || HOUSING.test(site.name) || !near(site.ring[0]) || halls.some(({ title }) => title === site.name)) continue;
  const sight = viewed.get(site);
  halls.push({ ...(sight ?? { place: site, landmark: site, inside: hallRooms[code] }), id: "hall-" + code, title: site.name, code, group: "halls" });
}
const first = ({ title }: Choice) => Number(/Leeds|Rustandy/.test(title));
halls.sort((a, b) => first(b) - first(a) || a.title.localeCompare(b.title));

// The bus stops in the street. Its mark, the guide and a jump lead to the sign beside it.
const buses = busStops.map(({ name, short }): Choice => {
  const [x, z] = picked[short + " bus stop"];
  return { id: "bus-" + short, title: name, code: "", group: "bus", place: spot(short + " bus stop", { x, z }) };
});

export const choices: readonly Choice[] = [...sights, ...halls, ...buses];

/** The best choice for an outline, even one that no list shows. */
export function choiceFor(site: Landmark): Choice {
  const known = choices.find((c) => c.landmark === site && c.group !== "halls") ?? choices.find((c) => c.landmark === site);
  return known ?? { id: "site-" + site.name, title: site.name, code: codeOf(site.name), group: "halls", place: site, landmark: site };
}

const middleOf = (ring: number[][]) => ring.reduce((sum, [x, z]) => ({ x: sum.x + x / ring.length, z: sum.z + z / ring.length }), { x: 0, z: 0 });
/** The door to look at, or the nearest edge of a place without one. */
function doorOf({ place }: Choice) {
  const main = place.entrances?.filter(({ kind }) => kind === "main");
  return destination(main?.length ? { ...place, entrances: main } : place, middleOf(place.ring));
}
/** Straight out from the wall that a door is in. */
function outOf(ring: number[][], door: { x: number; z: number }) {
  const middle = middleOf(ring);
  let out = { x: door.x - middle.x, z: door.z - middle.z };
  let least = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j],
      dx = ring[i][0] - ax,
      dz = ring[i][1] - az,
      long = Math.hypot(dx, dz) || 1;
    const t = Math.min(1, Math.max(0, ((door.x - ax) * dx + (door.z - az) * dz) / long ** 2));
    const away = Math.hypot(ax + dx * t - door.x, az + dz * t - door.z);
    if (away > least - 0.01 || long < 1.5) continue;
    least = away;
    out = { x: -dz / long, z: dx / long };
  }
  const own = ringSet([ring.map(([x, z]) => ({ x, z }))]);
  return own(door.x + out.x * 2, door.z + out.z * 2) ? { x: -out.x, z: -out.z } : out;
}

/** Whether the map can set the player down at a place. */
export const canLand = (choice: Choice) => !!(choice.stop || choice.landmark?.chapter || doorOf(choice));

/** Somewhere to stand with the front of a place in view. */
export function viewOf(choice: Choice, world: Surroundings): View | undefined {
  if (choice.stop) return choice.stop;
  const spot = picked[choice.place.name];
  if (spot) return { x: spot[0], z: spot[1], yaw: spot[2], pitch: spot[3] ?? 0.16 };
  if (choice.landmark?.chapter) {
    const { x, z, yaw } = choice.landmark.chapter;
    return { x, z, yaw, pitch: 0.16 };
  }
  const door = doorOf(choice);
  if (!door) return;
  const { ring, entrances = [] } = choice.place;
  const out = outOf(ring, door);
  const walls = ringSet(world.rings);
  let clear = 2;
  while (clear < 24 && !walls(door.x + out.x * (clear + 1), door.z + out.z * (clear + 1), 0.6)) clear++;
  const usual = { x: door.x + out.x * clear, z: door.z + out.z * clear, yaw: Math.atan2(out.x, out.z), pitch: 0.16 };
  // The door first, then the other doors and the long sides.
  const fronts: Front[] = [{ x: door.x, z: door.z, out, less: 0 }];
  for (const { x, z, kind } of entrances)
    if (kind === "main" || kind === "yes") fronts.push({ x, z, out: outOf(ring, { x, z }), less: kind === "main" ? 0.02 : 0.08 });
  for (const [i, [bx, bz]] of ring.entries()) {
    const [ax, az] = ring.at(i - 1)!;
    const side = { x: (ax + bx) / 2, z: (az + bz) / 2 };
    if (Math.hypot(bx - ax, bz - az) > 8) fronts.push({ ...side, out: outOf(ring, side), less: 0.15 });
  }
  return standBefore(ring.map(([x, z]) => ({ x, z })), fronts, usual, world);
}
