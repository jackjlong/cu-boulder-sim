import { Mesh, type Object3D } from "three";
import { max, min, positionWorld } from "three/tsl";
import type { Node } from "three/webgpu";
import type { Plan } from "./interior.ts";

type Check = Node<"bool">;

/** Stop drawing the ground inside the outer walls, where floors lie below it.
 *
 * The checks are plain arithmetic, how far a point lies outside each plan, and never `and`. Safari 27 reads the left side
 * of each `and` twice (https://bugs.webkit.org/show_bug.cgi?id=331854), and with WebGL 2 each becomes a branch. A chain of
 * a hundred kept Safari from opening the campus at all, or for nine seconds. */
export function dig(ground: Object3D | undefined, plans: readonly Plan[]) {
  if (!(ground instanceof Mesh) || !plans.length) return;
  const { x, z } = positionWorld;
  const outside = plans.map(([w, e, n, s]) => max(x.sub((w + e) / 2).abs().sub((e - w) / 2), z.sub((n + s) / 2).abs().sub((s - n) / 2)));
  const shown = outside.reduce((a, b) => min(a, b)).greaterThanEqual(0);
  const material = ground.material as { maskNode?: Check | null };
  material.maskNode = material.maskNode ? material.maskNode.and(shown) : shown;
}
