import type { CampusWorld } from "../campus.ts";
import { createCast } from "../people/cast.ts";
import { wearing } from "../people/figure.ts";
import { someone } from "../people/look.ts";
import { blend } from "../people/skeleton.ts";
import { danceMove } from "./moves.ts";
import { challenge, moves } from "./challenge.ts";
import { dap } from "./dap.ts";
import type { createStudent } from "../student.ts";
import type { Walker } from "../walk.ts";
import { festoon } from "./festoon.ts";

const x = -126, z = -3;

// Forward (east), right, facing, outfit, jacket/shirt, trousers, accent.
const dancers = [
  [0.55, -1.95, -2.12, wearing("bob", "jacket", "collar", "slim"), 0xd55745, 0x303043, 0xffe9bf],
  [2.35, -2.55, 2.56, wearing("curls", "tee", "jeans", "glasses"), 0xffdfa0, 0x435976, 0x954f30],
  [3.35, -0.92, 1.95, wearing("braids", "sweater", "jeans"), 0x137c78, 0xcbaf91, 0xe9debf],
  [3.05, 1.04, 0.97, wearing("short", "cap", "jacket", "collar", "jeans"), 0x303141, 0x657994, 0xf3b845],
  [1.46, 2.35, 0.23, wearing("bun", "tee", "slim", "glasses"), 0xe7ac33, 0x283541, 0xfff3d7],
  [0.66, 0.94, 0.61, wearing("wavy", "sweater", "shorts"), 0x7462a0, 0x242735, 0xeee0cf],
] as const;

export function createSocial(world: CampusWorld, walker: Walker, student: ReturnType<typeof createStudent>) {
  const cast = createCast({ capacity: dancers.length, builds: ["f", "m"], details: [0, 1] });
  const decor = festoon(x + 4.8, z, world.elevationAt);
  const places = dancers.map(([east, south, yaw, wears, top, bottom, trim], i) => {
    const look = someone(716 + i, { bag: false });
    cast.dress(i, {
      ...look, build: i % 2 ? "m" : "f", wears, top, bottom, trim,
      tall: [0.96, 1.04, 0.99, 1.02, 0.94, 1][i],
      pattern: i === 2 || i === 5 ? 1 : 0, denim: i === 1 || i === 3 ? 1 : 0,
      shoe: 0xfaf0df, face: { ...look.face!, age: 0.09, smile: 0.86, stubble: 0 },
    });
    return { east, south, yaw, y: world.elevationAt(x + east, z + south) };
  });
  cast.group.name = "Quad social";
  world.scene.add(cast.group, decor);
  let active = false, time = 0;

  let game: ReturnType<typeof challenge> | undefined;
  let greeting = Infinity;
  const partner = places[5];
  const tracks = Array.from({ length: dancers.length + 1 }, () => ({ move: 0, from: 0, since: 0 }));

  function dance(i: number, move: number) {
    const track = tracks[i];
    if (track.move !== move) {
      track.from = track.move;
      track.move = move;
      track.since = time;
    }
    const beat = time + [0, 0.57, 0.08, 0.53, -0.06, 0.24, 0][i];
    const pose = danceMove(beat, i, move);
    const mix = (time - track.since) / 0.28;
    return mix >= 1 ? pose : blend(danceMove(beat, i, track.from), pose, mix);
  }

  function greet(pose: ReturnType<typeof dance>, player: boolean) {
    if (greeting >= 1.65) return pose;
    const dx = x + partner.east - walker.position.x, dz = z + partner.south - walker.position.z;
    const yaw = player ? Math.atan2(-dx, -dz) - walker.yaw : Math.atan2(dx, dz) - partner.yaw;
    const rise = (partner.y - walker.position.y) * (player ? 1 : -1);
    return dap(pose, greeting, yaw, Math.hypot(dx, dz), rise);
  }

  let selected = 0;
  function choose(move: number) {
    if (game?.done) game = undefined;
    if (!game || game.pick(move)) selected = move;
  }
  function start() {
    if (active && (!game || game.done)) {
      greeting = Infinity;
      game = challenge();
    }
  }
  function bump() {
    if (active && (!game || game.done) && greeting >= 1.65) greeting = 0;
  }
  function hint() {
    const playing = game && !game.done;
    const keys = moves.map((does, i) => ({ key: String(i + 1), does, run: () => choose(i) }));
    if (!playing) {
      keys.push({ key: "F", does: "Dap up", run: bump }, { key: "N", does: game ? "Rematch" : "Dance off", run: start });
    }
    keys.push({ key: "U", does: "Leave", run: stop });
    return { words: game?.label, keys };
  }

  function stop() {
    if (!active) return;
    active = false;
    game = undefined;
    greeting = Infinity;
    selected = 0;
    student.hold(null, 0.22);
  }

  function update(dt: number) {
    const distance = Math.hypot(walker.position.x - x, walker.position.z - z);
    if (distance > 0.32 || walker.ride || walker.inside) stop();
    time += dt;
    greeting += dt;
    game?.update(dt);
    const entering = !cast.group.visible;
    decor.visible = cast.group.visible = distance < 75;
    if (!cast.group.visible) return;
    places.forEach(({ east, south, yaw, y }, i) => {
      cast.stand(i, x + east, y, z + south, yaw);
      const move = game && !game.done ? game.target : active ? selected : i % 3;
      const pose = dance(i, move);
      const greetingNow = i === 5 && greeting < 1.65;
      cast.mind(i, greetingNow ? 0 : 0.34 * Math.sin(time * 1.4 + i), greetingNow ? 0.1 : 0, greetingNow ? 0.55 : 0);
      cast.pose(i, i === 5 ? greet(pose, false) : pose, entering);
    });
    // From across the quad they are drawn as simply as anyone else there.
    cast.show([[0, 2, 4], [1, 3, 5]].map((some) => (distance < 13 ? [some, []] : [[], some])));
  }

  update(0);
  return {
    get on() { return active; },
    /** Close enough to be asked in. */
    get near() { return !walker.ride && !walker.inside && Math.hypot(walker.position.x - x, walker.position.z - z) < 8; },
    /** The dance the player does here. */
    get move() { return game && !game.done ? game.target : selected; },
    hint, choose, start, bump,
    toggle() {
      if (active) return stop();
      if (walker.inside || walker.ride) return;
      walker.teleport(x, z, -Math.PI / 2, 0.045);
      active = true;
      student.hold(() => greet(dance(6, selected), true), 0.3);
    },
    update, stop,
  };
}
