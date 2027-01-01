import { Group } from "three";
import data from "../data/processed/boulder/main-campus/core/folsom.json" with { type: "json" };
import type { Elevation, Site } from "./site.ts";
import { Bowl, bowlPictures } from "./stadium/bowl.ts";
import { gradeBowl } from "./stadium/grade.ts";
import { struts } from "./stadium/street.ts";

// Folsom Field. The measured plan is in src/stadium/plan.ts, and the other files in that folder draw it.
type Point = [number, number];
export const folsomOutline = data.outline as Point[];
export const folsomNorth = data.north as Point[];
export const folsomPitch = data.pitch as Point[];

// One outer boundary, so the player cannot wedge between overlapping rings. Inside it, and at the gates,
// src/stadium/folsomRooms.ts takes over with its own walls and floors.
// The survey also holds the bridge to Champions, which is high above the road.
const walls = folsomOutline.filter(([x, z]) => x < 443 || x > 448 || z > -132.5);
const east = walls.findIndex(([x]) => x === 367.8);
const west = walls.findIndex(([x]) => x === 305.51);
export const folsomRings = [
  [
    ...walls.slice(0, east + 1),
    ...folsomNorth.slice(0, 11).reverse(),
    ...walls.slice(west),
  ].map(([x, z]) => ({ x, z })),
  ...struts.map(({ x, z }) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => ({ x: x + 0.32 * a, z: z + 0.335 * b })),
  ),
];

/** Digs the bowl, its ramps and the concourse floor out of the hillside. */
export const gradeFolsom = gradeBowl;

export function createFolsom(ground: Elevation, _buildings?: Group) {
  const group = new Group();
  group.name = "folsom";
  group.add(new Bowl(ground, folsomOutline), bowlPictures());
  return group;
}

export const folsomSite: Site = {
  name: "Folsom Field",
  rings: folsomRings,
  grade: gradeFolsom,
  // The plaza in front of the south board.
  clear: [
    [304, 370, 24, 42],
    [318, 356, 30, 86],
    // The courts beside Champions and the walk along the club.
    [446, 470, -206, -137],
    [452, 465, -137, 16],
  ],
  build: (ground, buildings) => ({ group: createFolsom(ground, buildings), cull: "whole" }),
};
