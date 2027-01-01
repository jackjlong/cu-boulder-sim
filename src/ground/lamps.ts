import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial } from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { osmNumber, surfaces } from "../districts.ts";
import type { Doorway } from "../kit/hall.ts";
import { lit } from "../kit/lit.ts";
import { perimeterRoads } from "../perimeter.ts";
import { clearOfBuses } from "../rides/route.ts";
import type { Elevation, Ring } from "../site.ts";
import { addLight } from "../surfaces/index.ts";
import type { GeoCollection, LineProps } from "../worlds/boulder/main-campus/grounds/types.ts";

// Lamp posts along the walks and streets of campus, and the light of every lamp and doorway outdoors. No survey of the posts
// is public, so their places are a guess: a post every 26 m beside a walk, where nothing else stands.

/** Main campus. Streets on the Hill and past 28th Street keep their own. */
const area = { west: -500, east: 1110, north: -590, south: 900 };
const WALK = { every: 26, apart: 19, high: 4.4 };
const STREET = { every: 42, apart: 24, high: 7.2 };

type Line = { kind: string; width: number; line: number[][] };
/** Something a post keeps away from, by `clear` metres. */
type Trunk = { x: number; z: number; clear?: number };
export type Post = { x: number; z: number; yaw: number; street: boolean };

/** Sorts things into squares of 24 m, to find those near a place. */
function near<T>() {
  const squares = new Map<number, T[]>();
  const key = (x: number, z: number) => Math.floor(x / 24) * 4096 + Math.floor(z / 24);
  return {
    put(x: number, z: number, thing: T) {
      const k = key(x, z), list = squares.get(k);
      if (list) list.push(thing);
      else squares.set(k, [thing]);
    },
    *at(x: number, z: number) {
      for (const i of [-24, 0, 24]) for (const j of [-24, 0, 24]) yield* squares.get(key(x + i, z + j)) ?? [];
    },
  };
}
const toLine = (x: number, z: number, [a, b, c, d]: number[]) => {
  const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a - dx * t, z - b - dz * t);
};

/** Every walk and street under the sky, each once: the survey of Main Campus, its rim, and the districts round them. */
export function lines(roads: GeoCollection<LineProps>): Line[] {
  const survey = roads.features.filter(({ properties: p }) => !p.tunnel).map(({ properties: p, geometry }) => ({
    id: osmNumber(p.osm_id),
    kind: p.footway === "crossing" || p.highway === "steps" ? "crossing" : p.class === "path" || p.class === "cycle" ? "path" : "road",
    width: p.width_m,
    line: geometry.coordinates as number[][],
  }));
  const rim = perimeterRoads.map(({ id, kind, width, line }) => ({ id, kind: kind === "street" || kind === "broadway" ? "road" : kind === "crossing" ? kind : "path", width, line }));
  // The districts have the tunnels too, but do not say that they are tunnels.
  const known = new Set([...roads.features.map(({ properties: p }) => osmNumber(p.osm_id)), ...rim.map(({ id }) => id)]);
  return [...survey, ...rim, ...(surfaces.streets as (Line & { id: number })[]).filter(({ id }) => !known.has(id))];
}

/** Where posts stand: beside each walk, first on one side and then on the other, clear of paving, walls and trunks, and never on
 * something built, such as a stair, or right at its foot. */
