import { AdditiveBlending, CircleGeometry, DoubleSide, Group, LatheGeometry, Matrix4, Mesh, MeshBasicNodeMaterial, Object3D, Quaternion, Vector2, Vector3, type Node } from "three/webgpu";
import { cameraPosition, float, mix, normalView, positionViewDirection, positionWorld, sin, smoothstep, time, userData, uv, vec3 } from "three/tsl";
import { bone, newPlaced, place, rest, type Pose } from "../people/skeleton.ts";
import { createShapes, meshes, span, type XYZ } from "./shapes.ts";

// The jetpack: two pods with a bell nozzle each on a padded back plate, worn like a rucksack. Everything is placed on the
// body at rest, so -Z is ahead and the ground is at zero. `onBack` then carries it with the chest.

type F = Node<"float">;
const white = 0xe4e1d8,
  gold = 0xcfa23c,
  dark = 0x1d1f22,
  steel = 0x8d9296,
  webbing = 0x232528;
/** Middle of a pod, and the joint its nozzle swings on. */
const pod = { x: 0.098, z: 0.268, r: 0.074 };
const joint: XYZ = [pod.x, 1.075, pod.z];
/** Length of the exhaust at full power, from the mouth of the nozzle. */
const mouth = 0.115,
  plume = 0.95;

/** A turned solid around an upright axis, from [radius, height] pairs. */
const turned = (profile: [number, number][], sides = 28) => new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), sides);

/** Webbing that lies on the body along a line of points. `inward` gives the axis of the body it lies round. */
function strap(s: ReturnType<typeof createShapes>, tint: number, line: XYZ[], wide: number, thick: number, axis: (p: Vector3) => Vector3) {
  const points = line.map((p) => new Vector3(...p));
  const edge: [number, number][] = [[-1, -1], [-1, 0.4], [-0.8, 1], [0.8, 1], [1, 0.4], [1, -1], [-1, -1]];
  const rows = points.map((p, i) => {
    const along = points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
    const out = p.clone().sub(axis(p));
    out.addScaledVector(along, -out.dot(along)).normalize();
    const across = along.clone().cross(out);
    return edge.map(([u, v]) => p.clone().addScaledVector(across, (u * wide) / 2).addScaledVector(out, (v * thick) / 2).toArray() as XYZ);
  });
  s.skin(edge.map((_, i) => i), rows.map((_, i) => i), (u, v) => rows[v][u], () => ["plain", tint]);
}
/** More points along the same curve. */
function smooth(line: XYZ[], each = 4): XYZ[] {
  const out: XYZ[] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b, c, d] = [line[Math.max(0, i - 1)], line[i], line[i + 1], line[Math.min(line.length - 1, i + 2)]];
    for (let k = 0; k < each; k++) {
      const t = k / each;
      out.push([0, 1, 2].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)) as unknown as XYZ);
    }
  }
  out.push(line[line.length - 1]);
  return out;
}

