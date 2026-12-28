import type { Shared } from "../together/shared.ts";
import { allowed, courses } from "./courses.ts";

// Who races whom, and how far each of them is. Every computer times its own player and tells the others at each gate, so
// nobody is in charge and a race goes on when the one who started it leaves.

/** `passed` counts the gates after the start line, and `at` is when the last one was, in milliseconds after GO. */
export type Racer = { id: number; name: string; passed: number; at: number };
export type Race = {
  host: number;
  number: number;
  course: number;
  kind: number;
  /** When it starts, on the shared clock. */
  go: number;
  mine: Racer;
  others: Map<number, Racer>;
};

/** First number of each piece of news. Then come the host and the number of the race. */
const START = 1,
  JOIN = 2,
  GATE = 3,
  QUIT = 4;
/** Milliseconds before GO when the last one can join, and the longest wait anybody may ask for. */
const LAST = 1200,
  LONGEST = 60_000,
  /** Nobody needs longer than this. */
  HOUR = 3.6e6;

const whole = (n: number, from: number, to: number) => Number.isInteger(n) && n >= from && n <= to;
/** The last gate of a course is its finish. */
export const last = (race: Race) => courses[race.course].gates.length - 1;
export const done = (race: Race, racer: Racer) => racer.passed >= last(race);

export function createRules(shared: Shared) {
  let now: Race | undefined,
    count = 0;
  /** Races of others, by who started them. Each has at most one. */
  const heard = new Map<number, Race>();
  const nameOf = (id: number) => shared.others().find((other) => other.id === id)?.name ?? "Somebody";
  const racer = (id: number, name = nameOf(id)): Racer => ({ id, name, passed: 0, at: 0 });
  const find = (host: number, number: number) => [heard.get(host), now].find((race) => race?.host === host && race.number === number);

  shared.hear("race", (from, data, clock) => {
    const [word, host, number, a, b, c] = data;
    if (!whole(word, START, QUIT) || !whole(host, 1, 1e9) || !whole(number, 1, 1e9)) return;
    if (word === START) {
      if (from !== host || !courses[a] || !allowed(courses[a], b) || !(c < clock + LONGEST)) return;
      const known = find(host, number);
      if (known) known.go = known.go > clock ? c : known.go;
      else if (c > clock) heard.set(host, { host, number, course: a, kind: b, go: c, mine: racer(shared.me, "You"), others: new Map([[host, racer(host)]]) });
      return;
    }
    const race = find(host, number);
    if (!race) return;
    if (word === QUIT) return void race.others.delete(from);
    const who = race.others.get(from) ?? racer(from);
    if (word === JOIN) race.others.set(from, who);
    else if (whole(a, who.passed + 1, last(race)) && b >= who.at && b < HOUR) race.others.set(from, Object.assign(who, { passed: a, at: b }));
  });
  shared.left((id) => {
    if (heard.get(id) !== now) heard.delete(id);
    // A time that stands stays on the board.
    for (const race of new Set([...heard.values(), now])) {
      const gone = race?.others.get(id);
      if (gone && !done(race!, gone)) race!.others.delete(id);
    }
  });
  const tell = (word: number, ...more: number[]) => now && shared.tell("race", [word, now.host, now.number, ...more], word !== GATE || done(now, now.mine));

  function quit() {
    if (!now) return;
    if (!done(now, now.mine)) tell(QUIT);
    now = undefined;
  }
  return {
    get now() { return now; },
    /** The next race of somebody else that can still be joined. */
    get offer() {
      let best: Race | undefined;
      for (const race of heard.values()) if (race !== now && race.go - shared.clock() > LAST && race.others.size && (!best || race.go < best.go)) best = race;
      return best;
    },
    start(course: number, kind: number, wait: number) {
      quit();
      // The clock keeps the numbers apart when a page is loaded again.
      count = Math.max(count + 1, Math.floor(shared.clock() / 1000) % 1e9);
      now = { host: shared.me, number: count, course, kind, go: Math.round(shared.clock() + wait), mine: racer(shared.me, "You"), others: new Map() };
      tell(START, course, kind, now.go);
      return now;
    },
    join(race: Race) {
      quit();
      now = race;
      Object.assign(race.mine, { passed: 0, at: 0 });
      tell(JOIN);
      return race;
    },
    /** Start sooner, for whoever started it. */
    hurry(wait: number) {
      if (!now || now.host !== shared.me || now.go - shared.clock() <= wait) return;
      now.go = Math.round(shared.clock() + wait);
      tell(START, now.course, now.kind, now.go);
    },
    /** The player went through the next gate, `at` milliseconds after GO. */
    pass(at: number) {
      if (!now || done(now, now.mine)) return;
      now.mine.passed++;
      now.mine.at = Math.max(now.mine.at, Math.round(at));
      tell(GATE, now.mine.passed, now.mine.at);
    },
    quit,
    /** Everyone in the race, first place first. `me` is where the player is, for those between the same two gates. */
    order(me: { x: number; z: number }): Racer[] {
      if (!now) return [];
      const race = now,
        { gates } = courses[race.course];
      const places = new Map(shared.others().map((other) => [other.id, other]));
      const togo = (r: Racer) => {
        const gate = gates[r.passed + 1],
          at = r === race.mine ? me : places.get(r.id);
        return gate && at ? Math.hypot(gate.x - at.x, gate.z - at.z) : 0;
      };
      return [race.mine, ...race.others.values()].sort((a, b) => b.passed - a.passed || (done(race, a) ? a.at - b.at : togo(a) - togo(b)));
    },
  };
}
export type Rules = ReturnType<typeof createRules>;
