import { facing, rect, type Face, type Kit, type Opening, type P2 } from "./kit.ts";
import { wallLamp } from "./koelbel.ts";
import { floors, rustandy } from "./openings.ts";

// The Rustandy Building of 2021: a stone tower with a tall limestone frame on each front, the bridge to Engineering
// with its open passage, and the neck to the 1970 wing. The scan fixes the plan and the roofs, photographs the rest.

export const tower = { x0: 614.4, x1: 645.4, z0: 263, z1: 278.45, roof: 8.55, top: 9.15 };
export const bridge = { x0: 621.5, x1: 638.45, z0: 235.7, roof: 4.45, top: 4.97, glass: 617.35, soffit: -5, passage: 251.6 };
const neck = { x0: 621.4, x1: 638, z1: 289.3, roof: 4.4, top: 5 };
const foot = -13.4;

export function buildRustandy(k: Kit) {
  towerWalls(k);
  for (const face of [facing.W(tower.x0), facing.E(tower.x1)]) front(k, face);
  crossing(k);
  neckWalls(k);
  sheds(k);
  roofPlant(k);
}

const frameBox = { a0: 264.7, a1: 276.65, top: 4.7 };

function towerWalls(k: Kit) {
  const { x0, x1, z0, z1, roof, top } = tower;
  const lid = top - 0.15;
  // The limestone fills the whole opening down to the ground.
  const notch: P2[] = [[z0, foot], [frameBox.a0, foot], [frameBox.a0, frameBox.top], [frameBox.a1, frameBox.top], [frameBox.a1, foot], [z1, foot], [z1, lid], [z0, lid]];
  k.sheet("stone", facing.W(x0), notch);
  k.sheet("stone", facing.E(x1), notch);
  k.wall("stone", facing.N(z0), rect(x0, x1, foot, lid), rustandy.north);
  k.sheet("stone", facing.S(z1), rect(x0, x1, foot, lid));
  k.floor("membrane", rect(x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4), roof);
  k.run("flashing", [[x1, z1], [x0, z1], [x0, z0], [x1, z0]], [[0, lid - 0.02], [0.05, lid], [0.05, top], [-0.4, top + 0.03], [-0.4, roof]], { closed: true });
  // Louvre for the plant room high on the south side.
  const south = facing.S(z1);
  k.sheet("mouth", south, rect(639.6, 643.4, 5.6, 8), [], 0.02);
  if (!k.fine) return;
  for (let y = 5.65; y < 8; y += 0.18) k.block("frame", south, 639.6, 643.4, y, y + 0.09, 0, 0.07);
  k.frame("frame", south, rect(639.6, 643.4, 5.6, 8), [[0, 0.02], [0, 0.09], [0.08, 0.09], [0.08, 0]], true);
}

