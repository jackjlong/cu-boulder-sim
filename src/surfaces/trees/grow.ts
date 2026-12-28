import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three/webgpu";
import { lightCrown, type Lit } from "./crown.ts";

// Tree shapes. Broadleaf branches grow toward points scattered in a crown, which gives natural forks. Conifers are laid
// out whorl by whorl. Lengths are metres for a tree of the species' usual height; instances scale them.

export type Species = "ash" | "maple" | "locust" | "elm" | "oak" | "linden" | "pine" | "spruce" | "lilac";
export type Broad = Exclude<Species, "pine" | "spruce">;
export type TreeModel = { height: number; radius: number; levels: { wood: BufferGeometry; leaves: BufferGeometry }[] };

type Random = () => number;
export function randomFrom(seed: number): Random {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Node = { p: Vector3; parent: number; r: number; tips: number };
type Card = {
  at: Vector3;
  along: Vector3;
  face: Vector3;
  size: number;
  cell: number;
  /** 0 deep in the crown, 1 at its surface. */
  open: number;
  out: Vector3;
};
/** A card with its light and colour. Lighter models copy these from the full one. */
type LitCard = Card & Lit;

type Broadleaf = {
  height: number;
  radius: number;
  /** Bottom of the crown as a share of the height. */
  base: number;
  trunk: number;
  points: number;
  cards: number;
  size: number;
  cells: number[];
  /** Below 1 makes the crown widest low down, above 1 high up. */
  belly: number;
  lumps: number;
  stems?: number;
  /** Great limbs that the trunk splits into, how far each leans out for a metre up, and their length as a share of the height. */
  limbs?: [count: number, lean: number, length: number];
  droop: number;
};

// An elm is a vase: a few limbs climb side by side, arch over and hang at their ends. An oak's stout limbs reach out level from
// a short trunk. A linden is a dense egg on one straight stem.
const broadleaf: Record<Broad, Broadleaf> = {
  ash: { height: 12, radius: 4.6, base: 0.25, trunk: 0.2, points: 1100, cards: 9000, size: 0.74, cells: [0, 1], belly: 0.85, lumps: 0.3, droop: 0.1 },
  maple: { height: 10.5, radius: 3.5, base: 0.17, trunk: 0.16, points: 900, cards: 7200, size: 0.64, cells: [4, 5], belly: 0.75, lumps: 0.2, droop: 0 },
  locust: { height: 10, radius: 4.6, base: 0.27, trunk: 0.15, points: 800, cards: 6100, size: 0.74, cells: [6, 7], belly: 1.15, lumps: 0.4, droop: 0.25 },
  elm: { height: 13, radius: 5.2, base: 0.32, trunk: 0.23, points: 1000, cards: 7800, size: 0.78, cells: [2], belly: 1.35, lumps: 0.3, limbs: [4, 0.45, 0.36], droop: 0.2 },
  oak: { height: 11.5, radius: 5, base: 0.2, trunk: 0.23, points: 950, cards: 7200, size: 0.8, cells: [3], belly: 0.95, lumps: 0.28, limbs: [5, 1.5, 0.24], droop: 0 },
  linden: { height: 11, radius: 3.8, base: 0.16, trunk: 0.18, points: 950, cards: 7600, size: 0.68, cells: [12, 13], belly: 0.72, lumps: 0.16, droop: 0.08 },
  lilac: { height: 3.6, radius: 1.75, base: 0.04, trunk: 0.05, points: 420, cards: 3300, size: 0.42, cells: [12, 13], belly: 0.95, lumps: 0.28, stems: 6, droop: 0.05 },
};

/** How a grown model stands: its height and crown radius in metres, and the share of the height below which a twentieth of its
 * leaves hang, which is called the foot of the crown. */
export const stance: Record<Species, { height: number; radius: number; foot: number }> = {
  ash: { height: broadleaf.ash.height, radius: broadleaf.ash.radius, foot: 0.33 },
  maple: { height: broadleaf.maple.height, radius: broadleaf.maple.radius, foot: 0.24 },
  locust: { height: broadleaf.locust.height, radius: broadleaf.locust.radius, foot: 0.37 },
  elm: { height: broadleaf.elm.height, radius: broadleaf.elm.radius, foot: 0.345 },
  oak: { height: broadleaf.oak.height, radius: broadleaf.oak.radius, foot: 0.25 },
  linden: { height: broadleaf.linden.height, radius: broadleaf.linden.radius, foot: 0.245 },
  lilac: { height: broadleaf.lilac.height, radius: broadleaf.lilac.radius, foot: 0.165 },
  pine: { height: 9.6, radius: 3.7, foot: 0.15 },
  spruce: { height: 9, radius: 2.45, foot: 0.04 },
};

const up = new Vector3(0, 1, 0);
const spread = (random: Random, amount: number) =>
  new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(2 * amount);

function crownShape(spec: Broadleaf, random: Random) {
  // A few slow waves around the crown make lobes, so no outline is a clean egg.
  const waves = Array.from({ length: 7 }, () => ({
    d: new Vector3(random() - 0.5, (random() - 0.5) * 0.9, random() - 0.5).normalize().multiplyScalar(2.2 + random() * 3.2),
    phase: random() * 6.28,
  }));
  const middle = spec.height * (spec.base + (1 - spec.base) * 0.46);
  const half = (spec.height * (1 - spec.base)) / 2;
  const reach = (direction: Vector3) => {
    let lump = 0;
    for (const w of waves) lump += Math.sin(direction.dot(w.d) + w.phase);
    return 1 + (spec.lumps * lump) / 3.2;
  };
  return {
    middle,
    /** Distance from the crown centre as a share of the distance to its surface that way. */
    depth(p: Vector3) {
      const y = (p.y - middle) / (half * (p.y > middle ? 1.08 : 0.92));
      const wide = spec.radius * (1 + (spec.belly - 1) * y * 0.55);
      const d = new Vector3(p.x / wide, y, p.z / wide);
      const length = d.length();
      return length < 1e-4 ? 0 : length / reach(d.normalize());
    },
    half,
  };
}

function growBroadleaf(spec: Broadleaf, random: Random) {
  const crown = crownShape(spec, random);
  const points: Vector3[] = [];
  while (points.length < spec.points) {
    const p = new Vector3(
      (random() * 2 - 1) * spec.radius * 1.35,
      crown.middle + (random() * 2 - 1) * crown.half * 1.25,
      (random() * 2 - 1) * spec.radius * 1.35,
    );
    const depth = crown.depth(p);
    if (depth > 1 || p.y < 0.25 || random() > 0.15 + depth * depth) continue;
    points.push(p);
  }
  const nodes: Node[] = [{ p: new Vector3(), parent: -1, r: 0, tips: 0 }];
  const step = spec.height * 0.032;
  const stems = spec.stems ?? 1;
  for (let s = 0; s < stems; s++) {
    let parent = 0;
    const lean = spread(random, stems > 1 ? 0.75 : 0.07).setY(1);
    const p = new Vector3();
    const length = spec.height * (stems > 1 ? 0.25 : spec.base + 0.16);
    for (let y = 0; y < length; y += step) {
      lean.add(spread(random, 0.07)).setY(1);
      p.addScaledVector(lean.clone().normalize(), step);
      nodes.push({ p: p.clone(), parent, r: 0, tips: 0 });
      parent = nodes.length - 1;
    }
  }
  const [limbs, lean, long] = spec.limbs ?? [0, 0, 0];
  const round = limbs ? random() * 6.28 : 0;
  for (let k = 0; k < limbs; k++) {
    // They leave the trunk one above the other, not all from one point.
    let parent = nodes.length ? Math.max(1, Math.round(((spec.base + 0.02 + 0.12 * (k / limbs)) * spec.height) / step)) : 0;
    const angle = round + (k / limbs) * 6.28 + (random() - 0.5) * 0.7;
    const way = new Vector3(Math.cos(angle) * lean, 1, Math.sin(angle) * lean).normalize();
    const p = nodes[parent].p.clone();
    for (let gone = 0; gone < spec.height * long * (0.8 + random() * 0.4); gone += step) {
      way.add(spread(random, 0.1)).normalize();
      p.addScaledVector(way, step);
      nodes.push({ p: p.clone(), parent, r: 0, tips: 0 });
      parent = nodes.length - 1;
    }
  }
  // Each point pulls the branch nearest to it. A point is spent once a branch arrives.
  const nearest = points.map(() => ({ node: 0, d: Infinity }));
  const alive = points.map(() => true);
  const meet = (from: number) => {
    for (let i = 0; i < points.length; i++) {
      if (!alive[i]) continue;
      for (let n = from; n < nodes.length; n++) {
        const d = points[i].distanceToSquared(nodes[n].p);
        if (d < nearest[i].d) nearest[i] = { node: n, d };
      }
    }
  };
  meet(0);
  const kill = (step * 1.7) ** 2;
  const seen = new Map<string, number>();
  for (let round = 0; round < 90; round++) {
    const pull = new Map<number, Vector3>();
    for (let i = 0; i < points.length; i++) {
      if (!alive[i]) continue;
      if (nearest[i].d < kill) {
        alive[i] = false;
        continue;
      }
      const node = nearest[i].node;
      const v = pull.get(node) ?? new Vector3();
      v.add(points[i].clone().sub(nodes[node].p).normalize());
      pull.set(node, v);
    }
    if (!pull.size) break;
    const from = nodes.length;
    for (const [node, v] of pull) {
      const parent = nodes[node];
      const before = parent.parent >= 0 ? parent.p.clone().sub(nodes[parent.parent].p).normalize() : up.clone();
      const direction = v.normalize().addScaledVector(before, 0.75).add(spread(random, 0.16));
      direction.y -= spec.droop * Math.hypot(parent.p.x, parent.p.z) / spec.radius;
      const p = parent.p.clone().addScaledVector(direction.normalize(), step);
      const key = node + ":" + Math.round(p.x * 20) + "," + Math.round(p.y * 20) + "," + Math.round(p.z * 20);
      // Two equal pulls can stall a branch in place.
      if (seen.has(key)) continue;
      seen.set(key, 1);
      nodes.push({ p, parent: node, r: 0, tips: 0 });
    }
    if (nodes.length === from) break;
    meet(from);
  }
  const children = nodes.map(() => 0);
  for (const n of nodes) if (n.parent >= 0) children[n.parent]++;
  for (let i = nodes.length - 1; i > 0; i--) {
    if (!children[i]) nodes[i].tips = 1;
    nodes[nodes[i].parent].tips += nodes[i].tips;
  }
  const total = nodes[0].tips / (spec.stems ?? 1);
  for (const n of nodes) n.r = Math.max(0.005, spec.trunk * Math.min(1, n.tips / total) ** 0.46);
  nodes[0].r = spec.trunk;

  // Leafy twigs sit on the thin outer branches and turn their faces to the light.
  const thin = nodes.map((_, i) => i).filter((i) => i > 0 && nodes[i].tips <= 5 && nodes[i].p.y > 0.3);
  const centre = new Vector3(0, crown.middle - crown.half * 0.35, 0);
  const cards: Card[] = [];
  for (let k = 0; k < spec.cards; k++) {
    const node = nodes[thin[Math.floor(random() * thin.length)]];
    const back = nodes[node.parent].p;
    const at = back.clone().lerp(node.p, random());
    // Unmodelled twigs carry leaves into the space between branches.
    at.add(spread(random, spec.size * 0.42));
    const out = at.clone().sub(centre).normalize();
    const along = node.p.clone().sub(back).normalize().multiplyScalar(0.55).addScaledVector(out, 0.55).add(spread(random, 0.62));
    along.y -= spec.droop * 0.8;
    along.normalize();
    const face = up.clone().multiplyScalar(0.7).addScaledVector(out, 0.55).add(spread(random, 0.55)).normalize();
    const depth = crown.depth(at.clone().addScaledVector(along, spec.size * 0.5));
    cards.push({
      at,
      along,
      face,
      size: spec.size * (0.78 + random() * 0.42),
      cell: spec.cells[Math.floor(random() * spec.cells.length)],
      open: Math.min(1, Math.max(0, (depth - 0.3) / 0.75)),
      out,
    });
  }
  return { nodes, cards };
}

/** Adds a curved branch and returns the indexes of its nodes. */
function limb(nodes: Node[], from: number, start: Vector3, direction: Vector3, length: number, r: number, lift: number, random: Random, parts = 6) {
  const list: number[] = [];
  const d = direction.clone().normalize();
  const p = start.clone();
  let parent = from;
  for (let i = 1; i <= parts; i++) {
    d.y += lift / parts;
    d.add(spread(random, 0.05)).normalize();
    p.addScaledVector(d, length / parts);
    nodes.push({ p: p.clone(), parent, r: Math.max(0.004, r * (1 - (i / parts) * 0.8)), tips: 1 });
    parent = nodes.length - 1;
    list.push(parent);
  }
  return list;
}

function trunkOf(nodes: Node[], height: number, r: number, random: Random, bend: number) {
  const p = new Vector3();
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    nodes.push({ p: p.clone(), parent: i - 1, r: r * (1 - t) ** 0.85 + 0.008, tips: 1 });
    p.y += height / steps;
    p.x += (random() - 0.5) * bend;
    p.z += (random() - 0.5) * bend;
  }
  return (y: number) => {
    const t = Math.min(steps - 0.001, (y / height) * steps);
    const i = Math.floor(t);
    return { p: nodes[i].p.clone().lerp(nodes[i + 1].p, t - i), node: i };
  };
}

