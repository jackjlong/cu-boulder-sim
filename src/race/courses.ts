import type { Rides } from "../rides/index.ts";

// Where the races go, and what counts as going through a gate. No page here, so it can be tested.

export type Mode = NonNullable<Rides["state"]["mode"]>;

/** Rides that are fair against each other. The first of each is the one a player gets who comes on foot. */
export const kinds: readonly { name: string; rides: readonly Mode[]; flies?: boolean }[] = [
  { name: "Wheels", rides: ["bike", "scooter"] },
  { name: "Skateboard", rides: ["skateboard"] },
  { name: "Hoverboard", rides: ["board"], flies: true },
  { name: "Jetpack", rides: ["jetpack"], flies: true },
];
/** The ride with that name as people say it, such as "bike". */
export const spoken = (mode: Mode) => (mode === "board" ? "hoverboard" : mode);

/** `x` and `z` on the map, and for a ring in the air the height of its middle. */
type Spot = readonly [x: number, z: number, y?: number];
type Plan = { id: string; name: string; air?: boolean; spots: readonly Spot[] };

// Every leg between two gates on the ground can be ridden in a straight line or along a path, without steps.
const plans: readonly Plan[] = [
  { id: "quad", name: "Quad loop", spots: [[-100, -1], [-62, -34], [-42, -12], [-45, 27], [-97, 29], [-187, 30], [-191, -1], [-152, -28], [-100, -1]] },
  { id: "lake", name: "Varsity Lake", spots: [[-100, -1], [-200, 18], [-300, 0], [-358, -22], [-387, -55], [-346, -91], [-309, -114], [-279, -102], [-235, -88], [-193, -68], [-187, -9], [-153, -27], [-100, -1]] },
  { id: "leeds", name: "Down to Leeds", spots: [[-58, 281], [-22, 286], [11, 292], [55, 297], [103, 315], [140, 345], [213, 345], [297, 345], [374, 344], [434, 363], [494, 366], [549, 371], [554, 402], [626, 408]] },
  { id: "roofs", name: "Over the roofs", air: true, spots: [[-75, -1], [-150, -30, 22], [-212, -60, 42], [-294, -108, 13], [-163, -148, 38], [15, -2, 27], [156, -163, 18], [250, -170, 22], [336, -90, -11], [336, 12, 25], [212, 83, 25], [0, 30, 34], [-75, -1]] },
];

export type Gate = { x: number; z: number; /** The middle of a ring. An arch stands on the ground. */ y?: number; /** The way through it, 0 north. */ yaw: number };
export type Course = { id: string; name: string; air: boolean; /** The start line, the gates and the finish. */ gates: readonly Gate[]; /** Metres, straight from gate to gate. */ length: number };

const heading = (from: Spot, to: Spot) => Math.atan2(from[0] - to[0], from[1] - to[1]);
export const courses: readonly Course[] = plans.map(({ id, name, air = false, spots }) => ({
  id,
  name,
  air,
  gates: spots.map((spot, i) => {
    const before = spots[i - 1] ?? spot,
      after = spots[i + 1] ?? spot;
    // Halfway between the way in and the way out, so that a corner can be cut from either side.
    const [a, b] = [heading(before, spot), heading(spot, after)];
    const [first, second] = spots,
      end = i === spots.length - 1;
    // A loop ends at the arch it began at.
    const yaw = !i ? b : end && spot[0] === first[0] && spot[1] === first[1] ? heading(first, second) : end ? a : Math.atan2(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b));
    return { x: spot[0], z: spot[1], y: spot[2], yaw };
  }),
  length: spots.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - spots[i][0], z - spots[i][1]), 0),
}));

/** What may race on a course: everything on the ground, and only what flies in the air. */
export const allowed = (course: Course, kind: number) => kind in kinds && (!course.air || !!kinds[kind].flies);
export const kindOf = (mode?: string) => kinds.findIndex(({ rides }) => rides.some((ride) => ride === mode));
/** The kind somebody races in who picks this course on this ride. */
export function entry(course: Course, mode?: string) {
  const kind = kindOf(mode);
  return allowed(course, kind) ? kind : course.air ? 3 : 0;
}

/** Half the opening of an arch and the radius of a ring, as they are drawn. */
export const ARCH = 3.7,
  RING = 7;
/** A gate also counts for whoever brushes it. */
const KIND = 1.4,
  /** Metres over the ground at which somebody still goes through an arch. */
  TALL = 8;

type Place = { x: number; y: number; z: number };
/** How far a point is past the plane of a gate, and to the right of its middle. */
export function past(gate: Gate, { x, z }: { x: number; z: number }) {
  const dx = x - gate.x,
    dz = z - gate.z;
  return { ahead: -dx * Math.sin(gate.yaw) - dz * Math.cos(gate.yaw), aside: dx * Math.cos(gate.yaw) - dz * Math.sin(gate.yaw) };
}
/**
 * Whether a step from `a` to `b` goes through a gate. `part` is how far along the step that was, for a time that does not
 * depend on the frame. `hit` is false for somebody who went by it. `floor` is the height of the ground at the gate.
 */
export function crossing(gate: Gate, a: Place, b: Place, floor: number): { part: number; hit: boolean } | undefined {
  const from = past(gate, a),
    to = past(gate, b);
  if (from.ahead < 0 === to.ahead < 0) return;
  const part = from.ahead / (from.ahead - to.ahead);
  const aside = from.aside + (to.aside - from.aside) * part,
    y = a.y + (b.y - a.y) * part;
  // A flyer is measured at the waist.
  const hit = gate.y === undefined ? Math.abs(aside) < ARCH + KIND && y > floor - 3 && y < floor + TALL : Math.hypot(aside, y + 1 - gate.y) < RING + KIND;
  return { part, hit };
}

/** Where the racers wait: rows of three behind the line, the first in the middle. */
export function grid(course: Course, place: number) {
  const { x, z, yaw } = course.gates[0];
  const aside = [0, -1, 1][place % 3] * 2.2,
    back = 2.5 + Math.floor(place / 3) * 3;
  return { x: x + Math.cos(yaw) * aside + Math.sin(yaw) * back, z: z - Math.sin(yaw) * aside + Math.cos(yaw) * back, yaw };
}

/** Milliseconds as a racer reads them, such as 1:04.2. */
export function clockText(ms: number) {
  const tenths = Math.floor(Math.max(0, ms) / 100);
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, "0")}.${tenths % 10}`;
}
export const ordinal = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th"));
