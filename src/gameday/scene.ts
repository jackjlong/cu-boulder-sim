import { Group, Vector3, type Camera } from "three/webgpu";
import { dice } from "../people/dice.ts";
import { createStand } from "../people/stand.ts";
import { arrivals } from "./arrivals.ts";
import { createCompany } from "./company.ts";
import { crowdSeats, fanLook, students, visitors } from "./crowd.ts";
import { flightTime, held, THROW } from "./moves.ts";
import { aimLine, ballStand, cameraPlatforms, createBalls, createNet, flagCloths } from "./props.ts";
import { fieldRoster, passTime, platforms } from "./roster.ts";

// Everything of game day that is drawn: the crowd in the seats, the people on the field and on foot, balls, net and flags.
// Made once, the first time game day starts.

export function createScene(ground: (x: number, z: number) => number, player: { x: number; z: number }) {
  const group = new Group();
  group.name = "game-day";
  const { places, section, chair } = crowdSeats(), luck = dice(991);
  const up = Uint8Array.from(section, (s) => (students.has(s) ? (luck() < 0.94 ? 1 : 0) : luck() < (visitors.has(s) ? 0.3 : 0.17) ? 1 : 0));
  const crowd = createStand(places, { filled: 0.975, seed: 26, seatHeight: 0.44, look: (seat) => fanLook(seat + 7, section[seat]), upright: (seat) => !chair[seat] && up[seat] === 1 });
  const roster = fieldRoster(), walkers = arrivals(ground, player);
  const company = createCompany([...roster.members, ...walkers]);
  const figure = company.figure, flags = flagCloths(figure, roster.flags.map((m) => roster.members.indexOf(m)));
  const balls = createBalls(roster.pairs.length + 5), net = createNet(), stand = ballStand(), aim = aimLine();
  net.raise(0);
  stand.visible = aim.visible = false;
  group.add(crowd.group, company.group, flags.mesh, balls.mesh, net.mesh, stand, aim, cameraPlatforms(platforms));

  const axis = new Vector3(), from = new Vector3(), to = new Vector3();
  /** Where a held ball is in the world. */
  const hand = (m: (typeof roster.members)[number], t: number, out: Vector3) => {
    const [x, y, z] = held(t), c = Math.cos(m.yaw), s = Math.sin(m.yaw), k = m.look.tall;
    return out.set(m.x + (x * c + z * s) * k, m.y + y * k, m.z + (z * c - x * s) * k);
  };
  function passing() {
    for (const [i, { a, b }] of roster.pairs.entries()) {
      const t = passTime(a, company.seconds), half = THROW.length / 2;
      // One throws in the first half of the round and the other in the second.
      const [thrower, catcher, s] = t < half ? [a, b, t] : [b, a, t - half];
      if (s < THROW.off) { hand(thrower, s, from); const k = Math.min(1, s / THROW.off); balls.put(i, from.x, from.y, from.z, axis.set(-Math.sin(thrower.yaw), 0.5 + k * 0.2, -Math.cos(thrower.yaw)).normalize()); continue; }
      const k = (s - THROW.off) / flightTime;
      if (k >= 1) { hand(catcher, half + s, from); balls.put(i, from.x, from.y, from.z, axis.set(-Math.sin(catcher.yaw), 0.4, -Math.cos(catcher.yaw)).normalize()); continue; }
      hand(thrower, THROW.off, from); hand(catcher, THROW.on, to);
      const time = k * flightTime, vy = (to.y - from.y) / flightTime + 4.905 * flightTime;
      axis.set((to.x - from.x) / flightTime, vy - 9.81 * time, (to.z - from.z) / flightTime).normalize();
      balls.put(i, from.x + (to.x - from.x) * k, from.y + vy * time - 4.905 * time * time, from.z + (to.z - from.z) * k, axis, time * 52);
    }
  }
  /** The first balls belong to the pairs. The contest has the rest. */
  const spare = roster.pairs.length;
  return {
    group, crowd, company, roster, balls, spare, net, stand, aim, walkers,
    update(camera: Camera, dt: number) {
      crowd.update(camera, dt);
      company.update(camera, dt);
      passing();
      flags.update(dt);
      net.update(dt);
    },
  };
}
export type GameScene = ReturnType<typeof createScene>;
