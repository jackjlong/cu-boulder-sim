import { advance, landingPoint } from "../motion.ts";
import type { RideInput, RideWorld } from "./hoverboard.ts";

// How the electric scooter moves, and the bike with numbers of its own. Pure maths, so the tests can ride them.

export const scooter = {
  /** Metres a second: about 20 and 29 miles an hour, and a slow ride on grass. */
  cruise: 9,
  fast: 13,
  lawn: 5.4,
  lawnFast: 5.4,
  reverse: 1.1,
  wheelbase: 0.92,
  wheel: 0.127,
  brake: 10,
  /** Push from a standstill, and how fast it settles to a lower top speed. */
  pull: 6,
  settle: 5,
  /** Rolling drag on paving and on grass, and the drag of the air. */
  drag: 0.9,
  lawnDrag: 1.9,
  air: 0,
  /** Share of gravity a hill gives it, in metres a second squared. */
  hill: 1.4,
  /** The most sideways push its tyres hold. It widens the turn at speed. */
  grip: 6.2,
  /** How much of a bump its wheels feel. */
  bumps: 1,
} as const;
export type Machine = Record<keyof typeof scooter, number>;
/** Steeper than this is a stair or a kerb it cannot climb. */
const TOO_STEEP = 0.42;

type ScooterWorld = RideWorld & { pavedAt?: (x: number, z: number) => number };

/** Bumps a small wheel feels, in metres. The same place always has the same bump. */
function roughness(x: number, z: number, paved: boolean) {
  const wave = Math.sin(x * 5.1 + Math.sin(z * 2.3) * 2) + Math.sin(z * 6.7 + Math.sin(x * 3.1) * 2);
  return wave * (paved ? 0.0004 : 0.011);
}

