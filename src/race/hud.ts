import { clockText } from "./courses.ts";

// The words of a race over the picture: the clock, the place, the way to the next gate, the countdown and the times at the
// end. It has its own element and style, as game day does.

const style = `
#race { position: fixed; inset: 0; pointer-events: none; user-select: none; color: #fff; }
#race .top { position: absolute; left: 50%; top: 18px; transform: translateX(-50%); display: flex; align-items: center; gap: 18px; padding: 8px 20px; border-radius: 22px; background: var(--glass); font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
#race .time { min-width: 4.6ch; font-size: 28px; font-weight: 750; letter-spacing: -.4px; text-align: right; }
#race .place { color: var(--gold); font-size: 18px; font-weight: 750; }
#race .split { position: absolute; left: 50%; top: 82px; transform: translateX(-50%); padding: 4px 14px; border-radius: 14px; background: var(--glass); font-size: 17px; font-weight: 750; font-variant-numeric: tabular-nums; white-space: nowrap; }
#race .split.good { color: #7fe0a4; }
#race .split.bad { color: #ffab8f; }
#race .mark { position: absolute; left: 0; top: 0; display: grid; justify-items: center; gap: 2px; color: var(--gold); font-size: 14px; font-weight: 750; font-variant-numeric: tabular-nums; text-shadow: 0 1px 4px #000c; will-change: transform; }
#race .mark svg { width: 30px; height: 30px; fill: var(--gold); stroke: #18201e; stroke-width: 1.4; filter: drop-shadow(0 1px 3px #0009); }
#race .word { position: absolute; left: 0; right: 0; top: 24%; text-align: center; font-size: clamp(64px, 12vw, 150px); font-weight: 850; line-height: 1; letter-spacing: -3px; color: var(--gold); text-shadow: 0 3px 22px #000b; font-variant-numeric: tabular-nums; }
#race .word small { display: block; margin-bottom: 10px; color: #fff; font-size: 24px; font-weight: 700; letter-spacing: 0; }
#race .end { position: absolute; left: 50%; top: 88px; transform: translateX(-50%); width: min(380px, 90vw); padding: 20px 26px 18px; border-radius: 20px; background: var(--glass); text-align: center; }
#race .end h2 { margin: 2px 0 10px; color: var(--gold); font-size: 42px; line-height: 1.1; font-variant-numeric: tabular-nums; }
#race .end ol { margin: 0; padding: 0; list-style: none; font-size: 16px; font-variant-numeric: tabular-nums; }
#race .end li { display: grid; grid-template-columns: 2.6em 1fr auto; gap: 8px; padding: 5px 0; border-top: 1px solid #ffffff1f; text-align: left; }
#race .end li span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#race .end li.me { color: var(--gold); font-weight: 700; }
body.photo #race, body:has(dialog[open]) #race { visibility: hidden; }
body.racing :is(#buildingName, #destinationGuide, #place) { visibility: hidden; }
[data-motion="full"] #race .word.pop { animation: race-pop .3s cubic-bezier(.2,1.5,.4,1); }
@keyframes race-pop { from { transform: scale(1.5); opacity: 0; } }
#race [hidden] { display: none; }
@media (max-width: 900px) { #race .top { top: 74px; } #race .split { top: 136px; } #race .end { top: 140px; } }
`;

export type Row = { place: string; name: string; time: string; me: boolean };

export function createHud() {
  const sheet = document.createElement("style");
  sheet.textContent = style;
  const root = document.createElement("div");
  root.id = "race";
  root.innerHTML = `<div class="top"><span class="time"></span><span class="gate"></span><span class="place"></span></div><div class="split"></div><div class="mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 8l9 3.6L21 8z"/></svg><span></span></div><div class="word" role="status"></div><div class="end"></div>`;
  document.head.append(sheet);
  document.body.append(root);
  const part = (name: string) => root.querySelector<HTMLElement>("." + name)!;
  const [top, time, gate, place, split, mark, word, end] = ["top", "time", "gate", "place", "split", "mark", "word", "end"].map(part);
  const arrow = mark.querySelector("svg")!,
    metres = mark.querySelector("span")!;
  for (const e of [top, split, mark, word, end]) e.hidden = true;
  const write = (e: Element, text: string) => void (e.textContent !== text && (e.textContent = text));
  let said = "";

  return {
    clock(shown: boolean, ms = 0, gates = "", standing = "") {
      top.hidden = !shown;
      if (!shown) return;
      write(time, clockText(ms));
      write(gate, gates);
      place.hidden = !standing;
      write(place, standing);
    },
    /** Seconds before or after the best run at a gate. */
    split(ms?: number) {
      split.hidden = ms === undefined;
      if (ms === undefined) return;
      split.className = "split " + (ms <= 0 ? "good" : "bad");
      write(split, `${ms <= 0 ? "-" : "+"}${(Math.abs(ms) / 1000).toFixed(1)}`);
    },
    /** The arrow at the next gate, in pixels, turned from pointing down. */
    mark(at?: { x: number; y: number; turn: number; metres: number }) {
      mark.hidden = !at;
      if (!at) return;
      mark.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%)`;
      arrow.style.transform = `rotate(${at.turn.toFixed(3)}rad)`;
      write(metres, `${Math.round(at.metres)} m`);
    },
    /** Large in the middle, with a smaller line over it. */
    word(big = "", small = "") {
      if (said === small + "|" + big) return;
      said = small + "|" + big;
      word.hidden = !big && !small;
      word.replaceChildren(Object.assign(document.createElement("small"), { textContent: small }), big);
      word.classList.remove("pop");
      void word.offsetWidth;
      word.classList.add("pop");
    },
    end(title = "", big = "", rows: readonly Row[] = []) {
      end.hidden = !title;
      if (!title) return;
      const text = JSON.stringify([title, big, rows]);
      if (end.dataset.text === text) return;
      end.dataset.text = text;
      const list = document.createElement("ol");
      for (const row of rows) {
        const line = document.createElement("li");
        line.className = row.me ? "me" : "";
        line.append(...[row.place, row.name, row.time].map((textContent) => Object.assign(document.createElement("span"), { textContent })));
        list.append(line);
      }
      end.replaceChildren(Object.assign(document.createElement("div"), { textContent: title }), Object.assign(document.createElement("h2"), { textContent: big }), list);
    },
  };
}
export type Hud = ReturnType<typeof createHud>;
