import { Vector3, type Camera } from "three/webgpu";
import { createCast } from "./cast.ts";
import { someone, type Look } from "./look.ts";
import type { Pose } from "./skeleton.ts";

export type Extra = {
  x: number; y: number; z: number; yaw: number;
  /** Asked every frame with the seconds since the start: `(t) => sit(t, { height: 0.44 })`. See src/people/postures.ts. */
  pose: (seconds: number) => Pose;
  /** What they look like. Without one, `seed` or their place in the list makes a student up. */
  look?: Look;
  seed?: number;
  /** Carry a pack or a tote. Off by default, since a pack does not fit against a seat. */
  bag?: boolean;
};

/**
 * A handful of people with poses of their own: bus passengers, a kicker, riders. Add `group` to the bus or the field: places are in
 * that parent's space, so people ride along with it. Good for up to about 60, since each pose is worked out every frame.
 *
 * They are drawn finer the closer the camera was in the last picture. A `detail` fixes that: -1 is the finest and 2 the plainest.
 */
export function createExtras(people: Extra[], { detail, shadows = true }: { detail?: number; shadows?: boolean } = {}) {
  const details = detail === undefined ? [-1, 0, 1] : [detail];
  const cast = createCast({ capacity: people.length, builds: ["m", "f"], details, shadowsTo: shadows ? 9 : -2 });
  const looks = people.map((p, i) => p.look ?? someone(p.seed ?? i + 101, { bag: p.bag ?? false }));
  const level = new Uint8Array(people.length).fill(details.length - 1);
  looks.forEach((look, i) => cast.dress(i, look));
  let kept: (person: number) => boolean = () => true, seen = false;
  const eye = new Vector3(), spot = new Vector3();
  function choose() {
    const lists: number[][][] = [0, 1].map(() => details.map(() => []));
    looks.forEach((look, i) => { if (kept(i)) lists[look.build === "m" ? 0 : 1][level[i]].push(i); });
    cast.show(lists);
  }
  // The camera that drew them last says how close they are.
  for (const mesh of cast.meshes.flat()) mesh.onBeforeRender = (_renderer, _scene, camera: Camera) => { eye.setFromMatrixPosition(camera.matrixWorld); seen = true; };
  function refine() {
    if (!seen || details.length < 2) return;
    let changed = false;
    people.forEach((p, i) => {
      const away = cast.group.localToWorld(spot.set(p.x, p.y + 1.2, p.z)).distanceTo(eye);
      // A little slack, so nobody flickers between two shapes.
      const next = away < (level[i] === 0 ? 3.9 : 3.5) ? 0 : away < (level[i] <= 1 ? 12.5 : 11.5) ? 1 : 2;
      if (next !== level[i]) { level[i] = next; changed = true; }
    });
    if (changed) choose();
  }
  choose();
  let seconds = 0;
  const update = (dt: number) => {
    const first = seconds === 0;
    seconds += dt;
    refine();
    people.forEach((p, i) => { cast.stand(i, p.x, p.y, p.z, p.yaw); cast.pose(i, p.pose(seconds + i * 1.7), first); });
    cast.touch();
  };
  update(0.001);
  return {
    group: cast.group,
    /** The list given at the start. Change `x`, `y`, `z`, `yaw` or `pose` of anyone at any time. */
    people,
    /** Call each frame while they can be seen. */
    update,
    /** Show only the people `keep` says yes to. */
    only(keep: (person: number) => boolean) { kept = keep; choose(); },
    /** Where someone's eyes turn, -1 to 1 to the right and up, and how much they talk. */
    mind: cast.mind,
  };
}
export type Extras = ReturnType<typeof createExtras>;
