import { dice } from "./dice.ts";

// Where people walk: the mapped walks joined into one network, and walkers who find their way along it. No three.js here.

export type Point = { x: number; z: number };
export type Ground = { rings: Point[][]; trunks: { x: number; z: number; r: number }[]; walks: number[][][]; elevationAt: (x: number, z: number) => number };

const CELL = 24;
/** A rise in metres within one pace of 0.8 m that is a wall and not a stair. */
const WALL = 0.7;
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
  const nodes: Point[] = [], ways: number[][] = [], known = new Map<string, number>(), edges: { a: number; b: number; length: number; clear?: boolean; steep?: boolean; /** Rise from `a` to `b` for each metre. */ rise?: number }[] = [], near = new Map<number, number[]>(), pairs = new Set<string>();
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

  /** Whether an edge is level enough to walk and free of walls and trunks over the width of two people. Worked out the first time someone asks. */
  function clear(e: number) {
    const edge = edges[e];
    if (edge.clear === undefined) {
      const p = nodes[edge.a], q = nodes[edge.b], n = Math.max(1, Math.ceil(edge.length / 0.8));
      edge.clear = true;
      edge.rise = (world.elevationAt(q.x, q.z) - world.elevationAt(p.x, p.z)) / (edge.length || 1);
      edge.steep = Math.abs(edge.rise) > 0.09;
      for (let i = 0, below = NaN; i <= n && edge.clear; i++) {
        const x = p.x + ((q.x - p.x) * i) / n, z = p.z + ((q.z - p.z) * i) / n, y = world.elevationAt(x, z);
        // Nobody walks up a wall. The ground has one level only, so a walk through a tunnel would lead over the road above it.
        if (Math.abs(y - below) > WALL || blocked(x, z, 0.72)) edge.clear = false;
        below = y;
      }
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
  /** The friend who follows them, and how far that friend has dropped behind to let others by, 0 to 1. */
  friend: Walker | null; file: number;
  /** The edge they take next, and the turn onto it in radians, positive to the right. `bend` is that turn once it is near or being made. */
  then: number; corner: number; bend: number;
  /** The nearest person coming toward them. */
  met: Walker | null;
  /** Eyes on a phone: slower, and later to notice others. */
  busy: boolean;
  /** Their place in the list. */
  own: number;
  /** Goes up each time they are put down somewhere new. */
  trips: number;
  /** False while there is nowhere to put them. */
  on: boolean;
};

/** Where somebody on the move will be so many seconds later, if they go straight on. */
export const later = ({ x, z, yaw, speed }: Pick<Walker, "x" | "z" | "yaw" | "speed">, seconds: number): Point =>
  ({ x: x - Math.sin(yaw) * speed * seconds, z: z - Math.cos(yaw) * speed * seconds });

/** How far out people are put down and taken away again, in metres from the player. */
export const REACH = { from: 88, to: 118, gone: 126 };
const LOOK = { walk: 1.5, run: 2.2, ride: 3.6 };
/** Seconds ahead at which people start to make room. */
const FORESIGHT = 3, DISTRACTED = 1.6;

/** How a slope changes a walking pace. Up is slower, a gentle way down costs nothing. */
export const uphill = (rise: number) => clamp(1 - 1.4 * Math.max(0, rise) - 0.8 * Math.max(0, -rise - 0.08), 0.75, 1);

/** Walkers near the player. They keep right, step around each other and the player, and those left behind are used again ahead. */
export function createWalkers(paths: Paths, { walk = 92, run = 3, ride = 8, seed = 5 } = {}) {
  const d = dice(seed), habits = dice(seed + 77), people: Walker[] = [];
  const add = (kind: Kind, pace: number, leader: Walker | null = null) => { const w: Walker = { kind, x: 0, z: 0, yaw: 0, pace, speed: pace, moved: 0, edge: -1, to: 0, along: 0, lane: 0, shift: 0, leader, beside: 0, friend: null, file: 0, then: -1, corner: 0, bend: 0, met: null, busy: false, own: people.length, trips: 0, on: false }; people.push(w); return w; };
  while (people.length < walk) {
    const first = add("walk", 1.12 + d() * 0.5);
    // About a quarter walk with a friend.
    if (d() < 0.17 && people.length < walk) { first.pace = Math.min(first.pace, 1.32); first.friend = add("walk", first.pace, first); first.friend.beside = d() < 0.5 ? 0.62 : -0.62; }
  }
  for (let i = 0; i < run; i++) add("run", 2.75 + d() * 0.4);
  for (let i = 0; i < ride; i++) add("ride", 3.4 + d() * 1.2);

  const usable = (w: Walker, e: number) => paths.clear(e) && !(w.kind === "ride" && paths.edges[e].steep);
  /** A point on the edge being walked, `along` metres from its start, `lane` metres to the right. */
  function aim(w: Walker, lane: number): Point {
    const e = paths.edges[w.edge], b = paths.nodes[w.to], a = paths.nodes[w.to === e.a ? e.b : e.a], l = e.length || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
    return { x: a.x + dx * w.along - dz * lane, z: a.z + dz * w.along + dx * lane };
  }
  let last: Point | null = null, sweep = 0, clock = 0;
  /** How fast the player moves, evened out. */
  const pull = { x: 0, z: 0 };
  /** Choose the way on from the end of this edge while still on it, so people can look where they will turn. */
  function choose(w: Walker) {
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
    const on = paths.edges[chosen], c = paths.nodes[on.a === w.to ? on.b : on.a], ax = b.x - a.x, az = b.z - a.z, bx = c.x - b.x, bz = c.z - b.z;
    w.then = chosen;
    w.corner = Math.atan2(ax * bz - az * bx, ax * bx + az * bz);
  }
  function next(w: Walker) {
    const c = paths.edges[w.then];
    w.along = 0;
    w.edge = w.then;
    w.to = c.a === w.to ? c.b : c.a;
    choose(w);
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
      w.met = null; w.file = w.bend = 0;
      // Nobody reads a phone beside a friend.
      w.busy = w.kind === "walk" && !w.friend && habits() < 0.16;
      choose(w);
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
    if (last && dt > 0) {
      const k = 1 - Math.exp(-dt * 6), real = moved < 25 * dt + 0.5 ? 1 / dt : 0;
      pull.x += ((player.x - last.x) * real - pull.x) * k;
      pull.z += ((player.z - last.z) * real - pull.z) * k;
    }
    last = { x: player.x, z: player.z };
    if (moved > 45) {
      // The first time, or after a jump on the map, fill the whole surroundings.
      const edges = paths.around(player.x, player.z, REACH.to);
      for (const w of people) w.on = false;
      for (const w of people) place(w, player, 7, REACH.to, edges);
    }
    if (dt <= 0) return;
    clock += dt;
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
    const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw), walks = w.kind === "walk", reach = walks ? 5 : 9, wide = w.kind === "ride" ? 0.95 : 0.75;
    const foresight = w.busy ? DISTRACTED : FORESIGHT, mine = Math.max(w.speed, w.pace * 0.6), follow = walks ? 2.8 : 5.5;
    let side = 0, slow = 1, press = 0, squeeze = false, met: Walker | null = null, metAt = reach;
    // `vx` and `vz` are how the other one moves.
    const meet = (o: Point, room: number, vx: number, vz: number, other: Walker | null) => {
      const rx = o.x - w.x, rz = o.z - w.z, ahead = rx * fx + rz * fz, right = rz * fx - rx * fz;
      if (ahead < -0.2 || ahead > reach) return;
      const speed = Math.hypot(vx, vz), along = vx * fx + vz * fz, facing = speed > 0.2 ? along / speed : 0;
      const gap = Math.hypot(rx, rz);
      if (other && gap < 0.6) press += (right > 0 ? -1 : 1) * (0.6 - gap);
      // Two abreast at one pace would stay so, each just out of the other's sight. One of them drops back.
      if (other && gap < 0.6 && facing > 0.6 && Math.abs(ahead) < 0.25 && (other.leader || w.own > other.own)) slow = Math.min(slow, 0.6);
      // Wheels and runners need longer to slow down, and wait behind someone until there is room.
      if (!walks && ahead > 0 && ahead < 3.6 && Math.abs(right) < 0.55) slow = Math.min(slow, clamp((ahead - 1.1) / 2.5 + (facing > 0.3 ? speed / w.pace : 0) * 0.9, 0.2, 1));
      if (ahead > 0 && ahead < 1.3 && Math.abs(right) < 0.42) slow = Math.min(slow, clamp((ahead - 0.45) / 0.7 + (facing > 0.3 ? speed / w.pace : 0) * 0.8, 0.12, 1));
      // Those met head on or standing are given room by the gap there is now: a guess from the way both face would call it
      // solved as soon as they begin to turn. For ways that cross, what counts is where the two will be when they are closest.
      let miss = right, close: number;
      if (facing > 0.6) {
        if (ahead > follow || along > w.pace + 0.1) return;
        close = 1 - Math.max(0, ahead) / follow;
      } else {
        const ux = vx - fx * mine, uz = vz - fz * mine, t = clamp(-(rx * ux + rz * uz) / (ux * ux + uz * uz || 1), 0, foresight), mx = rx + ux * t, mz = rz + uz * t, front = mx * fx + mz * fz;
        if (other && facing < -0.6 && ahead > 1.5 && ahead < metAt && Math.abs(right) < 2.2) { met = other; metAt = ahead; }
        close = 1 - t / foresight;
        if (speed > 0.2 && facing > -0.6) {
          if (Math.hypot(mx, mz) > room) return;
          miss = mz * fx - mx * fz;
          // Ways cross. Whoever would get there second eases off, and the other walks on.
          if (front > 0 || !other) slow = Math.min(slow, 1 - 0.6 * (1 - Math.hypot(mx, mz) / room) * Math.min(1, 0.4 + close));
          if (other && t > 0.8) return;
        }
        if (w.friend && facing < -0.6 && Math.abs(miss - w.friend.beside) < 0.5) squeeze = true;
      }
      if (Math.abs(miss) > room) return;
      // Straight ahead they pass on the right, or on the left of someone slower going the same way.
      const way = Math.abs(miss) < 0.12 ? (facing > 0.3 ? -1 : 1) : miss > 0 ? -1 : 1;
      side += way * (room - Math.abs(miss)) * (0.5 + close) * 1.3;
    };
    for (const o of people) if (Math.abs(o.x - w.x) < reach && Math.abs(o.z - w.z) < reach && o !== w && o.leader !== w && o.on) meet(o, wide, -Math.sin(o.yaw) * o.speed, -Math.cos(o.yaw) * o.speed, o);
    for (const o of still) if (Math.abs(o.x - w.x) < reach && Math.abs(o.z - w.z) < reach) meet(o, wide, 0, 0, null);
    meet(player, wide + 0.3, pull.x, pull.z, null);
    w.met = met;
    if (w.friend) w.file = clamp(w.file + (squeeze ? dt / 1.1 : -dt / 2), 0, 1);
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
    const want = Math.atan2(w.x - target.x, w.z - target.z), off = wrap(want - w.yaw), swing = (w.kind === "ride" ? 1.5 : 2.8) * dt;
    w.yaw = wrap(w.yaw + clamp(off * (1 - Math.exp(-dt * 6)), -swing, swing));
    const on = paths.edges[w.edge], rise = (on.rise ?? 0) * (w.to === on.b ? 1 : -1);
    w.bend = on.length - w.along < look ? w.corner : Math.abs(off) > 0.5 ? -off : 0;
    // Nobody keeps one even speed: a slow drift of a few in a hundred, less uphill, less still with a phone.
    const drift = 1 + 0.035 * Math.sin(clock * (0.2 + (w.own % 7) * 0.03) + w.own * 1.7);
    const goal = w.pace * drift * (w.kind === "ride" ? 1 : uphill(rise)) * (w.busy ? 0.88 : 1) * slow * clamp(1.25 - Math.abs(off) * 0.55, 0.35, 1);
    w.speed += (goal - w.speed) * (1 - Math.exp(-dt * 4));
    w.x -= Math.sin(w.yaw) * w.speed * dt;
    w.z -= Math.cos(w.yaw) * w.speed * dt;
    w.moved = w.speed * dt;
    // At arm's length, as after a corner, both give a little sideways.
    if (press) {
      const by = clamp(press * 2, -0.45, 0.45) * dt, sx = w.x - fz * by, sz = w.z + fx * by;
      if (!paths.blocked(sx, sz, 0.3)) { w.x = sx; w.z = sz; }
    }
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
    // Beside their friend, or a step behind while someone comes the other way.
    const file = l.file * l.file * (3 - 2 * l.file), out = w.beside * (1 - 0.75 * file), back = 0.95 * file;
    let x = l.x + out * c + back * s, z = l.z - out * s + back * c;
    // Where two do not fit, one drops behind.
    if (paths.blocked(x, z, 0.32)) { x = l.x + s * 0.95; z = l.z + c * 0.95; }
    const k = 1 - Math.exp(-dt * 3.5), ox = w.x, oz = w.z;
    // Keep up first, then close the gap, never at more than a brisk walk.
    let mx = l.moved * -s + (x - w.x) * k, mz = l.moved * -c + (z - w.z) * k;
    // They fall behind by going slower, not backwards.
    const on = -mx * s - mz * c, least = l.moved * 0.25;
    if (on < least) { mx -= (least - on) * s; mz -= (least - on) * c; }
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
