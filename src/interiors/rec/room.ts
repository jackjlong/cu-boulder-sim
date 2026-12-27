import type { Builder } from "../build.ts";
import type { GridBox } from "../surface.ts";
import { climbing, lounge, passage } from "./climb.ts";
import { gymHall } from "./crossing.ts";
import { ante, gym } from "./gym.ts";
import { arcade, hall, lower, throat, upper } from "./lobby.ts";

/** The light grid covers every room, from the climbing hall's floor to the roof of the gym. */
export const grid: GridBox = { min: [86.8, -8.4, -216.5], cells: [118, 17, 140], step: 0.85 };

/** Collect every surface. The baker calls this too, so it must not touch the page. */
export function* collect(b: Builder): Generator<void, void> {
  for (const part of [throat, arcade, hall, upper, lower, passage, lounge, climbing, ante, gymHall, gym]) {
    part(b);
    yield;
  }
}
