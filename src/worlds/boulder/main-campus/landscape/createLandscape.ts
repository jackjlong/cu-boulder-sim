import {
  BufferGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  InstancedBufferAttribute,
  Matrix4,
  Quaternion,
  Vector3,
  type Texture,
} from "three"
import type { Node } from "three/webgpu"
import {
  Fn,
  attribute,
  bool,
  cameraViewMatrix,
  clamp,
  distance,
  dot,
  float,
  fract,
  length,
  max,
  mix as blend,
  positionGeometry,
  positionLocal,
  positionView,
  referenceAttribute,
  renderGroup,
  screenCoordinate,
  smoothstep,
  texture,
  uniform,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl"
import { campusBreeze } from "../../../../breeze.ts"
import { bark, leaves, withNodes } from "../../../../surfaces.ts"
import type { TreeInstance } from "./types.ts"
import { treeGeometry } from "./treeGeometry.ts"
import { barkTexture, foliageTexture } from "./treeTextures.ts"

// Each frame the follow camera supplies the point between the shoulders
// and feet. Clear vegetation and passersby that would hide the student. Use it
// with `maskShadowNode: bool(true)`, so what is cleared still casts its shadow.
export const canopyFocus = uniform(new Vector3()).setGroup(renderGroup)
/** The same screen-door pattern for everything that fades. */
export const screenDoor = fract(fract(dot(screenCoordinate.xy, vec2(0.06711, 0.00584))).mul(52.982))
/** True where a surface does not stand between the camera and the student. */
export const clearView = Fn(() => {
  const axis = cameraViewMatrix.mul(vec4(canopyFocus, 1)).xyz.toVar()
  const along = clamp(dot(positionView, axis).div(max(0.01, dot(axis, axis))), 0, 1)
  const gap = length(positionView.sub(axis.mul(along)))
  const far = positionView.z.lessThanEqual(-10)
  return far.or(smoothstep(0.89, 1.49, gap).greaterThan(screenDoor))
})()

/** The matrix of the instance being drawn, and where it stands. */
const placed = referenceAttribute("instanceMatrix", "mat4") as unknown as Node<"mat4">
export const instanceRoot = placed.mul(vec4(0, 0, 0, 1)).xz

// Leave a seven-metre safety margin for the six-metre population updates.
// Both halves of each tree use its root and the same screen-door pattern.
const treeCoverage = varying(
  smoothstep(7, 25, attribute<"float">("treeRange", "float").sub(distance(instanceRoot, canopyFocus.xz))),
)
const treeView = { maskNode: clearView.and(treeCoverage.greaterThan(screenDoor)), maskShadowNode: bool(true) }

const BARK = ["#806754", "#75655a", "#8a7667", "#6c594d"]
const BROAD = ["#5f7f3e", "#7b9246", "#567b43", "#6b8a46", "#80903f", "#4c713c"]
const quadTrees = { west: -205, east: -35, halfWidth: 33 }
const QUAD = ["#6d8a44", "#5e7f42", "#587b45", "#718c42", "#628042", "#527540"]
const NEEDLE = ["#3f644a", "#4a6d53", "#657562", "#456142"]

export interface CanopyTier {
  mesh: InstancedMesh
  accepts: (tree: TreeInstance) => boolean
  place: (tree: TreeInstance, matrix: Matrix4, groundY: number) => void
  tint: (tree: TreeInstance) => string
}

export interface LandscapeBuildOptions {
  trees: TreeInstance[]
}

function mix(n: number): number {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function pick(palette: string[], x: number, z: number, salt: number): string {
  const n = Math.imul(Math.round(x * 2) | 0, 0x9e3779b1) ^ Math.imul(Math.round(z * 2) | 0, 0x85ebca6b) ^ salt
  const h = mix(n)
  return palette[Math.floor(h * palette.length)]
}

function sway(x: number, z: number, salt: number): number {
  const n = Math.imul(Math.round(x * 4) | 0, 0x9e3779b1) ^ Math.imul(Math.round(z * 4) | 0, 0x85ebca6b) ^ salt
  return mix(n) - 0.5
}

/** Bend a crown in the wind. The shadow uses the same motion. */
const bentFoliage = Fn(() => {
  // The instance is already applied here, so the wind is in world metres.
  const gust = campusBreeze(positionLocal.xz).toVar()
  const flex = uv().y.mul(smoothstep(1, 10, positionGeometry.y).mul(0.077).add(0.042)).toVar()
  const tall = placed.mul(vec4(0, 1, 0, 0)).y
  const drop = flex.mul(0.21).mul(dot(gust, gust)).mul(tall)
  return positionLocal.add(vec3(gust.x.mul(flex), drop.negate(), gust.y.mul(flex)))
})()

/** Paint leaves as masses. Keep the cutout, soften each leaf's value. */
function leafColor(map: Texture) {
  const split = map.repeat.x
  let at: Node<"vec2"> = uv()
  if (split < 1) {
    // Only broadleaf maps have a second spray, for the trees on the quad. The
    // visible leaf and its cutout shadow both read it.
    const { west, east, halfWidth } = quadTrees
    const onQuad = instanceRoot.x
      .greaterThanEqual(west)
      .and(instanceRoot.x.lessThanEqual(east))
      .and(instanceRoot.y.abs().lessThanEqual(halfWidth))
    const across = onQuad.select(uv().x.mul(1 - split).add(split), uv().x.mul(split))
    at = varying(vec2(across, uv().y))
  }
  return Fn(() => {
    const leaf = texture(map, at).toVar()
    const value = dot(leaf.rgb, vec3(0.333))
    return vec4(vec3(blend(float(0.86), value.mul(1.8), 0.6)), leaf.a)
  })()
}

/**
 * Instanced trunks and branching crowns.
 * Batches are allocated for every tree and left empty. src/campus.ts compacts
 * them to the trees within about 190 m of the walker.
 */
export function createMainCampusLandscape(options: LandscapeBuildOptions): Group {
  const group = new Group()
  group.name = "main-campus-landscape"
  const pos = new Vector3()
  const quat = new Quaternion()
  const scale = new Vector3()
  const up = new Vector3(0, 1, 0)
  const furrows = barkTexture()
  const barkMaterial = withNodes(bark({ vertexColors: true, map: furrows, bumpMap: furrows, bumpScale: 0.018 }), treeView)

  const tiers: CanopyTier[] = []
  for (const form of ["broadleaf", "conifer"] as const) {
    const pine = form === "conifer"
    // Both sides use the same outward-facing crown normals. A small diffuse
    // bounce keeps the shaded undersides readable without a second light pass.
    const foliage = withNodes(
      leaves({ side: DoubleSide, vertexColors: true, alphaTest: pine ? 0.4 : 0.48 }, leafColor(foliageTexture(pine)), 0.14),
      { ...treeView, positionNode: bentFoliage },
    )
    const variants = pine ? 1 : 2
    for (let variant = 0; variant < variants; variant++) {
      const accepts = (tree: TreeInstance) => tree.form === form &&
        (pine || (sway(tree.x, tree.z, 19) >= 0 ? 1 : 0) === variant)
      const capacity = options.trees.filter(accepts).length
      if (!capacity) continue

      const place = (tree: TreeInstance, matrix: Matrix4, groundY: number) => {
        const width = tree.crown / (pine ? 1.75 : 2.25)
        pos.set(tree.x, groundY, tree.z)
        scale.set(width, tree.height / 10, width * (1 + sway(tree.x, tree.z, 31) * 0.34))
        quat.setFromAxisAngle(up, sway(tree.x, tree.z, 73) * Math.PI * 2)
        matrix.compose(pos, quat, scale)
      }

      const near = treeGeometry(pine, true, variant + 4)
      const far = treeGeometry(pine, false, variant + 4)
      for (const part of ["wood", "leaves"] as const) {
        const material = part === "wood" ? barkMaterial : foliage
        const palette = part === "wood" ? BARK : pine ? NEEDLE : BROAD
        const tint = ({ x, z }: TreeInstance) => {
          const quad = palette === BROAD && x >= quadTrees.west && x <= quadTrees.east && Math.abs(z) <= quadTrees.halfWidth
          return pick(quad ? QUAD : palette, x, z, part === "wood" ? 19 : 53)
        }
        const batch = (geometry: BufferGeometry, distant: boolean) => {
          geometry.setAttribute("treeRange", new InstancedBufferAttribute(new Float32Array(capacity), 1))
          const mesh = new InstancedMesh(geometry, material, capacity)
          // The shader depends on having tints, so an empty batch needs them too.
          mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3)
          mesh.name = `main-campus-${form}-${part}-${variant}${distant ? "-far" : ""}`
          mesh.count = 0
          mesh.castShadow = !distant
          mesh.receiveShadow = true
          mesh.frustumCulled = false
          group.add(mesh)
          return mesh
        }
        const mesh = batch(near[part], false)
        mesh.userData.far = batch(far[part], true)
        tiers.push({ mesh, accepts, place, tint })
      }
    }
  }

  group.userData = { tiers }
  return group
}
