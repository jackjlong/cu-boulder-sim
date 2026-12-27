import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide,
  Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, ShapeUtils, TubeGeometry, Vector2, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { materialColor, normalView, positionWorld, sin, vec3 } from "three/tsl";
import { breezeTime } from "./breeze.ts";
import { withNodes } from "./surfaces/material.ts";
import { tintedBatch } from "./landmarkMesh.ts";

// OSM way 212000873, in campus metres. The parent supplies the deck at local y = 0.
export const poolRing: number[][] = [
  [1401.72, 608.33], [1401.72, 611.92], [1403.1, 612.72], [1404.87, 613.29],
  [1406.65, 613.69], [1408.65, 613.86], [1410.31, 613.86], [1411.86, 613.63],
  [1413.4, 613], [1415.41, 612.26], [1414.78, 611], [1414.55, 609.53],
  [1414.67, 608.04], [1415.35, 606.33], [1412.77, 604.8], [1411.75, 605.87],
  [1410.31, 606.78], [1408.48, 607.58], [1406.93, 608.27], [1404.7, 608.38],
];

const outline = poolRing.map(([x, z]) => new Vector2(x, z));
const waterY = 0.035;

// Rows are centred on the seats. Local +X runs from the headrest to the foot.
const rows = [
  { x: 1399.42, z: 610.2, yaw: 0, count: 5 },
  { x: 1403.05, z: 606.16, yaw: -Math.PI / 2, count: 5 },
  { x: 1404.45, z: 615.54, yaw: 1.29, count: 4 },
  { x: 1410.2, z: 616.04, yaw: 1.64, count: 4 },
  { x: 1417.06, z: 609.41, yaw: Math.PI, count: 4 },
];
const spacing = 0.99;
const posts = [1397.85, 1401.65, 1405.45];
const beams = [600.65, 603.69];
const planters = [[1398, 614.4], [1415.97, 604.48], [1417.45, 613.34]];

function rectangle(x: number, z: number, a: number, b: number, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u*c + v*s, z - u*s + v*c]);
}

export const obstacles: number[][][] = [
  ...rows.map(({ x, z, count, yaw }) => rectangle(x, z, 0.99, (count - 1) * spacing / 2 + 0.36, yaw)),
  ...posts.flatMap(x => beams.map(z => rectangle(x, z, 0.12, 0.12))),
  ...planters.map(([x, z]) => rectangle(x, z, 0.23, 0.23)),
];

function water() {
  const position: number[] = [], colors: number[] = [], normals: number[] = [];
  const deep = new Color(0x119ab3), shallow = new Color(0x8edddd);
  // Subdivide inside the surveyed boundary so the shallow entry and wavelets
  // can vary across the surface without a texture or a per-frame update.
  function triangle(a: Vector2, b: Vector2, c: Vector2, depth: number) {
    if (depth) {
      const ab = a.clone().lerp(b, 0.5), bc = b.clone().lerp(c, 0.5), ca = c.clone().lerp(a, 0.5);
      triangle(a, ab, ca, depth - 1);
      triangle(ab, b, bc, depth - 1);
      triangle(ca, bc, c, depth - 1);
      triangle(ab, bc, ca, depth - 1);
      return;
    }
    for (const { x, y: z } of [a, c, b]) {
      const wave = Math.sin(3*x + 7*z) * Math.cos(5*x - 2*z);
      const entry = Math.max(0, 1 - Math.hypot(x - 1414, z - 605.6) / 6);
      const tint = deep.clone().lerp(shallow, 0.13 + 0.83 * entry + 0.07 * wave);
      position.push(x, waterY, z);
      colors.push(tint.r, tint.g, tint.b);
      normals.push(0.055 * wave, 1, 0.043 * Math.sin(x + 8*z));
    }
  }
  for (const [i, j, k] of ShapeUtils.triangulateShape(outline, [])) {
    triangle(outline[i], outline[j], outline[k], 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  // Crossing surface ripples break up specular highlights without a second scene render.
  const a = sin(positionWorld.x.mul(7).add(positionWorld.z.mul(5)).add(breezeTime.mul(1.7)));
  const b = sin(positionWorld.z.mul(12).sub(positionWorld.x.mul(3)).sub(breezeTime.mul(2.1)).add(a));
  const material = withNodes(new MeshStandardMaterial({ vertexColors: true, roughness: 0.19 }), {
    colorNode: materialColor.mul(a.mul(b).mul(0.095).add(0.88)),
    normalNode: normalView.add(vec3(a, b, a.mul(b)).mul(0.046)).normalize(),
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "lodge-pool-water";
  mesh.receiveShadow = true;
  return mesh;
}

function coping() {
  const positions: number[] = [], colors: number[] = [];
  const n = outline.length;
  const normals = outline.map((p, i) => outline[(i + 1) % n].clone().sub(p).normalize().rotateAround(new Vector2(), Math.PI / 2));
  // Intersect adjacent offsets for tight joints even at the concave corners.
  const miters = normals.map((v, i) => {
    const prev = normals[(i + n - 1) % n];
    return v.clone().add(prev).divideScalar(1 + v.dot(prev));
  });
  function band(offset: number, y: number) {
    return outline.map((p, i) => {
      // Narrow the coping beside the southeast corner of the approach lane.
      const d = i === 15 || i === 16 ? offset * 0.65 : offset;
      return new Vector3(p.x + d * miters[i].x, y, p.y + d * miters[i].y);
    });
  }
  function strip(a: Vector3[], b: Vector3[], palette: number[], width: number) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const count = Math.ceil(a[i].distanceTo(a[j]) / width);
      for (let k = 0; k < count; k++) {
        const tint = new Color(palette[(i + k) % palette.length]);
        const p = a[i].clone().lerp(a[j], k/count), q = a[i].clone().lerp(a[j], (k+1)/count);
        const r = b[i].clone().lerp(b[j], k/count), s = b[i].clone().lerp(b[j], (k+1)/count);
        for (const v of [p, r, q, q, r, s]) {
          positions.push(v.x, v.y, v.z);
          colors.push(tint.r, tint.g, tint.b);
        }
      }
    }
  }
  const lip = band(0, 0.111), outer = band(0.35, 0.085);
  strip(band(0, 0), lip, [0x294660, 0x365875, 0x213e5c, 0x2b506d], 0.14);
  strip(lip, outer, [0xe2d5c4, 0xeadcca, 0xe6d9c9], 0.62);
  strip(outer, band(0.38, 0), [0xb8a797], 4);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, side: DoubleSide }));
  mesh.receiveShadow = true;
  return mesh;
}

