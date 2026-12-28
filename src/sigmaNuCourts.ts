import {
  BoxGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry,
  RepeatWrapping, SRGBColorSpace, TorusGeometry, type Material,
} from "three";
import { RIM } from "./basketball/ball.ts";
import { tintedBatch } from "./landmarkMesh.ts";
import { palette } from "./palette.ts";
import { court, green, paving, rise, sand } from "./sigmaNuPlot.ts";
import type { Elevation } from "./site.ts";
import { asphalt, plain, walk } from "./surfaces/index.ts";

const ink = palette.ink, white = 0xfff9e9, gold = 0xf5ae22, tie = 0x804839;
type Put = ReturnType<typeof tintedBatch>["put"];

// Draw in metres, with north toward the top edge. Both keys and arcs fit
// inside the short backyard court, with no painted centre jump circle.
function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1408;
  const c = canvas.getContext("2d")!;
  c.translate(canvas.width / 2, canvas.height / 2);
  c.scale(canvas.width / court.w, canvas.height / court.d);
  const w = 6.57, end = 9.28, line = 0.068;
  c.strokeStyle = "#fffcf0";
  c.fillStyle = "#f6ac1a";
  c.lineWidth = line;
  c.strokeRect(-w, -end, w * 2, end * 2);
  c.strokeRect(-w, -line / 4, w * 2, line / 2);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(1, s);
    c.translate(0, -end);
    c.fillRect(-1.83, 0, 3.66, 5.79);
    c.strokeRect(-1.83, 0, 3.66, 5.79);
    for (const x of [-2, 1.83])
      for (const y of [1.44, 2.46, 3.42, 4.38]) c.strokeRect(x, y, 0.17, 0.07);
    for (const [y, r] of [[5.79, 1.83], [1.21, 6.34]]) {
      c.beginPath();
      c.arc(0, y, r, 0, Math.PI);
      c.stroke();
    }
    c.restore();
  }
  c.beginPath();
  c.arc(0, 0, 0.96, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.rotate(-Math.PI / 2);
  c.fillStyle = "#2f3038";
  c.font = "bold 0.94px Georgia, serif";
  c.textAlign = "center";
  c.fillText("ΣΝ", 0, 0.32, 1.52);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return new MeshStandardMaterial({ map, alphaTest: 0.38, roughness: 0.92 });
}

function basket(group: Group, ground: Elevation, box: Put, s: number) {
  const { x, z } = court;
  const post = z + s * 9.47, board = post - s * 0.84, rim = board - s * 0.375;
  const y = ground(x, rim) + rise;
  box(x, y + 1.62, post, 0.18, 3.33, 0.18, ink);
  box(x, y + 3.24, post - s * 0.42, 0.14, 0.14, 0.88, ink);
  box(x, y + 2.82, post - s * 0.4, 1.12, 0.11, 0.105, ink, s * Math.PI / 2, 0.77);
  // Clear board, white perimeter and shooter's target.
  for (const [w, h, center] of [[1.83, 1.12, 3.46], [0.59, 0.45, 3.27]]) {
    for (const a of [-1, 1]) {
      box(x + a * w / 2, y + center, board, 0.046, h, 0.054, white);
      box(x, y + center + a * h / 2, board, w + 0.04, 0.046, 0.054, white);
    }
  }
  const panel = new Mesh(new BoxGeometry(1.8, 1.1, 0.025), plain({ color: 0x91aab5, transparent: true, opacity: 0.23, depthWrite: false }));
  panel.position.set(x, y + 3.46, board);
  const red = 0xdf4621;
  const hoop = new Mesh(new TorusGeometry(RIM.r, RIM.tube * 1.6, 6, 32), plain({ color: red }));
  hoop.rotation.x = Math.PI / 2;
  hoop.position.set(x, y + RIM.y, rim);
  box(x, y + RIM.y, board - s * 0.09, 0.14, 0.04, 0.18, red);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    box(x + Math.cos(a) * 0.182, y + RIM.y - 0.19, rim - Math.sin(a) * 0.182, 0.011, 0.4, 0.011, white, a, -0.23);
  }
  group.add(panel, hoop);
}

// A single diamond of the chain-link mesh, repeated in world units.
function wire() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d")!;
  c.strokeStyle = "#777974";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(64, 64);
  c.moveTo(0, 64);
  c.lineTo(64, 0);
  c.stroke();
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  return new MeshStandardMaterial({ map, alphaTest: 0.32, side: DoubleSide });
}

// Openings to the lawn, the back walk and the passage between the two courts.
export const fences = [
  [-719.6, -130.21, -704.45, -130.21, 3.88, 3.5],
  [-719.6, -110.03, -706.8, -110.03, 3.74, 3.48],
  [-719.6, -130.21, -719.6, -125.05, 3.72, 1.86],
  [-719.6, -123.34, -719.6, -110.03, 3.72, 0],
  [-704.45, -130.21, -704.45, -123.36, 3.68, 0],
  [-734.02, -136.82, -721.19, -136.82, 3.15, 2.95],
  [-734.02, -136.82, -734.02, -124.62, 2.56, 2.32],
  [-721.19, -136.82, -721.19, -126.35, 2.32, 1.96],
];

