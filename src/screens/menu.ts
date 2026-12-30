import type { Walker } from "../walk.ts";
import { controlsFor } from "./controls.ts";
import { serverFor } from "../together/address.ts";
import roomSettings from "../together/settings.html?raw";
import { change, limits, onSetting, settings, type Settings } from "./settings.ts";

// The panel over the game and everything in it. Escape goes back one step: to the menu, and from there to the campus.

export type Screen = "studio" | "pause" | "destinations" | "instructions" | "settings" | "credits" | "result";
const titles: Record<Screen, string> = {
  studio: "Your student",
  pause: "Menu",
  destinations: "Campus map",
  instructions: "Controls",
  settings: "Settings",
  credits: "Credits",
  result: "Your postcard",
};

/** `changed` asks for a new picture behind the open panel. */
export function createMenu(walker: Walker, closed: () => void, changed: () => void) {
  const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const panel = el<HTMLDialogElement>("panel");
  const back = el("back");
  const sections = Object.keys(titles) as Screen[];
  let screen: Screen = "pause";
  /** Opened from the menu, so Back and Escape return there. */
  let nested = false;

  function show(next: Screen, from?: "menu") {
    const inside = panel.open && screen;
    nested = from === "menu";
    if (screen === "studio") changed();
    screen = next;
    panel.dataset.screen = next;
    back.hidden = !nested;
    el("panelTitle").textContent = titles[next];
    for (const section of sections) el(section).hidden = section !== next;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    if (next !== "pause") panel.focus();
    else (panel.querySelector<HTMLElement>(`#pause [data-screen="${inside}"]`) ?? el("continue")).focus();
  }
  const close = () => panel.close();
  back.onclick = () => show("pause");
  el("close").onclick = el("continue").onclick = close;
  for (const button of panel.querySelectorAll<HTMLElement>("#pause [data-screen]"))
    if (button.dataset.screen !== "destinations") button.onclick = () => show(button.dataset.screen as Screen, "menu");
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    if (nested) show("pause");
    else close();
  });
  panel.addEventListener("close", closed);
  panel.addEventListener("click", (event) => {
    if (event.target !== panel) return;
    const rect = panel.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
  });

  // Controls
  const rooms = import.meta.env.DEV && !!serverFor(location.href);
  el("keys").append(
    ...controlsFor(rooms).map(({ title, rows }) => {
      const group = document.createElement("section");
      const list = document.createElement("dl");
      group.append(Object.assign(document.createElement("h3"), { textContent: title }), list);
      for (const { does, keys } of rows) {
        const value = document.createElement("dd");
        // Words such as "or" and "Hold" are plain, and the keys look like keys.
        value.append(...keys.flatMap((key) => [/^(or|open|then|to|Hold)\b/.test(key) ? document.createTextNode(key) : Object.assign(document.createElement("kbd"), { textContent: key }), " "]));
        list.append(Object.assign(document.createElement("dt"), { textContent: does }), value);
      }
      return group;
    }),
  );

  // Settings
  const forms: Partial<Record<keyof Settings, () => void>> = {};
  function slider(key: "mouse" | "view" | "volume", words: (value: number) => string) {
    const input = el<HTMLInputElement>("set-" + key);
    const [min, max] = limits[key];
    input.min = String(min);
    input.max = String(max);
    forms[key] = () => {
      input.value = String(settings[key]);
      const text = words(settings[key]);
      input.setAttribute("aria-valuetext", text);
      el(key + "-value").textContent = text;
    };
    input.oninput = () => change(key, Number(input.value));
  }
  const percent = (value: number) => Math.round(value * 100) + "%";
  slider("mouse", percent);
  slider("view", (value) => Math.round(value) + "°");
  slider("volume", percent);
  if (rooms) el("set-tips").closest("label")!.insertAdjacentHTML("beforebegin", roomSettings);
  for (const key of ["invert", "capture", "labels", "tips", "together"] as const) {
    if (key === "together" && !rooms) continue;
    const input = el<HTMLInputElement>("set-" + key);
    forms[key] = () => (input.checked = settings[key]);
    input.onchange = () => change(key, input.checked);
  }
  for (const key of ["motion", "hour", "picture", "chat"] as const) {
    if (key === "chat" && !rooms) continue;
    const input = el<HTMLSelectElement>("set-" + key);
    forms[key] = () => (input.value = settings[key]);
    input.onchange = () => change(key, input.value as never);
  }
  for (const fill of Object.values(forms)) fill();
  onSetting((key) => forms[key]?.());
  const viewMode = el("viewMode");
  /** Before play the menu goes back to the first screen, not to a walk. */
  function begun(playing: boolean) {
    el("continue").textContent = playing ? "Resume" : "Back to the start";
    titles.pause = playing ? "Paused" : "Menu";
  }
  begun(false);
  const nameView = () => (viewMode.textContent = walker.closeView ? "Move back" : "Move closer");
  viewMode.onclick = () => {
    walker.toggleView(true);
    nameView();
    changed();
  };

  return {
    panel,
    show(next: Screen, from?: "menu") {
      nameView();
      show(next, from);
    },
    close,
    get screen() {
      return panel.open ? screen : undefined;
    },
    begun,
  };
}
