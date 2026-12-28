import { madeUpName, packPlaces, type FromServer, type Game, type Moment, type Person, readToServer, ROOM, unpackMoment, VERSION } from "../src/together/wire.ts";
import { judge } from "./words.ts";

// One room of players. It knows nothing about Cloudflare, so the tests can fill one without a network.

/** The server's end of one player's connection. */
export type Line = { send(data: string | ArrayBuffer): void; close(code: number, why: string): void };

/** Milliseconds without a word before somebody counts as gone, and before a new connection must have said hello. */
const SILENT = 45_000,
  SPEECHLESS = 10_000;
/** After this many messages beyond what is allowed, the connection is closed. */
const FLOOD = 300;
/** Two people must stand this close to dap. */
const REACH = 4;
/** The same words again within this time are not passed on. */
const AGAIN = 10_000;
/** So many reports by different people take somebody out of the room. In a small room everyone else has to agree, and one
    person alone is never enough. Only people who have been here for a while count, and each can report only a few. */
const ENOUGH = 3,
  SETTLED = 30_000,
  REPORTS = 4;

type Kept = Map<Game, Extract<FromServer, { type: "game" }>>;
type Seat = Person & { line: Line; since: number; at?: Moment; moved: boolean; kept: Kept; reported: Set<number>; said: { text: string; at: number } };
type Guest = { since: number; heard: number; place: () => boolean; word: () => boolean; line: () => boolean; news: () => boolean; dropped: number; seat?: Seat };

/** Lets `most` through at once and `rate` a second from then on. */
function meter(rate: number, most: number, now: () => number) {
  let left = most,
    counted = now();
  return () => {
    const time = now();
    left = Math.min(most, left + ((time - counted) / 1000) * rate);
    counted = time;
    if (left < 1) return false;
    left--;
    return true;
  };
}

