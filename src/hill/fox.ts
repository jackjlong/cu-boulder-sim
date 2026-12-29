import { BufferAttribute, BufferGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, SRGBColorSpace } from "three";
import { texture, vec3 } from "three/tsl";
import { addLight, night, withNodes } from "../surfaces/index.ts";
import type { Site } from "../site.ts";
import { beside, block, facing, Frame, glassDoors, middle, paintedRail, plant, row, scanned, serviceDoor, shed, Sink, storefront, turnedShaft, type Mass, type Part, type Pt, type Vec } from "../kit/index.ts";
import { lit } from "../kit/lit.ts";
import { charcoal, creamBrick, level, plain, white } from "./kit.ts";
import { metalLetters, strip } from "./metal.ts";
import { ringOf, step } from "./plan.ts";

// The ticket counter and the south display both turn in toward the doors.
// These are the actual walls for the player, the camera and the openings.
const front = -470.49, door = -472.29, center = 71.8;
const lot = ringOf("fox");
export const foxRing: Pt[] = [
  lot[0], lot[1], [front, 69.08], [door, 70.24], [door, 74.42],
  [-471.04, 75.49], [front, 76.23], ...lot.slice(2),
];
const floor = step([door, 74.42]) + 0.035;
const stucco = plain([0.042, 0.053, 0.067]);
const alloy = paintedRail(0xc2c1bd);
const iron = paintedRail(0x242324);
const cap = plain([0.51, 0.51, 0.48]);
const frame = (side: number) => {
  const [ax, az] = foxRing[side], [bx, bz] = foxRing[side + 1];
  return new Frame([(ax + bx) / 2, 0, (az + bz) / 2], bz - az, ax - bx);
};
export const booth = frame(2);

function display(w: number, panes: number) {
  return row(14.48, middle(), storefront({ w, h: 1.69, cols: 1, deep: 0.085,
    fill: { kind: "sash", finish: alloy, lights: [panes, 1], frame: 0.052, bar: 0.058, glass: "glassOffice" } }));
}

export const foxHalls: Mass[] = [
  { name: "Fox Theatre", outline: foxRing, walls: creamBrick,
    roof: shed({ eave: 19.8, falls: "w", pitch: 1.86, over: 0.055, overRake: 0.05, thick: 0.085, cover: "gravel", gutter: null, caps: null }),
    faces: [
      { on: 1, walls: stucco, rows: [row(step([front, 65.67]), beside([front, 65.67]), serviceDoor({ w: 0.98, doors: { finish: stucco } }))] },
      { on: 2, walls: stucco, rows: [row(14.31, middle(), storefront({ w: 1.86, h: 1.62, cols: 1, deep: 0.084,
        fill: { kind: "sash", finish: iron, lights: [2, 1], frame: 0.057, transom: 0.36, glass: "glassOffice" } }))] },
      { on: 3, walls: stucco, rows: [row(floor, middle(), glassDoors({ w: 4.08, h: 2.61, deep: 0.115, surround: null,
        doors: { leaf: 2.17, leaves: 4, finish: alloy, upper: [4, 1] } }))] },
      { on: 4, walls: stucco, rows: [row(floor, middle(), glassDoors({ w: 1.09, h: 2.72, deep: 0.11, surround: null, doors: { leaf: 2.12, leaves: 1, finish: alloy } }))] },
      { on: 5, walls: stucco, rows: [display(0.86, 1)] },
      { on: 6, walls: stucco, rows: [display(2.89, 3)] },
      { on: "w", rows: [row(level(["w", -508.24], 71), beside([-508.24, 71]), serviceDoor())] },
    ] },
  // The auditorium narrows as the flat shoulders rise toward the street.
  { name: "Auditorium ridge", outline: [[-508.21, 65.72], [-472.3, 67.55], [-472.3, 76.02], [-508.21, 77.77]], walls: creamBrick, foot: 19.55,
    roof: scanned([[-508.24, 21.75, 71.75, 18.18, 357.1], [-508.24, 21.75, 71.75, 18.18, 182.9]], { over: 0.055, overRake: 0.05, thick: 0.085, cover: "gravel", gutter: null, caps: null }) },
];

