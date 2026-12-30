// What players tell one another. The game and the server in `server/` both read this file, so neither can drift from the other.
// It uses no page and no scene. Nothing that arrives is trusted: every message is rebuilt here from the parts that are allowed.

/** Goes up when an older page could no longer follow. The server turns older pages away, and they play alone. */
export const VERSION = 1;
/** Most people in one room. */
export const ROOM = 24;
/** Milliseconds between two reports of where somebody is. */
export const BEAT = 100;
export const NAME_LENGTH = 24;

/** How somebody gets about. New ones go at the end, because only their place in the list is sent. */
export const modes = ["foot", "skateboard", "board", "scooter", "bus", "bike", "jetpack"] as const;
export type Mode = (typeof modes)[number];

/** What somebody keeps doing for a while: the three dances of the Quad social, and the skateboard tricks. */
export const doings = ["nothing", "bounce", "step", "party", "ollie", "kickflip", "heelflip", "shove", "tre", "manual"] as const;
export type Doing = (typeof doings)[number];

/** What somebody does once. `dap` needs a partner. */
export const acts = ["wave", "cheer", "dap"] as const;
export type Act = (typeof acts)[number];

/** Quick things to say with one key. */
export const phrases = ["Hey!", "Over here!", "Follow me", "Wait up", "Want to race?", "Let's dance", "Nice one!", "Sko Buffs!"] as const;

/** Most characters in one typed message. `server/words.ts` decides what may be in it. */
export const CHAT_LENGTH = 160;
/** Why the server did not pass a typed message on: a blocked word, a link, a phone number, too many at once, or the same again. */
export type Refusal = "words" | "link" | "number" | "fast" | "again";

/** What people play together. The server passes the news of these games on without knowing the games. New ones go at the end. */
export const games = ["race", "hoop", "party", "trick"] as const;
export type Game = (typeof games)[number];
/** Most numbers in one piece of news. What they mean is up to the game. */
export const NEWS_LENGTH = 16;

/** One person at one instant. Lengths are metres, angles are radians and the axes are those of the game. */
export type Moment = {
  x: number;
  /** Height of the feet, or of what the feet stand on. */
  y: number;
  z: number;
  /** The way the person or their ride faces, 0 north. */
  yaw: number;
  /** Metres a second along `yaw`. Below zero is backwards. */
  speed: number;
  /** Nose up, and tilt into a turn. */
  pitch: number;
  lean: number;
  /** The front wheel or handlebar. */
  steer: number;
  /** 1 is full thrust and -1 is full brakes. */
  power: number;
  /** Height of the feet over the ground in a jump. */
  jump: number;
  mode: Mode;
  doing: Doing;
};

/** What somebody looks like: the choices in `src/people/style.ts`, in the order that file lists them. */
export type Style = number[];
export const STYLE_LENGTH = 16;

export type Person = { id: number; name: string; style: Style };

export type ToServer =
  | { type: "hello"; version: number; name: string; alias: number; style: Style }
  | { type: "style"; style: Style }
  | { type: "act"; act: Act; to?: number }
  | { type: "say"; phrase: number }
  | { type: "chat"; text: string }
  | { type: "report"; id: number }
  /** `keep` also tells people who arrive later, until the next kept one of this game. Empty `data` forgets it again. */
  | { type: "game"; game: Game; data: number[]; keep?: true };

export type FromServer =
  /** `clock` is the server's time in milliseconds. `open` rooms take anybody and give everyone a made-up name. */
  | { type: "welcome"; id: number; room: string; open: boolean; clock: number; people: Person[] }
  | { type: "join"; person: Person }
  | { type: "leave"; id: number }
  | { type: "style"; id: number; style: Style }
  | { type: "act"; id: number; act: Act; to?: number }
  | { type: "say"; id: number; phrase: number }
  | { type: "chat"; id: number; text: string }
  /** Only to the one who wrote it. */
  | { type: "refused"; why: Refusal }
  | { type: "game"; id: number; game: Game; data: number[]; clock: number }
  /** `reported` means that several people here asked for it. */
  | { type: "closed"; why: "full" | "old" | "reported" };

// Places are sent as bytes, because they are nearly all of the traffic.
export const MOMENT_BYTES = 23;
const ENTRY_BYTES = MOMENT_BYTES + 2;
/** Nobody can be further from the middle of campus than this. */
const EDGE = 6000;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

function writeMoment(view: DataView, at: number, m: Moment) {
  view.setFloat32(at, m.x);
  view.setFloat32(at + 4, m.y);
  view.setFloat32(at + 8, m.z);
  view.setInt16(at + 12, Math.round(wrap(m.yaw) * 10000));
  view.setInt16(at + 14, Math.round(clamp(m.speed, -300, 300) * 100));
  for (const [i, value] of [m.pitch, m.lean, m.steer, m.power].entries()) view.setInt8(at + 16 + i, Math.round(clamp(value * 80, -127, 127)));
  view.setUint8(at + 20, Math.round(clamp(m.jump * 50, 0, 255)));
  view.setUint8(at + 21, modes.indexOf(m.mode));
  view.setUint8(at + 22, doings.indexOf(m.doing));
}

function readMoment(view: DataView, at: number): Moment | null {
  const [x, y, z] = [0, 4, 8].map((step) => view.getFloat32(at + step));
  const mode = modes[view.getUint8(at + 21)],
    doing = doings[view.getUint8(at + 22)];
  // The comparison is also false for something that is not a number.
  if (![x, y, z].every((value) => Math.abs(value) < EDGE) || !mode || !doing) return null;
  const [pitch, lean, steer, power] = [16, 17, 18, 19].map((step) => view.getInt8(at + step) / 80);
  return { x, y, z, yaw: view.getInt16(at + 12) / 10000, speed: view.getInt16(at + 14) / 100, pitch, lean, steer, power, jump: view.getUint8(at + 20) / 50, mode, doing };
}