/** Ponderosa pine as planted on campus: a broad cone of long-needled tufts on upswept branches, widest near the ground. */
function growPine(random: Random) {
  const { height, radius } = stance.pine;
  const nodes: Node[] = [];
  const cards: Card[] = [];
  const trunk = trunkOf(nodes, height, 0.19, random, 0.09);
  const lobes = Array.from({ length: 5 }, () => ({ a: random() * 6.28, y: random(), s: 0.7 + random() * 0.55 }));
  const tuft = (at: Vector3, direction: Vector3, size: number, open: number) => {
    const out = at.clone().sub(new Vector3(0, height * 0.36, 0)).normalize();
    const along = direction.clone().normalize().multiplyScalar(0.7).addScaledVector(up, 0.42).add(spread(random, 0.42)).normalize();
    const a = new Vector3().crossVectors(along, spread(random, 1)).normalize();
    const b = new Vector3().crossVectors(along, a);
    // Two cards crossed on one stem read as a round brush from every side.
    for (const face of [a, b]) cards.push({ at: at.clone().addScaledVector(along, -0.25 * size), along, face, size, cell: 8, open, out });
  };
  for (let y = height * 0.075; y < height * 0.97; y += 0.24 + random() * 0.2) {
    const t = (y / height - 0.075) / 0.925;
    const wide = radius * Math.min(1, 0.8 + t * 1.5) * Math.max(0, 1 - t) ** 0.8;
    const count = 3 + Math.floor(random() * 3);
    const turn = random() * 6.28;
    for (let k = 0; k < count; k++) {
      const angle = turn + (k / count) * 6.28 + (random() - 0.5) * 0.7;
      let lobe = 0.86;
      for (const l of lobes) lobe += 0.2 * Math.max(0, Math.cos(angle - l.a)) * Math.max(0, 1 - Math.abs(t - l.y) * 3) * l.s;
      const length = Math.max(0.25, wide * lobe * (0.72 + random() * 0.38));
      const rise = -0.04 + t * 1.0 + (random() - 0.5) * 0.25;
      const direction = new Vector3(Math.cos(angle), rise, Math.sin(angle));
      const { p, node } = trunk(y);
      const main = limb(nodes, node, p, direction, length, 0.018 + length * 0.011, 0.42, random, 7);
      const tip = (i: number, list: number[]) => nodes[list[i]].p.clone().sub(nodes[list[Math.max(0, i - 1)]].p);
      for (let i = 2; i < main.length; i++) {
        const share = (i + 1) / main.length;
        const open = Math.min(1, 0.12 + share * 0.9) * (0.65 + 0.35 * Math.min(1, t * 1.8 + 0.25));
        if (length > 0.8)
          for (const side of [-1, 1]) {
            if (random() < 0.12) continue;
            const d = tip(i, main).normalize();
            const across = new Vector3().crossVectors(d, up).normalize().multiplyScalar(side * (0.75 + random() * 0.4));
            const twig = limb(nodes, main[i], nodes[main[i]].p, d.add(across), length * (0.38 - share * 0.16) * (0.7 + random() * 0.6), 0.012, 0.4, random, 3);
            for (let q = 0; q < 3; q++) {
              const at = nodes[twig[q]].p;
              const ahead = tip(q, twig).normalize();
              tuft(at, ahead.clone(), 0.32 + random() * 0.09, open * (0.8 + q * 0.1));
              // Short spurs carry brushes to the sides and above.
              for (let s = 0; s < 4; s++) {
                const off = spread(random, 0.24).setY((random() - 0.25) * 0.3);
                tuft(at.clone().add(off), ahead.clone().addScaledVector(off.normalize(), 0.9), 0.29 + random() * 0.09, open * (0.72 + q * 0.12));
              }
            }
          }
        if (i > 3) for (let s = 0; s < 5; s++) tuft(nodes[main[i]].p.clone().add(spread(random, 0.09 * s)), tip(i, main), 0.34 + random() * 0.09, open);
      }
    }
  }
  for (let s = 0; s < 7; s++) tuft(nodes[26 - (s % 3)].p.clone().add(spread(random, 0.13)), up.clone(), 0.46, 1);
  return { nodes, cards };
}

