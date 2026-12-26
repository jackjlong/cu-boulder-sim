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
 */
export function createExtras(people: Extra[], { detail = 1, shadows = true } = {}) {
  const cast = createCast({ capacity: people.length, builds: ["m", "f"], details: [detail], shadowsTo: shadows ? 9 : -1 });
  const looks = people.map((p, i) => p.look ?? someone(p.seed ?? i + 101, { bag: p.bag ?? false }));
  const lists: number[][][] = [[[]], [[]]];
  looks.forEach((look, i) => { cast.dress(i, look); lists[look.build === "m" ? 0 : 1][0].push(i); });
  cast.show(lists);
  let seconds = 0;
  const update = (dt: number) => {
    const first = seconds === 0;
    seconds += dt;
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
    only(keep: (person: number) => boolean) { cast.show(lists.map(([list]) => [list.filter(keep)])); },
  };
}
export type Extras = ReturnType<typeof createExtras>;
