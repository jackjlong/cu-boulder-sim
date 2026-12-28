import {
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  Sphere,
  Vector3,
} from "three";
import { MeshBasicNodeMaterial } from "three/webgpu";
import {
  Fn,
  abs,
  attribute,
  cameraProjectionMatrix,
  dot,
  float,
  floor,
  fract,
  length,
  max,
  mix,
  mod,
  modelViewMatrix,
  positionGeometry,
  pow,
  sin,
  smoothstep,
  varying,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { breezeTime } from "./breeze.ts";
import { UNLIT, daylight } from "./surfaces/index.ts";

// OSM way 264683980, just north of the UMC. Rectify the small survey
// skew so the copings, shallow tile bed and walking boundary line up.
export const basin = { x: -71.16, z: 154.74, w: 16.14, d: 13.42 };
export const basinRing = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
].map(([a, b]) => [basin.x + (a * basin.w) / 2, basin.z + (b * basin.d) / 2]);

// Both short-lived droplets and the concentric ripples use the scene clock,
// so stills and reduced-motion visits keep a stationary fountain.
export function fountainWater(group: Group, y: number) {
  const time = breezeTime;
  const water = new MeshBasicNodeMaterial();
  water.colorNode = Fn(() => {
    const p = positionGeometry.xy;
    const tile = p.mul(1.6);
    const inTile = abs(fract(tile).sub(0.5));
    const joint = smoothstep(0.435, 0.498, max(inTile.x, inTile.y));
    const salt = fract(sin(dot(floor(tile), vec2(18.1, 47.3))).mul(183.3));
    const d = length(abs(p).sub(vec2(2.4, 1.9))).toVar();
    const waves = sin(d.mul(19).sub(time.mul(7)).add(sin(p.y.mul(12).add(time)).mul(0.65))).div(d.add(1)).toVar();
    const glare = sin(p.y.mul(8).add(p.x.mul(4)).add(waves.mul(6)).add(time.mul(2))).toVar();
    const bed = mix(vec3(0.25, 0.13, 0.068), vec3(0.42, 0.255, 0.12), salt).mul(joint.mul(-0.2).add(1));
    const glint = pow(max(0, glare), 9);
    const lit = mix(bed, vec3(0.45, 0.66, 0.74), waves.mul(0.17).add(glint.mul(0.18)).add(0.32));
    const foam = float(1).sub(smoothstep(0.09, 0.68, d)).mul(glare.mul(0.3).add(0.7));
    return lit.add(foam.mul(0.6)).mul(UNLIT).mul(daylight);
  })();
  const surface = new Mesh(new PlaneGeometry(basin.w - 2.1, basin.d - 2.1), water);
  surface.rotation.x = -Math.PI / 2;
  surface.position.set(basin.x, y, basin.z);
  group.add(surface);

  const positions: number[] = [];
  const velocities: number[] = [];
  let seed = 517;
  const random = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296;
  for (const x of [-2.4, 2.4])
    for (const z of [-1.9, 1.9]) {
      for (let i = 0; i < 640; i++) {
        const angle = random() * Math.PI * 2,
          speed = random() ** 2 * 0.35;
        positions.push(x, random(), z);
        velocities.push(speed * Math.sin(angle), 6.05 + random() * 1.12, speed * Math.cos(angle));
      }
    }
  // WebGPU points are always one pixel, so each droplet is a small square
  // that faces the camera.
  const geo = new InstancedBufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute("start", new InstancedBufferAttribute(new Float32Array(positions), 3));
  geo.setAttribute("velocity", new InstancedBufferAttribute(new Float32Array(velocities), 3));
  geo.instanceCount = positions.length / 3;
  geo.boundingSphere = new Sphere(new Vector3(0, 1.2, 0), 4.2);
  const start = attribute<"vec3">("start", "vec3"),
    velocity = attribute<"vec3">("velocity", "vec3");
  const life = velocity.y.mul(2 / 9.81);
  const t = mod(time.add(start.y.mul(life)), life);
  const fall = vec3(0, t.mul(t).mul(4.905), 0);
  const eye = modelViewMatrix.mul(vec4(vec3(start.x, 0, start.z).add(velocity.mul(t)).sub(fall), 1));
  const away = eye.z.negate();
  // 5 cm across, and never much under a pixel.
  const droplet = positionGeometry.xy.mul(max(0.027, away.mul(0.0006)));
  const spray = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  spray.vertexNode = cameraProjectionMatrix.mul(vec4(eye.xy.add(droplet), eye.z, 1));
  spray.colorNode = vec3(0.9, 0.97, 1).mul(UNLIT).mul(daylight);
  spray.opacityNode = varying(float(1).sub(smoothstep(42, 85, away)).mul(0.36)).mul(
    float(1).sub(smoothstep(0.2, 1, length(varying(positionGeometry.xy)))),
  );
  const jets = new Mesh(geo, spray);
  jets.position.copy(surface.position);
  group.add(jets);
}