const vestibule: Part = ({ sink, ground, step }) => {
  const f = facing(front, 0, center, 90);
  const inner = frame(3);
  // A level slab at the recessed entrance with a shallow sloped apron.
  const toe = front + 0.98, a = 69.08, b = 75.49;
  const h = (x: number, z: number) => floor + Math.max(0, (x - front) / (toe - front)) * (ground(toe, z) + 0.034 - floor);
  const p = (x: number, z: number): Vec => [x, h(x, z), z];
  const slab: Pt[] = [...foxRing.slice(2, 6), [front, b]];
  step([...slab, [toe, b], [toe, a]], h);
  sink.face("concrete", slab.map(([x, z]) => p(x, z)), [0, 1, 0]);
  for (let i = 0; i < 5; i++) {
    const u = a + (b - a) * i / 5, v = a + (b - a) * (i + 1) / 5;
    sink.face("concrete", [p(front, u), p(front, v), p(toe, v), p(toe, u)], [0, 1, 0]);
  }
  for (const z of [a, b]) sink.face("concrete", [p(front, z), p(toe, z), [toe, 12.75, z], [front, 12.75, z]], [0, 0, z === a ? -1 : 1]);
  block(sink, stucco, f, [-4.5, 3], [16.39, 21.07], [-1.89, -0.015], { back: true });
  block(sink, charcoal, f, [-4.5, 3], [16.357, 16.39], [-1.85, 0.065], { back: true });
  block(sink, "black", booth, [-1.011, 1.011], [14.22, 14.31], [-0.116, 0.204], { back: true });
  block(sink, "steel", booth, [-0.225, 0.225], [14.31, 14.366], [-0.069, 0.224]);
  for (const index of [5, 6]) {
    const display = frame(index), r = index === 5 ? 0.43 : 1.46;
    block(sink, alloy, display, [-r, r], [14.986, 15.039], [-0.086, -0.011]);
    block(sink, iron, display, [-r, r], [14.4, 14.48], [-0.075, 0.066]);
  }
  if (sink.far) return;
  for (let i = 0; i < 4; i++) {
    const leaf = inner.shift((i - 1.5) * 0.995, floor);
    block(sink, alloy, leaf, [-0.452, 0.452], [0.84, 0.913], [-0.12, -0.046]);
    block(sink, iron, leaf, [-0.36, 0.36], [0.912, 0.955], [-0.102, -0.022]);
    block(sink, alloy, leaf, [-0.478, 0.478], [0.026, 0.23], [-0.075, -0.057]);
    // Small paper notices on the glass. Leave the sheets blank.
    const u = i % 2 ? -0.23 : 0.23;
    block(sink, i % 2 ? white : plain([0.46, 0.095, 0.067]), leaf, [u - 0.11, u + 0.11], [1.18, 1.49], [-0.116, -0.109]);
  }
  block(sink, alloy, inner, [-2.073, 2.073], [floor + 2.6, floor + 2.657], [-0.12, 0.034]);
  block(sink, "whitePaint", inner, [-0.38, 0.38], [16.27, 16.36], [0.68, 0.963], { back: true });
  // The speaking port is in the glass just above the ticket slot.
  const port = booth.shift(-0.22, 14.87, -0.003);
  for (let i = 0; i < 20; i++) {
    const dot = (k: number, r: number) => port.at(r * Math.cos(k * Math.PI / 10), r * Math.sin(k * Math.PI / 10));
    sink.face(alloy, [dot(i, 0.099), dot(i + 1, 0.099), dot(i + 1, 0.078), dot(i, 0.078)], port.out);
    sink.face("dark", [port.origin, dot(i, 0.078), dot(i + 1, 0.078)], port.out);
  }
  block(sink, "dark", booth, [-0.38, -0.065], [14.36, 14.451], [-0.074, 0.013]);
  for (const [u, h] of [[0.13, 14.7], [0.48, 14.9], [0.72, 14.7], [0.72, 15.06]])
    block(sink, u > 0.3 ? white : plain([0.16, 0.23, 0.31]), booth, [u - 0.11, u + 0.11], [h - 0.15, h + 0.15], [-0.08, -0.073]);
  const grille = frame(6).shift(-0.48, 13.94);
  block(sink, "black", grille, [-0.66, 0.66], [-0.147, 0.147], [0, 0.029]);
  for (let i = -2; i <= 2; i++) block(sink, "metal", grille, [-0.642, 0.642], [i * 0.054, i * 0.054 + 0.016], [0.028, 0.046]);
  for (const z of [66.55, 67.83]) {
    const panel = facing(front, 14.44, z, 90);
    block(sink, charcoal, panel, [-0.24, 0.24], [-0.55, 0.57], [-0.012, 0.04]);
    block(sink, stucco, panel, [-0.207, 0.207], [-0.51, 0.531], [0.036, 0.061]);
  }
  for (const [z, h, w] of [[65.94, 15.8, 0.52], [68.55, 15.57, 0.66]]) {
    const g = facing(front, h, z, 90), r = w / 2;
    block(sink, "dark", g, [-r, r], [-0.226, 0.226], [-0.01, 0.018]);
    for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) {
      const t = i * 0.15, a = Math.max(-r, t - 0.224), b = Math.min(r, t + 0.224);
      strip(sink, stucco, g.shift(0, 0, 0.044), [[a, s * (a - t)], [b, s * (b - t)]], 0.017);
    }
  }
};

