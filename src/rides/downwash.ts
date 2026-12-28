import { Color, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshStandardNodeMaterial, PlaneGeometry, Quaternion, Vector3, type Camera, type Node } from "three/webgpu";
import { attribute, cameraViewMatrix, smoothstep, uv, vec4 } from "three/tsl";

// What a jetpack blows off the ground: soft dust, grass clippings and a few leaves, thrown outward along the ground. One
// of these serves every jetpack in sight. Nothing is drawn while nothing flies.

interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  floor: number;
  age: number;
  life: number;
  size: number;
  turn: number;
  spin: number;
}
const DUST = 110,
  CLIPPINGS = 380;
const colors = {
  dust: [0xb9ad97, 0xa89c86, 0xc7bda9],
  soil: [0x9c9274, 0x8a8365],
  grass: [0x55702c, 0x6b8436, 0x43591f, 0x8a8a45],
  leaves: [0xc98a2b, 0xb5622a, 0xd1a640, 0x8a5a2c],
};
const any = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

function pool(name: string, count: number, soft: boolean) {
  // A clipping is a pointed leaf with a fold along the middle.
  const geometry = new PlaneGeometry(1, soft ? 1 : 0.3, soft ? 1 : 4, soft ? 1 : 2);
  if (!soft) {
    const p = geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i) * (1 - (2 * p.getX(i)) ** 2), Math.abs(p.getY(i)) * 0.7 + p.getX(i) ** 2 * 0.5);
  }
  const fades = new InstancedBufferAttribute(new Float32Array(count), 1).setUsage(DynamicDrawUsage);
  geometry.setAttribute("fade", fades);
  const material = new MeshStandardNodeMaterial({ name, roughness: 1, side: DoubleSide, transparent: soft, depthWrite: !soft });
  // Lit from above like the ground it came from.
  material.normalNode = cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz.normalize();
  if (soft) {
    const off = uv().sub(0.5).length().mul(2);
    material.opacityNode = smoothstep(1, 0.05, off).pow(1.6).mul(attribute<"float">("fade", "float") as Node<"float">) as never;
  }
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.setColorAt(0, new Color(0xffffff));
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  // One speck of no size, so that the shader is ready before the first takeoff.
  mesh.setMatrixAt(0, new Matrix4().makeScale(0, 0, 0));
  mesh.count = 1;
  if (soft) mesh.renderOrder = 3;
  return { mesh, fades, bits: [] as (Bit & { tint: number })[], count };
}

export function createDownwash() {
  const dust = pool("jet-dust", DUST, true),
    clippings = pool("jet-clippings", CLIPPINGS, false);
  const group = new Group();
  group.name = "downwash";
  group.add(dust.mesh, clippings.mesh);
  let owed = 0;
  const at = new Matrix4(),
    place = new Vector3(),
    size = new Vector3(),
    face = new Quaternion(),
    tint = new Color(),
    tumble = new Vector3();

  function throwOne(x: number, floor: number, z: number, force: number, lawn: boolean) {
    const a = Math.random() * Math.PI * 2,
      from = 0.15 + Math.random() * 0.45,
      soft = Math.random() < (lawn ? 0.2 : 0.7);
    const to = soft ? dust : clippings;
    if (to.bits.length >= to.count) return;
    const pace = (soft ? 3 + Math.random() * 3.5 : 3.5 + Math.random() * 6) * (0.45 + 0.55 * force);
    to.bits.push({
      x: x + Math.cos(a) * from,
      z: z + Math.sin(a) * from,
      y: floor + (soft ? 0.1 : 0.03),
      vx: Math.cos(a) * pace,
      vz: Math.sin(a) * pace,
      vy: soft ? Math.random() * 0.25 : (0.5 + Math.random() * 2.6) * force,
      floor,
      age: 0,
      life: soft ? 0.7 + Math.random() * 0.8 : 0.6 + Math.random() * 0.9,
      size: soft ? 0.28 + Math.random() * 0.25 : 0.035 + Math.random() * 0.045,
      turn: Math.random() * 6.3,
      spin: (Math.random() - 0.5) * (soft ? 1.4 : 26),
      tint: soft ? any(lawn ? colors.soil : colors.dust) : any(Math.random() < (lawn ? 0.16 : 0.6) ? colors.leaves : colors.grass),
    });
    const bit = to.bits[to.bits.length - 1];
    if (colors.leaves.includes(bit.tint)) bit.size *= 1.15;
  }

  return {
    group,
    /** Blow on the ground at a place for a moment. `force` is 0 to 1: the thrust, less with height. */
    blow(dt: number, x: number, floor: number, z: number, force: number, lawn: boolean) {
      if (force < 0.05) return;
      owed = Math.min(40, owed + dt * 420 * force);
      for (; owed >= 1; owed--) throwOne(x, floor, z, force, lawn);
    },
    /** Once a frame, after the camera is placed. */
    update(dt: number, camera: Camera) {
      for (const { mesh, fades, bits } of [dust, clippings]) {
        const soft = mesh === dust.mesh;
        for (let i = bits.length - 1; i >= 0; i--) if ((bits[i].age += dt) >= bits[i].life) bits[i] = bits[bits.length - 1], bits.pop();
        mesh.count = bits.length;
        mesh.visible = bits.length > 0;
        if (!bits.length) continue;
        const slow = Math.exp(-(soft ? 2.4 : 1.9) * dt);
        bits.forEach((b, i) => {
          b.vx *= slow;
          b.vz *= slow;
          b.vy = soft ? b.vy * slow : b.vy - 6.5 * dt;
          b.x += b.vx * dt;
          b.y = Math.max(b.floor + 0.012, b.y + b.vy * dt);
          b.z += b.vz * dt;
          const t = b.age / b.life;
          if (soft || b.y > b.floor + 0.02) b.turn += b.spin * dt;
          face.copy(camera.quaternion);
          if (!soft) face.setFromAxisAngle(tumble.set(Math.sin(i * 2.1), Math.cos(i * 1.3), Math.sin(i * 0.7)).normalize(), b.turn);
          const wide = soft ? b.size * (1 + 2.6 * Math.sqrt(t)) : b.size * Math.min(1, (1 - t) * 5);
          mesh.setMatrixAt(i, at.compose(place.set(b.x, b.y + (soft ? wide * 0.12 : 0), b.z), face, soft ? size.set(wide, wide * 0.42, 1) : size.setScalar(wide)));
          mesh.setColorAt(i, tint.setHex(b.tint));
          // Thin where it would drift over the lens.
          const near = Math.min(1, Math.max(0, camera.position.distanceTo(place) - 0.7) / 1.6);
          fades.array[i] = 0.4 * near * Math.min(1, t * 9) * (1 - t) ** 1.5;
        });
        mesh.instanceMatrix.needsUpdate = fades.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
    },
  };
}
