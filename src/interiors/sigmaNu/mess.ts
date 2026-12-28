import type { Litter } from "../../empties.ts";
import { S } from "../../leeds/interior/plan.ts";
import type { Art, Builder } from "../build.ts";
import type { P3 } from "../collider.ts";
import { Piece } from "../parts.ts";
import type { Skin } from "../skins.ts";
import { DESK, DOOR, FLOOR as F, ROOM as R, STAGE, tables } from "./plan.ts";

// The morning after, invented. Nothing here stops the walker, and solid rubbish keeps to the edges of the paths.
// Everything is loose or a decal, so it takes no room in the light picture.
const K = {
  card: { color: 0xb08a5c, rough: 0.95, fiber: 0.15 }, inside: { color: 0xc9aa7c, rough: 0.95, fiber: 0.15 },
  crust: { color: 0xb87333, rough: 0.9, fiber: 0.3 }, cheese: { color: 0xdca648, rough: 0.45 }, meat: { color: 0x8c2a1c, rough: 0.5 },
  paper: { color: 0xe4dfd2, rough: 1 }, used: { color: 0xc9ab7c, rough: 1 }, plate: { color: 0xe9e6dc, rough: 0.7 },
} satisfies Record<string, Skin>;

type Draw = Art["draw"];
/** The same numbers every time, or the baked light would not fit. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A soft-edged pool with drops round it, darker along its rim where it dried. */
const pool = (fill: string, rim: string, seed: number): Draw => (c, w) => {
  const r = dice(seed), waves = [2, 3, 5, 7].map((n) => [n, 0.13 / n ** 0.6, r() * 7]);
  c.lineJoin = "round";
  const blob = (x: number, y: number, size: number) => {
    c.beginPath();
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * 2 * Math.PI, d = size * waves.reduce((sum, [n, high, from]) => sum + high * Math.sin(a * n + from), 1);
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    c.closePath();
    [c.fillStyle, c.strokeStyle, c.lineWidth] = [fill, rim, Math.max(1, size * 0.045)];
    c.fill();
    c.stroke();
  };
  blob(w * 0.5, w * 0.5, w * 0.29);
  for (let i = 0; i < 13; i++) {
    const a = r() * 7, d = w * (0.38 + r() * 0.07);
    blob(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d, w * (0.006 + r() * 0.02));
  }
};
const beer = pool("rgba(92,54,14,0.42)", "rgba(58,31,8,0.6)", 77);
const sauce = pool("rgba(140,28,12,0.86)", "rgba(92,16,8,0.9)", 4021);
const grease = pool("rgba(84,50,16,0.5)", "rgba(84,50,16,0.25)", 913);
/** Rings left by wet cans. */
const rings: Draw = (c, w) => {
  const r = dice(1553);
  for (let i = 0; i < 9; i++) {
    const from = r() * 7;
    c.strokeStyle = `rgba(48,24,8,${0.35 + r() * 0.35})`;
    c.lineWidth = w * (0.007 + r() * 0.01);
    c.beginPath();
    c.arc(w * (0.14 + r() * 0.72), w * (0.14 + r() * 0.72), w * 0.082, from, from + 3.8 + r() * 2.4);
    c.stroke();
  }
};
/** Black heel marks and dried mud. */
const scuffs: Draw = (c, w) => {
  const r = dice(208);
  c.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const x = w * (0.15 + r() * 0.6), y = w * (0.12 + r() * 0.75), a = -0.5 + r(), long = w * (0.05 + r() * 0.16);
    c.strokeStyle = `rgba(30,22,16,${0.22 + r() * 0.4})`;
    c.lineWidth = w * (0.004 + r() * 0.013);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + long * 0.5, y + long * a, x + long, y + long * a * 0.6);
    c.stroke();
  }
};

