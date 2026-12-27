import { leedsWalk } from "../leeds/interior/index.ts";
import { tours, type Tour } from "./tours.ts";
import { hints } from "../screens/hintArea.ts";
import { walkingGrid, followRoute } from "./routes.ts";
import type { CampusWorld } from "../campus.ts";
import { throughRooms } from "../interiors/guide.ts";
import type { Walker } from "../walk.ts";
import { bearing, destination, type Destination, type Place } from "./destination.ts";

export function createGuide(walker: Walker, beginWalk: () => void, world: CampusWorld) {
  const el = (id: string) => document.getElementById(id)!;
  const label = el("mapLabel");
  const pin = el("pinDestination");
  const guide = el("destinationGuide");
  const arrow = el("destinationArrow");
  const name = el("destinationName");
  const meters = el("destinationMeters");

  // Browsing other places should never redirect a walk.
  let preview: Destination | undefined;
  let active: (Destination & { course: ReturnType<typeof throughRooms> }) | undefined;
  let grid: ReturnType<typeof walkingGrid> | undefined;
  let tour: Tour | undefined;
  let leeds = false;
  let step = 0;
  let shown = "";
  let timer = 0;
  let lastAngle: number | undefined;

  function select(place: Place | undefined, nearby: string) {
    preview = place && destination(place, walker.position);
    pin.hidden = !preview;
    if (preview) {
      const range = Math.round(bearing(walker.position, preview, walker.yaw).distance);
      const suffix = preview.target === "approach" ? "away" : "to " + preview.target;
      const fenced = ["Chemistry and Applied Mathematics", "Farrand Hall"].includes(preview.name);
      label.textContent = preview.name + " · " + range + " m " + (fenced ? "to construction fence" : suffix);
    } else if (place) label.textContent = place.name + " · Outside walking area";
    else label.textContent = active ? "Walking to " + active.name : "You are near " + nearby;
  }

  function clear() {
    window.clearTimeout(timer);
    active = undefined;
    tour = undefined;
    leeds = false;
    shown = "";
    guide.hidden = true;
    name.textContent = meters.textContent = "";
    delete guide.dataset.state;
  }

  function aim(goal: Destination) {
    grid ??= walkingGrid(world);
    active = { ...goal, course: throughRooms(followRoute(grid, goal), goal, () => walker.inside) };
    shown = goal.name;
    guide.dataset.state = "walking";
    guide.hidden = false;
  }

  function nextStop(route: Tour) {
    const { name, x, z } = tours[route][step];
    aim({ name, x, z, target: "approach" });
  }

  function leedsStop() {
    const { name, path } = leedsWalk[step];
    const points = path.map(([x, y, z]) => ({ x, y, z }));
    const goal = points.at(-1)!;
    shown = name;
    guide.hidden = false;
    guide.dataset.state = "walking";
    active = { name, ...goal, target: "entrance", course: {
      points,
      update(from) {
        const gap = (a: typeof from, b: typeof from) => Math.hypot(a.x - b.x, a.z - b.z);
        while (points.length > 1 && gap(from, points[0]) < 1.1) points.shift();
        const distance = points.reduce((sum, p, i) => sum + gap(points[i - 1] ?? from, p), 0);
        return { next: points[0], distance, direct: false };
      },
    } };
  }

  function update(): void {
    if (!active) return;
    const range = bearing(walker.position, active, walker.yaw);
    if (leeds ? range.distance < 1.35 && Math.abs(walker.position.y - leedsWalk[step].path.at(-1)![1]) < 1.2 : range.arrived) {
      if (leeds) {
        hints.notice(leedsWalk[step].note, 5);
        if (++step < leedsWalk.length) {
          leedsStop();
          return update();
        }
      }
      if (tour) {
        const stops = tours[tour];
        hints.notice(stops[step].note, 5);
        if (++step < stops.length) {
          nextStop(tour);
          return update();
        }
      }
      guide.dataset.state = "arrived";
      name.textContent = (tour || leeds ? "Walk complete · " : "Arrived · ") + active.name;
      meters.textContent = "";
      active = undefined;
      timer = window.setTimeout(clear, 3000);
      return;
    }
    const { next, distance, direct } = active.course.update(walker.position);
    const progress = leeds ? `${step + 1}/${leedsWalk.length} · ` : tour ? `${step + 1}/${tours[tour].length} · ` : "";
    const title = progress + (direct ? "Direct · " : "") + active.name;
    if (name.textContent !== title) name.textContent = title;
    const { relative } = bearing(walker.position, next, walker.yaw);
    if (relative !== lastAngle) {
      arrow.style.transform = "rotate(" + relative + "rad)";
      lastAngle = relative;
    }
    const text = Math.round(distance) + " m";
    if (meters.textContent !== text) meters.textContent = text;
  }

  pin.onclick = () => {
    if (!preview) return;
    clear();
    aim(preview);
    update();
    beginWalk();
  };
  // WebKit may skip buttons in the Tab order. Only confirm a valid preview.
  el("lookup").onkeydown = (event) => {
    if (event.key !== "Enter" || event.isComposing || event.repeat || !preview) return;
    event.preventDefault();
    pin.click();
  };
  el("clearDestination").onclick = () => {
    clear();
    el("view").focus();
  };

  // Mark the selected location on the plan. Clamp distant destinations
  // to the radar rim and keep the center clear for the white player arrow.
  function mark(ctx: CanvasRenderingContext2D, small: boolean, cx: number, cy: number, scale: number) {
    const target = small ? active : (preview ?? active);
    if (!target) return;
    const { distance, northUp } = bearing(walker.position, target, walker.yaw);
    const radius = distance * scale;
    ctx.save();
    ctx.translate(cx, cy);
    // The fixed pin and the bend ahead can lie in different directions.
    // Leave another search preview uncluttered until it becomes active.
    if (target === active && active.course.points.length) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (const p of active.course.points)
        ctx.lineTo((p.x - walker.position.x) * scale, (p.z - walker.position.z) * scale);
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#322708";
      ctx.lineWidth = small ? 8 : 6;
      ctx.stroke();
      ctx.lineWidth = small ? 5 : 3;
      ctx.strokeStyle = "#ffd36b";
      ctx.stroke();
    }
    ctx.rotate(northUp);
    // Leave the north label legible and separate nearby dots from the student.
    const rim = Math.abs(northUp) < 0.3 ? 70 : 92;
    ctx.translate(0, small ? -Math.max(32, Math.min(rim, radius)) : -radius);
    ctx.fillStyle = "#ffd36b";
    ctx.strokeStyle = "#322708";
    ctx.lineJoin = "round";
    ctx.lineWidth = small ? 4 : 2.5;
    ctx.beginPath();
    if (small && radius > rim) {
      ctx.moveTo(0, -16);
      ctx.lineTo(13, 7);
      ctx.lineTo(0, 2);
      ctx.lineTo(-13, 7);
      ctx.closePath();
    } else ctx.arc(0, 0, small ? 10 : 7, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  return {
    startLeeds() {
      clear();
      preview = undefined;
      leeds = true;
      step = 0;
      leedsStop();
      update();
    },
    startTour(route: Tour) {
      clear();
      preview = undefined;
      tour = route;
      step = 0;
      nextStop(route);
      update();
      beginWalk();
    },
    select,
    clear,
    update,
    mark,
    // The place on screen, including the short arrival note.
    get place() {
      return shown;
    },
  };
}
