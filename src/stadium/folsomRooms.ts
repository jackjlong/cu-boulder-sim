import { Group } from "three";
import type { Interior } from "../interiors/interior.ts";
import { stadiumShapes } from "./access.ts";
import { crossWalk } from "./plan.ts";

/** Folsom Field, open on a game day. The walker comes in at gates 2, 3, 4 and 5 and by both ramps beside Dal Ward.
 * Everything seen here is drawn by the site itself. This only says what carries and stops the walker. */
export const folsomRooms: Interior = {
  name: "Folsom Field",
  near: 90,
  far: 260,
  plan: [[255, 453, -205, 36.5]],
  entry: crossWalk.y,
  doors: [],
  shell: [],
  hollow: [],
  *build() {
    const shapes = stadiumShapes();
    yield;
    return { group: new Group(), shapes };
  },
};