/** One player's own place, for the server. */
export function packMoment(moment: Moment) {
  const bytes = new ArrayBuffer(MOMENT_BYTES);
  writeMoment(new DataView(bytes), 0, moment);
  return bytes;
}

/** Null when it is not a place somebody could be. */
export const unpackMoment = (bytes: ArrayBuffer) => (bytes.byteLength === MOMENT_BYTES ? readMoment(new DataView(bytes), 0) : null);

/** Where everyone who moved is now, with the server's time in milliseconds. */
export function packPlaces(clock: number, places: Iterable<readonly [id: number, moment: Moment]>) {
  const list = [...places];
  const bytes = new ArrayBuffer(8 + list.length * ENTRY_BYTES),
    view = new DataView(bytes);
  view.setFloat64(0, clock);
  for (const [i, [id, moment]] of list.entries()) {
    view.setUint16(8 + i * ENTRY_BYTES, id);
    writeMoment(view, 10 + i * ENTRY_BYTES, moment);
  }
  return bytes;
}

export function unpackPlaces(bytes: ArrayBuffer): { clock: number; places: [id: number, moment: Moment][] } | null {
  if (bytes.byteLength < 8 || (bytes.byteLength - 8) % ENTRY_BYTES) return null;
  const view = new DataView(bytes),
    places: [number, Moment][] = [];
  for (let at = 8; at < bytes.byteLength; at += ENTRY_BYTES) {
    const moment = readMoment(view, at + 2);
    if (moment) places.push([view.getUint16(at), moment]);
  }
  return { clock: view.getFloat64(0), places };
}

const whole = (value: unknown, below: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value < below;

/** A list of small choices. One that this page does not know is left at the first choice when it is drawn. */
function tidyStyle(value: unknown): Style | null {
  return Array.isArray(value) && value.length === STYLE_LENGTH && value.every((choice) => whole(choice, 64)) ? [...value] : null;
}

/** Letters of any language, digits and a little punctuation, with single spaces. */
export function tidyName(value: unknown) {
  if (typeof value !== "string") return "";
  const plain = value.slice(0, 200).normalize("NFKC").replace(/[^\p{L}\p{N}\p{M} .'_-]/gu, "").replace(/\s+/g, " ").trim();
  // Cut by whole characters, and never leave more than two marks piled on a letter.
  return [...plain.replace(/(\p{M}{2})\p{M}+/gu, "$1")].slice(0, NAME_LENGTH).join("").trim();
}

/** One line of plain text, with nothing in it that is invisible or turns the writing around. Null when nothing is left. */
export function tidyChat(value: unknown) {
  if (typeof value !== "string") return null;
  const plain = value.slice(0, 900).normalize("NFC").replace(/\p{Cf}/gu, "").replace(/[\s\p{Z}]+/gu, " ").replace(/\p{C}/gu, "").replace(/(\p{M}{2})\p{M}+/gu, "$1");
  return [...plain.trim()].slice(0, CHAT_LENGTH).join("").trim() || null;
}

const first = ["Golden", "Silver", "Sunny", "Snowy", "Windy", "Dusty", "Lucky", "Speedy", "Mellow", "Bold", "Bright", "Quiet", "Alpine", "Foothill", "Sandstone", "Evergreen"] as const;
const second = ["Buffalo", "Magpie", "Marmot", "Elk", "Falcon", "Trout", "Fox", "Chickadee", "Pika", "Moose", "Heron", "Bobcat", "Aspen", "Juniper", "Columbine", "Ponderosa"] as const;
export const ALIASES = first.length * second.length * 90;
/** A made-up name. The same number always gives the same one. */
export function madeUpName(alias: number) {
  const n = whole(alias, ALIASES) ? alias : 0;
  return `${first[n % first.length]} ${second[Math.floor(n / first.length) % second.length]} ${10 + Math.floor(n / (first.length * second.length))}`;
}

/** What a page may tell the server, or null. The answer holds only what is listed here. */
export function readToServer(text: string): ToServer | null {
  if (text.length > 1000) return null;
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(text);
  } catch {
    return null;
  }
  if (!m || typeof m !== "object") return null;
  if (m.type === "hello" || m.type === "style") {
    const style = tidyStyle(m.style);
    if (!style) return null;
    if (m.type === "style") return { type: "style", style };
    return whole(m.version, 1e6) && whole(m.alias, ALIASES) ? { type: "hello", version: m.version, name: tidyName(m.name), alias: m.alias, style } : null;
  }
  if (m.type === "act") {
    const act = acts.find((known) => known === m.act);
    if (!act || (act === "dap" ? !whole(m.to, 65536) : m.to !== undefined)) return null;
    return act === "dap" ? { type: "act", act, to: m.to as number } : { type: "act", act };
  }
  if (m.type === "say" && whole(m.phrase, phrases.length)) return { type: "say", phrase: m.phrase };
  if (m.type === "report" && whole(m.id, 65536)) return { type: "report", id: m.id };
  if (m.type === "chat") {
    const line = tidyChat(m.text);
    return line ? { type: "chat", text: line } : null;
  }
  if (m.type === "game") {
    const game = games.find((known) => known === m.game),
      { data } = m;
    if (!game || !Array.isArray(data) || data.length > NEWS_LENGTH || !data.every((n) => typeof n === "number" && Math.abs(n) < 1e14)) return null;
    return m.keep === true ? { type: "game", game, data, keep: true } : { type: "game", game, data };
  }
  return null;
}
