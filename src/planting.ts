import { leedsPatch, leedsTrees } from "./leedsGround.ts";
import { groundShrubs, groundTrees } from "./ground/trees.ts";
import type { Doorway } from "./kit/hall.ts";
import { nearSet, ringSet } from "./rings.ts";
import type { Area, Elevation, Ring, Site } from "./site.ts";
import type { TreeInstance } from "./worlds/boulder/main-campus/landscape/types.ts";

// Which trees are drawn. src/ground/trees.json has them all, and sites keep some places free.

function covers(area: Area, x: number, z: number) {
  if (typeof area === "function") return area(x, z);
  if ("r" in area) return Math.hypot(x - area.x, z - area.z) < area.r;
  const [west, east, north, south] = area;
  return x > west && x < east && z > north && z < south;
}

/** True where a tree would block a facade, entrance, walk or lawn sightline. */
export function treeBlocker(sites: readonly Site[]) {
  const always = sites.flatMap((site) => site.clear ?? []);
  const planted = sites.flatMap((site) => site.clearPlanted ?? []);
  return ({ x, z, mapped }: Pick<TreeInstance, "x" | "z" | "mapped">) =>
    always.some((area) => covers(area, x, z)) || (!mapped && planted.some((area) => covers(area, x, z)));
}

/** Plants that grow in the ground and leave the doorways free. The scan took railings for shrubs, and some trees come out on top
 * of a stair or a deck. `built` is how far the floor lies above the ground. A kerb may hold a tree, but no shrub. */
export function rooted(built: Elevation, doors: readonly Doorway[]) {
  const { near } = nearSet([...doors]);
  return ({ x, z, height, crown, trunk }: Pick<TreeInstance, "x" | "z" | "height" | "crown" | "trunk">) => {
    const shrub = height < 3, [step, out, wide] = shrub ? [0.12, 4, crown * 0.4] : [0.4, 3, trunk];
    if (built(x, z) > step) return false;
    return !near(x, z, 25) || !doors.some((door) => {
      const dx = x - door.x, dz = z - door.z, ahead = dx * door.nx + dz * door.nz;
      return ahead > 0 && ahead < out && Math.abs(dx * door.nz - dz * door.nx) < door.wide / 2 + wide;
    });
  };
}

/** Every tree on campus, and the few that keep full detail from afar.
 * `walls` are the rings that trees keep off. */
export function plantCampus(sites: readonly Site[], walls: Ring[]) {
  const built = ringSet(walls);
  const onPitch = ringSet(sites.flatMap(({ field }) => (field ? [field.map(([x, z]) => ({ x, z }))] : [])));
  const blocked = treeBlocker(sites);
  // Around Leeds the traced trees take over from the scanned ones.
  const { x0, z0, x1, z1 } = leedsPatch;
  const trees = [...groundTrees(), ...groundShrubs()].filter(
    (tree) => (tree.x < x0 || tree.z < z0 || tree.x > x1 || tree.z > z1) && !built(tree.x, tree.z) && !onPitch(tree.x, tree.z) && !blocked(tree),
  );
  trees.push(...leedsTrees().filter(({ x, z }) => !built(x, z)));
  // A tree a site puts by hand stands back where the scan has the real one.
  const standing = nearSet(trees);
  const detailed = new Set<TreeInstance>();
  for (const { detailed: always, form = "broadleaf", ...tree } of sites.flatMap((site) => site.trees ?? [])) {
    if (standing.near(tree.x, tree.z, 16)) continue;
    const specimen: TreeInstance = { ...tree, form, trunk: tree.crown * 0.058, mapped: false };
    trees.push(specimen);
    if (always) detailed.add(specimen);
  }
  return { trees, detailed };
}
