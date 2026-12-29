import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, type WebGPURenderer } from "three/webgpu";
import { RUN, WALK } from "../motion.ts";
import { easePlayer, gaitPose, strideAt } from "../people/gait.ts";
import { blend } from "../people/skeleton.ts";
import { stand } from "../people/postures.ts";
import { someFace, type Look } from "../people/look.ts";
import { wearing, type Wearable } from "../people/stock.ts";
import type { createStudent } from "../student.ts";
import { store } from "./store.ts";
import { reducedMotion } from "./settings.ts";

const colors = ["18191d", "f5eee0", "e1bb68", "6b8caf", "35466a", "576444", "8e292d", "d288a3", "9f8dbd", "774938", "586784", "36363c", "a85941", "627d99"];
const skin = ["f1ceaf", "dfb08e", "c68c66", "a46948", "77482e", "533324"];
const hair = ["1b1512", "40271c", "775033", "ab7747", "dbb477", "8c392a"];
const cuts = ["short", "neat", "buzz", "curls", "afro", "long", "wavy", "bob", "bun", "tail", "braids"] as const;
const choices = {
  frame: ["Broad", "Narrow"],
  face: ["01", "02", "03", "04", "05", "06"],
  skin,
  cut: cuts,
  hair,
  eyes: ["Natural", "Espresso", "Brown", "Hazel", "Green", "Gray", "Blue"],
  freckles: ["Natural", "None", "Light", "Full"],
  facialHair: ["Natural", "Clean shave", "Stubble", "Beard"],
  top: ["Varsity tee", "T-shirt", "Hoodie", "Jacket", "Crewneck"],
  shirt: colors,
  fit: ["Shorts", "Jeans", "Slim pants"],
  pants: colors,
  shoes: colors,
  headwear: ["None", "Cap", "Beanie"],
  carry: ["None", "Backpack", "Tote"],
  glasses: ["Off", "On"],
};
type Key = keyof typeof choices;
type Style = Record<Key, number>;
// Outfit changes leave the student's face, hair and glasses alone.
const casual = { top: 1, shirt: 10, fit: 0, pants: 11, shoes: 1, headwear: 0, carry: 0 };
const looks = [
  { name: "Campus casual", ...casual },
  { name: "Cool morning", top: 2, shirt: 12, fit: 1, pants: 13, shoes: 1, headwear: 0, carry: 0 },
  { name: "Game day", top: 0, shirt: 0, fit: 1, pants: 3, shoes: 1, headwear: 1, carry: 0 },
  { name: "The Hill", top: 3, shirt: 6, fit: 1, pants: 0, shoes: 1, headwear: 0, carry: 0 },
  { name: "Coffee run", top: 4, shirt: 1, fit: 2, pants: 9, shoes: 1, headwear: 0, carry: 2 },
  { name: "Trail day", top: 2, shirt: 5, fit: 0, pants: 0, shoes: 9, headwear: 2, carry: 1 },
  { name: "Rec center", top: 1, shirt: 8, fit: 0, pants: 4, shoes: 1, headwear: 0, carry: 0 },
];
const initial: Style = {
  frame: 0,
  face: 0,
  eyes: 0,
  freckles: 0,
  facialHair: 0,
  skin: 1,
  cut: 3,
  hair: 1,
  ...casual,
  glasses: 0,
};
function readStyle() {
  const saved = store.get("student") as Partial<Style> | undefined;
  const style = { ...initial };
  for (const key of Object.keys(initial) as Key[]) {
    const n = saved?.[key];
    if (typeof n === "number" && Number.isInteger(n) && n >= 0 && n < choices[key].length) style[key] = n;
  }
  return style;
}

function outfit(s: Style): Look {
  const build = s.frame ? "f" : "m";
  const gear: Wearable[] = [
    cuts[s.cut],
    (["tee", "tee", "hoodie", "jacket", "sweater"] as const)[s.top],
    (["shorts", "jeans", "slim"] as const)[s.fit],
  ];
  if (s.top === 2) gear.push("hood");
  if (s.top === 3) gear.push("collar");
  if (s.headwear) gear.push(s.headwear === 1 ? "cap" : "beanie");
  if (s.carry) gear.push(s.carry === 1 ? "pack" : "tote");
  if (s.glasses) gear.push("glasses");
  if (s.facialHair === 3) gear.push("beard");
  const face = someFace(s.face * 173 + 31, build, s.skin / 5, 0.08);
  if (s.eyes) face.iris = s.eyes - 1;
  if (s.freckles) face.freckles = [0, 0, 0.4, 0.95][s.freckles];
  if (s.facialHair) face.stubble = s.facialHair === 2 ? 0.85 : 0;
  const color = (k: Key) => parseInt(choices[k][s[k]], 16);
  return {
    build,
    wears: wearing(...gear),
    tall: 1,
    full: s.frame ? 0 : 0.009,
    skin: color("skin"),
    hair: color("hair"),
    brow: s.hair > 2 ? 0.65 : 1,
    face,
    top: color("shirt"),
    trim: s.shirt === 0 ? 0xe2b763 : 0x202125,
    pattern: [5, 0, 0, 4, 0][s.top],
    bottom: color("pants"),
    denim: Number(s.fit === 1),
    shoe: color("shoes"),
    bag: 0x28272a,
  };
}

