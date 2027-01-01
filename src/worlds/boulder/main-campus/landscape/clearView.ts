import { Vector3 } from "three"
import { Fn, cameraPosition, cameraViewMatrix, clamp, dot, fract, length, max, positionView, positionWorld, renderGroup, screenCoordinate, smoothstep, uniform, vec2, vec4 } from "three/tsl"
import { frameTick } from "../../../../surfaces/softShadow.ts"

// Each frame the follow camera supplies the point between the shoulders
// and feet. Clear vegetation and passersby that would hide the student. Use it
// with `maskShadowNode: bool(true)`, so what is cleared still casts its shadow.
export const canopyFocus = uniform(new Vector3()).setGroup(renderGroup)
/** The same screen-door pattern for everything that fades. It changes each frame, so the smoothing pass blends it. */
export const screenDoor = fract(fract(dot(screenCoordinate.xy, vec2(0.06711, 0.00584))).mul(52.982).add(frameTick.mul(0.61803)))
/** True where a surface does not stand between the camera and the student. */
export const clearView = Fn(() => {
  const axis = cameraViewMatrix.mul(vec4(canopyFocus, 1)).xyz.toVar()
  const along = clamp(dot(positionView, axis).div(max(0.01, dot(axis, axis))), 0, 1)
  const gap = length(positionView.sub(axis.mul(along)))
  const far = positionView.z.lessThanEqual(-10)
  return far.or(smoothstep(0.89, 1.49, gap).greaterThan(screenDoor))
})()
/**
 * The same for people and bicycles. Theirs is the distance on the ground, and how far the line passes over their heads.
 * From head to foot that is about the same, so they fade as a whole and leave no shoe behind.
 */
export const clearOfPeople = Fn(() => {
  const line = canopyFocus.sub(cameraPosition).toVar(), from = positionWorld.sub(cameraPosition)
  const along = clamp(dot(from.xz, line.xz).div(max(0.01, dot(line.xz, line.xz))), 0, 1).toVar()
  const over = max(0, line.y.mul(along.oneMinus()).negate().sub(0.9))
  const gap = length(vec2(length(from.xz.sub(line.xz.mul(along))), over))
  const far = positionView.z.lessThanEqual(-10)
  return far.or(smoothstep(0.89, 1.49, gap).greaterThan(screenDoor))
})()
