import { Group, Sphere, Vector3 } from "three";
import type { Elevation } from "../site.ts";
import type { Volumes } from "../visibility.ts";
import { createCast } from "./cast.ts";
import { wearing, type Wearable } from "./figure.ts";
import { gestureWeight } from "./gesture.ts";
import { someFace, type Look } from "./look.ts";
import { cuff, mantle, necktie, paddle, robe, sword } from "./regalia.ts";
import { bearer, deck, onDeck, painted, present, seated, standing } from "./sigmaNuPoses.ts";
import { bone, newPlaced, place, type Placed } from "./skeleton.ts";

const hair: Wearable[] = ["curls", "short", "neat", "curls", "short", "buzz", "wavy", "neat", "short"];
const tones = [0xe4af8b, 0xd19c75, 0xeec2a9, 0xba7953, 0xedc2a1, 0x8e5839, 0xd6a381];
const heights = [1.03, 1, 0.96, 1.02, 1.05, 1.01, 0.98];

function dress(i: number): Look {
  const face = someFace(1015 + i * 29, "m");
  face.smile = i ? 0.35 + (i * 0.43) % 0.65 : 1;
  face.stubble *= 0.2;
  return {
    build: "m", tall: heights[i % heights.length], full: 0, skin: tones[i % tones.length], face,
    wears: wearing(hair[i % hair.length], "sweater", "slim"), brow: 0.86,
    hair: [0x37231c, 0x553927, 0x201712, 0xad8251, 0x29201f, 0x553c2d][i % 6],
    top: i ? 0xfffcfa : 0x191921, pattern: 0, trim: 0xfefbf1,
    bottom: i ? [0xb59877, 0xd0b994, 0xddc9ac][i % 3] : 0x25252a, denim: 0,
    shoe: i % 3 ? 0x472e22 : 0x251e1d, bag: 0,
  };
}

// Move the additional clothing in the same local coordinates the cast uses.
// The hand, hilt and blade rise together in response to a wave from the walk.
function outfit(group: Group) {
  const chest = mantle(), skirt = robe(), blade = sword(), sleeves = [cuff(), cuff()];
  group.add(chest, skirt, blade, ...sleeves);
  const up = new Vector3(0, 1, 0), axis = new Vector3();
  return ({ at, turns }: Placed, t: number, reply: number) => {
    chest.position.set(...at[bone.chest]);
    chest.quaternion.set(...turns[bone.chest]);
    skirt.position.set(...at[bone.pelvis]);
    sleeves.forEach((mesh, i) => {
      const joint = i ? bone.handR : bone.handL;
      mesh.position.set(...at[joint]);
      mesh.quaternion.setFromUnitVectors(up, axis.set(...at[joint - 1]).sub(mesh.position).normalize());
    });
    blade.position.set(...at[bone.fingersR]).add(axis.set(-0.027, 0.004, 0.022));
    blade.rotation.set(-0.09, 0.51, -0.25 + 0.02 * Math.sin(t * 1.3) + 0.19 * gestureWeight(reply), "YXZ");
  };
}

function company(parent: Group, ground: Elevation) {
  const people = [{ ...bearer, y: ground(bearer.x, bearer.z) },
    ...seated.map((u, i) => ({ x: deck.center + u, y: deck.y, z: deck.edge - 0.012, yaw: Math.PI + [0.18, -0.12, 0.04, -0.19][i] })),
    ...standing.map((u, i) => {
      const rail = painted(seated.length + i);
      return { x: deck.center + u, y: deck.y, z: deck.edge - (rail ? 0.563 : 0.6 + 0.09 * (i % 3)), yaw: Math.PI - (rail ? 0 : 0.16 * u) };
    }),
  ];
  const cast = createCast({ capacity: people.length, builds: ["m"], details: [-1, 0, 1], shadowsTo: 1 });
  const group = new Group(), tie = necktie(), joints = newPlaced();
  group.name = "Sigma Nu • Pleasant Street";
  group.add(cast.group);
  parent.add(group);
  const actors = people.map(({ x, y, z, yaw }, i) => {
    const look = dress(i), body = new Group();
    body.position.set(x, y, z);
    body.rotation.y = yaw;
    body.scale.setScalar(look.tall);
    group.add(body);
    cast.dress(i, look);
    cast.stand(i, x, y, z, yaw);
    if (!i) return outfit(body);
    if (painted(i - 1)) {
      const board = paddle(i - 1 === 4 ? 0x29786c : 0xb41e3d);
      board.position.set(0.168, 1.222, -0.504);
      board.rotation.z = 0.11;
      body.add(board);
    }
    const silk = tie.clone();
    body.add(silk);
    return ({ at, turns }: Placed) => {
      silk.position.set(...at[bone.chest]);
      silk.quaternion.set(...turns[bone.chest]);
    };
  });
  let last = -Infinity;
  return {
    group,
    draw(t: number, reply: number, x: number, z: number) {
      const levels: number[][] = [[], [], []];
      people.forEach((p, i) => {
        const distance = Math.hypot(x - p.x, z - p.z);
        levels[distance < 7 ? 0 : distance < 19 ? 1 : 2].push(i);
        if (last === t) return;
        const delay = i === 1 ? 0.53 : i === people.length - 1 ? 0.92 : 0;
        const pose = i ? onDeck(i - 1, t + 1.7 * i, delay ? reply - delay : -1) : present(t, reply);
        cast.pose(i, pose, t - last > 0.25);
        actors[i](place(pose, joints), t, reply);
        cast.mind(i, 0.32 * Math.sin(t + i), i ? -0.48 : 0, i && Math.sin(t * 1.65 + i * 3) > 0.4 ? 0.75 : 0);
      });
      cast.show([levels]);
      last = t;
    },
  };
}

export function chapterScene(parent: Group, ground: Elevation) {
  const bound = new Sphere(new Vector3(deck.center, 12.5, -102.5), 6.7);
  let cast: ReturnType<typeof company> | undefined, salute = -Infinity;
  return {
    greet(you: { x: number; y: number; z: number }, facing: number, t: number) {
      const dx = you.x - bearer.x, dz = you.z - bearer.z, distance = Math.hypot(dx, dz);
      if (distance > 8 || dz < -0.45 || Math.abs(you.y - ground(bearer.x, bearer.z)) > 1.2 ||
        dx * Math.sin(facing) + dz * Math.cos(facing) < 0.32 * distance) return false;
      if (t > salute + 2.5) salute = t + 0.26;
      return true;
    },
    cull(view: Volumes, x: number, z: number, t: number) {
      const near = (deck.center - x) ** 2 + (deck.edge - z) ** 2 < 85 ** 2;
      if (!near || !(view.sphere(bound) || view.castsIntoView(bound))) {
        if (cast) cast.group.visible = false;
        return;
      }
      cast ??= company(parent, ground);
      cast.group.visible = true;
      cast.draw(t, t - salute, x, z);
    },
  };
}
