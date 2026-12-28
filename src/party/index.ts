import type { CampusWorld } from "../campus.ts";
import { exposure } from "../surfaces/index.ts";
import { shift } from "../people/postures.ts";
import { blend } from "../people/skeleton.ts";
import { hints } from "../screens/hintArea.ts";
import { holdHour, reducedMotion } from "../screens/settings.ts";
import type { createStudent } from "../student.ts";
import type { Shared } from "../together/shared.ts";
import type { Volumes } from "../visibility.ts";
import type { Walker } from "../walk.ts";
import { createGuests } from "./guests.ts";
import { createPartyLights } from "./lights.ts";
import { createMeter } from "./meter.ts";
import { createMixer } from "./mixer.ts";
import { moves, partyMove } from "./moves.ts";
import { BEAT, untilDrop } from "./music.ts";
import { booth, FAR, HEARD, hiddenPast, middle, NEAR, onFloor } from "./place.ts";
import { partyYard } from "./site.ts";

// The party on the Hill. Night falls as somebody comes near, the music opens up on the way in, and on the floor the number keys
// dance. Everybody shares one clock, so all of them hear and see the same beat.

const digits = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8"];
/** How far the eye closes at the party, so that the night round it is dark. Every light there is stronger by as much. */
const DARK = 0.6;
/** Beats that a big drop lasts. */
const BIG = 32;

