import { Vector3, type PerspectiveCamera } from "three";
import type { Walker } from "../walk.ts";
import type { Other } from "./crowd.ts";
import { clearLine, type Spot } from "./sight.ts";

// Names and words over people's heads. They belong to the page and not to the picture, so they stay sharp and are not in photos.

/** Metres at which a name begins to fade, and at which it is gone. Friends keep theirs. */
const FADE = 60,
  GONE = 80;
/** Seconds that a few words stay. */
const WORDS = 4;
/** Lines of sight looked along in one frame. */
const LOOKS = 2;
/** From the soles to just over the hair, for somebody of ordinary height. */
const HEAD = 2.02;

type Tag = { root: HTMLElement; name: HTMLElement; words: HTMLElement; far: string; ends: number; clear: boolean; shown: number; last: string; seen: string };

export function createNames(walker: Walker, roofAt: (x: number, z: number) => number) {
  const layer = document.createElement("div");
  layer.id = "names";
  layer.setAttribute("aria-hidden", "true");
  document.getElementById("hud")!.prepend(layer);
  const tags = new Map<number, Tag>();
  const point = new Vector3(),
    eye = new Vector3(),
    head = new Vector3();
  let turn = 0,
    time = 0,
    wide = 0,
    high = 0;
  /** The player's own words go under a number that nobody has. */
  const ME = 0;

  function tagOf(id: number) {
    let tag = tags.get(id);
    if (tag) return tag;
    const root = document.createElement("div"),
      words = document.createElement("b"),
      name = document.createElement("span");
    words.hidden = true;
    root.append(words, name);
    root.style.opacity = "0";
    layer.append(root);
    tags.set(id, (tag = { root, name, words, far: "", ends: 0, clear: false, shown: 0, last: "", seen: "0" }));
    return tag;
  }
  const over = (x: number, z: number) => Math.max(roofAt(x, z), walker.outdoorHeight(x, z));
  function sees(to: Spot) {
    const room = walker.indoors.placeAt(eye.x, eye.z);
    if (room && room === walker.indoors.placeAt(to.x, to.z)) return room.collider!.sweep(eye, head.set(to.x, to.y, to.z), 0.02) > 0.98;
    return clearLine(eye, to, over);
  }
  function place(tag: Tag, at: Spot, away: number, strength: number, camera: PerspectiveCamera, dt: number) {
    point.set(at.x, at.y, at.z).project(camera);
    const ahead = point.z < 1 && Math.abs(point.x) < 1.15 && point.y > -1.1 && point.y < 1.2;
    tag.shown += Math.max(-6 * dt, Math.min(6 * dt, (ahead ? strength : 0) - tag.shown));
    if (!ahead) tag.shown = 0;
    const size = Math.max(0.72, Math.min(1, 1.08 - away / 110));
    const last = tag.shown < 0.02 ? "" : `translate(${(((point.x + 1) * wide) / 2).toFixed(1)}px, ${(((1 - point.y) * high) / 2).toFixed(1)}px) translate(-50%, -100%) scale(${size.toFixed(3)})`;
    const { style } = tag.root;
    if (last && last !== tag.last) style.transform = last;
    const seen = last ? tag.shown.toFixed(2) : "0";
    if (seen !== tag.seen) style.opacity = tag.seen = seen;
    tag.last = last;
  }
  function write(tag: Tag, name: string) {
    if (tag.far !== name) tag.name.textContent = tag.far = name;
    if (!tag.words.hidden && time > tag.ends) tag.words.hidden = true;
  }

  return {
    /** Words over somebody's head, or over the player's own. Long ones stay longer, and none take them away. */
    say(id: number | undefined, words: string) {
      const tag = tagOf(id ?? ME);
      tag.words.textContent = words;
      tag.words.hidden = !words;
      tag.ends = time + Math.min(9, WORDS + words.length / 25);
    },
    /** After the camera has its place. `friends` came by an invitation. `names` is false when the player hides them. */
    draw(people: ReadonlyMap<number, Other>, camera: PerspectiveCamera, dt: number, friends: boolean, names: boolean, own: boolean) {
      time += dt;
      eye.copy(camera.position);
      // Read before anything is written, or the browser lays the page out again.
      [wide, high] = [innerWidth, innerHeight];
      for (const [id, tag] of tags)
        if (id !== ME && !people.has(id)) {
          tag.root.remove();
          tags.delete(id);
        }
      const list = [...people.values()];
      for (let i = 0; i < Math.min(LOOKS, list.length); i++) {
        const p = list[turn++ % list.length];
        if (p.on && p.away < GONE) tagOf(p.id).clear = sees({ x: p.x, y: p.y + HEAD * p.tall - 0.25, z: p.z });
      }
      for (const p of list) {
        if (!p.track) continue;
        const tag = tagOf(p.id),
          talks = !tag.words.hidden,
          { on, away } = p,
          near = on && away < GONE;
        const strength = near ? (tag.clear ? (friends ? 1 : Math.min(1, (GONE - away) / (GONE - FADE))) : 0) : friends && names ? 0.8 : 0;
        write(tag, !names ? "" : near ? p.name : `${p.name} · ${Math.round(away / 10) * 10} m`);
        place(tag, { x: p.x, y: p.y + HEAD * p.tall, z: p.z }, away, names || talks ? strength : 0, camera, dt);
      }
      const mine = tags.get(ME);
      if (!mine) return;
      write(mine, "");
      const { x, y, z } = walker.position;
      place(mine, { x, y: y + HEAD, z }, 0, own && !mine.words.hidden ? 1 : 0, camera, dt);
    },
    set hidden(on: boolean) {
      if (layer.hidden !== on) layer.hidden = on;
    },
  };
}
export type Names = ReturnType<typeof createNames>;
