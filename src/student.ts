import { duration, gesture, gestureWeight, type Gesture } from "./people/gesture.ts";
import { DataTexture, Group, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, type Scene } from "three";
import { createCast } from "./people/cast.ts";
import { player, type Look } from "./people/look.ts";
import { wearing } from "./people/figure.ts";
import { blend, bone, type Pose } from "./people/skeleton.ts";
import { createStride } from "./stride.ts";

// The baked floor cannot include the moving player's contact shadow.
function footShadow() {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const u = ((i % size) + 0.5) / size - 0.5,
      v = (Math.floor(i / size) + 0.5) / size - 0.5;
    const d = u * u + v * v;
    pixels[4 * i + 3] = Math.round(73 * Math.exp(-21 * d) + 93 * Math.exp(-95 * d));
  }
  const map = new DataTexture(pixels, size, size);
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  const shadow = new Mesh(new PlaneGeometry(1.64, 1.24), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.visible = false;
  return shadow;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (t: number) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * The player. `grade` is the height of the ground. Move and turn `group`, then call `animate` each frame. A foot that carries
 * weight is fixed to its spot in the world, so it neither slides nor sinks on turns and banks.
 *
 * On stairs `grade` is usually a smooth slope while the drawn treads are level. Give `treads`, the height of the drawn tread at a
 * place (or null where there is no stair), and each foot lands flat on one. Without it feet follow the slope and can sit up to
 * a riser too high or low.
 */
export function createStudent(grade: (x: number, z: number) => number, treads: (x: number, z: number) => number | null = () => null) {
  const group = new Group();
  group.name = "student";
  const cast = createCast({ capacity: 1, builds: ["m","f"], details: [-1] });
  let dressed: Look = player, bare = false, drawn: Pose | null = null, drawnYaw = 0;
  function dress(look: Look) {
    tall = look.tall;
    dressed = look;
    cast.dress(0, bare ? { ...look, wears: look.wears & ~wearing("pack", "tote") } : look);
    cast.show(look.build === "m" ? [[[0]], [[]]] : [[[]], [[0]]]);
  }
  let tall = 1;
  dress(player);
  const shadow = footShadow();
  group.add(cast.group, shadow);

  const stride = createStride(group, grade, treads);
  let held: ((seconds: number) => Pose) | null = null, holding = 0, holdTime = 0, holdRate = 1 / 0.35, lastHeld: Pose | null = null;

  let over: ((base: Pose, facing: number, dt: number) => Pose) | null = null;
  let action: ((base: Pose, seconds: number, facing: number) => Pose) | undefined, elapsed = 0, lasts = duration;
  function greet(change: NonNullable<typeof action>, seconds: number) {
    if (held || holding || action) return false;
    action = change;
    elapsed = 0;
    lasts = seconds;
    return true;
  }

  function animate(dt: number, speed: number, jumpHeight = 0, indoors = false) {
    shadow.visible = indoors && jumpHeight < 0.65 && treads(group.position.x, group.position.z) == null;
    if (shadow.visible) {
      const floor = grade(group.position.x, group.position.z);
      shadow.position.y = floor - group.position.y + 0.016;
      shadow.material.opacity = Math.max(0, 1 - Math.abs(group.position.y - floor) * 1.5);
    }
    const { pose, facing, gaze, sudden } = stride.animate(dt, speed, jumpHeight);
    cast.mind(0, gaze, 0);
    let shown = over ? over(pose, facing, dt) : pose;
    if (action) {
      elapsed += dt;
      if (sudden || held || elapsed >= lasts) action = undefined;
      else shown = action(shown, elapsed, facing);
    }
    if (held || holding > 0) {
      holding = clamp(holding + (held ? dt : -dt) * holdRate, 0, 1);
      if (held) { holdTime += dt; lastHeld = held(holdTime); }
      if (lastHeld && holding > 0) shown = blend(pose, lastHeld, ease(holding));
      shown.turns[bone.bag] = pose.turns[bone.bag];
    }
    drawnYaw = held ? 0 : wrap(stride.facing - group.rotation.y) * (1 - ease(holding));
    drawn = shown;
    cast.stand(0, 0, 0, 0, drawnYaw);
    cast.pose(0, shown, sudden);
    cast.touch();
  }

  return {
    group,
    animate,
    dress,
    /** Take a bag off the back, to wear something else there, or put it on again. */
    unpack(off: boolean) {
      if (off === bare) return;
      bare = off;
      dress(dressed);
    },
    /** The pose on the screen, and the way it is turned from the group's own -z. */
    get drawn() { return { pose: drawn, yaw: drawnYaw }; },
    preview(scene: Scene, pose: Pose, yaw: number, draw: () => void) {
      scene.add(cast.group);
      cast.stand(0, 0, 0, 0, yaw);
      cast.pose(0, pose, true);
      cast.touch();
      try { draw(); } finally { group.add(cast.group); }
    },
    gesture: (kind: Gesture) => greet((pose, seconds) => gesture(pose, kind, seconds * 1.8, gestureWeight(seconds)), duration),
    /** Change the walking pose for some seconds. `facing` is the way the figure faces in the world. False while it is busy. */
    greet,
    /** True while nothing holds the figure and it makes no gesture. */
    get free() { return !held && !holding && !action; },
    /** Whether this is the pose that holds the figure now. */
    holds: (pose: unknown) => !!held && held === pose,
    /**
     * Take a held pose, such as `() => hoverboard({ steer })` from src/people/postures.ts, and keep asking for it each frame.
     * The figure then faces the group's own -z. `null` lets go. The change takes `seconds`.
     */
    hold(next: ((seconds: number) => Pose) | null, seconds = 0.35) {
      if (next && !held) holdTime = 0;
      held = next;
      holdRate = 1 / Math.max(0.01, seconds);
    },
    /** Change the walk for as long as this is set, such as the arms of somebody with a ball. */
    set over(change: typeof over) { over = change; },
    get facing() { return stride.facing; },
    set facing(yaw: number) { stride.facing = yaw; },
    /** Height against the skeleton's 1.75 m. */
    get tall() { return tall; },
    feet: stride.feet,
  };
}
