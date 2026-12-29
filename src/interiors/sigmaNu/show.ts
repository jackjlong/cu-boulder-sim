import { CylinderGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { faces, plainFace } from "../../people/face.ts";
import type { Extra } from "../../people/extras.ts";
import { gesture } from "../../people/gesture.ts";
import type { Look } from "../../people/look.ts";
import { wearing } from "../../people/pieces.ts";
import { shape, sit, talk } from "../../people/postures.ts";
import { necktie } from "../../people/regalia.ts";
import { bone, newPose, place, type Pose, type Vec } from "../../people/skeleton.ts";
import type { Tools } from "../interior.ts";
import { audience, FLOOR, STAGE } from "./plan.ts";

// An invented pledge-night number: five volunteers in red ties perform a pancake ballet, and one is always a little late.
// It shows no real custom of any chapter.

/** Seconds to a beat. The dance is sixteen beats long. */
const BEAT = 0.52;
export const LOOP = 16;
const LATE = 3;
const soft = (v: number) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };
/** Up over one beat from `from`, and down over the beat before `to`. */
const during = (b: number, from: number, to: number) => soft(Math.min(b - from, to - b));

/** Where one performer is at a beat: the body, its turn, and how high and how far round the pancake is. */
export function dance(i: number, beat: number) {
  const b = (((beat - (i === LATE ? 0.4 : 0)) % LOOP) + LOOP) % LOOP;
  const wave = Math.sin(b * Math.PI), bounce = Math.abs(Math.sin(b * Math.PI));
  const march = during(b, 7.5, 12.5), finale = during(b, 13.8, 16);
  // The toss runs down the line, then everyone tosses at once.
  const toss = [4 + i * 0.45, 14.4].map((from) => (b - from) / 1.3).find((t) => t > 0 && t < 1) ?? 0;
  const left = march * Math.max(0, wave) * 0.24, right = march * Math.max(0, -wave) * 0.24;
  const sway = (1 - march) * (1 - finale) * wave;
  const wrist: Vec = [0.23 + 0.03 * sway, 1.1 + 0.03 * bounce + 0.42 * finale, -0.33];
  const pose = shape({
    hips: [0.05 * sway, 0.93, 0],
    straight: 0.985 - 0.02 * bounce,
    pelvis: [0, 0, -0.06 * sway],
    trunk: [0.03, 0.12 * sway, 0.09 * sway],
    head: [0.03 - 0.35 * Math.sin(Math.PI * toss), -0.1 * sway, -0.08 * sway],
    feet: [{ x: -0.14, z: -left * 0.5, y: left }, { x: 0.14, z: -right * 0.5, y: right }],
    hands: [
      { at: [-0.25 - 0.14 * finale, 1.02 + 0.74 * finale, 0.02 - 0.16 * finale], elbow: [-1, -0.3 * finale, 0.3], curl: 0.7 },
      { at: wrist, elbow: [0.8, -1, 0.3], curl: 1.3 },
    ],
  });
  const spin = soft((b - 12.4) / 1.5) * 2 * Math.PI * (i === LATE ? -1 : 1);
  return { pose, spin, slide: 0.12 * sway, height: 0.52 * 4 * toss * (1 - toss), flip: toss * 2 * Math.PI };
}

const looks = ([[0xe9c3a6, 0x684730, "short"], [0x945d3c, 0x1b1512, "curls"], [0xd49f7c, 0x241a14, "neat"], [0xdfb08e, 0xb08c58, "curls"], [0x74462d, 0x1b1512, "short"]] as const)
  .map(([skin, hair, cut], i): Look => ({
    build: "m", tall: [1.01, 0.98, 1.04, 0.97, 1.02][i], full: 0.004, wears: wearing(cut, "sweater", "collar", "jeans", ...(i === LATE ? ["glasses" as const] : [])),
    skin, hair, brow: 0.8, top: 0xf1eee4, pattern: 0, trim: 0xf7f4ea, bottom: 0x23262e, denim: 0, shoe: 0x202126, bag: 0x202126,
    face: { ...plainFace, ...faces.m[i % faces.m.length], smile: 0.8 },
  }));