/** The limestone frame with five tall lights over the doors. */
function front(k: Kit, wall: Face) {
  const d = 0.08;
  const face: Face = { at: (a, y, s) => wall.at(a, y, s + d), out: wall.out };
  const { a0, a1, top } = frameBox;
  k.wall("lime", face, rect(a0, a1, foot, top), [...rustandy.tall, ...rustandy.sides, rustandy.doors]);
  mounted(k, face, "RUSTANDY", 270.8, -6.44, 0.38, 0.405);
  if (!k.fine) return;
  // Side returns of the slab, then the outer fillet.
  k.frame("lime", face, [[a1, foot], [a1, top], [a0, top], [a0, foot]], [[-0.34, 0], [-0.34, 0.09], [-0.03, 0.09], [0, 0.05], [0, -d]]);
  // Broad piers either side of the middle three lights, and slim ones between.
  for (const [p0, p1] of [[267.22, 267.88], [273.82, 274.53]]) {
    k.block("lime", face, p0, p1, -4.95, 3.98, 0, 0.13, "bd");
    k.block("lime", face, p0 - 0.05, p1 + 0.05, floors.rustandy, -5.45, 0, 0.13, "b");
  }
  for (const z of [269.85, 271.85]) k.block("lime", face, z - 0.09, z + 0.09, -4.95, 3.98, 0, 0.1, "bd");
  k.block("lime", face, a0 + 0.34, a1 - 0.34, 3.98, 4.1, 0, 0.13, "b");
  // Moulded sill course.
  for (const [y0, y1, s] of [[-5.42, -5.36, 0.12], [-5.36, -5.02, 0.17], [-5.02, -4.95, 0.21]]) k.block("lime", face, a0 - 0.02, a1 + 0.02, y0, y1, 0, s, "b");
  // Sign panel, set in a shallow border.
  k.frame("lime", face, rect(268.4, 273.2, -6.88, -5.6), [[0, 0], [0, 0.05], [0.09, 0.05], [0.09, 0]], true);
  // Steel canopy across the doors and blades over the side lights.
  k.block("frame", face, 267.95, 273.65, -7.12, -6.98, -0.4, 1.35, "");
  k.block("frame", face, 267.95, 273.65, -7.2, -6.9, 1.35, 1.42, "");
  for (const z of [266.05, 275.55]) k.block("frame", face, z - 0.95, z + 0.95, -7.42, -7.32, -0.1, 0.62, "");
  // Doors: two pairs with a fixed light between and beside them.
  const back = -0.47;
  for (const a of [269.55, 272.05]) for (const s of [-0.5, 0.5]) {
    const m = a + s * 0.98;
    k.slab("frame", face, rect(m - 0.47, m + 0.47, floors.rustandy + 0.02, -7.78), back - 0.02, back + 0.05, [rect(m - 0.36, m + 0.36, floors.rustandy + 0.28, -7.9)]);
    k.rod("steel", [face.at(m - s * 0.7, -9.2, back + 0.05), face.at(m - s * 0.7, -9.2, back + 0.13), face.at(m - s * 0.7, -8.5, back + 0.13), face.at(m - s * 0.7, -8.5, back + 0.05)], 0.014, 6);
  }
  for (const a of [268.5, 270.8, 273.1]) k.block("frame", face, a - 0.04, a + 0.04, floors.rustandy, -7.13, back - 0.05, back + 0.06, "bud");
  for (const a of [267.55, 274.18]) {
    k.block("iron", face, a - 0.06, a + 0.06, -8.45, -7.95, 0.13, 0.27, "");
    k.block("lamp", face, a - 0.045, a + 0.045, -8.47, -8.45, 0.14, 0.26, "");
  }
}

/** Metal capitals as strokes in a box one unit high. Each stroke is a line of points, or a filled shape. */
const curve = (cx: number, cy: number, rx: number, ry: number, from: number, to: number): P2[] =>
  Array.from({ length: 11 }, (_, i) => {
    const t = ((from + ((to - from) * i) / 10) * Math.PI) / 180;
    return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry];
  });
const letters: Record<string, { strokes?: P2[][]; shapes?: P2[][]; wide: number }> = {
  R: { wide: 0.62, strokes: [[[0.09, 0], [0.09, 1]], [[0.09, 0.915], [0.34, 0.915], ...curve(0.34, 0.7, 0.2, 0.215, 90, -90), [0.09, 0.485]]], shapes: [[[0.26, 0.5], [0.44, 0.5], [0.62, 0], [0.43, 0]]] },
  U: { wide: 0.62, strokes: [[[0.09, 1], [0.09, 0.3], ...curve(0.31, 0.3, 0.22, 0.215, 180, 360), [0.53, 1]]] },
  S: { wide: 0.6, strokes: [[...curve(0.3, 0.7, 0.205, 0.215, 12, 270), ...curve(0.3, 0.285, 0.215, 0.2, 90, -168)]] },
  T: { wide: 0.58, strokes: [[[0.29, 0], [0.29, 0.9]], [[0, 0.915], [0.58, 0.915]]] },
  A: { wide: 0.66, shapes: [[[0, 0], [0.24, 1], [0.42, 1], [0.66, 0], [0.48, 0], [0.33, 0.7], [0.18, 0]], [[0.16, 0.2], [0.5, 0.2], [0.47, 0.35], [0.19, 0.35]]] },
  N: { wide: 0.64, strokes: [[[0.09, 0], [0.09, 1]], [[0.55, 0], [0.55, 1]]], shapes: [[[0, 1], [0.2, 1], [0.64, 0], [0.44, 0]]] },
  D: { wide: 0.62, strokes: [[[0.09, 0], [0.09, 1]], [[0.09, 0.085], [0.26, 0.085], ...curve(0.26, 0.5, 0.27, 0.415, -90, 90), [0.09, 0.915]]] },
  Y: { wide: 0.62, strokes: [[[0.31, 0], [0.31, 0.45]]], shapes: [[[0, 1], [0.19, 1], [0.4, 0.4], [0.22, 0.4]], [[0.62, 1], [0.43, 1], [0.22, 0.4], [0.4, 0.4]]] },
};
/** Plain bold letters standing off a wall, centred on `a`. */
function mounted(k: Kit, face: Face, text: string, a: number, y: number, high: number, pitch: number) {
  // On an east wall `a` runs from right to left.
  const s = face.out[0] > 0 ? -1 : 1;
  [...text].forEach((name, i) => {
    const { strokes = [], shapes = [], wide } = letters[name];
    const start = (i - (text.length - 1) / 2) * pitch;
    const put = ([u, v]: P2): P2 => [a + s * (start + (u - wide / 2) * high), y + v * high];
    const half = 0.085;
    for (const line of strokes) {
      const side = (sign: number) =>
        line.map(([u, v], n): P2 => {
          const [p, q] = [line[Math.max(0, n - 1)], line[Math.min(line.length - 1, n + 1)]];
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
          return [u - (sign * half * (q[1] - p[1])) / l, v + (sign * half * (q[0] - p[0])) / l];
        });
      const outline = [...side(1), ...side(-1).reverse()].map(put);
      if (k.fine) k.slab("iron", face, outline, 0.02, 0.05);
      else k.sheet("iron", face, outline, [], 0.05);
    }
    for (const shape of shapes) {
      if (k.fine) k.slab("iron", face, shape.map(put), 0.02, 0.05);
      else k.sheet("iron", face, shape.map(put), [], 0.05);
    }
  });
}

