import { BEAT, type Moment } from "./wire.ts";

/** Milliseconds between two places of somebody who stands still or is alone. The server lets go after 45 seconds. */
export const SLOWEST = 5000;
/** Changes that nobody would see. */
const least = { x: 0.01, y: 0.02, z: 0.01, yaw: 0.02, speed: 0.05, pitch: 0.02, lean: 0.02, steer: 0.03, power: 0.05, jump: 0.02 } as const;

/** Decides when the server hears where the player is. */
export function createPost() {
  let last: Moment | undefined,
    sent = -Infinity,
    next = -Infinity;
  return {
    /** Whether to send this place now. `time` is in milliseconds, and `company` is whether anybody would see it. */
    due(place: Moment, time: number, company: boolean) {
      if (last && time - sent < SLOWEST) {
        // Half a frame of slack keeps ten a second at any frame rate.
        if (!company || time < next - 8) return false;
        const was = last;
        if (place.mode === was.mode && place.doing === was.doing && !(Object.keys(least) as (keyof typeof least)[]).some((key) => Math.abs(place[key] - was[key]) > least[key])) return false;
      }
      last = { ...place };
      sent = time;
      next = Math.max(next + BEAT, time + BEAT / 2);
      return true;
    },
    /** Send the next one in any case, for somebody who has just come. */
    renew: () => void (last = undefined),
  };
}
