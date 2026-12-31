import { Vector3, type PerspectiveCamera } from "three";
import type { createStudent } from "../student.ts";
import type { Walker } from "../walk.ts";
import type { Card } from "./boards.ts";
import { fly, goal, kickOff, powerFor, size, spotFor, straightAt, type Flight, type Outcome } from "./ball.ts";
import { holdFor, hookFor, keepBest, meter, MISSES, newContest, readBest, record, SAFE, windWords, type Best, type Contest } from "./contest.ts";
import type { Hud } from "./hud.ts";
import { place, SWING, waiting } from "./moves.ts";
import type { GameScene } from "./scene.ts";
import type { Sound } from "./sound.ts";
import { verdict } from "./boards.ts";

// The field goal contest: aim, hold for power, let go. It takes over the camera, the keys and the student while it runs.

type Student = ReturnType<typeof createStudent>;
type Stage = "aim" | "power" | "run" | "flight" | "after" | "over";
type Parts = { canvas: HTMLCanvasElement; walker: Walker; student: Student; scene: GameScene; hud: Hud; sound: Sound; show(card: Card, contest?: Contest): void; reduced: () => boolean };
const LOOK = 0.42;
const ease = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };
const store = () => { try { return localStorage; } catch { return undefined; } };
/** The contest hears every key before the menu does. Listeners on one element run in the order they were added, so this one is added
 * as soon as the file loads, before `setupNavigation` runs. It passes everything on while there is no contest. */
let hear: ((event: KeyboardEvent) => void) | undefined;
if (typeof window !== "undefined") window.addEventListener("keydown", (event) => hear?.(event), true);
/** The first spot, where the ball waits for the player. */
export const firstSpot = spotFor(20);

