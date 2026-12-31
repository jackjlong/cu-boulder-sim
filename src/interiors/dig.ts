import { Mesh, type Object3D } from "three";
import { positionWorld } from "three/tsl";
import type { Node } from "three/webgpu";
import type { Plan } from "./interior.ts";

type Check = Node<"bool">;

/** True where every check is. They join in halves: Safari 27 reads the left side of each `and` twice, so in one long chain
 * every check doubles the wait. See https://bugs.webkit.org/show_bug.cgi?id=331854. */
function every(checks: Check[]): Check {
  if (checks.length === 1) return checks[0];
  const half = checks.length >> 1;
  return every(checks.slice(0, half)).and(every(checks.slice(half)));
}

/** Stop drawing the ground inside the outer walls, where floors lie below it. */
export function dig(ground: Object3D | undefined, plans: readonly Plan[]) {
  if (!(ground instanceof Mesh) || !plans.length) return;
  const { x, z } = positionWorld;
  const shown = every(plans.map(([w, e, n, s]) => every([x.greaterThan(w), x.lessThan(e), z.greaterThan(n), z.lessThan(s)]).not()));
  const material = ground.material as { maskNode?: Check | null };
  material.maskNode = material.maskNode ? material.maskNode.and(shown) : shown;
}