/** Colorado blue spruce: stiff level layers to the ground, tips turned up. */
function growSpruce(random: Random) {
  const { height, radius } = stance.spruce;
  const nodes: Node[] = [];
  const cards: Card[] = [];
  const trunk = trunkOf(nodes, height, 0.15, random, 0.03);
  for (let y = 0.2; y < height * 0.985; y += 0.13 + random() * 0.08) {
    const t = y / height;
    const count = 4 + Math.floor(random() * 3) - (t > 0.8 ? 1 : 0);
    const turn = random() * 6.28;
    for (let k = 0; k < count; k++) {
      const angle = turn + (k / count) * 6.28 + (random() - 0.5) * 0.6;
      const length = Math.max(0.16, radius * (1 - t) ** 0.82 * (0.74 + random() * 0.36));
      const rise = -0.2 + t * 0.9 + (random() - 0.5) * 0.16;
      const direction = new Vector3(Math.cos(angle), rise, Math.sin(angle));
      const { p, node } = trunk(y);
      const main = limb(nodes, node, p, direction, length, 0.01 + length * 0.008, 0.28, random, 5);
      const steps = Math.max(1, Math.round(length / 0.2));
      for (let s = 0; s < steps; s++) {
        const share = (s + 0.75) / steps;
        const at = nodes[main[Math.min(4, Math.floor(share * 5))]].p;
        const back = Math.floor(share * 5) ? nodes[main[Math.min(4, Math.floor(share * 5)) - 1]].p : p;
        const d = at.clone().sub(back).normalize();
        const out = new Vector3(Math.cos(angle), 0.42 + t * 0.4, Math.sin(angle)).normalize();
        const open = Math.min(1, 0.08 + share * 0.95) * (0.72 + 0.28 * t);
        const here = back.clone().lerp(at, (share * 5) % 1);
        for (const side of [-1, 1]) {
          const across = new Vector3().crossVectors(d, up).normalize().multiplyScalar(side * (0.55 + random() * 0.5));
          const along = d.clone().add(across);
          along.y += (random() - 0.6) * 0.25;
          const face = up.clone().add(spread(random, 0.42)).normalize();
          cards.push({ at: here, along: along.normalize(), face, size: (0.36 + 0.26 * random()) * (0.75 + 0.25 * (1 - t)), cell: 10 + Math.floor(random() * 2), open, out });
        }
        // Shoots that stand up from the bough give it thickness.
        if (random() < 0.8) {
          const along = d.clone().add(spread(random, 0.5));
          along.y += 0.35 + random() * 0.5;
          cards.push({ at: here, along: along.normalize(), face: spread(random, 1).addScaledVector(out, 0.8).normalize(), size: 0.3 + 0.2 * random(), cell: 10 + Math.floor(random() * 2), open, out });
        }
        if (s === steps - 1)
          for (let q = 0; q < 2; q++)
            cards.push({ at: here, along: d, face: spread(random, 1).addScaledVector(up, 0.7).normalize(), size: 0.5 + 0.18 * random(), cell: 10, open: 1, out });
      }
    }
  }
  for (let q = 0; q < 3; q++)
    cards.push({ at: nodes[24].p, along: up.clone(), face: spread(random, 1).setY(0).normalize(), size: 0.75, cell: 10, open: 1, out: up.clone() });
  return { nodes, cards };
}

