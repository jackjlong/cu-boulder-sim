import {
  BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, DataTexture, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial,
  Object3D, Quaternion, RedFormat, RepeatWrapping, SphereGeometry, TorusGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { dice } from "../people/dice.ts";
import { BALL_R, BOARD, NET, RIM, THREE, type Hoop, type V } from "./ball.ts";

// Everything of basketball that is drawn: the ball, rings and nets that move, and a goal to call up outdoors.

const paint = (color: number, roughness: number, more = {}) => new MeshStandardMaterial({ color, roughness, ...more });

export function createBall() {
  const ball = new Group(), grain = new Uint8Array(128 * 128), roll = dice(33);
  // Pebbled leather: small bumps close together.
  for (let i = 0; i < 900; i++) {
    const x = roll() * 128, y = roll() * 128;
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const k = (Math.floor(x + a + 128) % 128) + (Math.floor(y + b + 128) % 128) * 128;
      grain[k] = Math.max(grain[k], 255 * Math.max(0, 1 - Math.hypot(a, b) / 3));
    }
  }
  const bumps = new DataTexture(grain, 128, 128, RedFormat);
  bumps.wrapS = bumps.wrapT = RepeatWrapping;
  bumps.repeat.set(9, 4.5);
  bumps.generateMipmaps = true;
  bumps.needsUpdate = true;
  const leather = new Mesh(new SphereGeometry(BALL_R, 48, 32), paint(0xb8602c, 0.62, { bumpMap: bumps, bumpScale: 1.2 }));
  leather.castShadow = true;
  // Two channels round the middle, and one that bows away on either side.
  const rings = [0, Math.PI / 2].map((turn) => new TorusGeometry(BALL_R - 0.0008, 0.0022, 5, 72).rotateY(turn));
  for (const side of [-1, 1]) rings.push(new TorusGeometry(BALL_R * 0.82, 0.0022, 5, 60).rotateY(Math.PI / 2).translate(side * BALL_R * 0.566, 0, 0));
  ball.add(leather, new Mesh(mergeGeometries(rings), paint(0x1d1512, 0.8)));
  ball.name = "basketball";
  const turn = new Quaternion(), axis = new Vector3();
  return Object.assign(ball, {
    /** Turn by a rotation vector. */
    spin(x: number, y: number, z: number) {
      const angle = Math.hypot(x, y, z);
      if (angle > 1e-6) ball.quaternion.premultiply(turn.setFromAxisAngle(axis.set(x / angle, y / angle, z / angle), angle));
    },
  });
}

const AROUND = 12, ROWS = 6, CORDS = AROUND * ROWS * 2;
/** Where a knot hangs at rest: loops in rows, each shifted by half a loop, drawing in and flaring a little at the end. */
const knots = Array.from({ length: (ROWS + 1) * AROUND }, (_, k): V => {
  const row = Math.floor(k / AROUND), t = row / ROWS, a = ((k % AROUND) + row / 2) * ((2 * Math.PI) / AROUND);
  const r = RIM.r - 0.083 * Math.sin(Math.min(1, t * 1.25) * (Math.PI / 2)) + 0.012 * Math.max(0, t - 0.8) * 5;
  return [Math.cos(a) * r, RIM.y - 0.012 - NET * t, Math.sin(a) * r];
});
const cords = Array.from({ length: CORDS }, (_, i) => {
  const k = i >> 1, row = Math.floor(k / AROUND), col = k % AROUND;
  const a = row * AROUND + col, b = (row + 1) * AROUND + (i & 1 ? (col + AROUND - 1) % AROUND : col);
  return [a, b, Math.hypot(...knots[a].map((v, n) => v - knots[b][n]))] as const;
});
/** The ring folds down about this line where it meets the board. */
const HINGE = BOARD.z + 0.05;

