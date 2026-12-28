import { BEAT, type Moment } from "./wire.ts";

// Where somebody else is at this instant. Places come ten times a second and never evenly, so people are drawn a little
// in the past, between two places that have both arrived. No page and no scene here, so the tests can shake the network.

/** Milliseconds behind the newest places, on an even network and at the most on a bad one. */
const BEHIND = 150,
  FURTHEST = 500;
/** With no news somebody goes on like this for a moment, and then slows to a stand. Milliseconds. */
const COAST = 180,
  SLOW = 220;
/** Metres that nobody covers between two places. More is a jump on the map. */
const LEAP = 15;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The server's time, from the messages that came the quickest. `now` is this computer's own time in milliseconds. */
export function createClock() {
  let ahead: number | undefined,
    late = 0,
    shown: number | undefined;
  return {
    hear(clock: number, now: number) {
      const lead = clock - now;
      if (ahead === undefined || Math.abs(lead - ahead) > 5000) {
        ahead = lead;
        late = 0;
        shown = undefined;
      } else ahead = lead > ahead ? lead : lerp(ahead, lead, 0.002);
      late = Math.min(FURTHEST - BEHIND, Math.max(ahead - lead, late * 0.97));
    },
    /** The server's time now. */
    now: (now: number) => now + (ahead ?? 0),
    /** The instant to draw. It runs a little faster or slower to keep its distance, and never backwards. */
    draw(now: number, dt: number) {
      const wish = now + (ahead ?? 0) - (BEHIND + late);
      if (shown === undefined || Math.abs(wish - shown) > 1000) return (shown = wish);
      const next = shown + dt * 1000;
      return (shown = next + clamp(wish - next, -100 * dt, 100 * dt));
    },
  };
}

type Stop = { at: number; place: Moment; leap?: boolean };
const pace = (m: Moment) => Math.abs(m.speed);

export function createTrack(first: Moment, clock: number) {
  const stops: Stop[] = [{ at: clock, place: first }];
  const shown: Moment = { ...first };
  /** What a late place would have moved at once. It fades instead. */
  const slip = { x: 0, y: 0, z: 0 };
  let drawn = -Infinity;
  /** Milliseconds that this person's own connection adds, now and as it is needed. */
  let lag = 0,
    wish = 0;

  /** The place at an instant, into `out`. */
  function at(time: number, out: Moment) {
    let i = stops.length - 1;
    while (i > 0 && stops[i].at > time) i--;
    const a = stops[i],
      b = stops[i + 1];
    Object.assign(out, a.place);
    if (!b) {
      const gone = clamp(time - a.at, 0, COAST + SLOW),
        slowing = Math.max(0, gone - COAST);
      const far = (a.place.speed * (gone - (slowing * slowing) / (2 * SLOW))) / 1000;
      out.x -= Math.sin(out.yaw) * far;
      out.z -= Math.cos(out.yaw) * far;
      out.speed *= 1 - slowing / SLOW;
      return;
    }
    if (b.leap || time <= a.at) return;
    const t = (time - a.at) / (b.at - a.at);
    for (const key of ["x", "y", "z", "speed", "pitch", "lean", "steer", "power", "jump"] as const) out[key] = lerp(a.place[key], b.place[key], t);
    out.yaw = wrap(a.place.yaw + wrap(b.place.yaw - a.place.yaw) * t);
  }

  const before = { ...first },
    after = { ...first };
  return {
    /** A place that was true shortly before `clock`. */
    hear(place: Moment, clock: number) {
      const last = stops[stops.length - 1],
        gap = clock - last.at;
      if (gap <= 0) return;
      at(drawn, before);
      const far = Math.hypot(place.x - last.place.x, place.z - last.place.z),
        going = (pace(place) + pace(last.place)) / 2;
      const leap = far > Math.max(LEAP, (going * gap * 1.5) / 1000);
      let when = clock;
      // Nobody writes while they stand still, so the walk began just before this.
      if (gap > 2.5 * BEAT && pace(last.place) < 0.2) stops.push({ at: clock - BEAT, place: last.place });
      else if (going > 0.5 && !leap) {
        // The server collects places on its own beat. How far somebody came tells better when they were there.
        const own = last.at + (far / going) * 1000;
        when = Math.max(last.at + BEAT / 4, clamp(lerp(own, clock, 0.05), clock - 4 * BEAT, clock));
      }
      wish = clamp(clock - when - BEAT / 2, wish * 0.97, FURTHEST - BEHIND);
      stops.push({ at: when, place, leap });
      at(drawn, after);
      for (const key of ["x", "y", "z"] as const) slip[key] += before[key] - after[key];
      if (Math.hypot(slip.x, slip.y, slip.z) > LEAP || leap) slip.x = slip.y = slip.z = 0;
    },
    /** Everything as it was at `time`. The answer is used again for the next one. */
    show(time: number, dt: number): Moment {
      lag += clamp(wish - lag, -50 * dt, 150 * dt);
      drawn = Math.max(drawn, time - lag);
      while (stops.length > 1 && stops[1].at <= drawn) stops.shift();
      at(drawn, shown);
      const left = Math.exp(-5 * dt);
      for (const key of ["x", "y", "z"] as const) shown[key] += slip[key] *= left;
      return shown;
    },
    /** The newest place, without the delay. */
    get latest() {
      return stops[stops.length - 1].place;
    },
  };
}
export type Track = ReturnType<typeof createTrack>;
