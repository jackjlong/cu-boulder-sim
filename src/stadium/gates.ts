import { centre, outward, shoulder, spotAt, upperWest, type Along, type P2 } from "./plan.ts";
import { WALL, wallY } from "./rim.ts";

/** Stone pavilions stand every 13.6 degrees, with four brick bays between them. Counted on the south and drone photographs. */
export const STEP = 13.6;
export const HALF = 1.62;
export const PROUD = 0.42;

export type Gate = {
  name: string;
  u: Along;
  /** Middle of the way through, on the street face. */
  at: P2;
  /** Out of the stadium. */
  out: P2;
  width: number;
  floor: number;
  high: number;
};
export const pavilions = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => ({ k, u: k * STEP }));
/** Arched gates that stand open, numbered as on the photographs. Gate 3 is the mirror of gate 5, which is a guess. */
export const arches = new Map([[-2, "3"], [0, "4"], [2, "5"]]);
export const GATE = { width: 2.5, top: -5.05, deep: 0.62 };

export const wallGates: Gate[] = pavilions.filter(({ k }) => arches.has(k)).map(({ k, u }) => ({
  name: arches.get(k)!, u, at: spotAt(u, WALL + PROUD), out: outward(u), width: GATE.width, floor: wallY.ground + 0.04, high: GATE.top - wallY.ground,
}));

/** The middle of the street wall by angle, and how far it reaches to either side. A little short of its ends. */
const middle = (((upperWest + shoulder) / 2) * Math.PI) / 180;
const far = WALL * Math.cos((((shoulder - upperWest) / 2 - 1) * Math.PI) / 180);
const [aheadX, aheadZ] = [Math.sin(middle), Math.cos(middle)];
/** Half a gate, and room for the next steps of the eye: the crowd is only chosen again after most of a metre. */
const WAY = (GATE.width / 2 + 1.5) ** 2, ROOM = 0.8;
const ways = wallGates.map(({ at: [x, z] }) => [x - centre.x, z - centre.z] as const);

/**
 * What the street wall hides from somebody outside it. From there one sees the stands through the open gates and over the top of
 * the wall, and nowhere else: its windows and doors are closed. Gives back a test that is true for a seat, by the floor under the
 * feet, that cannot be seen. Gives back nothing for an eye inside or above the wall, or on the other side of the stadium.
 */
export function streetView(eye: { x: number; y: number; z: number }) {
  const ex = eye.x - centre.x, ez = eye.z - centre.z, away = Math.hypot(ex, ez);
  if (eye.y > wallY.top || away < WALL + PROUD || ex * aheadX + ez * aheadZ < 0) return;
  return (x: number, y: number, z: number) => {
    // Where the line of sight comes to the round wall, as a share of the whole way.
    const dx = x - eye.x, dz = z - eye.z, long = dx * dx + dz * dz, toward = ex * dx + ez * dz, root = toward * toward - long * (away * away - WALL * WALL);
    if (root <= 0) return false;
    const t = (-toward - Math.sqrt(root)) / long;
    if (t <= 0 || t >= 1) return false;
    const wx = ex + dx * t, wz = ez + dz * t;
    if (wx * aheadX + wz * aheadZ < far) return false;
    if (eye.y + (y + 2 - eye.y) * t > wallY.top - ROOM) return false;
    if (eye.y + (y - eye.y) * t > GATE.top + ROOM) return true;
    for (const [gx, gz] of ways) if ((gx - wx) ** 2 + (gz - wz) ** 2 < WAY) return false;
    return true;
  };
}
