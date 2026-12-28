import { Vector3, type PerspectiveCamera } from "three";
import type { CampusWorld } from "../campus.ts";
import { placeName } from "../map.ts";
import type { Rides } from "../rides/index.ts";
import { hints } from "../screens/hintArea.ts";
import { change, onSetting, settings } from "../screens/settings.ts";
import { store } from "../screens/store.ts";
import { onStyle, wornStyle } from "../screens/studentStudio.ts";
import type { createSocial } from "../social/index.ts";
import type { createStudent } from "../student.ts";
import type { Volumes } from "../visibility.ts";
import type { Walker } from "../walk.ts";
import { createChat } from "./chat.ts";
import { createActing } from "./acting.ts";
import { invitedTo, linkTo, newCode, serverFor } from "./address.ts";
import { createCrowd, type Crowd } from "./crowd.ts";
import { createLine } from "./line.ts";
import { ownRide } from "./mounts.ts";
import { DANCES } from "./moving.ts";
import { createNames, type Names } from "./names.ts";
import { createPeoplePanel } from "./people.ts";
import { createPost } from "./post.ts";
import { createSharing } from "./sharing.ts";
import { createClock } from "./track.ts";
import { ALIASES, packMoment, phrases, tidyName, unpackPlaces, VERSION, type Act, type FromServer, type Moment } from "./wire.ts";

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
};

/** What the screens do for the other players. */
export type Screens = {
  /** The player begins to type, or goes back to the game. */
  typing(on: boolean): void;
  go(view: { x: number; z: number; yaw: number; pitch: number }, name: string, y?: number): void;
};
/** Seconds in which somebody who followed a link still arrives beside a friend. */
const ARRIVE = 5;
/** Metres between two people who meet, and the most that still counts as beside. */
const BESIDE = 1.7,
  NEAR = 2.8;

/** Seconds for which people stay where they were when the line drops, so that a short gap shows nothing. */
const LINGER = 6;

