/**
 * Confirms that the baked trees stand where trees can stand. Run with:
 * node --experimental-strip-types src/worlds/boulder/main-campus/landscape/check.ts
 */
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { turfMap } from "../../../../ground/paint.ts"
import { groundTrees } from "../../../../ground/trees.ts"
import { ringSet } from "../../../../rings.ts"
import { ringOf, sites } from "../../../../districts.ts"
import { coreBuildings } from "../core/footprints.ts"

const trees = groundTrees()
const scan = JSON.parse(readFileSync(new URL("../../../../../data/processed/boulder/main-campus/scan/trees.json", import.meta.url), "utf8")).trees as number[][]
const scanned = trees.filter((tree) => tree.mapped)
// Every scanned tree is kept but those that turned out to be cars, lamps or a crown far over a road.
assert(scanned.length > scan.length * 0.92 && scanned.length <= scan.length, `${scanned.length} of ${scan.length} scanned trees`)

const inHall = ringSet([...coreBuildings.map(({ ring }) => ringOf(ring as unknown as number[][])), ...sites.map(({ ring }) => ringOf(ring))])
const inside = trees.filter(({ x, z }) => inHall(x, z))
assert.equal(inside.length, 0, `trees inside a hall, the first at ${inside[0]?.x}, ${inside[0]?.z}`)

// A tree is within 3 m of its scanned place.
const cells = new Map<string, number[][]>()
for (const spot of scan) {
  const key = Math.floor(spot[0] / 4) + "," + Math.floor(spot[1] / 4)
  cells.set(key, [...(cells.get(key) ?? []), spot])
}
const moved = scanned.filter(({ x, z }) => {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (cells.get(Math.floor(x / 4) + i + "," + (Math.floor(z / 4) + j))?.some(([a, b]) => Math.hypot(a - x, b - z) < 3)) return false
  return true
})
assert.equal(moved.length, 0, "trees far from their scanned place")

// The open lawns are lawn, and few trunks stand in paving: those are the ones in plazas.
const turf = turfMap()
for (const [name, x, z] of [["Norlin Quad", -110, -5], ["Farrand Field", 280, 300], ["Benson lawn", 430, 125]] as const) assert(turf(x, z) > 0, name)
for (const [name, x, z] of [["Colorado Avenue", 230, 47], ["fountain court", -60, 150], ["Regent Drive", 814, 200]] as const) assert.equal(turf(x, z), 0, name)
const onPaving = scanned.filter(({ x, z }) => turf(x, z) === 0 && turf(x + 1.6, z) + turf(x - 1.6, z) + turf(x, z + 1.6) + turf(x, z - 1.6) === 0).length
assert(onPaving < scanned.length * 0.06, `${onPaving} trunks in the middle of paving`)
console.log(JSON.stringify({ trees: trees.length, scanned: scanned.length, conifer: trees.filter(({ form }) => form === "conifer").length, onPaving }))
