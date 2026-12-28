import {
  cameraWorldMatrix, diffuseColor, dot, faceDirection, float, luminance, mix, mx_noise_float,
  normalView, positionLocal, positionViewDirection, reflect, smoothstep, uniform, vec3,
} from "three/tsl";
import { PhysicalLightingModel, type MeshBasicMaterial, type MeshPhysicalMaterial, type MeshStandardMaterial, type Node, type NodeBuilder } from "three/webgpu";
import type { F, V3 } from "../surfaces/frame.ts";
import { fillStrength } from "../surfaces/light.ts";
import { daylight, night, skyGain } from "../surfaces/sky.ts";

// Lacquer and window glass for the M3. Both mirror the fill light the scene already carries, so they follow the hour and
// lose the sky under a roof without a lookup of their own.

type Direct = Parameters<PhysicalLightingModel["direct"]>[0] & { lightColor: V3 };
type Lit = { radiance: V3; reflectedLight: { indirectSpecular: V3 } };

/** The fill light as a mirror shows it: the sky as bright as the backdrop, dark trees along the horizon, then the ground. */
function mirrored(fill: V3) {
  const way = reflect(positionViewDirection.negate(), normalView).transformDirection(cameraWorldMatrix).toVar() as unknown as V3;
  const plain = fill.div(fillStrength).toVar();
  const sky = plain.mul(skyGain).toVar();
  // Glare near the sun is held back as `openSky` does it.
  const held = sky.div(luminance(sky).mul(0.42).add(0.89));
  const around = way.xz.div(way.xz.length().max(1e-4));
  const top = mx_noise_float(vec3(around.mul(4), 1.5)).mul(0.09).add(0.15).toVar();
  const trees = smoothstep(top.add(0.03), top.sub(0.03), way.y).mul(smoothstep(-0.04, 0.02, way.y));
  const open = mix(plain, held, smoothstep(-0.02, 0.05, way.y));
  return mix(open, vec3(0.055, 0.062, 0.035).mul(daylight), trees) as unknown as V3;
}

class LacquerLighting extends PhysicalLightingModel {
  constructor() {
    super(true);
  }
  indirectSpecular(builder: NodeBuilder) {
    const coat = this.clearcoatRadiance as unknown as V3;
    coat.assign(mirrored(coat));
    super.indirectSpecular(builder);
  }
}

/** 1 on the outer face of a pane and 0 on the inner one, which only sees the dark cabin. */
const outer = faceDirection.max(0);
/** Share of light a pane mirrors. Its two faces return 8 percent straight on and nearly all of it at a glance. */
const bounce = () => float(1).sub(dot(normalView, positionViewDirection).clamp(0, 1)).pow(5).mul(0.915).add(0.085) as unknown as F;
/** Share the pane covers. Light on the cabin has crossed the near pane twice, so that one counts darker than the far one. */
function cover() {
  const facing = dot(normalView, positionViewDirection).clamp(0, 1);
  // A slanting ray has more tinted glass to cross. Glass bends it, so the way never grows by more than a third.
  const inside = facing.mul(facing).oneMinus().div(1.52 ** 2).oneMinus().sqrt();
  // The smoked lamp covers behind the trunk share the glass batch but
  // transmit more light than the tinted windows.
  const tint = positionLocal.z.greaterThan(2).select(float(0.85), mix(float(0.74), float(0.5), outer));
  const through = tint.pow(inside.reciprocal());
  return through.mul(bounce().oneMinus()).oneMinus();
}

class PaneLighting extends PhysicalLightingModel {
  direct(input: Direct, builder: NodeBuilder) {
    super.direct({ ...input, lightColor: input.lightColor.mul(outer) } as never, builder);
  }
  indirectSpecular(builder: NodeBuilder) {
    const { radiance, reflectedLight } = (builder as unknown as { context: Lit }).context;
    // Blending scales this by the cover. A reflection lies on top of the glass, so undo that.
    const share = bounce().mul(outer).div((diffuseColor as unknown as Node<"vec4">).a.max(0.05));
    reflectedLight.indirectSpecular.addAssign(mirrored(radiance).mul(share));
  }
}

/** Baby blue under clear lacquer. The model's blue is a full 1, more than any paint returns, and burns out in the sun. */
export function lacquer(paint: MeshPhysicalMaterial) {
  paint.color.setRGB(0.92, 0.7, 0.74);
  paint.metalness = 0;
  // Pigment in resin barely shines by itself. The coat above it does.
  paint.roughness = 0.45;
  paint.specularIntensity = 0.35;
  paint.clearcoat = 1;
  paint.clearcoatRoughness = 0.06;
  return Object.assign(paint, { setupLightingModel: () => new LacquerLighting() });
}

/** Solar-control glass: clear and dark, with the sky on top. */
export function pane(glass: MeshStandardMaterial) {
  glass.vertexColors = true;
  // A trace of the model's slate blue, for the tint itself.
  glass.color.setScalar(0.05);
  glass.metalness = 0;
  glass.opacity = 1;
  return Object.assign(glass, { opacityNode: cover(), setupLightingModel: () => new PaneLighting() });
}

/** The strip over the rear window comes on only with the brakes. The two
 * running lights stay on behind their lenses, including when the sun sets. */
export function rearLamps(material: MeshBasicMaterial) {
  const braking = uniform(0);
  const running = positionLocal.y.greaterThan(1).select(float(0.025), mix(0.38, 0.65, night));
  Object.assign(material, { colorNode: vec3(mix(running, float(2.6), braking)) });
  return (on: boolean) => { braking.value = on ? 1 : 0; };
}