function body() {
  const s = createShapes();
  // Back plate with two pads against the shirt
  s.box("plain", 0x2b2d30, [0, 1.245, 0.18], [0.25, 0.37, 0.034], 0.016);
  for (const y of [1.36, 1.15]) s.box("plain", 0x17181a, [0, y, 0.158], [0.21, 0.13, 0.03], 0.014);
  // The spine between the pods: a housing with an intake, a lamp and two clamps
  s.box("shell", dark, [0, 1.25, 0.232], [0.088, 0.35, 0.085], 0.022);
  s.box("shell", white, [0, 1.35, 0.268], [0.07, 0.12, 0.05], 0.018);
  for (let i = 0; i < 6; i++) s.box("plain", 0x0b0c0d, [0, 1.27 - i * 0.017, 0.275], [0.056, 0.008, 0.006], 0.001);
  s.box("lamp", 0x7fe0c4, [0, 1.375, 0.294], [0.03, 0.006, 0.003], 0.001);
  for (const y of [1.155, 1.335]) s.box("metal", steel, [0, y, pod.z], [0.15, 0.022, 0.05], 0.005);
  for (const side of [-1, 1]) {
    const at: XYZ = [side * pod.x, 0, pod.z];
    const { r } = pod;
    // Shell: a rounded cap, a straight barrel and a tapered foot
    const cap = span(0, 1, 0.125).map((t): [number, number] => [Math.max(0.0001, r * Math.sin((t * Math.PI) / 2)), 1.365 + 0.068 * Math.cos((t * Math.PI) / 2)]);
    s.add("paint", turned([...cap].reverse().concat([])), white, at);
    s.add("paint", turned([[r, 1.17], [r, 1.365]]), white, at);
    s.add("shell", turned([[0.047, 1.092], [0.064, 1.112], [r - 0.001, 1.14], [r, 1.17]]), dark, at);
    s.add("metal", turned([[0, 1.09], [0.047, 1.092]]), 0x55595d, at);
    // Two gold bands and a seam
    for (const [y, h] of [[1.338, 0.016], [1.312, 0.005]] as const) s.add("shell", turned([[r, y - h / 2 - 0.001], [r + 0.0016, y - h / 2], [r + 0.0016, y + h / 2], [r, y + h / 2 + 0.001]]), gold, at);
    s.add("plain", turned([[r + 0.0004, 1.169], [r + 0.0004, 1.173]]), 0x0d0e0f, at);
    // Air intake: a dark mouth under a lip at the front top of the pod
    s.box("shell", dark, [side * (pod.x + 0.052), 1.24, pod.z + 0.052], [0.03, 0.1, 0.03], 0.012, [0, side * 0.78, 0]);
    // Feed line from the spine to the foot of the pod
    s.pipe("metal", steel, [[side * 0.03, 1.09, 0.25], [side * 0.036, 1.06, 0.262], [side * 0.055, 1.055, 0.268], [side * 0.075, 1.085, 0.268]], 0.0065, 14, 8);
    // Short braces to the plate
    for (const y of [1.17, 1.33]) s.bar("metal", steel, [side * 0.09, y, 0.185], [side * pod.x, y, 0.215], 0.011, 0.011, 8);

    // Shoulder strap: over the shoulder, down the chest, round under the arm and back to the plate
    const k = side;
    const over = smooth([[k * 0.082, 1.395, 0.172], [k * 0.09, 1.446, 0.122], [k * 0.098, 1.471, 0.062], [k * 0.105, 1.462, 0.0], [k * 0.111, 1.43, -0.05], [k * 0.113, 1.38, -0.095], [k * 0.112, 1.31, -0.13], [k * 0.112, 1.22, -0.134]]);
    const under = smooth([[k * 0.112, 1.235, -0.136], [k * 0.128, 1.165, -0.118], [k * 0.156, 1.115, -0.074], [k * 0.177, 1.09, -0.01], [k * 0.172, 1.085, 0.07], [k * 0.13, 1.09, 0.165]]);
    const axis = (p: Vector3) => new Vector3(k * 0.06, Math.min(p.y, 1.33), 0.015);
    strap(s, webbing, over, 0.052, 0.015, axis);
    strap(s, 0x3a3d41, over.slice(6, -3), 0.022, 0.019, axis);
    strap(s, webbing, under, 0.028, 0.008, axis);
    s.box("metal", steel, [k * 0.112, 1.228, -0.143], [0.04, 0.026, 0.007], 0.003, [-0.05, 0, 0]);
  }
  // Chest strap with a buckle, and a belt
  strap(s, webbing, smooth([[-0.112, 1.315, -0.139], [-0.06, 1.314, -0.146], [0, 1.314, -0.148], [0.06, 1.314, -0.146], [0.112, 1.315, -0.139]]), 0.024, 0.006, (p) => new Vector3(p.x * 0.4, p.y, 0.05));
  s.box("shell", dark, [0, 1.314, -0.153], [0.046, 0.034, 0.012], 0.005);
  s.box("shell", gold, [0, 1.314, -0.1595], [0.016, 0.016, 0.003], 0.001);
  return s.build();
}

