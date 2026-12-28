import { drawIndoorRoutes, indoorFrame } from "./indoorMap.ts";
import { codeOf, placeName, sites, stops } from "../map.ts";
import { extent, width, depth } from "../districts.ts";
import { WALK_LIMITS } from "../motion.ts";
import type { CampusWorld } from "../campus.ts";
import loop from "../rides/loop.json" with { type: "json" };
import { campusPicture, ink, paintCampus } from "../wayfinding/atlas.ts";
import type { createGuide } from "../wayfinding/guide.ts";
import type { Walker } from "../walk.ts";
import { choiceFor, choices, viewOf, type Choice, type Group, type View } from "./choices.ts";
import { distanceBar, radarScale, radarStep } from "./mapRange.ts";

// The campus map with its search and lists, and the small round map. Both are north up.

const GOLD = "#ffd36b";
const FONT = "system-ui, sans-serif";
/** The middle and size of Main Campus with Leeds and Kittredge, in metres. */
const MAIN = { x: 292, z: 262, wide: 1290, high: 1130 };
const ALL = { x: 1090, z: 230, wide: 3240, high: 2600 };
const CLOSEST = 7;
/** Names on the map, most important first. The others show their code, and their name from close by. */
const LABELS: [string, number, number][] = [
  ["Leeds", 632, 322],
  ["Norlin Quad", -120, -2],
  ["Folsom Field", 354, -78],
  ["Norlin Library", -2, 0],
  ["UMC", -59, 210],
  ["Old Main", -212, -48],
  ["Engineering", 668, 172],
  ["Center for Community", 500, 474],
  ["Events Center", 875, 444],
  ["Kittredge", 600, 690],
  ["Wolf Law", 721, 838],
  ["Fiske", 629, 564],
  ["Varsity Lake", -296, -112],
  ["Farrand Field", 285, 307],
  ["Williams Village", 1706, 1090],
  ["Aerospace", 2314, -120],
  ["CINC", 2045, -960],
  ["Code Talker Hall", 112, -455],
];

/** The colour of friends on both maps. */
const FRIEND = "#9df0b4";