export function createParty({ world, walker, student, shared }: { world: CampusWorld; walker: Walker; student: ReturnType<typeof createStudent>; shared: Shared }) {
  const yard = partyYard()!, lights = createPartyLights(yard), guests = createGuests(world.elevationAt, yard.deck), mixer = createMixer();
  const meter = createMeter();
  /** What the others dance, and which way they face. */
  const dances = new Map<number, { move: number; yaw: number }>();
  world.scene.add(lights.group, guests.group);
  lights.group.visible = guests.group.visible = false;
  let day: (() => void) | undefined, time = 0, beat = 0, before = 0;
  let dance: { move: number; from: number; since: number; yaw: number; pose: () => ReturnType<typeof partyMove> } | undefined;
  let struck = -9, dim = 0, bright = exposure.value;
  let told = "";
  /** The last big drop, this player's hits since, the dance from 1 or 0 for none, and the way they face. */
  function tell() {
    const news = [...meter.own, dance ? dance.move + 1 : 0, dance ? Math.round(dance.yaw * 100) / 100 : 0], text = news.join();
    if (text === told || (!told && !news[1] && !dance)) return;
    told = text;
    shared.tell("party", news, true);
  }
  shared.hear("party", (from, data) => {
    if (data.length !== 4) return;
    const [when, hits, move, yaw] = data;
    meter.hear(from, when, hits, Math.ceil(beat / 4));
    if (Number.isInteger(move) && move > 0 && move <= moves.length && Math.abs(yaw) < 100) dances.set(from, { move: move - 1, yaw });
    else dances.delete(from);
  });
  shared.left((id) => dances.delete(id));

  const bar = Object.assign(document.createElement("div"), { id: "partyMeter", hidden: true });
  bar.append(document.createElement("i"));
  document.getElementById("hints")?.prepend(bar);

  const free = () => !walker.ride && !walker.inside && !walker.airborne && walker.speed < 0.3;
  function stop() {
    if (dance && student.holds(dance.pose)) student.hold(null, 0.25);
    dance = undefined;
  }
  function press(move: number) {
    if (!free() || (!dance && !student.free)) return;
    if (meter.press(beat)) struck = beat;
    if (dance) {
      if (dance.move !== move) { dance.from = dance.move; dance.move = move; dance.since = beat; }
      return;
    }
    const yaw = student.facing, own = { move, from: move, since: beat, yaw, pose: () => {
      const into = (beat - own.since) / 0.6, now = partyMove(beat, 0, own.move);
      return shift(into < 1 ? blend(partyMove(beat, 0, own.from), now, Math.max(0, into)) : now, own.yaw - walker.yaw);
    } };
    dance = own;
    student.hold(own.pose, 0.25);
  }
  window.addEventListener("keydown", (event) => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || !document.body.classList.contains("playing")) return;
    if (event.target instanceof HTMLElement && event.target.closest("dialog[open], input, textarea, select, button:focus-visible")) return;
    const move = digits.indexOf(event.code);
    if (move >= 0 && here && !hints.uses(String(move + 1), "party")) press(move);
    else if (event.code === "KeyX" && heard && !hints.uses("X", "party")) mixer.toggle();
  });
  let here = false, heard = false;
  /** Where the camera was in the last picture. */
  const sight = { x: 0, z: 0 };

  return {
    /** For checks and films. */
    get state() { return { beat, bar: beat / 4, level: meter.level, here, dancing: dance?.move, muted: mixer.muted, left: untilDrop(beat / 4) }; },
    press, lights, guests,
    /** How to draw another player who dances here. */
    posed(id: number, yaw: number) {
      const other = dances.get(id);
      return other && shift(partyMove(beat, id % 7, other.move), other.yaw - yaw);
    },
    update(dt: number, playing: boolean) {
      const { x, z } = walker.position, away = Math.hypot(x - middle.x, z - middle.z);
      if (!day && playing && away < NEAR) day = holdHour("night");
      else if (day && (away > FAR || !playing)) { day(); day = undefined; }
      heard = playing && away < HEARD;
      const clock = shared.clock() / 1000, off = Math.max(0, Math.min(1, (away - 7) / (HEARD - 7)));
      // The house stands between the speakers and whoever comes from the east.
      const wall = x > -700 ? Math.min(0.3, (x + 700) * 0.03) : 0, turn = Math.atan2(walker.position.x - booth.x, walker.position.z - booth.z) - walker.yaw;
      mixer.update(clock, heard ? { away: Math.min(1, off ** 0.62 + wall * (1 - off)), side: -Math.sin(turn) } : undefined);
      before = beat;
      // Lights and dancers wait for the sound to come out of the speakers.
      beat = (clock - mixer.late) / BEAT;
      if (Math.abs(beat - before) > 8) before = beat;
      const near = away < 160;
      if (lights.group.visible && !near) guests.rest();
      lights.group.visible = guests.group.visible = near;
      here = playing && !walker.ride && !walker.inside && onFloor(x, z, 3.5);
      if (dance && (!here || !free() || !student.holds(dance.pose))) stop();
      const drop = meter.update(beat / 4, before / 4);
      tell();
      bar.hidden = !here;
      if (here) {
        (bar.firstChild as HTMLElement).style.width = `${meter.level * 100}%`;
        bar.dataset.full = String(meter.level >= 1);
        bar.style.setProperty("--hit", String(Math.max(0, 1 - (beat - struck) / 0.8)));
      }
      const words = !here ? undefined : meter.level >= 1 ? "Hands up for the drop" : dance ? undefined : "Dance on the beat";
      hints.put("party", "action", here ? { words, keys: moves.map((does, i) => ({ key: String(i + 1), does, run: () => press(i) })) } : heard && away < 45 ? { keys: [{ key: "X", does: mixer.muted ? "Music on" : "Music off", run: mixer.toggle }] } : undefined);
      const want = day ? Math.max(0, Math.min(1, (55 - away) / 25)) : 0;
      if (dim || want) {
        if (!dim) bright = exposure.value;
        dim += (want - dim) * (1 - Math.exp(-dt * 1.5));
        if (!want && dim < 0.01) dim = 0;
        exposure.value = bright * (1 + (DARK - 1) * dim);
      }
      if (!near) return;
      time += dt;
      const since = beat - meter.big * 4, big = since >= 0 && since < BIG;
      if (drop) lights.burst();
      const players = [{ x, z }, ...shared.others()];
      guests.update(dt, beat, time, big, players, { x, z });
      lights.update(dt, beat, big ? Math.exp(-since / 9) : 0, reducedMotion.matches, sight, 1 / (1 + (DARK - 1) * dim));
    },
    /** How far buildings need drawing from here, in metres. */
    within: ({ x, y, z }: { x: number; y: number; z: number }) => (day ? hiddenPast(x, y, z) : Infinity),
    cull(view: Volumes, eye: { x: number; z: number }) { sight.x = eye.x; sight.z = eye.z; if (guests.group.visible) guests.cull(view, eye); },
  };
}
export type Party = ReturnType<typeof createParty>;
