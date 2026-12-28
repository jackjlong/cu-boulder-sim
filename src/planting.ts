import { leedsPatch, leedsTrees } from "./leedsGround.ts";
import { groundShrubs, groundTrees } from "./ground/trees.ts";
import { nearSet, ringSet } from "./rings.ts";
import type { Area, Ring, Site } from "./site.ts";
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

/** Every tree on campus, and the few that keep full detail from afar.
 * `walls` are the rings that trees keep off. */
export function plantCampus(sites: readonly Site[], walls: Ring[]) {
  const built = ringSet(walls);
  const onPitch = ringSet(sites.flatMap(({ field }) => (field ? [field.map(([x, z]) => ({ x, z }))] : [])));
  const blocked = treeBlocker(sites);
  // Around Leeds the traced trees take over from the scanned ones.
  const { x0, z0, x1, z1 } = leedsPatch;
  const replaced = new Map(sites.flatMap((site) => (site.replant ?? []).map(([x, z]) => [x + "," + z, site] as const)));
  const taker = ({ x, z }: TreeInstance) => replaced.get(x + "," + z);
  const trees = [...groundTrees(), ...groundShrubs()].filter(
    (tree) => taker(tree) || ((tree.x < x0 || tree.z < z0 || tree.x > x1 || tree.z > z1) && !built(tree.x, tree.z) && !onPitch(tree.x, tree.z) && !blocked(tree)),
  );
  trees.push(...leedsTrees().filter(({ x, z }) => !built(x, z)));
  // Places in the list that a site fills with trees of its own.
  const places = new Map<Site, number[]>();
  trees.forEach((tree, i) => { const site = taker(tree); if (site) places.set(site, [...(places.get(site) ?? []), i]); });
  // A tree a site puts by hand stands back where the scan has the real one.
  const standing = nearSet(trees.filter((tree) => !taker(tree)));
  const detailed = new Set<TreeInstance>();
  for (const site of sites) {
    const free = places.get(site)?.values();
    for (const { detailed: always, form = "broadleaf", ...tree } of site.trees ?? []) {
      if (standing.near(tree.x, tree.z, 16)) continue;
      const specimen: TreeInstance = { ...tree, form, trunk: tree.crown * 0.058, mapped: false };
      trees[free?.next().value ?? trees.length] = specimen;
      if (always) detailed.add(specimen);
    }
  }
  return { trees, detailed };
}
