import { MISSES, type Contest } from "./contest.ts";

// The words and buttons of game day over the picture. It has its own element and its own style, so nothing else changes.

const style = `
#gameday { position: fixed; inset: 0; pointer-events: none; user-select: none; color: #fff; font-size: 15px; text-shadow: 0 1px 3px #0007; }
#gameday .card { background: #0b151dd1; backdrop-filter: blur(14px); border: 1px solid #ffffff2e; border-radius: 16px; }
#gameday .offer { position: absolute; left: 50%; bottom: 82px; transform: translateX(-50%); height: auto; min-height: 48px; padding: 10px 20px 10px 12px; gap: 12px; font-size: 16px; border-radius: 28px; background: #0b151dd1; white-space: nowrap; }
#gameday kbd { display: inline-block; min-width: 28px; padding: 4px 8px; border-radius: 7px; background: #ffd36b; color: #17211f; font: 700 14px/1.3 inherit; font-family: inherit; text-align: center; text-shadow: none; }
#gameday .day { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); display: flex; align-items: center; gap: 14px; height: 42px; padding: 0 16px; border-radius: 22px; white-space: nowrap; font-weight: 600; }
#gameday .day i { width: 1px; height: 18px; background: #fff4; }
#gameday .day b { color: #ffd36b; }
#gameday .sound { position: absolute; right: var(--gutter); bottom: 82px; display: flex; align-items: center; gap: 10px; pointer-events: auto; }
#gameday .sound button { padding: 0 16px; }
#gameday .sound input { width: 110px; accent-color: #ffd36b; }
#gameday .play { position: absolute; left: 50%; bottom: 3.6vh; transform: translateX(-50%); width: min(720px, 92vw); padding: 10px 18px 12px; }
#gameday .row { display: flex; justify-content: space-between; align-items: center; gap: 18px; }
#gameday .far { font-size: 30px; font-weight: 800; letter-spacing: -.5px; }
#gameday .far small { font-size: 15px; font-weight: 600; opacity: .8; letter-spacing: 0; margin-left: 5px; }
#gameday .wind { display: flex; align-items: center; gap: 9px; font-weight: 600; }
#gameday .wind svg { width: 30px; height: 30px; fill: #ffd36b; stroke: none; }
#gameday .miss { letter-spacing: 4px; font-weight: 800; font-size: 19px; }
#gameday .miss em { color: #ff7a5c; font-style: normal; }
#gameday .bar { position: relative; height: 20px; margin: 8px 0 8px; border-radius: 11px; background: #ffffff24; overflow: hidden; }
#gameday .bar > * { position: absolute; top: 0; bottom: 0; }
#gameday .zone { background: #58c777b8; }
#gameday .risk { right: 0; background: repeating-linear-gradient(-45deg, #e8604a 0 7px, #b8402f 7px 14px); opacity: .85; }
#gameday .fill { left: 0; width: 100%; transform-origin: 0 50%; transform: scaleX(0); background: linear-gradient(#ffe6a4, #ffc83a); opacity: .82; }
#gameday .tip { opacity: .92; text-align: center; }
#gameday .word { position: absolute; left: 50%; bottom: 7vh; transform: translate(-50%, 0); font-size: clamp(38px, 6.4vw, 92px); font-weight: 900; letter-spacing: -1.5px; color: #ffd36b; text-shadow: 0 3px 18px #000a; white-space: nowrap; }
#gameday .word.bad { color: #fff; }
#gameday .word small { display: block; font-size: .3em; letter-spacing: 0; font-weight: 700; color: #fff; text-align: center; }
#gameday .end { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(430px, 90vw); padding: 26px 30px 28px; text-align: center; pointer-events: auto; }
#gameday .end h2 { margin: 4px 0 2px; font-size: 54px; line-height: 1.05; color: #ffd36b; }
#gameday .end p { margin: 6px 0 0; }
#gameday .end .row { justify-content: center; margin-top: 20px; gap: 10px; }
#gameday .end button { padding: 0 20px; }
#gameday .end button:first-child { background: #ffd36b; color: #17211f; text-shadow: none; }
body.kicking #hud { visibility: hidden; }
body.kicking #hud * { pointer-events: none; }
body.kicking #view { cursor: none; }
body.kicking #gameday .sound { bottom: 24px; right: 22px; }
body:not(.playing) #gameday .day, body:not(.playing) #gameday .offer, body:has(dialog[open]) #gameday { visibility: hidden; }
@media (max-width: 900px) { #gameday .day span { display: none; } }
@media (prefers-reduced-motion: no-preference) { #gameday .word { animation: gameday-in .32s cubic-bezier(.2,1.5,.4,1); } @keyframes gameday-in { from { transform: translate(-50%, 0) scale(.6); opacity: 0; } } }
`;

