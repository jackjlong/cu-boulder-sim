import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Shape,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MeshBasicNodeMaterial } from "three/webgpu";
import {
  Fn,
  attribute,
  cameraPosition,
  clamp,
  color,
  dot,
  float,
  length,
  max,
  mix,
  positionWorld,
  pow,
  reflect,
  sin,
  smoothstep,
  texture,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { breezeTime } from "./breeze.ts";
import { mallards } from "./mallards.ts";
import { mirrorStrength, mirrorTarget, mirrorView } from "./mirror.ts";
import { UNLIT, daylight, openSky, sandstone as sandstoneFinish, sunDirection, sunColour } from "./surfaces/index.ts";
import { projectFinish } from "./worlds/boulder/main-campus/core/norlin.ts";
import {
  bridgeAngle,
  bridgePoint,
  deck,
  excludesTree,
  lakeRings,
  lakeTerrain,
  lakeWalk,
  waterLevel,
} from "./varsitySite.ts";
import { createShore, waterSheet } from "./varsityShore.ts";
import type { Site } from "./site.ts";

// Planar reflections only near the lake. Ripple phase stays fixed in world
// space when rotating or switching between the two follow distances.
function water(ground: (x: number, z: number) => number) {
  const material = new MeshBasicNodeMaterial({ fog: false });
  // The mirror measures its reach from this place.
  const centre = { x: -295, z: -115 };
  const lake = new Mesh(waterSheet(ground, centre), material);
  lake.name = "varsity-lake";
  lake.position.set(centre.x, waterLevel, centre.z);
  const p = positionWorld.xz,
    t = breezeTime;
  const w = sin(dot(p, vec2(2.9, 4.7)).add(t.mul(1.6)));
  const a = sin(dot(p, vec2(12.7, -5.7)).add(t.mul(2.7)).add(w.mul(1.2)));
  const b = sin(dot(p, vec2(6.3, 21.5)).sub(t.mul(3.8)).add(w.mul(1.7)));
  const c = sin(dot(p, vec2(24.4, 19.4)).add(t.mul(4.23)).add(a));
  // Suppress high-frequency shimmer where the projected ripples
  // become sub-pixel. Distant trees and arches stay legible.
  const detail = float(1).sub(smoothstep(7, 39, length(cameraPosition.sub(positionWorld))));
  const wave = vec2(a.add(w.mul(0.57)), b.add(c.mul(0.62)).add(w.mul(0.5))).mul(detail.mul(0.8).add(0.2));
  const at = mirrorView.mul(vec4(positionWorld, 1));
  // Row zero of a drawn picture is its top.
  const uv = at.xy.div(at.w).mul(vec2(0.5, -0.5)).add(0.5);
  const mirror = texture(mirrorTarget.texture, clamp(uv.add(wave.mul(vec2(0.0024, -0.0044))), 0.002, 0.998));
  material.colorNode = Fn(() => {
    const view = cameraPosition.sub(positionWorld).normalize();
    const normal = vec3(wave.x.mul(0.029), 1, wave.y.mul(0.035)).normalize().toVar();
    const ray = reflect(view.negate(), normal).toVar();
    const fresnel = pow(float(1).sub(max(0, dot(normal, view))), 3).mul(0.7).add(0.16);
    const reflected = mix(openSky(ray), mirror.rgb, mirrorStrength);
    // Photographs show still, dark olive water that turns to brown silt in the shallows.
    const shallow = smoothstep(0.62, 0.08, attribute<"float">("lakeDepth", "float"));
    const pool = mix(color(0x47512f), color(0x7d6d4b), shallow.mul(0.75)).mul(0.62 * UNLIT).mul(a.mul(0.065).add(w.mul(0.05)).add(0.94)).mul(daylight);
    const sparkle = pow(max(0, dot(ray, sunDirection)), 210);
    return mix(pool, reflected, fresnel).add(sunColour.mul(vec3(2.7, 2.54, 2.2)).mul(sparkle));
  })();
  return lake;
}

function bridge() {
  const group = new Group();
  group.name = "varsity-bridge";
  const center = bridgePoint(0, 0);
  group.position.set(center.x, deck(0), center.z);
  group.rotation.y = -bridgeAngle;
  const grade = new Matrix4().makeShear(deck(1) - deck(0), 0, 0, 0, 0, 0);
  const stones: BufferGeometry[] = [],
    accents: BufferGeometry[] = [];
  function tint(g: BufferGeometry, hex: number) {
    const color = new Color(hex);
    const colors = [];
    for (let i = 0; i < g.getAttribute("position").count; i++) colors.push(color.r, color.g, color.b);
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    accents.push(g);
  }
  function block(x: number, y: number, z: number, w: number, h: number, d: number, color?: number) {
    const stone = new BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z);
    if (color !== undefined) tint(stone, color);
    else stones.push(stone);
  }
  // CU's Scenic Photo Opportunities shoreline view shows uninterrupted
  // coping above a narrow pier, with radial stones meeting at the spring.
  const radius = 4.81,
    rise = 1.64,
    spring = -2.16;
  const arch = new Shape();
  arch.moveTo(-14, -0.09);
  arch.lineTo(-14, -3.8);
  for (const mid of [-5.2, 5.2]) {
    arch.lineTo(mid - radius, -3.8);
    arch.lineTo(mid - radius, spring);
    arch.absellipse(mid, spring, radius, rise, Math.PI, 0, true, 0);
    arch.lineTo(mid + radius, -3.8);
    for (let i = 0; i < 33; i++) {
      const a = (Math.PI * (i + 0.5)) / 33;
      const da = (Math.PI * 0.482) / 33;
      const edge = new Shape();
      edge.moveTo(mid + radius * Math.cos(a - da), spring + rise * Math.sin(a - da));
      for (const [angle, offset] of [
        [a + da, 0],
        [a + da, 0.34],
        [a - da, 0.34],
      ]) {
        edge.lineTo(mid + (radius + offset) * Math.cos(angle), spring + (rise + offset) * Math.sin(angle));
      }
      const trim = new ExtrudeGeometry(edge, { depth: 3.9, bevelEnabled: false }).translate(0, 0, -1.95);
      tint(trim, [0xbd937d, 0xa67664, 0xbb8c74, 0xc8a48f][i % 4]);
    }
  }
  arch.lineTo(14, -3.8);
  arch.lineTo(14, -0.09);
  arch.closePath();
  stones.push(new ExtrudeGeometry(arch, { depth: 3.78, bevelEnabled: false }).translate(0, 0, -1.89));
  block(0, -0.115, 0, 28.6, 0.2, 3.86, 0x756a5a);
  for (let i = -10; i <= 10; i++) {
    block(i * 1.36, -0.024, 0, 1.35, 0.048, 3.84, i % 2 ? 0xbcb3a3 : 0xc1b7a4);
  }
  for (const side of [-1, 1]) {
    const z = side * 1.65;
    // Curbed edge and dark bronze grip with short return brackets.
    block(0, 0.065, 1.435 * side, 27.4, 0.13, 0.16, 0xa3876f);
    const grip = new CylinderGeometry(0.033, 0.033, 26.9, 10)
      .toNonIndexed()
      .rotateZ(Math.PI / 2)
      .translate(0, 0.755, 1.305 * side);
    tint(grip, 0x44382c);
    for (let i = -8; i <= 8; i++) {
      block(i * 1.67, 0.706, 1.305 * side, 0.042, 0.094, 0.042, 0x44382c);
      block(i * 1.67, 0.66, 1.37 * side, 0.046, 0.046, 0.17, 0x594534);
      block(i * 1.67, 0.66, 1.43 * side, 0.09, 0.125, 0.025, 0x423629);
    }
    block(0, 0.435, z, 27.6, 0.89, 0.46);
    // Fine joints between the weathered coping stones. Keep the inside
    // face on the same 1.42 m line used for foot and shoulder clearance.
    for (let i = -15; i < 15; i++) {
      block((i + 0.5) * 0.92, 0.947, z, 0.911, 0.134, 0.49, i % 3 ? 0x967461 : 0xab856c);
    }
    for (const x of [-13.65, 13.65]) block(x, 0.37, z, 0.71, 0.77, 0.48);
  }
  // The banner lamp sits behind the inside edge of the west parapet.
  const lamp = -11.9;
  tint(new CylinderGeometry(0.055, 0.087, 4.01, 10).toNonIndexed().translate(lamp, 2.98, 1.64), 0x302e2b);
  tint(new CylinderGeometry(0.38, 0.29, 0.12, 16).toNonIndexed().translate(lamp, 5, 1.64), 0x302e2b);
  tint(new CylinderGeometry(0.27, 0.19, 0.08, 16).toNonIndexed().translate(lamp, 4.91, 1.64), 0xe6dbc0);
  for (const y of [3.06, 4.52]) block(lamp - 0.4, y, 1.64, 0.91, 0.034, 0.034, 0x302e2b);
  block(lamp - 0.44, 3.79, 1.64, 0.65, 1.44, 0.025, 0xd9bb79);
  const shell = mergeGeometries(stones).applyMatrix4(grade);
  projectFinish(shell, "sandstone");
  const sandstone = new Mesh<BufferGeometry, MeshStandardMaterial>(shell, sandstoneFinish());
  const trim = new Mesh(
    mergeGeometries(accents).applyMatrix4(grade),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
  );
  sandstone.castShadow = sandstone.receiveShadow = trim.castShadow = trim.receiveShadow = true;
  group.add(sandstone, trim);
  function finish(buildings: Group) {
    const wall = buildings.getObjectByName("sandstone-walls") as Mesh<BufferGeometry, MeshStandardMaterial>;
    if (wall) sandstone.material = wall.material;
  }
  return { group, finish };
}

export function createVarsity(base: (x: number, z: number) => number) {
  const group = new Group();
  const crossing = bridge();
  const ducks = mallards();
  group.add(crossing.group, water(base), createShore(base), ducks.group);
  return {
    group,
    animate: ducks.animate,
    finish: crossing.finish,
    terrain: lakeTerrain(base),
  };
}

export const varsitySite: Site = {
  name: "Varsity Lake",
  grade: lakeTerrain,
  walk: lakeWalk,
  low: lakeRings,
  clear: [excludesTree, [-312, -298, -104, -86], [-291, -278, -156, -137]],
  // Thin the invented trees on the banks, keeping about one in three.
  clearPlanted: [(x, z) => x > -350 && x < -247 && z > -167 && z < -78 && Math.round(z * 100) % 3 !== 0],
  props: (ground) => ({ ...createVarsity(ground), cull: "none" }),
};
