// What the one hint area says. No page here, so it can be tested.

/** A key and what it does. `run` makes it a button for the mouse. */
export type Key = { key: string; does: string; run?: () => void };
export type Line = { words?: string; keys?: Key[] };

/** Most important first. A choice that was asked for, a short notice, then what can be done right here, then the keys of a ride, then news such as
 * the next bus, then a tip for new players. */
export const RANKS = ["choice", "notice", "action", "ride", "news", "tip"] as const;
export type Rank = (typeof RANKS)[number];
export type Entry = Line & { rank: Rank };

/** Keys are named by their place on a US keyboard. With the layout of the player's own, the letters it has there. */
export const printed = (keys: string, layout?: ReadonlyMap<string, string>) =>
  keys.replace(/\b[A-Z]\b/g, (letter) => layout?.get("Key" + letter)?.toUpperCase() ?? letter);

const empty = ({ words, keys }: Line) => !words && !keys?.length;

/** One line out of everything that wants to be said. Things to do right here share it, one for each key. */
export function choose(entries: Iterable<Entry>): Entry | undefined {
  let best: Entry | undefined;
  for (const entry of entries) {
    if (empty(entry)) continue;
    const step = best ? RANKS.indexOf(entry.rank) - RANKS.indexOf(best.rank) : -1;
    if (step < 0) best = entry;
    else if (!step && best && entry.rank === "action") {
      const taken = new Set(best.keys?.map(({ key }) => key));
      best = {
        rank: "action",
        words: best.words || entry.words,
        keys: [...(best.keys ?? []), ...(entry.keys ?? []).filter(({ key }) => !taken.has(key))],
      };
    }
  }
  return best;
}

/** What the tips can see of the game. */
export type Scene = {
  /** Metres walked, seconds run and radians looked about by the player, on foot. */
  walked: number;
  ran: number;
  looked: number;
  mapped: boolean;
  /** A ride by its name in `rides.state.mode`. */
  ride?: string;
  rode: boolean;
  bused: boolean;
  /** Name of the building the player is in. */
  inside?: string;
  /** Metres to the doors of Leeds. */
  leeds: number;
  game: boolean;
  capture: boolean;
};
export type Lesson = {
  id: string;
  done(s: Scene): boolean;
  /** Whether the tip makes sense now. */
  fits?(s: Scene): boolean;
  /** Goes before the others when it fits, because it is about this place. It waits for a first step, so that a new
   * player learns to walk first. */
  here?: boolean;
  line(s: Scene): Line;
};

const onFoot = (s: Scene) => !s.ride && !s.inside;
const inLeeds = (s: Scene) => !!s.inside?.includes("Leeds");
export const lessons: readonly Lesson[] = [
  { id: "walk", done: (s) => s.walked > 3, fits: (s) => !s.ride, line: () => ({ keys: [{ key: "W A S D", does: "Walk" }] }) },
  {
    id: "look",
    done: (s) => s.looked > 0.5,
    // Many trackpads rest while a key is down, so whoever holds W on a laptop turns with keys.
    line: (s) => (s.capture ? { words: "Move the mouse to look around" } : { words: "Drag with the mouse to look around", keys: [{ key: "J L", does: "Turn" }] }),
  },
  { id: "doors", here: true, done: inLeeds, fits: (s) => onFoot(s) && s.leeds < 60 && s.walked > 0.5, line: () => ({ words: "Walk up to the doors of Leeds. They open by themselves" }) },
  {
    id: "ride",
    done: (s) => s.rode,
    fits: onFoot,
    line: () => ({ keys: [{ key: "Z", does: "Pick a ride" }, { key: "1", does: "Jetpack" }, { key: "Hold Space", does: "Fly" }] }),
  },
  { id: "run", done: (s) => s.ran > 0.8, fits: (s) => !s.ride, line: () => ({ keys: [{ key: "Shift", does: "Hold to run" }] }) },
  { id: "map", done: (s) => s.mapped, line: () => ({ keys: [{ key: "M", does: "Open the map" }] }) },
  {
    id: "leeds",
    done: inLeeds,
    fits: (s) => !s.inside && s.leeds > 60,
    line: () => ({ words: "You can go inside Leeds School of Business", keys: [{ key: "M", does: "Find it on the map" }] }),
  },
  { id: "game", done: (s) => s.game, fits: onFoot, line: () => ({ words: "Game day at Folsom Field is in the menu", keys: [{ key: "Esc", does: "Menu" }] }) },
  { id: "bus", done: (s) => s.bused, fits: onFoot, line: () => ({ words: "A campus bus calls at eight stops", keys: [{ key: "M", does: "See them on the map" }] }) },
];

/** Seconds that a tip stays when nothing is done about it, and the rest before the next one. */
export const STAY = 6.5;
export const REST = 0.8;
/** A tip that was not followed comes back this many times in one visit, after the others. */
const TIMES = 2;

export function createCoach(known: Iterable<string>, learn: (id: string) => void, list = lessons) {
  const done = new Set(known);
  const seen = new Map<string, number>();
  let now: Lesson | undefined;
  let shown = 0;
  let rest = 0;
  const count = (l: Lesson) => seen.get(l.id) ?? 0;
  function next(s: Scene) {
    const left = list.filter((l) => !done.has(l.id) && count(l) < TIMES && (l.fits?.(s) ?? true));
    return left.sort((a, b) => Number(!!b.here) - Number(!!a.here) || count(a) - count(b))[0];
  }
  return {
    done,
    /** Call every frame. `clear` is false while something more important is on screen, and the tip then waits. */
    update(dt: number, s: Scene, clear = true): Line | undefined {
      for (const l of list) {
        if (done.has(l.id) || !l.done(s)) continue;
        done.add(l.id);
        learn(l.id);
      }
      if (now && (done.has(now.id) || !(now.fits?.(s) ?? true) || shown > STAY)) {
        // Leave it on screen for a moment, so that it does not flash past.
        if (shown > 1.4 || !(now.fits?.(s) ?? true)) {
          if (!done.has(now.id)) seen.set(now.id, count(now) + 1);
          now = undefined;
          rest = REST;
        }
      }
      if (!now) {
        rest -= dt;
        if (rest > 0) return;
        now = next(s);
        shown = 0;
        if (!now) return;
      }
      if (clear) shown += dt;
      return now.line(s);
    },
    again() {
      done.clear();
      seen.clear();
      now = undefined;
    },
  };
}