export function createRoom(code: string, open: boolean, now: () => number = Date.now) {
  const guests = new Map<Line, Guest>();
  const seats = new Map<number, Seat>();
  let next = 1;

  function send(message: FromServer | ArrayBuffer, ...lines: Line[]) {
    const data = message instanceof ArrayBuffer ? message : JSON.stringify(message);
    for (const line of lines)
      try {
        line.send(data);
      } catch {
        // The connection is already gone. Its own closing takes the seat away.
      }
  }
  const tell = (message: FromServer | ArrayBuffer, except?: Line) => send(message, ...[...seats.values()].map(({ line }) => line).filter((line) => line !== except));

  function leave(line: Line) {
    const seat = guests.get(line)?.seat;
    guests.delete(line);
    if (!seat) return;
    seats.delete(seat.id);
    tell({ type: "leave", id: seat.id });
  }
  function drop(line: Line, code: number, why: string) {
    leave(line);
    try {
      line.close(code, why);
    } catch {
      // Closed already.
    }
  }

  function hello(line: Line, guest: Guest, message: { version: number; name: string; alias: number; style: number[] }) {
    if (message.version !== VERSION) {
      send({ type: "closed", why: "old" }, line);
      return drop(line, 4000, "old");
    }
    if (seats.size >= ROOM) {
      send({ type: "closed", why: "full" }, line);
      return drop(line, 4001, "full");
    }
    do next = (next % 65535) + 1;
    while (seats.has(next));
    // In an open room strangers meet, so nobody there can choose the name that others have to read.
    const typed = !open && message.name && !judge(message.name);
    const person: Person = { id: next, name: typed ? message.name : madeUpName(message.alias), style: message.style };
    const others = [...seats.values()];
    send({ type: "welcome", id: person.id, room: code, open, clock: now(), people: others.map(({ id, name, style }) => ({ id, name, style })) }, line);
    send(packPlaces(now(), others.flatMap(({ id, at }) => (at ? [[id, at] as const] : []))), line);
    for (const { kept } of others) for (const news of kept.values()) send(news, line);
    tell({ type: "join", person });
    guest.seat = { ...person, line, since: now(), moved: false, kept: new Map(), reported: new Set(), said: { text: "", at: -Infinity } };
    seats.set(person.id, guest.seat);
  }

  function chat(line: Line, { line: allowed }: Guest, seat: Seat, text: string) {
    const time = now(),
      same = text.toLowerCase() === seat.said.text && time - seat.said.at < AGAIN;
    const why = same ? "again" : !allowed() ? "fast" : judge(text);
    if (why) return send({ type: "refused", why }, line);
    seat.said = { text: text.toLowerCase(), at: time };
    tell({ type: "chat", id: seat.id, text }, line);
  }

  function report(seat: Seat, id: number) {
    const other = seats.get(id),
      time = now(),
      given = [...seats.values()].filter(({ reported }) => reported.has(seat.id)).length;
    if (!other || other === seat || time - seat.since < SETTLED || given >= REPORTS) return;
    other.reported.add(seat.id);
    // Those who have left no longer count.
    const against = [...other.reported].filter((from) => seats.has(from)).length;
    if (against < Math.min(ENOUGH, Math.max(2, seats.size - 1))) return;
    send({ type: "closed", why: "reported" }, other.line);
    drop(other.line, 4004, "reported");
  }

  return {
    get people() {
      return seats.size;
    },
    /** Connections, with those that have not said hello yet. */
    get lines() {
      return guests.size;
    },
    enter(line: Line) {
      const time = now();
      guests.set(line, { since: time, heard: time, dropped: 0, place: meter(15, 30, now), word: meter(3, 10, now), line: meter(0.7, 4, now), news: meter(12, 40, now) });
    },
    leave,
    hear(line: Line, data: string | ArrayBuffer) {
      const guest = guests.get(line);
      if (!guest) return;
      guest.heard = now();
      // The page writes `type` first, so the kind of a message shows before it is read. Written another way it only counts as a word.
      if (!(typeof data !== "string" ? guest.place() : data.startsWith('{"type":"game"') ? guest.news() : guest.word())) {
        if (++guest.dropped > FLOOD) drop(line, 4002, "too many messages");
        return;
      }
      const { seat } = guest;
      if (typeof data !== "string") {
        const at = seat && unpackMoment(data);
        if (at) Object.assign(seat, { at, moved: true });
        return;
      }
      const message = readToServer(data);
      if (!message) return;
      if (message.type === "hello") {
        if (!seat) hello(line, guest, message);
      } else if (!seat) return;
      else if (message.type === "style") {
        seat.style = message.style;
        tell({ type: "style", id: seat.id, style: seat.style }, line);
      } else if (message.type === "say") tell({ type: "say", id: seat.id, phrase: message.phrase }, line);
      else if (message.type === "chat") chat(line, guest, seat, message.text);
      else if (message.type === "report") report(seat, message.id);
      else if (message.type === "game") {
        const { game, data } = message,
          news = { type: "game", id: seat.id, game, data, clock: now() } as const;
        if (message.keep && data.length) seat.kept.set(game, news);
        else if (message.keep) seat.kept.delete(game);
        tell(news, line);
      } else if (message.to === undefined) tell({ type: "act", id: seat.id, act: message.act }, line);
      else {
        const a = seat.at,
          b = seats.get(message.to)?.at;
        if (message.to !== seat.id && a && b && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < REACH) tell({ type: "act", id: seat.id, act: message.act, to: message.to });
      }
    },
    /** Tell everyone who moved. Call every `BEAT` milliseconds while anybody is here. */
    beat() {
      const time = now();
      for (const [line, { seat, since, heard }] of guests) if (time - heard > SILENT || (!seat && time - since > SPEECHLESS)) drop(line, 4003, "silent");
      const moved = [...seats.values()].filter((seat) => seat.moved);
      if (!moved.length) return;
      tell(packPlaces(time, moved.map(({ id, at }) => [id, at!])));
      for (const seat of moved) seat.moved = false;
    },
  };
}
