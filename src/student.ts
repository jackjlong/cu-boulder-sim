import { duration, gesture, gestureWeight, type Gesture } from "./people/gesture.ts";
import { Group, type Scene } from "three";
import { createCast } from "./people/cast.ts";
import { player, type Look } from "./people/look.ts";
import { blend, bone, type Pose } from "./people/skeleton.ts";
import { createStride } from "./stride.ts";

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
  function dress(look: Look) {
    cast.dress(0, look);
    cast.show(look.build === "m" ? [[[0]], [[]]] : [[[]], [[0]]]);
  }
  dress(player);
  group.add(cast.group);

  const stride = createStride(group, grade, treads);
  let held: ((seconds: number) => Pose) | null = null, holding = 0, holdTime = 0, holdRate = 1 / 0.35, lastHeld: Pose | null = null;

  let action: Gesture | undefined, elapsed = 0;

  function animate(dt: number, speed: number, jumpHeight = 0) {
    const { pose, facing, gaze, sudden } = stride.animate(dt, speed, jumpHeight);
    cast.mind(0, gaze, 0);
    let shown = pose;
    if (action) {
      elapsed += dt;
      if (sudden || held || elapsed >= duration) action = undefined;
      else shown = gesture(pose, action, elapsed * 1.8, gestureWeight(elapsed));
    }
    if (held || holding > 0) {
      holding = clamp(holding + (held ? dt : -dt) * holdRate, 0, 1);
      if (held) { holdTime += dt; lastHeld = held(holdTime); }
      if (lastHeld && holding > 0) shown = blend(pose, lastHeld, ease(holding));
      shown.turns[bone.bag] = pose.turns[bone.bag];
    }
    cast.stand(0, 0, 0, 0, held ? 0 : wrap(facing - group.rotation.y) * (1 - ease(holding)));
    cast.pose(0, shown, sudden);
    cast.touch();
  }

  return {
    group,
    animate,
    dress,
    preview(scene: Scene, pose: Pose, yaw: number, draw: () => void) {
      scene.add(cast.group);
      cast.stand(0, 0, 0, 0, yaw);
      cast.pose(0, pose, true);
      cast.touch();
      try { draw(); } finally { group.add(cast.group); }
    },
    gesture(kind: Gesture) {
      if (held || holding || action) return false;
      action = kind;
      elapsed = 0;
      return true;
    },
    /**
     * Take a held pose, such as `() => hoverboard({ steer })` from src/people/postures.ts, and keep asking for it each frame.
     * The figure then faces the group's own -z. `null` lets go. The change takes `seconds`.
     */
    hold(next: ((seconds: number) => Pose) | null, seconds = 0.35) {
      if (next && !held) holdTime = 0;
      held = next;
      holdRate = 1 / Math.max(0.01, seconds);
    },
    get facing() { return stride.facing; },
    feet: stride.feet,
  };
}
