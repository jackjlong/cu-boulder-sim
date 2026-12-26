import { Color, CylinderGeometry, Float32BufferAttribute, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, TorusGeometry, Vector3, type BufferGeometry, type Node } from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bicycleSize } from "./postures.ts";

// A plain town bicycle that fits the `cycle` pose. Origin: the ground under the pedals, travelling toward -z.

type P = [number, number, number];
const up = new Vector3(0, 1, 0);
function tube(a: P, b: P, r: number, color: number, sides = 7) {
  const from = new Vector3(...a), to = new Vector3(...b), way = to.clone().sub(from), g = new CylinderGeometry(r, r, way.length(), sides, 1);
  g.applyMatrix4(new Matrix4().compose(from.add(to).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(up, way.normalize()), new Vector3(1, 1, 1)));
  return paint(g, color);
}
function paint(g: BufferGeometry, color: number) {
  const c = new Color(color), n = g.getAttribute("position").count, list = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(list, i * 3);
  g.setAttribute("color", new Float32BufferAttribute(list, 3));
  return g;
}
const { wheel, crank, axle, saddle, grips, pedals, rear, front } = bicycleSize;

function frame() {
  const back: P = [0, wheel, rear], ahead: P = [0, wheel, front], low: P = [0, axle, pedals], seat: P = [0, saddle.y - 0.13, saddle.z], head: P = [0, 0.86, front + 0.19], neck: P = [0, 0.7, front + 0.135], white = 0xffffff, steel = 0x8f9193, black = 0x18191b;
  const parts = [
    tube(low, [0, saddle.y - 0.2, saddle.z - 0.01], 0.016, white), tube(low, neck, 0.019, white), tube([0, saddle.y - 0.2, saddle.z - 0.01], head, 0.016, white), tube(neck, head, 0.019, white),
    tube(seat, [0, saddle.y - 0.02, saddle.z + 0.01], 0.013, steel), tube(head, [0, grips.y, grips.z + 0.02], 0.014, steel), tube([0, grips.y, grips.z + 0.02], [0, grips.y, grips.z], 0.014, steel),
  ];
  for (const k of [-1, 1]) {
    parts.push(tube([k * 0.02, axle, pedals], [k * 0.06, wheel, rear], 0.009, white), tube([k * 0.02, saddle.y - 0.2, saddle.z], [k * 0.06, wheel, rear], 0.008, white), tube([k * 0.045, 0.69, front + 0.13], [k * 0.05, wheel, front], 0.011, white));
    parts.push(tube([0, grips.y, grips.z], [k * 0.14, grips.y, grips.z], 0.012, steel), tube([k * 0.13, grips.y, grips.z], [k * (grips.half + 0.05), grips.y, grips.z + 0.02], 0.016, black));
  }
  const nose = new TorusGeometry(0.05, 0.035, 6, 12); // a rounded saddle
  nose.applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2)).applyMatrix4(new Matrix4().makeScale(1.05, 0.7, 1.6)).applyMatrix4(new Matrix4().makeTranslation(0, saddle.y, saddle.z + 0.02));
  parts.push(paint(nose, black), tube([0, saddle.y, saddle.z], [0, saddle.y, saddle.z - 0.16], 0.022, black));
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
}
function round() {
  const tyre = paint(new TorusGeometry(wheel - 0.018, 0.018, 7, 30).rotateY(Math.PI / 2), 0x1a1a1a), rim = paint(new TorusGeometry(wheel - 0.042, 0.009, 5, 30).rotateY(Math.PI / 2), 0x9a9c9e), parts = [tyre, rim, tube([-0.04, 0, 0], [0.04, 0, 0], 0.02, 0x55585c)];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; parts.push(tube([i % 2 ? 0.022 : -0.022, 0, 0], [0, Math.cos(a) * (wheel - 0.045), Math.sin(a) * (wheel - 0.045)], 0.0016, 0xb8babc, 3)); }
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
}
function cranks() {
  const dark = 0x3a3c3f, parts = [paint(new TorusGeometry(0.082, 0.007, 4, 22).rotateY(Math.PI / 2).translate(0.045, 0, 0), dark), tube([-0.06, 0, 0], [0.06, 0, 0], 0.016, dark)];
  for (const k of [-1, 1]) parts.push(tube([k * 0.06, 0, 0], [k * 0.065, -k * crank, 0], 0.01, dark), tube([k * 0.065, -k * crank, 0], [k * 0.15, -k * crank, 0], 0.013, 0x1c1d1f));
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
}

/** Up to `count` moving bicycles. `phase` is the same turn of the pedals the rider's `cycle` pose uses. */
export function createRiddenBicycles(count: number, { mask = null as Node | null, shadowMask = null as Node | null } = {}) {
  const group = new Group(), material = Object.assign(new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 }), { maskNode: mask, maskShadowNode: shadowMask });
  const bodies = new InstancedMesh(frame(), material, count), wheels = new InstancedMesh(round(), material, count * 2), turns = new InstancedMesh(cranks(), material, count);
  const colors = [0x22384f, 0x7b2d2a, 0x2b2d30, 0x9aa0a4, 0x35543f, 0xb8893a], tint = new Color();
  for (const mesh of [bodies, wheels, turns]) { mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.count = 0; group.add(mesh); }
  for (let i = 0; i < count; i++) bodies.setColorAt(i, tint.setHex(colors[i % colors.length]));
  const at = new Matrix4(), part = new Matrix4(), spin = new Matrix4(), q = new Quaternion(), one = new Vector3(1, 1, 1), place = new Vector3(), tip = new Quaternion(), right = new Vector3(1, 0, 0);
  return {
    group,
    /** Draw `n` bicycles. `where` gives each one's place, heading, uphill slope, metres rolled and pedal phase. */
    show(n: number, where: (i: number) => { x: number; y: number; z: number; yaw: number; slope: number; rolled: number; phase: number }) {
      for (let i = 0; i < n; i++) {
        const w = where(i);
        at.compose(place.set(w.x, w.y, w.z), q.setFromAxisAngle(up, w.yaw).multiply(tip.setFromAxisAngle(right, Math.atan(w.slope))), one);
        bodies.setMatrixAt(i, at);
        spin.makeRotationX(-w.rolled / wheel);
        wheels.setMatrixAt(i * 2, part.makeTranslation(0, wheel, rear).multiply(spin).premultiply(at));
        wheels.setMatrixAt(i * 2 + 1, part.makeTranslation(0, wheel, front).multiply(spin).premultiply(at));
        turns.setMatrixAt(i, part.makeTranslation(0, axle, pedals).multiply(spin.makeRotationX(-w.phase * Math.PI * 2)).premultiply(at));
      }
      bodies.count = turns.count = n; wheels.count = n * 2;
      for (const mesh of [bodies, wheels, turns]) { mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; }
    },
  };
}
