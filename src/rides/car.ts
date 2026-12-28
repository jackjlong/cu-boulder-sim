import { resolve, WALK_LIMITS } from "../motion.ts";
import type { RideInput, RideWorld } from "./hoverboard.ts";
import type { Point } from "./route.ts";

// Driving experiment. The wheels point where the body is going only when the tyres have grip.
type Roads = Pick<RideWorld, "elevationAt" | "rings" | "nearTrunks"> & { streetAt(x: number, z: number): number };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const approach = (x: number, target: number, step: number) => x + clamp(target - x, -step, step);
const limits = WALK_LIMITS;
export const wheelbase = 2.857;
// Road speed in m/s. Keep the original launch and steering at city speeds.
const cruise = 26.8, sprint = 47;
const half = wheelbase / 2;

export function createCar(world: Roads, crowd: Point[]) {
  const s = {
    x: 0, z: 0, y: 0, yaw: 0, pitch: 0, lean: 0, speed: 0, turn: 0, steer: 0,
    // Slip is the angle between the bonnet and the velocity. Drift is the direction the rear broke loose.
    slip: 0, drift: 0, roll: 0, braking: false, asphalt: true, arcade: false, pace: 0,
    bodyPitch: 0, bodyRoll: 0,
  };
  let reverseDelay = 0, rack = 0, slipRate = 0, pressure = 0, thrust = 0;
  const at = (x: number, z: number) => world.elevationAt(
    s.x + x * Math.cos(s.yaw) + z * Math.sin(s.yaw), s.z - x * Math.sin(s.yaw) + z * Math.cos(s.yaw),
  );
  function settle(dt: number) {
    const fl = at(-0.8085, -half), fr = at(0.8085, -half), rl = at(-0.8025, half), rr = at(0.8025, half);
    const ease = 1 - Math.exp(-18 * dt);
    s.pitch += (Math.atan((fl + fr - rl - rr) / (2 * wheelbase)) - s.pitch) * ease;
    s.lean += (Math.atan((fr + rr - fl - rl) / 3.222) - s.lean) * ease;
    s.y = Math.max((fl + fr + rl + rr) * 0.25, at(0, 0) - 0.08);
  }
  function place({ x, z, yaw }: Point & { yaw: number }) {
    Object.assign(s, { x, z, yaw, speed: 0, turn: 0, steer: 0, slip: 0, drift: 0, roll: 0, braking: false });
    reverseDelay = rack = slipRate = pressure = thrust = s.pace = 0;
    s.bodyPitch = s.bodyRoll = 0;
    settle(1);
  }

  // Ease down before occupied crossings. Keep the contact check below for
  // someone stepping directly in front of the car or into the side of a slide.
  function crossingSpeed() {
    const heading = s.yaw - s.slip, a = Math.sin(heading), b = Math.cos(heading);
    let nearest = Infinity;
    for (const person of crowd) {
      const x = person.x - s.x, z = person.z - s.z;
      const ahead = -x * a - z * b;
      if (ahead > 0 && ahead < nearest && Math.abs(x * b - z * a) < 1.36) nearest = ahead;
    }
    return Math.sqrt(2 * 9 * Math.max(0, nearest - 3.2));
  }

  // A row of overlapping discs from bumper to bumper. Push along a glancing contact.
  function move(dt: number) {
    const travel = s.yaw - s.slip, distance = s.speed * dt;
    const dx = -Math.sin(travel) * distance, dz = -Math.cos(travel) * distance;
    let x = clamp(s.x + dx, limits.left + 2.65, limits.right - 2.65);
    let z = clamp(s.z + dz, limits.top + 2.65, limits.bottom - 2.65);
    for (const along of [-1.47, -0.49, 0.49, 1.47]) {
      const a = x + Math.sin(s.yaw) * along, b = z + Math.cos(s.yaw) * along;
      const p = { x: a, z: b };
      resolve(p, world, 0.97);
      for (const person of crowd) {
        if (Math.abs(person.x - a) < 1.36 && Math.hypot(person.x - a, person.z - b) < 1.36 &&
          (person.x - a) * dx + (person.z - b) * dz > 0) {
          s.speed = s.turn = s.slip = s.drift = slipRate = 0;
          return;
        }
      }
      x += p.x - a;
      z += p.z - b;
    }
    if (world.elevationAt(x, z) > world.elevationAt(s.x, s.z) + 0.32) { s.speed = s.turn = 0; return; }
    const hit = Math.hypot(x - s.x - dx, z - s.z - dz);
    if (hit > 0.0001) {
      const dot = ((x - s.x) * dx + (z - s.z) * dz) / (distance ** 2 || 1);
      s.speed *= clamp(dot, 0, 1);
      slipRate *= 0.8;
    }
    s.roll -= Math.sign(distance) * Math.hypot(x - s.x, z - s.z) / 0.34;
    s.x = x;
    s.z = z;
  }
  function step(dt: number, { go, steer, fast }: RideInput, handbrake: boolean) {
    s.asphalt = world.streetAt(s.x, s.z) > -0.45;
    const previous = s.speed, v = Math.abs(previous), top = s.asphalt ? (fast ? sprint : cruise) : 6;
    const braking = go * s.speed < 0, into = -steer;
    const loose = s.speed > 5.5 && s.asphalt && !braking;
    const catching = Math.abs(s.slip) > 0.1 && into * s.slip < 0;
    // Space starts the slide. In Throttle, the rear stays loose under power even
    // with the steering centred. In Arcade, releasing the steering catches it.
    if (!loose || catching || (s.arcade ? !into : !handbrake && go <= 0)) s.drift = 0;
    else if (handbrake && into) s.drift = into;

    // Load the brakes progressively on S. The handbrake still reacts on the first step.
    s.braking = handbrake || braking;
    pressure = braking ? approach(pressure, 1, dt * 9) : 0;
    if (go >= 0) reverseDelay = 0;
    if (braking || handbrake) {
      thrust = 0;
      const brake = (13 + Math.max(0, v - 21) * 0.2) * (0.4 + 0.6 * pressure);
      const decel = braking ? brake : s.drift && go > 0 ? (s.arcade ? 2.5 : 4.5) : 10;
      s.speed = approach(s.speed, 0, dt * decel);
      if (braking && !s.speed && go < 0) reverseDelay = 0.24;
    } else if (go < 0 && reverseDelay > 0) reverseDelay -= dt;
    else if (go || v) {
      // Ease the engine in and out independently of the brakes. When the
      // throttle is lifted the engine unloads before rolling resistance wins.
      const extra = s.asphalt && !s.drift ? clamp((v - 13.5) / 8, 0, 1) * (fast ? 2.4 : 1.3) : 0;
      const limit = go < 0 ? 6 : top;
      const pull = go < 0 ? 4 : 7.8 - 0.123 * v + extra;
      const target = go ? clamp((limit - v) * 10, -5, pull) : -1.2 - v * v * 0.002;
      thrust += (target - thrust) * (1 - Math.exp(-(go ? 18 : 25) * dt));
      const next = Math.max(0, v + thrust * dt);
      if (!go) s.speed = Math.sign(previous) * next;
      else {
        const speed = v > limit ? clamp(next, limit, v) : Math.min(next, limit);
        s.speed = go * speed;
        if (speed === limit) thrust = 0;
      }
    }
    if (Math.abs(s.speed) > 0.5) s.speed -= Math.sin(s.pitch) * 5 * dt;
    if (s.speed > 0 && crowd.length) {
      const safe = crossingSpeed();
      if (s.speed > safe) {
        s.speed = Math.max(safe, v - 18 * dt);
        s.braking = true;
      }
    }
    const scrub = Math.abs(s.slip) * (s.arcade ? 2.6 : 5.4);
    s.speed = approach(s.speed, 0, dt * (scrub + (!s.asphalt && v > 6 ? 9 : 0)));

    // A bicycle model under grip. Limit lateral acceleration so tapping a key at
    // speed still makes small corrections. At a standstill only the wheels turn.
    const lock = Math.min(0.59, Math.atan(wheelbase * 12 / Math.max(v * v, 1)));
    // Filter the keys before applying the speed-dependent lock. A tap at speed
    // is a lane correction, while sustained steering still reaches full lock.
    const reversing = into * s.turn * Math.sign(s.speed) < 0;
    const returnRate = !into ? 32 : reversing || catching ? 24 : 12 - 4 * clamp((v - 11) / 21, 0, 1);
    rack += (into - rack) * (1 - Math.exp(-returnRate * dt));
    const wheelAngle = rack * (s.drift || catching ? 0.42 : lock);
    s.steer += (wheelAngle - s.steer) * (1 - Math.exp(-26 * dt));
    const roadTurn = s.speed * Math.tan(rack * lock) / wheelbase;
    // The car rotates into a slide before its momentum comes around. Throttle
    // sustains a wider arc. Turning in tightens it. Countersteering unwinds the rear.
    const arc = s.arcade ? 31 : into ? 22 : 11;
    const rate = s.drift ? s.drift * Math.min(1.85, arc / Math.max(8, v)) : catching ? 0 : roadTurn;
    // Unwind promptly on release or countersteer. Let a sustained slide
    // follow its own arc even when the front wheels have centred.
    const response = s.drift ? 11 : catching || reversing || !into ? 22 : 14;
    s.turn += (rate - s.turn) * (1 - Math.exp(-response * dt));
    if (Math.abs(s.speed) < 0.01) s.turn = 0;
    const angle = s.arcade ? 0.97 : into ? 0.64 : 0.36;
    // Grip turns already steer the path. Adding slip there makes the nose
    // keep swinging and then spring back after even a small correction.
    const desired = s.drift * angle;
    // Critically damped slip keeps angular velocity continuous on entry and
    // recovery. Add only the change in slip to yaw so momentum stays smooth.
    const omega = catching ? 10.5 : s.drift ? 9.6 : 12;
    const error = s.slip - desired, decay = Math.exp(-omega * dt);
    const impulse = (slipRate + omega * error) * dt;
    const delta = (error + impulse) * decay - error;
    slipRate = (slipRate - omega * impulse) * decay;
    s.slip += delta;
    s.yaw += s.turn * dt + (v > 0.1 ? delta : 0);
    if (s.speed) move(dt);
    if (!s.speed) thrust = 0;
    // Only the sprung body takes the load. Keep the wheel pivots and camera
    // aligned with the ground when the driver brakes or changes direction.
    const load = 1 - Math.exp(-11 * dt);
    const acceleration = clamp((s.speed - previous) / dt, -15, 10);
    s.bodyPitch += (acceleration * 0.0009 - s.bodyPitch) * load;
    s.bodyRoll += (-s.turn * s.speed * 0.00125 - s.bodyRoll) * load;
    // Keep the chase camera and field of view in sync through speed changes.
    s.pace += (Math.min(1, Math.abs(s.speed) / 35) - s.pace) * (1 - Math.exp(-6 * dt));
  }
  return {
    state: s, place,
    update(dt: number, input: RideInput, handbrake: boolean) {
      const n = Math.ceil(dt * 120);
      for (let i = 0; i < n; i++) step(dt / n, input, handbrake);
      settle(dt);
    },
  };
}
export type Car = ReturnType<typeof createCar>["state"];
