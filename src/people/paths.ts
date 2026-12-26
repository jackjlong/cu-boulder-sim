import { dice } from "./dice.ts";

// Where people walk: the mapped walks joined into one network, and walkers who find their way along it. No three.js here.

export type Point = { x: number; z: number };
export type Ground = { rings: Point[][]; trunks: { x: number; z: number; r: number }[]; walks: number[][][]; elevationAt: (x: number, z: number) => number };

const CELL = 24;
const key = (x: number, z: number) => Math.floor(x / CELL) + Math.floor(z / CELL) * 4096;
function put<T>(map: Map<number, T[]>, at: number, item: T) {
  const list = map.get(at);
  if (list) list.push(item);
  else map.set(at, [item]);
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

export function createPaths(world: Ground) {
  const walls = new Map<number, { ring: Point[]; box: number[] }[]>(), trees = new Map<number, Ground["trunks"]>();
  for (const ring of world.rings) {
    if (ring.length < 2) continue;
    const xs = ring.map((p) => p.x), zs = ring.map((p) => p.z), box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], entry = { ring, box };
    for (let i = Math.floor((box[0] - 2) / CELL); i <= Math.floor((box[1] + 2) / CELL); i++)
      for (let j = Math.floor((box[2] - 2) / CELL); j <= Math.floor((box[3] + 2) / CELL); j++) put(walls, i + j * 4096, entry);
  }
  for (const trunk of world.trunks)
    for (const k of new Set([-2, 2].flatMap((a) => [-2, 2].map((b) => key(trunk.x + a, trunk.z + b))))) put(trees, k, trunk);

  /** True inside a wall, or within `r` metres of a wall or a trunk. `r` up to 2. */
  function blocked(x: number, z: number, r: number) {
    for (const t of trees.get(key(x, z)) ?? []) if ((t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + r) ** 2) return true;
    for (const { ring, box } of walls.get(key(x, z)) ?? []) {
      if (x < box[0] - r || x > box[1] + r || z < box[2] - r || z > box[3] + r) continue;
      let inside = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const a = ring[j], b = ring[i], dx = b.x - a.x, dz = b.z - a.z;
        if (a.z > z !== b.z > z && x < a.x + (dx * (z - a.z)) / dz) inside = !inside;
        const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        if ((x - a.x - t * dx) ** 2 + (z - a.z - t * dz) ** 2 < r * r) return true;
      }
      if (inside) return true;
    }
    return false;
  }

  // Ends within half a metre of each other are one junction.
  const nodes: Point[] = [], ways: number[][] = [], known = new Map<string, number>(), edges: { a: number; b: number; length: number; clear?: boolean; steep?: boolean }[] = [], near = new Map<number, number[]>(), pairs = new Set<string>();
  const node = (x: number, z: number) => {
    const name = `${Math.round(x * 2)},${Math.round(z * 2)}`;
    let n = known.get(name);
    if (n === undefined) { known.set(name, (n = nodes.length)); nodes.push({ x, z }); ways.push([]); }
    return n;
  };
  for (const line of world.walks)
    for (let i = 1; i < line.length; i++) {
      const a = node(line[i - 1][0], line[i - 1][1]), b = node(line[i][0], line[i][1]), name = a < b ? `${a}_${b}` : `${b}_${a}`;
      if (a === b || pairs.has(name)) continue;
      pairs.add(name);
      const e = edges.length, p = nodes[a], q = nodes[b], length = Math.hypot(q.x - p.x, q.z - p.z);
      edges.push({ a, b, length });
      ways[a].push(e); ways[b].push(e);
      const cells = new Set<number>();
      for (let d = 0; d <= length; d += CELL / 3) cells.add(key(p.x + ((q.x - p.x) * d) / (length || 1), p.z + ((q.z - p.z) * d) / (length || 1)));
      for (const k of cells) put(near, k, e);
    }

  /** Whether an edge is free of walls and trunks over the width of two people. Worked out the first time someone asks. */
  function clear(e: number) {
    const edge = edges[e];
    if (edge.clear === undefined) {
      const p = nodes[edge.a], q = nodes[edge.b], n = Math.max(1, Math.ceil(edge.length / 0.8));
      edge.clear = true;
      edge.steep = Math.abs(world.elevationAt(q.x, q.z) - world.elevationAt(p.x, p.z)) > 0.09 * edge.length;
      for (let i = 0; i <= n && edge.clear; i++) if (blocked(p.x + ((q.x - p.x) * i) / n, p.z + ((q.z - p.z) * i) / n, 0.72)) edge.clear = false;
    }
    return edge.clear;
  }
  /** Edges that come within `r` metres of a place, give or take a cell. */
  function around(x: number, z: number, r: number) {
    const found = new Set<number>();
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
      for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const e of near.get(i + j * 4096) ?? []) found.add(e);
    return [...found];
  }
  /** Metres from a place to the nearest walk, up to `r`. */
  function offWalk(x: number, z: number, r: number) {
    let best = r;
    for (const e of around(x, z, r)) {
      const p = nodes[edges[e].a], q = nodes[edges[e].b], dx = q.x - p.x, dz = q.z - p.z, t = clamp(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      best = Math.min(best, Math.hypot(x - p.x - t * dx, z - p.z - t * dz));
    }
    return best;
  }
  return { nodes, edges, ways, clear, around, blocked, offWalk };
}
export type Paths = ReturnType<typeof createPaths>;

