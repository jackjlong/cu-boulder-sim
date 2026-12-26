import { Vector3 } from "three"
import { Fn, cameraViewMatrix, clamp, dot, fract, length, max, positionView, renderGroup, screenCoordinate, smoothstep, uniform, vec2, vec4 } from "three/tsl"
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
