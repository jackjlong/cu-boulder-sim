import { Frustum, Group, InstancedBufferAttribute, Matrix4, Mesh, Sphere, Vector3, type Camera, type InstancedBufferGeometry } from "three/webgpu";
import { createCast, createClips } from "../people/cast.ts";
import { wearing } from "../people/figure.ts";
import type { Look } from "../people/look.ts";
import { dressUp, gearGeometry, gearMaterial, gears, type Gear } from "./gear.ts";
import { moves, type Move } from "./moves.ts";

// Everyone on game day who is not in a seat: teams, officials, band, cheer squad, crew and fans on foot. They share a library of
// loops, so a hundred of them cost the processor no more than their places.

export type Member = {
  x: number; y: number; z: number; yaw: number;
  move: Move;
  /** Where in the loop they are, 0 to 1, or the seconds it is behind. */
  phase: number;
  look: Look;
  gear?: readonly Gear[];
  /** Runs before each frame they can be seen in. Moves them, and returns the place in the loop when it is not the clock's. */
  step?: (me: Member, seconds: number, dt: number) => number | void;
  /** Metres from the eye at which they are left out. */
  far?: number;
  hidden?: boolean;
};

const CAP = wearing("cap");
/** Metres from the eye at which people get simpler. */
const FINE = 5, FAIR = 22;

export function createCompany(people: Member[]) {
  // Caps come from the gear.
  for (const p of people) if (p.look.wears & CAP) { p.look.wears &= ~CAP; p.look.brim = 1.688; p.gear = [...(p.gear ?? []), "cap"]; }
  const clips = createClips(moves);
  const cast = createCast({ capacity: people.length, builds: ["m", "f"], details: [0, 1, 2], clips, shadowsTo: 2 });
  const materials = new Set(cast.meshes.flat().map((mesh) => mesh.material as Parameters<typeof dressUp>[0]));
  for (const material of materials) dressUp(material);
  people.forEach((p, i) => cast.dress(i, p.look));
  const group = new Group();
  group.name = "game-day-people";
  group.add(cast.group);

  // One draw for each kind of gear, over everyone who wears it.
  const wearers = new Map<Gear, Set<number>>();
  people.forEach((p, i) => p.gear?.forEach((g) => wearers.set(g, (wearers.get(g) ?? new Set()).add(i))));
  const material = gearMaterial([...materials][0]);
  const pieces = (Object.keys(gears) as Gear[]).filter((g) => wearers.has(g)).map((name) => {
    const mesh = new Mesh(gearGeometry(name, wearers.get(name)!.size), material);
    mesh.name = "gear-" + name;
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return { mesh, on: wearers.get(name)! };
  });

  const frustum = new Frustum(), view = new Matrix4(), eye = new Vector3(), ball = new Sphere(new Vector3(), 1.6);
  let seconds = 0, shown = 0;
  /** Move everyone and choose who is drawn for this camera. Those lower than `floor` are left out. */
  function update(camera: Camera, dt: number, floor = -Infinity) {
    seconds += dt;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, new Matrix4().copy(camera.matrixWorld).invert()), camera.coordinateSystem, camera.reversedDepth);
    eye.setFromMatrixPosition(camera.matrixWorld);
    const seen: number[][][] = [[[], [], []], [[], [], []]], unseen: number[][][] = [[[], [], []], [[], [], []]], drawn = new Set<number>();
    for (const [i, p] of people.entries()) {
      if (p.hidden) continue;
      const loop = moves[p.move], part = p.step?.(p, seconds, dt) ?? p.phase + seconds / loop.seconds;
      ball.center.set(p.x, p.y + 1, p.z);
      const away = ball.center.distanceTo(eye);
      if (away > (p.far ?? 240) || p.y < floor) continue;
      const visible = frustum.intersectsSphere(ball);
      // Someone just outside the picture can still throw a shadow into it.
      if (!visible && away > 30) continue;
      cast.stand(i, p.x, p.y, p.z, p.yaw);
      cast.play(i, p.move, part);
      (visible ? seen : unseen)[p.look.build === "m" ? 0 : 1][away < FINE ? 0 : away < FAIR ? 1 : 2].push(i);
      drawn.add(i);
    }
    cast.show(seen, unseen);
    for (const { mesh, on } of pieces) {
      const geometry = mesh.geometry as InstancedBufferGeometry, person = geometry.getAttribute("person") as InstancedBufferAttribute;
      let n = 0;
      for (const i of on) if (drawn.has(i)) (person.array as Float32Array)[n++] = i;
      person.needsUpdate = n > 0;
      geometry.instanceCount = n;
      mesh.visible = n > 0;
    }
    shown = drawn.size;
  }
  return { group, people, update, /** A material of the cast, for things that ride on its people. */ figure: [...materials][0], get shown() { return shown; }, get seconds() { return seconds; } };
}
export type Company = ReturnType<typeof createCompany>;
