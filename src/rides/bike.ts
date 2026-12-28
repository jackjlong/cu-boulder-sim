import { bicycleSize } from "../people/postures.ts";
import type { RideInput } from "./hoverboard.ts";
import { createScooter, type Machine } from "./scooter.ts";

// How the bike moves: the wheels of the scooter with the weight and the pedals of a bike. Pure maths, so the tests can ride it.

export const bike = {
  /** Metres a second, sitting and sprinting, on paving and on grass. */
  cruise: 8,
  fast: 12,
  lawn: 5,
  lawnFast: 7,
  reverse: 0.9,
  wheelbase: bicycleSize.rear - bicycleSize.front,
  wheel: bicycleSize.wheel,
  brake: 9.5,
  pull: 6,
  settle: 0.8,
  drag: 0.2,
  lawnDrag: 1.1,
  air: 0.005,
  hill: 9.8,
  grip: 7,
  bumps: 0.6,
} as const satisfies Machine;
/** Upward speed of a hop. */
const HOP = 2.7;

const damp = (v: number, to: number, rate: number, dt: number) => to + (v - to) * Math.exp(-rate * dt);

export interface Legs {
  /** 0 to 1 is one turn of the pedals, as in `cycle`. */
  phase: number;
  /** Radians the wheels have rolled. */
  roll: number;
  /** 0 in the saddle to 1 up on the pedals. */
  standing: number;
  /** 0 riding to 1 stopped, with the left foot on the ground. */
  foot: number;
}

/**
 * The legs that go with a moving bike. Another player's come from the speed alone. For the player's own, `keys` tells
 * whether they pedal and sprint.
 */
export function createLegs() {
  const legs: Legs = { phase: 0.25, roll: 0, standing: 0, foot: 1 };
  let before = 0,
    pace = 0;
  function update(dt: number, speed: number, keys?: { pedal: boolean; sprint: boolean }) {
    if (!dt) return;
    const gain = (speed - before) / dt;
    before = speed;
    const pedal = speed > 0.1 && (keys?.pedal ?? gain > -0.35),
      sprint = pedal && (keys?.sprint ?? speed > bike.cruise + 1.2);
    legs.roll += (speed * dt) / bike.wheel;
    legs.standing = damp(legs.standing, sprint && speed > 3 ? 1 : 0, 5, dt);
    legs.foot = damp(legs.foot, Math.abs(speed) < 0.5 && !keys?.pedal ? 1 : 0, 9, dt);
    // A higher gear for each metre a second, so the legs never spin wildly.
    pace = damp(pace, pedal ? speed / (3.6 + 0.35 * speed) : 0, 7, dt);
    legs.phase += pace * dt;
    if (!pedal) {
      // Coasting, the feet come level. Stopped, the right one waits high and forward.
      const rest = speed > 0.5 ? Math.round((legs.phase - 0.25) * 2) / 2 + 0.25 : Math.round(legs.phase - 0.6) + 0.6;
      legs.phase = damp(legs.phase, rest, speed > 0.5 ? 3 : 5, dt);
    }
    legs.phase -= Math.floor(legs.phase);
  }
  return { legs, update };
}

/** How far the bike rocks under a standing rider, and leans on a foot at rest. Add it to the lean. */
export const rock = ({ phase, standing, foot }: Legs) => -0.075 * standing * Math.sin(phase * Math.PI * 2) + 0.07 * foot;

export function createBike(world: Parameters<typeof createScooter>[0]) {
  const { state, place, update, hop } = createScooter(world, bike);
  const { legs, update: pedal } = createLegs();
  return {
    state,
    legs,
    place,
    update(dt: number, input: RideInput) {
      update(dt, input);
      pedal(dt, state.speed, { pedal: input.go > 0 && !state.braking && !state.airborne, sprint: input.fast });
    },
    hop: () => hop(HOP),
  };
}
