import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  DoubleSide,
  type Material,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Shared by the bus, the scooter and the hoverboard. Every part with the same
// finish becomes one mesh, and its color sits in the vertices.

export const finishes = {
  /** Car paint under clear lacquer. */
  paint: new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.46, clearcoat: 0.75, clearcoatRoughness: 0.09 }),
  /** Plastic, rubber, fabric and floor. */
  plain: new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
  /** Moulded shells with a slight sheen. */
  shell: new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }),
  metal: new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.85 }),
  /** Lamps and lit signs. They keep their color in the shade. */
  lamp: new MeshBasicMaterial({ vertexColors: true }),
  /** Tinted window glass, seen from both sides. */
  glass: new MeshStandardMaterial({
    color: 0x10171a,
    roughness: 0.05,
    metalness: 0.2,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: DoubleSide,
  }),
};
export type Finish = keyof typeof finishes;

export type XYZ = readonly [number, number, number];
const up = new Vector3(0, 1, 0);

export function createShapes() {
  const parts = new Map<Finish, BufferGeometry[]>();

  function add(finish: Finish, geometry: BufferGeometry, tint: number, at?: XYZ, turn?: XYZ) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    for (const name of Object.keys(g.attributes)) if (!["position", "normal"].includes(name)) g.deleteAttribute(name);
    if (turn) {
      g.rotateX(turn[0]);
      g.rotateY(turn[1]);
      g.rotateZ(turn[2]);
    }
    if (at) g.translate(...at);
    const color = new Color(tint);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    const list = parts.get(finish);
    if (list) list.push(g);
    else parts.set(finish, [g]);
  }

  const box = (finish: Finish, tint: number, at: XYZ, size: XYZ, round = 0.01, turn?: XYZ) =>
    add(finish, new RoundedBoxGeometry(...size, round > 0.03 ? 3 : 1, Math.min(round, ...size.map((s) => s / 2.01))), tint, at, turn);

  /** A straight round bar between two points. */
  function bar(finish: Finish, tint: number, a: XYZ, b: XYZ, r: number, r2 = r, sides = 10) {
    const from = new Vector3(...a),
      axis = new Vector3(...b).sub(from);
    const g = new CylinderGeometry(r2, r, axis.length(), sides);
    g.translate(0, axis.length() / 2, 0);
    g.applyMatrix4(new Matrix4().lookAt(new Vector3(), axis, Math.abs(axis.y) > axis.length() * 0.99 ? new Vector3(1, 0, 0) : up).multiply(new Matrix4().makeRotationX(-Math.PI / 2)));
    add(finish, g, tint, a);
  }

  /** A bent tube through the points. */
  function pipe(finish: Finish, tint: number, points: XYZ[], r: number, segments = points.length * 4, sides = 8, tension = 0.2) {
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, "catmullrom", tension);
    add(finish, new TubeGeometry(curve, segments, r, sides), tint);
  }

  /** A turned solid around the x axis, from [radius, x] pairs. */
  const wheel = (finish: Finish, tint: number, profile: [number, number][], at: XYZ, sides = 36) =>
    add(finish, new LatheGeometry(profile.map(([r, x]) => new Vector2(r, x)), sides).rotateZ(-Math.PI / 2), tint, at);

  const ring = (finish: Finish, tint: number, at: XYZ, r: number, thick: number, turn?: XYZ, arc = Math.PI * 2) =>
    add(finish, new TorusGeometry(r, thick, 8, 32, arc), tint, at, turn);

  /**
   * A smooth surface over a grid. `at(u, v)` gives the point, and `look` picks
   * the finish and color of each cell, or nothing to leave a hole.
   */
  function skin(
    us: number[],
    vs: number[],
    at: (u: number, v: number) => XYZ,
    look: (u: number, v: number) => readonly [Finish, number] | undefined,
    flip = false,
  ) {
    const g = new BufferGeometry();
    const points: number[] = [],
      index: number[] = [];
    for (const v of vs) for (const u of us) points.push(...at(u, v));
    const n = us.length;
    for (let j = 0; j + 1 < vs.length; j++)
      for (let i = 0; i + 1 < n; i++) {
        const a = j * n + i,
          b = a + 1,
          c = a + n,
          d = c + 1;
        index.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
      }
    g.setAttribute("position", new Float32BufferAttribute(points, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    // Hand each cell to its own finish after the normals are shared.
    const groups = new Map<string, { finish: Finish; tint: number; cells: number[] }>();
    for (let j = 0, k = 0; j + 1 < vs.length; j++)
      for (let i = 0; i + 1 < n; i++, k += 6) {
        const cell = look((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2);
        if (!cell) continue;
        const key = cell.join();
        const group = groups.get(key) ?? { finish: cell[0], tint: cell[1], cells: [] };
        group.cells.push(...index.slice(k, k + 6));
        groups.set(key, group);
      }
    for (const { finish, tint, cells } of groups.values()) {
      const piece = new BufferGeometry();
      piece.setAttribute("position", g.attributes.position);
      piece.setAttribute("normal", g.attributes.normal);
      piece.setIndex(cells);
      add(finish, piece, tint);
    }
  }

  /** One merged geometry for each finish used. */
  function build() {
    return new Map([...parts].map(([finish, list]) => [finish, mergeGeometries(list)!] as const));
  }
  return { add, box, bar, pipe, wheel, ring, skin, build };
}
export type Shapes = ReturnType<typeof createShapes>;
export type Parts = ReturnType<Shapes["build"]>;

/** Meshes for built parts. Several models can share the same parts. */
export function meshes(parts: Parts, options: { shadow?: boolean; materials?: Partial<Record<Finish, Material>> } = {}) {
  const group = new Group();
  for (const [finish, geometry] of parts) {
    const mesh = new Mesh(geometry, options.materials?.[finish] ?? finishes[finish]);
    mesh.name = finish;
    const solid = finish !== "glass" && finish !== "lamp";
    mesh.castShadow = solid && options.shadow !== false;
    mesh.receiveShadow = solid;
    if (finish === "glass") mesh.renderOrder = 3;
    group.add(mesh);
  }
  return group;
}

/** Evenly spaced numbers that always include the given breaks. */
export function span(from: number, to: number, step: number, breaks: number[] = []) {
  const stops = [from, ...breaks.filter((b) => b > from && b < to).sort((a, b) => a - b), to];
  const out = [from];
  for (let i = 1; i < stops.length; i++) {
    const n = Math.max(1, Math.round((stops[i] - stops[i - 1]) / step));
    for (let k = 1; k <= n; k++) out.push(stops[i - 1] + ((stops[i] - stops[i - 1]) * k) / n);
  }
  return out;
}
