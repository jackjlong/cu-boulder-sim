import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DoubleSide,
  CylinderGeometry,
  Vector3,
  Quaternion,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MeshBasicNodeMaterial, type NodeFrame } from "three/webgpu";
import {
  Fn,
  cameraPosition,
  clamp,
  color,
  dot,
  float,
  length,
  max,
  mix,
  positionLocal,
  positionWorld,
  pow,
  reflect,
  reflector,
  sin,
  smoothstep,
  uniform,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import { breezeTime, campusBreeze } from "./breeze.ts";
import { fixed, paintedSky, sunward } from "./atmosphere.ts";
import { palette } from "./look.ts";
import { withNodes } from "./surfaces.ts";
import { projectFinish } from "./worlds/boulder/main-campus/core/norlin.ts";
import {
  bridgeAngle,
  bridgePoint,
  bridgeWalk,
  deck,
  excludesTree,
  lakeOutline,
  lakeRings,
  lakeTerrain,
  waterLevel,
} from "./varsitySite.ts";
import type { Site } from "./site.ts";

// Planar reflections only near the lake. Ripple phase stays fixed in world
// space when rotating or switching between the two follow distances.
function water() {
  const material = new MeshBasicNodeMaterial({ fog: false });
  const lake = new Mesh(new PlaneGeometry(93, 72), material);
  lake.name = "varsity-lake";
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(-295, waterLevel, -115);
  const mirror = reflector({ target: lake, resolutionScale: 0.35, bounces: false });
  const strength = uniform(0);
  /** World to picture, for the view the mirror last drew. */
  const pictured = uniform(new Matrix4());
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
  const at = pictured.mul(vec4(positionWorld, 1));
  // Row zero of a drawn picture is its top.
  const uv = at.xy.div(at.w).mul(vec2(0.5, -0.5)).add(0.5);
  mirror.uvNode = clamp(uv.add(wave.mul(vec2(0.0035, -0.006))), 0.002, 0.998);
  material.colorNode = Fn(() => {
    const view = cameraPosition.sub(positionWorld).normalize();
    const normal = vec3(wave.x.mul(0.039), 1, wave.y.mul(0.047)).normalize().toVar();
    const ray = reflect(view.negate(), normal).toVar();
    const fresnel = pow(float(1).sub(max(0, dot(normal, view))), 3).mul(0.55).add(0.29);
    const reflected = mix(paintedSky(ray), mirror.rgb, strength);
    const pool = color(palette.water).mul(0.62).mul(a.mul(0.065).add(w.mul(0.05)).add(0.94));
    const sparkle = pow(max(0, dot(ray, fixed(sunward))), 210);
    return mix(pool, reflected, fresnel).add(vec3(2.7, 2.4, 1.9).mul(sparkle));
  })();
  const base = mirror.reflector;
  const draw = base.updateBefore.bind(base);
  // Keep the last projected view between updates. The surface still ripples
  // every frame. Skip the second render when the camera is settled.
  const previousPosition = new Vector3(),
    previousRotation = new Quaternion();
  let last = -Infinity,
    aspect = 0;
  base.updateBefore = (frame: NodeFrame) => {
    const camera = frame.camera!;
    const d = camera.position.distanceTo(lake.position);
    strength.value = Math.min(1, Math.max(0, (89 - d) / 20));
    if (d >= 89) return;
    const now = performance.now(),
      elapsed = now - last;
    const moved = camera.position.distanceToSquared(previousPosition);
    const turned = camera.quaternion.angleTo(previousRotation);
    const resized = Math.abs(aspect - camera.projectionMatrix.elements[0]) > 0.02;
    // Reproject immediately after a teleport or fast turn.
    if (
      !resized &&
      moved < 1 &&
      turned < 0.16 &&
      (elapsed < 50 || (elapsed < 480 && moved < 0.0064 && turned < 0.014))
    )
      return;
    previousPosition.copy(camera.position);
    previousRotation.copy(camera.quaternion);
    last = now;
    aspect = camera.projectionMatrix.elements[0];
    draw(frame);
    const seen = base.getVirtualCamera(camera);
    pictured.value.multiplyMatrices(seen.projectionMatrix, seen.matrixWorldInverse);
  };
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
  const sandstone = new Mesh(shell, new MeshStandardMaterial({ color: 0xb48667 }));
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

function shoreline() {
  let seed = 731;
  const random = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296;
  const stalks: number[] = [],
    colors: number[] = [];
  const rocks: BufferGeometry[] = [];
  for (let i = 0, j = lakeOutline.length - 1; i < lakeOutline.length; j = i++) {
    const [a, b] = lakeOutline[j],
      [u, v] = lakeOutline[i];
    const length = Math.hypot(u - a, v - b);
    const nx = (b - v) / length,
      nz = (u - a) / length;
    for (let t = 0; t < 1; t += (0.52 + random() * 0.62) / length) {
      const x = a + (u - a) * t,
        z = b + (v - b) * t;

      const r = 0.2 + random() * 0.49;
      const rock = new IcosahedronGeometry(1, 0)
        .scale(r, r * 0.69, r * 0.82)
        .rotateY(random() * 6)
        .translate(x, waterLevel + 0.08, z);
      const tint = new Color([0x907358, 0x725f50, 0xa0866a, 0x847265][Math.floor(random() * 4)]);
      const rgb = [];
      for (let n = 0; n < rock.getAttribute("position").count; n++) rgb.push(tint.r, tint.g, tint.b);
      rock.setAttribute("color", new Float32BufferAttribute(rgb, 3));
      rocks.push(rock);
      if (random() < 0.42) continue;
      const height = 0.39 + random() * 0.66;
      for (let k = 0; k < 43; k++) {
        const cx = x + random() * 1.5 - 0.75 - nx * 0.54,
          cz = z + random() * 1.5 - 0.75 - nz * 0.54;
        const angle = random() * Math.PI * 2;
        const dx = Math.cos(angle),
          dz = Math.sin(angle);
        const h = height * (0.5 + random() * 0.75);
        const width = 0.012 + random() * 0.026;
        const lean = 0.09 + random() * 0.26;
        stalks.push(
          cx + dx * width,
          waterLevel - 0.22,
          cz + dz * width,
          cx - dx * width,
          waterLevel - 0.22,
          cz - dz * width,
          cx + dz * lean,
          waterLevel + h,
          cz - dx * lean,
        );
        const l = 0.65 + random() * 0.65;
        colors.push(0.023, 0.05, 0.011, 0.035, 0.054, 0.01, 0.27 * l, 0.36 * l, 0.062 * l);
      }
    }
  }
  const reeds = new BufferGeometry();
  reeds.setAttribute("position", new Float32BufferAttribute(stalks, 3));
  reeds.setAttribute("color", new Float32BufferAttribute(colors, 3));
  reeds.computeVertexNormals();
  const grass = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  // Bend from the root, which stays under the water.
  const bend = campusBreeze(positionLocal.xz).mul(max(0, positionLocal.y.add(1.55))).mul(0.1);
  withNodes(grass, { positionNode: positionLocal.add(vec3(bend.x, 0, bend.y)) });
  const bed = new Mesh(mergeGeometries(rocks), new MeshLambertMaterial({ vertexColors: true }));
  const sedges = new Mesh(reeds, grass);
  bed.receiveShadow = sedges.receiveShadow = true;
  bed.castShadow = true;
  return [bed, sedges];
}

export function createVarsity(base: (x: number, z: number) => number) {
  const group = new Group();
  const crossing = bridge();
  group.add(crossing.group, water(), ...shoreline());
  return {
    group,
    finish: crossing.finish,
    terrain: lakeTerrain(base),
  };
}

export const varsitySite: Site = {
  name: "Varsity Lake",
  grade: lakeTerrain,
  walk: bridgeWalk,
  low: lakeRings,
  clear: [excludesTree, [-312, -298, -104, -86], [-291, -278, -156, -137]],
  // Thin the invented trees on the banks, keeping about one in three.
  clearPlanted: [(x, z) => x > -350 && x < -247 && z > -167 && z < -78 && Math.round(z * 100) % 3 !== 0],
  props: (ground) => ({ ...createVarsity(ground), cull: "none" }),
};
