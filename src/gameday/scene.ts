import { Group, Vector3, type Camera } from "three/webgpu";
import { dice } from "../people/dice.ts";
import { createStand } from "../people/stand.ts";
import { streetView } from "../stadium/gates.ts";
import { centre } from "../stadium/plan.ts";
import { WALL } from "../stadium/rim.ts";
import { spotFor } from "./ball.ts";
import { arrivals } from "./arrivals.ts";
import { createCompany } from "./company.ts";
import { crowdSeats, fanLook, students, visitors } from "./crowd.ts";
import { flightTime, held, THROW } from "./moves.ts";
import { aimLine, ballMarker, ballStand, cameraPlatforms, createBalls, createNet, createTrail, flagCloths } from "./props.ts";
import { createRalphie } from "./ralphie.ts";
import { fieldRoster, passTime, platforms } from "./roster.ts";

// Everything of game day that is drawn: the crowd in the seats, the people on the field and on foot, balls, net and flags.
// Made once, the first time game day starts.

export function createScene(ground: (x: number, z: number) => number, player: { x: number; z: number }) {
  const group = new Group();
  group.name = "game-day";
  const { places, section, chair } = crowdSeats(), luck = dice(991);
  const up = Uint8Array.from(section, (s) => (students.has(s) ? (luck() < 0.94 ? 1 : 0) : luck() < (visitors.has(s) ? 0.3 : 0.17) ? 1 : 0));
  const crowd = createStand(places, { filled: 0.975, seed: 26, seatHeight: 0.44, look: (seat) => fanLook(seat + 7, section[seat]), upright: (seat) => !chair[seat] && up[seat] === 1, behind: streetView });
  const roster = fieldRoster(), walkers = arrivals(ground, player), ralphie = createRalphie();
  const company = createCompany([...roster.members, ...walkers, ...ralphie.members]);
  const figure = company.figure, flags = flagCloths(figure, roster.flags.map((m) => roster.members.indexOf(m)));
  const balls = createBalls(roster.pairs.length + 5), net = createNet(), stand = ballStand(), aim = aimLine(), marker = ballMarker(), trail = createTrail();
  marker.position.set(spotFor(20).x, 0, spotFor(20).z);
  net.raise(0);
  stand.visible = aim.visible = false;
  group.add(crowd.group, company.group, flags.mesh, balls.mesh, net.mesh, stand, aim, marker, trail.mesh, cameraPlatforms(platforms), ralphie.group);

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
  /** Seats by four-metre squares, so the player can be kept out of people's laps. */
  const squares = new Map<number, number[]>(), square = (x: number, z: number) => Math.floor(x / 4) * 1000 + Math.floor(z / 4);
  for (let i = 0; i < section.length; i++) { const k = square(places[i * 4], places[i * 4 + 2]), list = squares.get(k); if (list) list.push(i); else squares.set(k, [i]); }
  /** Places of the fans within reach of someone at x, y, z. */
  function seated(x: number, y: number, z: number, tell: (x: number, z: number) => void) {
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (const s of squares.get(square(x + i * 2, z + j * 2)) ?? []) {
      const [sx, sy, sz] = [places[s * 4], places[s * 4 + 1], places[s * 4 + 2]];
      if (Math.abs(sx - x) < 1.6 && Math.abs(sz - z) < 1.6 && Math.abs(sy - y) < 1) tell(sx, sz);
    }
  }
  /** The first balls belong to the pairs. The contest has the rest. */
  const spare = roster.pairs.length;
  return {
    group, crowd, company, roster, balls, spare, net, stand, aim, marker, trail, walkers, ralphie, seated,
    update(camera: Camera, dt: number) {
      crowd.update(camera, dt);
      ralphie.update(dt, player);
      // From the street by the south wall nobody can see the field.
      const eye = to.setFromMatrixPosition(camera.matrixWorld), street = eye.y < 0 && eye.z > centre.z && Math.hypot(eye.x - centre.x, eye.z - centre.z) > WALL + 0.6;
      company.update(camera, dt, street ? -15 : undefined);
      passing();
      flags.update(dt);
      net.update(dt);
    },
  };
}
export type GameScene = ReturnType<typeof createScene>;