const board = facing(front, 16.48, center, 90);
const span = 7.37, nose = 3.08, end = 1.36, top = 1.61;
const slope = (nose - end) / span;
const projected = (u: number, y: number, offset = 0) => nose - slope * Math.abs(u) + 0.157 * (y - top) + offset;
const point = (u: number, y: number, offset = 0) => board.at(u, y, projected(u, y, offset));
const downlights = [[-0.53, 2.43], [0.53, 2.43], ...[-4.9, -3.5, -2.1, -0.7, 0.7, 2.1, 3.5, 4.9].map(u => [u, 1.14])];
const canopy: Part = ({ sink }) => {
  block(sink, white, board, [-7.61, 7.61], [0, 6.43], [-0.16, 0.669], { back: true });
  block(sink, cap, board, [-7.646, 7.646], [6.43, 6.49], [-0.23, 0.711], { back: true });
  for (const y of [-0.074, top]) sink.face(y < 0 ? charcoal : cap,
    [board.at(-span, y), point(-span, y), point(0, y), point(span, y), board.at(span, y)], [0, y, 0]);
  for (const s of [-1, 1]) {
    const edge = s * span;
    sink.face(cap, [board.at(edge, -0.074), point(edge, -0.074), point(edge, top), board.at(edge, top)], [0, 0, -s]);
    const trim = (a: number, b: number, d: number) => sink.face(cap, [point(0, a, d), point(edge, a, d), point(edge, b, d), point(0, b, d)], board.out);
    trim(-0.074, 0, 0.013);
    trim(1.24, top, 0);
    if (sink.far) continue;
    for (let i = 1; i < 6; i++) trim(i * 0.206, i * 0.206 + 0.013, 0.019);
    for (let k = s > 0 ? 0 : 1; k <= 5; k++) {
      const u = s * k * span / 5;
      const v = u - s * (k ? 0.033 : 0.056);
      sink.face(cap, [point(u, 0, 0.021), point(v, 0, 0.021), point(v, 1.24, 0.021), point(u, 1.24, 0.021)], board.out);
    }
    const brace = board.shift(0, 0, 0.77);
    strip(sink, "steel", brace, [[0, 2.43], [edge, top + 0.033]], 0.039);
    for (let i = 0; i < 9; i++) {
      const u = edge * i / 9, h = top + 0.81 * (1 - i / 9);
      strip(sink, "steel", brace.shift(u).turned(90), [[0, h], [projected(u, top) - 0.805, top]], 0.025);
    }
    for (let i = 1; i <= 9; i++) {
      const t = i / 10;
      const a = board.at(0, top + t * 0.82, nose - t * (nose - 0.77));
      const b = board.at(edge, top, end - t * (end - 0.77));
      sink.face("metal", [a, b, [b[0], b[1] + 0.011, b[2]], [a[0], a[1] + 0.011, a[2]]], board.out);
    }
  }
  if (sink.far) return;
  for (let i = -53; i <= 53; i++) {
    const u = 0.141 * i;
    block(sink, cap, board, [u - 0.012, u + 0.012], [top, 6.43], [0.666, 0.712]);
  }
  metalLetters(sink, iron, board.shift(0, 3.98, 0.847), "FOX", 4.49, 1.59, 0.136);
  for (const [u, d] of downlights) {
    const p = board.at(u, -0.103, d);
    turnedShaft(sink, "black", p, [[0, 0.083], [0.047, 0.104]], 10, true);
  }
};

