import { settings } from "../screens/settings.ts";
import { CHAT_LENGTH, phrases, tidyChat, type Refusal } from "./wire.ts";

// The open chat, at the lower left. The server decides what may be said. Here it is only written, read, muted and reported.
// Everything that others wrote is put on the page as text and never as part of the page.

/** Seconds that a message stays while nobody types, and for which its Mute and Report wait. */
const STAY = 10,
  ASK = 8;
/** Messages that are kept to look back at. */
const KEPT = 40;
const why: Record<Refusal, string> = {
  words: "That message was not sent. It has words that are not allowed here",
  link: "That message was not sent. Links are not allowed here",
  number: "That message was not sent. Phone numbers are not allowed here",
  fast: "Wait a moment before the next message",
  again: "You just said that",
};

export type ChatOptions = {
  send(text: string): boolean;
  /** One of the phrases, by its digit. */
  pick(phrase: number): void;
  report(id: number): void;
  /** Somebody was muted, so what they said last goes too. */
  hush(name: string): void;
  /** The line was opened or closed. `back` is false when the player has already gone on to something else. */
  opened(): void;
  closed(back: boolean): void;
  /** Whether the line is empty, so that a digit still means a phrase. */
  empty(on: boolean): void;
};

export function createChat({ send, pick, report, hush, opened, closed, empty }: ChatOptions) {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, more: object = {}) => Object.assign(document.createElement(tag), more);
  const root = make("div", { id: "chat" }),
    log = make("div", { className: "log" }),
    input = make("input", { type: "text", maxLength: CHAT_LENGTH, placeholder: "Say something to everyone here", autocomplete: "off", spellcheck: false, hidden: true });
  log.setAttribute("role", "log");
  input.setAttribute("aria-label", "Say something to everyone here");
  input.setAttribute("enterkeyhint", "send");
  root.append(log, input);
  document.getElementById("hud")!.append(root);

  let typing = false,
    /** What was refused, to be mended. */
    draft = "",
    last: HTMLElement | undefined;
  /** By name, because a player who comes back has a new number. */
  const muted = new Set<string>();

  function open() {
    if (settings.chat === "off") return false;
    typing = true;
    root.classList.add("open");
    input.hidden = false;
    input.value = draft;
    draft = "";
    input.focus();
    input.select();
    log.scrollTop = log.scrollHeight;
    opened();
    empty(!input.value);
    return true;
  }
  function close(back = true) {
    if (!typing) return;
    typing = false;
    root.classList.remove("open");
    input.hidden = true;
    closed(back);
  }

  function add(line: HTMLElement) {
    log.append(line);
    while (log.childElementCount > KEPT) log.firstElementChild!.remove();
    log.scrollTop = log.scrollHeight;
    setTimeout(() => line.classList.add("old"), STAY * 1000);
    return line;
  }
  /** Something the game says to this player alone. */
  const note = (words: string) => add(make("p", { className: "note", textContent: words }));

  function quiet(name: string, on: boolean) {
    if (on) {
      muted.add(name);
      hush(name);
    } else muted.delete(name);
    for (const line of log.querySelectorAll<HTMLElement>("[data-name]")) if (line.dataset.name === name) line.hidden = on;
  }
  function tell(id: number, name: string) {
    report(id);
    quiet(name, true);
    note(`You reported ${name}. You will not hear from them again`);
  }
  function hear(id: number, name: string, text: string) {
    if (muted.has(name)) return;
    const line = make("p"),
      who = make("button", { type: "button", title: "Mute or report" }),
      acts = make("span", { className: "acts", hidden: true }),
      mute = make("button", { type: "button", textContent: "Mute" }),
      tellOn = make("button", { type: "button", textContent: "Report" });
    line.dataset.name = name;
    who.append(make("bdi", { textContent: name }));
    who.setAttribute("aria-expanded", "false");
    let timer = 0;
    who.onclick = () => {
      acts.hidden = !acts.hidden;
      who.setAttribute("aria-expanded", String(!acts.hidden));
      line.classList.toggle("asked", !acts.hidden);
      if (!acts.hidden) acts.scrollIntoView({ block: "nearest" });
      clearTimeout(timer);
      timer = window.setTimeout(() => !acts.hidden && who.onclick!(undefined as never), ASK * 1000);
    };
    mute.onclick = () => {
      quiet(name, true);
      note(`You muted ${name}. The list of people can undo it`);
    };
    tellOn.onclick = () => tell(id, name);
    acts.append(mute, tellOn);
    line.append(who, " ", make("bdi", { textContent: text }), acts);
    add(line);
  }
  /** The player's own words. */
  function own(text: string) {
    const line = make("p", { className: "own" });
    line.append(make("b", { textContent: "You" }), " ", make("bdi", { textContent: text }));
    return add(line);
  }

  // A click on a name or a phrase must not take the keys away from the line.
  root.addEventListener("pointerdown", (event) => event.target !== input && event.preventDefault());
  root.addEventListener("mousedown", (event) => event.target !== input && event.preventDefault());
  input.addEventListener("blur", () => setTimeout(() => document.activeElement !== input && close(false), 250));
  input.addEventListener("input", () => empty(!input.value));

  return {
    open,
    close,
    get typing() {
      return typing;
    },
    /** Hear a key before anything else does. True while the line has the keys. */
    typed(event: KeyboardEvent) {
      if (!typing || event.target !== input) return false;
      if (event.isComposing) return true;
      const digit = /^[1-8]$/.test(event.key) ? Number(event.key) - 1 : -1;
      if (event.key === "Escape") close();
      else if (event.key === "Enter") {
        const text = tidyChat(input.value);
        if (text && send(text)) last = own(text);
        input.value = "";
        close();
      } else if (digit >= 0 && digit < phrases.length && !input.value && !event.repeat) {
        close();
        pick(digit);
      } else return true;
      event.preventDefault();
      return true;
    },
    hear,
    own,
    note,
    /** The server did not pass the last message on. */
    refuse(reason: Refusal) {
      draft = last?.lastElementChild?.textContent ?? "";
      last?.remove();
      last = undefined;
      note(why[reason] ?? "That message was not sent");
    },
    muted: (name: string) => muted.has(name),
    mute: quiet,
    report: tell,
    set hidden(on: boolean) {
      if (root.hidden === on) return;
      root.hidden = on;
      if (on) close(false);
    },
  };
}
export type Chat = ReturnType<typeof createChat>;