/** Rings and nets of some goals. They hang still until something moves them. */
export function createGoals(hoops: readonly Hoop[]) {
  const group = new Group(), step = 1 / 120;
  const iron = mergeGeometries([
    new TorusGeometry(RIM.r, RIM.tube, 10, 56).rotateX(Math.PI / 2),
    new BoxGeometry(0.15, 0.014, -RIM.r - BOARD.z).translate(0, 0.004, (BOARD.z - RIM.r) / 2),
    new BoxGeometry(0.15, 0.13, 0.014).translate(0, -0.05, BOARD.z + 0.008),
    ...[-1, 1].map((s) => new CylinderGeometry(0.007, 0.007, 0.17, 6).rotateX(Math.PI / 2).rotateY(s * 0.62).translate(s * 0.115, -0.03, BOARD.z + 0.075)),
  ]);
  const rings = new InstancedMesh(iron, paint(0xc33a22, 0.42, { metalness: 0.25 }), hoops.length);
  const nets = new InstancedMesh(new CylinderGeometry(0.0031, 0.0031, 1, 5, 1, true), paint(0xf1eee6, 0.9), hoops.length * CORDS);
  rings.castShadow = nets.castShadow = true;
  rings.receiveShadow = true;
  rings.frustumCulled = nets.frustumCulled = false;
  group.name = "goals";
  group.add(rings, nets);

  const place = new Object3D(), local = new Matrix4(), lean = new Matrix4(), line = new Vector3(), across = new Vector3(), aside = new Vector3(), up = new Vector3(0, 0, 1);
  const goals = hoops.map((hoop, index) => {
    place.position.set(hoop.x, hoop.floor, hoop.z);
    place.rotation.y = hoop.yaw;
    place.updateMatrix();
    return { index, world: place.matrix.clone(), at: Float32Array.from(knots.flat()), was: Float32Array.from(knots.flat()), angle: 0, speed: 0, pull: 0, awake: 0, owed: 0 };
  });
  type Goal = (typeof goals)[number];

  function swing(g: Goal, balls: readonly V[]) {
    const { at, was } = g, c = Math.cos(g.angle), s = Math.sin(g.angle);
    for (let k = 0; k < knots.length; k++) {
      const o = k * 3, home = knots[k];
      if (k < AROUND) {
        // The first row hangs on the ring.
        const y = home[1] - RIM.y, z = home[2] - HINGE;
        at[o] = home[0]; at[o + 1] = RIM.y + y * c - z * s; at[o + 2] = HINGE + y * s + z * c;
        continue;
      }
      for (let n = 0; n < 3; n++) {
        const now = at[o + n];
        // Stiff cord goes back to its own shape by itself.
        at[o + n] += (now - was[o + n]) * 0.975 + (home[n] - now) * (n === 1 ? 26 : 34) * step * step - (n === 1 ? 5 * step * step : 0);
        was[o + n] = now;
      }
      for (const ball of balls) {
        const d = [0, 1, 2].map((n) => at[o + n] - ball[n]), far = Math.hypot(...d), near = BALL_R + 0.006;
        if (far < near && far > 1e-5) for (let n = 0; n < 3; n++) at[o + n] += d[n] * (near / far - 1);
      }
    }
    for (let pass = 0; pass < 4; pass++) for (const [a, b, long] of cords) {
      const i = a * 3, j = b * 3, dx = at[j] - at[i], dy = at[j + 1] - at[i + 1], dz = at[j + 2] - at[i + 2], far = Math.hypot(dx, dy, dz) || 1e-6;
      // Cord pulls and does not push.
      const slack = far > long ? (far - long) / far : 0, share = a < AROUND ? 0 : 0.5;
      at[i] += dx * slack * share; at[i + 1] += dy * slack * share; at[i + 2] += dz * slack * share;
      at[j] -= dx * slack * (1 - share); at[j + 1] -= dy * slack * (1 - share); at[j + 2] -= dz * slack * (1 - share);
    }
  }
  function draw(g: Goal) {
    lean.makeRotationX(g.angle).setPosition(0, RIM.y, HINGE);
    rings.setMatrixAt(g.index, local.multiplyMatrices(g.world, lean.multiply(new Matrix4().makeTranslation(0, 0, -HINGE))));
    for (const [i, [a, b]] of cords.entries()) {
      const p = a * 3, q = b * 3, { at } = g;
      line.set(at[q] - at[p], at[q + 1] - at[p + 1], at[q + 2] - at[p + 2]);
      across.crossVectors(line, up).normalize();
      aside.crossVectors(across, line).normalize();
      local.makeBasis(across, line, aside).setPosition((at[p] + at[q]) / 2, (at[p + 1] + at[q + 1]) / 2, (at[p + 2] + at[q + 2]) / 2);
      nets.setMatrixAt(g.index * CORDS + i, local.premultiply(g.world));
    }
    rings.instanceMatrix.needsUpdate = nets.instanceMatrix.needsUpdate = true;
  }
  for (const g of goals) draw(g);

  return {
    group,
    hoops,
    /** Something struck the ring at this speed. */
    knock(index: number, speed: number) { goals[index].speed += speed * 0.32; goals[index].awake = 2.5; },
    /** Somebody hangs on it: how far down, 0 to 1. */
    pull(index: number, amount: number) { goals[index].pull = amount; goals[index].awake = 2.5; },
    /** Every ball is in the frame of its hoop. */
    update(dt: number, balls: readonly { index: number; at: V }[]) {
      for (const g of goals) {
        const near = balls.filter(({ index, at: [x, y, z] }) => index === g.index && Math.abs(y - RIM.y + 0.2) < 0.7 && Math.hypot(x, z) < 0.6).map(({ at }) => at);
        if (near.length) g.awake = 2.5;
        if (g.awake <= 0) continue;
        g.awake -= dt;
        for (g.owed = Math.min(0.1, g.owed + dt); g.owed >= step; g.owed -= step) {
          // A breakaway ring: it gives under a weight and springs back up with a shake.
          g.speed += ((g.pull * 0.27 - g.angle) * 1100 - g.speed * 9) * step;
          g.angle += g.speed * step;
          swing(g, near);
        }
        draw(g);
      }
    },
  };
}
export type Goals = ReturnType<typeof createGoals>;