/** A dark metal and glass storey: panel, glass in bays of three and a low bar. */
function curtain(k: Kit, face: Face, a0: number, a1: number, posts: number[], glass: P2, top: number, foot: number) {
  const edges = [a0, ...posts, a1];
  k.sheet("frame", face, rect(a0, a1, glass[1], top));
  k.sheet("frame", face, rect(a0, a1, foot, glass[0]));
  k.sheet("glass", face, rect(a0, a1, glass[0], glass[1]), [], -0.02);
  if (!k.fine) return;
  for (let i = 1; i < edges.length; i++) {
    const [l, r] = [edges[i - 1], edges[i]];
    k.block("frame", face, r - 0.09, r + 0.09, foot, top, -0.02, 0.1, "b");
    if (i === 1) k.block("frame", face, l, l + 0.09, foot, top, -0.02, 0.1, "b");
    for (const t of [1 / 3, 2 / 3]) {
      const a = l + (r - l) * t;
      k.block("frame", face, a - 0.03, a + 0.03, glass[0], glass[1], -0.02, 0.06, "bud");
      k.block("frame", face, a - 0.006, a + 0.006, glass[1], top, 0, 0.012, "bud");
    }
  }
  const low = glass[0] + (glass[1] - glass[0]) * 0.2;
  k.block("frame", face, a0, a1, low - 0.03, low + 0.03, -0.02, 0.06, "b");
  for (const y of glass) k.block("frame", face, a0, a1, y - 0.05, y + 0.05, -0.02, 0.08, "b");
}

