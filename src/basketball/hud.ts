import { JUMP } from "./moves.ts";
import { GREEN, LATEST } from "./play.ts";

// The points at the top, and beside the player a meter that shows when to let go.

export function createBoard() {
  const root = document.createElement("div");
  root.id = "basketballScore";
  root.hidden = true;
  root.innerHTML = `<div class="points"><b></b><span></span></div><div class="rows"></div><p role="status"></p><div class="meter" hidden><i class="best"></i><i class="now"></i></div>`;
  document.body.append(root);
  const at = (name: string) => root.querySelector<HTMLElement>(name)!;
  const points = at("b"), side = at("span"), words = at("p"), meter = at(".meter"), now = at(".now"), best = at(".best"), rows = at(".rows");
  best.style.bottom = `${(100 * (JUMP.best - GREEN)) / LATEST}%`;
  best.style.height = `${(200 * GREEN) / LATEST}%`;
  let left = 0, shown = 0;
  const put = (to: HTMLElement, text: string) => { if (to.textContent !== text) to.textContent = text; };
  return {
    root,
    /** A short word on the last shot. */
    say(text: string, good = false, seconds = 1.4) {
      put(words, text);
      words.classList.toggle("good", good);
      left = seconds;
    },
    score(number: number | string, beside: string) { put(points, String(number)); put(side, beside); },
    /** One line for each friend at this goal. */
    others(lines: readonly string[]) { put(rows, lines.join("\n")); },
    /** `time` is how long the key has been down. Nothing leaves the last mark there for a moment. */
    time(dt: number, time?: number) {
      if (left > 0 && (left -= dt) <= 0) put(words, "");
      if (time !== undefined) {
        shown = 0.55;
        now.style.height = `${Math.min(100, (100 * time) / LATEST)}%`;
        meter.classList.toggle("green", Math.abs(time - JUMP.best) <= GREEN);
      } else shown -= dt;
      meter.hidden = shown <= 0;
    },
  };
}