export function createPlay({ canvas, walker, student, scene, hud, sound, show, reduced }: Parts) {
  let contest: Contest | undefined, stage: Stage = "aim", spot = firstSpot, aim = 0, straight = 0, need = 0, power = 0, since = 0, held = false, ball = scene.spare, net = 0;
  let flight: Flight | undefined, told = false, best: Best = readBest(store()), view = 0, blow = { x: 0, z: 0 }, after = 0, lens = 50, restY = 0;
  const aimAt = new Vector3();
  const keys = new Set<string>(), axis = new Vector3(), look = new Vector3(), eye = new Vector3(), want = new Vector3(), seen = new Vector3(), away: AbortController[] = [];
  const signals = scene.roster.signals;
  /** What the referees show, and since when. */
  let sign: { good: boolean; at: number } | undefined, clock = 0;
  for (const m of signals) m.step = () => {
    if (!sign) return;
    const t = clock - sign.at;
    if (t < 0) return;
    m.move = sign.good ? "good" : "noGood";
    // Arms stay up for a while and come down the way they went up.
    if (sign.good) { if (t > 4) { m.move = "stand0"; return; } return Math.min(0.99, (t < 3.4 ? t : 4 - t) / 2.6 * (t < 3.4 ? 1 : 0.7)); }
    if (t >= 2.6) { m.move = "stand0"; return; }
    return Math.min(0.99, t / 2.6);
  };

  function ready() {
    const c = contest!;
    spot = spotFor(c.yards, c.side); straight = aim = straightAt(spot); need = powerFor(c.yards, c.side) ?? 1;
    stage = "aim"; since = 0; power = 0; held = false; flight = undefined; told = false; sign = undefined; after = 0;
    ball = scene.spare + (c.kicks % 5);
    // Whole kicks belong to one place: the group stands on the spot and the pose does the rest.
    walker.teleport(spot.x, spot.z, Math.PI, 0.06, spot.y);
    student.hold(kicking, 0.01);
    scene.stand.position.set(spot.x, spot.y, spot.z); scene.stand.rotation.y = Math.PI; scene.stand.visible = true;
    // The point leans a hair toward the kicker, against the arm.
    scene.balls.put(ball, spot.x, spot.y + size.long, spot.z, axis.set(0, 1, 0), 0);
    scene.aim.position.set(spot.x, spot.y + 0.03, spot.z);
    hud.word(""); scene.trail.clear();
    hud.say(`${c.yards} yards. ${windWords(c.wind)}. ${c.misses} of ${MISSES} misses. Hold Space for about ${holdFor((need + Math.max(SAFE, need)) / 2).toFixed(1)} seconds.`);
    show({ is: "kick", contest: c }, c);
    if (c.kicks) view = 0;
  }
  const kicking = () => (stage === "run" ? place(Math.min(since, SWING.length - 0.01)) : stage === "flight" || stage === "after" ? place(Math.min(SWING.contact + (flight?.seconds ?? 0) + (stage === "after" ? since : 0), SWING.length - 0.01)) : waiting(clock));

  function press() {
    if (stage === "aim") { stage = "power"; since = 0; held = true; }
  }
  function release() {
    if (!held) return;
    held = false;
    if (stage !== "power") return;
    // A tap is not a kick. In a quarter of a second there is not even power for the first one.
    if (since < 0.25) { stage = "aim"; power = 0; return; }
    stage = "run"; since = 0;
  }
  const steering = new Set(["ArrowLeft", "ArrowRight", "KeyA", "KeyD"]);
  const mine = (event: Event) => { event.preventDefault(); event.stopImmediatePropagation(); };
  const onButton = (event: Event) => event.target instanceof HTMLElement && hud.root.contains(event.target);
  function listen() {
    const stop = new AbortController(), all = { signal: stop.signal, capture: true };
    away.push(stop);
    hear = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || !contest) return;
      if (event.code === "Escape") { mine(event); return leave(); }
      if (event.code === "Tab") return;
      // A stadium button takes keys as on any page, but the walk's shortcuts stay quiet for it too.
      if (onButton(event)) return event.stopImmediatePropagation();
      mine(event);
      if (event.repeat) return;
      if (stage === "over") { if ((event.code === "Space" || event.code === "Enter") && since > 0.6) start(); }
      else if (event.code === "Space") press();
      else if (steering.has(event.code)) keys.add(event.code);
    };
    addEventListener("keyup", (event) => { keys.delete(event.code); if (event.code === "Space") { if (contest && stage !== "over" && !onButton(event)) mine(event); release(); } }, all);
    canvas.addEventListener("pointerdown", (event) => { if (!contest) return; mine(event); if (event.button === 0) { canvas.focus(); if (stage !== "over") press(); } }, all);
    addEventListener("pointerup", () => release(), all);
    canvas.addEventListener("pointermove", (event) => { if (contest && stage === "aim") turnBy(event.movementX * 0.00055); event.stopImmediatePropagation(); }, all);
    // A mouse that looks without a button turns the walker through this event, and the kicker with it.
    addEventListener("mousemove", (event) => event.stopImmediatePropagation(), all);
    canvas.addEventListener("wheel", (event) => { mine(event); }, { ...all, passive: false });
    addEventListener("blur", () => { keys.clear(); if (held) { held = false; if (stage === "power") { stage = "aim"; power = 0; } } }, all);
  }
  /** Positive to the right, as the player sees it. */
  const turnBy = (angle: number) => { aim = Math.max(straight - LOOK, Math.min(straight + LOOK, aim + angle)); };

  function start() {
    contest = newContest(Math.floor(Math.random() * 1e6));
    best = readBest(store());
    if (!away.length) listen();
    document.body.classList.add("kicking");
    for (let i = 0; i < 5; i++) scene.balls.hide(scene.spare + i);
    hud.end(undefined, start, leave);
    view = 0;
    scene.marker.visible = false;
    ready();
    sound.whistle();
  }
  function leave() {
    if (!contest) return;
    contest = undefined;
    for (const stop of away.splice(0)) stop.abort();
    hear = undefined;
    keys.clear();
    document.body.classList.remove("kicking");
    student.hold(null, 0.35);
    hud.contest(undefined); hud.word(""); hud.end(undefined, start, leave); hud.say("");
    walker.teleport(spot.x + 1.4, spot.z - 2.6, Math.PI, 0.02, spot.y);
    rest();
    show({ is: "clock" });
    canvas.focus();
  }
  /** The ball that waits for the next player. */
  function rest() {
    scene.trail.clear();
    for (let i = 0; i < 5; i++) scene.balls.hide(scene.spare + i);
    scene.stand.visible = scene.marker.visible = true; scene.aim.visible = false;
    scene.stand.position.set(firstSpot.x, firstSpot.y, firstSpot.z); scene.stand.rotation.y = Math.PI;
    scene.balls.put(scene.spare, firstSpot.x, firstSpot.y + size.long, firstSpot.z, axis.set(0, 1, 0));
  }
  rest();

  function known(outcome: Outcome) {
    const c = contest!, yards = c.yards, long = Math.max(0, Math.min(1, (yards - 20) / 38));
    sign = { good: outcome === "good", at: clock + 0.45 };
    record(c, outcome);
    if (outcome === "good") { scene.crowd.cheer(2.6 + long * 4); sound.cheer(0.6 + 0.4 * long); } else sound.groan();
    hud.word(verdict(outcome), outcome === "good" ? `${yards} yards` : "", outcome === "good");
    show({ is: "result", outcome, contest: c }, c);
  }
  function drawBall(f: Flight, dt: number) {
    if (f.caught) { scene.balls.hide(ball); return; }
    if (f.done) {
      // It tips over onto its side.
      const flat = Math.round((f.turn - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2, k = 1 - Math.exp(-dt * 7);
      f.turn += (flat - f.turn) * k;
      f.p.y += (restY - f.p.y) * k;
    } else restY = f.p.y - (Math.hypot(size.long * Math.cos(f.turn), size.wide * Math.sin(f.turn)) - size.wide);
    const s = Math.sin(f.turn);
    axis.set(-Math.sin(f.aim) * s, Math.cos(f.turn), Math.cos(f.aim) * s);
    scene.balls.put(ball, f.p.x, f.p.y, f.p.z, axis);
  }

  return {
    get on() { return !!contest; },
    get stage() { return stage; },
    get contest() { return contest; },
    get best() { return best; },
    /** For checks. */
    set(next: { aim?: number; power?: number }) { if (next.aim !== undefined) aim = straight + next.aim; if (next.power !== undefined && stage === "aim") { power = next.power; stage = "run"; since = 0; } },
    start, leave,
    /** How much the crowd holds its breath, 0 to 1. */
    get tension() { return contest && stage !== "over" && stage !== "after" ? 0.4 + 0.6 * Math.min(1, (contest.yards - 20) / 32) : 0; },
    update(dt: number) {
      clock += dt; since += dt;
      net += ((contest ? 1 : 0) - net) * (1 - Math.exp(-dt * 1.6));
      if (net > 0.995 && contest) net = 1;
      scene.net.raise(net < 0.01 ? 0 : net);
      if (!contest) { scene.marker.position.y = firstSpot.y + 1.15 + (reduced() ? 0 : 0.09 * Math.sin(clock * 3)); scene.marker.rotation.y = clock * (reduced() ? 0 : 1.2); return; }
      const c = contest;
      if (stage === "aim" || stage === "power") {
        const right = Number(keys.has("KeyD") || keys.has("ArrowRight")) - Number(keys.has("KeyA") || keys.has("ArrowLeft"));
        if (right) turnBy(right * dt * 0.13);
      }
      if (stage === "power") power = meter(since);
      else if (stage === "run" && since >= SWING.contact) {
        flight = kickOff(spot, power, aim, hookFor(power));
        // The next wind is drawn as soon as this kick counts, so this one keeps its own.
        blow = c.wind;
        stage = "flight";
        sound.kick(power);
      }
      if (flight && (stage === "flight" || stage === "after" || stage === "over")) {
        fly(flight, blow, dt);
        for (const h of flight.hits) { if (h.what === "bar" || h.what === "post") { sound.post(h.speed); scene.crowd.mood(0.5); } else if (h.what === "net") { scene.net.hit(flight.p.x, flight.p.y, h.speed); sound.net(); } else if (h.what === "turf") sound.thud(h.speed); }
        drawBall(flight, dt);
        // The trail ends when the kick is decided.
        if (!flight.outcome || after < 0.4) scene.trail.follow(flight.p.x, flight.p.y, flight.p.z, eye.distanceTo(look.set(flight.p.x, flight.p.y, flight.p.z)), dt); else scene.trail.clear();
        if (flight.outcome && !told) { told = true; known(flight.outcome); after = 0; }
        if (told) after += dt;
        if (stage === "flight" && told && (flight.done || after > 1.6)) { stage = "after"; since = 0; }
      }
      if (stage === "after" && after > (reduced() ? 2.4 : 3)) {
        if (c.over) {
          stage = "over"; since = 0;
          const won = keepBest(store(), c), text = won && c.points ? "New best" : best.points ? `Best ${best.points} points, longest ${best.longest} yards` : "Final";
          best = readBest(store());
          sound.whistle(true);
          show({ is: "over", contest: c, best: won && c.points > 0 }, c);
          hud.word("");
          hud.end({ points: c.points, longest: c.longest, best: text }, start, leave);
          hud.say(`${c.points} points. ${text}. Space to kick again, Escape to leave.`);
        } else ready();
      }
      scene.aim.visible = stage === "aim" || stage === "power";
      scene.aim.rotation.y = -aim;
      // From 59 yards the green lies under the red, and from 62 there is none.
      const far = need < SAFE ? "Let go in the green to kick" : need < 0.99 ? "Let go in the red. Hard kicks pull to the left" : "Out of range. Full power and hope";
      const tip = stage === "aim" ? (c.kicks ? "Aim, then hold Space or the mouse button. Esc to leave." : "Aim with the mouse or A and D. Hold Space or the mouse button for power. Esc to leave.") : stage === "power" ? far : "";
      if (stage !== "over") { hud.contest(stage === "aim" || stage === "power" || stage === "run" ? c : undefined, need, SAFE, tip); } else hud.contest(undefined);
      hud.power(power);
    },
    /** Set the camera for this frame. */
    camera(camera: PerspectiveCamera, dt: number) {
      if (!contest) return;
      const far = goal.z - spot.z, still = reduced(), s = Math.sin(straight), k = Math.cos(straight);
      // Behind the ball and a little to the right, so the kicker does not hide the goal. South is ahead.
      // Farther back for a long kick, where the lens is tighter, so the ball stays in the picture.
      const long = ease((far - 18) / 36), back = 7.4 + 5.2 * long, aside = 1.15 + 0.5 * long, sway = still ? 0 : (aim - straight) * 0.55;
      want.set(spot.x + s * back - k * aside, spot.y + 2.15 + 0.35 * long, spot.z - k * back - s * aside);
      const tight = 50 - 15 * long;
      seen.set(goal.x - Math.tan(sway) * far, goal.bar - 0.4 - 0.045 * (far - 18), goal.z);
      let fov = tight;
      if (flight && !still && (stage === "flight" || stage === "after" || stage === "over") && flight.seconds > 0) {
        // Rise behind the ball and keep it in the picture, but stay short of the goal.
        const t = ease(flight.seconds / 1.6), p = flight.caught || flight.outcome ? look.set(goal.x, goal.bar + 3.5 + far * 0.03, goal.z) : look.set(flight.p.x, flight.p.y, flight.p.z);
        want.z += Math.min(far * 0.42, 15) * t; want.x += (goal.x - want.x) * 0.35 * t; want.y += 1.7 * t;
        seen.lerp(p, flight.outcome ? t : 0.55 * t);
      }
      const settle = still || view === 0 ? 1 : 1 - Math.exp(-dt * 6);
      if (view === 0) { eye.copy(want); aimAt.copy(seen); lens = fov; }
      eye.lerp(want, settle); aimAt.lerp(seen, settle); lens += (fov - lens) * settle;
      view = 1;
      camera.position.copy(eye);
      camera.up.set(0, 1, 0);
      camera.lookAt(aimAt);
      if (Math.abs(camera.fov - lens) > 0.01) { camera.fov = lens; camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld();
    },
  };
}
export type Play = ReturnType<typeof createPlay>;