export function createScooter(world: ScooterWorld, machine: Machine = scooter) {
  const { wheelbase } = machine;
  const state = {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    speed: 0,
    /** Angle of the front wheel, positive to the left like the yaw. */
    steer: 0,
    lean: 0,
    pitch: 0,
    /** Radians the wheels have rolled. */
    roll: 0,
    braking: false,
    /** Off the ground after a hop or a kerb. */
    airborne: false,
    paved: true,
    /** How hard it is shaking, 0 to 1. */
    shake: 0,
  };
  let rise = 0,
    turned = 0;

  const ahead = (d: number) => ({ x: state.x - Math.sin(state.yaw) * d, z: state.z - Math.cos(state.yaw) * d });
  const heightAt = (d: number) => {
    const p = ahead(d);
    return world.elevationAt(p.x, p.z);
  };

  function place(x: number, z: number, yaw: number) {
    const p = landingPoint(x, z, world);
    Object.assign(state, { x: p.x, z: p.z, yaw, speed: 0, steer: 0, lean: 0, roll: 0, braking: false, airborne: false, shake: 0 });
    rise = turned = 0;
    const half = wheelbase / 2;
    state.y = (heightAt(half) + heightAt(-half)) / 2;
    state.pitch = Math.atan2(heightAt(half) - heightAt(-half), wheelbase);
  }

  function update(dt: number, input: RideInput) {
    // A new picture behind an open panel takes no time.
    if (!dt) return;
    const steps = Math.max(1, Math.ceil(dt / 0.02));
    for (let i = 0; i < steps; i++) step(dt / steps, input);
  }

  function step(dt: number, { go, steer, fast, most: limit = Infinity }: RideInput) {
    state.paved = (world.pavedAt?.(state.x, state.z) ?? 1) > -0.1;
    const top = state.paved ? (fast ? machine.fast : machine.cruise) : fast ? machine.lawnFast : machine.lawn;
    state.braking = go < 0 && state.speed > 0.05;
    if (state.braking) state.speed = Math.max(0, state.speed - machine.brake * dt);
    else if (go < 0) state.speed = Math.max(-machine.reverse, state.speed - 1.6 * dt);
    else if (go > 0) {
      const pull = machine.pull * Math.max(0.12, 1 - Math.max(0, state.speed) / (top * 1.12));
      state.speed = state.speed > top ? Math.max(top, state.speed - machine.settle * dt) : Math.min(top, state.speed + pull * dt);
    } else {
      // Rolls to a stop, sooner on grass.
      const drag = ((state.paved ? machine.drag : machine.lawnDrag) + machine.air * state.speed ** 2) * dt;
      state.speed = Math.abs(state.speed) <= drag ? 0 : state.speed - Math.sign(state.speed) * drag;
    }
    if (state.speed > limit) {
      state.braking = true;
      state.speed = Math.max(limit, state.speed - 12 * dt);
    }
    // Hills help and hold back.
    if (Math.abs(state.speed) > 0.2 && !state.airborne) state.speed -= Math.sin(state.pitch) * machine.hill * dt;

    const v = Math.abs(state.speed);
    const most = Math.min(0.62, Math.atan((machine.grip * wheelbase) / Math.max(1, v * v)));
    state.steer += (-steer * most - state.steer) * (1 - Math.exp(-(6 + v * 0.4) * dt));
    const rate = (state.speed * Math.tan(state.steer)) / wheelbase;
    turned += (rate - turned) * (1 - Math.exp(-12 * dt));
    state.yaw += turned * dt;
    // At a standstill a foot goes down and swings it round, so a tree or a wall never traps it.
    state.yaw -= steer * 1.5 * Math.max(0, 1 - v / 0.8) * dt;
    const lean = Math.atan((turned * state.speed) / 9.8);
    state.lean += (lean - state.lean) * (1 - Math.exp(-9 * dt));

    if (state.speed) {
      const p = { x: state.x, z: state.z };
      const vx = -Math.sin(state.yaw) * state.speed,
        vz = -Math.cos(state.yaw) * state.speed;
      const way = Math.sign(state.speed);
      // Look a wheel ahead for stairs.
      const front = ahead(way * 0.5),
        next = ahead(way * 0.95);
      const climb = (world.elevationAt(next.x, next.z) - world.elevationAt(front.x, front.z)) / 0.45;
      const over = state.airborne && state.y > world.elevationAt(next.x, next.z);
      if (climb > TOO_STEEP && !over) {
        state.speed = 0;
        state.shake = 1;
      } else {
        if (climb < -TOO_STEEP && v > 2.4 && !state.airborne) state.speed -= way * 9 * dt;
        const kept = { x: vx, z: vz };
        advance(p, kept, { ...kept }, dt, world);
        const got = Math.hypot(kept.x, kept.z);
        // A glancing touch slides along the wall. A square hit stops it.
        if (got < v - 0.01 && go > 0 && got > v * 0.02) {
          // Still pushing on: the nose swings along whatever it met.
          const off = Math.atan2(-kept.x, -kept.z) - state.yaw;
          state.yaw += Math.max(-1.8 * dt, Math.min(1.8 * dt, Math.atan2(Math.sin(off), Math.cos(off))));
        }
        if (got < v - 0.01) state.speed = way * Math.min(got, Math.max(0, v - 14 * dt * (1 - got / v)));
        const gone = Math.hypot(p.x - state.x, p.z - state.z);
        state.roll += (way * gone) / machine.wheel;
        state.x = p.x;
        state.z = p.z;
      }
    }

    const half = wheelbase / 2;
    const f = ahead(half),
      b = ahead(-half);
    const front = world.elevationAt(f.x, f.z) + roughness(f.x, f.z, state.paved) * machine.bumps,
      back = world.elevationAt(b.x, b.z) + roughness(b.x, b.z, state.paved) * machine.bumps;
    const rest = Math.max((front + back) / 2, world.elevationAt(state.x, state.z) - 0.04);
    // Tyres follow the ground up at once and drop off a kerb under gravity.
    const before = state.y;
    rise -= 9.8 * dt;
    state.y += rise * dt;
    state.airborne = state.y > rest + 0.04;
    if (state.y <= rest) {
      const bump = Math.min(1, Math.max(0, Math.abs((rest - before) / dt - rise) - 0.25) * 0.09 * Math.min(1, v / 3));
      state.shake = Math.max(state.shake, bump);
      state.y = rest;
      rise = Math.max(0, Math.min(1.2, (rest - before) / dt)) * 0.6;
    }
    state.shake *= Math.exp(-5 * dt);
    const pitch = Math.atan2(front - back, wheelbase) + (state.airborne ? Math.max(-0.1, Math.min(0.24, rise * 0.09)) : 0);
    state.pitch += (pitch - state.pitch) * (1 - Math.exp(-16 * dt));
  }

  /** Up off both wheels, unless it is in the air. */
  function hop(push: number) {
    if (state.airborne) return;
    rise = push;
    state.y += 0.05;
    state.airborne = true;
  }

  return { state, place, update, hop };
}
