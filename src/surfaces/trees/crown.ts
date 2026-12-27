import { Vector3 } from "three/webgpu";

// Light and colour inside a crown, worked out once while a tree is grown. Every level of detail and the far pictures
// read the same numbers, so a bough keeps its light when its tree changes models, and nothing is added to a frame.

export type Spray = { at: Vector3; along: Vector3; size: number; open: number; out: Vector3 };
export type Lit = {
  /** 0 buried in leaves, 1 under open sky. */
  light: number;
  /** 0 to 1, spread evenly over the tree. Neighbors on a bough are alike. */
  tone: number;
  /** The way most light arrives from. */
  toward: Vector3;
};

/** Cells along the longest side of a crown. */
const CELLS = 22;
/** Share of a spray's square that stops light: its leaves cover about half and stand at all angles. */
const STOPS = 0.22;
const ROUND = 14;

// Directions spread evenly over a ball.
const rays = Array.from({ length: ROUND }, (_, i) => {
  const y = 1 - (2 * i + 1) / ROUND;
  const flat = Math.sqrt(1 - y * y);
  const angle = i * Math.PI * (3 - Math.sqrt(5));
  return { x: Math.cos(angle) * flat, y, z: Math.sin(angle) * flat, sky: y > -0.2 ? 0.35 + 0.65 * Math.max(0, y) : 0 };
});
const wholeSky = rays.reduce((sum, ray) => sum + ray.sky, 0);

export function lightCrown(sprays: Spray[], random: () => number): Lit[] {
  if (!sprays.length) return [];
  const middles = new Float32Array(sprays.length * 3);
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  sprays.forEach(({ at, along, size }, i) => {
    const p = [at.x + along.x * size * 0.5, at.y + along.y * size * 0.5, at.z + along.z * size * 0.5];
    for (let k = 0; k < 3; k++) {
      middles[i * 3 + k] = p[k];
      low[k] = Math.min(low[k], p[k]);
      high[k] = Math.max(high[k], p[k]);
    }
  });
  const cell = Math.max(high[0] - low[0], high[1] - low[1], high[2] - low[2], 0.1) / CELLS;
  const [wide, tall, deep] = low.map((from, k) => Math.floor((high[k] - from) / cell) + 1);
  const leaves = new Float32Array(wide * tall * deep);
  sprays.forEach(({ size }, i) => {
    const x = Math.floor((middles[i * 3] - low[0]) / cell);
    const y = Math.floor((middles[i * 3 + 1] - low[1]) / cell);
    const z = Math.floor((middles[i * 3 + 2] - low[2]) / cell);
    leaves[(z * tall + y) * wide + x] += (size * size * STOPS) / (cell * cell);
  });

  // How much of the sky each spray sees through the leaves around it, and from which side. Sprays within half a cell of
  // each other see the same, so they share one look.
  const looks = new Map<number, { sky: number; toward: Vector3 }>();
  const look = (hx: number, hy: number, hz: number) => {
    const px = hx / 2 + 0.25;
    const py = hy / 2 + 0.25;
    const pz = hz / 2 + 0.25;
    const toward = new Vector3();
    let seen = 0;
    for (const ray of rays) {
      let thick = 0;
      // Begin one cell out, so a spray does not shade itself. Past this thickness next to nothing comes through.
      for (let s = 1; thick < 4; s++) {
        const x = Math.floor(px + ray.x * s);
        const y = Math.floor(py + ray.y * s);
        const z = Math.floor(pz + ray.z * s);
        if (x < 0 || y < 0 || z < 0 || x >= wide || y >= tall || z >= deep) break;
        thick += leaves[(z * tall + y) * wide + x];
      }
      const through = Math.exp(-thick);
      seen += (through * ray.sky) / wholeSky;
      toward.x += ray.x * through;
      toward.y += ray.y * through;
      toward.z += ray.z * through;
    }
    return { sky: seen, toward: toward.normalize() };
  };
  const sky = new Float32Array(sprays.length);
  let sum = 0;
  const lit = sprays.map(({ out }, i): Lit => {
    const hx = Math.floor(((middles[i * 3] - low[0]) / cell) * 2);
    const hy = Math.floor(((middles[i * 3 + 1] - low[1]) / cell) * 2);
    const hz = Math.floor(((middles[i * 3 + 2] - low[2]) / cell) * 2);
    const key = (hz * 64 + hy) * 64 + hx;
    let found = looks.get(key);
    if (!found) looks.set(key, (found = look(hx, hy, hz)));
    sum += sky[i] = found.sky;
    // Mostly the round of the crown, bent by its gaps and boughs.
    const toward = found.toward.clone().multiplyScalar(0.7).add(out);
    if (toward.lengthSq() < 1e-6) toward.copy(out);
    return { light: 0, tone: 0, toward: toward.normalize() };
  });
  const usual = Math.max(1e-4, sum / sprays.length);

  // Slow waves through the crown give whole boughs a tone of their own. Some chance is left for single sprays.
  const waves = Array.from({ length: 4 }, () => ({
    d: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize().multiplyScalar((4 + random() * 5) / (cell * CELLS * 0.5)),
    phase: random() * Math.PI * 2,
  }));
  const wave = Float32Array.from(sprays, ({ at }) => {
    let value = (random() - 0.5) * 2.6;
    for (const { d, phase } of waves) value += Math.sin(at.dot(d) + phase);
    return value;
  });
  // By rank, so every tone is as common as before and the tree keeps its mean colour.
  const order = Uint32Array.from(sprays, (_, i) => i).sort((a, b) => wave[a] - wave[b]);
  order.forEach((i, rank) => (lit[i].tone = (rank + 0.5) / sprays.length));
  // Move light between boughs and hollows, and keep the crown about as bright as its shape alone would make it.
  const raw = sprays.map(({ open }, i) => open * (0.5 + 0.5 * Math.min(2, sky[i] / usual)));
  const total = (list: number[]) => list.reduce((all, value) => all + value, 0);
  const gain = total(sprays.map(({ open }) => open)) / Math.max(1e-4, total(raw));
  raw.forEach((value, i) => (lit[i].light = Math.min(1, value * gain)));
  return lit;
}
