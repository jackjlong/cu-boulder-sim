import {
  Color,
  Matrix4,
  InstancedMesh,
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type BufferGeometry,
} from "three";
import { blend } from "../people/skeleton.ts";
import { sit, stand, talk } from "../people/postures.ts";
import type { Extra } from "../people/extras.ts";
import { hints } from "../screens/hintArea.ts";
import { assemble } from "./assemble.ts";
import { Builder } from "./build.ts";
import type { DoorSpec } from "./doors.ts";
import type { Interior, Plan } from "./interior.ts";
import { glassLeaf } from "../leeds/interior/common.ts";
import { S } from "../leeds/interior/plan.ts";
import { ATRIUM, BOOTH_X, booths, CORRIDOR, COUNTER, COUNTER_STEP, GRILL, LANDING, NORTH, NORTH_DOORS, PORCH, PORCH_FLOOR, ROWS, seatGap, STAFF, STAIR, UP, windowX, X, Y } from "./umc/plan.ts";
import { collect, grid } from "./umc/room.ts";

export const diningEntry = { x: X, z: 179.6, yaw: Math.PI, pitch: 0.02 };
const door: DoorSpec = { x: X, y: Y, z: 176.06, way: "z", width: 2.03, leaves: 2, name: "UMC north entrance" };

/** The free booth where the tray goes, nearest the way in from the corridor. */
const trayZ = booths[booths.length - 1];
/** The middle of the corridor, and of the stair. */
const lane = (CORRIDOR.north + CORRIDOR.south) / 2;
const climb = (STAIR.west + 0.16 + STAIR.east) / 2;

export function lunchTray() {
  const tray = new Group();
  const dish = (parent: Group, geometry: BufferGeometry, color: number, x: number, y: number, z = 0) => {
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ color, roughness: 0.46 }));
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    parent.add(mesh);
  };
  dish(tray, new BoxGeometry(0.52, 0.014, 0.34), 0x373332, 0, 0);
  dish(tray, new CylinderGeometry(0.045, 0.032, 0.135, 24), 0xe4cc99, -0.175, 0.075);
  dish(tray, new CylinderGeometry(0.047, 0.048, 0.015, 24), 0x282421, -0.175, 0.15);
  const bowl = new Group(),
    sandwich = new Group();
  tray.add(bowl, sandwich);
  dish(bowl, new CylinderGeometry(0.112, 0.065, 0.078, 28), 0xfff7df, 0.045, 0.046);
  const toppings = new InstancedMesh(new SphereGeometry(0.019, 8, 6), new MeshStandardMaterial({ roughness: 0.64 }), 35);
  bowl.add(toppings);
  for (let j = 0; j < toppings.count; j++) {
    const r = 0.091 * Math.sqrt(j / toppings.count);
    toppings.setColorAt(j, new Color([0xb63f24, 0x7c9136, 0xd3a65d, 0x506731][j % 4]));
    toppings.setMatrixAt(j, new Matrix4().makeTranslation(0.045 + r * Math.cos(j * 2.4), 0.098 - r * 0.14, r * Math.sin(j * 2.4)));
  }
  dish(sandwich, new CylinderGeometry(0.13, 0.11, 0.018, 28), 0xf6eee4, 0.045, 0.017);
  [0xbf7936, 0x518139, 0xd5a574, 0xd9974d].forEach((color, i) =>
    dish(sandwich, new BoxGeometry(0.146, 0.016, 0.12), color, 0.045, 0.035 + 0.016 * i),
  );
  tray.position.set(BOOTH_X + 0.32, Y + 0.749, trayZ);
  tray.visible = false;
  let order = "";
  function action(x: number, z: number) {
    if (order && Math.hypot(x - BOOTH_X - 0.36, z - trayZ) < 2.1)
      return {
        does: "Set down " + order,
        run: () => {
          tray.visible = true;
          hints.notice("Lunch break · Press P twice for a booth photo", 5);
          order = "";
        },
      };
    const across = x - COUNTER.x;
    if (order || Math.abs(across) > 4.7 || z < COUNTER.z - 2.05 || z > COUNTER.z + 0.35) return;
    const item = across < -COUNTER_STEP / 2 ? "coffee" : across > COUNTER_STEP / 2 ? "a sandwich" : "a grain bowl";
    return {
      does: "Order " + item,
      run: () => {
        order = item;
        tray.visible = false;
        bowl.visible = item === "a grain bowl";
        sandwich.visible = item === "a sandwich";
        hints.notice("Take " + item + " across the corridor to the empty booth in North Dining", 6);
      },
    };
  }
  return {
    tray,
    action,
    prompt: (x: number, z: number) => {
      if (z <= 176) return;
      const dining = x > CORRIDOR.west;
      if (order) return dining && z < CORRIDOR.north ? "Set " + order + " down at the empty booth by the west wall" : "Bring " + order + " to the empty booth in North Dining";
      if (tray.visible) return;
      if (!dining) return z < STAIR.foot ? "Take the corridor on the east side to the grill" : undefined;
      if (z > GRILL.north) return "Walk up to a counter to order";
      return z < CORRIDOR.north ? "Cross the corridor to the grill to order" : "The grill is through the sandstone arches";
    },
  };
}

/** Seen from above. Rooms overlap a little where one opens into the next. */
const rooms: Plan[] = [
  [ATRIUM.west - 0.17, ATRIUM.east + 0.2, ATRIUM.north - 0.1, ATRIUM.south + 0.2],
  [CORRIDOR.west - 0.1, CORRIDOR.east + 0.1, CORRIDOR.north - 0.15, CORRIDOR.south + 0.3],
  [NORTH.west - 0.1, NORTH.east + 0.1, NORTH.north - 0.1, NORTH.south + 0.2],
  [GRILL.west - 0.1, GRILL.east + 0.1, GRILL.north - 0.4, GRILL.south + 0.1],
];