const order = Object.keys(choices) as Key[];
const worn = new Set<() => void>();
/** The saved student as the place of each choice in its list, in the order above. Other players are sent this. */
export const wornStyle = () => { const style = readStyle(); return order.map((key) => style[key]); };
/** What somebody who sent such a list looks like. A choice that this page does not know is left at the first one. */
export const lookOf = (list: number[]) => outfit(Object.fromEntries(order.map((key, i) => [key, list[i] in choices[key] ? list[i] : 0])) as Style);
/** Hear when the player saves other clothes. */
export const onStyle = (tell: () => void) => void worn.add(tell);

export function createStudio(student: ReturnType<typeof createStudent>, renderer: WebGPURenderer) {
  const studio = document.getElementById("studio")!;
  const panel = document.querySelector<HTMLDialogElement>("#panel")!;
  const el = (id: string) => document.getElementById(id)!;
  const scene = new Scene(),
    camera = new PerspectiveCamera(32, 1, 0.05, 12);
  scene.background = new Color(0x35474c);
  const key = new DirectionalLight(0xffebd5, 2.2),
    rim = new DirectionalLight(0xffda92, 3);
  key.position.set(3, 4, 4);
  rim.position.set(-3, 2, -3);
  scene.add(new HemisphereLight(0xfffaff, 0xc9beb6, 1.55), key, rim);
  let saved = readStyle(),
    draft = { ...saved },
    changed = false,
    yaw = Math.PI - 0.28,
    speed = 0,
    time = 0,
    close = false;
  let phase = 0,
    pace = 0,
    zoom = 0;
  student.dress(outfit(saved));
  const labels: Record<Key, string> = {
    frame: "Build",
    face: "Face",
    skin: "Skin tone",
    cut: "Hairstyle",
    hair: "Hair color",
    eyes: "Eye color",
    freckles: "Freckles",
    facialHair: "Facial hair",
    top: "Top",
    shirt: "Top color",
    fit: "Bottoms",
    pants: "Bottom color",
    shoes: "Sneakers",
    headwear: "Hat",
    carry: "Bag",
    glasses: "Glasses",
  };
  const fields = el("studioFields");
  const refresh: (() => void)[] = [];
  function redraw() {
    changed = true;
    student.dress(outfit(draft));
    refresh.forEach((fn) => fn());
  }
  function change(k: Key, n: number) {
    draft[k] = n;
    redraw();
  }
  const groups = { appearance: document.createElement("div"), outfit: document.createElement("div") };
  const preset = document.createElement("select");
  preset.id = "style-preset";
  preset.add(new Option("Custom"));
  preset.options[0].disabled = true;
  const outfits = looks.map(({ name, ...clothes }) => {
    preset.add(new Option(name));
    return clothes;
  });
  preset.onchange = () => {
    Object.assign(draft, outfits[preset.selectedIndex - 1]);
    redraw();
  };
  refresh.push(() => {
    preset.selectedIndex = 1 + outfits.findIndex((set) =>
      Object.entries(set).every(([key, value]) => draft[key as Key] === value));
  });
  const presetRow = document.createElement("div");
  presetRow.className = "styleRow";
  presetRow.append(Object.assign(document.createElement("label"), { htmlFor: preset.id, textContent: "Looks" }), preset);
  groups.outfit.append(presetRow);
  groups.outfit.hidden = true;
  fields.append(groups.appearance, groups.outfit);
  const sections = studio.querySelectorAll<HTMLButtonElement>("[data-section]");
  for (const section of sections)
    section.onclick = () => {
      for (const option of sections) option.setAttribute("aria-pressed", String(section === option));
      groups.appearance.hidden = section.dataset.section !== "appearance";
      groups.outfit.hidden = !groups.appearance.hidden;
      fields.scrollTop = 0;
      if (!groups.outfit.hidden && close) el("studioZoom").click();
    };
  const appearance: Key[] = ["frame", "face", "skin", "cut", "hair", "eyes", "freckles", "facialHair"];
  const names = new Map<string[], string[]>([
    [skin, ["Porcelain", "Sand", "Honey", "Caramel", "Chestnut", "Umber"]],
    [hair, ["Black", "Brunette", "Chestnut", "Copper", "Blond", "Auburn"]],
    [colors, ["Black", "Ivory", "Gold", "Sky", "Navy", "Olive", "Crimson", "Rose", "Lilac", "Brown", "Slate", "Charcoal", "Clay", "Stonewash"]],
  ]);
  for (const k of Object.keys(labels) as Key[]) {
    const row = document.createElement("div");
    row.className = "styleRow";
    const name = document.createElement("label");
    name.textContent = labels[k];
    row.append(name);
    const values = choices[k];
    if (values === colors || values === skin || values === hair) {
      const swatches = document.createElement("div");
      swatches.className = "swatches";
      values.forEach((v, i) => {
        const button = document.createElement("button");
        button.style.backgroundColor = "#" + v;
        button.title = names.get(values)![i];
        button.setAttribute("aria-label", labels[k] + " " + button.title);
        button.onclick = () => change(k, i);
        refresh.push(() => button.setAttribute("aria-pressed", String(draft[k] === i)));
        swatches.append(button);
      });
      row.append(swatches);
    } else {
      const select = document.createElement("select");
      name.htmlFor = select.id = "style-" + k;
      values.forEach((v) => select.add(new Option(v[0].toUpperCase() + v.slice(1))));
      select.onchange = () => change(k, select.selectedIndex);
      refresh.push(() => (select.selectedIndex = draft[k]));
      row.append(select);
    }
    (appearance.includes(k) ? groups.appearance : groups.outfit).append(row);
  }
  // Set controls before the first frame so an immediate selection survives opening the studio.
  refresh.forEach((fn) => fn());
  el("studioSave").onclick = () => {
    saved = { ...draft };
    store.set("student", saved);
    for (const tell of worn) tell();
    panel.close();
  };
  el("studioReset").onclick = () => {
    draft = { ...initial };
    redraw();
  };
  el("studioTurn").onclick = () => (yaw += Math.PI / 2);
  el("studioZoom").onclick = () => {
    close = !close;
    el("studioZoom").textContent = close ? "Full body" : "Face";
  };
  for (const b of studio.querySelectorAll<HTMLButtonElement>("[data-speed]"))
    b.onclick = () => {
      speed = b.dataset.speed === "run" ? RUN : b.dataset.speed === "walk" ? WALK : 0;
      for (const item of studio.querySelectorAll("[data-speed]")) item.setAttribute("aria-pressed", String(item === b));
    };
  const stage = el("studioStage");
  stage.onpointerdown = (e) => {
    if (e.target === stage) stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = (e) => {
    if (stage.hasPointerCapture(e.pointerId)) yaw += e.movementX * 0.012;
  };
  return (dt: number) => {
    if (!panel.open || studio.hidden) {
      if (changed) {
        changed = false;
        draft = { ...saved };
        student.dress(outfit(saved));
        refresh.forEach((fn) => fn());
      }
      return false;
    }
    time += dt;
    // Accumulate distance through changes of speed so a new pace keeps the same leading foot.
    const ease = reducedMotion.matches ? 1 : 1 - Math.exp(-12 * dt);
    pace += (speed - pace) * ease;
    if (Math.abs(speed - pace) < 0.01) pace = speed;
    phase = (phase + (dt * pace) / strideAt(pace)) % 1;
    zoom += (Number(close) - zoom) * ease;
    const rect = stage.getBoundingClientRect();
    const offset = innerWidth / 2 - (rect.left + rect.width / 2);
    camera.setViewOffset(innerWidth, innerHeight, offset, 0, innerWidth, innerHeight);
    camera.position.set(0, 0.88 + 0.65 * zoom, 4.2 - 3.08 * zoom);
    const idle = stand(reducedMotion.matches ? 0 : time);
    const pose = pace ? blend(idle, gaitPose(phase, Math.max(0.5, pace)), Math.min(1, pace / 0.95)) : idle;
    easePlayer(pose, pace);
    student.preview(scene, pose, yaw, () => renderer.render(scene, camera));
    return true;
  };
}
