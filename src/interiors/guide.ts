import type { P3 } from "./collider.ts";
import type { Interior } from "./interior.ts";

type Point = { x: number; z: number };
type Node = { at: P3; next: { to: number; long: number }[]; cost: number; from: number };
const long = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const JOIN = 0.08;
const between = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Where along a line, 0 to 1, it comes closest to a point. */
const along = (a: P3, b: P3, p: P3) => {
  const [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return Math.min(1, Math.max(0, ((p[0] - a[0]) * x + (p[1] - a[1]) * y + (p[2] - a[2]) * z) / (x * x + y * y + z * z || 1)));
};

/** The lines of `paths` as one net. They join wherever a corner of one touches another. */
function net({ paths = [] }: Interior) {
  const nodes: Node[] = [];
  const find = (at: P3) => {
    const i = nodes.findIndex((node) => long(node.at, at) < JOIN);
    return i < 0 ? nodes.push({ at, next: [], cost: 0, from: -1 }) - 1 : i;
  };
  for (const line of paths) line.forEach(find);
  for (const line of paths)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const on = nodes
        .map((node, j) => ({ j, t: along(a, b, node.at) }))
        .filter(({ j, t }) => long(between(a, b, t), nodes[j].at) < JOIN)
        .sort((p, q) => p.t - q.t);
      for (let k = 1; k < on.length; k++) {
        const [p, q] = [on[k - 1].j, on[k].j];
        const far = long(nodes[p].at, nodes[q].at);
        nodes[p].next.push({ to: q, long: far });
        nodes[q].next.push({ to: p, long: far });
      }
    }
  return nodes;
}
const nets = new WeakMap<Interior, Node[]>();

/** The way out of a building toward a place outside: corners to walk to, and the door they end at.
 * `beyond` tells how far the place is from a door. */
export function wayOut(interior: Interior, from: Point & { y: number }, beyond: (door: Point) => number): P3[] | undefined {
  let nodes = nets.get(interior);
  if (!nodes) nets.set(interior, (nodes = net(interior)));
  if (!nodes.length) return;
  for (const node of nodes) [node.cost, node.from] = [Infinity, -1];
  // Join the net at the closest point of a line on this floor.
  let least = Infinity;
  let entry: { at: P3; ends: [number, number] } | undefined;
  nodes.forEach((node, i) => {
    for (const { to } of node.next) {
      if (to < i) continue;
      const [a, b] = [node.at, nodes[to].at];
      const at = between(a, b, along(a, b, [from.x, from.y, from.z]));
      const away = Math.hypot(at[0] - from.x, at[2] - from.z) + 6 * Math.abs(at[1] - from.y);
      if (away < least) [least, entry] = [away, { at, ends: [i, to] }];
    }
  });
  if (!entry) return;
  const open = new Set<number>();
  for (const i of entry.ends) {
    nodes[i].cost = long(entry.at, nodes[i].at);
    open.add(i);
  }
  while (open.size) {
    let i = -1;
    for (const j of open) if (i < 0 || nodes[j].cost < nodes[i].cost) i = j;
    open.delete(i);
    for (const { to, long: far } of nodes[i].next)
      if (nodes[i].cost + far < nodes[to].cost - 1e-6) {
        nodes[to].cost = nodes[i].cost + far;
        nodes[to].from = i;
        open.add(to);
      }
  }
  // Each named door is reached from the end of a line beside it.
  let best = Infinity;
  let end = -1;
  let exit: Point = from;
  for (const door of interior.doors.filter(({ name }) => name))
    nodes.forEach((node, i) => {
      const gap = Math.hypot(node.at[0] - door.x, node.at[2] - door.z);
      const total = node.cost + gap + beyond(door);
      if (gap < 2 && total < best) [best, end, exit] = [total, i, door];
    });
  if (end < 0) return;
  const way: P3[] = [];
  for (let i = end; i >= 0; i = nodes[i].from) way.unshift(nodes[i].at);
  if (least > 0.6) way.unshift(entry.at);
  // A last step outside, straight on through the door.
  const last = nodes[end].at;
  const before = nodes[nodes[end].from < 0 ? nodes[end].next[0].to : nodes[end].from].at;
  const far = Math.hypot(last[0] - before[0], last[2] - before[2]) || 1;
  const dx = (last[0] - before[0]) / far, dz = (last[2] - before[2]) / far;
  // It ends in the open. A porch can belong to the rooms, as at the UMC, and there nobody has to turn back to the door.
  let step = 2.5;
  const within = (x: number, z: number) => interior.plan.some(([w, e, n, s]) => x > w && x < e && z > n && z < s);
  while (step < 9 && within(last[0] + dx * step, last[2] + dz * step)) step += 0.5;
  const out: P3 = [last[0] + dx * step, last[1], last[2] + dz * step];
  const x = from.x - exit.x, z = from.z - exit.z;
  if (x * dx + z * dz > 0.2 && Math.abs(x * dz - z * dx) < 2.5) return [out];
  way.push(out);
  return way;
}