// A single mesh for all the lamp lenses. The three materials here follow
// the campus night setting without allocating a light for every bulb.
function luminous(sink: Sink, color: number, glow: Vec) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(sink.position.done(), 3));
  geometry.setAttribute("normal", new BufferAttribute(sink.normal.done(), 3));
  geometry.setIndex(new BufferAttribute([...sink.batches.values()][0].index.done(), 1));
  return new Mesh(geometry, withNodes(new MeshStandardMaterial({ color }), { emissiveNode: vec3(...glow).mul(night) }));
}

function bulletin() {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#e5e4df";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#9c201d";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 103px Arial, sans-serif";
  ctx.fillText("FOX THEATRE", 768, 134);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const positions: number[] = [], uv: number[] = [];
  for (const a of [-span, 0]) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    positions.push(...point(a + u * span, v * 1.24, 0.004));
    uv.push(u, v);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geo.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geo.computeVertexNormals();
  const mesh = new Mesh(geo, withNodes(new MeshStandardMaterial({ map, roughness: 0.7 }), { emissiveNode: texture(map).rgb.mul(night).mul(0.76) }));
  mesh.receiveShadow = true;
  return mesh;
}

export const foxLights: Site = {
  name: "Fox Theatre lights",
  build() {
    const bulbs = new Sink(), tubes = new Sink();
    for (const s of [-1, 1]) for (let i = 0; i < 69; i++) for (const h of [1.347, 1.51]) {
      const u = s * (i + 0.5) * span / 69;
      const p = (j: number) => point(u + 0.036 * Math.cos(j * Math.PI / 4), h + 0.036 * Math.sin(j * Math.PI / 4), 0.013);
      for (let j = 0; j < 8; j++) bulbs.face("whitePaint", [p(j), p(j + 1), point(u, h, 0.054)], board.out);
    }
    for (const [u, d] of downlights) {
      turnedShaft(bulbs, "whitePaint", board.at(u, -0.117, d), [[0, 0.067], [0.026, 0.067]], 10, true);
      // These fixtures must register before the street places its lamp
      // posts. The close version of the hall only loads on approach.
      if ((d > 2 && u > 0) || Math.abs(u) > 4) {
        const [x, y, z] = board.at(d > 2 ? 0 : u, -0.143, d);
        lit.lamps.push({ x, y, z, style: "globe" });
      }
    }
    metalLetters(tubes, "metal", board.shift(0, 3.98, 0.964), "FOX", 4.49, 1.59, 0.042);
    const group = new Group();
    group.add(bulletin(), luminous(bulbs, 0xc5b8a7, [3.15, 2.46, 1.72]), luminous(tubes, 0x733530, [4.33, 0.087, 0.035]));
    for (const u of [-1.37, 0, 1.37])
      addLight({ at: board.at(u, 3.98, 1.225), aim: [-1, 0, 0], spread: 68, color: 0xff2911, strength: 2.45, reach: 3.5 });
    return { group, cull: "whole" };
  },
};

// The two long runs and the raised housings follow the survey. Their
// equipment, casing details and the rear service door are estimates.
export const foxTrim: Part[] = [
  vestibule, canopy,
  ...[66.91, 76.55].map(z => plant({ at: [-493.25, z], y: 20, size: [14.5, 1.65, 1.69], kind: "screen" })),
  ...[65.28, 78.2].map(z => plant({ at: [-494.55, z], y: 20.05, size: [4.3, 2.05, 1.48] })),
  plant({ at: [-490.8, 71.56], y: 21.38, size: [10.43, 1.45, 2.86], kind: "screen" }),
  plant({ at: [-490.9, 71.5], y: 22.8, size: [3.68, 0.26, 1.88] }),
  plant({ at: [-500.3, 69.85], y: 20.52, size: [2.2, 1.86, 2.05] }),
];
