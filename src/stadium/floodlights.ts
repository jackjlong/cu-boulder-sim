import { addLight } from "../surfaces/index.ts";
import { centre } from "./plan.ts";

// The light of Folsom's masts and of the lamps on the club roof. suites.ts and club.ts draw the lamps themselves.

/** Middle of each bank of lamps, where its light lands on the field, and the ends of its rows. */
const banks = [
  { at: [258.4, 32.4, -127.6], z: -82, rows: [[258, 30.4, -128.4, 258.9, 30.4, -125.6], [258, 34.4, -128.4, 258.9, 34.4, -125.6]] },
  { at: [258.4, 34.6, -24], z: -28, rows: [[258.2, 31.4, -26.2, 258.2, 31.4, -21], [258.2, 35.6, -26.2, 258.2, 35.6, -21], [258.2, 39.6, -26.2, 258.2, 39.6, -21]] },
  { at: [436.8, 28.9, -111], z: -82, rows: [[437, 28.9, -121, 437, 28.9, -101]] },
  { at: [427.6, 28.9, -18], z: -28, rows: [[424.8, 28.9, -8, 430.8, 28.9, -28]] },
] as const;

/** Switches the floodlights on. They show at night. Returns the switch to turn them off. */
export function floodlights() {
  const lights = banks.flatMap(({ at: [x, y, z], z: to, rows }) => {
    const aim = [centre.x - x, -20 - y, to - z] as const;
    const beam = addLight({ at: [x, y, z], aim, color: 0xf3f6ff, strength: 5200, reach: 195, spread: 44 });
    // The lamps that can be seen. They give no light of their own.
    const seen = rows.flatMap(([a, b, c, d, e, f]) => [0, 1 / 3, 2 / 3, 1].map((t) =>
      addLight({ at: [a + (d - a) * t, b + (e - b) * t, c + (f - c) * t], aim, color: 0xf3f6ff, strength: 0.01, reach: 1, spread: 60, shine: 4 })));
    return [beam, ...seen];
  });
  return () => lights.forEach((light) => light.remove());
}
