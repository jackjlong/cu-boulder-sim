import { addLight } from "../surfaces/index.ts";
import { bus } from "./busDriver.ts";

// What the lamps of a bus light at night: the road ahead, the road behind and the seats.

const front = () => addLight({ at: [0, 0, 0], aim: [0, -0.07, -1], color: 0xfff1da, strength: 150, reach: 36, spread: 25, shine: 1.1 });

/** Returns what moves the lamps with the bus. `x`, `y` and `z` are the road under its front axle. */
export function headlights() {
  const [left, right] = [front(), front()];
  const tail = addLight({ at: [0, 0, 0], color: 0xff2414, strength: 2, reach: 8 });
  const seats = addLight({ at: [0, 0, 0], color: 0xfff0d8, strength: 1.5, reach: 6 });
  return (x: number, y: number, z: number, yaw: number) => {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const at = (across: number, along: number) => [x + c * across + s * along, z - s * across + c * along];
    for (const [lamp, across] of [[left, -0.85], [right, 0.85]] as const) {
      const [lx, lz] = at(across, -bus.nose - 0.1);
      lamp.move(lx, y + 0.82, lz, [-s, -0.07, -c]);
    }
    const [tx, tz] = at(0, bus.length - bus.nose + 0.3), [mx, mz] = at(0, 3.4);
    tail.move(tx, y + 1.5, tz);
    seats.move(mx, y + 2.4, mz);
  };
}
