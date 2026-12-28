import { alone, type News, type Player, type Shared } from "./shared.ts";
import type { FromServer, Game, ToServer } from "./wire.ts";

// `Shared` for a room on the server. What games keep for people who arrive later is said again after a dropped line, because
// the server forgets it together with the player.

export type SharingOptions = {
  me(): number;
  /** The server's clock in milliseconds, or nothing before the first room. */
  clock(): number | undefined;
  people(): Iterable<Player & { track?: unknown }>;
  tell(message: ToServer): boolean;
};

export function createSharing({ me, clock, people, tell }: SharingOptions) {
  const own = alone().clock,
    hearing = new Map<Game, Set<News>>(),
    leaving = new Set<(id: number) => void>(),
    kept = new Map<Game, number[]>();
  let last = 0,
    served = false;
  const shared: Shared = {
    get me() {
      return me();
    },
    clock() {
      const time = clock();
      // This computer's own clock can be minutes off, so the first room may set it back. After that it only goes on.
      if (time !== undefined && !served) {
        served = true;
        last = 0;
      }
      return (last = Math.max(last, time ?? own()));
    },
    others: () => [...people()].filter(({ track }) => track),
    tell(game, data, keep = false) {
      if (keep && data.length) kept.set(game, [...data]);
      else if (keep) kept.delete(game);
      if (me()) tell(keep ? { type: "game", game, data: [...data], keep } : { type: "game", game, data: [...data] });
    },
    hear(game, news) {
      hearing.set(game, (hearing.get(game) ?? new Set()).add(news));
    },
    left: (gone) => void leaving.add(gone),
  };
  return {
    shared,
    /** A new room, or the same one again. */
    welcome() {
      for (const [game, data] of kept) tell({ type: "game", game, data, keep: true });
    },
    news({ id, game, data, clock }: Extract<FromServer, { type: "game" }>) {
      for (const news of hearing.get(game) ?? []) news(id, data, clock);
    },
    left(ids: Iterable<number>) {
      for (const id of ids) for (const gone of leaving) gone(id);
    },
  };
}
