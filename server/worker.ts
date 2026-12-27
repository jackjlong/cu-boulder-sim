import { DurableObject } from "cloudflare:workers";
import { BEAT, ROOM } from "../src/together/wire.ts";
import { createRoom, type Line } from "./room.ts";

// The Cloudflare side. The game itself is served as plain files and never wakes this code. Only `/together` does:
// a socket joins a room, and a plain request says how many people are on campus.

type Env = { ROOMS: DurableObjectNamespace<Room>; LOBBY: DurableObjectNamespace<Lobby>; JOINS: RateLimit };

/** Rooms report at least this often, and are forgotten after three times as long. */
const REPORT = 30_000;
/** Most open rooms at once, so that a flood has an end. */
const MOST = 400;
/** No letters or digits that look alike. */
const letters = "abcdefghjkmnpqrstuvwxyz23456789";
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letters[n % letters.length]).join("");
const lobbyOf = (env: Env) => env.LOBBY.get(env.LOBBY.idFromName("lobby"));

/** Knows how full every room is, and seats newcomers where most people already are. */
export class Lobby extends DurableObject<Env> {
  sql = this.ctx.storage.sql;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql.exec("CREATE TABLE IF NOT EXISTS rooms (code TEXT, open INTEGER, people INTEGER, at INTEGER, PRIMARY KEY (code, open))");
  }
  report(code: string, open: boolean, people: number) {
    if (people) this.sql.exec("INSERT OR REPLACE INTO rooms VALUES (?, ?, ?, ?)", code, Number(open), people, Date.now());
    else this.sql.exec("DELETE FROM rooms WHERE code = ? AND open = ?", code, Number(open));
  }
  /** The fullest open room with a free place, or a new one. The place is held by counting it at once. */
  seat() {
    const now = Date.now();
    this.sql.exec("DELETE FROM rooms WHERE at < ?", now - 3 * REPORT);
    const [best] = this.sql.exec<{ code: string }>("SELECT code FROM rooms WHERE open = 1 AND people < ? ORDER BY people DESC LIMIT 1", ROOM);
    if (best) {
      this.sql.exec("UPDATE rooms SET people = people + 1 WHERE code = ? AND open = 1", best.code);
      return best.code;
    }
    const { rooms } = this.sql.exec<{ rooms: number }>("SELECT COUNT(*) AS rooms FROM rooms WHERE open = 1").one();
    if (rooms >= MOST) return null;
    const code = newCode();
    this.report(code, true, 1);
    return code;
  }
  people() {
    return this.sql.exec<{ people: number }>("SELECT COALESCE(SUM(people), 0) AS people FROM rooms WHERE at > ?", Date.now() - 3 * REPORT).one().people;
  }
}

/** One room of players. It lives as long as somebody is connected and keeps nothing afterwards. */
export class Room extends DurableObject<Env> {
  room?: ReturnType<typeof createRoom>;
  timer?: ReturnType<typeof setInterval>;
  told = { people: 0, at: 0 };

  override async fetch(request: Request) {
    const url = new URL(request.url),
      code = url.searchParams.get("room")!,
      open = url.searchParams.has("open");
    const room = (this.room ??= createRoom(code, open));
    if (open && room.lines >= ROOM) {
      await lobbyOf(this.env).report(code, open, ROOM);
      return new Response("Full", { status: 409 });
    }
    const [page, line] = Object.values(new WebSocketPair());
    line.accept();
    line.binaryType = "arraybuffer";
    const end: Line = line;
    room.enter(end);
    line.addEventListener("message", ({ data }) => room.hear(end, data as string | ArrayBuffer));
    for (const over of ["close", "error"] as const)
      line.addEventListener(over, () => {
        room.leave(end);
        try {
          line.close();
        } catch {
          // Closed already.
        }
      });
    this.timer ??= setInterval(() => this.beat(code, open), BEAT);
    return new Response(null, { status: 101, webSocket: page });
  }

  beat(code: string, open: boolean) {
    const room = this.room!,
      now = Date.now();
    room.beat();
    if (room.people !== this.told.people || now - this.told.at > REPORT) {
      this.told = { people: room.people, at: now };
      // A lost report is made good by the next one.
      this.ctx.waitUntil(lobbyOf(this.env).report(code, open, room.people).catch(() => {}));
    }
    if (room.lines) return;
    clearInterval(this.timer!);
    this.timer = this.room = undefined;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/together") return new Response("Not found", { status: 404 });
    if (request.headers.get("upgrade") !== "websocket") {
      const people = await lobbyOf(env).people();
      return Response.json({ people }, { headers: { "cache-control": "public, max-age=10" } });
    }
    // Only this site's own pages may join. A copy of the game on this computer may join a server on this computer.
    const from = URL.parse(request.headers.get("origin") ?? "")?.hostname,
      here = (name?: string) => name === "127.0.0.1" || name === "localhost";
    if (from !== url.hostname && !(here(from) && here(url.hostname))) return new Response("Join from the game's own page", { status: 403 });
    const { success } = await env.JOINS.limit({ key: request.headers.get("cf-connecting-ip") ?? "" });
    if (!success) return new Response("Too many joins", { status: 429 });

    const wanted = url.searchParams.get("room");
    if (wanted !== null && !/^[a-z2-9]{6}$/.test(wanted)) return new Response("No such room", { status: 400 });
    // Open and invited rooms never share a name, so a link cannot lead into a room of strangers with typed names.
    const join = (code: string, open: boolean) => env.ROOMS.get(env.ROOMS.idFromName((open ? "open " : "invited ") + code)).fetch(new Request(`${url.origin}/together?room=${code}${open ? "&open" : ""}`, request));
    if (wanted) return join(wanted, false);
    // Others may take the last place first. Then the room says it is full, and the lobby picks another.
    for (let tries = 0; tries < 5; tries++) {
      const code = await lobbyOf(env).seat();
      const answer = code && (await join(code, true));
      if (answer && answer.status !== 409) return answer;
    }
    return new Response("Campus is full", { status: 503 });
  },
} satisfies ExportedHandler<Env>;