export const foodCourt: Interior = {
  name: "University Memorial Center",
  parts: [
    { name: "UMC · North Dining Stage", plan: [NORTH.east - 7, NORTH.east + 0.1, NORTH.north, CORRIDOR.north - 0.1] },
    { name: "UMC · North Dining", plan: [NORTH.west, NORTH.east + 0.1, NORTH.north, CORRIDOR.north - 0.1] },
    { name: "UMC · Alferd Packer Grill", plan: [GRILL.west, GRILL.east, CORRIDOR.south + 0.3, GRILL.south] },
    { name: "UMC · Dining Corridor", plan: [CORRIDOR.west, CORRIDOR.east, CORRIDOR.north - 0.2, GRILL.north] },
    { name: "UMC · Atrium", plan: [ATRIUM.west, ATRIUM.east, ATRIUM.north, ATRIUM.south] },
  ],
  entry: Y,
  doors: [door],
  shell: [],
  hollow: [],
  plan: [[PORCH.west, PORCH.east, PORCH_FLOOR[0][0], 177], ...rooms],
  dug: rooms,
  paths: [
    // In from the fountain and down the corridor.
    [[X, Y, 175], [X, Y, lane], [CORRIDOR.east - 1.2, Y, lane]],
    // The atrium past the stair, and up it to the balcony.
    [[X, Y, lane], [-82.4, Y, 196], [-82.4, Y, 220.8]],
    [[X, Y, lane], [climb, Y, 201.4], [climb, Y, STAIR.foot - 0.3], [climb, LANDING.y, LANDING.north], [climb, LANDING.y, LANDING.south], [climb, UP, STAIR.head], [climb, UP, 217], [-83.6, UP, 217]],
    // Both ways into North Dining, and the aisle to the stage.
    [[-64.6, Y, 183.2], [NORTH.east - 5, Y, 183.2]],
    [[NORTH_DOORS[0], Y, lane], [NORTH_DOORS[0], Y, 187.7], [-64.2, Y, 186.6], [-64.2, Y, 183.2]],
    [[NORTH_DOORS[1], Y, lane], [NORTH_DOORS[1], Y, 187.6], [-37.4, Y, 187.6]],
    // The grill.
    [[COUNTER.x, Y, lane], [COUNTER.x, Y, COUNTER.z - 1.2]],
    [[COUNTER.x - COUNTER_STEP, Y, COUNTER.z - 1.2], [COUNTER.x + COUNTER_STEP, Y, COUNTER.z - 1.2]],
  ],
  *build({ createExtras }) {
    const builder = new Builder();
    yield* collect(builder);
    const people: Extra[] = [];
    // Two conversations and a reader. Each pair takes turns talking and listening.
    for (const [row, end, seed] of [
      [0, 1, 10264],
      [0, -1, 371],
      [1, 1, 10265],
      [1, -1, 834],
      [2, 1, 1203],
    ]) {
      const reader = row === 2;
      people.push({
        x: reader ? windowX(2) - 0.39 : BOOTH_X,
        y: Y,
        z: reader ? ROWS[0] + 0.71 : booths[row] + end * seatGap,
        yaw: end > 0 ? 0 : Math.PI,
        seed,
        pose: (t) => sit(t, { height: 0.45, doing: reader ? "read" : "talk", legs: seed === 371 ? "crossed" : "even" }),
      });
    }
    const staff = people.length;
    const gaze = [0, 0, 0];
    for (let i = 0; i < 3; i++)
      people.push({
        x: COUNTER.x + (i - 1) * COUNTER_STEP,
        y: Y,
        z: COUNTER.z + STAFF,
        yaw: 0,
        seed: [1904, 2605, 540][i],
        pose: (t) => blend(stand(t, { hip: i === 1 ? -1 : 1, look: 0.18 * Math.sin(t * 0.7) }), talk(t, { lively: 0.4 }), gaze[i]),
      });
    const diners = createExtras(people, { shadows: false });
    const { tray, action, prompt } = lunchTray();
    const room = yield* assemble({
      builder,
      grid,
      doors: [{ spec: door, leaf: glassLeaf(S.frameBlack, S.steel, 2.34, 0.075) }],
      light: {
        light: new URL("./umc/tex/umc-light.webp", import.meta.url).href,
        grid: new URL("./umc/tex/umc-grid.webp", import.meta.url).href,
        mirrors: new URL("./umc/tex/umc-mirrors.webp?no-inline", import.meta.url).href,
      },
      extras: [diners.group, tray],
      animate(seconds, dt, feet) {
        if (feet.x < CORRIDOR.west - 12 || feet.x > NORTH.east + 8 || feet.z < NORTH.north - 12 || feet.z > GRILL.south + 4) return;
        for (let j = 0; j < 4; j++) {
          const turn = Math.sin(seconds * 0.89 + Math.floor(j / 2) * 2.1) * (j % 2 ? -1 : 1);
          diners.mind(j, 0.13 * Math.sin(seconds + j), -0.08, Math.max(0, turn) * 0.86);
        }
        diners.mind(4, 0, -0.88);
        for (let i = 0; i < 3; i++) {
          const dx = feet.x - people[staff + i].x;
          const target = feet.z > COUNTER.z - 2.55 && Math.abs(dx) < 1.55 ? 1 : 0;
          gaze[i] += (target - gaze[i]) * (1 - Math.exp(-6 * dt));
          diners.mind(staff + i, -dx * 0.55 * gaze[i], -0.15, gaze[i] * 0.52);
        }
        diners.update(dt);
      },
    });
    return { ...room, action, prompt };
  },
};
