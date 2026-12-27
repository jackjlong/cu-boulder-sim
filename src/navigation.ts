import { placeName, stops } from "./map.ts";
import { createGuide } from "./wayfinding/guide.ts";
import { createBuildingLabel } from "./wayfinding/label.ts";
import { createMap } from "./screens/mapScreen.ts";
import { createMenu } from "./screens/menu.ts";
import { createPhoto } from "./screens/photo.ts";
import { createTips } from "./screens/coach.ts";
import { hints } from "./screens/hintArea.ts";
import { change, onSetting, settings } from "./screens/settings.ts";
import type { View } from "./screens/choices.ts";
import type { CampusWorld } from "./campus.ts";
import type { GameDay } from "./gameday/index.ts";
import type { Rides } from "./rides/index.ts";
import type { Walker } from "./walk.ts";

// Joins the screens to the walk: the first screen, the bar at the top, the menu, the map, photo mode and the tips.

export function setupNavigation(canvas: HTMLCanvasElement, walker: Walker, shot: string | null, world: CampusWorld) {
  const el = (id: string) => document.getElementById(id)!;
  const body = document.body;
  let playing = false;
  let lastMap = -Infinity;
  let arrival = 0;
  /** Frames still to draw behind an open panel, so that a new setting can be seen. */
  let fresh = 0;
  let gameday: GameDay | undefined;

  // Mouse capture. The browser frees the mouse on Escape and says nothing else, so that opens the menu.
  let freeing = false;
  function hold() {
    if (!settings.capture || !playing || document.pointerLockElement === canvas) return;
    // Refused without a click, or right after Escape. The next click tries again.
    Promise.resolve(canvas.requestPointerLock?.()).catch(() => {});
  }
  function free() {
    if (document.pointerLockElement !== canvas) return;
    freeing = true;
    document.exitPointerLock();
  }
  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement === canvas) return hints.notice("Press Esc to free the mouse");
    if (!freeing && playing && !menu.panel.open && !document.hidden && !body.classList.contains("kicking")) pause();
    freeing = false;
  });

  function play() {
    playing = true;
    body.classList.add("playing");
    menu.begun(true);
    menu.close();
    canvas.focus();
    hold();
  }
  function go(view: View, name: string) {
    guide.clear();
    walker.reset();
    walker.teleport(view.x, view.z, view.yaw, view.pitch);
    arrive(name);
    play();
  }
  /** Show the name of a place for a moment. */
  function arrive(name: string) {
    const place = el("place");
    place.textContent = name;
    place.classList.toggle("long", name.length > 15);
    place.classList.toggle("extended", name.length > 28);
    body.classList.remove("arrived");
    // Restart the fade when one jump follows another.
    void place.offsetWidth;
    body.classList.add("arrived");
    el("said").textContent = "You are at " + name;
    clearTimeout(arrival);
    arrival = window.setTimeout(() => body.classList.remove("arrived"), 3600);
  }
  const guide = createGuide(walker, play, world);
  if (shot) {
    el("hud").hidden = true;
    const stop = stops.find((s) => s.id === shot) ?? stops[0];
    walker.teleport(stop.x, stop.z, stop.yaw, stop.pitch);
    if (shot === "west") walker.teleport(-44, -1, 1.57, 0.075);
    if (shot === "steps") walker.teleport(-43, -1, -1.57, 0.3);
    return { panel: el("panel") as HTMLDialogElement, get redraw() { return false; }, connect() {}, update() {}, afterRender() {} };
  }

  const menu = createMenu(walker, () => {
    if (!playing) return;
    canvas.focus();
    hold();
  }, () => (fresh = 24));
  const tips = createTips(walker);
  const map = createMap({ walker, world, guide, go });
  const photo = createPhoto(canvas, walker, () => {
    free();
    menu.show("result");
  });

  function open(screen: Parameters<typeof menu.show>[0], from?: "menu") {
    photo.set(false);
    free();
    menu.show(screen, from);
  }
  const pause = () => open("pause");
  function openMap(from?: "menu") {
    tips.mapped();
    open("destinations", from);
    map.open();
  }
  function takePhotos() {
    if (!playing) play();
    menu.close();
    body.classList.remove("arrived");
    photo.set(true);
    canvas.focus();
  }

  // Ways in: from the first screen, and again in the menu.
  el("walk").onclick = play;
  for (const button of document.querySelectorAll<HTMLElement>("[data-visit]"))
    button.onclick = () => (button.dataset.visit === "game" ? visitGame() : map.visit(button.dataset.visit!));
  function visitGame() {
    guide.clear();
    if (gameday?.day.now === "game") walker.teleport(342, 60, 0.1, 0.12);
    else gameday?.visit();
    arrive("Folsom Field");
    play();
  }

  el("home").onclick = pause;
  el("map").onclick = el("radarButton").onclick = () => openMap();
  document.querySelector<HTMLElement>('#pause [data-screen="destinations"]')!.onclick = () => openMap("menu");
  el("help").onclick = () => open("instructions");
  el("photo").onclick = takePhotos;
  el("again").onclick = takePhotos;
  el("resume").onclick = play;
  el("full").hidden = !document.fullscreenEnabled;
  el("full").onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  };
  canvas.addEventListener("pointerdown", () => (playing ? hold() : play()));

  function label() {
    el("radarButton").hidden = el("bearing").hidden = !settings.labels;
  }
  label();
  onSetting((key) => {
    if (key === "labels") label();
    if (key === "view" || key === "motion" || key === "hour") fresh = 24;
    if (key === "volume" && gameday) loudness();
  });
  function loudness() {
    gameday!.sound.volume = settings.volume;
    const slider = gameday!.hud.root.querySelector<HTMLInputElement>(".sound input");
    if (slider) slider.value = String(Math.round(settings.volume * 100));
  }

  window.addEventListener(
    "keydown",
    (event) => {
      if (canvas.inert || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const { code, target } = event;
      if (menu.panel.open) {
        if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target === el("plan")) return;
        if (code === "KeyM" && menu.screen === "destinations") menu.close();
        if (code.startsWith("Key")) event.preventDefault();
        return;
      }
      if (photo.key(code)) {
        event.preventDefault();
        return;
      }
      if (code === "KeyR") {
        event.preventDefault();
        map.visit("quad");
      } else if (code === "Escape") {
        event.preventDefault();
        pause();
      } else if (code === "KeyH" && playing) change("labels", !settings.labels);
      else if (code === "KeyM") openMap();
      else if (code === "KeyP") takePhotos();
      else if (!playing && (/^Key[WASDIVJKL]$|^Arrow/.test(code) || (/^(Space|Enter)$/.test(code) && target === body))) play();
    },
    true,
  );

  const building = createBuildingLabel(walker);
  const direction = el("direction"),
    nearby = el("nearby");
  function write(node: HTMLElement, text: string) {
    if (node.textContent !== text) node.textContent = text;
  }
  function update(dt: number, now: number) {
    walker.update(dt);
    if (playing) guide.update();
    // H clears the walking view, so it hides this name with the map and place.
    building.update(playing && settings.labels && !body.classList.contains("arrived"), guide.place, now);
    if (!playing) return;
    if (dt) tips.update(dt);
    const { x, z } = walker.position;
    if (now - lastMap > 65) {
      if (!el("radarButton").hidden) map.radar();
      lastMap = now;
      const sector = Math.round((-walker.yaw * 4) / Math.PI);
      write(direction, ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][((sector % 8) + 8) % 8]);
      if (!el("bearing").hidden) write(nearby, placeName(x, z));
    }
  }
  return {
    panel: menu.panel,
    /** True while a setting was just changed and the still picture behind the panel is out of date. */
    get redraw() {
      return fresh > 0 && fresh-- > 0;
    },
    /** Rides and game day are made after this, because they add their keys to the walk. */
    connect(rides: Rides, day?: GameDay) {
      gameday = day;
      tips.connect(rides, day);
      if (!day) return;
      loudness();
      day.hud.root.querySelector<HTMLInputElement>(".sound input")?.addEventListener("input", (event) => change("volume", Number((event.target as HTMLInputElement).value) / 100));
    },
    update,
    afterRender() {
      hints.draw();
      photo.afterRender();
    },
  };
}