export function mess(b: Builder, litter: Litter) {
  const roll = dice(1869), TOP = F + 0.75, DESKTOP = F + DESK.high;
  /** What already lies there: middle, height and reach. */
  const taken: [x: number, y: number, z: number, reach: number][] = [];
  const pictures = new Map<Draw, number>(), layer = { next: 0 };
  /** A flat stain. Each kind is drawn once and used again. No two share a height, so none flicker. */
  const stain = (draw: Draw, x: number, y: number, z: number, size: number, yaw = 0) => {
    const u: P3 = [Math.cos(yaw) * size, 0, -Math.sin(yaw) * size], v: P3 = [-Math.sin(yaw) * size, 0, -Math.cos(yaw) * size];
    const middle: P3 = [x, y + 0.002 + (layer.next++ % 12) * 0.0004, z], id = pictures.get(draw);
    if (id === undefined) {
      b.picture(S.ink, middle, u, v, 256 / size, draw);
      return void pictures.set(draw, b.arts.length - 1);
    }
    const at = (s: number, t: number): P3 => [middle[0] + u[0] * s + v[0] * t, middle[1], middle[2] + u[2] * s + v[2] * t];
    b.face(S.ink, [at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5)], "art", [[id, 0], [id + 0.5, 0], [id + 0.5, 1], [id, 1]]);
  };
  const slice = (x: number, y: number, z: number, yaw: number) => {
    const p = new Piece(b, x, y, z, yaw);
    p.sheet(K.cheese, [[[-0.008, 0.008, -0.11], [0.008, 0.008, -0.11]], [[-0.06, 0.012, 0.06], [0.06, 0.012, 0.06]]], 0.01);
    p.tube(K.crust, [[-0.064, 0.014, 0.066], [0, 0.016, 0.078], [0.064, 0.014, 0.066]], 0.013, 7);
    for (const [u, w] of [[-0.02, 0.03], [0.025, 0], [0, -0.05]]) p.drum(K.meat, u, w, 0.013, 0.02, 0.015, 9);
  };
  const crust = (x: number, y: number, z: number, yaw: number) =>
    new Piece(b, x, y, z, yaw).tube(K.crust, [[-0.06, 0.013, 0.012], [-0.01, 0.015, -0.004], [0.055, 0.013, 0.014]], 0.013, 7);
  const napkin = (x: number, y: number, z: number, skin: Skin = K.paper) => {
    const p = new Piece(b, x, y, z, roll() * 7);
    p.sheet(skin, [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j): P3 => {
      const inner = i % 3 && j % 3;
      return [(i - 1.5) * 0.036 + (roll() - 0.5) * 0.024, inner ? 0.028 + roll() * 0.034 : 0.005 + roll() * 0.016, (j - 1.5) * 0.036 + (roll() - 0.5) * 0.024];
    })), 0.002);
    taken.push([x, y, z, 0.07]);
  };
  const paperPlate = (x: number, y: number, z: number) => {
    new Piece(b, x, y, z).drum(K.plate, 0, 0, 0.001, 0.009, 0.115, 20);
    stain(sauce, x + 0.01, y + 0.009, z, 0.15, x * 9);
    crust(x + 0.02, y + 0.012, z - 0.03, z * 5);
    taken.push([x, y, z, 0.12]);
  };
  /** A pizza box, 40 cm square. Its lid hangs open at the back, or is shut. */
  const box = (x: number, y: number, z: number, yaw: number, open: boolean) => {
    const p = new Piece(b, x, y, z, yaw), h = 0.2, high = 0.042;
    taken.push([x, y, z, 0.28]);
    stain(grease, x, y + (open ? 0.006 : high), z, 0.33, yaw);
    if (!open) return void p.box(K.card, -h, h, 0.001, high, -h, h, "d");
    p.box(K.inside, -h, h, 0.001, 0.006, -h, h, "d");
    for (const s of [-h, h]) p.box(K.card, s - 0.003, s + 0.003, 0, high, -h, h).box(K.card, -h, h, 0, high, s - 0.003, s + 0.003);
    p.sheet(K.card, [[[-h, high, h], [h, high, h]], [[-h, high + 0.21, h + 0.07], [h, high + 0.2, h + 0.07]], [[-h, high + 0.37, h + 0.12], [h, high + 0.35, h + 0.13]]], 0.005);
    slice(x - 0.07, y + 0.012, z + 0.02, yaw + 0.6);
    crust(x + 0.1, y + 0.012, z - 0.07, yaw + 1.2), crust(x + 0.07, y + 0.012, z + 0.1, yaw - 0.4);
  };
  /** Empties in a rectangle, clear of each other and of what lies there. `down` is the share on its side. */
  const empties = (y: number, x0: number, x1: number, z0: number, z1: number, count: number, down: number) => {
    for (let left = count, tries = count * 30; left > 0 && tries > 0; tries--) {
      const pick = roll(), kind = pick < 0.42 ? "can" : pick < 0.76 ? "bottle" : "cup", fallen = roll() < down;
      const reach = fallen ? (kind === "bottle" ? 0.13 : 0.08) : 0.05;
      const x = x0 + reach + roll() * (x1 - x0 - 2 * reach), z = z0 + reach + roll() * (z1 - z0 - 2 * reach);
      if (taken.some(([a, h, c, r]) => Math.abs(h - y) < 0.1 && Math.hypot(a - x, c - z) < r + reach)) continue;
      left--, taken.push([x, y, z, reach]);
      litter(kind, x, y, z, roll() * 2 * Math.PI, fallen);
    }
  };

  tables.forEach(([x, z], i) => {
    // The pancake plate and the judges' card were here first.
    taken.push([x - 0.5, TOP, z + 0.05, 0.14], [x + 1.01, TOP, z, 0.18]);
    const wall = z < STAGE.z ? -1 : 1;
    // Lids open toward the wall, so the aisle looks into the box.
    if (i !== 2) box(x + 0.12, TOP, z - wall * 0.06, (wall > 0 ? 0 : Math.PI) + 0.12, i !== 1);
    else [-0.1, 0.22].forEach((d) => paperPlate(x + d, TOP, z + d * 0.6));
    stain(beer, x + 0.62, TOP, z + 0.12, 0.6, i * 2);
    stain(rings, x - 0.85, TOP, z - 0.05, 0.5, i), stain(rings, x + 0.55, TOP, z - 0.18, 0.5, i + 2);
    stain(sauce, x - 0.24, TOP, z - 0.3, 0.17, i * 3);
    slice(x - 0.76, TOP + 0.004, z - 0.32, i * 1.7);
    taken.push([x - 0.76, TOP, z - 0.32, 0.13]);
    napkin(x + 0.55, TOP, z + 0.3), napkin(x - 0.24, TOP, z + 0.34, K.used);
    empties(TOP, x - 1.16, x + 1.16, z - 0.44, z + 0.44, 9, 0.25);
    // Under the table, between its feet.
    stain(beer, x + 0.2, F, z, 0.8, i);
    empties(F, x - 0.75, x + 0.75, z - 0.35, z + 0.35, 3, 0.7);
  });
  // Both edges of the aisle, clear of the seats and of the way in, which lies a little north of the show's middle.
  for (const side of [-1, 1]) {
    const edge = side < 0 ? DOOR.z - 0.69 : STAGE.z + 0.9;
    box(side < 0 ? -693.6 : -692.1, F, edge, side < 0 ? Math.PI - 0.1 : 0.1, side < 0);
    paperPlate(side < 0 ? -691.4 : -694.3, F, edge);
    for (const x of [-695.4, -692.9, -690.9]) napkin(x + side * 0.2, F, edge + side * 0.06, side < 0 ? K.paper : K.used);
    crust(-694.9, F, edge - side * 0.12, side), slice(-690.7, F + 0.004, edge, side * 2);
    taken.push([-694.9, F, edge - side * 0.12, 0.09], [-690.7, F, edge, 0.13]);
    empties(F, -696, -690.3, edge - 0.17, edge + 0.17, 9, 0.65);
  }
  // Flat dirt may lie on the path itself.
  for (const [x, z, size, yaw] of [[-694.7, -114.6, 1.3, 0.3], [-692.4, -115.1, 1.1, 2], [-690.4, -114.6, 1.2, 4], [-689.7, -117.2, 1.1, 1.4], [-689.7, -112.6, 1.1, 5]]) stain(scuffs, x, F, z, size, yaw);
  for (const [x, z, size, yaw] of [[-693.3, -115.2, 1, 0], [-691.2, -114.3, 0.8, 2], [-695.6, -114.2, 0.7, 4], [-690.1, -116.3, 0.9, 1]]) stain(beer, x, F, z, size, yaw);
  stain(sauce, -692.5, F, -115.4, 0.3, 1);
  // Drifts along the walls and by the posts. The two inner doors stay clear.
  empties(F, -696.7, -691, R.n + 0.06, R.n + 0.55, 9, 0.5);
  empties(F, -696.7, -692.4, R.s - 0.55, R.s - 0.06, 7, 0.5);
  empties(F, R.w + 0.06, R.w + 0.6, R.n + 0.6, -116.3, 6, 0.5);
  for (const z of [-117.5, -112.1]) empties(F, -691.02, -690.6, z - 0.45, z + 0.45, 4, 0.4);
  // The officers' desk, between the lectern and the pancakes, and the ends of the mantel.
  for (const side of [-1, 1]) {
    const z = DESK.z + side * 1.05;
    stain(beer, DESK.w + 0.36, DESKTOP, z, 0.55, side), stain(rings, DESK.w + 0.3, DESKTOP, z + side * 0.2, 0.45, side * 2);
    napkin(DESK.w + 0.2, DESKTOP, z - side * 0.3);
    empties(DESKTOP, DESK.w + 0.04, DESK.e - 0.04, z - 0.6, z + 0.6, 5, 0.2);
    for (const d of [1.2, 1.36, 1.5]) litter(d === 1.36 ? "can" : "bottle", R.e - 0.36, F + 1.2, DESK.z + side * d, d * 9);
  }
}