export function playYard(group: Group, ground: Elevation, box: Put, pole: Put) {
  function surface(p: typeof court, material: Material, lift = 0) {
    const plane = new PlaneGeometry(p.w, p.d, Math.ceil(p.w * 2), Math.ceil(p.d * 2)).rotateX(-Math.PI / 2);
    const pos = plane.getAttribute("position");
    for (let i = 0; i < pos.count; i++) pos.setY(i, ground(p.x + pos.getX(i), p.z + pos.getZ(i)) + rise + lift);
    plane.computeVertexNormals();
    const mesh = new Mesh(plane, material);
    mesh.position.set(p.x, 0, p.z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  const path = walk({ joints: 1.55 });
  for (const p of paving) surface(p, path);
  surface(court, asphalt({ color: 0x98928d }));
  surface(court, paint(), 0.006);
  surface(sand, plain({ color: 0xdbc196, roughness: 1 }));
  surface(green, plain({ color: 0x526f30 }));
  // A clipped fringe follows the long, scalloped practice green.
  const putting = new PlaneGeometry(1, 1, 44, 12).rotateX(-Math.PI / 2);
  const p = putting.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getZ(i);
    const x = green.x + u * (14.4 - 2.5 * (v * 2) ** 4);
    const z = green.z + v * (4.5 + 0.56 * Math.cos(u * 15)) + 0.25 * Math.sin(u * 18);
    p.setXYZ(i, x, ground(x, z) + rise + 0.008, z);
  }
  putting.computeVertexNormals();
  const turf = new Mesh(putting, plain({ color: 0x85ac49 }));
  turf.receiveShadow = true;
  group.add(turf);
  const mesh = wire(), screen = plain({ color: 0x343b3b, side: DoubleSide, transparent: true, opacity: 0.91, depthWrite: false });
  for (const [x, z, u, v, h, cloth] of fences) {
    const length = Math.hypot(u - x, v - z), count = Math.ceil(length / 2.8), yaw = u === x ? -Math.PI / 2 : 0;
    const y = ground((x + u) / 2, (z + v) / 2);
    for (let i = 0; i <= count; i++) {
      const a = x + (u - x) * i / count, b = z + (v - z) * i / count, foot = ground(a, b) - 0.24;
      pole(a, (y + h + foot) / 2, b, 0.075, y + h - foot, 0.075, 0x555854);
    }
    const midX = (x + u) / 2, midZ = (z + v) / 2;
    box(midX, y + h, midZ, length, 0.06, 0.06, 0x585956, yaw);
    box(midX, y - 0.07, midZ, length, 0.58, 0.18, tie, yaw);
    for (const height of [h, cloth]) {
      if (!height) continue;
      const plane = new PlaneGeometry(length, height);
      const uv = plane.getAttribute("uv");
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * length / 0.14, uv.getY(i) * height / 0.19);
      const fence = new Mesh(plane, height === h ? mesh : screen);
      fence.position.set(midX, y + height / 2, midZ);
      fence.rotation.y = yaw;
      if (height === cloth) fence.translateZ(0.018);
      fence.receiveShadow = true;
      group.add(fence);
    }
  }
  for (const s of [-1, 1]) {
    basket(group, ground, box, s);
    const { x, z } = sand, y = ground(x, z);
    pole(x + s * 5.03, y + 1.37, z, 0.095, 2.83, 0.095, white);
    pole(x + s * 5.03, y + 1.01, z, 0.25, 2.06, 0.25, gold);
    box(x + s * sand.w / 2, y + 0.04, z, 0.15, 0.23, sand.d, tie);
    box(x, y + 0.04, z + s * sand.d / 2, sand.w, 0.23, 0.15, tie);
    box(x + 4.5 * s, y + 1.98, z, 0.05, 1, 0.035, white);
  }
  const { x, z } = sand, y = ground(x, z);
  for (let i = 0; i <= 90; i++) box(x - 4.5 + i / 10, y + 1.98, z, 0.009, 1, 0.008, ink);
  for (let j = 0; j <= 10; j++) {
    const tape = !j || j === 10;
    box(x, y + 1.48 + j / 10, z, tape ? 10.1 : 9, tape ? 0.055 : 0.009, 0.015, tape ? white : ink);
  }
  for (const [dx, dz] of [[-6, -0.6], [-3.4, 1.38], [0, -0.1], [3.15, -1.53], [5.95, 0.95]]) {
    const x = green.x + dx, z = green.z + dz, y = ground(x, z) + rise;
    pole(x, y + 0.011, z, 0.11, 0.016, 0.11, ink);
    pole(x, y + 0.34, z, 0.016, 0.68, 0.016, white);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
      box(x + 0.033 + i * 0.06, y + 0.53 + j * 0.06, z, 0.061, 0.061, 0.01, (i + j) % 2 ? ink : gold);
  }
}
