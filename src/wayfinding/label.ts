import { lodgeSite } from "../lodge.ts";
import { chapterById, isPrivate, stops } from "../map.ts";
import { sites as districts } from "../districts.ts";
import { folsomNorth, folsomOutline } from "../folsom.ts";
import { sewallHall } from "../sewall.ts";
import { coreBuildings } from "../worlds/boulder/main-campus/core/footprints.ts";
import { write } from "../screens/write.ts";
import type { Walker } from "../walk.ts";
import { facing, outlines } from "./facing.ts";

// Look again after a step or a small turn, at most five times a second.
const STEP = 1.5;
const TURN = 0.08;
const PAUSE = 200;
// A name has to stay ahead this long, so a quick turn past a row of halls
// or a single gap between two wings does not change the label.
const SETTLE = 450;
// Slightly longer than the fade in style.css.
const FADE = 280;

export function buildingOutlines() {
  // The same surveyed records the map draws and searches. Unnamed district
  // footprints are included because they can stand in front of a named hall.
  const folsom = stops.find((s) => s.id === "folsom")!.title;
  return outlines([
    ...[...coreBuildings, ...districts].map(({ id, name, ring }) => ({
      ring, name: lodgeSite.footprints?.includes(id) ? lodgeSite.name : chapterById.get(id)?.name ?? (isPrivate(name) ? null : name),
    })),
    sewallHall,
    { name: folsom, ring: folsomOutline },
    { name: folsom, ring: folsomNorth },
  ]);
}

export function createBuildingLabel(walker: Walker) {
  const label = document.getElementById("buildingName")!;
  const places = buildingOutlines();
  let x = Infinity,
    z = Infinity,
    yaw = 0;
  let checked = -Infinity;
  let ahead = "";
  let since = 0;
  let hidden = -Infinity;
  let shown = false;
  /** The name in the label, also while it is faded out. */
  let name = "";

  function show(value: boolean, now: number) {
    if (shown === value) return;
    shown = value;
    label.classList.toggle("shown", value);
    if (!value) hidden = now;
  }

  // `other` is a name already on screen in the destination guide.
  function update(active: boolean, other: string, now: number) {
    if (!active) {
      // Start over after the menu or a map jump.
      show(false, now);
      ahead = "";
      x = Infinity;
      return;
    }
    const { position } = walker;
    if (
      now - checked >= PAUSE &&
      (Math.abs(position.x - x) + Math.abs(position.z - z) > STEP || Math.abs(walker.yaw - yaw) > TURN)
    ) {
      checked = now;
      ({ x, z } = position);
      yaw = walker.yaw;
      // Indoors the place name says it all, and the halls beyond the walls cannot be seen.
      const found = walker.inside ? "" : facing(places, position, yaw, shown ? name : ahead);
      if (found !== ahead) {
        ahead = found;
        since = now;
      }
    }
    const next = ahead === other ? "" : ahead;
    if (next === (shown ? name : "") || now - since < SETTLE) return;
    show(false, now);
    if (!next || now - hidden < FADE) return;
    // The text stays in place after a fade. Returning to the same building
    // leaves the live region unchanged, so it is not read out twice.
    write(label, (name = next));
    show(true, now);
  }
  return { update };
}
