import type { News, Player, Shared } from "./shared.ts";
import type { Game } from "./wire.ts";

/** A room in one process, for tests of what people play together. News arrives when `pass` moves the clock on. */
export function testRoom(delay = 50) {
  const room = { time: 1.8e12 };
  type Seat = { shared: Shared; at: Player; news: Map<Game, News[]>; gone: ((id: number) => void)[]; kept: Map<Game, readonly number[]> };
  const seats = new Map<number, Seat>();
  const post: { due: number; to: number; from: number; game: Game; data: readonly number[] }[] = [];
  let next = 0;

  function join(name = "Player " + (next + 1)) {
    const id = ++next;
    const seat: Seat = {
      at: { id, name, x: 0, y: 0, z: 0 },
      news: new Map(),
      gone: [],
      kept: new Map(),
      shared: {
        me: id,
        clock: () => room.time,
        others: () => [...seats.values()].map(({ at }) => at).filter((other) => other.id !== id),
        tell(game, data, keep) {
          if (keep) data.length ? seat.kept.set(game, data) : seat.kept.delete(game);
          for (const to of seats.keys()) if (to !== id) post.push({ due: room.time + delay, to, from: id, game, data: [...data] });
        },
        hear: (game, news) => void seat.news.set(game, [...(seat.news.get(game) ?? []), news]),
        left: (gone) => void seat.gone.push(gone),
      },
    };
    for (const [from, { kept }] of seats) for (const [game, data] of kept) post.push({ due: room.time + delay, to: id, from, game, data });
    seats.set(id, seat);
    return Object.assign(seat.shared, {
      stand: (x: number, y: number, z: number) => void (seat.at = { ...seat.at, x, y, z }),
      leave() {
        seats.delete(id);
        for (const { gone } of seats.values()) for (const tell of gone) tell(id);
      },
    });
  }

  function pass(ms: number) {
    const end = room.time + ms;
    for (;;) {
      post.sort((a, b) => a.due - b.due);
      if (!post.length || post[0].due > end) break;
      const { due, to, from, game, data } = post.shift()!;
      room.time = Math.max(room.time, due);
      for (const news of seats.get(to)?.news.get(game) ?? []) news(from, data, room.time);
    }
    room.time = end;
  }
  return { join, pass, get clock() { return room.time; } };
}