export function createTogether({ world, walker, student, rides, social, prepare }: TogetherOptions) {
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
    crowd = createCrowd(world, walker, rides);
    world.scene.add(crowd.group);
    names = createNames(walker, (x, z) => rides.roofAt(x, z));
    const done = () => (ready = true);
    prepare().then(done, done);
    return crowd;
  }

  const line = createLine({
    address,
    able: () => !document.hidden && navigator.onLine,
    hello: () => ({ type: "hello", version: VERSION, name: line.wanted ? name : "", alias, style: wornStyle() }),
    welcome({ people, clock: at }) {
      clock = createClock();
      clock.hear(at, performance.now());
      served = true;
      gone = Infinity;
      crowd?.clear();
      for (const person of people) meet().join(person);
      post.renew();
      sharing.welcome();
    },
    news(message: FromServer) {
      if (message.type === "join") {
        meet().join(message.person);
        post.renew();
      } else if (message.type === "leave") {
        crowd?.leave(message.id);
        sharing.left([message.id]);
      } else if (message.type === "game") sharing.news(message);
      else if (message.type === "refused") {
        names?.say(undefined, "");
        chat.refuse(message.why);
      } else if (message.type === "chat") hear(message.id, message.text);
      else if (message.type === "style") crowd?.dress(message.id, message.style);
      else if (message.type === "say") hear(message.id, phrases[message.phrase], true);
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
      if (was) part();
      if (why === "old") hints.notice("Reload the page to play with others", 6);
      else if (why === "reported") hints.notice("Several players reported you, so you are on your own now", 8);
      else if (why === "full") {
        settle(null);
        hints.notice("That room is full, so you are with everyone else", 6);
      }
      else if (was) hints.notice("Lost touch with the others. The game goes on", 4);
    },
  });

  /** What somebody said. A phrase cannot hurt, so it also comes through while the chat is off. */
  function hear(id: number, words: string, phrase = false) {
    const person = crowd?.people.get(id);
    if (!person || !words || chat.muted(person.name) || (settings.chat === "off" && !phrase)) return;
    names?.say(id, words);
    chat.hear(id, person.name, words);
  }
  /** The room is left behind, and everybody in it. */
  const part = () => sharing.left([...(crowd?.people.keys() ?? [])]);
  let served = false,
    screens: Screens | undefined;
  /** The invited room, from the link this page was opened with or made here. */
  let room = invitedTo(location.href),
    arriving = room ? ARRIVE : 0;
  const typed = store.get("name");
  let name = tidyName(typeof typed === "string" ? typed : "");
  const sharing = createSharing({
    me: () => line.here?.id ?? 0,
    clock: () => (served ? clock.now(performance.now()) : undefined),
    people: () => (line.here && !broken && crowd?.people.values()) || [],
    tell: (message) => line.tell(message),
  });
  const chat = createChat({
    send(text) {
      if (!line.here || !line.tell({ type: "chat", text })) return false;
      names?.say(undefined, text);
      return true;
    },
    pick: (phrase) => acting.speak(phrase),
    report: (id) => line.tell({ type: "report", id }),
    hush(name) {
      for (const person of crowd?.people.values() ?? []) if (person.name === name) names?.say(person.id, "");
    },
    opened() {
      walker.stop();
      screens?.typing(true);
    },
    closed(back) {
      acting.offer(false);
      if (back) screens?.typing(false);
    },
    empty: (on) => acting.offer(on),
  });

  const beat = () => clock.now(performance.now()) / 1000;
  const acting = createActing({
    walker,
    student,
    beat,
    tell: (message) => line.tell(message),
    chat,
    say(phrase) {
      names?.say(undefined, phrases[phrase]);
      chat.own(phrases[phrase]);
    },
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
    if (settings.together) line.join(room);
    else {
      if (line.here) part();
      line.leave();
      crowd?.clear();
    }
  });

  /** Remember the room, also in the address, so that the page comes back to it. */
  function settle(code: string | null) {
    room = code;
    if (!code) arriving = 0;
    const page = new URL(location.href);
    if (code) page.searchParams.set("room", code);
    else page.searchParams.delete("room");
    history.replaceState(history.state, "", page);
  }
  function move(code: string | null) {
    if (line.here) part();
    crowd?.clear();
    settle(code);
    if (joined && settings.together) line.join(code);
  }
  /** A wall between two people in one building. */
  function walled(a: { x: number; y: number; z: number }, b: typeof a) {
    const rooms = walker.indoors.placeAt(a.x, a.z);
    if (rooms !== walker.indoors.placeAt(b.x, b.z)) return true;
    return !!rooms && rooms.collider!.sweep(new Vector3(a.x, a.y + 1.4, a.z), new Vector3(b.x, b.y + 1.4, b.z), 0.05) < 1;
  }
  /** Stand two steps in front of somebody and look at them, or beside or behind them where there is no room. */
  function goTo(id: number) {
    const person = crowd?.people.get(id),
      at = person?.track?.latest;
    if (!at) return;
    let best: { x: number; y: number; z: number; far: number } | undefined;
    for (const turn of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
      const way = at.yaw + turn;
      walker.teleport(at.x - Math.sin(way) * BESIDE, at.z - Math.cos(way) * BESIDE, way + Math.PI, 0.06, at.y);
      const { x, y, z } = walker.position,
        rise = Math.abs(y - at.y),
        // Another floor is further than it looks. Somebody in the air is met on the ground below.
        far = Math.hypot(x - at.x, z - at.z) + (walker.inside && rise > 1 ? 10 * rise : 0) + (walled(walker.position, at) ? 5 : 0);
      if (!best || far < best.far) best = { x, y, z, far };
      if (far < NEAR) break;
    }
    const { x, y, z } = best!;
    screens?.go({ x, z, yaw: Math.atan2(x - at.x, z - at.z), pitch: 0.06 }, placeName(x, z), y);
  }
  /** Make a room for friends, or use the one we are in, and copy its link. The answer says what happened. */
  async function invite() {
    change("together", true);
    if (!room) move(newCode());
    const link = linkTo(location.href, room);
    try {
      await navigator.clipboard.writeText(link);
      return { link, copied: true, words: "Link copied. Send it to your friends" };
    } catch {
      return { link, copied: false, words: "Copy the link and send it to your friends" };
    }
  }
  const panel = createPeoplePanel(document.getElementById("people")!, document.getElementById("company")!, {
    state: () => ({
      on: joined && !broken && settings.together && line.wanted !== undefined,
      here: !!line.here,
      room,
      link: room ? linkTo(location.href, room) : "",
      rows: !line.here ? [] : [...(crowd?.people.values() ?? [])].map(({ id, name, track }) => {
        const at = track?.latest;
        return { id, name, muted: chat.muted(name), ...(at && { x: at.x, z: at.z, mode: at.mode, away: Math.hypot(at.x - walker.position.x, at.z - walker.position.z) }) };
      }),
    }),
    name: {
      get: () => name,
      set(next) {
        if (next === name) return;
        store.set("name", (name = next));
        // The room learns a name only at the door.
        if (room && line.here) {
          const here = room;
          part();
          line.leave();
          crowd?.clear();
          line.join(here);
        }
      },
    },
    goTo,
    mute: (_, who, on) => chat.mute(who, on),
    report: (id, who) => chat.report(id, who),
    invite: async () => (await invite()).words,
    everyone: () => move(null),
  });

  /** A fault in here ends the company, not the game. */
  function safely(run: () => void) {
    if (broken) return;
    try {
      run();
    } catch (cause) {
      broken = true;
      console.warn(cause);
      if (line.here) part();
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
        if (settings.together) line.join(room);
      }
      if (!joined) return;
      tick();
      chat.hidden = settings.chat === "off" || !line.here || !others();
      acting.update(dt, !!line.here && others() > 0);
      if (!crowd) return;
      step = dt;
      if (arriving > 0 && line.here) {
        arriving -= dt;
        const friend = [...crowd.people.values()].find(({ track }) => track);
        if (friend) {
          arriving = 0;
          goTo(friend.id);
        }
      }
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
    /** Hear every key first. True while the player types. */
    typed: (event: KeyboardEvent) => !broken && chat.typed(event),
    get typing() {
      return chat.typing;
    },
    stopTyping: () => chat.close(false),
    connect: (to: Screens) => void (screens = to),
    /** For the panel, which must be right the moment it opens. */
    showPeople: panel.draw,
    /** The people of an invited room, for the maps. */
    get friends(): { name: string; x: number; z: number }[] {
      if (!room || !line.here || broken) return [];
      return [...(crowd?.people.values() ?? [])].flatMap(({ name, track }) => (track ? [{ name, x: track.latest.x, z: track.latest.z }] : []));
    },
    /** For the title screen: a room for friends, with its link copied. The game starts in it. `words` says so to the player. */
    playWithFriends: invite,
    /** For the title screen: the code of the room that this page was invited to. */
    get invited() {
      return room;
    },
    /** How many people are on campus, or 0 when nobody can say. */
    async onCampus() {
      const url = new URL(address);
      url.protocol = url.protocol === "wss:" ? "https:" : "http:";
      try {
        const { people } = await (await fetch(url)).json();
        return Number.isInteger(people) ? (people as number) : 0;
      } catch {
        return 0;
      }
    },
    /** What games need to be played together. */
    shared: sharing.shared,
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
