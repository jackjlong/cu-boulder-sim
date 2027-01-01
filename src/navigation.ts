import type { createBasketball } from "./basketball/index.ts";
import type { createSocial } from "./social/index.ts";
import { placeOf, stops } from "./map.ts";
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
import { recCenterRooms } from "./interiors/rec/index.ts";
import { deckEntry, lobbyEntry, roofCourts } from "./interiors/rec/roof.ts";
import type { Together } from "./together/index.ts";
import type { Walker } from "./walk.ts";
import { outsideGate4 } from "./stadium/plan.ts";
import { title } from "./title.ts";

// Joins the screens to the walk: the first screen, the bar at the top, the menu, the map, photo mode and the tips.

export function setupNavigation(canvas: HTMLCanvasElement, walker: Walker, shot: string | null, world: CampusWorld, hoops: ReturnType<typeof createBasketball>, social: ReturnType<typeof createSocial>) {
  const el = (id: string) => document.getElementById(id)!;
  const body = document.body;
  let playing = false;
  let lastMap = -Infinity;
  let arrival = 0;
  /** The title of the last jump, and the view it opened on. */
  let landed: { name: string; x: number; z: number; yaw: number } | undefined;
  /** Frames still to draw behind an open panel, so that a new setting can be seen. */
  let fresh = 0;
  let gesture: (kind: "wave" | "cheer") => void;
  let gameday: GameDay | undefined;
  let riding: Rides | undefined;
  let others: Together | undefined;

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
    // Escape that frees the mouse only closes the line somebody types on.
    if (!freeing && others?.typing) others.stopTyping();
    else if (!freeing && playing && !menu.panel.open && !document.hidden && !body.classList.contains("kicking")) pause();
    freeing = false;
  });

  function play() {
    if (!playing) title.leave();
    playing = true;
    body.classList.add("playing");
    menu.begun(true);
    menu.close();
    canvas.focus();
    hold();
  }
  function go(view: View, name: string) {
    stopActivity();
    riding?.leave();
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
    const { position: { x, z }, yaw } = walker;
    landed = { name, x, z, yaw };
    clearTimeout(arrival);
    arrival = window.setTimeout(() => body.classList.remove("arrived"), 3600);
  }
  /** That title, until the player walks or turns away. The place name can be that of the building next door. */
  function titled() {
    const { position: { x, z }, yaw } = walker;
    return landed && Math.hypot(x - landed.x, z - landed.z) < 6 && Math.cos(yaw - landed.yaw) > 0.7 ? landed.name : undefined;
  }
  // The title stands above the hints, however many rows they take.
  new ResizeObserver(([{ contentRect }]) => (el("intro").style.bottom = contentRect.height + 44 + "px")).observe(el("dock"));
  const guide = createGuide(walker, play, world);
  if (shot) {
    el("hud").hidden = true;
    const stop = stops.find((s) => s.id === shot) ?? stops[0];
    walker.teleport(stop.x, stop.z, stop.yaw, stop.pitch);
    if (shot === "west") walker.teleport(-44, -1, 1.57, 0.075);
    if (shot === "steps") walker.teleport(-43, -1, -1.57, 0.3);
    return { opening: false, panel: el("panel") as HTMLDialogElement, posing: false, get redraw() { return false; }, refresh() {}, connect() {}, meet() {}, update() {}, afterRender() {} };
  }

  const menu = createMenu(walker, () => {
    if (!playing) return el("walk").focus();
    canvas.focus();
    hold();
  }, () => (fresh = 24));
  const tips = createTips(walker);
  const map = createMap({ walker, world, guide, go });
  const photo = createPhoto(canvas, walker, titled, () => {
    free();
    menu.show("result");
  });

  function stopActivity() {
    hoops.stop();
    social.stop();
  }
  function open(screen: Parameters<typeof menu.show>[0], from?: "menu") {
    hoops.cancelCharge();
    photo.set(false);
    free();
    // Closing a dialog restores its opener before the close event. The very next
    // key belongs to the walk, even if the player clicked a toolbar button.
    if (playing && !menu.panel.open) canvas.focus();
    menu.show(screen, from);
  }
  const pause = () => open("pause");
  function openMap(from?: "menu") {
    tips.mapped();
    open("destinations", from);
    map.open();
  }
  function takePhotos() {
    stopActivity();
    if (!playing) play();
    menu.close();
    body.classList.remove("arrived");
    photo.set(true);
    canvas.focus();
  }

  el("walk").onclick = play;
  function activity(kind: "hoops" | "social") {
    if (walker.ride || gameday?.play?.on) return hints.notice(walker.ride ? "Step off your ride first" : "Finish the kick first");
    if (kind === "hoops") {
      social.stop();
      hoops.toggle();
    } else {
      if (walker.inside) return hints.notice("Step outside to join the Quad social");
      hoops.stop();
      guide.clear();
      social.toggle();
    }
  }
  el("menuHoops").onclick = () => {
    stopActivity();
    play();
    if (!walker.ride && !gameday?.play?.on) {
      guide.clear();
      walker.teleport(-88, -1.12, -Math.PI / 2, 0.06);
    }
    activity("hoops");
  };
  el("menuSocial").onclick = () => { stopActivity(); play(); activity("social"); };
  window.addEventListener("keyup", e => { if (e.code === "Space") hoops.release(); });
  window.addEventListener("blur", hoops.cancelCharge);
  hints.beforeAction = key => {
    if (key === "E" || key === "G" || (key === "F" && !social.on)) stopActivity();
  };
  for (const button of document.querySelectorAll<HTMLElement>("[data-visit]"))
    button.onclick = () => (button.dataset.visit === "game" ? visitGame() : map.visit(button.dataset.visit!));
  function visitGame() {
    stopActivity();
    riding?.leave();
    guide.clear();
    if (gameday?.day.now === "game") walker.teleport(...outsideGate4);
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
    // Or the next Space presses the button again.
    canvas.focus();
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

  // The route up through the east wing is unverified. Offer a shortcut
  // from the lobby and a return from anywhere on the enclosed roof.
  function roomAction(rooms: ReturnType<typeof currentRooms>) {
    const { x, z } = walker.position;
    if (walker.room === roofCourts)
      return { does: "Return to Rec lobby", run: () => go(lobbyEntry, "Rec Center · Lobby") };
    if (walker.room === recCenterRooms && Math.hypot(x - lobbyEntry.x, z - lobbyEntry.z) < 2.5)
      return { does: "Visit rooftop courts", run: () => go(deckEntry, roofCourts.name) };
    return rooms?.action?.(x, z);
  }
  function currentRooms() {
    const { x, z } = walker.position;
    return walker.room && walker.indoors.placeAt(x, z)?.rooms;
  }
  window.addEventListener(
    "keydown",
    (event) => {
      // Nothing else hears a key while the player types to others.
      if (others?.typed(event)) return event.stopImmediatePropagation();
      if (canvas.inert || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const { code, target } = event;
      if (menu.panel.open) {
        if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) return;
        if (code === "KeyM" && menu.screen === "destinations") menu.close();
        if (code.startsWith("Key")) event.preventDefault();
        return;
      }
      // Use the character, since ? is on different keys across keyboard layouts.
      if (playing && event.key === "?") {
        event.preventDefault();
        open("instructions");
        return;
      }
      if (photo.key(code)) {
        event.preventDefault();
        return;
      }
      if (playing && (target === canvas || target === body) && others?.key(code)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (playing && code === "KeyF" && walker.room) {
        const action = roomAction(currentRooms());
        if (action) {
          event.preventDefault();
          action.run();
          return;
        }
      }
      if (playing && social.on) {
        const move = ["Digit1", "Digit2", "Digit3"].indexOf(code);
        if (move >= 0 || code === "KeyN" || code === "KeyF") {
          event.preventDefault();
          if (move >= 0) social.choose(move);
          else if (code === "KeyN") social.start();
          else social.bump();
          return;
        }
      }
      if (playing && code === "Space" && hoops.on) {
        event.preventDefault();
        hoops.press();
        return;
      }
      if (playing && (code === "KeyO" || code === "KeyU")) {
        event.preventDefault();
        photo.set(false);
        activity(code === "KeyO" ? "hoops" : "social");
        return;
      }
      if (["KeyB","KeyT","KeyE","KeyX","KeyZ","KeyR","KeyG","Space"].includes(code)) stopActivity();
      if (code === "KeyR") {
        event.preventDefault();
        map.visit("quad");
      } else if (code === "Escape") {
        event.preventDefault();
        pause();
      } else if (code === "KeyH" && playing) change("labels", !settings.labels);
      else if (playing && (code === "KeyQ" || code === "KeyY")) gesture(code === "KeyQ" ? "wave" : "cheer");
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
    const {x,z} = walker.position;
    const rooms = currentRooms();
    const action = roomAction(rooms);
    hints.put("room", "action", action ? { keys: [{ key: "F", ...action }] } : { words: rooms?.prompt?.(x,z) });
    hints.put("social", "action", social.on ? social.hint() : social.near ? { keys: [{ key: "U", does: "Join the Quad social", run: () => activity("social") }] } : undefined);
    if (dt) tips.update(dt);
    if (now - lastMap > 65) {
      if (!el("radarButton").hidden) map.radar();
      lastMap = now;
      const sector = Math.round((-walker.yaw * 4) / Math.PI);
      write(direction, ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][((sector % 8) + 8) % 8]);
      if (!el("bearing").hidden) write(nearby, (!walker.inside && titled()) || placeOf(walker));
    }
  }
  return {
    get opening() { return !playing; },
    panel: menu.panel,
    /** True in photo mode. */
    get posing() { return photo.on; },
    /** True while a setting was just changed and the still picture behind the panel is out of date. */
    get redraw() {
      return fresh > 0 && fresh-- > 0;
    },
    refresh: () => void (fresh = 24),
    /** Rides and game day are made after this, because they add their keys to the walk. */
    connect(rides: Rides, day: GameDay | undefined, act: typeof gesture) {
      const ride = (start: () => void) => () => {
        if (day?.play?.on) return;
        stopActivity();
        play();
        start();
      };
      el("rides").onclick = ride(rides.toggleRides);
      el("menuRides").onclick = ride(rides.menuRides);
      el("menuDrive").onclick = ride(rides.menuDrive);
      el("menuSkate").onclick = ride(rides.toggleSkateboard);
      riding = rides;
      gesture = act;
      gameday = day;
      tips.connect(rides, day);
      if (!day) return;
      loudness();
      day.hud.root.querySelector<HTMLInputElement>(".sound input")?.addEventListener("input", (event) => change("volume", Number((event.target as HTMLInputElement).value) / 100));
    },
    /** Other players take some keys, and all of them while the player types. */
    meet(company: typeof others) {
      others = company;
      others?.onTyping((on) => {
        if (on) return free();
        canvas.focus();
        hold();
      });
    },
    update,
    afterRender(rough: boolean) {
      hints.draw();
      photo.afterRender(rough);
    },
  };
}
