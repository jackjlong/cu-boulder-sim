import { Vector3, type PerspectiveCamera } from "three";
import type { CampusWorld } from "../campus.ts";
import { hints } from "../screens/hintArea.ts";
import { reducedMotion } from "../screens/settings.ts";
import type { createStudent } from "../student.ts";
import type { Walker } from "../walk.ts";
import { folsomRooms } from "../stadium/folsomRooms.ts";
import { floodlights } from "../stadium/floodlights.ts";
import { centre, concourse, fieldWall, midfield, outsideGate4, turfAt } from "../stadium/plan.ts";
import { createBoards, type Card } from "./boards.ts";
import type { Contest } from "./contest.ts";
import { createDay } from "./day.ts";
import { createHud } from "./hud.ts";
import { createPlay, firstSpot, type Play } from "./play.ts";
import { createRows } from "./rows.ts";
import { createScene, type GameScene } from "./scene.ts";
import { createSound } from "./sound.ts";

// Game day at Folsom Field. On an ordinary day this only looks how far away the player is. Game day starts from the menu or at a
// gate, and everything it needs is made then.

export type GameDayOptions = {
  canvas: HTMLCanvasElement;
  world: CampusWorld;
  walker: Walker;
  student: ReturnType<typeof createStudent>;
  camera: PerspectiveCamera;
  /** Builds the shaders of what was just added to the scene. */
  prepare(): Promise<void>;
  /** True on the hoverboard, a scooter or the bus. */
  riding(): boolean;
};
/** Metres from the middle of the ground at which game day is drawn, is heard, and has something to say. */
const DRAWN = 330, HEARD = 260, NEAR = 200;
const gates = [[336.3, 41], [371, 32], [301.6, 32], [257, -32], [300, -190], [377, -190]] as const;