const make = <K extends keyof HTMLElementTagNameMap>(tag: K, name = "", inside = "") => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = inside; return e; };
/** Change an element only when it says something new. */
const write = (e: Element, html: string) => { if (e.innerHTML !== html) e.innerHTML = html; };

export function createHud({ sound, volume, offer }: { sound(): void; volume(v: number): void; offer(): void }) {
  const sheet = document.createElement("style");
  sheet.textContent = style;
  const root = make("div"), chip = make("div", "day card"), prompt = make("button", "offer"), word = make("div", "word"), end = make("div", "end card"), panel = make("div", "play card"), loud = make("div", "sound");
  root.id = "gameday";
  prompt.setAttribute("aria-live", "polite");
  word.setAttribute("role", "status");
  panel.innerHTML = `<div class="row"><div class="far"></div><div class="wind"></div><div class="miss"></div></div><div class="bar"><div class="zone"></div><div class="risk"></div><div class="fill"></div></div><div class="tip"></div>`;
  loud.innerHTML = `<input type="range" min="0" max="100" value="50" aria-label="Volume" hidden><button>Turn sound on</button>`;
  const [slider, button] = [loud.querySelector("input")!, loud.querySelector("button")!];
  const part = (name: string) => panel.querySelector<HTMLElement>("." + name)!;
  root.append(chip, prompt, word, panel, end, loud);
  document.head.append(sheet);
  document.body.append(root);
  for (const e of [chip, prompt, word, panel, end, loud]) e.hidden = true;
  prompt.onclick = () => { offer(); prompt.blur(); };
  button.onclick = () => { sound(); button.blur(); };
  slider.oninput = () => volume(Number(slider.value) / 100);
  slider.onchange = () => slider.blur();
  let offered = "";
  return {
    root,
    /** A line with a key to press, or nothing. */
    offer(key: string, text: string) {
      const now = key + text;
      if (now === offered) return;
      offered = now;
      prompt.hidden = !text;
      if (text) write(prompt, `<kbd>${key}</kbd>${text}`);
    },
    day(text: string | undefined) { chip.hidden = !text; if (text) write(chip, text); },
    sound(shown: boolean, on: boolean) { loud.hidden = !shown; slider.hidden = !on; write(button, on ? "Mute" : "Turn sound on"); },
    contest(c: Contest | undefined, need = 0, safe = 1, tip = "") {
      panel.hidden = !c;
      if (!c) return;
      write(part("far"), `${c.yards}<small>yards</small>`);
      const turn = (Math.atan2(-c.wind.x, c.wind.z) * 180) / Math.PI;
      write(part("wind"), c.wind.mph ? `<svg viewBox="0 0 24 24" style="transform:rotate(${turn.toFixed(0)}deg)" aria-hidden="true"><path d="M12 2 20 13h-5v9H9v-9H4z"/></svg>Wind ${c.wind.mph} mph` : "No wind");
      write(part("miss"), `<span aria-label="${c.misses} of ${MISSES} misses">${Array.from({ length: MISSES }, (_, i) => (i < c.misses ? "<em>✕</em>" : "○")).join("")}</span>`);
      const zone = part("zone"), to = Math.max(safe, need + 0.04);
      zone.style.left = `${need * 100}%`; zone.style.width = `${(Math.min(1, to) - need) * 100}%`;
      part("risk").style.width = `${(1 - safe) * 100}%`;
      write(part("tip"), tip);
    },
    power(share: number) { part("fill").style.transform = `scaleX(${share.toFixed(4)})`; },
    word(text: string, small = "", good = true) { word.hidden = !text; if (text) { word.className = "word" + (good ? "" : " bad"); write(word, text + (small ? `<small>${small}</small>` : "")); } },
    end(lines: { points: number; longest: number; best: string } | undefined, again: () => void, leave: () => void) {
      end.hidden = !lines;
      if (!lines) return;
      end.innerHTML = `<div>${lines.best}</div><h2>${lines.points} points</h2><p>${lines.longest ? `Longest kick ${lines.longest} yards` : "Every kicker has days like this"}</p><div class="row"><button>Kick again</button><button>Leave the field</button></div>`;
      const [a, b] = end.querySelectorAll("button");
      a.onclick = again; b.onclick = leave;
    },
  };
}
export type Hud = ReturnType<typeof createHud>;
