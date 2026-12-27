import { box, hallSite, middle, punched, row, serviceDoor, steps, type Mass } from "../kit/index.ts";
import { tiles } from "./parts/engineering.ts";

// Stadium Ticket Building: one narrow room under a tile roof that falls west, with a small higher roof at each end. Outline: survey
// way/206453460. Roof: laser scan, 2020. CU's Aerial8 (2016) shows a dark north doorway. Its size, the east door and west ticket windows are estimates.

const floor = -10;
const window = punched({ w: 1.1, h: 0.72, deep: 0.16, surround: { finish: "concrete", wide: 0.12, out: 0.02 }, sill: { high: 0.08, out: 0.25 }, fill: { kind: "sash", glass: "glassOffice" } });

const edges = { over: 0.35, overRake: 0.12 };
const masses: Mass[] = [
  { name: "north end", outline: box(452.8, 456.5, 13.2, 17.6), roof: { ...tiles([454.38, -7.04, 14.77, 21.2, 0]), ...edges }, faces: [{ on: "n", rows: [row(0, middle(0), serviceDoor({ w: 0.9, h: 1.9 }))] }, { on: "w", rows: [row(0.85, middle(0), window)] }] },
  {
    name: "booths", outline: box(452.78, 456.45, 17.4, 29.4), roof: { ...tiles([454.77, -7.61, 23.43, 21.2, 270]), ...edges },
    faces: [{ on: "w", rows: [row(0.42, middle(-4.4, -2.2, 0, 2.2, 4.4), window)] }, { on: "e", rows: [row(-0.15, middle(0), serviceDoor())] }],
  },
  { name: "south end", outline: box(452.8, 456.5, 29.2, 33.2), roof: { ...tiles([455.65, -6.66, 31, 18.1, 180]), ...edges }, faces: [{ on: "s", rows: [row(0.85, middle(0), window)] }, { on: "w", rows: [row(0.85, middle(0), window)] }] },
];

export const ticketBuilding = hallSite({
  name: "Stadium Ticket Building", floor, walls: "sandstone", masses,
  // The walk falls away from the doorway. The aerial does not resolve the landing.
  parts: [steps({ at: [454.65, 13.2], faces: "n", wide: 1.45, top: floor, landing: 0.85, rails: null, cheeks: null })],
}, { footprints: ["Stadium Ticket Building"] });