export function lodgePool(): Group {
  const group = new Group();
  group.name = "lodge-pool";
  group.add(water(), coping());
  const matte = new MeshStandardMaterial({ roughness: 0.8 });
  const boxes = tintedBatch(group, new BoxGeometry(), matte, "lodge-deck-furnishings");
  const box = boxes.put;
  const frame = 0x454548;
  for (const { x, z, yaw, count } of rows) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let i = 0; i < count; i++) {
      const center = (i - (count - 1) / 2) * spacing;
      function part(u: number, h: number, v: number, w: number, height: number, d: number, tint = frame, tilt = 0) {
        box(x + u*c + (center+v)*s, h, z - u*s + (center+v)*c, w, height, d, tint, yaw, tilt);
      }
      const angle = i % 3 === 0 ? 0.73 : 0.87;
      const slat = i % 2 ? 0x89898b : 0x989798;
      for (const side of [-0.316, 0.316]) {
        part(0.19, 0.32, side, 1.58, 0.085, 0.055);
        part(-0.55, 0.17, side, 0.064, 0.42, 0.055, frame, -0.6);
        part(0.72, 0.17, side, 0.064, 0.4, 0.055, frame, 0.49);
        part(-0.34 - 0.42*Math.cos(angle), 0.35 + 0.42*Math.sin(angle), side, 0.87, 0.063, 0.052, frame, -angle);
      }
      for (let j = 0; j < 12; j++) part(-0.27 + j*0.108, 0.38, 0, 0.098, 0.035, 0.68, slat);
      for (let j = 0; j < 8; j++) {
        const along = 0.055 + j*0.105;
        part(-0.32 - along*Math.cos(angle), 0.4 + along*Math.sin(angle), 0, 0.092, 0.034, 0.68, slat, -angle);
      }
    }
  }

  // Cedar pergola with paired headers, knee braces and projecting rafter tails.
  for (const z of beams) {
    for (const x of posts) {
      box(x, 1.24, z, 0.19, 2.48, 0.19, 0xa26334);
      box(x, 0.075, z, 0.22, 0.15, 0.22, 0x504744);
      for (const sign of [-1, 1]) {
        if (x + sign < posts[0] || x + sign > posts[2]) continue;
        box(x + sign*0.32, 2.12, z, 0.83, 0.115, 0.13, 0x94512b, 0, sign * 0.78);
      }
    }
    for (const dz of [-0.135, 0.135]) box(1401.65, 2.42, z + dz, 8.45, 0.24, 0.08, 0xb17039);
  }
  for (let i = 0; i < 25; i++) {
    box(1397.57 + i*0.34, 2.63, 602.17, 0.085, 0.18, 3.98, i % 3 ? 0xc18347 : 0xb9753b);
  }
  for (let i = 0; i < 9; i++) box(1401.65, 2.75, 600.37 + i*0.45, 8.5, 0.06, 0.065, 0x99592c);

  const pots = tintedBatch(group, new CylinderGeometry(0.33, 0.19, 0.86, 4), matte, "lodge-planters");
  for (const [x, z] of planters) {
    pots.put(x, 0.43, z, 1, 1, 1, 0x292829, Math.PI/4);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      box(x + 0.12*Math.cos(a), 0.91, z - 0.12*Math.sin(a), 0.31, 0.036, 0.079, i % 2 ? 0x779345 : 0x4d702c, a, 0.3 + i%3 * 0.29);
      if (i % 2) {
        const fx = x + 0.17*Math.cos(a), fz = z - 0.17*Math.sin(a);
        box(fx, 0.93, fz, 0.015, 0.17, 0.015, 0x4d702c);
        box(fx, 1.01, fz, 0.074, 0.07, 0.075, i % 3 ? 0xb76ca9 : 0xffcd56, a);
      }
    }
  }
  pots.finish();
  boxes.finish();

  const rails: TubeGeometry[] = [];
  function rail(points: number[][]) {
    const path = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)));
    rails.push(new TubeGeometry(path, 20, 0.026, 8));
  }
  rail([[1414.5, 0, 604.68], [1414.5, 0.83, 604.68], [1414.39, 0.96, 604.86],
    [1414.25, 0.93, 605.1], [1413.51, 0.53, 606.35], [1413.45, 0.42, 606.45], [1413.45, 0, 606.45]]);
  for (const z of [609.79, 610.41]) {
    rail([[1401.19, 0, z], [1401.19, 0.64, z], [1401.33, 0.83, z],
      [1401.69, 0.83, z], [1401.92, 0.61, z], [1401.92, 0, z]]);
  }
  const steel = new Mesh(mergeGeometries(rails), new MeshStandardMaterial({
    color: 0xc4cdce, roughness: 0.23, metalness: 0.48,
  }));
  steel.castShadow = steel.receiveShadow = true;
  group.add(steel);
  return group;
}
