import { Vector3, type PerspectiveCamera } from "three";
import type { CampusWorld } from "../campus.ts";
import type { GameDay } from "../gameday/index.ts";
import type { Rides } from "../rides/index.ts";
import { hints } from "../screens/hintArea.ts";
import { store } from "../screens/store.ts";
import type { Shared } from "../together/shared.ts";
import type { Walker } from "../walk.ts";
import { ARCH, clockText, courses, crossing, entry, grid, kinds, ordinal, past, spoken, type Mode } from "./courses.ts";
import { createGates } from "./gates.ts";
import { createGhost, type Ghost } from "./ghost.ts";
import { createHud, type Row } from "./hud.ts";
import { createRules, done, last, type Race } from "./rules.ts";
import { createRecorder, tidyRun, type Run } from "./runs.ts";

// Races about campus. This file joins the rules to the keys, the rides and the picture. G picks a course, and a player with
// nobody else about races their own best run.

/** Milliseconds from picking a course to GO: long enough to read its name, and with others about, long enough to join. */
const WAIT = 4000,
  WAIT_FOR_OTHERS = 12_000,
  HURRY = 3500;
/** Seconds that the times stay at the end. */
const SHOWN = 16;

export type RaceOptions = {
  world: CampusWorld;
  walker: Walker;
  rides: Rides;
  gameday?: GameDay;
  canvas: HTMLCanvasElement;
  shared: Shared;
  /** Build the shaders of what was just added to the scene. */
  prepare(): Promise<unknown>;
};