export type Kind = "walk" | "run" | "ride";
export type Walker = {
  kind: Kind;
  x: number; z: number; yaw: number;
  /** Metres a second they like, and what they do now. */
  pace: number; speed: number;
  /** Metres moved over the last step. */
  moved: number;
  /** The edge walked, its end ahead, and how far along it the next aim is. */
  edge: number; to: number; along: number;
  /** Metres right of the middle of the walk, and the sidestep now being made. */
  lane: number; shift: number;
  /** Someone who walks beside them, or whom they walk beside. */
  leader: Walker | null; beside: number;
  /** Goes up each time they are put down somewhere new. */
  trips: number;
  /** False while there is nowhere to put them. */
  on: boolean;
};

/** How far out people are put down and taken away again, in metres from the player. */
export const REACH = { from: 88, to: 118, gone: 126 };
const LOOK = { walk: 1.5, run: 2.2, ride: 3.6 };

/** Walkers near the player. They keep right, step around each other and the player, and those left behind are used again ahead. */
export function createWalkers(paths: Paths, { walk = 92, run = 3, ride = 8, seed = 5 } = {}) {
  const d = dice(seed), people: Walker[] = [];
  const add = (kind: Kind, pace: number, leader: Walker | null = null) => { const w: Walker = { kind, x: 0, z: 0, yaw: 0, pace, speed: pace, moved: 0, edge: -1, to: 0, along: 0, lane: 0, shift: 0, leader, beside: 0, trips: 0, on: false }; people.push(w); return w; };
  while (people.length < walk) {
    const first = add("walk", 1.12 + d() * 0.5);
    // About a quarter walk with a friend.
    if (d() < 0.17 && people.length < walk) { first.pace = Math.min(first.pace, 1.32); add("walk", first.pace, first).beside = d() < 0.5 ? 0.62 : -0.62; }
  }
  for (let i = 0; i < run; i++) add("run", 2.75 + d() * 0.4);
  for (let i = 0; i < ride; i++) add("ride", 3.4 + d() * 1.2);

  const usable = (w: Walker, e: number) => paths.clear(e) && !(w.kind === "ride" && paths.edges[e].steep);
  /** A point on the edge being walked, `along` metres from its start, `lane` metres to the right. */
  function aim(w: Walker, lane: number): Point {
    const e = paths.edges[w.edge], b = paths.nodes[w.to], a = paths.nodes[w.to === e.a ? e.b : e.a], l = e.length || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
    return { x: a.x + dx * w.along - dz * lane, z: a.z + dz * w.along + dx * lane };
  }
  let last: Point | null = null, sweep = 0;
  function next(w: Walker) {
    const middle = last ?? { x: 0, z: 0 };
    const e = paths.edges[w.edge], b = paths.nodes[w.to], a = paths.nodes[w.to === e.a ? e.b : e.a];
    let total = 0, chosen = w.edge;
    for (const k of paths.ways[w.to]) {
      if (k === w.edge || !usable(w, k)) continue;
      const other = paths.edges[k], c = paths.nodes[other.a === w.to ? other.b : other.a];
      const straight = ((b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z)) / (e.length * other.length || 1);
      // Those far out lean toward the player, so the middle does not empty.
      const px = middle.x - b.x, pz = middle.z - b.z, off = Math.hypot(px, pz), toward = off > 25 ? (px * (c.x - b.x) + pz * (c.z - b.z)) / (off * other.length || 1) : 0;
      const weight = Math.exp(straight * 2 + toward * 1.4);
      total += weight;
      if (d() * total < weight) chosen = k;
    }
    // With no way on they turn around.
    const c = paths.edges[chosen];
    w.along = 0;
    w.edge = chosen;
    w.to = c.a === w.to ? c.b : c.a;
  }

  function set(w: Walker, player: Point, from: number, to: number, edges: number[]) {
    for (let tries = 0; tries < 60; tries++) {
      const k = edges[Math.floor(d() * edges.length)], e = paths.edges[k];
      // Long edges get more people.
      if (k === undefined || d() * 24 > e.length) continue;
      w.edge = k; w.to = d() < 0.5 ? e.a : e.b; w.along = d() * e.length;
      w.lane = w.kind === "ride" ? 0.6 : 0.25 + d() * 0.4;
      const p = aim(w, w.lane), away = Math.hypot(p.x - player.x, p.z - player.z);
      if (away < from || away > to || !usable(w, k) || people.some((o) => o !== w && o.on && Math.hypot(o.x - p.x, o.z - p.z) < 1.6)) continue;
      const b = paths.nodes[w.to], a = paths.nodes[w.to === e.a ? e.b : e.a];
      w.x = p.x; w.z = p.z; w.yaw = Math.atan2(a.x - b.x, a.z - b.z); w.speed = w.pace; w.moved = 0; w.shift = 0; w.trips++; w.on = true;
      return true;
    }
    return false;
  }
  function place(w: Walker, player: Point, from: number, to: number, edges: number[]) {
    if (w.leader) {
      const c = Math.cos(w.leader.yaw), s = Math.sin(w.leader.yaw);
      Object.assign(w, { x: w.leader.x + w.beside * c, z: w.leader.z - w.beside * s, yaw: w.leader.yaw, speed: w.leader.speed, moved: 0, trips: w.trips + 1, on: w.leader.on });
    } else if (!set(w, player, from, to, edges)) { w.x = 1e5; w.z = 1e5; w.on = false; }
  }

  function step(dt: number, player: Point, still: readonly Point[] = []) {
    const moved = last ? Math.hypot(last.x - player.x, last.z - player.z) : 1e9;
    last = { x: player.x, z: player.z };
    if (moved > 45) {
      // The first time, or after a jump on the map, fill the whole surroundings.
      const edges = paths.around(player.x, player.z, REACH.to);
      for (const w of people) w.on = false;
      for (const w of people) place(w, player, 7, REACH.to, edges);
    }
    if (dt <= 0) return;
    // A few a frame are looked at, and the lost ones start again ahead.
    let edges: number[] | null = null;
    for (let i = 0; i < 6; i++) {
      const w = people[sweep++ % people.length];
      if (w.leader || Math.hypot(w.x - player.x, w.z - player.z) < REACH.gone) continue;
      place(w, player, REACH.from, REACH.to, (edges ??= paths.around(player.x, player.z, REACH.to)));
      for (const o of people) if (o.leader === w) place(o, player, 0, 0, []);
    }
    for (const w of people) if (!w.leader && w.on) go(w, dt, player, still);
    for (const w of people) if (w.leader && w.on) follow(w, dt, player);
  }

  function go(w: Walker, dt: number, player: Point, still: readonly Point[]) {
    const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw), reach = w.kind === "walk" ? 2.8 : 5.5, wide = w.kind === "ride" ? 0.95 : 0.75;
    let side = 0, slow = 1;
    const meet = (o: Point, room: number, speed: number, facing: number) => {
      const rx = o.x - w.x, rz = o.z - w.z;
      const ahead = rx * fx + rz * fz, right = rz * fx - rx * fz;
      if (ahead < -0.2 || ahead > reach || Math.abs(right) > room) return;
      const close = 1 - Math.max(0, ahead) / reach;
      // Straight ahead they pass on the right, or on the left of someone slower going the same way.
      const way = Math.abs(right) < 0.12 ? (facing > 0.3 ? -1 : 1) : right > 0 ? -1 : 1;
      side += way * (room - Math.abs(right)) * (0.5 + close) * 1.3;
      if (ahead > 0 && ahead < 1.3 && Math.abs(right) < 0.42) slow = Math.min(slow, clamp((ahead - 0.45) / 0.7 + (facing > 0.3 ? speed / w.pace : 0) * 0.8, 0.12, 1));
    };
    for (const o of people) if (Math.abs(o.x - w.x) < reach && Math.abs(o.z - w.z) < reach && o !== w && o.leader !== w && o.on) meet(o, wide, o.speed, -Math.sin(o.yaw) * fx - Math.cos(o.yaw) * fz);
    for (const o of still) if (Math.abs(o.x - w.x) < reach && Math.abs(o.z - w.z) < reach) meet(o, wide, 0, 0);
    meet(player, wide + 0.3, 0, 0);
    w.shift += (clamp(side, -1.1, 1.1) - w.shift) * (1 - Math.exp(-dt * 3.2));

    // Aim a stride or two ahead along the walk. That rounds the corners.
    let target = aim(w, w.lane + w.shift);
    const look = LOOK[w.kind];
    for (let i = 0; i < 24; i++) {
      const gap = look - Math.hypot(target.x - w.x, target.z - w.z);
      if (gap <= 0.02) break;
      w.along += Math.max(0.05, gap * 0.7);
      if (w.along > paths.edges[w.edge].length) next(w);
      target = aim(w, w.lane + w.shift);
    }
    if (Math.abs(w.shift) > 0.25 && paths.blocked(target.x, target.z, 0.35)) target = aim(w, 0);
    const want = Math.atan2(w.x - target.x, w.z - target.z), off = wrap(want - w.yaw), most = (w.kind === "ride" ? 1.5 : 2.8) * dt;
    w.yaw = wrap(w.yaw + clamp(off * (1 - Math.exp(-dt * 6)), -most, most));
    const goal = w.pace * slow * clamp(1.25 - Math.abs(off) * 0.55, 0.35, 1);
    w.speed += (goal - w.speed) * (1 - Math.exp(-dt * 4));
    w.x -= Math.sin(w.yaw) * w.speed * dt;
    w.z -= Math.cos(w.yaw) * w.speed * dt;
    w.moved = w.speed * dt;
    yieldTo(w, player);
  }
  /** Nobody stands inside the player. */
  function yieldTo(w: Walker, player: Point) {
    const dx = w.x - player.x, dz = w.z - player.z, away = Math.hypot(dx, dz), room = w.kind === "ride" ? 0.75 : 0.56;
    if (away >= room) return;
    w.x = player.x + (away ? dx / away : 1) * room;
    w.z = player.z + (away ? dz / away : 0) * room;
  }
  function follow(w: Walker, dt: number, player: Point) {
    const l = w.leader!;
    if (!l.on) { w.on = false; return; }
    const c = Math.cos(l.yaw), s = Math.sin(l.yaw);
    let x = l.x + w.beside * c, z = l.z - w.beside * s;
    // Where two do not fit, one drops behind.
    if (paths.blocked(x, z, 0.32)) { x = l.x + s * 0.95; z = l.z + c * 0.95; }
    const k = 1 - Math.exp(-dt * 3.5), ox = w.x, oz = w.z;
    // Keep up first, then close the gap, never at more than a brisk walk.
    let mx = l.moved * -s + (x - w.x) * k, mz = l.moved * -c + (z - w.z) * k;
    const m = Math.hypot(mx, mz), most = 2.1 * dt;
    if (m > most) { mx *= most / m; mz *= most / m; }
    w.x += mx; w.z += mz;
    w.moved = Math.hypot(w.x - ox, w.z - oz);
    w.speed = w.moved / dt;
    const heading = w.speed > 0.5 ? Math.atan2(-mx, -mz) : l.yaw;
    w.yaw = wrap(w.yaw + wrap(heading - w.yaw) * (1 - Math.exp(-dt * 6)));
    yieldTo(w, player);
  }
  return { people, step };
}