export function lampPosts(lines: readonly Line[], walls: readonly Ring[], trunks: readonly Trunk[], built = (_x: number, _z: number) => false): Post[] {
  const paving = near<number[]>(), solid = near<number[]>(), trees = near<Trunk>(), posts = near<Post>();
  // Cut long pieces short, so that each lies in the squares round its middle.
  const pieces = (points: readonly number[][], put: (x: number, z: number, piece: number[]) => void) => {
    for (let i = 1; i < points.length; i++) {
      const [[a, b], [c, d]] = [points[i - 1], points[i]], n = Math.ceil(Math.hypot(c - a, d - b) / 16) || 1;
      for (let k = 0; k < n; k++) {
        const at = (t: number) => [a + (c - a) * t, b + (d - b) * t];
        const [p, q] = [at(k / n), at((k + 1) / n)];
        put((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, [...p, ...q]);
      }
    }
  };
  const ways = lines.filter(({ line }) => line.some(([x, z]) => x > area.west - 30 && x < area.east + 30 && z > area.north - 30 && z < area.south + 30));
  for (const { line, width } of ways) pieces(line, (x, z, piece) => paving.put(x, z, [...piece, width / 2]));
  const halls = walls.map((ring) => ({ ring, box: [Math.min(...ring.map((p) => p.x)), Math.max(...ring.map((p) => p.x)), Math.min(...ring.map((p) => p.z)), Math.max(...ring.map((p) => p.z))] }));
  for (const { ring } of halls) pieces([...ring, ring[0]].map(({ x, z }) => [x, z]), (x, z, piece) => solid.put(x, z, piece));
  for (const tree of trunks) trees.put(tree.x, tree.z, tree);
  const inside = (x: number, z: number) =>
    halls.some(({ ring, box: [w, e, n, s] }) => {
      if (x < w || x > e || z < n || z > s) return false;
      let odd = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
        if (ring[i].z > z !== ring[j].z > z && x < ((ring[j].x - ring[i].x) * (z - ring[i].z)) / (ring[j].z - ring[i].z) + ring[i].x) odd = !odd;
      return odd;
    });
  const out: Post[] = [];
  const stand = (x: number, z: number, yaw: number, street: boolean) => {
    if (x < area.west || x > area.east || z < area.north || z > area.south) return false;
    const apart = street ? STREET.apart : WALK.apart;
    for (const other of posts.at(x, z)) if (Math.hypot(other.x - x, other.z - z) < apart) return false;
    for (const piece of paving.at(x, z)) if (toLine(x, z, piece) < piece[4] + 0.45) return false;
    for (const piece of solid.at(x, z)) if (toLine(x, z, piece) < 1.2) return false;
    for (const tree of trees.at(x, z)) if (Math.hypot(tree.x - x, tree.z - z) < (tree.clear ?? 1.9)) return false;
    if (inside(x, z) || [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(([dx, dz]) => built(x + dx, z + dz))) return false;
    const post = { x, z, yaw, street };
    posts.put(x, z, post);
    out.push(post);
    return true;
  };
  // Wide walks choose first. Streets come last and fill what is still dark.
  const order = ways.filter(({ kind, width }) => kind === "path" || (kind === "road" && width >= 7)).sort((a, b) => (a.kind === b.kind ? b.width - a.width : a.kind === "path" ? -1 : 1));
  for (const { kind, line, width } of order) {
    const street = kind === "road", every = street ? STREET.every : WALK.every;
    let left = every / 2, side = 1;
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, d]] = [line[i - 1], line[i]], long = Math.hypot(c - a, d - b);
      if (!long) continue;
      const [ux, uz] = [(c - a) / long, (d - b) / long];
      for (; left < long; left += every) {
        const off = width / 2 + (street ? 0.9 : 0.7);
        // Try the other side, then a few steps on, before giving up this one.
        for (const [s, on] of [[side, 0], [-side, 0], [side, 4], [-side, 4], [side, -4], [-side, -4]]) {
          const x = a + ux * (left + on) + uz * off * s, z = b + uz * (left + on) - ux * off * s;
          if (stand(x, z, Math.atan2(-uz * s, ux * s), street)) break;
        }
        side = -side;
      }
      left -= long;
    }
  }
  return out;
}

/** Sorts posts so that neighbours in the list are neighbours on campus. A short run of the list is then in the picture or not.
 * It takes turns between the digits of x and of z, which is the order of quarters within quarters of the map. */
export function inPatches(posts: readonly Post[]) {
  const quarter = ({ x, z }: Post) => {
    let all = 0;
    for (let bit = 1024; bit >= 8; bit /= 2) all = all * 4 + ((x + 1024) & bit ? 2 : 0) + ((z + 1024) & bit ? 1 : 0);
    return all;
  };
  return posts.map((post) => ({ post, at: quarter(post) })).sort((a, b) => a.at - b.at).map(({ post }) => post);
}