export function createGameDay({ canvas, world, walker, student, camera, prepare, riding }: GameDayOptions) {
  const day = createDay(), sound = createSound(), reduced = reducedMotion;
  let scene: GameScene | undefined, boards: ReturnType<typeof createBoards> | undefined, play: Play | undefined, busy = false, built = false, light = false, card: Card = { is: "clock" }, contest: Contest | undefined, extra = 0, nextWave = 45, nextRun = 9, words = 0;
  let act: (() => void) | undefined, lightsOut: (() => void) | undefined;
  day.on((now) => { lightsOut?.(); lightsOut = now === "game" ? floodlights() : undefined; });
  const circles: { x: number; z: number; r: number }[] = [], place = new Vector3(), rows = createRows();
  /** Game day has just begun, perhaps round a player in the stands. */
  let fresh = false;
  const hud = createHud({ sound: () => { sound.toggle(); }, volume: (v) => { sound.volume = v; }, offer: () => act?.() });

  /** Start game day. Resolves when it can be seen. */
  async function begin() {
    if (busy || day.now === "game") return;
    busy = true;
    hud.offer("", "Getting the stadium ready");
    try {
      if (!scene) {
        await new Promise((done) => setTimeout(done, 20));
        const made = createScene(world.elevationAt, walker.position), screens = createBoards();
        play = createPlay({ canvas, walker, student, scene: made, hud, sound, reduced: () => reduced.matches, show: (next, c) => { card = next; contest = c; } });
        world.scene.add(made.group);
        // Only now is there a crowd. After a fault above, the next try starts afresh, and after one below it goes on from here.
        scene = made; boards = screens;
        made.crowd.lighten(light);
      }
      if (!built) {
        scene.update(camera, 0);
        const hidden: { frustumCulled: boolean; visible: boolean }[] = [];
        scene.group.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
        const shaders = prepare();
        for (const o of hidden) o.visible = false;
        scene.group.visible = false;
        await shaders;
        built = true;
      }
      day.set("game");
      fresh = true;
      nextWave = 45; nextRun = 9;
    } catch (cause) {
      console.warn(cause);
      hud.offer("", "");
      hints.notice("The stadium did not load. Press G at a gate to try again", 8);
    } finally { busy = false; }
  }
  function finish() {
    play?.leave();
    scene?.ralphie.stop();
    day.set("ordinary");
    if (scene) scene.group.visible = false;
    card = { is: "clock" };
    boards?.rest();
    sound.near(false);
    clearCircles();
  }
  /** To the plaza outside gate 4, with game day on. The first screen and the menu lead here. */
  function visit() {
    walker.teleport(...outsideGate4);
    void begin();
  }

  addEventListener("keydown", (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || canvas.inert || play?.on || document.querySelector("dialog[open], body.photo")) return;
    if (offered && event.code === offered) { event.preventDefault(); event.stopPropagation(); act?.(); }
    // Before the rides hear it, so that E beside the ball does not also ride a scooter that stands there.
  }, true);
  let offered = "";
  function offer(code: string, text: string, does?: () => void) { offered = code; act = does; hud.offer(code.replace("Key", ""), text); }

  /** People who stand near the player are solid. The list of tree trunks nearby is where the walker looks. */
  function clearCircles() { for (const c of circles.splice(0)) { const i = world.nearTrunks.indexOf(c); if (i >= 0) world.nearTrunks.splice(i, 1); } }
  function crowdRound(x: number, y: number, z: number) {
    clearCircles();
    for (const m of scene!.company.people) {
      if (m.step && m.move !== "stand0") continue;
      if (Math.abs(m.x - x) > 3 || Math.abs(m.z - z) > 3 || Math.abs(m.y - y) > 1.2) continue;
      // Never shut the player in: someone already touching does not push.
      if (Math.hypot(m.x - x, m.z - z) < 0.5) continue;
      circles.push({ x: m.x, z: m.z, r: 0.2 });
    }
    const fans: { x: number; z: number }[] = [];
    scene!.seated(x, y, z, (sx, sz) => fans.push({ x: sx, z: sz }));
    circles.push(...rows(fans, { x, z }, riding() || fresh));
    fresh = false;
    world.nearTrunks.push(...circles);
  }

  /** Metres from the axis of the bowl: straight sides, and round at the south end. */
  const across = (x: number, z: number) => (z < centre.z ? Math.abs(x - centre.x) : Math.hypot(x - centre.x, z - centre.z));
  const within = (x: number, z: number) => across(x, z) < 77 && z > -150;
  function offers(x: number, y: number, z: number) {
    if (busy) return;
    const onField = Math.abs(x - centre.x) < fieldWall.s && z > -147 && z < -11 && y < turfAt(centre.x) + 0.7;
    const atGate = gates.some(([gx, gz]) => Math.hypot(gx - x, gz - z) < 15);
    if (day.now === "ordinary") return atGate || within(x, z) ? offer("KeyG", "Start game day", () => void begin()) : offer("", "");
    const toBall = Math.hypot(x - firstSpot.x, z - firstSpot.z);
    // The hoverboard can fly in over the wall.
    if (riding() && within(x, z)) return offer("", onField && toBall < 5 ? "Step off to kick" : "");
    if (onField && toBall < 5) return offer("KeyE", "Play the field goal contest", () => play!.start());
    if (onField) return offer("", "");
    if (atGate) return offer("KeyG", "End game day", finish);
    if (within(x, z)) return offer("KeyF", "Go down to the field", () => walker.teleport(midfield.x + 0.6, firstSpot.z - 7.5, Math.PI, 0.05, turfAt(midfield.x)));
    offer("", "");
  }

  return {
    day, begin, finish, visit, sound, hud,
    get scene() { return scene; }, get play() { return play; },
    /** For a small picture on a slow computer. */
    lighten(on: boolean) { light = on; scene?.crowd.lighten(on); },
    /** Call once a frame, after the student has moved and before anything is drawn. `held` means something else holds the camera. */
    update(dt: number, held = false) {
      const { x, y, z } = walker.position, away = Math.hypot(x - centre.x, z + 80);
      if (day.now === "ordinary") {
        if (away < NEAR || offered) offers(x, y, z);
        hud.day(undefined); hud.sound(false, false);
        if (boards?.busy) boards.update();
        return;
      }
      day.tick(dt);
      camera.getWorldPosition(place);
      // In another building, and beyond the streets round the stadium, nothing is said about it. Sound that is on fades with the way.
      const outside = !walker.inside || !!walker.ride || walker.inside === folsomRooms, near = outside && away < NEAR;
      const seen = Math.hypot(place.x - centre.x, place.z + 80) < DRAWN, heard = outside && away < HEARD;
      sound.near(heard);
      scene!.group.visible = seen;
      hud.sound(near || (heard && sound.on), sound.on);
      if (!seen && !play!.on) { hud.day(undefined); offer("", ""); return; }
      play!.update(dt);
      if (play!.on && !held) play!.camera(camera, dt);
      scene!.update(camera, dt);
      if (play!.on) { offer("", ""); hud.day(undefined); scene!.ralphie.stop(); }
      else {
        offers(x, y, z);
        const best = play!.best, toBall = z > -147 && z < -11 && Math.abs(x - centre.x) < fieldWall.s && y < -19;
        hud.day(near ? `<b>Game day</b><i></i><span>Pregame</span><i></i>${toBall ? "Walk to the ball by the south goal" : !within(x, z) ? "Walk in by any open gate" : best.points ? `Best ${best.points} points` : "Field goal contest on the field"}` : undefined);
        crowdRound(x, y, z);
        // Now and then the crowd sends a wave round.
        const run = scene!.ralphie;
        if (!run.running) nextWave -= dt;
        // A little after the player walks in, the buffalo runs. She comes out again every few minutes.
        if (!run.running && within(x, z) && (nextRun -= dt) < 0) { nextRun = 300; run.start(); scene!.crowd.cheer(14); sound.cheer(0.9); card = { is: "words", big: "HERE COMES RALPHIE", small: "RUN, RALPHIE, RUN" }; words = run.seconds; }
        if (nextWave < 0) { nextWave = 110; scene!.crowd.wave(1.6); sound.cheer(0.35); card = { is: "words", big: "MAKE THE WAVE", small: "HERE IT COMES" }; words = 14; }
        if (words > 0 && (words -= dt) <= 0) card = { is: "clock" };
      }
      const tension = play!.tension;
      extra += (tension - extra) * (1 - Math.exp(-dt * 1.5));
      scene!.crowd.mood(0.07 + 0.22 * extra);
      boards!.show({ card, contest: play!.on ? contest : undefined, best: play!.best.points });
      boards!.update();
      const c = Math.cos(walker.yaw), s = Math.sin(walker.yaw), bx = midfield.x - x, bz = -103 - z, far = Math.hypot(bx, bz) || 1;
      const inBowl = across(x, z), under = inBowl > 63.4 && inBowl < 78 && y < concourse.y + 0.6;
      sound.update(dt, { inside: under ? 0.62 : inBowl < 80 && z > -150 ? 1 : 0.5 * Math.max(0, 1 - (away - 80) / 180), muffled: under ? 0.55 : inBowl > 78 || z < -150 ? 0.7 : 0, drums: far + (under || inBowl > 78 ? 25 : 0), side: (bx * c - bz * s) / far }, extra);
    },
  };
}
export type GameDay = ReturnType<typeof createGameDay>;