export function createMap(options: {
  walker: Walker;
  world: Pick<CampusWorld, "rings">;
  guide: Pick<ReturnType<typeof createGuide>, "select" | "mark">;
  go(view: View, title: string): void;
  /** Friends who play in the same room. */
  friends(): { name: string; x: number; z: number }[];
}) {
  const { walker, world, guide, go, friends } = options;
  const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const plan = el<HTMLCanvasElement>("plan"),
    radar = el<HTMLCanvasElement>("radar"),
    field = el<HTMLInputElement>("lookup"),
    matches = el("matches"),
    list = el("stops"),
    tabs = el("groups"),
    zoom = el("mapScale"),
    jump = el("jump"),
    enter = el("goInside");
  const picture = campusPicture();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let reach = radarScale.walk;
  let lastRadar = 0;

  const landmarks = sites.map((site) => {
    const path = new Path2D();
    for (const outline of [site.ring, ...(site.extra ?? [])]) {
      for (const [i, [x, z]] of outline.entries()) i ? path.lineTo(x, z) : path.moveTo(x, z);
      path.closePath();
    }
    const code = codeOf(site.name).toLowerCase();
    const initials = site.name.split(/\s+/).map((part) => part[0]).join("").toLowerCase();
    let x = 0,
      z = 0;
    for (const [px, pz] of site.ring) (x += px / site.ring.length), (z += pz / site.ring.length);
    return { site, path, code, initials, x, z, terms: `${site.name} ${code} ${initials} ${site.aliases ?? ""}`.toLowerCase() };
  });
  // Places without an outline of their own: a quad, a village and the bus stops.
  const points = choices.filter((c) => !c.landmark);
  const bus = new Path2D();
  for (const [x, z] of loop.line) bus.lineTo(x, z);
  bus.closePath();

  let centre = { x: MAIN.x, z: MAIN.z };
  let scale = 0.5;
  let selected: Choice | undefined;
  let group: Group = "sights";
  let asked = false;

  const size = () => ({ w: plan.clientWidth, h: plan.clientHeight });
  const project = (x: number, z: number) => {
    const { w, h } = size();
    return [w / 2 + (x - centre.x) * scale, h / 2 + (z - centre.z) * scale] as const;
  };
  const least = () => Math.min(size().w / ALL.wide, size().h / ALL.high) * 0.9;
  function frame(area: typeof MAIN) {
    centre = { x: area.x, z: area.z };
    scale = Math.min(size().w / area.wide, size().h / area.high);
    draw();
  }
  const onMain = () => Math.abs(centre.x - MAIN.x) < MAIN.wide / 2 && Math.abs(centre.z - MAIN.z) < MAIN.high / 2;
  /** Zoom about a point of the canvas, which then stays where it is. */
  function zoomBy(factor: number, px = size().w / 2, py = size().h / 2) {
    const { w, h } = size();
    const x = centre.x + (px - w / 2) / scale,
      z = centre.z + (py - h / 2) / scale;
    scale = Math.min(CLOSEST, Math.max(least(), scale * factor));
    centre = { x: x - (px - w / 2) / scale, z: z - (py - h / 2) / scale };
    draw();
  }
  function pan(dx: number, dy: number) {
    centre = {
      x: Math.min(extent.right, Math.max(extent.left, centre.x - dx / scale)),
      z: Math.min(extent.bottom, Math.max(extent.top, centre.z - dy / scale)),
    };
    draw();
  }

  function draw() {
    if (asked) return;
    asked = true;
    requestAnimationFrame(() => {
      asked = false;
      if (plan.clientWidth) paint();
    });
  }
  function paint() {
    const { w, h } = size();
    const dense = Math.min(devicePixelRatio, 2);
    if (plan.width !== Math.round(w * dense) || plan.height !== Math.round(h * dense)) {
      plan.width = Math.round(w * dense);
      plan.height = Math.round(h * dense);
    }
    const ctx = plan.getContext("2d")!;
    ctx.setTransform(dense, 0, 0, dense, 0, 0);
    ctx.fillStyle = ink.land;
    ctx.fillRect(0, 0, w, h);
    const [ox, oy] = project(0, 0);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    paintCampus(ctx);
    ctx.setLineDash([9 / scale, 7 / scale]);
    ctx.lineWidth = 2 / scale;
    ctx.strokeStyle = "#8fd3e8";
    ctx.stroke(bus);
    ctx.setLineDash([]);
    const { left, right, top, bottom } = WALK_LIMITS;
    ctx.strokeStyle = "#dfe9e13d";
    ctx.strokeRect(left, top, right - left, bottom - top);
    const active = landmarks.find((l) => l.site === selected?.landmark);
    if (active) {
      ctx.fillStyle = GOLD;
      ctx.fill(active.path, "evenodd");
      ctx.lineWidth = 2.5 / scale;
      ctx.strokeStyle = "#fff";
      ctx.stroke(active.path);
    }
    const room = scale >= 2.5 ? walker.inside : undefined;
    plan.closest(".mapArea")?.classList.toggle("indoors", !!room?.paths);
    if (room?.paths) drawIndoorRoutes(ctx, room, walker.position.y, scale);
    ctx.restore();

    const taken: number[][] = [];
    const free = (x: number, y: number, wide: number, high: number) => {
      const box = [x - wide / 2 - 3, y - high / 2 - 2, x + wide / 2 + 3, y + high / 2 + 2];
      if (box[0] < 0 || box[2] > w || box[1] < 0 || box[3] > h) return false;
      if (taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) return false;
      taken.push(box);
      return true;
    };
    const [px, py] = project(walker.position.x, walker.position.z);
    taken.push([px - 13, py - 13, px + 13, py + 13]);
    // The buttons, the legend and the north mark lie over the corners.
    taken.push([0, 0, 176, 50], [0, 50, 50, 94], [w - 34, 0, w, 36], [w - 206, h - 42, w, h]);
    if (w > 480) taken.push([0, h - 42, 262, h]);
    const bar = distanceBar(scale);
    taken.push([w - bar.pixels - 34, h - 84, w, h - 42]);
    // Bus stops, then the sights and what can be entered.
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const choice of choices) {
      const { group, stop, place } = choice;
      if (group === "halls" || (group === "bus" && scale < 0.3)) continue;
      const door = place.entrances?.[0];
      const at = group === "bus" ? door : stop;
      if (!at) continue;
      const [x, y] = project(at.x, at.z);
      const picked = choice === selected;
      ctx.beginPath();
      if (group === "bus") ctx.roundRect(x - 7, y - 7, 14, 14, 4);
      else ctx.arc(x, y, choice.inside ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = picked ? "#fff" : group === "bus" ? "#8fd3e8" : GOLD;
      ctx.strokeStyle = "#0d1e22";
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();
      if (group === "bus") {
        ctx.fillStyle = "#0d1e22";
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText("B", x, y + 0.5);
      } else if (choice.inside) {
        ctx.fillStyle = "#0d1e22";
        ctx.fillRect(x - 2.2, y - 3.6, 4.4, 7.2);
      }
      taken.push([x - 8, y - 8, x + 8, y + 8]);
    }
    guide.mark(ctx, false, px, py, scale);
    const write = (text: string, x: number, z: number, font: string, color: string, indoor = false) => {
      ctx.font = font;
      const [tx, ty] = project(x, z);
      const wide = ctx.measureText(text).width;
      // Beside a dot rather than on it.
      const shifts = [0, -16, 16, -27, 27];
      let dx = 0;
      let shift = shifts.find((dy) => free(tx, ty + dy, wide, 13));
      if (indoor && shift === undefined) {
        for (const offset of [wide / 2 + 14, -wide / 2 - 14, wide / 2 + 42, -wide / 2 - 42]) {
          shift = shifts.find((dy) => free(tx + offset, ty + dy, wide, 13));
          if (shift !== undefined) { dx = offset; break; }
        }
      }
      if (shift === undefined) return false;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0f2226e6";
      ctx.lineWidth = 3.5;
      ctx.strokeText(text, tx + dx, ty + shift);
      ctx.fillStyle = color;
      ctx.fillText(text, tx + dx, ty + shift);
      return true;
    };
    if (room?.paths) {
      // Keep room names clear of route lines when space allows.
      for (const path of room.paths) for (const [i, [x, , z]] of path.entries()) {
        const [a, , b] = path[i - 1] ?? path[i];
        const [x0, y0] = project(a, b), [x1, y1] = project(x, z);
        taken.push([Math.min(x0, x1) - 3, Math.min(y0, y1) - 3, Math.max(x0, x1) + 3, Math.max(y0, y1) + 3]);
      }
      for (const door of room.doors) if (door.name)
        write("Exit", door.x, door.z - 18 / scale, `700 12px ${FONT}`, GOLD, true);
      for (const { name, plan: [w, e, n, s] } of room.parts ?? [])
        write(name.split(" · ").at(-1)!, (w + e) / 2, (n + s) / 2, `650 12px ${FONT}`, "#fff", true);
      if (room.name === "Leeds School of Business") {
        for (const [label, x, z] of [["Atrium", 632, 356], ["Café", 632, 298], ["Library · Lower level", 624, 321]] as const)
          write(label, x, z, `650 12px ${FONT}`, "#fff", true);
      }
    }
    const said = new Set<string>();
    // The name of the picked place sits above its pin.
    let named = false;
    if (active) {
      const { x, z } = selected!.place.entrances?.[0] ?? active;
      const [ax, ay] = project(x, z);
      taken.push([ax - 12, ay - 16, ax + 12, ay + 16]);
      named = write(selected!.title, active.x, active.z - 24 / scale, `650 13px ${FONT}`, "#fff");
    }
    for (const [label, x, z] of LABELS) {
      if (room?.paths && room.plan.some(([w, e, n, s]) => x >= w && x <= e && z >= n && z <= s)) continue;
      if (!named || !selected!.title.startsWith(label)) write(label, x, z, `650 12.5px ${FONT}`, "#fff8e6");
    }
    if (scale > 0.8)
      for (const l of landmarks) {
        if (!l.code || said.has(l.code) || l === active || l.site.name === room?.name) continue;
        const name = scale > 1.9 ? l.site.name : l.code.toUpperCase();
        if (write(name, l.x, l.z, `600 11px ${FONT}`, "#f2efe2")) said.add(l.code);
      }

    for (const { name, x, z } of friends()) {
      dot(ctx, ...project(x, z), 7);
      write(name, x, z - 17 / scale, `700 13px ${FONT}`, FRIEND);
    }

    // The player, with the way they look.
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-walker.yaw);
    const beam = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
    beam.addColorStop(0, "#ffffff8c");
    beam.addColorStop(1, "#ffffff00");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 46, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
    ctx.fill();
    arrow(ctx, 0.8);
    ctx.restore();
    ctx.fillStyle = "#fff";
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText("N", w - 18, 26);
    ctx.beginPath();
    ctx.moveTo(w - 18, 7);
    ctx.lineTo(w - 13.5, 16);
    ctx.lineTo(w - 22.5, 16);
    ctx.fill();
    drawBar(ctx, bar, w - 10, h - 48);
    // For the browser checks: the middle of the plan and its pixels for each metre.
    plan.dataset.view = [centre.x, centre.z, scale].map((v) => v.toFixed(4)).join(" ");
    zoom.textContent = !room && onMain() && scale > least() * 1.4 ? "All campuses" : "Main Campus";
  }
  /** The distance bar, with its bottom right corner at a point above the note in the corner. */
  function drawBar(ctx: CanvasRenderingContext2D, { pixels, label }: ReturnType<typeof distanceBar>, right: number, bottom: number) {
    const end = right - 12,
      start = end - pixels;
    ctx.fillStyle = "#0d1e22d9";
    ctx.beginPath();
    ctx.roundRect(start - 12, bottom - 34, pixels + 24, 34, 9);
    ctx.fill();
    ctx.strokeStyle = ctx.fillStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.lineJoin = "miter";
    ctx.beginPath();
    ctx.moveTo(start, bottom - 13);
    ctx.lineTo(start, bottom - 8);
    ctx.lineTo(end, bottom - 8);
    ctx.lineTo(end, bottom - 13);
    ctx.stroke();
    ctx.font = `650 12px ${FONT}`;
    ctx.fillText(label, (start + end) / 2, bottom - 21);
  }
  function arrow(ctx: CanvasRenderingContext2D, s = 1) {
    ctx.beginPath();
    ctx.moveTo(0, -18 * s);
    ctx.lineTo(12 * s, 13 * s);
    ctx.lineTo(0, 8 * s);
    ctx.lineTo(-12 * s, 13 * s);
    ctx.closePath();
    ctx.strokeStyle = "#122126";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.fillStyle = "#fff";
    ctx.stroke();
    ctx.fill();
  }

  function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = FRIEND;
    ctx.strokeStyle = "#0d1e22";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fill();
  }

  function drawRadar() {
    const ctx = radar.getContext("2d")!;
    const { x, z } = walker.position;
    // The game stands still behind a panel, so a long gap counts as one short step.
    const now = performance.now();
    reach = radarStep(reach, !!walker.ride, walker.speed, Math.min(0.1, (now - lastRadar) / 1000), reduced.matches);
    lastRadar = now;
    const room = walker.inside;
    const s = room?.paths ? 4.5 : reach,
      c = radar.width / 2;
    ctx.fillStyle = ink.land;
    ctx.fillRect(0, 0, radar.width, radar.height);
    ctx.drawImage(picture, c + (extent.left - x) * s, c + (extent.top - z) * s, width * s, depth * s);
    if (room?.paths) {
      ctx.save();
      ctx.translate(c - x * s, c - z * s);
      ctx.scale(s, s);
      drawIndoorRoutes(ctx, room, walker.position.y, s);
      ctx.restore();
    }
    guide.mark(ctx, true, c, c, s);
    for (const friend of friends()) {
      const dx = (friend.x - x) * s,
        dy = (friend.z - z) * s,
        // Somebody further away stays at the edge, in their direction.
        near = Math.min(1, (c - 16) / Math.hypot(dx, dy, 1));
      dot(ctx, c + dx * near, c + dy * near, near < 1 ? 7 : 10);
    }
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText("N", c, 22);
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(-walker.yaw);
    arrow(ctx);
    ctx.restore();
  }

  function select(choice?: Choice, look = true) {
    selected = choice;
    const { x, z } = walker.position;
    guide.select(choice?.place, placeName(x, z));
    jump.hidden = !choice || !viewOf(choice, world.rings);
    enter.hidden = !choice?.inside;
    for (const row of [...list.children, ...matches.children]) row.setAttribute("aria-pressed", String((row as HTMLElement).dataset.id === choice?.id));
    const [px, pz] = choice?.landmark?.ring[0] ?? choice?.place.ring[0] ?? [0, 0];
    if (choice && look) {
      // Bring it into view, without moving a map that shows it already.
      const [sx, sy] = project(px, pz);
      const { w, h } = size();
      if (sx < 40 || sy < 40 || sx > w - 40 || sy > h - 40) {
        const main = Math.abs(px - MAIN.x) < MAIN.wide / 2 && Math.abs(pz - MAIN.z) < MAIN.high / 2;
        if (main) return frame(MAIN);
        centre = { x: px, z: pz };
        scale = Math.max(scale, 0.5);
      }
    }
    draw();
  }

  function rowFor(choice: Choice) {
    const button = document.createElement("button");
    button.dataset.id = choice.id;
    if (choice.code) button.dataset.code = choice.code;
    button.textContent = choice.title;
    button.onclick = () => select(choice);
    button.ondblclick = () => land(choice);
    button.setAttribute("aria-pressed", "false");
    if (choice.inside) button.dataset.inside = "Open inside";
    return button;
  }
  function show(next: Group) {
    group = next;
    for (const tab of tabs.children) tab.setAttribute("aria-pressed", String((tab as HTMLElement).dataset.group === group));
    list.replaceChildren(...choices.filter((c) => c.group === group).map(rowFor));
    list.scrollTop = 0;
  }
  function search() {
    const query = field.value.trim().toLowerCase();
    matches.hidden = !query;
    list.hidden = tabs.hidden = !!query;
    matches.replaceChildren();
    if (!query) return select(undefined);
    // Exact names and campus shorthand win over partial names. In
    // particular, "stadium" should find Folsom before its ticket office.
    function rank({ site, initials, code }: (typeof landmarks)[number]) {
      const name = site.name.toLowerCase();
      if (code === query) return -1;
      if (name === query) return 0;
      if (initials === query || site.aliases?.toLowerCase().split(" ").includes(query)) return 1;
      return name.startsWith(query) ? 2 : 3;
    }
    const found = landmarks.filter((l) => l.terms.includes(query)).sort((a, b) => rank(a) - rank(b));
    const rows = found.map(({ site }) => ({ ...choiceFor(site), title: site.name }));
    const extra = points.filter(({ title, place }) => (title + " " + place.name).toLowerCase().includes(query));
    const exact = extra.filter(({ title }) => title.toLowerCase() === query);
    const all = [...exact, ...rows, ...extra.filter((c) => !exact.includes(c))];
    matches.append(...all.map(rowFor));
    select(all[0]);
    if (!all.length) matches.textContent = "No place with that name. Try a building code such as KOBL.";
  }
  const land = (choice: Choice) => {
    const view = viewOf(choice, world.rings);
    if (view) go(view, choice.title);
  };

  field.oninput = search;
  for (const tab of tabs.children as HTMLCollectionOf<HTMLElement>)
    tab.onclick = () => {
      select(undefined);
      show(tab.dataset.group as Group);
      if (group === "far") frame(ALL);
      else if (zoom.textContent === "Main Campus") frame(MAIN);
    };
  jump.onclick = () => selected && land(selected);
  enter.onclick = () => selected?.inside && go(selected.inside, selected.title);
  zoom.onclick = () => frame(zoom.textContent === "All campuses" ? ALL : MAIN);
  el("zoomIn").onclick = () => zoomBy(1.6);
  el("zoomOut").onclick = () => zoomBy(1 / 1.6);

  function hit(event: MouseEvent): Choice | undefined {
    const box = plan.getBoundingClientRect();
    const px = event.clientX - box.left,
      py = event.clientY - box.top;
    const near = (at?: { x: number; z: number }) => {
      if (!at) return false;
      const [x, y] = project(at.x, at.z);
      return Math.hypot(px - x, py - y) < 10;
    };
    const { w, h } = size();
    const marked = choices.find((c) => c.stop && c.group !== "halls" && near(c.stop)) ?? choices.find((c) => c.group === "bus" && scale >= 0.3 && near(c.place.entrances?.[0]));
    if (marked) return marked;
    const ctx = plan.getContext("2d")!;
    ctx.save();
    ctx.resetTransform();
    const found = landmarks.find((l) => ctx.isPointInPath(l.path, (px - w / 2) / scale + centre.x, (py - h / 2) / scale + centre.z, "evenodd"));
    ctx.restore();
    return found && choiceFor(found.site);
  }
  let held: { x: number; y: number; moved: boolean } | undefined;
  plan.addEventListener("pointerdown", (event) => {
    if (event.button) return;
    held = { x: event.clientX, y: event.clientY, moved: false };
    plan.setPointerCapture(event.pointerId);
  });
  plan.addEventListener("pointermove", (event) => {
    if (!held) {
      const over = hit(event);
      plan.style.cursor = over ? "pointer" : "grab";
      plan.title = over?.title ?? "";
      return;
    }
    const dx = event.clientX - held.x,
      dy = event.clientY - held.y;
    if (!held.moved && Math.hypot(dx, dy) < 5) return;
    held = { x: event.clientX, y: event.clientY, moved: true };
    plan.style.cursor = "grabbing";
    pan(dx, dy);
  });
  plan.addEventListener("pointerup", (event) => {
    if (held && !held.moved) select(hit(event), false);
    held = undefined;
  });
  plan.addEventListener("pointercancel", () => (held = undefined));
  plan.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const box = plan.getBoundingClientRect();
      const unit = event.deltaMode ? 24 : 1;
      zoomBy(Math.exp(-event.deltaY * unit * 0.0022), event.clientX - box.left, event.clientY - box.top);
    },
    { passive: false },
  );
  const steps: Record<string, readonly [number, number]> = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] };
  plan.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key in steps) pan(...steps[event.key]);
    else if (event.key === "+" || event.key === "=") zoomBy(1.4);
    else if (event.key === "-") zoomBy(1 / 1.4);
    else return;
    event.preventDefault();
  });
  new ResizeObserver(draw).observe(plan);

  return {
    /** Call when the map is on screen. */
    open() {
      field.value = "";
      selected = undefined;
      show("sights");
      search();
      const { x, z } = walker.position;
      const main = Math.abs(x - MAIN.x) < MAIN.wide / 2 && Math.abs(z - MAIN.z) < MAIN.high / 2;
      const indoor = walker.inside && indoorFrame(walker.inside);
      if (indoor) {
        frame(indoor);
        scale = Math.min(scale, CLOSEST);
        return;
      }
      frame(MAIN);
      if (!main) {
        centre = { x, z };
        draw();
      }
    },
    radar: drawRadar,
    /** Jump to one of the sights, by the id of its view. */
    visit(id: string) {
      const stop = stops.find((s) => s.id === id) ?? stops[0];
      go(stop, stop.title);
    },
  };
}