/** The bridge north to Engineering, with an open passage between it and the tower. */
function crossing(k: Kit) {
  const { x0, x1, z0, roof, top, glass, soffit, passage } = bridge;
  const z1 = tower.z0;
  const lid = top - 0.12;
  k.wall("stone", facing.W(x0), rect(z0, z1, 0.4, lid), rustandy.bridgeWestUpper);
  k.wall("stone", facing.E(x1), rect(z0, z1, -4.25, lid), rustandy.bridgeEast);
  k.sheet("stone", facing.N(z0), rect(x0, x1, foot, lid));
  k.floor("membrane", rect(x0 + 0.35, x1 - 0.35, z0 + 0.35, z1), roof);
  k.run("flashing", [[x0, z1], [x0, z0], [x1, z0], [x1, z1]], [[0, lid - 0.02], [0.05, lid], [0.05, top], [-0.35, top + 0.03], [-0.35, roof]], { ends: false });
  // Dark metal storey on the west side, a step in front of the stone.
  const west = facing.W(glass);
  const posts = [238.8, 241.8, 244.85, 247.9, 250.9, 253.9, 256.95, 260];
  curtain(k, west, z0, z1, posts, [-3.95, -0.72], 0.5, -4.05);
  k.floor("membrane", rect(glass, x0, z0, z1), 0.46);
  k.run("flashing", [[glass, z1], [glass, z0]], [[0, 0.43], [0.1, 0.45], [0.1, 0.6], [-0.3, 0.62]], { ends: false });
  // Smooth limestone band and a flat dark soffit.
  k.run("lime", [[glass, z1], [glass, z0]], [[0, soffit], [0.1, soffit], [0.1, -4.08], [0, -4.04]], { ends: false });
  k.run("lime", [[x1, z0], [x1, z1]], [[0, soffit], [0.06, soffit], [0.06, -4.27], [0, -4.23]], { ends: false });
  k.floor("frame", rect(glass - 0.1, x1 + 0.06, passage, z1), soffit, [], true);
  if (k.fine) {
    for (let z = passage + 0.6; z < z1; z += 0.6) k.box("mouth", glass, x1, soffit - 0.004, soffit, z, z + 0.015, "u");
    for (let x = 620; x < 638; x += 3.4) for (const z of [255, 259.4]) k.box("lamp", x - 0.09, x + 0.09, soffit - 0.01, soffit, z - 0.09, z + 0.09, "u");
  }
  // North of the passage the ground floor is closed, with tall dark windows.
  const [l, r] = [glass + 0.7, x1 - 0.7];
  const low = facing.S(passage);
  k.wall("stone", low, rect(l, r, foot, soffit), [{ a: 623, w: 4.6, y0: -9.2, y1: -5.5, set: 0.2, cols: 5, rows: [-6.2], trim: null }]);
  k.wall("stone", facing.W(l), rect(z0, passage, foot, soffit), [{ a: 248, w: 5.6, y0: -9.3, y1: -5.2, set: 0.2, cols: 6, rows: [-7.8, -6.1], trim: null }, { a: 241, w: 4.6, y0: -9.3, y1: -5.2, set: 0.2, cols: 5, rows: [-7.8, -6.1], trim: null }]);
  k.sheet("stone", facing.E(r), rect(z0, passage, foot, soffit));
  k.floor("cast", rect(glass, x1, z0, passage), soffit, [], true);
  // A steel bench on the passage wall and a doorway lamp.
  if (k.fine) {
    wallLamp(k, facing.N(z1), 622.9, -6.7);
    wallLamp(k, facing.N(z1), 639.4, -6.7);
  }
}

/** The low block between the tower and the wing, with a glazed bay on each side. */
function neckWalls(k: Kit) {
  const { x0, x1, z1, roof, top } = neck;
  const z0 = tower.z1;
  const lid = top - 0.12;
  const slope = (z: number) => 4.85 + 0.5006 * (z - 290.23) - 0.2;
  for (const face of [facing.W(x0), facing.E(x1)]) {
    const outline: P2[] = [[z0, -0.4], [281.2, -0.4], [z1, slope(z1)], [z1, lid], [z0, lid]];
    k.wall("stone", face, outline, [{ a: 279.98, w: 1.28, y0: 1.14, y1: 2.81, set: 0.2, cols: 2, rows: 1, trim: { mat: "lime", side: 0.16, head: 0.3, proud: 0.04, foot: 0 } }]);
    if (!k.fine) continue;
    // Flashing steps up the tiles in small stairs.
    for (let z = 281.4; z < z1; z += 0.36) k.block("copper", face, z, z + 0.4, slope(z) + 0.1, slope(z) + 0.52, 0, 0.012);
  }
  k.floor("membrane", rect(x0 + 0.3, x1 - 0.3, z0, z1), roof);
  k.sheet("stone", facing.S(z1), rect(x0, x1, slope(z1), lid));
  k.run("flashing", [[x1, z0], [x1, z1], [x0, z1], [x0, z0]], [[0, lid - 0.02], [0.05, lid], [0.05, top], [-0.3, top + 0.03], [-0.3, roof]], { ends: false });
  // Glazed bays set back between the stone walls.
  for (const [face, x, back] of [[facing.W(617.2), 617.2, x0], [facing.E(641.3), 641.3, x1]] as const) {
    const [a0, a1] = [z0, 282.1];
    curtain(k, face, a0, a1, [], [-4, -1.05], 0.4, -4.05);
    k.sheet("lime", face, rect(a0, a1, -5.14, -4.05), [], 0.06);
    k.floor("lime", rect(Math.min(x, x + (x < 630 ? -0.06 : 0.06)), Math.max(x, x + (x < 630 ? -0.06 : 0.06)), a0, a1), -5.14, [], true);
    k.wall("frame", face, rect(a0, a1, foot, -5.14), [{ a: 280.2, w: 2.9, y0: floors.rustandy, y1: -5.56, set: 0.1, cols: 3, rows: [-7.11], trim: null } as Opening]);
    k.floor("membrane", rect(Math.min(x, back), Math.max(x, back), a0, 281.2), 0.42);
    k.run("flashing", x < 630 ? [[x, a1], [x, a0]] : [[x, a0], [x, a1]], [[0, 0.35], [0.08, 0.37], [0.08, 0.5], [-0.2, 0.52]], { ends: false });
  }
}

