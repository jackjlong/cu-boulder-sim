import { Group } from "three";
import { HallModel, hallOutlines, hallPlan } from "./kit/index.ts";
import type { Elevation, Site } from "./site.ts";
import { champions } from "./stadium/champions.ts";
import { dalWardHall } from "./stadium/dalHall.ts";
import { dalWardExtras } from "./stadium/northBoard.ts";

// Dal Ward and Champions Center, OSM ways 46371963 and 377378269. Each is a plan for the building kit.
// The notes in src/stadium/dalHall.ts and src/stadium/champions.ts say what was measured.
export const ids = new Set(["way/46371963", "way/377378269"]);
// The kit's finishes import a picture, which only Vite can load. The tests run without it and need just the plans.
// A plain import can take over once src/kit/finishes.ts names its picture by URL.
const kit = import.meta.env && import.meta.glob<typeof import("./kit/finishes.ts")>("./kit/finishes.ts", { eager: true })["./kit/finishes.ts"];
const plans = [hallPlan(dalWardHall), hallPlan(champions)];

export function createDalWard(_buildings?: Group, ground: Elevation = () => -21) {
  kit?.installFinishes();
  const group = new Group();
  group.name = "dal-ward-champions";
  group.add(...plans.map((plan) => new HallModel(plan, ground)), dalWardExtras());
  return group;
}

const outlines = plans.map((plan) => hallOutlines(plan, () => plan.floor - 1));

export const dalWardSite: Site = {
  name: "Dal Ward and Champions Center",
  footprints: [...ids],
  rings: outlines.flatMap(({ rings }) => rings),
  low: outlines.flatMap(({ low }) => low),
  build: (ground, buildings) => ({ group: createDalWard(buildings, ground), cull: "whole" }),
};
