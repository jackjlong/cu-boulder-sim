import type { PerspectiveCamera } from "three";
import type { CampusWorld } from "../campus.ts";
import type { Rides } from "../rides/index.ts";
import { hints } from "../screens/hintArea.ts";
import { onSetting, settings } from "../screens/settings.ts";
import { store } from "../screens/store.ts";
import { onStyle, wornStyle } from "../screens/studentStudio.ts";
import type { createSocial } from "../social/index.ts";
import type { createStudent } from "../student.ts";
import type { Volumes } from "../visibility.ts";
import type { Walker } from "../walk.ts";
import { createActing } from "./acting.ts";
import { serverFor } from "./address.ts";
import { createCrowd, type Crowd, type Over } from "./crowd.ts";
import { createLine } from "./line.ts";
import { ownRide } from "./mounts.ts";
import { DANCES } from "./moving.ts";
import { createNames, type Names } from "./names.ts";
import { createPost } from "./post.ts";
import { createClock } from "./track.ts";
import { ALIASES, packMoment, unpackPlaces, VERSION, type Act, type FromServer, type Moment } from "./wire.ts";

// Playing together. This file joins the connection to the walker and the scene. Where there can be no server it does
// nothing at all, and nothing that goes wrong here stops the game.

export type TogetherOptions = {
  world: CampusWorld;
  walker: Walker;
  student: ReturnType<typeof createStudent>;
  rides: Rides;
  social: ReturnType<typeof createSocial>;
  /** Build the shaders of what was just added to the scene. */
  prepare(): Promise<unknown>;
  /** Changes the walk of the others for a game. */
  over?: Over;
};

/** Seconds for which people stay where they were when the line drops, so that a short gap shows nothing. */
const LINGER = 6;

export function createTogether({ world, walker, student, rides, social, prepare, over }: TogetherOptions) {
  const address = serverFor(location.href);
  if (!address) return;

  let alias = store.get("alias") as number;
  if (!Number.isInteger(alias) || alias < 0 || alias >= ALIASES) store.set("alias", (alias = Math.floor(Math.random() * ALIASES)));
  let crowd: Crowd | undefined,
    names: Names | undefined,
    step = 0,
    clock = createClock(),
    ready = false,
    broken = false,
    gone = Infinity;
  const post = createPost();

  /** Built for the first person who is met, so that nobody waits for it at the start. */
  function meet() {
    if (crowd) return crowd;
    crowd = createCrowd(world, walker, over);
    world.scene.add(crowd.group);
    names = createNames(walker, (x, z) => rides.roofAt(x, z));
    const done = () => (ready = true);
    prepare().then(done, done);
    return crowd;
  }

  const line = createLine({
    address,
    able: () => !document.hidden && navigator.onLine,
    hello: () => ({ type: "hello", version: VERSION, name: "", alias, style: wornStyle() }),
    welcome({ people }) {
      clock = createClock();
      gone = Infinity;
      crowd?.clear();
      for (const person of people) meet().join(person);
      post.renew();
    },
    news(message: FromServer) {
      if (message.type === "join") {
        meet().join(message.person);
        post.renew();
      } else if (message.type === "leave") crowd?.leave(message.id);
      else if (message.type === "style") crowd?.dress(message.id, message.style);
      else if (message.type === "say") names?.say(message.id, message.phrase);
      else if (message.type === "act") act(message.id, message.act, message.to);
    },
    places(bytes) {
      const news = unpackPlaces(bytes);
      if (!news) return;
      clock.hear(news.clock, performance.now());
      for (const [id, place] of news.places) crowd?.hear(id, place, news.clock);
    },
    gone(why, was) {
      gone = performance.now();
      if (why === "old") hints.notice("Reload the page to play with others", 6);
      else if (why === "full") hints.notice("That room is full, so you are with everyone else", 6);
      else if (was) hints.notice("Lost touch with the others. The game goes on", 4);
    },
  });

  const beat = () => clock.now(performance.now()) / 1000;
  const acting = createActing({
    walker,
    student,
    beat,
    tell: (message) => line.tell(message),
    say: (phrase) => names?.say(undefined, phrase),
    people: () => crowd?.people.values() ?? [],
  });
  function act(id: number, kind: Act, to?: number) {
    const me = line.here?.id;
    if (kind !== "dap") return crowd?.act(id, kind);
    for (const [one, other] of [[id, to], [to, id]]) {
      const there = () => (other === me ? walker.position : crowd?.people.get(other!));
      if (one === me) acting.dap(there);
      else crowd?.act(one!, "dap", there);
    }
  }

  function own(): Moment {
    const { position, speed, jumpHeight, yaw } = walker;
    const foot: Moment = { x: position.x, y: position.y - jumpHeight, z: position.z, yaw: acting.facing ?? (speed > 0.12 ? student.facing : yaw), speed, pitch: 0, lean: 0, steer: 0, power: 0, jump: jumpHeight, mode: "foot", doing: social.on ? DANCES[social.move] : acting.doing };
    return { ...foot, ...ownRide(rides.state) };
  }
  const others = () => crowd?.people.size ?? 0;
  function tick() {
    const now = performance.now();
    line.tick(others() > 0);
    if (!line.here) {
      if (now - gone > LINGER * 1000) crowd?.clear();
      return;
    }
    const place = own();
    if (post.due(place, now, others() > 0)) line.send(packMoment(place));
  }
  // The panels stop the picture, and the server lets go of anybody it does not hear from.
  setInterval(() => (joined || line.here) && tick(), 1000);
  let joined = false;
  const seen = () => !document.hidden && line.hurry();
  document.addEventListener("visibilitychange", seen);
  addEventListener("online", seen);
  onStyle(() => line.tell({ type: "style", style: wornStyle() }));
  onSetting((key) => {
    if (key !== "together" || !joined) return;
    if (settings.together) line.join(null);
    else {
      line.leave();
      crowd?.clear();
    }
  });

  /** A fault in here ends the company, not the game. */
  function safely(run: () => void) {
    if (broken) return;
    try {
      run();
    } catch (cause) {
      broken = true;
      console.warn(cause);
      line.leave();
      if (crowd) crowd.group.visible = false;
      if (names) names.hidden = true;
    }
  }

  return {
    /** Every frame, after the rides and the student have moved. `playing` is false behind the title. */
    update: (dt: number, playing: boolean) => safely(() => {
      if (playing && !joined) {
        joined = true;
        if (settings.together) line.join(null);
      }
      if (!joined) return;
      tick();
      acting.update(dt, !!line.here && others() > 0);
      if (!crowd) return;
      step = dt;
      crowd.group.visible = ready && others() > 0;
      if (others()) crowd.update(clock.draw(performance.now(), dt), dt, beat());
    }),
    /** Once the camera has its place. */
    cull: (view: Volumes, camera: PerspectiveCamera) => safely(() => {
      if (!crowd) return;
      if (crowd.group.visible) crowd.cull(view);
      names!.hidden = !crowd.group.visible;
      if (crowd.group.visible) names!.draw(crowd.people, camera, step, !!line.here && !line.here.open, settings.labels, student.group.visible);
    }),
    /** Whether a key was for the others. */
    key: (code: string) => !broken && acting.key(code),
    /** The player waves or cheers. */
    act: (kind: "wave" | "cheer") => others() > 0 && line.tell({ type: "act", act: kind }),
    /** For checks and pictures. */
    get people() {
      return [...(crowd?.people.values() ?? [])];
    },
    line,
  };
}
export type Together = NonNullable<ReturnType<typeof createTogether>>;