/** Two small concrete sheds with tiled lean-to roofs beside the passage: stairs down to the service level. */
function sheds(k: Kit) {
  for (const { x0, x1, z0, z1, high, low } of [
    { x0: 610.1, x1: 614, z0: 246, z1: 251.4, high: -3.62, low: -6.32 },
    { x0: 646.2, x1: 651, z0: 254.5, z1: 258.9, high: -4.02, low: -6.12 },
  ]) {
    const y = (z: number) => high + ((low - high) * (z - z0)) / (z1 - z0);
    const side: P2[] = [[z0, foot], [z1, foot], [z1, y(z1) - 0.1], [z0, y(z0) - 0.1]];
    k.sheet("concrete", facing.W(x0), side);
    k.sheet("concrete", facing.E(x1), side);
    k.sheet("concrete", facing.N(z0), rect(x0, x1, foot, y(z0) - 0.1));
    k.wall("concrete", facing.S(z1), rect(x0, x1, foot, y(z1) - 0.1));
    const [a, b] = [z0 - 0.15, z1 + 0.35];
    k.tiles([[x0 - 0.15, y(a), a], [x1 + 0.15, y(a), a], [x1 + 0.15, y(b), b], [x0 - 0.15, y(b), b]]);
    k.covers([x0 - 0.15, y(b), b], [x1 + 0.15, y(b), b], [0, (high - low) / (z1 - z0), -1]);
    for (const face of [facing.W(x0), facing.E(x1)]) k.rake(face, [a, y(a)], [b, y(b)], 0.18, 0.18);
    k.box("frame", x0 - 0.15, x1 + 0.15, y(a) - 0.2, y(a) + 0.05, a - 0.04, a);
    // A timber door on the low side.
    if (k.fine) k.block("timber", facing.S(z1), (x0 + x1) / 2 - 0.55, (x0 + x1) / 2 + 0.55, -10.2, y(z1) - 0.75, 0, 0.05);
  }
}

function roofPlant(k: Kit) {
  const y = tower.roof;
  k.box("stone", 621.8, 625.8, y, 9.65, 274.8, 278.1);
  k.box("flashing", 621.7, 625.9, 9.65, 9.75, 274.7, 278.2);
  for (const [x0, x1, z0, z1, h] of [[618.5, 621.6, 266.4, 268.7, 0.75], [629.5, 632.5, 268, 270.2, 0.95], [634.5, 636, 272.4, 274, 0.7]]) {
    k.box("plant", x0, x1, y + 0.15, y + h, z0, z1, "");
    if (!k.fine) continue;
    k.box("frame", x0 + 0.1, x1 - 0.1, y, y + 0.15, z0 + 0.1, z1 - 0.1, "ud");
    k.turn("frame", (x0 + x1) / 2, (z0 + z1) / 2, [[0.5, y + h], [0.5, y + h + 0.05], [0, y + h + 0.05]], 14);
  }
  if (!k.fine) return;
  for (const [x, z] of [[616, 271], [627, 266], [639, 266], [641, 274], [626.5, 246], [633, 252], [629, 241]] as const) {
    const base = z < 263 ? bridge.roof : y;
    k.turn("plant", x, z, [[0.09, base], [0.09, base + 0.4], [0.15, base + 0.42], [0.15, base + 0.5], [0, base + 0.55]], 10);
  }
  k.box("plant", 627.8, 630.4, bridge.roof + 0.1, bridge.roof + 1.5, 255.2, 257.4, "");
  k.box("plant", 632, 634.4, bridge.roof + 0.1, bridge.roof + 0.9, 256, 258.6, "");
}