/** One nozzle, hanging from its joint at zero. */
function nozzle() {
  const s = createShapes();
  s.add("metal", turned([[0.03, 0.012], [0.04, -0.004], [0.04, -0.022], [0.031, -0.032]]), 0x3b3e42, undefined);
  // The bell, straw and blue near the mouth where the heat has colored it
  s.add("metal", turned([[0.057, -mouth], [0.053, -0.092], [0.047, -0.07]].map(([r, y]) => [r, y]) as [number, number][], 32), 0x6d6a78);
  s.add("metal", turned([[0.047, -0.07], [0.038, -0.046], [0.031, -0.032]], 32), 0x9a8463);
  s.add("metal", turned([[0.0, -0.05], [0.03, -0.05], [0.044, -0.075], [0.0545, -mouth], [0.057, -mouth]].reverse() as [number, number][], 32), 0x2a2523);
  for (const a of [0.8, 2.4, 4, 5.5]) s.bar("metal", steel, [Math.cos(a) * 0.037, 0.0, Math.sin(a) * 0.037], [Math.cos(a) * 0.045, -0.062, Math.sin(a) * 0.045], 0.0036, 0.003, 6);
  return s.build();
}

/** How strong a flame burns, set for each mesh. */
const power = userData("power", "float") as unknown as F;

