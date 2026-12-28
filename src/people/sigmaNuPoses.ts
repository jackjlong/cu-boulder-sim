import { gesture, gestureWeight } from "./gesture.ts";
import { grip, handTurn, shape, sit, stand, talk } from "./postures.ts";
import { bone, mul, turn, type Pose } from "./skeleton.ts";

// The board projects 19 cm past the rail. Sit just in front of its spindles,
// keeping clear of the square posts 2.48 m either side of the middle.
export const bearer = { x: -691.07, z: -99.13, yaw: Math.PI - 0.71 };
export const seated = [-1.82, -1.05, -0.05, 1.78];
export const standing = [-3.23, -2.05, -1.27, -0.54, 0.23, 1.04, 1.92, 3.19];
export const deck = { center: -692.34, edge: -105.94, y: 13.6 };

export function present(t: number, reply: number) {
  const lift = gestureWeight(reply), breath = Math.sin(t * 1.6);
  return shape({
    straight: 0.994,
    trunk: [0.016 + 0.012 * breath, -0.08, -0.035],
    head: [0.02 + 0.16 * Math.sin(Math.PI * lift), 0.63 + Math.sin(t * 0.58) * 0.08, 0.025],
    feet: [{ x: -0.135, z: 0.095 }, { x: 0.14, z: -0.13, out: 0.21 }],
    hands: [
      { swing: -0.06, out: 0.2, bend: 0.18 },
      { at: [0.32, 1.23 + 0.008 * breath + 0.24 * lift, -0.46], elbow: [0.7, -1, 0.3],
        turn: handTurn("right", [0.09, 0.08, -1], [-1, 0.19, 0]), curl: 1.52 },
    ],
  });
}

export const painted = (i: number) => i === 4 || i === 9;

export function onDeck(i: number, t: number, reply: number): Pose {
  const side = i % 2 ? 1 : -1;
  const sitting = i < seated.length;
  const pose = sitting ? sit(t, { height: 0.56, back: -0.07, doing: i === 1 ? "talk" : "rest" })
    : i % 3 ? stand(t, { hip: side }) : talk(t, { hip: side });
  if (sitting) {
    pose.pelvis[1] -= 0.56;
    const leg = side < 0 ? bone.shinL : bone.shinR;
    pose.turns[leg] = mul(pose.turns[leg], turn(1, 0, 0, 0.19 * Math.sin(2.6 * t) + 0.09));
    // Brace a palm on the ledge, leaving the other hand free to gesture.
    if (i !== 1) grip(pose, "left", [-0.249, 0.061, -0.032], [-1, 0, 0.2],
      handTurn("left", [-0.6, -0.19, -1], [0, -1, 0]), 0.2);
    if (i === 0) grip(pose, "right", [0.231, 0.06, -0.02], [1, 0, 0.2],
      handTurn("right", [0.5, -0.2, -1], [0, -1, 0]), 0.18);
    // One student has a knee up, with the other shoe swinging over the cornice.
    if (i === 2) {
      pose.turns[bone.thighR] = mul(turn(0, 1, 0, -0.76), mul(turn(1, 0, 0, 0.69), pose.turns[bone.thighR]));
      pose.turns[bone.shinR] = mul(turn(1, 0, 0, -0.79), pose.turns[bone.shinR]);
      grip(pose, "right", [0.29, 0.39, -0.212], [1, -0.3, 0.2],
        handTurn("right", [0.6, -0.28, -0.42], [0, -1, 0]), 0.55);
    }
  } else if (painted(i)) {
    grip(pose, "right", [0.186, 1.225, -0.431], [0.6, -1, 0.2],
      handTurn("right", [0.04, -0.04, -1], [-1, 0, 0]), 1.21);
  }
  pose.turns[bone.head] = mul(turn(1, 0, 0, -0.22), pose.turns[bone.head]);
  const glance = 0.18 * Math.sin(t * 0.81) + (i === 0 ? 0.32 : i === 1 ? -0.51 : 0);
  pose.turns[bone.neck] = mul(turn(0, 1, 0, glance), pose.turns[bone.neck]);
  const wave = gestureWeight(reply);
  return wave ? gesture(pose, "wave", reply * 1.64, wave) : pose;
}
