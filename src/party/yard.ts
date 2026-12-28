import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { chapter } from "../hill/chapter.ts";
import type { Elevation, Ring } from "../site.ts";
import { booth, fire, poles, table, truss } from "./place.ts";

// What stands in the yard for the party: the DJ's deck with its table and speakers, the truss for the lights, strings of bulbs,
// the fire pit with logs to sit on, tables with cups and coolers, and a banner. Everything still is one mesh.

const BLACK = 0x17181b, STEEL = 0x9a9da3, WOOD = 0x6b4a33, DARK = 0x33261d;

export function createYard(ground: Elevation) {
  const group = new Group(), parts: BufferGeometry[] = [], bright: BufferGeometry[] = [], low: Ring[] = [];
  group.name = "party-yard";
  const tone = (geometry: BufferGeometry, color: number, gain = 1) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, c = new Color(color).multiplyScalar(gain);
    g.deleteAttribute("uv");
    g.setAttribute("color", new Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3));
    return g;
  };
  const put = (g: BufferGeometry, color: number, x: number, y: number, z: number) => void parts.push(tone(g, color).translate(x, y, z));
  const glow = (g: BufferGeometry, color: number, gain: number, x: number, y: number, z: number) => void bright.push(tone(g, color, gain).translate(x, y, z));
  const box = (w: number, h: number, d: number, color: number, x: number, y: number, z: number) => put(new BoxGeometry(w, h, d), color, x, y, z);
  const stops = (x: number, z: number, w: number, d: number) => void low.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => ({ x: x + (u * w) / 2, z: z + (v * d) / 2 })));
  /** A straight rod between two places. */
  const rod = (a: Vector3, b: Vector3, r: number, color: number, sides = 8) => {
    const way = b.clone().sub(a), g = new CylinderGeometry(r, r, way.length(), sides).rotateX(Math.PI / 2);
    g.lookAt(way.normalize());
    put(g, color, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  };

  // ---- The deck, the table and what is on it ----
  const { x: bx, z: bz, deep, wide } = booth;
  const corners = [-1, 1].flatMap((u) => [-1, 1].map((v) => ground(bx + (u * deep) / 2, bz + (v * wide) / 2)));
  const deck = Math.max(...corners) + 0.26, foot = Math.min(...corners);
  box(deep, 0.05, wide, WOOD, bx, deck - 0.025, bz);
  for (let i = 1; i < 16; i++) box(deep, 0.004, 0.008, DARK, bx, deck + 0.001, bz - wide / 2 + (i * wide) / 16);
  for (const u of [-1, 1]) box(0.04, deck - foot + 0.1, wide, DARK, bx + u * (deep / 2 - 0.03), (deck + foot) / 2 - 0.08, bz);
  for (const v of [-1, 1]) box(deep, deck - foot + 0.1, 0.04, DARK, bx, (deck + foot) / 2 - 0.08, bz + v * (wide / 2 - 0.03));
  stops(bx, bz, deep, wide);
  const tx = bx - 0.62;
  // A cloth hangs in front of the table. Its strip of light is in lights.ts.
  box(0.62, 0.04, 2, BLACK, tx, deck + 0.98, bz);
  box(0.02, 0.96, 2.02, 0x0e0f12, tx - 0.31, deck + 0.49, bz);
  for (const v of [-1, 1]) box(0.6, 0.96, 0.02, 0x0e0f12, tx, deck + 0.49, bz + v * 1);
  for (const v of [-0.62, 0.62]) {
    box(0.42, 0.09, 0.4, 0x222329, tx + 0.02, deck + 1.045, bz + v);
    put(new CylinderGeometry(0.15, 0.155, 0.02, 32), 0x0b0b0d, tx + 0.03, deck + 1.1, bz + v);
    put(new CylinderGeometry(0.052, 0.052, 0.006, 20), 0xc9cbd1, tx + 0.03, deck + 1.114, bz + v);
    glow(new BoxGeometry(0.075, 0.006, 0.13), 0x5fb4ff, 1.3, tx - 0.14, deck + 1.094, bz + v);
    for (let k = 0; k < 4; k++) glow(new BoxGeometry(0.024, 0.006, 0.024), [0x33ff88, 0xff8a1f, 0xff3158, 0x4a7bff][k], 1.6, tx + 0.19, deck + 1.094, bz + v - 0.12 + k * 0.08);
  }
  box(0.42, 0.11, 0.32, 0x1a1b20, tx + 0.02, deck + 1.055, bz);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) put(new CylinderGeometry(0.012, 0.014, 0.022, 10), 0xb8bbc2, tx - 0.12 + k * 0.07, deck + 1.12, bz - 0.11 + i * 0.073);
  for (let i = 0; i < 9; i++) glow(new BoxGeometry(0.012, 0.005, 0.012), i > 7 ? 0xff3322 : i > 5 ? 0xffc21a : 0x3dff66, 1.8, tx - 0.08 + i * 0.022, deck + 1.112, bz + 0.004);
  // A laptop on a stand.
  box(0.26, 0.012, 0.36, 0xa9acb3, tx + 0.06, deck + 1.26, bz + 0.02);
  put(new BoxGeometry(0.012, 0.24, 0.36).rotateZ(0.22), 0xa9acb3, tx - 0.1, deck + 1.38, bz + 0.02);
  glow(new BoxGeometry(0.004, 0.21, 0.33).rotateZ(0.22), 0x9fc4ff, 0.9, tx - 0.09, deck + 1.38, bz + 0.02);

  // ---- Speakers: a bass box with a top on each side ----
  for (const v of [-1, 1]) {
    const z = bz + v * 2.35, x = bx - 0.75, y = ground(x, z) - 0.03, face = x - 0.33;
    stops(x, z, 0.75, 0.75);
    box(0.64, 0.62, 0.66, BLACK, x, y + 0.31, z);
    box(0.64, 0.62, 0.66, BLACK, x, y + 0.94, z);
    box(0.4, 0.78, 0.44, BLACK, x + 0.04, y + 1.65, z);
    for (const [up, r, out] of [[0.31, 0.235, 0], [0.94, 0.235, 0], [1.5, 0.16, 0.165]]) {
      put(new CylinderGeometry(r, r, 0.012, 28).rotateZ(Math.PI / 2), 0x3a3c42, face + out, y + up, z);
      put(new CylinderGeometry(r * 0.86, r * 0.86, 0.02, 28).rotateZ(Math.PI / 2), 0x101114, face + out - 0.001, y + up, z);
      put(new SphereGeometry(r * 0.34, 16, 8).scale(0.4, 1, 1), 0x2b2c31, face + out - 0.008, y + up, z);
    }
    box(0.014, 0.17, 0.3, 0x3a3c42, face + 0.165, y + 1.85, z);
  }

  // ---- Truss ----
  const [t0, t1] = truss.z.map((z) => ground(truss.x, z)), bar = Math.max(t0, t1) + truss.high;
  truss.z.forEach((z, k) => {
    const y = [t0, t1][k];
    stops(truss.x, z, 0.4, 0.4);
    box(0.7, 0.03, 0.7, BLACK, truss.x, y + 0.015, z);
    for (const u of [-0.11, 0.11]) for (const v of [-0.11, 0.11]) rod(new Vector3(truss.x + u, y, z + v), new Vector3(truss.x + u, bar + 0.11, z + v), 0.02, STEEL);
    for (let h = 0.1, i = 0; h < bar - y - 0.2; h += 0.32, i++) for (const u of [-0.11, 0.11]) rod(new Vector3(truss.x + u, y + h, z + (i % 2 ? 0.11 : -0.11)), new Vector3(truss.x + u, y + h + 0.32, z + (i % 2 ? -0.11 : 0.11)), 0.009, STEEL, 5);
  });
  for (const u of [-0.11, 0.11]) for (const v of [-0.11, 0.11]) rod(new Vector3(truss.x + u, bar + v, truss.z[0] - 0.12), new Vector3(truss.x + u, bar + v, truss.z[1] + 0.12), 0.02, STEEL);
  const span = truss.z[1] - truss.z[0];
  for (let i = 0; i < 17; i++) for (const u of [-0.11, 0.11]) rod(new Vector3(truss.x + u, bar + (i % 2 ? 0.11 : -0.11), truss.z[0] + (span * i) / 17), new Vector3(truss.x + u, bar + (i % 2 ? -0.11 : 0.11), truss.z[0] + (span * (i + 1)) / 17), 0.009, STEEL, 5);
  /** Where the moving lights hang. */
  const heads = Array.from({ length: 6 }, (_, i) => new Vector3(truss.x - 0.16, bar - 0.36, truss.z[0] + 0.45 + ((span - 0.9) * i) / 5));
  for (const h of heads) { box(0.2, 0.09, 0.24, BLACK, h.x + 0.05, h.y + 0.2, h.z); for (const v of [-0.13, 0.13]) box(0.07, 0.24, 0.03, BLACK, h.x + 0.05, h.y + 0.08, h.z + v); }

  // ---- Strings of bulbs, from the porch and the truss to poles along the fence ----
  const bulbs: Vector3[] = [], tops = poles.map(([x, z]) => { const y = ground(x, z); rod(new Vector3(x, y - 0.2, z), new Vector3(x, y + 4.1, z), 0.045, WOOD); stops(x, z, 0.16, 0.16); return new Vector3(x, y + 4.02, z); });
  const [north, side, south, corner] = tops, porch = [new Vector3(-700.75, 14.3, -106.4), new Vector3(-700.75, 14.3, -110.8)], arch = truss.z.map((z) => new Vector3(truss.x, bar + 0.15, z));
  const strings: [Vector3, Vector3, number][] = [[porch[1], north, 0.9], [porch[0], side, 1], [arch[0], side, 0.75], [arch[1], south, 0.75], [arch[1], corner, 0.35], [porch[0], south, 1.05], [north, side, 0.4], [side, south, 0.4], [corner, south, 0.55]];
  for (const [a, b, sag] of strings) {
    const long = a.distanceTo(b), n = Math.max(4, Math.round(long / 0.72)), at = (t: number) => a.clone().lerp(b, t).setY(a.y + (b.y - a.y) * t - 4 * sag * t * (1 - t));
    for (let i = 0; i < n; i++) {
      rod(at(i / n), at((i + 1) / n), 0.007, BLACK, 4);
      const p = at((i + 0.5) / n);
      put(new CylinderGeometry(0.016, 0.02, 0.06, 7), BLACK, p.x, p.y - 0.03, p.z);
      bulbs.push(p.setY(p.y - 0.095));
      glow(new SphereGeometry(0.036, 12, 9), 0xffc070, 3.2, p.x, p.y, p.z);
    }
  }

  // ---- Fire pit: a ring of stones, logs that burn, and longer ones to sit on ----
  const fy = ground(fire.x, fire.z), stone = [0x7d6b5c, 0x6a5a50, 0x8b7a6a, 0x5d5149];
  for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2, x = fire.x + Math.cos(a) * 0.62, z = fire.z + Math.sin(a) * 0.62; put(new IcosahedronGeometry(0.17, 1).scale(1, 0.8, 0.85).rotateY(-a), stone[i % 4], x, ground(x, z) + 0.08, z); }
  put(new CylinderGeometry(0.52, 0.52, 0.05, 20), 0x14100d, fire.x, fy + 0.02, fire.z);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; rod(new Vector3(fire.x + Math.cos(a) * 0.4, fy + 0.07, fire.z + Math.sin(a) * 0.4), new Vector3(fire.x - Math.cos(a) * 0.06, fy + 0.42, fire.z - Math.sin(a) * 0.06), 0.05, 0x2a1b12, 7); }
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.36 * Math.sqrt(i / 14); glow(new IcosahedronGeometry(0.045 + 0.02 * (i % 3), 0), 0xff4a10, 1.5, fire.x + Math.cos(a) * r, fy + 0.075, fire.z + Math.sin(a) * r); }
  low.push(Array.from({ length: 10 }, (_, i) => ({ x: fire.x + Math.cos((i / 10) * Math.PI * 2) * 0.8, z: fire.z + Math.sin((i / 10) * Math.PI * 2) * 0.8 })));

  // ---- The table that somebody dances on ----
  {
    const { x, z, high } = table, y = ground(x, z);
    for (let i = 0; i < 5; i++) box(0.17, 0.045, 1.9, WOOD, x - 0.36 + i * 0.18, y + high - 0.022, z);
    for (const v of [-0.7, 0.7]) { box(0.8, 0.09, 0.06, DARK, x, y + high - 0.09, z + v); for (const u of [-1, 1]) rod(new Vector3(x + u * 0.52, y - 0.05, z + v), new Vector3(x + u * 0.2, y + high - 0.06, z + v), 0.045, DARK, 4); }
    stops(x, z, 1.1, 1.9);
  }

  // ---- A table with cups, and coolers beside it ----
  const cx = -708.6, cz = -96.9 - 0.95, cy = ground(cx, cz);
  box(1.8, 0.035, 0.7, 0xd9d8d2, cx, cy + 0.74, cz);
  for (const u of [-0.8, 0.8]) for (const v of [-0.28, 0.28]) rod(new Vector3(cx + u, cy - 0.05, cz + v), new Vector3(cx + u, cy + 0.73, cz + v), 0.014, STEEL, 6);
  stops(cx, cz, 1.8, 0.7);
  const cup = (x: number, y: number, z: number) => { put(new CylinderGeometry(0.047, 0.032, 0.118, 14, 1), 0xb3141c, x, y + 0.059, z); put(new CylinderGeometry(0.043, 0.043, 0.004, 14), 0xeceae4, x, y + 0.118, z); };
  for (let i = 0; i < 14; i++) cup(cx - 0.72 + (i % 7) * 0.12 + (i > 6 ? 0.05 : 0), cy + 0.757, cz - 0.16 + (i > 6 ? 0.17 : 0));
  for (let i = 0; i < 3; i++) cup(cx + 0.5 + i * 0.03, cy + 0.757 + i * 0.02, cz + 0.12);
  for (const [x, z, color] of [[cx + 1.45, cz, 0xb8292c], [cx - 1.4, cz + 0.02, 0x2f5f94]] as const) { const y = ground(x, z); box(0.72, 0.36, 0.42, color, x, y + 0.18, z); box(0.74, 0.07, 0.44, 0xecebe6, x, y + 0.395, z); stops(x, z, 0.74, 0.44); }

  const solid = new Mesh(mergeGeometries(parts), new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }));
  solid.castShadow = solid.receiveShadow = true;
  const shining = new Mesh(mergeGeometries(bright), new MeshBasicMaterial({ vertexColors: true }));

  // ---- Banner under the truss ----
  // The tests have no page to write on.
  if (typeof document === "undefined") { group.add(solid, shining); return done(); }
  const canvas = document.createElement("canvas"), pen = (canvas.width = 1024, canvas.height = 176, canvas.getContext("2d")!);
  pen.fillStyle = "#121215"; pen.fillRect(0, 0, 1024, 176); pen.strokeStyle = "#cfa24a"; pen.lineWidth = 7; pen.strokeRect(14, 14, 996, 148);
  pen.fillStyle = "#f3e2b4"; pen.font = "800 100px 'Avenir Next', 'Helvetica Neue', Arial, sans-serif"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText(chapter.banner, 512, 94, 920);
  const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace; map.anisotropy = 8;
  const banner = new Mesh(new PlaneGeometry(3.9, 0.67).rotateY(-Math.PI / 2), new MeshStandardMaterial({ map, roughness: 0.9 }));
  banner.position.set(truss.x + 0.02, bar + 0.52, (truss.z[0] + truss.z[1]) / 2);
  for (const v of [-1.9, 1.9]) { const post = new Mesh(new CylinderGeometry(0.018, 0.018, 0.86, 6), new MeshStandardMaterial({ color: STEEL })); post.position.set(truss.x + 0.05, bar + 0.45, banner.position.z + v); group.add(post); }
  group.add(solid, shining, banner);
  return done();
  function done() { return { group, low, bulbs, heads, deck, fireAt: new Vector3(fire.x, fy, fire.z) }; }
}
export type Yard = ReturnType<typeof createYard>;
