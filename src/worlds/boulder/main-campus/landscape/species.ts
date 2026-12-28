import type { Planting, Species } from "../../../../surfaces/index.ts"
import type { TreeInstance } from "./types.ts"

/** A steady random number from 0 to 1 for a place. */
function chance(x: number, z: number, salt: number) {
  let n = Math.imul(Math.round(x * 4) | 0, 0x9e3779b1) ^ Math.imul(Math.round(z * 4) | 0, 0x85ebca6b) ^ salt
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

type Broad = "ash" | "maple" | "locust" | "elm" | "oak" | "linden"

/** Shares of each kind among the city's 4,379 broadleaf trees round the campus: under 8 m, up to 13 m and above. Linden stands for
 * pears, crabapples, cottonwoods and catalpas too, elm for hackberries and willows. */
const shares: [below: number, mix: [Broad, number][]][] = [
  [8, [["linden", 0.37], ["oak", 0.15], ["maple", 0.14], ["elm", 0.12], ["ash", 0.12], ["locust", 0.1]]],
  [13, [["linden", 0.33], ["ash", 0.17], ["maple", 0.15], ["oak", 0.14], ["locust", 0.11], ["elm", 0.1]]],
  [Infinity, [["elm", 0.22], ["maple", 0.21], ["locust", 0.17], ["linden", 0.15], ["ash", 0.14], ["oak", 0.11]]],
]

function guess(height: number, pick: number): Broad {
  const [, mix] = shares.find(([below]) => height < below)!
  let sum = 0
  return mix.find(([, share]) => (sum += share) > pick)?.[0] ?? "ash"
}

/** Share of the trees of a kind that have begun to turn by the last week of September. The rest are green, with a few gold leaves. */
const early: Partial<Record<Species, number>> = { ash: 0.09, locust: 0.08, linden: 0.06, elm: 0.05, maple: 0.05, oak: 0.01 }

/**
 * Many trees have their kind from the city's inventory. The survey tells the
 * others from conifers and no more, so theirs is a guess in the mix of the
 * inventory, with ponderosa and blue spruce.
 */
export function asPlanting(tree: TreeInstance, y: number): Planting {
  const { x, z, height, crown } = tree
  const pick = chance(x, z, 53)
  const slim = crown / height
  const species =
    tree.species ??
    (tree.form === "conifer" ? (slim > 0.27 || (slim > 0.2 && pick < 0.45) ? "pine" : "spruce") : guess(height, pick))
  const first = chance(x, z, 91)
  // A maple of a red sort turns before the others.
  const share = tree.red ? 0.6 : early[species] ?? 0
  const turned = tree.turned ?? (tree.form === "conifer" ? 0 : first < share ? 0.36 + chance(x, z, 17) * 0.3 : chance(x, z, 17) * 0.17)
  return { species, x, y: y - 0.03, z, height, radius: crown, turned, ...(tree.red && { red: true }), base: tree.base, open: tree.open }
}
