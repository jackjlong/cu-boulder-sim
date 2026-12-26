import { beside, hallSite, row, serviceDoor, type Mass } from "../kit/index.ts";
import { pane, tiles } from "./parts/engineering.ts";

// Folsom Bike Station: a small shelter under one low gable. Outline: survey way/216703114. Roof: laser scan, 2020. No
// photograph was found, so the walls, the door and the windows are a GUESS.

const floor = -9.55;

const masses: Mass[] = [
  {
    name: "shelter", outline: [[583.42, 232.35], [586.66, 232.35], [586.66, 239.65], [583.42, 239.65]], roof: { ...tiles([586.51, -6.77, 236.15, 20, 90], [584.51, -6.84, 235.84, 20, 270]), over: 0.55, overRake: 0.45 },
    faces: [
      { on: "w", rows: [pane(floor, ["w", 583.42, 233, 236.2], -8.55, -7.55, 3), row(0.02, beside([583.42, 237.9]), serviceDoor())] },
      { on: "e", rows: [pane(floor, ["e", 586.66, 233, 239], -8.55, -7.55, 5)] },
    ],
  },
];

export const folsomBikeStation = hallSite({ name: "Folsom Bike Station", floor, walls: "sandstone", masses }, { footprints: [216703114] });
