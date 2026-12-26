import { Group, MathUtils, Matrix4, type Object3D, Quaternion, Vector3 } from "three";
import { footrest, grips } from "./scooterModel.ts";

// Riding poses for the student. `student.animate` runs first, and these turn
// the same joints afterward. All points are in the student's own space: feet
// at zero, facing -Z.

const THIGH = 0.421,
  SHIN = 0.409,
  UPPER = 0.277,
  FORE = 0.31;
const ANKLE = 0.09;

const joints = (o: Object3D) => o.children.filter((child): child is Group => (child as Group).isGroup);

export function ridePoses(student: Group) {
  const [hips] = joints(student);
  const contact = student.children.find((child) => child !== hips)!;
  const [torso, ...thighs] = joints(hips);
  const [head, ...arms] = joints(torso);
  const legs = thighs.map((thigh) => {
    const [shin] = joints(thigh);
    return { thigh, shin, shoe: joints(shin)[0] };
  });
  const limbs = arms.map((arm) => ({ arm, fore: joints(arm)[0] }));

  const at = new Vector3(),
    pole = new Vector3(),
    x = new Vector3(),
    y = new Vector3(),
    z = new Vector3(),
    matrix = new Matrix4(),
    turn = new Quaternion();

  /** Two bones reach for a point. The joint between them bends toward `toward`. */
  function reach(upper: Group, lower: Group, a: number, b: number, target: Vector3, toward: Vector3, knee: boolean) {
    at.copy(target).sub(upper.position);
    const d = MathUtils.clamp(at.length(), Math.abs(a - b) + 0.01, a + b - 0.002);
    at.normalize();
    pole.copy(toward).addScaledVector(at, -toward.dot(at)).normalize();
    const swing = Math.acos(MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
    const bend = Math.PI - Math.acos(MathUtils.clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
    // Local -Y runs down the bone, and the hinge is local X.
    y.copy(at).multiplyScalar(-Math.cos(swing)).addScaledVector(pole, -Math.sin(swing));
    z.copy(pole).multiplyScalar(knee ? -1 : 1);
    z.addScaledVector(y, -z.dot(y)).normalize();
    x.crossVectors(y, z);
    upper.quaternion.setFromRotationMatrix(matrix.makeBasis(x, y, z));
    lower.rotation.set(knee ? -bend : bend, 0, 0);
  }

  const target = new Vector3(),
    toward = new Vector3(),
    inverse = new Matrix4();
  /** Put a foot flat on something, with its sole at `spot`. */
  function plant(i: number, spot: Vector3, heading: number, knee: Vector3) {
    const { thigh, shin, shoe } = legs[i];
    hips.updateMatrix();
    inverse.copy(hips.matrix).invert();
    target.copy(spot).setY(spot.y + ANKLE).applyMatrix4(inverse);
    toward.copy(knee).transformDirection(inverse);
    reach(thigh, shin, THIGH, SHIN, target, toward, true);
    turn.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert();
    shoe.quaternion.setFromAxisAngle(y.set(0, 1, 0), heading).premultiply(turn);
  }
  function hold(i: number, spot: Vector3, elbow: Vector3) {
    hips.updateMatrix();
    torso.updateMatrix();
    inverse.multiplyMatrices(hips.matrix, torso.matrix).invert();
    target.copy(spot).applyMatrix4(inverse);
    toward.copy(elbow).transformDirection(inverse);
    reach(limbs[i].arm, limbs[i].fore, UPPER, FORE, target, toward, false);
  }
  const v = (a: number, b: number, c: number) => new Vector3(a, b, c);
  const spots = {
    left: v(0, 0, 0),
    right: v(0, 0, 0),
    hand: v(0, 0, 0),
  };

  function body(height: number, forward: number, yaw: number, lean: number, twist: number, look: number, nod: number) {
    hips.position.set(0, height, forward);
    hips.rotation.set(0, yaw, 0);
    torso.position.y = 0.03;
    torso.rotation.set(-lean, twist, 0);
    head.rotation.set(nod, look, 0);
  }

  const sideways = v(0.8, 0.15, -0.2).normalize(),
    ahead = v(0, 0.1, -1),
    back = v(0, -0.3, 1);
  return {
    /** Feet across the board, knees soft, arms out for balance. */
    board({ time, steer, crouch, push }: { time: number; steer: number; crouch: number; push: number }) {
      contact.visible = false;
      const c = MathUtils.clamp(crouch, 0, 1),
        sway = 0.02 * Math.sin(time * 2.4) + 0.012 * Math.sin(time * 5.1);
      const yaw = -1.12;
      body(0.875 - 0.2 * c, 0.02 - 0.03 * push, yaw, 0.1 + 0.2 * c - 0.12 * steer + sway, 0.36, 0.7, -0.04 + 0.1 * c);
      // Weight stays over the deck while the trunk leans into the carve.
      hips.position.x = -0.05 - 0.06 * c;
      plant(0, spots.left.set(-0.045, 0, -0.25), yaw + 0.25, sideways);
      plant(1, spots.right.set(-0.045, 0, 0.25), yaw - 0.2, sideways);
      limbs.forEach(({ arm, fore }, i) => {
        const side = i ? 1 : -1;
        arm.rotation.set(0.3 + 0.12 * c + sway * 3 * side, 0, side * (0.62 + 0.2 * c + 0.18 * Math.abs(steer)));
        fore.rotation.set(0.55, 0, 0);
      });
    },
    /** One foot behind the other, both hands on the grips. `angle` turns the bars. */
    scooter({ time, angle, crouch }: { time: number; angle: number; crouch: number }) {
      contact.visible = false;
      body(0.885 - 0.1 * crouch, 0.09, -0.22, 0.1 + 0.22 * crouch, 0.2, 0.02 + angle * 0.3, 0.02 - 0.12 * crouch + 0.01 * Math.sin(time));
      plant(0, spots.left.set(-0.025, 0, -0.1), 0.06, ahead);
      plant(1, spots.right.set(0.03, 0, 0.2), -0.45, v(0.3, 0.1, -1));
      // The column leans back, so the grips also dip a little as they swing.
      const middle = grips.z + 0.07;
      for (const i of [0, 1]) {
        const side = i ? 1 : -1;
        const px = side * (grips.wide - 0.045);
        spots.hand.set(px * Math.cos(angle), grips.y - footrest + 0.025, middle - px * Math.sin(angle));
        hold(i, spots.hand, v(side * 0.7, -0.6, 0.5));
      }
    },
    /** On a seat of the usual height, hands in the lap. */
    sit(time: number) {
      contact.visible = false;
      body(0.545, -0.02, 0, 0.0 + 0.01 * Math.sin(time * 1.6), 0, 0.12 * Math.sin(time * 0.5), 0.02);
      for (const i of [0, 1]) {
        const side = i ? 1 : -1;
        plant(i, (i ? spots.right : spots.left).set(side * 0.11, 0, -0.42), -side * 0.12, v(side * 0.1, 1, -0.6));
        hold(i, spots.hand.set(side * 0.1, 0.66, -0.27), v(side, -0.4, 0.5));
      }
    },
    /** Standing on the bus with one hand on the rail overhead. */
    stand(time: number, rail?: { x: number; y: number }) {
      contact.visible = false;
      body(0.885, 0, 0, 0.02, 0, 0.1 * Math.sin(time * 0.6), 0.02);
      for (const i of [0, 1]) plant(i, (i ? spots.right : spots.left).set((i ? 1 : -1) * 0.13, 0, i ? 0.05 : -0.04), i ? -0.18 : 0.18, ahead);
      const { arm, fore } = limbs[0];
      arm.rotation.set(-0.05, 0, -0.16);
      fore.rotation.set(0.25, 0, 0);
      if (rail) hold(1, spots.hand.set(rail.x, rail.y, -0.12), back);
    },
    clear() {
      contact.visible = true;
      hips.position.z = 0;
      hips.rotation.set(0, hips.rotation.y, 0);
      // The walk only turns some axes. Clear what the poses left on the others.
      for (const { thigh, shin, shoe } of legs) for (const joint of [thigh, shin, shoe]) joint.rotation.set(0, 0, 0);
      for (const { arm, fore } of limbs) for (const joint of [arm, fore]) joint.rotation.set(0, 0, 0);
    },
  };
}