/** Tubes along every branch thicker than `thinnest`. */
function woodOf(nodes: Node[], thinnest: number, fine: boolean, trunkR: number) {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const sway: number[] = [];
  const index: number[] = [];
  const kids: number[][] = nodes.map(() => []);
  nodes.forEach((n, i) => n.parent >= 0 && kids[n.parent].push(i));
  const height = Math.max(...nodes.map((n) => n.p.y));
  const side = new Vector3();
  const other = new Vector3();
  const along = new Vector3();
  const chains: number[][] = [[0]];
  while (chains.length) {
    const chain = chains.pop()!;
    // Follow the thickest child. The rest start chains of their own.
    for (;;) {
      const next = kids[chain.at(-1)!].filter((k) => nodes[k].r >= thinnest).sort((a, b) => nodes[b].r - nodes[a].r);
      for (const k of next.slice(1)) chains.push([chain.at(-1)!, k]);
      if (!next.length) break;
      chain.push(next[0]);
    }
    if (chain.length < 2) continue;
    const branch = nodes[chain[1]].r;
    const sides = branch > 0.09 ? (fine ? 11 : 6) : branch > 0.03 ? (fine ? 6 : 4) : 3;
    const around = Math.max(1, Math.round((branch * 6.28) / 0.6));
    side.set(1, 0, 0.3);
    let travelled = 0;
    chain.forEach((id, i) => {
      const node = nodes[id];
      const a = nodes[chain[Math.max(0, i - 1)]].p;
      const b = nodes[chain[Math.min(chain.length - 1, i + 1)]].p;
      along.copy(b).sub(a).normalize();
      side.addScaledVector(along, -side.dot(along));
      if (side.lengthSq() < 1e-4) side.set(0.3, 0.1, 1).addScaledVector(along, -(0.3 * along.x + 0.1 * along.y + along.z));
      side.normalize();
      other.crossVectors(along, side);
      if (i) travelled += node.p.distanceTo(nodes[chain[i - 1]].p);
      // A side branch begins at its own size, not its parent's.
      let r = i === 0 && id !== 0 ? branch * 1.15 : node.r;
      if (id === 0 || node.p.y < 0.9) r *= 1 + 0.55 * Math.exp(-node.p.y / 0.22);
      const bendy = Math.min(1, (node.p.y / height) ** 1.5 * 0.5 + (1 - Math.min(1, node.r / trunkR)) ** 3 * 0.5);
      const row = position.length / 3;
      for (let s = 0; s <= sides; s++) {
        const angle = (s / sides) * Math.PI * 2;
        const x = side.x * Math.cos(angle) + other.x * Math.sin(angle);
        const y = side.y * Math.cos(angle) + other.y * Math.sin(angle);
        const z = side.z * Math.cos(angle) + other.z * Math.sin(angle);
        position.push(node.p.x + x * r, node.p.y + y * r - (id === 0 ? 0.25 : 0), node.p.z + z * r);
        normal.push(x, y, z);
        uv.push((s / sides) * around, travelled / 1.2);
        sway.push(node.p.y < 0.5 ? 0 : bendy);
        if (i && s < sides) {
          const q = row + s;
          const w = q - sides - 1;
          index.push(w, w + 1, q, q, w + 1, q + 1);
        }
      }
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setAttribute("sway", new Float32BufferAttribute(sway, 1));
  geometry.setIndex(index);
  return geometry;
}

/** Light at which a spray counts as one on the outside of its crown. About three in ten do. */
const OUTSIDE = 0.93;
/** Share of a broadleaf crown's sprays, the darkest ones deep inside, that are left out to pay for the bent ones. */
const HIDDEN = 0.15;

/** One mesh of twig cards. Every second spray on the outside is bent along its stem where `folded`. It shows an edge from no side
 * and catches light on two, so the crown does not look cut from paper. */
function leavesOf(cards: LitCard[], random: Random, folded: boolean, height: number) {
  const position: number[] = [];
  const normal: number[] = [];
  const tangent: number[] = [];
  const uv: number[] = [];
  const leaf: number[] = [];
  const index: number[] = [];
  const s = new Vector3();
  const f = new Vector3();
  const n = new Vector3();
  let outer = 0;
  for (const card of cards) {
    const fold = folded && card.light > OUTSIDE && outer++ % 2 === 0;
    s.crossVectors(card.along, card.face);
    if (s.lengthSq() < 1e-4) s.crossVectors(card.along, new Vector3(0.3, 0.2, 1));
    s.normalize();
    f.crossVectors(s, card.along).normalize();
    if (f.dot(card.out) < 0 && f.y < 0) f.negate();
    const row = position.length / 3;
    const u0 = (card.cell % 4) / 4;
    const v0 = 1 - (Math.floor(card.cell / 4) + 1) / 4;
    const mirror = random() < 0.5 ? -1 : 1;
    const sway = Math.min(1, 0.3 + 0.7 * (card.at.y / height));
    const columns = fold ? [-1, 0, 1] : [-1, 1];
    // The way the picture's right runs on the card. The last number says on which side of it, seen along the normal, up lies.
    n.copy(f).multiplyScalar(0.62).addScaledVector(card.toward, 0.75);
    n.cross(s);
    const hand = (n.dot(card.along) - (fold ? 0.08 * n.dot(f) : 0)) * mirror < 0 ? -1 : 1;
    for (const v of [0, 1])
      for (const c of columns) {
        const sink = fold ? (c ? -0.10 : 0.03) * card.size - v * v * 0.08 * card.size : 0;
        const w = c * 0.5 * card.size;
        const a = v * card.size;
        position.push(
          card.at.x + s.x * w + card.along.x * a + f.x * sink,
          card.at.y + s.y * w + card.along.y * a + f.y * sink,
          card.at.z + s.z * w + card.along.z * a + f.z * sink,
        );
        n.copy(f).addScaledVector(s, fold ? c * 0.35 : 0).normalize().multiplyScalar(0.62).addScaledVector(card.toward, 0.75).normalize();
        normal.push(n.x, n.y, n.z);
        tangent.push(s.x * mirror, s.y * mirror, s.z * mirror, hand);
        uv.push(u0 + (0.5 + c * 0.5 * mirror) / 4, v0 + v / 4);
        leaf.push(card.light, card.tone, sway, v);
      }
    if (fold) index.push(row, row + 1, row + 3, row + 3, row + 1, row + 4, row + 1, row + 2, row + 4, row + 4, row + 2, row + 5);
    else index.push(row, row + 1, row + 2, row + 2, row + 1, row + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  geometry.setAttribute("tangent", new Float32BufferAttribute(tangent, 4));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setAttribute("leaf", new Float32BufferAttribute(leaf, 4));
  geometry.setIndex(index);
  return geometry;
}

/** Fewer, larger cards that cover the same crown. */
function thinned(cards: LitCard[], keep: number, grow: number, cell?: number) {
  const step = cards.length / Math.max(1, Math.round(cards.length * keep));
  const out: LitCard[] = [];
  for (let i = 0; i < cards.length; i += step) {
    const card = cards[Math.floor(i)];
    out.push({ ...card, size: card.size * grow, cell: cell ?? card.cell });
  }
  return out;
}

/** Whole boughs on single cards, for trees across the campus. */
function massed(cards: LitCard[], count: number, size: number, cell: number, random: Random) {
  const outer = cards.filter((c) => c.open > 0.3);
  return Array.from({ length: count }, (): LitCard => {
    const card = outer[Math.floor(random() * outer.length)];
    const along = spread(random, 1).normalize();
    const face = card.out.clone().add(spread(random, 0.75)).normalize();
    const large = size * (0.75 + random() * 0.5);
    const at = card.at.clone().addScaledVector(card.out, -0.16 * large).addScaledVector(along, -large / 2);
    return { ...card, at, along, face, size: large, cell, light: card.light * 0.85 };
  });
}

export function growTree(species: Species, seed: number): TreeModel {
  const random = randomFrom(seed * 97 + species.length * 1013 + species.charCodeAt(0));
  const conifer = species === "pine" || species === "spruce";
  const grown =
    species === "pine"
      ? growPine(random)
      : species === "spruce"
        ? growSpruce(random)
        : growBroadleaf(broadleaf[species], random);
  const { height, radius } = stance[species];
  const { nodes } = grown;
  const lit = lightCrown(grown.cards, random);
  const all = grown.cards.map((card, i): LitCard => ({ ...card, ...lit[i] }));
  const dark = conifer ? -1 : lit.map(({ light }) => light).sort((a, b) => a - b)[Math.floor(lit.length * HIDDEN)];
  const cards = all.filter(({ light }) => light > dark);
  const trunk = nodes[0].r;
  const mass = species === "lilac" ? 0.6 : conifer ? 0.95 : 1.15;
  const count = species === "lilac" ? 110 : species === "spruce" ? 380 : conifer ? 420 : 560;
  const keep = species === "pine" ? 0.11 : species === "spruce" ? 0.45 : 0.4;
  return {
    height,
    radius,
    levels: [
      { wood: woodOf(nodes, conifer ? 0.006 : 0.0085, true, trunk), leaves: leavesOf(cards, random, !conifer, height) },
      { wood: woodOf(nodes, 0.022, false, trunk), leaves: leavesOf(thinned(cards, keep, species === "pine" ? 3 : 1.45, species === "pine" ? 9 : undefined), random, false, height) },
      { wood: woodOf(nodes, 0.06, false, trunk), leaves: leavesOf(massed(cards, count, mass, conifer ? 15 : 14, random), random, false, height) },
    ],
  };
}
