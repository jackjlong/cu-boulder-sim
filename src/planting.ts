import { fringeFootprints, perimeterTrees } from "./perimeter.ts";
import { leedsPatch, leedsTrees } from "./leedsGround.ts";
import { nearSet, ringSet } from "./rings.ts";
import type { Area, Ring, Site } from "./site.ts";
import type { groundsMap } from "./terrain.ts";
import { mappedTrees, placeCampusTrees, treeZones } from "./worlds/boulder/main-campus/landscape/index.ts";
import type { TreeInstance } from "./worlds/boulder/main-campus/landscape/types.ts";

// Where the trees go. Openings that belong to one building are declared by its
// site. The random numbers are drawn in a fixed order, so a rule added in the
// middle of a loop moves every later tree.

/** Streets that would otherwise fill with invented trees. */
const streets: Area[] = [
  [-Infinity, -359, -149, -131],
  [520, Infinity, 314, 330],
  [522, Infinity, 51, 69],
];

function covers(area: Area, x: number, z: number) {
  if (typeof area === "function") return area(x, z);
  if ("r" in area) return Math.hypot(x - area.x, z - area.z) < area.r;
  const [west, east, north, south] = area;
  return x > west && x < east && z > north && z < south;
}

/** True where a tree would block a facade, entrance, walk or lawn sightline. */
export function treeBlocker(sites: readonly Site[]) {
  const always = sites.flatMap((site) => site.clear ?? []);
  const planted = [...sites.flatMap((site) => site.clearPlanted ?? []), ...streets];
  return ({ x, z, mapped }: Pick<TreeInstance, "x" | "z" | "mapped">) =>
    always.some((area) => covers(area, x, z)) || (!mapped && planted.some((area) => covers(area, x, z)));
}

/** Every tree on campus, and the few that keep full detail from afar.
 * `walls` are the rings that trees keep off. */
export function plantCampus(sites: readonly Site[], walls: Ring[], ground: ReturnType<typeof groundsMap>) {
  const built = ringSet(walls);
  const onPitch = ringSet(sites.flatMap(({ field }) => (field ? [field.map(([x, z]) => ({ x, z }))] : [])));
  const inFringe = ringSet(fringeFootprints);
  const blocked = treeBlocker(sites);
  const trees = placeCampusTrees(treeZones, mappedTrees)
    .filter((tree) => !built(tree.x, tree.z) && !onPitch(tree.x, tree.z) && !blocked(tree))
    .filter(({ x, z }) => !ground.onPaving(x, z))
    .map((tree) => ({ ...tree, crown: tree.crown * (tree.form === "broadleaf" ? 1.38 : 1.1) }));
  // Streets on the Hill and the north fringe lie beyond the tree survey.
  // Stagger the planting, preserving sidewalks and a buffer at walls.
  const planted = nearSet(trees);
  let seed = 59177;
  const scatter = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  for (let i = 0; i < 1700; i++) {
    const x = -418 + scatter() * 974,
      z = -309 + scatter() * 838;
    const hill = z > 158 && x < Math.min(40, z * 0.95 - 412);
    const fringe = z < -216 || (z > 430 && x < 410) || (x > 535 && z > 45);
    if (!hill && !fringe) continue;
    if (inFringe(x, z)) continue;
    if (x < -366 && Math.abs(z + 140) < 7) continue;
    if (x > 520 && (Math.abs(z - 322) < 8 || (z > 51 && z < 69))) continue;
    if (ground.onPaving(x, z) || planted.near(x, z, 90)) continue;
    if (built(x, z, 3)) continue;
    const pine = scatter() < 0.22;
    const height = 9 + scatter() * 9;
    const tree: TreeInstance = {
      x,
      z,
      height,
      crown: height * (pine ? 0.21 : 0.37),
      trunk: 0.17 + height * 0.009,
      mapped: false,
      form: pine ? "conifer" : "broadleaf",
    };
    if (!blocked(tree)) {
      trees.push(tree);
      planted.add(tree);
    }
  }
  // Street trees on the east verge of Franklin Field, clear of the turf.
  for (let i = 0; i < 14; i++) {
    const x = 557 + scatter() * 10,
      z = -139 + i * 13 + scatter() * 3;
    if (ground.onPaving(x, z) || trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 64)) continue;
    trees.push({
      x,
      z,
      height: 10 + scatter() * 7,
      crown: 3.3 + scatter() * 2.7,
      trunk: 0.17,
      mapped: false,
      form: "broadleaf",
    });
  }
  // Continue the two lines east of Folsom into the atmospheric haze.
  // Leave the mapped roadway clear.
  for (let i = 0; i < 10; i++)
    for (const side of [-1, 1]) {
      const x = 591 + i * 14 + scatter() * 2,
        z = 51.2 + side * (12 + scatter() * 4);
      trees.push({
        x,
        z,
        height: 10 + scatter() * 6,
        crown: 3.3 + scatter() * 2,
        trunk: 0.18,
        mapped: false,
        form: "broadleaf",
      });
    }
  // A staggered riparian band below Stadium Drive and the bluff.
  for (let i = 0; i < 64; i++) {
    const x = 49 + i * 7.4,
      z = -288 - scatter() * 33;
    if (ground.onPaving(x, z) || inFringe(x, z)) continue;
    trees.push({
      x,
      z,
      height: 16 + scatter() * 6,
      crown: 4.6 + scatter() * 2,
      trunk: 0.24,
      mapped: false,
      form: i % 6 ? "broadleaf" : "conifer",
    });
  }
  trees.push(...perimeterTrees);
  const detailed = new Set<TreeInstance>();
  for (const { detailed: always, form = "broadleaf", ...tree } of sites.flatMap((site) => site.trees ?? [])) {
    const specimen: TreeInstance = { ...tree, form, trunk: tree.crown * 0.058, mapped: false };
    trees.push(specimen);
    if (always) detailed.add(specimen);
  }
  trees.push(...ground.extraTrees.filter((tree) => !blocked(tree)));
  // Around Leeds the scan says where the trees are.
  const { x0, z0, x1, z1 } = leedsPatch;
  const elsewhere = trees.filter(({ x, z }) => x < x0 || z < z0 || x > x1 || z > z1);
  elsewhere.push(...leedsTrees().filter(({ x, z }) => !built(x, z)));
  return { trees: elsewhere, detailed };
}