export function createRace({ world, walker, rides, gameday, canvas, shared, prepare }: RaceOptions) {
  const rules = createRules(shared),
    hud = createHud(),
    record = createRecorder(),
    gates = createGates(walker.outdoorHeight);
  world.scene.add(gates.group);
  const saved = { ...(store.get("races") as Record<string, unknown> | undefined) };
  const nameOf = (race: Race) => courses[race.course].id + "-" + race.kind;

  let clock = 0;
  /** When the strip of courses closes by itself, or 0. */
  let picking = 0;
  /** Milliseconds after GO, below 0 before it. */
  let time = 0;
  /** With nobody else in the race its clock stops with the game. */
  let own = true;
  let best: Run | undefined, splits: number[] = [], before = new Vector3();
  let ghost: Ghost | undefined, ghostReady = false;
  /** Went by a gate, and seconds left to read the difference at the last one, to press G again and to read the times. */
  let missed = false, reading = 0, leaving = 0, ending = 0;
  /** What is said over the times at the end. */
  let title = "";

  const playing = () => document.body.classList.contains("playing") && !canvas.inert;
  const mode = () => rides.state.mode;
  const fits = (race: Race) => { const now = mode(); return !now || kinds[race.kind].rides.includes(now); };
  const running = () => !!rules.now && !ending;

  function clear() {
    rides.held = false;
    ending = 0;
    missed = false;
    document.body.classList.remove("racing");
    gates.show(undefined);
    if (ghost) ghost.group.visible = false;
    hud.clock(false);
    hud.split();
    hud.mark();
    hud.word();
    hud.end();
  }
  function leave(words = "") {
    rules.quit();
    clear();
    if (words) hints.notice(words);
  }

  /** To the start line of a race, on a ride that may enter it. */
  function line(race: Race) {
    clear();
    const course = courses[race.course],
      now = mode(),
      ride: Mode = now && kinds[race.kind].rides.includes(now) ? now : kinds[race.kind].rides[0];
    const spot = grid(course, race.others.size);
    rides.start(ride, spot.x, spot.z, spot.yaw);
    if (mode() !== ride) return leave("The race cannot start here");
    rides.held = true;
    document.body.classList.add("racing");
    own = !shared.others().length;
    time = shared.clock() - race.go;
    best = tidyRun(saved[nameOf(race)], last(race));
    splits = [];
    before.copy(walker.position);
    gates.show(course);
    if (best && !ghost) {
      ghost = createGhost();
      world.scene.add(ghost.group);
      const ready = () => (ghostReady = true);
      ghost.group.visible = true;
      prepare().then(ready, ready);
      ghost.group.visible = false;
    }
    if (best) ghost!.begin(best);
  }
  function start(course: number, kind: number) {
    line(rules.start(course, kind, shared.others().length ? WAIT_FOR_OTHERS : WAIT));
  }
  function pick(n: number) {
    picking = 0;
    start(n, entry(courses[n], mode()));
  }
  function open() {
    if (gameday?.play?.on || mode() === "bus") return;
    if (walker.inside && !rides.on) return hints.notice("Go outside to race");
    rides.quiet();
    picking = picking ? 0 : clock + 14;
  }

  /** Back to the last gate, facing the next one. */
  function back(race: Race) {
    const { gates: all } = courses[race.course];
    const gate = all[race.mine.passed],
      next = all[race.mine.passed + 1];
    const now = mode(),
      ride = now && kinds[race.kind].rides.includes(now) ? now : kinds[race.kind].rides[0];
    rides.start(ride, gate.x, gate.z, Math.atan2(gate.x - next.x, gate.z - next.z), gate.y && gate.y - 1);
    before.copy(walker.position);
    missed = false;
  }

  function through(race: Race, at: number) {
    rules.pass(at);
    splits.push(race.mine.at);
    missed = false;
    const then = best?.splits[splits.length - 1];
    if (then !== undefined && own) {
      hud.split(race.mine.at - then);
      reading = 2.4;
    }
    if (done(race, race.mine)) return finish(race);
    gates.show(courses[race.course], race.mine.passed);
  }
  function finish(race: Race) {
    const { at } = race.mine,
      ride = mode();
    const better = !best || at < best.ms;
    title = better ? (best ? `New best on ${courses[race.course].name}` : courses[race.course].name) : courses[race.course].name;
    if (better && ride) {
      saved[nameOf(race)] = record.run(at, ride, splits);
      store.set("races", saved);
    }
    ending = SHOWN;
    document.body.classList.remove("racing");
    gates.show(undefined);
    hud.clock(false);
    hud.mark();
  }
  /** The board at the end. Others go on to appear on it as they come in. */
  function board(race: Race) {
    const { mine } = race;
    let rows: Row[];
    if (race.others.size)
      rows = rules.order(walker.position).map((r, i) => ({ place: ordinal(i + 1), name: r.name, time: done(race, r) ? clockText(r.at) : `${r.passed} of ${last(race)}`, me: r === mine }));
    else rows = best ? [{ place: "", name: mine.at < best.ms ? "Best before" : "Your best", time: clockText(best.ms), me: false }] : [];
    hud.end(title, clockText(mine.at), rows);
  }

  const point = new Vector3();
  /** Where on the screen the next gate is, or which way to turn for it. */
  function mark(race: Race, camera: PerspectiveCamera) {
    const gate = courses[race.course].gates[race.mine.passed + 1];
    const metres = Math.hypot(gate.x - walker.position.x, gate.z - walker.position.z);
    gates.near(metres);
    camera.updateMatrixWorld();
    point.set(gate.x, gate.y === undefined ? walker.outdoorHeight(gate.x, gate.z) + 6.6 : gate.y, gate.z).applyMatrix4(camera.matrixWorldInverse);
    const behind = point.z > -0.5;
    const ahead = { x: point.x, y: point.y };
    point.applyMatrix4(camera.projectionMatrix);
    let { x, y } = point;
    // Kept clear of the bars at the top and the bottom.
    const [wide, low, high] = [0.86, -0.62, 0.7];
    if (behind || Math.abs(x) > wide || y < low || y > high) {
      if (behind) [x, y] = [ahead.x, Math.min(-0.3 * Math.abs(ahead.x), ahead.y)];
      const over = Math.max(Math.abs(x) / wide, y > 0 ? y / high : y / low, 1e-6);
      [x, y] = [x / over, y / over];
      return hud.mark({ x: ((x + 1) / 2) * innerWidth, y: ((1 - y) / 2) * innerHeight, turn: Math.atan2(-x * innerWidth, -y * innerHeight), metres });
    }
    hud.mark({ x: ((x + 1) / 2) * innerWidth, y: ((1 - y) / 2) * innerHeight, turn: 0, metres });
  }

  function count(race: Race) {
    const course = courses[race.course],
      { size } = race.others;
    if (time < -3000) return hud.word("", size || !own ? `${course.name}. ${size ? size + 1 + " racers. " : ""}Starts in ${Math.ceil(-time / 1000)}` : course.name);
    hud.word(time < 0 ? String(Math.ceil(-time / 1000)) : time < 900 ? "GO" : "", time < 0 ? course.name : "");
  }

  function run(race: Race, dt: number) {
    const was = time;
    time = own ? time + dt * 1000 : shared.clock() - race.go;
    count(race);
    if (time < 0) return;
    const { position } = walker,
      course = courses[race.course];
    if (was < 0) {
      own ||= !race.others.size;
      rides.held = false;
      record.begin();
      gates.show(course, 0);
    }
    const now = mode(),
      state = now && now !== "bus" ? rides.state[now] : undefined;
    record.keep(time, state ?? { x: position.x, y: position.y, z: position.z, yaw: walker.yaw, pitch: 0, lean: 0 });
    if (Math.hypot(position.x - before.x, position.z - before.z) > 30) return leave("You left the race");
    const gate = course.gates[race.mine.passed + 1],
      met = crossing(gate, before, position, walker.outdoorHeight(gate.x, gate.z));
    before.copy(position);
    if (!met) return;
    if (!met.hit) missed ||= Math.abs(past(gate, position).aside) < 30 && Math.hypot(gate.x - position.x, gate.z - position.z) < 40;
    else if (!fits(race)) hints.notice(`Gates count only on a ${kinds[race.kind].rides.map(spoken).join(" or a ")}`);
    else through(race, Math.max(0, was) + (time - Math.max(0, was)) * met.part);
  }

  function hint() {
    const { offer, now } = rules;
    if (picking) {
      if (clock > picking) picking = 0;
      else return hints.put("race", "notice", { keys: [...courses.map(({ name }, n) => ({ key: String(n + 1), does: name, run: () => pick(n) })), { key: "G", does: "Close", run: open }] });
    }
    if (now && !ending) {
      const go = [{ key: "G", does: "Leave the race" }];
      if (time < 0) return hints.put("race", "action", own ? undefined : { keys: now.host === shared.me && time < -HURRY ? [{ key: "1", does: "Start now", run: () => rules.hurry(HURRY) }, ...go] : go });
      const keys = [{ key: "R", does: "Back to the last gate" }, ...go];
      return hints.put("race", missed ? "notice" : "action", missed ? { words: "You missed a gate", keys: keys.slice(0, 1) } : time > 6000 && time < 13_000 ? { keys } : undefined);
    }
    if (offer) return hints.put("race", "action", { words: `${offer.others.get(offer.host)?.name ?? "Somebody"} starts a race: ${courses[offer.course].name}`, keys: [{ key: "G", does: "Join", run: () => line(rules.join(offer)) }] });
    hints.put("race", "action", ending ? { keys: [{ key: "G", does: "Race again", run: () => now && start(now.course, now.kind) }] } : undefined);
  }

  /** The gates of the stadium, where G is for game day. */
  const folsom = ({ x, z }: { x: number; z: number }) => Math.abs(x - 330) < 95 && z > -210 && z < 60;
  /** True if the key was for the race. */
  function press(code: string): boolean {
    const { now, offer } = rules;
    if (picking && code === "KeyZ") picking = 0;
    const digit = /^Digit[1-9]$/.test(code) ? Number(code[5]) - 1 : -1;
    if (picking && digit >= 0) {
      if (courses[digit]) pick(digit);
      return true;
    }
    if (now && running()) {
      if (time < 0 && digit === 0 && !own) rules.hurry(HURRY);
      else if (code === "KeyR" && time >= 0) back(now);
      else if (code === "KeyG") {
        // Not by accident, halfway round.
        if (time < 0 || leaving > 0) leave();
        else {
          leaving = 3;
          hints.notice("Press G again to leave the race");
        }
      } else return code === "KeyR" || (time < 0 && /^Key[ZXBTE]$/.test(code));
      return true;
    }
    if (code !== "KeyG") return false;
    if (picking) open();
    else if (offer && !walker.inside) line(rules.join(offer));
    else if (now) start(now.course, now.kind);
    else if (folsom(walker.position)) return false;
    else open();
    return true;
  }
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || !playing() || document.body.classList.contains("photo")) return;
      if (event.target instanceof HTMLElement && event.target.closest("dialog[open], input, textarea, select")) return;
      if (!press(event.code)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );

  return {
    /** For checks and pictures. */
    get state() {
      return { race: rules.now, time, own, missed, ending, best, course: rules.now && courses[rules.now.course] };
    },
    open,
    /** Every frame, after the camera is placed and the rides are posed. */
    update(dt: number, camera: PerspectiveCamera) {
      if (!playing()) dt = 0;
      clock += dt;
      if (leaving > 0) leaving -= dt;
      if (reading > 0 && (reading -= dt) <= 0) hud.split();
      const race = rules.now;
      if (race && ending) {
        time += dt * 1000;
        if ((ending -= dt) <= 0) leave();
        else {
          hud.word();
          board(race);
        }
      } else if (race) {
        run(race, dt);
        if (running()) {
          const { size } = race.others;
          hud.clock(true, time, `${race.mine.passed} of ${last(race)} gates`, size ? `${ordinal(rules.order(walker.position).indexOf(race.mine) + 1)} of ${size + 1}` : "");
          mark(race, camera);
        }
      }
      if (ghost && ghostReady) ghost.update(rules.now && own && best && time >= 0 && time < best.ms + 1000 ? best : undefined, time, dt, walker.position);
      hint();
    },
  };
}
export type RaceGame = ReturnType<typeof createRace>;
