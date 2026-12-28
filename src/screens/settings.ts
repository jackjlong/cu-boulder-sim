import { store } from "./store.ts";

// The player's own settings. They apply at once and the browser remembers them.

export const defaults = {
  /** Turning speed of the mouse, where 1 is the standard. */
  mouse: 1,
  invert: false,
  /** Look around without holding the button. */
  capture: false,
  /** Height of the view in degrees. */
  view: 52,
  volume: 0.5,
  /** Where the sun stands. */
  hour: "golden" as "midday" | "afternoon" | "evening" | "golden" | "night",
  /** How many dots the picture has. `fit` lets the game find out what this computer draws smoothly. */
  picture: "fit" as "fit" | "sharp" | "smooth",
  motion: "system" as "system" | "less" | "full",
  /** Minimap, place name and the name of the building ahead. */
  labels: true,
  tips: true,
  /** Meet the other players who are on campus. */
  together: true,
  /** Whose typed messages to show. */
  chat: "everyone" as "everyone" | "off",
};
export type Settings = typeof defaults;

export const limits = { mouse: [0.3, 2.5], view: [44, 72], volume: [0, 1] } as const;

/** Take only values that make sense from what was saved. */
export function tidy(saved: unknown): Settings {
  const out: Settings = { ...defaults };
  if (!saved || typeof saved !== "object") return out;
  const from = saved as Record<string, unknown>;
  for (const key of ["mouse", "view", "volume"] as const) {
    const value = from[key];
    if (typeof value === "number" && Number.isFinite(value)) out[key] = Math.min(limits[key][1], Math.max(limits[key][0], value));
  }
  for (const key of ["invert", "capture", "labels", "tips", "together"] as const) if (typeof from[key] === "boolean") out[key] = from[key];
  if (from.hour === "midday" || from.hour === "afternoon" || from.hour === "evening" || from.hour === "golden" || from.hour === "night") out.hour = from.hour;
  if (from.picture === "sharp" || from.picture === "smooth") out.picture = from.picture;
  if (from.chat === "off") out.chat = "off";
  if (from.motion === "less" || from.motion === "full") out.motion = from.motion;
  return out;
}

export const settings: Settings = tidy(store.get("settings"));

const heard = new Set<(key: keyof Settings) => void>();
export const onSetting = (tell: (key: keyof Settings) => void) => void heard.add(tell);
export function change<K extends keyof Settings>(key: K, value: Settings[K]) {
  if (settings[key] === value) return;
  settings[key] = value;
  store.set("settings", settings);
  for (const tell of heard) tell(key);
}

const held: Settings["hour"][] = [];
/** The hour to draw: that of the place the player is in, or else their own. */
export const hourNow = () => held.at(-1) ?? settings.hour;
/** A place can keep an hour of its own while somebody is there, such as night at a party. Call what it returns when they leave. */
export function holdHour(hour: Settings["hour"]) {
  let on = true;
  held.push(hour);
  for (const tell of heard) tell("hour");
  return () => {
    if (!on) return;
    on = false;
    held.splice(held.lastIndexOf(hour), 1);
    for (const tell of heard) tell("hour");
  };
}

const system = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
/** Whether to keep motion down. It follows the computer until the player chooses. Read it like a media query. */
export const reducedMotion = {
  get matches() {
    return settings.motion === "system" ? !!system?.matches : settings.motion === "less";
  },
};

if (typeof document !== "undefined") {
  // The style sheet reads the same answer.
  const mark = () => (document.documentElement.dataset.motion = reducedMotion.matches ? "less" : "full");
  mark();
  system?.addEventListener("change", mark);
  onSetting((key) => key === "motion" && mark());
}
