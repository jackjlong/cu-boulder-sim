import { ROUND } from "./opening.ts";
import { reducedMotion } from "./screens/settings.ts";

// The title screen: the film, the name and Play. The script beside it in index.html starts the film and remembers a
// press before the game has arrived. From then on the button fills, and the game starts by itself.

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const root = document.documentElement;
const film = el<HTMLVideoElement>("film");
const label = el("playLabel");
const fill = el("playFill");

let ready = false;
/** The live campus stands behind the title, because this copy has no film. */
let live = false;
/** An inspection took the film away. */
let lifted = false;
/** Where the camera's way round was, and when. */
let round = { part: 0, at: 0, seconds: ROUND };
const filmed = () => film.hasAttribute("src") && !film.error && !film.paused;
const clock = () => (round.part + (performance.now() - round.at) / 1000 / round.seconds) % 1;

function showCampus() {
  if (live) return;
  live = true;
  round.at = performance.now();
  root.dataset.live = "";
}

export const title = {
  get live() {
    return live;
  },
  get lifted() {
    return lifted;
  },
  /** How much of the camera's way round has passed, from 0 to 1. */
  get part() {
    return live ? clock() : film.duration ? film.currentTime / film.duration : 0;
  },
  /** How much of the campus is here, from 0 to 1. */
  progress(part: number) {
    fill.style.transform = `scaleX(${part})`;
    label.dataset.part = String(part);
    if (root.dataset.wanted) label.textContent = Math.round(part * 100) + "%";
  },
  /** The campus can be drawn. Do what was pressed while it was loading. */
  ready() {
    ready = true;
    this.progress(1);
    // The standalone file has no film, and a browser may refuse to play one.
    film.addEventListener("error", () => !reducedMotion.matches && showCampus());
    if (!filmed() && !reducedMotion.matches) showCampus();
    const wanted = root.dataset.wanted;
    if (!wanted) return;
    // The first frames of the campus are slow ones. They pass behind the film while the button fills to its end.
    let frames = 12;
    const begin = () => {
      if (frames--) return void requestAnimationFrame(begin);
      el(wanted).click();
      if (wanted === "walk") return;
      // "Your student" comes back to this screen.
      delete root.dataset.wanted;
      label.textContent = "Play";
    };
    begin();
  },
  /** Fade into the live campus. It is drawn from this frame on. */
  leave() {
    round = { part: this.part, at: performance.now(), seconds: film.duration || ROUND };
    // The film runs on under the fade. Its memory is freed afterwards.
    setTimeout(() => {
      film.removeAttribute("src");
      film.load();
      el("cover").hidden = el("title").hidden = true;
    }, 1200);
    live = true;
  },
  /** For inspection: take the film away without starting the game. */
  lift() {
    lifted = true;
    showCampus();
  },
  /** Players agent: what "Play with friends" does. The link shows once this is set. */
  friends(open: () => void) {
    el("friends").onclick = open;
    el("friends").hidden = false;
  },
  /** Players agent: how many people are on campus. A handful is not worth a line. */
  campusCount(people: number) {
    el("onCampus").hidden = people < 5;
    el("onCampus").textContent = `${people} on campus now`;
  },
};
