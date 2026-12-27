import type { Tools } from "../../interiors/interior.ts";
import type { Extra } from "../../people/extras.ts";
import { sit, talk, type Seat } from "../../people/postures.ts";
import { AXIS, HALL, L1, L2, L3 } from "./plan.ts";

// A few students at rest. Who sits where is a guess: each uses a seat that `atrium.ts`, `library.ts`, `cafe.ts` or
// `olson.ts` puts there, so move them together. The numbers at the end pick people without a hat, since hair shows through hats.

type Spot = Omit<Extra, "pose"> & { room: string; seat?: Seat };
const chair = 0.45;
const stool = 0.67;
const low = 0.4;
const at = (room: string, x: number, y: number, z: number, yaw: number, seat?: Seat, seed = 0): Spot => ({ room, x, y, z, yaw, seat, seed: seed || Math.round(x * 13 + z * 7) });

const spots: Spot[] = [
  // Tables under the atrium.
  at("tables", 628.72, L1, 357.93, Math.PI / 2, { height: chair, doing: "read" }),
  at("tables", 627.48, L1, 357.17, -Math.PI / 2, { height: chair, doing: "talk" }),
  at("tables", AXIS + 3.38, L1, 356.52, 0, { height: chair, doing: "phone", legs: "crossed" }),
  at("tables", AXIS - 2.98, L1, 361.98, Math.PI, { height: chair, doing: "read" }),
  // Library.
  at("library", 633.6, L1, 297.75, 0, { height: chair, doing: "read" }),
  at("library", 647, L1, 311.65, Math.PI, { height: chair, doing: "read" }),
  at("library", 616.4, L1, 314.6, -0.7, { height: low, back: 0.25, doing: "phone", legs: "ahead" }),
  // Cafe.
  at("cafe", 635.45, L2, 286.02, 0, { height: chair, doing: "talk" }, 10264),
  at("cafe", 635.45, L2, 284.78, Math.PI, { height: chair, legs: "crossed" }),
  at("cafe", 627.75, L2, 281.22, 0, { height: chair, doing: "read" }),
  at("cafe", 635.06, L2, 297.7, Math.PI / 2, { height: stool, doing: "phone" }),
  // Olson Atrium: tall tables, the oak seating and the desk.
  at("olson", 633.8, HALL, 267.02, 0, { height: stool, doing: "read" }, 10110),
  at("olson", 635.4, HALL, 265.98, Math.PI, { height: stool, doing: "talk" }, 10123),
  at("olson", 632.2, HALL, 272.3, 0.15, { height: low + 0.05, doing: "phone" }),
  at("olson", 635.7, HALL, 272.3, -0.2, { height: low + 0.05, legs: "crossed" }),
  at("olson", 627.7, HALL, 272.8, 0.2, { height: chair, doing: "read" }),
  at("olson", 641.9, HALL, 267.5, 0.9, undefined, 12),
  at("olson", 641.2, HALL, 266.85, 0.9 + Math.PI, undefined, 31),
  // Caruso lounge.
  at("lounge", 616.6, L3, 272.8, 0.35, { height: 0.45, back: 0.2, doing: "phone" }),
  at("lounge", 617.8, L3, 268.9, 4, { height: low, back: 0.25, legs: "crossed" }),
  at("lounge", 624.8, L3, 266, 0.5, { height: low, back: 0.25, doing: "read" }),
];

/** The people. Only those whose room is drawn are drawn. */
export function createSitters(createExtras: Tools["createExtras"], sees: (x: number, y: number, z: number) => ReadonlySet<string> | undefined) {
  const cast = createExtras(spots.map(({ seat, ...spot }) => ({ ...spot, pose: seat ? (t: number) => sit(t, seat) : (t: number) => talk(t) })), { shadows: false });
  let last: ReadonlySet<string> | undefined | null = null;
  return {
    group: cast.group,
    show(x: number, y: number, z: number) {
      const seen = sees(x, y, z);
      if (seen === last) return;
      last = seen;
      cast.only((i) => !seen || seen.has(spots[i].room));
    },
    /** They hold still for anyone who is not close to the building. */
    update({ x, z }: { x: number; z: number }, dt: number) {
      if (x > 595 && x < 670 && z > 250 && z < 385) cast.update(dt);
    },
  };
}
