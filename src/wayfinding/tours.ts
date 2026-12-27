import { bridgePoint } from "../varsitySite.ts";

// Viewpoints on public paths, so reaching a stop never requires entering a building.
export const tours = {
  historic: [
    { name: "Norlin Library", x: -52, z: -5, note: "Norlin Library · Look east for the columns above the library steps." },
    { name: "Macky Auditorium", x: -163, z: -82, note: "Macky Auditorium · Look for the pointed arches beneath the towers." },
    { name: "Old Main", x: -211, z: -22, note: "Old Main · Look up at the ironwork on the roof." },
    { name: "Varsity Lake", ...bridgePoint(0, 0), note: "Varsity Lake · Look over the north side of the bridge for ducks." },
  ],
  south: [
    { name: "UMC", x: -128, z: 214, note: "UMC · Look east toward the sandstone entrance." },
    { name: "Farrand Field", x: 316, z: 284, note: "Farrand Field · Look east across the lawn toward Farrand Hall." },
    { name: "Wolf Law", x: 689, z: 864, note: "Wolf Law · Look northeast for the arches around the courtyard." },
  ],
} as const;
export type Tour = keyof typeof tours;
