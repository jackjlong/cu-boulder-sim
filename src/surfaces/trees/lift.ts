import { attribute, dot, floor, positionGeometry, smoothstep, vec2, vec4 } from "three/tsl";
import type { F } from "../frame.ts";
import { stance, type Species } from "./grow.ts";

// Where a crown begins. Every model of a kind has its lowest leaves at the same share of its height, and real trees do not: a
// street tree is pruned high, and one beside a house may be open on that side. So each tree can raise the foot of its crown, or
// lower it. Leaves and boughs at the foot move all the way, those above it less, and the top and the root not at all, so no
// tree changes its height or its place.

export type Crown = {
  species: Species;
  height: number;
  /** Metres from the ground to the lowest leaves. Left out, the model's own. */
  base?: number;
  /** A side where they begin higher: that height, and the way it faces, in scene metres east and south. */
  open?: { base: number; x: number; z: number };
};

export type Lift = {
  /** Metres that the foot moves up, all round. */
  all: number;
  /** Metres more on the open side. */
  more: number;
  /** The way the open side faces, in radians: 0 is south and a quarter turn is east. */
  toward: number;
};

/** The foot of a crown stays between these shares of the height. */
const LOWEST = 0.1;
const HIGHEST = 0.62;

export function liftOf({ species, height, base, open }: Crown): Lift {
  const { foot } = stance[species];
  const share = (metres: number) => Math.min(HIGHEST, Math.max(LOWEST, metres / height));
  const all = base === undefined ? 0 : share(base) - foot;
  const more = open ? Math.max(0, share(open.base) - foot - all) : 0;
  return { all: all * height, more: more * height, toward: open ? Math.atan2(open.x, open.z) : 0 };
}

// A leaf model already carries as many lists of numbers as the graphics chip takes, so the lift rides in `season`, in whole
// steps of two above the turning and the brightness, which stay between 0 and 2.
const STEP = 0.05;
const MORE = 0.25;
const WAYS = 64;

/** `season` of a tree with its lift added. `yaw` is how far the tree is turned. */
export function withLift([turned, warmth, light]: [number, number, number], { all, more, toward }: Lift, yaw: number): [number, number, number] {
  const way = Math.round(((toward - yaw) / (Math.PI * 2)) * WAYS);
  return [turned + 2 * Math.round(all / STEP), warmth, light + 2 * (more ? (((way % WAYS) + WAYS) % WAYS) + WAYS * Math.round(more / MORE) : 0)];
}

/** How much of the lift a height takes, as a share of the tree's. */
export const climb = (share: F, foot: F) => share.div(foot).min(share.oneMinus().div(foot.oneMinus())).max(0) as F;
/** How much of the open side's lift a place takes. `beside` is how far it lies that way, in crown radii. */
export const opened = (beside: F) => smoothstep(0, 0.4, beside) as F;

/** `season` as the shaders want it, and the metres that a vertex goes up. `share` is its height as a share of the tree's. */
export function lifted({ foot, radius }: { foot: F; radius: F }, share: F) {
  const packed = attribute<"vec4">("season", "vec4");
  const all = floor(packed.x.div(2)).toVar();
  const side = floor(packed.z.div(2)).toVar();
  const more = floor(side.div(WAYS)).toVar();
  const angle = side.sub(more.mul(WAYS)).mul((Math.PI * 2) / WAYS);
  const beside = dot(positionGeometry.xz, vec2(angle.sin(), angle.cos())).div(radius) as F;
  return {
    season: vec4(packed.x.sub(all.mul(2)), packed.y, packed.z.sub(side.mul(2)), packed.w),
    lift: all.mul(STEP).add(more.mul(MORE).mul(opened(beside))).mul(climb(share, foot)) as F,
  };
}