function exhaust() {
  const along = float(1).sub(uv().y).toVar() as unknown as F;
  // Seen edge on, a flame is thin. That gives it a soft outline.
  const body = normalView.dot(positionViewDirection).abs().pow(1.5) as unknown as F;
  const material = new MeshBasicNodeMaterial({ name: "exhaust", transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, fog: false });
  const heart = smoothstep(0.42, 0.0, along);
  // Faint rings of brighter gas, as in the exhaust of a real engine
  const rings = sin(along.mul(30).sub(time.mul(9))).mul(0.22).mul(heart).add(1);
  material.colorNode = mix(mix(vec3(1.5, 0.42, 0.08), vec3(1.9, 0.95, 0.36), smoothstep(0.75, 0.2, along)), vec3(1.3, 1.75, 2.9), heart.pow(1.6)).mul(rings) as never;
  material.opacityNode = body.mul(float(1).sub(along).pow(2)).mul(power.mul(0.75).add(0.2)) as never;
  return material;
}
function heat() {
  const material = new MeshBasicNodeMaterial({ name: "nozzle-heat", transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false });
  const off = uv().sub(0.5).length().mul(2);
  material.colorNode = mix(vec3(1.6, 1.9, 2.6), vec3(2.2, 0.8, 0.2), smoothstep(0.1, 0.8, off)) as never;
  material.opacityNode = smoothstep(1, 0.75, off).mul(power) as never;
  return material;
}
/** Warm light on the ground below. */
function pool() {
  const material = new MeshBasicNodeMaterial({ name: "exhaust-light", transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const off = uv().sub(0.5).length().mul(2);
  const far = positionWorld.distance(cameraPosition);
  material.colorNode = vec3(1, 0.56, 0.22) as never;
  material.opacityNode = smoothstep(1, 0, off).pow(1.8).mul(power).mul(smoothstep(90, 40, far)) as never;
  return material;
}

export type JetpackLook = {
  /** 0 off to 1. */
  thrust: number;
  /** Seconds, for the flicker. Leave it still for reduced motion. */
  t: number;
  /** Swing of the nozzles: back above 0, and to the right above 0. */
  back?: number;
  right?: number;
};

/** Every jetpack shares its shapes and paints. */
export function createJetpackModel() {
  const parts = body(),
    bell = nozzle();
  const flame = new LatheGeometry([[0.004, -1], [0.02, -0.82], [0.036, -0.6], [0.047, -0.35], [0.052, -0.14], [0.05, 0]].map(([r, y]) => new Vector2(r, y)), 20, 0);
  // Lathes run along `v` from the first point, the tail, to the mouth.
  const disc = new CircleGeometry(0.05, 20).rotateX(Math.PI / 2),
    round = new CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const paint = { exhaust: exhaust(), heat: heat(), pool: pool() };
  const up = new Vector3(0, 1, 0),
    normal = new Vector3();
  return {
    create() {
      const group = new Group();
      group.name = "jetpack";
      group.add(meshes(parts));
      const jets = [-1, 1].map((side) => {
        const arm = new Group();
        arm.position.set(side * joint[0], joint[1], joint[2]);
        arm.rotation.order = "ZXY";
        arm.add(meshes(bell));
        const fire = new Mesh(flame, paint.exhaust),
          glow = new Mesh(disc, paint.heat);
        fire.position.y = -mouth + 0.012;
        glow.position.y = -0.085;
        fire.renderOrder = 5;
        glow.renderOrder = 4;
        for (const mesh of [fire, glow]) {
          mesh.castShadow = false;
          mesh.userData.power = 0;
          arm.add(mesh);
        }
        group.add(arm);
        return { side, arm, fire, glow };
      });
      const light = new Mesh(round, paint.pool);
      light.name = "exhaust-light";
      light.userData.power = 0;
      light.visible = false;
      return {
        group,
        /** Add this to the scene beside `group`. `shine` lays it on the ground. */
        light: light as Object3D,
        set({ thrust, t, back = 0, right = 0 }: JetpackLook) {
          const burns = thrust > 0.02;
          for (const { side, arm, fire, glow } of jets) {
            // The mouths point a little out and back, clear of the legs.
            arm.rotation.set(-0.15 - back, 0, side * 0.1 + right);
            fire.visible = glow.visible = burns;
            if (!burns) continue;
            const flicker = 1 + 0.05 * Math.sin(t * 41 + side) + 0.04 * Math.sin(t * 67 + side * 2);
            const long = plume * (0.2 + 0.8 * thrust) * flicker;
            fire.scale.set(0.86 + 0.3 * thrust, long, 0.86 + 0.3 * thrust);
            fire.userData.power = thrust;
            glow.userData.power = 0.35 + 0.65 * thrust;
          }
        },
        /** The light on whatever is `drop` metres below the nozzles, at height `y`. `slope` is its rise to the east and south. */
        shine(x: number, y: number, z: number, drop: number, thrust: number, slope: readonly [number, number] = [0, 0]) {
          const near = Math.max(0, 1 - drop / 7);
          light.visible = near > 0 && thrust > 0.02;
          if (!light.visible) return;
          light.userData.power = 0.62 * thrust * near * near;
          light.scale.setScalar(1.1 + drop * 0.45);
          light.position.set(x, y + 0.04, z);
          light.quaternion.setFromUnitVectors(up, normal.set(-slope[0], 1, -slope[1]).normalize());
        },
      };
    },
  };
}
export type JetpackModel = ReturnType<ReturnType<typeof createJetpackModel>["create"]>;

const placed = newPlaced(),
  held = new Quaternion(),
  one = new Vector3(1, 1, 1),
  spot = new Vector3();
const from = new Matrix4().makeTranslation(-rest[bone.chest * 3], -rest[bone.chest * 3 + 1], -rest[bone.chest * 3 + 2]);
/** Where the jetpack hangs on a figure in this pose, against the origin of the figure. */
export function onBack(pose: Pose, out = new Matrix4()) {
  place(pose, placed);
  return out.compose(spot.set(...placed.at[bone.chest]), held.set(...placed.turns[bone.chest]), one).multiply(from);
}
