import { attribute, float, floor, positionLocal, sin, texture, uniform, uv, vec2, vec3 } from "three/tsl";
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, Quaternion, RepeatWrapping, SRGBColorSpace, Vector2, Vector3, type Node,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { drawLetter } from "../stadium/art.ts";
import { bone } from "../people/skeleton.ts";
import type { FigureMaterial } from "../people/figure.ts";
import { turfAt } from "../stadium/plan.ts";
import { net, size } from "./ball.ts";

// Balls, the stand that holds one for a kick, the net behind the goal, flags, and the aim line on the turf.

type F = Node<"float">;
function painted(geometry: BufferGeometry, colour: (x: number, y: number, z: number) => readonly [number, number, number]) {
  const p = geometry.getAttribute("position"), c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.set(colour(p.getX(i), p.getY(i), p.getZ(i)), i * 3);
  geometry.setAttribute("color", new BufferAttribute(c, 3));
  return geometry;
}
const bare = (g: BufferGeometry) => { const out = g.index ? g.toNonIndexed() : g; for (const name of Object.keys(out.attributes)) if (!["position", "normal", "color"].includes(name)) out.deleteAttribute(name); return out; };

/** A football that stands on its point: length along y, laces toward -z. */
export function football() {
  const n = 40, half = size.long, wide = size.wide, line: Vector2[] = [];
  // Close to a real ball: pointed, with a long flat belly.
  for (let i = 0; i <= n; i++) { const t = -1 + (2 * i) / n; line.push(new Vector2(Math.max(0, wide * Math.pow(1 - t * t, 0.78)), t * half)); }
  // College balls have a white stripe near each point, on the two panels beside the laces.
  const body = painted(new LatheGeometry(line, 28), (_x, y, z) => { const t = Math.abs(y) / half; return t > 0.545 && t < 0.655 && z < 0.004 ? [0.72, 0.71, 0.68] : [0.125, 0.045, 0.02]; });
  const lace: BufferGeometry[] = [];
  for (let i = -3.5; i <= 3.5; i++) lace.push(painted(new BoxGeometry(0.024, 0.0042, 0.004).translate(0, i * 0.0108, -wide * Math.pow(1 - (i * 0.0108 / half) ** 2, 0.78) - 0.0006), () => [0.75, 0.74, 0.7]));
  lace.push(painted(new BoxGeometry(0.004, 0.088, 0.003).translate(0, 0, -wide - 0.0002), () => [0.75, 0.74, 0.7]));
  return mergeGeometries([body, ...lace].map(bare))!;
}
export type Balls = ReturnType<typeof createBalls>;
/** Every ball in one draw. `put` sets one: the way its point looks, and turns about it. */
export function createBalls(count: number) {
  const mesh = new InstancedMesh(football(), new MeshStandardMaterial({ name: "football", vertexColors: true, roughness: 0.55 }), count);
  mesh.name = "footballs"; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), one = new Vector3(1, 1, 1), at = new Vector3(), roll = new Quaternion(), none = new Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, none);
  return {
    mesh,
    put(i: number, x: number, y: number, z: number, axis: Vector3, about = 0) {
      q.setFromUnitVectors(up, axis).multiply(roll.setFromAxisAngle(up, about));
      mesh.setMatrixAt(i, m.compose(at.set(x, y, z), q, one));
      mesh.instanceMatrix.needsUpdate = true;
    },
    hide(i: number) { mesh.setMatrixAt(i, none); mesh.instanceMatrix.needsUpdate = true; },
  };
}

/** A metal arm on three feet that keeps a ball on its point for a kick. Origin under the ball; the arm stands on the holder's side. */
export function ballStand() {
  const rods: BufferGeometry[] = [], a = new Vector3(), b = new Vector3(), o = new Object3D();
  const rod = (from: number[], to: number[], r: number) => {
    a.fromArray(from); b.fromArray(to);
    const g = new CylinderGeometry(r, r, a.distanceTo(b), 8);
    o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.updateMatrix();
    rods.push(g.applyMatrix4(o.matrix));
  };
  const top = size.long * 2 + 0.004;
  rod([0.0, top, 0], [0.13, top + 0.045, 0], 0.006); rod([0.13, top + 0.045, 0], [0.25, 0.16, 0], 0.006);
  rod([0.25, 0.16, 0], [0.2, 0.006, -0.17], 0.005); rod([0.25, 0.16, 0], [0.2, 0.006, 0.17], 0.005); rod([0.25, 0.16, 0], [0.42, 0.006, 0], 0.005);
  const mesh = new Mesh(mergeGeometries(rods.map(bare))!, new MeshStandardMaterial({ name: "ball-stand", color: 0x26272a, metalness: 0.6, roughness: 0.4 }));
  mesh.name = "ball-stand"; mesh.castShadow = true;
  return mesh;
}

