import type { Walker } from "../walk.ts";
import { interiors } from "../interiors/list.ts";
import { createCoach, type Line, type Scene } from "./hints.ts";
import { hints } from "./hintArea.ts";
import { onSetting, settings } from "./settings.ts";
import { store } from "./store.ts";
import { centre } from "../stadium/plan.ts";

// Watches what a new player has tried and shows the next tip in the hint area. What was done once is remembered.

type Rides = { state: { mode?: string } };
type GameDay = { day: { now: string } };

export function createTips(walker: Walker) {
  const saved = store.get("tips");
  const known = new Set<string>(Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : []);
  const coach = createCoach(known, (id) => {
    known.add(id);
    store.set("tips", [...known]);
  });
  const doors = interiors.find(({ name }) => name.startsWith("Leeds"))?.doors.filter(({ name }) => name) ?? [];
  const seen: Scene = { walked: 0, ran: 0, looked: 0, mapped: false, rode: false, bused: false, leeds: Infinity, game: false, capture: false };
  let rides: Rides | undefined;
  let gameday: GameDay | undefined;
  let last = { x: walker.position.x, z: walker.position.z, yaw: walker.yaw };
  onSetting((key) => key === "tips" && settings.tips && forget());
  function forget() {
    known.clear();
    store.set("tips", []);
    Object.assign(seen, { walked: 0, ran: 0, looked: 0, mapped: false, rode: false, bused: false, game: false });
    coach.again();
  }
  return {
    connect(ride: Rides, day?: GameDay) {
      rides = ride;
      gameday = day;
    },
    mapped() {
      seen.mapped = true;
    },
    /** Every frame while the player is in the game. */
    update(dt: number) {
      const { x, z } = walker.position;
      const { yaw, speed } = walker;
      const step = Math.hypot(x - last.x, z - last.z);
      const turn = Math.abs(Math.atan2(Math.sin(yaw - last.yaw), Math.cos(yaw - last.yaw)));
      last = { x, z, yaw };
      const mode = rides?.state.mode;
      // A jump from the map is neither a walk nor a look round.
      if (step < 1.5 && !mode) {
        seen.walked += step;
        seen.looked += turn;
        if (speed > 3.5) seen.ran += dt;
      }
      seen.ride = mode;
      // Whoever takes a parked scooter still has to hear that they can fly.
      seen.rode ||= mode === "jetpack";
      seen.bused ||= mode === "bus";
      seen.game ||= gameday?.day.now === "game";
      seen.inside = walker.room?.name;
      seen.leeds = Math.min(...doors.map((d) => Math.hypot(d.x - x, d.z - z)));
      seen.capture = settings.capture;
      // Nobody needs tips in the middle of a game. Away from the stadium it goes on unseen.
      const quiet = !settings.tips || (gameday?.day.now === "game" && Math.hypot(x - centre.x, z + 80) < 330);
      const line: Line | undefined = coach.update(dt, seen, !quiet && !hints.busy);
      hints.put("tip", "tip", quiet ? undefined : line);
    },
    forget,
  };
}
