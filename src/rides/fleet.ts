import { CanvasTexture, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, type Scene, SRGBColorSpace, Vector3 } from "three";
import { type Bus, bus, busStops, createBus, roadUnder, speedLimits, stopMarks } from "./busDriver.ts";
import { createBusFleet, driverSeat, seats } from "./busModel.ts";
import { createExtras, type Extras } from "../people/extras.ts";
import { atWheel, onSeat } from "./pose.ts";
import { headlights } from "./headlights.ts";
import { busLoop, type Point } from "./route.ts";
import { createShapes, finishes, meshes } from "./shapes.ts";
import { dimmed } from "../surfaces/index.ts";

// The buses on campus: three of them, their stops, and what stands in their way.

export const doorway = { front: { x: bus.width / 2, z: -1.55 }, rear: { x: bus.width / 2, z: 5.15 } } as const;
/** Mean pace between stops and time spent at one, for the waiting time on the hint. */
const PACE = 6.3,
  PAUSE = 19;
const COUNT = 3;

export type Coach = ReturnType<typeof createCoach>;
type Height = (x: number, z: number) => number;

function createCoach(driver: Bus, model: ReturnType<ReturnType<typeof createBusFleet>["create"]>, riders: Extras) {
  model.interior.add(riders.group);
  model.group.rotation.order = "YXZ";
  return {
    driver,
    model,
    riders,
    shine: headlights(),
    /** Seats that other people sit in. */
    taken: new Set<number>(),
    asked: false,
    /** Bus coordinates to world, with the tilt of the road. */
    toWorld: (x: number, y: number, z: number) => model.body.localToWorld(new Vector3(x, y, z)),
    /** World to bus coordinates on the flat. */
    toBus(p: Point) {
      const { front, yaw } = driver.state;
      const dx = p.x - front.x,
        dz = p.z - front.z;
      return { x: dx * Math.cos(yaw) - dz * Math.sin(yaw), z: dx * Math.sin(yaw) + dz * Math.cos(yaw) };
    },
  };
}

