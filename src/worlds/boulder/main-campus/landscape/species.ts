import type { Planting } from "../../../../surfaces/index.ts"
import type { TreeInstance } from "./types.ts"

/** A steady random number from 0 to 1 for a place. */
function chance(x: number, z: number, salt: number) {
  let n = Math.imul(Math.round(x * 4) | 0, 0x9e3779b1) ^ Math.imul(Math.round(z * 4) | 0, 0x85ebca6b) ^ salt
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

/**
 * The survey tells broadleaf from conifer and no more, so the species is a
 * guess in the mix of campus streets: ash, maple and locust, with ponderosa
 * and blue spruce. In late September most crowns are green and a few have turned.
 */
export function asPlanting(tree: TreeInstance, y: number): Planting {
  const { x, z, height, crown } = tree
  const pick = chance(x, z, 53)
  const slim = crown / height
  const species =
    tree.species ??
    (tree.form === "conifer" ? (slim > 0.27 || (slim > 0.2 && pick < 0.45) ? "pine" : "spruce") : pick < 0.45 ? "ash" : pick < 0.75 ? "maple" : "locust")
  const early = chance(x, z, 91)
  const turned = tree.turned ?? (tree.form === "conifer" ? 0 : early > 0.9 ? 0.45 + chance(x, z, 17) * 0.4 : early * 0.24)
  return { species, x, y: y - 0.03, z, height, radius: crown, turned }
}