/** The net between the poles behind the south goal. `raise(0..1)` hoists it, `hit` makes it swing. */
export function createNet() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d")!;
  g.strokeStyle = "#fff"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(0, 32); g.lineTo(64, 32); g.moveTo(32, 0); g.lineTo(32, 64); g.stroke();
  const map = new CanvasTexture(canvas);
  map.wrapS = map.wrapT = RepeatWrapping; map.anisotropy = 8;
  const wide = net.x1 - net.x0, high = net.y1 - net.y0, geometry = new BufferGeometry(), nx = 24, ny = 20, point: number[] = [], at: number[] = [], index: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { point.push(net.x0 + (wide * i) / nx, net.y1 - (high * j) / ny, net.z); at.push(i / nx, j / ny); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; index.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  geometry.setAttribute("position", new Float32BufferAttribute(point, 3)); geometry.setAttribute("uv", new Float32BufferAttribute(at, 2)); geometry.setIndex(index);
  geometry.setAttribute("normal", new Float32BufferAttribute(point.map((_, i) => (i % 3 === 2 ? -1 : 0)), 3));
  const up = uniform(0), punch = uniform(0), where = uniform(new Vector2(0.5, 0.5)), time = uniform(0);
  const u = uv().x as F, v = uv().y as F;
  // It hangs from its top rope: gathered at the foot of the poles when it is down.
  const y = float(net.y1).sub(float(high).mul(up.oneMinus())).sub(v.mul(high).mul(up.mul(0.97).add(0.03))).sub(u.mul(Math.PI).sin().mul(0.35).mul(v.oneMinus()).mul(up));
  const belly = u.mul(Math.PI).sin().mul(v.mul(Math.PI).sin()).mul(sin(time.mul(0.9).add(v.mul(2))).mul(0.12).add(0.2));
  const dent = punch.mul(vec2(u.sub(where.x).mul(wide / 2.2), v.sub(where.y).mul(high / 2.2)).length().pow2().negate().exp());
  const material = Object.assign(new MeshStandardMaterial({ name: "goal-net", transparent: true, depthWrite: false, side: DoubleSide, roughness: 0.9 }), {
    positionNode: vec3(positionLocal.x, y, float(net.z).add(belly).add(dent)), colorNode: vec3(0.05, 0.05, 0.055), opacityNode: texture(map, uv().mul(vec2(wide / 0.14, high / 0.14))).a.mul(0.55),
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "goal-net"; mesh.frustumCulled = false; mesh.renderOrder = 3;
  let speed = 0;
  return {
    mesh,
    raise(share: number) { up.value = share; mesh.visible = share > 0.01; },
    hit(x: number, yHit: number, strength: number) { where.value.set((x - net.x0) / wide, (net.y1 - yHit) / high); speed = strength * 0.4; },
    update(dt: number) { time.value += dt; speed += (-60 * punch.value - 5 * speed) * dt; punch.value += speed * dt; },
  };
}

/** Flags on the poles of the bearers. They ride with the pole as the gear does, and wave. */
export function flagCloths(figure: FigureMaterial, bearers: readonly number[], word = "BUFFS") {
  const canvas = document.createElement("canvas"), n = word.length, cell = 256;
  canvas.width = cell * n; canvas.height = cell;
  const g = canvas.getContext("2d")!;
  for (let i = 0; i < n; i++) {
    g.fillStyle = "#121214"; g.fillRect(i * cell, 0, cell, cell);
    g.fillStyle = "#b99a55"; g.fillRect(i * cell, 0, cell, 10); g.fillRect(i * cell, cell - 10, cell, 10);
    g.save(); g.translate((i + 0.5) * cell, cell / 2); drawLetter(g, word[i], 128, 168, "#cfb06a", "#121214", "#d9d7d0", 3); g.restore();
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace; map.anisotropy = 8; map.generateMipmaps = true;
  const geometry = new InstancedBufferGeometry(), nx = 14, ny = 6, point: number[] = [], at: number[] = [], index: number[] = [], bones: number[] = [], weights: number[] = [], normal: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { point.push(0.03 + (1.55 * i) / nx, 3.56 - (1.35 * j) / ny, -0.36); at.push(i / nx, 1 - j / ny); bones.push(bone.chest, 0, 0, 0); weights.push(255, 0, 0, 0); normal.push(0, 0, -127, 0); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; index.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
  geometry.setAttribute("position", new Float32BufferAttribute(point, 3)); geometry.setAttribute("uv", new Float32BufferAttribute(at, 2));
  geometry.setAttribute("normal", new BufferAttribute(Int8Array.from(normal), 4, true)); geometry.setAttribute("bones", new BufferAttribute(Uint8Array.from(bones), 4, true)); geometry.setAttribute("weights", new BufferAttribute(Uint8Array.from(weights), 4, true));
  geometry.setAttribute("kind", new BufferAttribute(new Uint8Array(point.length / 3 * 4), 4, true));
  geometry.setAttribute("person", new InstancedBufferAttribute(Float32Array.from(bearers), 1)); geometry.setAttribute("letter", new InstancedBufferAttribute(Float32Array.from(bearers, (_, i) => i), 1));
  geometry.setIndex(index); geometry.instanceCount = bearers.length;
  const time = uniform(0), u = uv().x as F, letter = attribute<"float">("letter", "float"), late = letter.mul(1.7);
  const ripple = sin(u.mul(7.5).sub(time.mul(5.2)).add(late)).mul(0.13).add(sin(u.mul(4).sub(time.mul(3.1)).add(uv().y.mul(2)).add(late)).mul(0.1)).mul(u), droop = u.mul(u).mul(-0.2);
  const slope = u.mul(7.5).sub(time.mul(5.2)).add(late).cos().mul(0.5).mul(u);
  const face = texture(map, vec2(floor(letter.add(0.5)).add(uv().x.oneMinus()).div(n), uv().y));
  const material = Object.assign(new MeshStandardMaterial({ name: "flag", side: DoubleSide, roughness: 0.8 }), {
    positionNode: (figure.positionNode as Node<"vec3">).add(vec3(0, droop, ripple)), colorNode: face.rgb.mul(float(0.95).add(slope.mul(0.35))),
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "flags"; mesh.frustumCulled = false; mesh.castShadow = false;
  return { mesh, update(dt: number) { time.value += dt; } };
}

/** The line that shows where a kick will start: chalk dashes with an arrow at the end. Origin at the ball, pointing to +z. */
export function aimLine() {
  const point: number[] = [];
  const quad = (z0: number, z1: number, w0: number, w1: number) => point.push(-w0, 0, z0, w1, 0, z1, w0, 0, z0, -w0, 0, z0, -w1, 0, z1, w1, 0, z1);
  for (let i = 0; i < 7; i++) quad(1 + i * 1.3, 1.8 + i * 1.3, 0.05, 0.05);
  quad(10.1, 11.4, 0.34, 0);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(point, 3));
  const group = new Group(), mesh = new Mesh(geometry, new MeshBasicMaterial({ name: "aim", color: 0xffc83a, side: DoubleSide, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  mesh.renderOrder = 2;
  group.name = "aim-line"; group.add(mesh);
  return group;
}

/** White boxes with a camera on three legs, for the operators in src/gameday/roster.ts. */
export function cameraPlatforms(places: readonly { x: number; z: number; high: number }[]) {
  const parts: BufferGeometry[] = [], group = new Group();
  const box = (w: number, h: number, l: number, x: number, y: number, z: number, c: readonly [number, number, number], tilt = 0, turn = 0) => parts.push(bare(painted(new BoxGeometry(w, h, l).rotateX(tilt).rotateY(turn).translate(x, y, z), () => c)));
  const white = [0.62, 0.62, 0.6] as const, dark = [0.016, 0.016, 0.018] as const, grey = [0.2, 0.2, 0.21] as const;
  for (const { x, z, high } of places) {
    const y = turfAt(x), top = y + high;
    box(2.5, high - 0.06, 2.1, x, y + (high - 0.06) / 2, z, white); box(2.6, 0.06, 2.2, x, top - 0.03, z, grey);
    // Legs lean out from the head of the tripod.
    for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + 0.4; box(0.035, 1.3, 0.035, x + Math.sin(a) * 0.2, top + 0.62, z - 0.05 + Math.cos(a) * 0.2, dark, -0.3, a); }
    box(0.12, 0.14, 0.14, x, top + 1.28, z - 0.05, dark); box(0.17, 0.24, 0.42, x, top + 1.46, z - 0.03, dark); box(0.15, 0.17, 0.42, x, top + 1.46, z - 0.44, grey); box(0.19, 0.15, 0.03, x, top + 1.5, z + 0.2, dark);
  }
  const mesh = new Mesh(mergeGeometries(parts)!, new MeshStandardMaterial({ name: "camera-platforms", vertexColors: true, roughness: 0.75 }));
  mesh.name = "camera-platforms"; mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}

/** A gold pointer that hangs over the ball while it waits for a player. */
export function ballMarker() {
  const mesh = new Mesh(new CylinderGeometry(0.17, 0, 0.32, 4), new MeshBasicMaterial({ name: "ball-marker", color: 0xffc83a }));
  mesh.name = "ball-marker";
  return mesh;
}

/** A short run of pale dots behind a kicked ball, so the eye can follow it against the crowd. */
export function createTrail(count = 16) {
  const mesh = new InstancedMesh(new IcosahedronGeometry(0.075, 1), new MeshBasicMaterial({ name: "ball-trail", color: 0xffe6a8, transparent: true, opacity: 0.55, depthWrite: false }), count);
  mesh.name = "ball-trail"; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 4;
  const past: Vector3[] = [], m = new Matrix4(), q = new Quaternion(), size = new Vector3();
  let wait = 0;
  return {
    mesh,
    clear() { past.length = wait = 0; mesh.visible = false; },
    /** Call each frame with the ball in the air. `far` is metres to the eye: dots keep about the same size on the screen. */
    follow(x: number, y: number, z: number, far: number, dt: number) {
      if ((wait -= dt) <= 0) { wait = 0.035; past.unshift(new Vector3(x, y, z)); past.length = Math.min(past.length, count); }
      for (let i = 0; i < count; i++) mesh.setMatrixAt(i, m.compose(past[i] ?? past[0], q, size.setScalar(past[i] ? (1 - i / count) * Math.max(0.5, far / 26) : 0)));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = true;
    },
  };
}