function postShape(high: number, arm: number) {
  const parts: BufferGeometry[] = [];
  const add = (geometry: BufferGeometry, tone: number) => {
    const g = geometry.toNonIndexed(), c = new Color(tone);
    g.deleteAttribute("uv");
    g.setAttribute("color", new Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3));
    parts.push(g);
  };
  const black = 0x1b1c1d;
  add(new CylinderGeometry(0.1, 0.13, 0.36, 10).translate(0, 0.16, 0), 0x8f8a82);
  add(new CylinderGeometry(0.045, 0.065, high, 8, 1, true).translate(0, high / 2 + 0.3, 0), black);
  add(new BoxGeometry(0.05, 0.06, arm).translate(0, high + 0.28, arm / 2), black);
  add(new BoxGeometry(0.3, 0.1, 0.56).translate(0, high + 0.3, arm), black);
  add(new BoxGeometry(0.22, 0.012, 0.44).translate(0, high + 0.244, arm), 0xd9d6cc);
  return mergeGeometries(parts);
}

/** The way up to a doorway, which posts leave free for 8.5 m. */
export const doorstep = ({ x, z, nx, nz, wide }: Doorway): Trunk[] =>
  [[1.5, 3.5], [6, 2.5]].map(([out, room]) => ({ x: x + nx * out, z: z + nz * out, clear: room + wide / 2 }));

/** Posts to add to the scene. Call it after the halls are built, because they say where their own lamps and doors are. */
export function campusLamps(ground: Elevation, roads: GeoCollection<LineProps>, walls: readonly Ring[], trunks: readonly Trunk[], built: (x: number, z: number) => boolean) {
  const taken = near<{ x: number; z: number }>();
  const posts = lampPosts(lines(roads), walls, [...trunks, ...lit.lamps.filter(({ style }) => style !== "wall")], built).filter(clearOfBuses);
  const material = new MeshStandardMaterial({ name: "lamp-post", vertexColors: true, roughness: 0.6, metalness: 0.2 });
  const meshes = [WALK, STREET].map(({ high }, i) => {
    const arm = i ? 1.3 : 0.42;
    const own = inPatches(posts.filter(({ street }) => street === !!i));
    const mesh = new InstancedMesh(postShape(high, arm), material, own.length);
    mesh.name = i ? "street-lamps" : "walk-lamps";
    mesh.castShadow = mesh.receiveShadow = true;
    own.forEach(({ x, z, yaw }, k) => {
      const y = ground(x, z);
      mesh.setMatrixAt(k, new Matrix4().makeRotationY(yaw).setPosition(x, y, z));
      const [hx, hz] = [x + Math.sin(yaw) * arm, z + Math.cos(yaw) * arm];
      taken.put(hx, hz, { x: hx, z: hz });
      addLight(i
        ? { at: [hx, y + high + 0.22, hz], color: 0xffdcb4, strength: 34, reach: 25, shine: 1.5 }
        : { at: [hx, y + high + 0.22, hz], color: 0xffd6a8, strength: 14, reach: 18, shine: 1.1 });
    });
    mesh.computeBoundingSphere();
    return mesh;
  });
  for (const { x, y, z, style } of lit.lamps) {
    addLight({ at: [x, y, z], color: 0xffc98a, strength: style === "wall" ? 3 : 10, reach: style === "wall" ? 8 : 15, shine: style === "wall" ? 0.5 : 1.1 });
    taken.put(x, z, { x, z });
  }
  // A light in the ceiling over each entrance, unless a lamp hangs there. Doors side by side share one.
  for (const { x, y, z, wide } of [...lit.doors].sort((a, b) => b.wide - a.wide)) {
    if ([...taken.at(x, z)].some((other) => Math.hypot(other.x - x, other.z - z) < 7)) continue;
    taken.put(x, z, { x, z });
    addLight({ at: [x, y, z], color: 0xffdcb0, strength: 6, reach: 11 });
  }
  return { meshes, posts };
}
