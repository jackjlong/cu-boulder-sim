import type { CampusWorld } from "../campus.ts";
import type { Walker } from "../walk.ts";
import { goalAt, type Court } from "./court.ts";
import type { Hoop } from "./ball.ts";
import { createGoals, createStand, type Goals } from "./kit.ts";

// The goals that people have called up outdoors, their own and those of friends. One stays for as long as somebody has a ball at it.

export type Site = { court: Court; goals: Goals; post: { x: number; z: number; r: number }; remove(): void };

export function createSites(world: CampusWorld, walker: Walker) {
  const sites = new Map<string, Site>(), key = ({ x, z }: { x: number; z: number }) => `${x.toFixed(1)},${z.toFixed(1)}`;

  function build(hoop: Hoop): Site {
    const court = goalAt(world, hoop), goals = createGoals([{ x: 0, z: 0, floor: 0, yaw: 0 }]), stand = createStand();
    const c = Math.cos(hoop.yaw), s = Math.sin(hoop.yaw), post = { x: hoop.x - 1.43 * s, z: hoop.z - 1.43 * c, r: 0.6 };
    for (const thing of [stand, goals.group]) {
      thing.position.set(hoop.x, hoop.floor, hoop.z);
      thing.rotation.y = hoop.yaw;
      world.scene.add(thing);
    }
    stand.chalk((x, z) => {
      const a = hoop.x + x * c + z * s, b = hoop.z - x * s + z * c, high = world.elevationAt(a, b) - hoop.floor;
      return Math.abs(high) < 0.6 && world.treadAt(a, b) === null && !walker.indoors.within(a, b) ? high : undefined;
    });
    return {
      court, goals, post,
      remove() {
        for (const thing of [stand, goals.group]) {
          thing.removeFromParent();
          thing.traverse((part) => { if ("geometry" in part) (part.geometry as { dispose(): void }).dispose(); });
        }
        const at = world.nearTrunks.indexOf(post);
        if (at >= 0) world.nearTrunks.splice(at, 1);
      },
    };
  }
  return {
    at(hoop: Hoop) {
      let site = sites.get(key(hoop));
      if (!site) sites.set(key(hoop), (site = build(hoop)));
      return site;
    },
    /** Take away what nobody uses, and keep the walker out of the feet of the rest. */
    keep(used: readonly { x: number; z: number }[]) {
      const wanted = new Set(used.map(key));
      for (const [name, site] of sites) {
        if (!wanted.has(name)) { site.remove(); sites.delete(name); }
        else if (!world.nearTrunks.includes(site.post)) world.nearTrunks.push(site.post);
      }
    },
    all: () => sites.values(),
  };
}
