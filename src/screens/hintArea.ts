import { choose, type Entry, type Line, printed, type Rank } from "./hints.ts";

// The one place on screen for hints. The rides, game day and the tips put their line here, and only the most
// important one shows. Game day keeps a second row for its clock.

const entries = new Map<string, Entry>();
let written = "";
let status = "";
let ends = 0;

const at = (id: string) => document.getElementById(id);

// Only Chrome and Edge tell which letters a keyboard has. On a French one the keys to walk are Z Q S D.
let layout: ReadonlyMap<string, string> | undefined;
type Keyboard = { getLayoutMap(): Promise<ReadonlyMap<string, string>> };
(navigator as { keyboard?: Keyboard }).keyboard?.getLayoutMap().then((own) => {
  for (const kbd of document.querySelectorAll("kbd")) kbd.textContent = printed(kbd.textContent!, own);
  layout = own;
}, () => {});
/** What to call a key on the player's own keyboard. */
export const keyName = (key: string) => printed(key, layout);

export const hints = {
  beforeAction: undefined as ((key: string) => void) | undefined,
  /** Say something, or nothing. Each source has one line. */
  put(source: string, rank: Rank, line?: Line) {
    if (line) entries.set(source, { rank, ...line });
    else entries.delete(source);
  },
  /** A short notice for some seconds. */
  notice(words: string, seconds = 3) {
    entries.set("notice", { rank: "notice", words });
    ends = performance.now() + seconds * 1000;
  },
  /** Whether anything but `source` offers this key now. */
  uses: (key: string, source: string) => [...entries].some(([id, { keys }]) => id !== source && keys?.some((k) => k.key === key)),
  /** True while anything but a tip is on screen. */
  get busy() {
    const line = choose(entries.values());
    return !!line && line.rank !== "tip";
  },
  /** The row for the clock and the state of game day. */
  status(html = "") {
    if (html === status) return;
    status = html;
    const row = at("gameStatus")!;
    row.hidden = !html;
    row.innerHTML = html;
  },
  /** Once a frame. The page changes only when the words do. */
  draw() {
    if (ends && performance.now() > ends) {
      ends = 0;
      entries.delete("notice");
    }
    const line = choose(entries.values());
    const text = line ? JSON.stringify([line.rank, line.words, line.keys]) : "";
    if (text === written) return;
    written = text;
    const box = at("hint")!;
    box.hidden = !line;
    box.dataset.rank = line?.rank ?? "";
    const parts: HTMLElement[] = [];
    if (line?.words) parts.push(Object.assign(document.createElement("span"), { textContent: line.words }));
    for (const { key, does, run } of line?.keys ?? []) {
      const item = document.createElement(run ? "button" : "span");
      item.append(Object.assign(document.createElement("kbd"), { textContent: keyName(key) }), " " + does);
      if (run) {
        // The key does the same, so the button is only for the mouse.
        item.tabIndex = -1;
        item.onclick = () => {
          item.blur();
          hints.beforeAction?.(key);
          run();
        };
      }
      parts.push(item);
    }
    box.replaceChildren(...parts);
  },
};
