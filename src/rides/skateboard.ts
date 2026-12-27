import { advance, landingPoint } from "../motion.ts";
import type { RideInput, RideWorld } from "./hoverboard.ts";

export const skate = { cruise: 6.2, fast: 9, axle: 0.206, wheel: 0.029, deck: 0.092 };
const flight = 0.72;
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

function resting() {
  return {
    speed: 0, pitch: 0, lean: 0, steer: 0, roll: 0, push: 0, sweep: 0, brake: 0, braking: false,
    airborne: false, airTime: 0, flip: 0, pop: 0, tuck: 0, impact: 0,
  };
}

export function createSkateboard(world: RideWorld & { pavedAt?: (x: number, z: number) => number }) {
  const state = { x: 0, y: 0, z: 0, yaw: 0, ...resting() };
  const s = state;
  let stride = 0, landed = Infinity;
  function surface() {
    const dx = Math.sin(s.yaw) * skate.axle, dz = Math.cos(s.yaw) * skate.axle;
    const nose = world.elevationAt(s.x - dx, s.z - dz);
    const tail = world.elevationAt(s.x + dx, s.z + dz);
    s.pitch = Math.atan2(nose - tail, 2 * skate.axle);
    return Math.max((nose + tail) / 2, world.elevationAt(s.x, s.z));
  }
  function place(x: number, z: number, yaw: number) {
    Object.assign(s, resting(), landingPoint(x, z, world), { yaw });
    stride = 0;
    landed = Infinity;
    s.y = surface();
  }
  function hop() {
    if (s.airborne) return;
    s.airborne = true;
    s.braking = false;
    stride = 0;
  }
  function step(dt: number, { go, steer, fast, most = Infinity }: RideInput) {
    // Knees absorb the landing over the first tenth of a second, then extend.
    landed += dt;
    s.impact = smooth(landed / 0.095) * smooth((0.42 - landed) / 0.325);
    if (!s.airborne) {
      const paved = (world.pavedAt?.(s.x, s.z) ?? 1) > -0.1;
      const top = paved ? fast ? skate.fast : skate.cruise : 3;
      s.braking = go < 0 || s.speed > most;
      if (stride || (!s.braking && go > 0 && s.speed < top - 0.25 && landed > 0.18)) {
        stride += dt / (fast ? 0.55 : 0.72);
        if (stride >= 1) stride = 0;
      }
      // Reach forward, plant, drive backwards, then lift the foot onto the tail.
      s.push = smooth(stride / 0.32) * smooth((1 - stride) / 0.33);
      const drive = smooth((stride - 0.28) / 0.44);
      s.sweep = (2 * drive - 1) * s.push;
      if (s.braking) s.speed = Math.max(go < 0 ? 0 : most, s.speed - 9 * dt);
      else {
        const force = 4 * drive * (1 - drive);
        if (go > 0 && s.speed < top) s.speed = Math.min(top, most, s.speed + (2 * s.push + 16 * force) * dt);
        const drag = (paved ? 0.52 : 2.3 + Math.max(0, s.speed - top)) + 0.014 * s.speed ** 2 + 0.48 * s.steer ** 2;
        if (s.speed > 0) s.speed = Math.max(0, Math.min(11, s.speed - (drag + 5 * Math.sin(s.pitch)) * dt));
      }
      s.steer += (-steer - s.steer) * (1 - Math.exp(-9 * dt));
      // Limit curvature at walking pace and lateral acceleration at speed.
      // A planted foot can also pivot the nose away from a dead stop at a wall.
      const pivot = go > 0 && !s.braking ? 2.15 * s.push : 0;
      const turn = s.steer * Math.min(Math.max(pivot, 0.8 * s.speed), 2.15, 6.5 / Math.max(1, s.speed));
      s.yaw += turn * dt;
      s.lean += (Math.atan(turn * s.speed / 9.81) * 0.68 - s.lean) * (1 - Math.exp(-10 * dt));
    }
    const brake = s.braking ? smooth(s.speed / 1.2) : 0;
    s.brake += (brake - s.brake) * (1 - Math.exp(-14 * dt));
    const dx = -Math.sin(s.yaw), dz = -Math.cos(s.yaw);
    const velocity = { x: dx * s.speed, z: dz * s.speed };
    const p = { x: s.x, z: s.z };
    advance(p, velocity, { ...velocity }, dt, world);
    s.x = p.x;
    s.z = p.z;
    // Preserve momentum exactly on a clear run, including during a flip.
    if (velocity.x !== dx * s.speed || velocity.z !== dz * s.speed)
      s.speed = Math.max(0, velocity.x * dx + velocity.z * dz);
    s.roll -= s.speed * dt / skate.wheel;
    s.y = surface();
    if (s.airborne) {
      const recover = Math.exp(-30 * dt);
      s.push *= recover;
      s.sweep *= recover;
      s.airTime += dt;
      const t = Math.min(1, s.airTime / flight);
      // Pop the nose, flick, then catch the grip tape before touchdown.
      s.y += 0.5 * 10.5 * flight ** 2 * t * (1 - t);
      s.pop = 0.32 * smooth(t / 0.14) * smooth((0.42 - t) / 0.28);
      s.flip = 2 * Math.PI * smooth((t - 0.16) / 0.62);
      s.tuck = smooth(t / 0.23) * smooth((0.94 - t) / 0.26);
      if (t === 1) {
        s.airborne = false;
        s.airTime = s.flip = s.pop = 0;
        landed = 0;
      }
    }
  }
  function update(dt: number, input: RideInput) {
    const steps = Math.max(1, Math.ceil(dt / 0.016));
    for (let i = 0; i < steps; i++) step(dt / steps, input);
  }
  return { state, place, hop, update };
}
export type SkateState = ReturnType<typeof createSkateboard>["state"];