export function createFleet(scene: Scene, elevationAt: Height, streetAt: Height) {
  const route = busLoop();
  const limits = speedLimits(route),
    marks = stopMarks(route);
  const make = createBusFleet();
  // One bus starts just short of the UMC, so the first wait is short.
  const coaches = Array.from({ length: COUNT }, (_, i) => {
    const start = marks[0] - 140 + (i * route.length) / COUNT;
    const taken = [
      [1, 6, 17, 24],
      [3, 12, 16, 22, 28],
      [4, 8, 15],
    ][i];
    const riders = createExtras(
      [
        { x: driverSeat.x, y: driverSeat.floor, z: driverSeat.z, yaw: 0, pose: atWheel, seed: 411 + i },
        ...taken.map((seat, k) => {
          const { x, z, floor, face } = seats[seat];
          return { x, y: floor, z, yaw: face, pose: onSeat(k), seed: 700 + i * 31 + k };
        }),
      ],
      { shadows: false },
    );
    const coach = createCoach(createBus(route, limits, marks, start), make.create(2601 + i), riders);
    for (const seat of taken) coach.taken.add(seat);
    scene.add(coach.model.group);
    return coach;
  });
  const signs = marks.map((mark, i) => {
    const q = route.at(mark + 3.4);
    // Out to the right until the post is off the street.
    let side = bus.width / 2 + 0.5;
    while (side < 7 && streetAt(q.x + Math.cos(q.yaw) * side, q.z - Math.sin(q.yaw) * side) > -0.45) side += 0.1;
    const at = { x: q.x + Math.cos(q.yaw) * side, z: q.z - Math.sin(q.yaw) * side };
    const sign = stopSign(busStops[i].short);
    sign.position.set(at.x, elevationAt(at.x, at.z), at.z);
    sign.rotation.y = q.yaw;
    scene.add(sign);
    return { ...at, group: sign, mark };
  });

  // Rings of posts that stop anyone walking into a bus. The walker and the rides already keep out of tree trunks.
  const guards = coaches.map(() => Array.from({ length: 10 }, () => ({ x: 1e9, z: 1e9, r: 1.29 })));
  const guard = guards.flat();

  const smooth = new Map<Coach, { front: number; rear: number; roll: number }>();
  const heights = ({ driver }: Coach) => roadUnder(driver.state, elevationAt);

  let still = false;

  /** `people` are those the buses stop for. `eye` decides how much of each bus is drawn. */
  function update(dt: number, people: Point[], eye: Point, aboard?: Coach, inside = false) {
    for (const coach of coaches) {
      const { driver, model } = coach;
      let queue = Infinity;
      for (const other of coaches) if (other !== coach) queue = Math.min(queue, driver.gapTo(other.driver.state.distance));
      // The tail cuts the corner, so wait for anyone beside it in a turn.
      if (Math.abs(driver.state.steer) > 0.12)
        for (const p of people) {
          const q = coach.toBus(p);
          if (Math.abs(q.x) < bus.width / 2 + 0.75 && q.z > -1 && q.z < bus.wheelbase) queue = 0;
        }
      driver.update(dt, people, queue);
      const { state } = driver;
      const now = heights(coach);
      const before = smooth.get(coach);
      const kept = before && Math.abs(before.front - now.front) < 1.5 ? before : now;
      // Springs and tyres round off the joints in the survey.
      const ease = Math.min(1, 1 - Math.exp(-(state.speed * 1.6 + 0.5) * dt));
      for (const k of ["front", "rear", "roll"] as const) kept[k] += (now[k] - kept[k]) * ease;
      smooth.set(coach, kept);
      const { group, body } = model;
      group.position.set(state.front.x, kept.front, state.front.z);
      group.rotation.set(Math.atan2(kept.front - kept.rear, bus.wheelbase), state.yaw, kept.roll);
      if (!still) {
        const bend = Math.tan(state.steer) / bus.wheelbase;
        body.rotation.z += (MathUtils.clamp(-bend * state.speed ** 2 * 0.012, -0.02, 0.02) - body.rotation.z) * (1 - Math.exp(-3 * dt));
        body.rotation.x += (MathUtils.clamp(state.push * 0.006, -0.015, 0.01) - body.rotation.x) * (1 - Math.exp(-4 * dt));
      }
      group.updateMatrixWorld();
      coach.shine(state.front.x, kept.front, state.front.z, state.yaw);
      model.setDoors(state.door);
      model.setWheels(state.steer, state.roll);
      model.setBrakes(state.phase !== "driving" || state.push < -0.25);
      const here = state.phase === "opening" || state.phase === "waiting";
      model.setNext((here ? "" : "NEXT STOP  ") + busStops[state.next].short.toUpperCase(), coach.asked && !here);
      const away = Math.hypot(state.front.x - eye.x, state.front.z - eye.z);
      group.visible = away < 420;
      model.interior.visible = away < 75 || coach === aboard;
      if (model.interior.visible) coach.riders.update(still ? 0 : dt);
      const posts = guards[coaches.indexOf(coach)];
      posts.forEach((post, i) => {
        const d = -bus.nose + 1.25 + (i * (bus.length - 2.5)) / (posts.length - 1);
        const hidden = coach === aboard;
        post.x = hidden ? 1e9 : state.front.x + Math.sin(state.yaw) * d;
        post.z = hidden ? 1e9 : state.front.z + Math.cos(state.yaw) * d;
      });
    }
    // Tinted glass looks dark from the street and clear from the seats.
    finishes.glass.opacity = inside ? 0.2 : 0.6;
    for (const { group, x, z } of signs) group.visible = Math.hypot(x - eye.x, z - eye.z) < 160;
  }

  return {
    coaches,
    route,
    signs,
    guard,
    update,
    set still(on: boolean) {
      still = on;
      if (on) for (const { model } of coaches) model.body.rotation.set(0, 0, 0);
    },
    /** Top of a bus over a point, for the flying board. */
    topAt(x: number, z: number, reach: number) {
      for (const coach of coaches) {
        const { front } = coach.driver.state;
        if (Math.abs(x - front.x) > 14 || Math.abs(z - front.z) > 14) continue;
        const q = coach.toBus({ x, z });
        if (Math.abs(q.x) < bus.width / 2 + reach && q.z > -bus.nose - reach && q.z < bus.length - bus.nose + reach)
          return coach.model.group.position.y + bus.height + 0.3;
      }
      return -Infinity;
    },
    /** Seconds until a bus reaches a stop, roughly. */
    wait(stop: number) {
      let best = Infinity;
      for (const { driver } of coaches) {
        const { distance, next, phase } = driver.state;
        const d = (marks[stop] - distance + route.length * 2) % route.length;
        const between = (stop - next + marks.length) % marks.length;
        if (phase === "closing" && next === stop) continue;
        best = Math.min(best, (d > route.length - 4 ? 0 : d / PACE) + between * PAUSE);
      }
      return best;
    },
  };
}
export type Fleet = ReturnType<typeof createFleet>;

let post: ReturnType<ReturnType<typeof createShapes>["build"]> | undefined;
/** A plain stop post. The real ones differ, so this is a guess at a tidy sign and not a copy. */
function stopSign(name: string) {
  if (!post) {
    const s = createShapes();
    s.bar("metal", 0x8f9599, [0, -0.2, 0], [0, 2.75, 0], 0.03, 0.03, 12);
    s.box("shell", 0x15171a, [0.29, 2.36, 0], [0.5, 0.66, 0.035], 0.012);
    s.box("plain", 0x9b9a94, [0, 0.03, 0], [0.34, 0.08, 0.34], 0.02);
    post = s.build();
  }
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 512;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#15171a";
  ctx.fillRect(0, 0, 384, 512);
  ctx.fillStyle = "#cfb66c";
  ctx.fillRect(0, 0, 384, 190);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#15171a";
  ctx.font = "800 130px Arial, sans-serif";
  ctx.fillText("BUS", 192, 102);
  ctx.fillStyle = "#fff";
  let px = 74;
  ctx.font = `700 ${px}px Arial, sans-serif`;
  px = Math.min(px, (px * 340) / ctx.measureText(name).width);
  ctx.font = `700 ${px}px Arial, sans-serif`;
  ctx.fillText(name, 192, 290);
  ctx.fillStyle = "#cfb66c";
  ctx.font = "600 42px Arial, sans-serif";
  ctx.fillText("Campus Loop", 192, 415);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const group = new Group();
  group.name = "bus-stop";
  group.add(meshes(post));
  const material = dimmed(new MeshBasicMaterial({ map, color: 0xb8b8b8 }));
  for (const side of [0, 1]) {
    const face = new Mesh(new PlaneGeometry(0.47, 0.627), material);
    face.position.set(0.29, 2.36, side ? 0.019 : -0.019);
    face.rotation.y = side ? 0 : Math.PI;
    group.add(face);
  }
  return group;
}