const emcee: Look = { ...looks[2], tall: 1.03, wears: wearing("neat", "jacket", "collar", "jeans"), top: 0x1c1b24, trim: 0xd9a22c, hair: 0x7a3f28, skin: 0xe9c3a6 };

export function createShow(createExtras: Tools["createExtras"]) {
  let beat = 0, cheer = 0;
  const poses: Pose[] = looks.map(() => newPose());
  const performers = looks.map((look, i): Extra => ({ x: STAGE.x, y: FLOOR, z: STAGE.z + (i - 2) * STAGE.step, yaw: Math.PI / 2, look, pose: () => poses[i] }));
  /** Arms go up at the end of the number, and whenever the player cheers. */
  const joy = () => Math.max(during(((beat % LOOP) + LOOP) % LOOP, 14.2, 16), soft(Math.min(cheer, 4 - cheer) * 2));
  const crowd = audience.filter((_, i) => i !== 1 && i !== 6).map(({ x, z, yaw }, i): Extra => ({
    x, y: FLOOR, z, yaw, seed: [411, 1187, 633, 2090, 902, 1412][i],
    pose: (t) => gesture(sit(t, { height: 0.45, doing: i % 3 === 1 ? "talk" : "rest" }), "cheer", t * 1.9, joy()),
  }));
  const host: Extra = { x: -685.62, y: FLOOR, z: STAGE.z, yaw: Math.PI / 2, look: emcee, pose: (t) => gesture(talk(t), "cheer", t * 1.9, joy() * 0.9) };
  const people = [...performers, host, ...crowd];
  const cast = createExtras(people, { shadows: false });
  const group = new Group();
  group.name = "Pancake ballet";
  group.add(cast.group);
  const iron = new MeshStandardMaterial({ color: 0x25262a, roughness: 0.4, metalness: 0.5 });
  const batter = new MeshStandardMaterial({ color: 0xd99b4e, roughness: 0.9 });
  const dish = new CylinderGeometry(0.135, 0.11, 0.03, 24), handle = new CylinderGeometry(0.013, 0.013, 0.2, 8).rotateX(Math.PI / 2), cake = new CylinderGeometry(0.1, 0.1, 0.017, 20);
  const props = looks.map(() => {
    const own = new Group(), tie = necktie(), pan = new Group(), pancake = new Mesh(cake, batter), grip = new Mesh(handle, iron);
    tie.matrixAutoUpdate = false;
    grip.position.z = 0.2;
    pan.add(new Mesh(dish, iron), grip);
    own.add(tie, pan, pancake);
    group.add(own);
    return { own, tie, pan, pancake };
  });
  const at = new Vector3(), turned = new Quaternion(), one = new Vector3(1, 1, 1), scale = new Matrix4();
  function update(dt: number) {
    beat += dt / BEAT;
    cheer = Math.max(0, cheer - dt);
    looks.forEach((look, i) => {
      const { pose, spin, slide, height, flip } = dance(i, beat), { own, tie, pan, pancake } = props[i], person = performers[i];
      poses[i] = pose;
      person.z = STAGE.z + (i - 2) * STAGE.step + slide;
      person.yaw = Math.PI / 2 + spin;
      own.position.set(person.x, person.y, person.z);
      own.rotation.y = person.yaw;
      own.scale.setScalar(look.tall);
      const body = place(pose), hand = body.at[bone.handR];
      tie.matrix.compose(at.fromArray(body.at[bone.chest]), turned.fromArray(body.turns[bone.chest]), one).multiply(scale.makeScale(1, 1, 0.94));
      // The pan stays level, a hand's length ahead of the wrist.
      pan.position.set(hand[0], hand[1] - 0.005, hand[2] - 0.37);
      pancake.position.set(pan.position.x, pan.position.y + 0.026 + height, pan.position.z);
      pancake.rotation.x = flip;
    });
    cast.update(dt);
  }
  update(0.001);
  return {
    group, people, props, update,
    applaud() { cheer = 4; },
    get cheering() { return cheer > 0; },
  };
}