/** A gold ring on the floor, where a shot of H-O-R-S-E has to be taken. */
export function createMark() {
  const mark = new Mesh(new TorusGeometry(0.62, 0.028, 4, 48).rotateX(Math.PI / 2).scale(1, 0.25, 1), paint(0xffd36b, 0.6, { emissive: 0xffc040, emissiveIntensity: 0.35 }));
  mark.name = "mark";
  mark.visible = false;
  return mark;
}

/** A goal on wheels with chalk lines in front of it, for level ground outdoors. The ring and net are `createGoals`. */
export function createStand() {
  const stand = new Group(), dark = paint(0x23282b, 0.6), white = paint(0xeeebe2, 0.45), orange = paint(0xc33a22, 0.5), pad = paint(0x3a3f42, 0.85);
  const boxes = new Map<MeshStandardMaterial, BufferGeometry[]>();
  const box = (paintwork: MeshStandardMaterial, w: number, h: number, d: number, x: number, y: number, z: number, tilt = 0) =>
    boxes.set(paintwork, [...(boxes.get(paintwork) ?? []), new BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z)]);
  const { z, low, high, half } = BOARD, middle = (low + high) / 2, foot = z - 1.05;
  box(white, half * 2, high - low, 0.03, 0, middle, z - 0.016);
  for (const s of [-1, 1]) {
    box(dark, 0.03, high - low + 0.03, 0.045, s * half, middle, z - 0.02);
    box(orange, 0.045, 0.457, 0.004, s * 0.283, RIM.y + 0.24, z + 0.001);
    box(dark, 0.05, 0.05, 0.75, s * 0.2, middle - 0.1, z - 0.36, 0.5);
    box(dark, 0.05, 0.05, 0.7, s * 0.2, middle - 0.42, z - 0.34, 0.5);
    box(dark, 0.09, 0.09, 0.14, s * 0.4, 0.045, foot + 0.55);
  }
  for (const y of [low, high]) box(dark, half * 2 + 0.03, 0.03, 0.045, 0, y, z - 0.02);
  for (const y of [RIM.y + 0.012, RIM.y + 0.469]) box(orange, 0.61, 0.045, 0.004, 0, y, z + 0.001);
  box(dark, 0.13, 3.05, 0.13, 0, 1.66, foot + 0.2, 0.05);
  box(pad, 0.27, 1.7, 0.27, 0, 1.12, foot + 0.17, 0.05);
  box(dark, 0.95, 0.24, 1.15, 0, 0.2, foot - 0.05);
  for (const [paintwork, parts] of boxes) {
    const mesh = new Mesh(mergeGeometries(parts), paintwork);
    mesh.castShadow = mesh.receiveShadow = true;
    stand.add(mesh);
  }
  const chalk = new Mesh(new BufferGeometry(), paint(0xf3f0e6, 0.95, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  chalk.receiveShadow = true;
  chalk.frustumCulled = false;
  stand.add(chalk);
  stand.name = "goal on wheels";
  const arc = (r: number, x: number, y: number, from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
  const base = BOARD.z - 1.22, foul = base + 5.79;
  const lines = [
    [[-THREE - 0.6, base], [THREE + 0.6, base]], [[-1.83, base], [-1.83, foul], [1.83, foul], [1.83, base]], arc(1.83, 0, foul, 0, Math.PI, 18),
    [[-THREE, base], ...arc(THREE, 0, 0, Math.PI, 0, 44), [THREE, base]],
  ].map((line) => line.flatMap(([x, y], i) => {
    // Short pieces, so that chalk lies on the ground.
    const [a, b] = i ? line[i - 1] : [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / 0.5));
    return i ? Array.from({ length: n }, (_, k) => [a + ((x - a) * (k + 1)) / n, b + ((y - b) * (k + 1)) / n]) : [[x, y]];
  }));
  return Object.assign(stand, {
    /** Lay the chalk on the ground, whose height over the stand is `ground(x, z)`, or nothing where it cannot be. */
    chalk(ground: (x: number, z: number) => number | undefined) {
      const points: number[] = [], index: number[] = [];
      for (const line of lines) for (const [i, [x, y]] of line.entries()) {
        const [px, py] = line[Math.max(0, i - 1)], [nx, ny] = line[Math.min(line.length - 1, i + 1)], long = Math.hypot(nx - px, ny - py) || 1;
        const sx = (-(ny - py) / long) * 0.028, sy = ((nx - px) / long) * 0.028, heights = [ground(x + sx, y + sy), ground(x - sx, y - sy)];
        const at = points.length / 3;
        points.push(x + sx, (heights[0] ?? -9) + 0.012, y + sy, x - sx, (heights[1] ?? -9) + 0.012, y - sy);
        if (i && Math.min(...heights.map((h) => h ?? -9), points[at * 3 - 5], points[at * 3 - 2]) > -5) index.push(at - 2, at, at - 1, at - 1, at, at + 1);
      }
      chalk.geometry.dispose();
      chalk.geometry = new BufferGeometry().setIndex(index).setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
      chalk.geometry.computeVertexNormals();
    },
  });
}