/** Doors that lead into a place on the map. */
export const doorsOf = (interiors: readonly Interior[], place: string) =>
  interiors.flatMap(({ name: building, doors }) =>
    doors.filter((door) => door.name && (door.place ?? building) === place).map(({ x, z }) => ({ x, z, kind: "main" })),
  );

/** Surveyed entrances of a place that can be entered only in part, away from the doors that open. They stay on the map. */
export function shutDoorsOf<T extends Point>(interiors: readonly Interior[], { name, entrances = [] }: { name: string; entrances?: readonly T[] }) {
  if (!interiors.some((interior) => interior.partial && interior.name === name)) return [];
  const doors = doorsOf(interiors, name);
  return entrances.filter((e) => doors.every((door) => Math.hypot(e.x - door.x, e.z - door.z) > 20));
}

type Course = {
  update(from: Point): { next: Point; distance: number; direct: boolean };
  readonly points: Point[];
};
const flat = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

/** Adds the way through the rooms to a guide that only knows the outdoors. */
export function throughRooms(course: Course, goal: Point, inside: () => Interior | undefined): Course {
  let way: Point[] | undefined;
  let checked: Point | undefined;
  let gate: NonNullable<Interior["gates"]>[number] | undefined;
  return {
    update(from: Point & { y?: number }) {
      const interior = inside();
      if (!interior?.paths) {
        way = checked = undefined;
        const outdoors = course.update(from);
        // A place under the sky, such as Folsom Field. Between its stands the walks outside are out of reach, so the nearest gate comes first
        // and then the way straight on from it. The guide outdoors looks for a way again after every 12 m.
        if (interior?.gates) gate = interior.gates.reduce((a, b) => (flat(from, b) < flat(from, a) ? b : a));
        if (!outdoors.direct || (gate && !interior && flat(from, gate) > 17)) gate = undefined;
        if (!gate) return outdoors;
        const on = (from.x - gate.x) * gate.nx + (from.z - gate.z) * gate.nz > -1 ? 18 : 0;
        const next = { x: gate.x + gate.nx * on, z: gate.z + gate.nz * on };
        return { next, distance: flat(from, next) + flat(next, goal), direct: true };
      }
      if (!checked || flat(checked, from) > 1) {
        checked = { x: from.x, z: from.z };
        way = wayOut(interior, { ...from, y: from.y ?? interior.entry }, (door) => flat(door, goal))?.map(([x, , z]) => ({ x, z }));
      }
      if (!way) return { next: goal, distance: flat(from, goal), direct: true };
      while (way.length > 1 && flat(from, way[0]) < 0.45) way.shift();
      const rest = way.reduce((sum, p, i) => sum + flat(p, way![i + 1] ?? goal), 0);
      return { next: way[0], distance: flat(from, way[0]) + rest, direct: false };
    },
    get points() {
      return way ?? course.points;
    },
  };
}
