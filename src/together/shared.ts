import type { Game } from "./wire.ts";

// What a game needs to be played together: a clock that everyone in the room shares, who is here, and a way to tell the
// others something. `together` gives the real one. `alone()` is the same thing with nobody else in it, so a race, a hoop
// or a party also works without a server. Send what starts something and when, such as a shot, and let every computer work
// out the rest. Where people are is sent already.

/** Somebody else in the room, and where they were last drawn. */
export type Player = { readonly id: number; readonly name: string; readonly x: number; readonly y: number; readonly z: number };
/** `clock` is when the news reached the server. Check `data` before using it, because it comes from another computer. */
export type News = (from: number, data: readonly number[], clock: number) => void;

export type Shared = {
  /** This player's own number in the room, 0 while there is no room. It can change when a broken line comes back. */
  readonly me: number;
  /** Milliseconds since 1970, the same for everyone to within about a tenth of a second. It never runs backwards. */
  clock(): number;
  others(): readonly Player[];
  /** Tells everyone else, not this player. At most 16 numbers, and about ten times a second. With `keep`, people who arrive
      later hear it too, until the next kept one of this game or until this player leaves. Empty `data` forgets it again. */
  tell(game: Game, data: readonly number[], keep?: boolean): void;
  hear(game: Game, news: News): void;
  /** Called for each person who leaves, and for everyone when the line drops. */
  left(gone: (id: number) => void): void;
};

export function alone(): Shared {
  return { me: 0, clock: () => performance.timeOrigin + performance.now(), others: () => [], tell() {}, hear() {}, left() {} };
}
