import { CatmullRomCurve3, CylinderGeometry, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three/webgpu";
import { strideAt } from "../people/gait.ts";
import { wearing } from "../people/figure.ts";
import { someone, type Look } from "../people/look.ts";
import { rampAt } from "../stadium/grade.ts";
import { turfAt } from "../stadium/plan.ts";
import { createBuffalo, GALLOP } from "./buffalo.ts";
import type { Member } from "./company.ts";
import { HAUL } from "./moves.ts";

// The buffalo's run: out of the north-east ramp, round the field in a horseshoe and up the north-west ramp, with five handlers on
// ropes. The clothes are from a photograph of 2012: black shirts and hats, jeans and yellow gloves. The way in and out is a guess.

/** Where each handler runs: metres ahead of her middle, and to her right. */
const team = [[1.15, -1.2], [1.35, 1.2], [-0.35, -1.55], [-0.15, 1.6], [-2.5, 0.5]] as const;
const way = [
  [368.4, -181], [368, -172], [366, -157], [362, -145], [359.4, -132], [359.3, -118], [359.3, -100], [359.3, -82], [359, -66], [355.8, -54.4], [348, -46], [336.4, -42.6],
  [324.8, -46], [317, -54.4], [313.8, -66], [313.5, -82], [313.5, -100], [313.5, -118], [312.6, -132], [309, -145], [306.4, -157], [304.4, -170], [303.6, -180],
] as const;
const handler = (seed: number, build: "m" | "f"): Look => ({
  ...someone(seed, { bag: false }), build, tall: build === "m" ? 1.03 : 0.98, full: 0.001, wears: wearing(build === "m" ? "neat" : "tail", "sweater", build === "m" ? "jeans" : "slim"),
  top: 0x17181a, trim: 0x17181a, pattern: 0, bottom: [0x4a607e, 0x37496a, 0x3f5673][seed % 3], denim: 1, shoe: 0x9a8a74, brim: 1.712,
});
const floor = (x: number, z: number) => rampAt(x, z) ?? turfAt(x) + 0.012;

/** The path, half a metre at a time, with even heights where the ramps meet the turf. */
export function ralphiePath() {
  const curve = new CatmullRomCurve3(way.map(([x, z]) => new Vector3(x, 0, z)), false, "centripetal"), total = curve.getLength(), n = Math.round(total * 2), spots = curve.getSpacedPoints(n);
  const raw = spots.map((p) => floor(p.x, p.z)), y = raw.map((_, i) => { let sum = 0, c = 0; for (let k = -3; k <= 3; k++) { const v = raw[i + k]; if (v !== undefined) { sum += v; c++; } } return sum / c; });
  return {
    total,
    /** Place and heading `far` metres along. */
    at(far: number) {
      const f = Math.max(0, Math.min(n - 1.001, (far / total) * n)), i = Math.floor(f), t = f - i, a = spots[i], b = spots[i + 1];
      return { x: a.x + (b.x - a.x) * t, y: y[i] + (y[i + 1] - y[i]) * t, z: a.z + (b.z - a.z) * t, dx: ((b.x - a.x) * n) / total, dz: ((b.z - a.z) * n) / total };
    },
  };
}

export function createRalphie() {
  const path = ralphiePath(), group = new Group(), cow = createBuffalo();
  group.name = "ralphie"; group.visible = false; group.add(cow.mesh);
  const LINKS = 7, ropes = new InstancedMesh(new CylinderGeometry(0.0115, 0.0115, 1, 6), new MeshStandardMaterial({ name: "rope", color: 0x17171a, roughness: 0.9 }), team.length * 2 * LINKS);
  ropes.name = "ropes"; ropes.frustumCulled = false; ropes.castShadow = true;
  group.add(ropes);
  let far = 0, running = false, dodge = 0;
  const step = strideAt(HAUL.speed);
  const members = team.map(([, side], i): Member => ({
    x: way[0][0], y: -30, z: way[0][1], yaw: 0, phase: i * 0.23, hidden: true, move: side < 0 ? "haulL" : "haulR", look: handler(6100 + i, i === 3 ? "f" : "m"), gear: ["blackHat", "gloves"],
    step: () => far / step + i * 0.23,
  }));
  const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), size = new Vector3(), a = new Vector3(), b = new Vector3(), last = new Vector3(), next = new Vector3(), mid = new Vector3(), dir = new Vector3();
  /** A point beside a place on the path: `ahead` metres on and `side` metres to the right. */
  const beside = (ahead: number, side: number) => {
    const p = path.at(far + ahead), over = Math.max(0, Math.min(1, 1 - Math.abs(ahead) / 60)) * dodge + side;
    return { x: p.x - p.dz * over, y: floor(p.x - p.dz * over, p.z + p.dx * over), z: p.z + p.dx * over, yaw: Math.atan2(-p.dx, -p.dz), even: p.y };
  };
  function rope(from: number, start: Vector3, end: Vector3, sag: number) {
    last.copy(start);
    for (let i = 1; i <= LINKS; i++) {
      const t = i / LINKS;
      next.lerpVectors(start, end, t); next.y -= sag * 4 * t * (1 - t);
      dir.subVectors(next, last);
      const long = dir.length();
      ropes.setMatrixAt(from + i - 1, m.compose(mid.addVectors(last, next).multiplyScalar(0.5), q.setFromUnitVectors(up, dir.divideScalar(long || 1)), size.set(1, long, 1)));
      last.copy(next);
    }
  }
  /** From a place on a figure at rest to the world. */
  const on = (p: { x: number; y: number; z: number; yaw: number }, x: number, y: number, z: number, out: Vector3) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return out.set(p.x + x * c + z * s, p.y + y, p.z + z * c - x * s); };

  function show() {
    const cowAt = beside(0, 0), part = far / (GALLOP.speed * GALLOP.seconds);
    cow.mesh.position.set(cowAt.x, cowAt.even, cowAt.z);
    cow.mesh.rotation.set(0, cowAt.yaw, 0);
    cow.pose(part);
    const jaw = cow.jaw(), body = { ...cowAt, y: cowAt.even };
    team.forEach(([ahead, side], i) => {
      const p = beside(ahead, side), me = members[i], k = side < 0 ? 1 : -1, tall = me.look.tall;
      Object.assign(me, { x: p.x, y: p.y, z: p.z, yaw: p.yaw });
      // The rope goes from her halter or collar to the near hand, through the other one, and hangs from there.
      if (i < 2) on(body, -k * 0.11, jaw.y, -jaw.ahead, a); else if (i < 4) on(body, -k * 0.27, 1.06, -0.72, a); else on(body, 0.1, 1.12, 1.05, a);
      const near = HAUL.near.map((v) => v * tall), other = HAUL.other.map((v) => v * tall);
      rope(i * 2 * LINKS, a, on(me, k * near[0], near[1], near[2], b), 0.1);
      a.copy(b);
      rope((i * 2 + 1) * LINKS, a, on(me, k * other[0], other[1], other[2], b), 0.16);
    });
    ropes.instanceMatrix.needsUpdate = true;
  }
  function stop() { running = false; group.visible = false; for (const p of members) p.hidden = true; }
  return {
    group, members, cow,
    get running() { return running; },
    seconds: path.total / GALLOP.speed,
    /** Share of the run that is behind her. */
    get part() { return far / path.total; },
    start() { far = 3; dodge = 0; running = true; group.visible = true; for (const p of members) p.hidden = false; show(); },
    stop,
    /** For checks: put them at a place on the way. */
    put(part: number) { far = part * path.total; show(); },
    /** Call before the company moves. They swing round the player if they must. */
    update(dt: number, player: { x: number; z: number }) {
      if (!running) return;
      far += GALLOP.speed * dt;
      if (far > path.total - 3) return stop();
      let want = 0;
      for (let ahead = -2; ahead < 16; ahead += 1.5) {
        const p = path.at(far + ahead), side = -(player.x - p.x) * p.dz + (player.z - p.z) * p.dx, along = (player.x - p.x) * p.dx + (player.z - p.z) * p.dz;
        if (Math.abs(along) < 1 && Math.abs(side) < 2.9) want = side > 0 ? side - 2.9 : side + 2.9;
      }
      dodge += (want - dodge) * (1 - Math.exp(-dt * 2.2));
      show();
    },
  };
}
export type Ralphie = ReturnType<typeof createRalphie>;
