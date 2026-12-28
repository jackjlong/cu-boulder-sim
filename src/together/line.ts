import type { FromServer, ToServer } from "./wire.ts";

// The connection. It comes back by itself, and whatever goes wrong the game plays on.

/** Seconds before each new try. The last one repeats. */
const WAITS = [1, 2, 5, 10, 30];
/** Seconds for a welcome to arrive, for a connection to count as good, and without a word from people who are here. */
const PATIENCE = 12,
  GOOD = 10,
  DEAD = 60;

type Socket = Pick<WebSocket, "send" | "close" | "readyState"> & { binaryType: string; onopen: unknown; onmessage: unknown; onclose: unknown };
type Welcome = Extract<FromServer, { type: "welcome" }>;
export type Why = "lost" | "old" | "full" | "reported";

export type LineOptions = {
  address: URL;
  hello(): Extract<ToServer, { type: "hello" }>;
  welcome(message: Welcome): void;
  news(message: FromServer): void;
  places(bytes: ArrayBuffer): void;
  /** The room is gone. `lost` is tried again. A page that is `old` or was `reported` by several people stays alone, and one that finds its room `full` goes to an open one. */
  gone(why: Why, wasHere: boolean): void;
  open?: (address: URL) => Socket;
  /** False while there is no point in trying: nobody looks at the page, or the computer is offline. */
  able?: () => boolean;
  now?: () => number;
};

export function createLine({ address, hello, welcome, news, places, gone, open = (url) => new WebSocket(url), able = () => true, now = () => performance.now() }: LineOptions) {
  /** The invited room, null for any open one, and undefined to stay alone. */
  let wanted: string | null | undefined;
  let socket: Socket | undefined,
    here: Welcome | undefined;
  let tries = 0,
    due = 0,
    since = 0,
    heard = 0;

  /** Let go of the connection without a word. */
  function drop() {
    const old = socket;
    socket = here = undefined;
    if (!old) return;
    old.onmessage = old.onclose = null;
    const close = () => {
      try {
        old.close();
      } catch {
        // Closed already.
      }
    };
    // The browser complains about a connection that is closed before it has opened.
    if (old.readyState === 0) old.onopen = close;
    else close();
  }
  function over(code: number) {
    const was = !!here;
    if (was && now() - since > GOOD * 1000) tries = 0;
    drop();
    due = now() + WAITS[Math.min(tries++, WAITS.length - 1)] * 1000;
    if (code === 4002) due = now() + 30_000;
    if (code === 4000 || code === 4004) wanted = undefined;
    const full = code === 4001 && !!wanted;
    if (full) wanted = null;
    gone(code === 4000 ? "old" : code === 4004 ? "reported" : full ? "full" : "lost", was);
  }
  function call() {
    const url = new URL(address);
    if (wanted) url.searchParams.set("room", wanted);
    let mine: Socket;
    try {
      mine = open(url);
    } catch {
      return over(0);
    }
    socket = mine;
    since = heard = now();
    mine.binaryType = "arraybuffer";
    mine.onopen = () => tell(hello());
    mine.onclose = ({ code }: { code: number }) => over(code);
    mine.onmessage = ({ data }: { data: unknown }) => {
      heard = now();
      if (data instanceof ArrayBuffer) return here && places(data);
      let message: FromServer;
      try {
        message = JSON.parse(String(data));
      } catch {
        return;
      }
      if (message.type === "welcome") {
        here = message;
        since = heard;
        welcome(message);
      } else if (here) news(message);
    };
  }
  function post(data: string | ArrayBuffer) {
    if (socket?.readyState !== 1) return false;
    try {
      socket.send(data);
      return true;
    } catch {
      return false;
    }
  }
  function tell(message: ToServer) {
    return post(JSON.stringify(message));
  }

  return {
    get here() {
      return here;
    },
    get wanted() {
      return wanted;
    },
    join(room: string | null) {
      if (wanted === room) return;
      drop();
      wanted = room;
      tries = due = 0;
    },
    leave() {
      drop();
      wanted = undefined;
    },
    tell,
    send: (place: ArrayBuffer) => !!here && post(place),
    /** Call often. `company` is whether others are in the room. */
    tick(company = false) {
      const time = now();
      if (socket) {
        if (here ? company && time - heard > DEAD * 1000 : time - since > PATIENCE * 1000) over(0);
      } else if (wanted !== undefined && time >= due && able()) call();
    },
    /** Try at once: the page is seen again, or the computer is back online. */
    hurry() {
      if (socket || wanted === undefined) return;
      tries = due = 0;
    },
  };
}
export type Line = ReturnType<typeof createLine>;
