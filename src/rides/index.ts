import { type LoadingManager, MathUtils, Matrix4, type PerspectiveCamera, Quaternion, Vector3 } from "three";
import perimeter from "../../data/processed/boulder/main-campus/core/perimeter.json";
import plazasRaw from "../../data/processed/boulder/main-campus/grounds/plazas.geojson?raw";
import { type CampusWorld, roads } from "../campus.ts";
import { surfaces } from "../districts.ts";
import { CHASE, landingPoint, travelTarget, WALK_LIMITS } from "../motion.ts";
import type { createPeople } from "../people.ts";
import type { createStudent } from "../student.ts";
import { hints, keyName } from "../screens/hintArea.ts";
import type { Rank } from "../screens/hints.ts";
import { reducedMotion } from "../screens/settings.ts";
import { grassWash } from "../surfaces/index.ts";
import type { Ride, Steering, Walker } from "../walk.ts";
import type { GeoCollection, PlazaProps } from "../worlds/boulder/main-campus/grounds/types.ts";
import { bike as cycling, createBike, rock } from "./bike.ts";
import { createBikeModel } from "./bikeModel.ts";
import { createBoardModel, deckHeight } from "./boardModel.ts";
import { bus, busStops } from "./busDriver.ts";
import { floorAt, seats } from "./busModel.ts";
import { createRideCamera } from "./camera.ts";
import { createCar, wayOut } from "./car.ts";
import { createCarModel } from "./carModel.ts";
import { coloradoAvenue, nearestCarStart } from "./carStart.ts";
import { rideChoices } from "./choices.ts";
import { courtesy, createStillness } from "./courtesy.ts";
import { createDownwash } from "./downwash.ts";
import { type Coach, createFleet, doorway } from "./fleet.ts";
import { type Crown, createRoofs, crownOf, pavedDepth } from "./ground.ts";
import { board as pace, createHoverboard, type RideInput } from "./hoverboard.ts";
import { createJetpack, jet } from "./jetpack.ts";
import { createJetpackModel, onBack } from "./jetpackModel.ts";
import { parkingSpots } from "./parked.ts";
import { atRail, driving, footing, hang, onBike, onBoard, onJetpack, onScooter, onSeat, onSkateboard } from "./pose.ts";
import { mappedRoads } from "./roads.ts";
import { roofSurvey } from "./roofs.ts";
import type { Point } from "./route.ts";
import { createScooter, scooter as pedal } from "./scooter.ts";
import { createScooterModel, footrest } from "./scooterModel.ts";
import { createSkateboard, skate, type Trick } from "./skateboard.ts";
import { createSkateboardModel } from "./skateboardModel.ts";

// Ways to get across campus faster than on foot: boards, scooters, a
// jetpack and the campus bus. This file joins them to the walker, the keys and the camera.
// How each one moves is in its own module.

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Eye height over the floor, standing and on a seat. */
const STANDING = 1.64,
  SEATED = 1.2;
const REACH = 2.4;
/** Milliseconds per frame for the roof survey. Give it longer behind the title or while waiting to fly. */
const SLICE = 3.5,
  LONG_SLICE = 12;

type Key = readonly [key: string, does: string, run?: () => void];

export function createRides(world: CampusWorld, walker: Walker, figure: ReturnType<typeof createStudent>, canvas: HTMLCanvasElement, people: Pick<ReturnType<typeof createPeople>, "places">) {
  const { scene } = world;
  const student = figure.group;
  const reduced = reducedMotion;

  // Ground
  const roadMap = mappedRoads(perimeter.roads, roads, surfaces.streets);
  const streets = pavedDepth(roadMap.values());
  const plazas = JSON.parse(plazasRaw) as GeoCollection<PlazaProps>;
  const walks = pavedDepth(
    [
      ...roads.features
        .filter(({ properties: p }) => !p.tunnel && (p.class === "path" || p.class === "cycle"))
        .map(({ geometry, properties }) => ({ line: geometry.coordinates as number[][], width: properties.width_m })),
      ...surfaces.streets.filter((s) => s.kind !== "road"),
    ],
    plazas.features.map(({ geometry }) => (geometry.coordinates as number[][][])[0]),
  );
  const pavedAt = (x: number, z: number) => Math.max(streets(x, z), walks(x, z));
  const height = (x: number, z: number) => world.elevationAt(x, z);
  const roofs = createRoofs(WALK_LIMITS);
  const survey = roofSurvey(world.solids)(roofs, walker.outdoorHeight);
  let surveyed = false;

  const fleet = createFleet(scene, height, streets);
  const crowd: Point[] = [];
  /** The same for the buses, with where people will be in a moment. Nobody on foot looks out for a bus. */
  const traffic: Point[] = [];
  const isStill = createStillness();
  const posts = Array.from({ length: 24 }, () => ({ x: 1e9, z: 1e9, r: 0.3 }));
  const crowns: Crown[] = [];
  let crownsAt = { x: Infinity, z: Infinity };

  /** The highest solid thing over a point, with the buses. */
  const solidTop = (x: number, z: number, reach = 0) => Math.max(roofs.topAt(x, z, reach), fleet.topAt(x, z, reach));
  /** The same with the people who move about. */
  function topAt(x: number, z: number, reach: number) {
    let top = solidTop(x, z, reach);
    for (const p of crowd) if (Math.hypot(p.x - x, p.z - z) < reach + 0.4) top = Math.max(top, height(p.x, p.z) + 1.9);
    return top;
  }
  const ground = { rings: world.rings, nearTrunks: world.nearTrunks, elevationAt: height, roofs: { topAt }, crowns, pavedAt };

  const lots = pavedDepth([], [...surfaces.parking, ...perimeter.parking.map(p => p.ring)]);
  const car = createCar({ ...ground, streetAt: (x, z) => Math.max(streets(x, z), lots(x, z)) });
  let sedan: Awaited<ReturnType<typeof createCarModel>> | undefined;
  let carFailed = false;
  const parked = [-1.47, 0, 1.47].map(back => ({ x: 1e9, z: 1e9, r: 0.95, back }));
  const besideCar = () => parked.some(p => Math.hypot(p.x - walker.position.x, p.z - walker.position.z) < 2.3);
  const dash = document.getElementById("driveMeter")!;
  const dial = dash.querySelector("b")!, readout = dash.querySelector("small")!;
  const ridesButton = document.getElementById("rides")!;
  const menuRides = document.getElementById("menuRides")!;
  const menuDrive = document.getElementById("menuDrive") as HTMLButtonElement;

  // Z only opens the picker on foot. On the bus, E requests a stop instead.
  function rideButtons() {
    ridesButton.hidden = !!mode;
    menuRides.querySelector("span")!.textContent = mode === "bus" ? "Bus stop" : mode === "car" ? "Park" : mode ? "Step off" : "Rides";
    menuRides.querySelector("kbd")!.textContent = keyName(mode === "bus" ? "E" : "Z");
    menuDrive.querySelector("span")!.hidden = !!mode || !sedan;
  }

  // The first playable frame starts this work. Finishing it never changes the player's ride.
  /** Returns the M3 once it stands in the scene, still hidden, or nothing if it did not arrive. */
  async function loadCar(manager: LoadingManager) {
    try {
      const model = await createCarModel(height, manager);
      scene.add(model.group, model.tracks);
      sedan = model;
      menuDrive.disabled = false;
      menuDrive.querySelector("small")!.hidden = true;
      rideButtons();
      return model.group;
    } catch (error) {
      carFailed = true;
      menuDrive.querySelector("small")!.textContent = "Unavailable";
      console.warn("M3 is unavailable", error);
    }
  }

  // Hoverboard
  const board = createHoverboard(ground);
  const boardModel = createBoardModel();
  boardModel.group.rotation.order = "YXZ";
  boardModel.group.visible = false;
  scene.add(boardModel.group);

  const skateboard = createSkateboard(ground, (words) => say(words, 2.2));
  const skateModel = createSkateboardModel();
  skateModel.group.visible = false;
  scene.add(skateModel.group);

  const bike = createBike(ground);
  const bikeModel = createBikeModel().create();
  bikeModel.group.rotation.order = "YXZ";
  bikeModel.group.visible = false;
  scene.add(bikeModel.group);

  // Jetpack. On the ground the walker walks and runs as ever, and the pack only carries in the air and on roofs.
  /** Heads to fly over. */
  function headsAt(x: number, z: number) {
    for (const p of crowd) if (Math.hypot(p.x - x, p.z - z) < 1.2) return height(p.x, p.z) + 1.9;
    return -Infinity;
  }
  /** The field at Folsom: inside a building on the map, and yet open to the sky. */
  const yard = (x: number, z: number) => surveyed && !!walker.indoors.placeAt(x, z) && solidTop(x, z) < height(x, z) + 1;
  const jetpack = createJetpack({ ...ground, roofs: { topAt: solidTop }, standAt: roofs.standAt, yard, headsAt });
  const packs = createJetpackModel();
  const pack = packs.create();
  pack.group.matrixAutoUpdate = pack.group.visible = pack.light.visible = false;
  const downwash = createDownwash();
  scene.add(pack.group, pack.light, downwash.group);
  const wearing: Ride = { grounded: true, steer: (keys) => steer(keys) };
  /** How far the walker went in the last frame, in metres a second, for a running start. */
  const stride = { x: 0, z: 0 };

  // Scooters: those parked about campus, and one more that comes when called.
  const scooter = createScooter(ground);
  const makeScooter = createScooterModel();
  function stand(at: Point & { yaw: number }, shown = true) {
    const model = makeScooter.create();
    model.group.rotation.order = "YXZ";
    scene.add(model.group);
    const item = { model, x: 0, z: 0, yaw: 0, shown };
    park(item, at.x, at.z, at.yaw);
    return item;
  }
  type Stand = { model: ReturnType<typeof makeScooter.create>; x: number; z: number; yaw: number; shown: boolean };
  function park(item: Stand, x: number, z: number, yaw: number) {
    Object.assign(item, { x, z, yaw });
    const { group } = item.model;
    const nose = height(x - Math.sin(yaw) * 0.46, z - Math.cos(yaw) * 0.46),
      tail = height(x + Math.sin(yaw) * 0.46, z + Math.cos(yaw) * 0.46);
    group.position.set(x, (nose + tail) / 2, z);
    // It rests on its stand, which is on the left.
    group.rotation.set(Math.atan2(nose - tail, 0.92), yaw, 0.09);
    item.model.setParked(true);
    item.model.setSteer(0.32);
    item.model.setBrake(false);
  }
  const scooters = parkingSpots({ rings: world.rings, trunks: world.trunks, elevationAt: height, walkAt: walks, streetAt: streets }).map((spot) => stand(spot));
  const spare = stand({ x: 0, z: 0, yaw: 0 }, false);
  scooters.push(spare);
  let mount: Stand | undefined;
  /** Coming down by itself, to let the rider off on the ground. */
  let dropping = false;

  student.rotation.order = "YXZ";
  const trunks: typeof world.trunks = [];
  const view = createRideCamera({ ...world, nearTrunks: trunks, elevationAt: height, topAt }, reduced);

  let mode: "car" | "skateboard" | "board" | "bike" | "scooter" | "jetpack" | "bus" | undefined;
  let clock = 0;
  /** Seconds since getting on, for the hints and the first step up. */
  let since = 0;
  let from = new Vector3();
  const last = new Vector3();
  let input: RideInput = { go: 0, steer: 0, fast: false, lift: 0 };
  let space = false,
    spaceTime = 0;
  let notice = "",
    noticeEnds = 0;
  /** Away from the edge of the map, where everyone stops without a wall to be seen. */
  let inland = true;
  /** When the strip of rides closes by itself, or 0. */
  let picking = 0;

  // Looking about. The view follows the ride, and drifts back after a look to the side.
  let offset = 0,
    seenYaw = 0,
    rested = 0;
  function follow(heading: number, moving: boolean, dt: number) {
    const looked = wrap(walker.yaw - seenYaw);
    offset = wrap(offset + looked);
    rested = Math.abs(looked) > 1e-4 ? 0 : rested + dt;
    if (moving && rested > 1.1) offset *= Math.exp(-1.7 * dt);
    const turn = wrap(heading + offset - walker.yaw) * (reduced.matches ? 1 : 1 - Math.exp(-6 * dt));
    seenYaw = walker.yaw + turn;
    return turn;
  }
  function begin(kind: NonNullable<typeof mode>, heading: number) {
    mode = kind;
    rideButtons();
    since = picking = noticeEnds = 0;
    from.copy(walker.position);
    last.copy(walker.position);
    offset = wrap(walker.yaw - heading);
    seenYaw = walker.yaw;
    rested = 0;
    figure.hold(ridden, kind === "car" ? 0 : undefined);
  }
  /** Glide from where the walker stood onto the ride. */
  function ease(x: number, y: number, z: number, turn: number) {
    const t = reduced.matches ? 1 : MathUtils.smoothstep(since, 0, 0.32);
    last.set(MathUtils.lerp(from.x, x, t), MathUtils.lerp(from.y, y, t), MathUtils.lerp(from.z, z, t));
    return { x: last.x, y: last.y, z: last.z, turn };
  }
  const steer = ({ forward, right, fast }: Steering) => {
    input = { go: Math.sign(forward), steer: Math.sign(right), fast, lift: 0 };
  };
  function say(text: string, seconds = 3) {
    notice = text;
    noticeEnds = clock + seconds;
  }

  /** The player's wish, with care for the people ahead. */
  function among(ride: { x: number; z: number; yaw: number; speed: number }): RideInput {
    if (input.go <= 0) return input;
    return { ...input, ...courtesy(ride, crowd, input.steer, (x, z) => !landsClear(x, z)) };
  }
  const indoors = () => !!walker.inside && !yard(walker.position.x, walker.position.z);
  function aloft() {
    const { on, x, z } = jetpack.state;
    return mode === "jetpack" ? on === "air" || (on === "roof" && !yard(x, z)) : mode === "board" && board.state.flying;
  }
  /** In a building with rooms or on its field, where most rides stay out. Over its roof, `swap` says to come down. */
  const housed = () => !!walker.inside && !aloft();
  /** Leave one ride for another. False if that has to wait. */
  function swap() {
    if (mode === "bus") return false;
    if (aloft()) say("Come down first");
    else if (mode) stepOff();
    return !mode;
  }
  function drive(startAt: "nearest" | "colorado" | "parked" = "nearest") {
    if (!sedan) return say(carFailed ? "The M3 is unavailable" : "The M3 is still loading");
    if (housed()) return say("Go outside to drive");
    if (mode === "bus") return say("Get off the bus to drive");
    if (mode !== "car" && !swap()) return;
    const { x, z } = walker.position;
    // Use the same clearance checks on Colorado Avenue in case a bus is passing.
    const from = startAt === "colorado" ? coloradoAvenue : { x, z, yaw: walker.yaw };
    const start = startAt === "parked" ? car.state : nearestCarStart(from, roadMap.values(), {
      rings: world.rings, streetAt: streets, elevationAt: height,
      trunks: [...world.trunks, ...fleet.guard, ...crowd.map(p => ({ x: p.x, z: p.z, r: 0.4 }))],
    });
    if (!start) return say("No clear road found");
    for (const p of parked) p.x = p.z = 1e9;
    walker.teleport(start.x, start.z, start.yaw, -0.016);
    car.place(start);
    sedan.clearTracks();
    space = false;
    spaceTime = -Infinity;
    walker.ride = {
      chase: 7.9, grounded: true, steer,
      carry(dt) {
        // Keep a quick handbrake tap even when both key events land between frames.
        car.update(dt, input, space || clock - spaceTime < 0.12);
        const { x, y, z, yaw, slip, speed } = car.state;
        last.set(x, y, z);
        const angle = Math.round(Math.abs(slip) * 180 / Math.PI);
        const mph = String(Math.round(Math.abs(speed) * 2.23694));
        const label = angle >= 9 ? "Drift " + angle + "°" : speed < 0 ? "Reverse" : !car.state.asphalt ? "Off road" : "M3 Competition";
        if (dial.textContent !== mph) dial.textContent = mph;
        if (readout.textContent !== label) readout.textContent = label;
        // Follow the direction of travel through a slide, with a small bias
        // toward the bonnet so catching the rear barely swings the camera.
        return { x, y, z, turn: follow(yaw - slip * 0.9, Math.abs(speed) > 0.5, dt) };
      },
    };
    if (!walker.ride) return;
    dash.hidden = false;
    begin("car", start.yaw);
    view.cut();
  }

  function rideSkateboard() {
    if (!swap()) return;
    skateboard.place(walker.position.x, walker.position.z, walker.yaw);
    walker.ride = {
      chase: CHASE,
      grounded: true,
      steer,
      carry(dt) {
        skateboard.update(dt, { ...among(skateboard.state), manual: walker.keys.has("KeyC") });
        const { x, y, z, yaw, speed } = skateboard.state;
        // Ease only the step up. An immediate pop still carries the camera with it.
        const rise = reduced.matches ? 1 : MathUtils.smoothstep(since, 0, 0.2);
        last.set(x, y + skate.deck * rise, z);
        return { x, y: last.y, z, turn: follow(yaw, speed > 1.5, dt) };
      },
    };
    if (!walker.ride) return;
    begin("skateboard", walker.yaw);
    skateModel.group.visible = true;
  }

  function rideBoard() {
    if (!swap()) return;
    board.place(walker.position.x, walker.position.z, walker.yaw);
    walker.ride = {
      chase: CHASE,
      grounded: true,
      steer,
      carry(dt) {
        const held = space && clock - spaceTime > 0.24;
        const lift = walker.keys.has("KeyC") ? -1 : held && surveyed ? 1 : 0;
        board.update(dt, { ...(board.state.flying ? input : among(board.state)), lift });
        const { x, y, z, yaw, speed } = board.state;
        return ease(x, y + deckHeight, z, follow(yaw, Math.abs(speed) > 1.5, dt));
      },
    };
    if (!walker.ride) return;
    begin("board", walker.yaw);
    boardModel.group.visible = true;
  }

  function rideBike() {
    if (!swap()) return;
    const { x, z } = walker.position;
    if (!landsClear(x, z)) return say("There is no room for a bike here");
    bike.place(x, z, walker.yaw);
    walker.ride = {
      chase: CHASE,
      grounded: true,
      steer,
      carry(dt) {
        bike.update(dt, among(bike.state));
        const { x, y, z, yaw, speed } = bike.state;
        return ease(x, y, z, follow(yaw, Math.abs(speed) > 1.5, dt));
      },
    };
    if (!walker.ride) return;
    begin("bike", walker.yaw);
    bikeModel.group.visible = true;
  }

  function wearJetpack() {
    if (!swap()) return;
    const { x, z } = walker.position;
    const open = yard(x, z);
    if (walker.inside && !open) return say("Go outside to fly");
    // The doors shut behind a rider, and on the field that comes first.
    walker.indoors.locked = true;
    space = false; // A jump held before putting on the pack is not a request to fly.
    jetpack[open ? "perch" : "place"](x, z, walker.yaw);
    wearing.carry = open ? fly : undefined;
    walker.ride = wearing;
    begin("jetpack", walker.yaw);
    if (!open) figure.hold(null);
    pack.group.visible = true;
  }
  function cancelTakeoff() {
    if (mode === "jetpack" && !surveyed) space = false;
  }
  /** Off the ground with a run, or back in charge on the way down. */
  function takeOff() {
    if (!surveyed) return;
    if (dropping) {
      dropping = false;
      jetpack.stay();
    }
    if (wearing.carry) return;
    const { x, z } = walker.position;
    jetpack.place(x, z, walker.yaw);
    jetpack.lift(stride.x, stride.z);
    wearing.carry = fly;
    figure.hold(ridden, 0.12);
    view.cut();
  }
  function fly(dt: number) {
    const up = walker.keys.has("KeyC") ? -1 : space ? 1 : 0;
    jetpack.update(dt, { ...input, lift: up, heading: walker.yaw });
    const { x, y, z, on, turn } = jetpack.state;
    last.set(x, y, z);
    if (on === "ground") {
      wearing.carry = undefined;
      noticeEnds = 0;
      figure.hold(null, 0.3);
    }
    return { x, y, z, turn: on === "air" ? turn * dt : 0 };
  }

  /** The jets blow dust and clippings about and press the grass down. */
  function blow(dt: number, { x, y, z, yaw }: { x: number; y: number; z: number; yaw: number }, floor: number, thrust: number) {
    const near = Math.max(0, 1 - (y - floor) / 6),
      force = reduced.matches ? 0 : thrust * near * near;
    const grows = force > 0 && floor < height(x, z) + 0.3 && pavedAt(x, z) < 0;
    x += Math.sin(yaw) * 0.3;
    z += Math.cos(yaw) * 0.3;
    downwash.blow(dt, x, floor, z, force, grows);
    return { x, z, force };
  }
  function blowAbout(dt: number) {
    const { x, z, force } = blow(dt, jetpack.state, jetpack.state.floor, mode === "jetpack" && wearing.carry ? jetpack.state.thrust : 0);
    grassWash.value.set(x, z, force, 0);
  }

  function rideScooter(item: Stand) {
    if (mode) return;
    scooter.place(item.x, item.z, item.yaw);
    walker.ride = {
      chase: CHASE,
      grounded: true,
      steer,
      carry(dt) {
        scooter.update(dt, among(scooter.state));
        const { x, y, z, yaw, speed } = scooter.state;
        return ease(x, y + footrest, z, follow(yaw, Math.abs(speed) > 1.5, dt));
      },
    };
    if (!walker.ride) return;
    begin("scooter", item.yaw);
    mount = item;
    item.shown = true;
    item.model.setParked(false);
  }
  /** Bring a scooter here, or take the one that is already beside the player. */
  function callScooter() {
    if (!swap()) return;
    const { x, z } = walker.position;
    const near = nearestScooter();
    if (near) return rideScooter(near);
    if (!landsClear(x, z)) return say("There is no room for a scooter here");
    park(spare, x, z, walker.yaw);
    rideScooter(spare);
  }
  const landsClear = (x: number, z: number) => {
    const p = landingPoint(x, z, ground);
    return Math.hypot(p.x - x, p.z - z) < 0.05;
  };
  function nearestScooter() {
    const { x, z } = walker.position;
    let best: Stand | undefined,
      away = REACH;
    for (const item of scooters) {
      const d = item.shown ? Math.hypot(item.x - x, item.z - z) : Infinity;
      if (d < away) [best, away] = [item, d];
    }
    return best;
  }

  function stepOff() {
    if (mode === "car" && sedan) {
      const { x, z, yaw } = car.state;
      const out = wayOut(car.state, landsClear);
      finish();
      car.place({ x, z, yaw });
      sedan.draw(car.state);
      sedan.hideLights();
      for (const p of parked) {
        p.x = x + Math.sin(yaw) * p.back;
        p.z = z + Math.cos(yaw) * p.back;
      }
      walker.teleport(out.x, out.z, yaw);
      return;
    }
    if (aloft()) {
      if (mode === "board") board.land();
      else jetpack.land();
      dropping = true;
      return;
    }
    if (mode === "scooter" && mount) {
      // Leave it to the left if there is room, or underfoot.
      const { x, z, yaw } = scooter.state;
      const left = { x: x - Math.cos(yaw) * 0.55, z: z + Math.sin(yaw) * 0.55 };
      const spot = landsClear(left.x, left.z) ? left : { x, z };
      park(mount, spot.x, spot.z, yaw);
      mount = undefined;
    }
    finish();
  }
  function finish() {
    cancelTakeoff();
    walker.ride = null;
    figure.hold(null, mode === "car" ? 0 : undefined);
    if (mode === "car") {
      dash.hidden = true;
      sedan?.hide();
    }
    mode = undefined;
    rideButtons();
    leaving = dropping = false;
    boardModel.group.visible = false;
    skateModel.group.visible = bikeModel.group.visible = false;
    pack.group.visible = pack.light.visible = false;
    student.rotation.set(0, walker.yaw, 0);
    view.cut();
  }
  /** Get off before the map moves the player, since doors stay shut to a ride. A scooter stays behind where it is. */
  function leave() {
    picking = 0;
    if (!mode) return;
    if (mode === "scooter" && mount) park(mount, scooter.state.x, scooter.state.z, scooter.state.yaw);
    if (coach) coach.asked = false;
    mount = coach = path = after = undefined;
    finish();
  }

  /** How the player stands or sits on the ride. */
  function ridden(t: number) {
    if (reduced.matches) t = 0;
    if (mode === "car") return driving(t, car.state.steer);
    if (mode === "skateboard") return onSkateboard(skateboard.state, reduced.matches);
    if (mode === "board") {
      const s = board.state;
      const fast = Math.min(1, Math.abs(s.speed) / pace.boost);
      const crouch = 0.25 + 0.4 * fast - (s.airborne && s.rise > 0 ? 0.2 : 0) + Math.min(0.3, Math.abs(s.lean) * 0.6);
      return onBoard({ t, steer: MathUtils.clamp(-s.turn / 2, -1, 1), crouch, push: input.go * (1 - fast) });
    }
    if (mode === "bike") return onBike({ ...bike.state, ...bike.legs });
    if (mode === "jetpack") return onJetpack(t, jetpack.state);
    if (mode === "scooter") {
      const s = scooter.state;
      return onScooter(t, s.steer, Math.min(1, s.shake + (s.speed / pedal.fast) * 0.25 + (s.braking ? 0.3 : 0)));
    }
    if (seat !== undefined && !path) return onSeat()(t);
    const { speed, steer: wheel } = coach!.driver.state;
    const push = reduced.matches ? 0 : (Math.tan(wheel) / bus.wheelbase) * speed ** 2;
    return atRail(t, place.floor, MathUtils.clamp(push / 9.81, -0.3, 0.3));
  }

  // Bus
  let coach: Coach | undefined;
  /** Where the rider stands or sits, in bus coordinates. */
  const place = { x: 0, z: 1.9, floor: floorAt(1.9), face: 0 };
  let seat: number | undefined;
  let outside = false;
  let leaving = false;
  type Step = { x: number; z: number; out?: boolean };
  let path: { steps: Step[]; gone: number; done: () => void } | undefined;
  let eyeHeight = STANDING;
  let busYaw = 0;
  let faceTurn = 0;

  const spot = ({ x, z, out }: Step) => {
    const p = coach!.toWorld(x, floorAt(z), z);
    if (out) p.y = height(p.x, p.z);
    return p;
  };
  function walkTo(steps: Step[], done: () => void) {
    if (reduced.matches) steps = steps.slice(-1);
    path = { steps, gone: 0, done };
  }
  const doorOpen = ({ driver: { state } }: Coach) => state.door > 0.75 && state.phase !== "closing";
  function openDoor() {
    for (const item of fleet.coaches) {
      if (!doorOpen(item)) continue;
      const q = item.toBus(walker.position);
      for (const door of [doorway.front, doorway.rear])
        if (q.x > bus.width / 2 - 0.2 && q.x < bus.width / 2 + 2.6 && Math.abs(q.z - door.z) < 1.5) return { coach: item, door };
    }
  }
  function getOn(item: Coach, z: number) {
    coach = item;
    const front = z < 0;
    busYaw = item.driver.state.yaw;
    faceTurn = 0;
    outside = false;
    leaving = false;
    seat = undefined;
    walker.ride = { chase: CHASE, grounded: true, steer, carry: carryOnBus };
    if (!walker.ride) {
      coach = undefined;
      return;
    }
    begin("bus", item.driver.state.yaw);
    const q = item.toBus(walker.position);
    const start: Step = { x: q.x, z: q.z, out: true };
    const end = { x: 0, z: front ? 1.9 : 3.9 };
    walkTo(
      front
        ? [start, { x: 1.75, z: -1.55, out: true }, { x: 1.12, z: -1.55 }, { x: 0.5, z: -1.5 }, { x: 0.24, z: -0.5 }, { x: 0, z: 0.6 }, end]
        : [start, { x: 1.75, z: 5.15, out: true }, { x: 1.12, z: 5.15 }, { x: 0.35, z: 5.15 }, { x: 0, z: 4.6 }, end],
      () => {},
    );
    Object.assign(place, { ...end, floor: floorAt(end.z), face: 0 });
    // Look down the bus, away from the driver.
    faceTurn = wrap(busYaw + (front ? Math.PI : 0) - walker.yaw);
  }
  function getOff() {
    if (!coach || leaving) return;
    leaving = true;
    coach.asked = false;
    outside = false;
    const z = place.z;
    const rear = z > 2.6;
    const aisle: Step[] = seat === undefined ? [{ x: place.x, z }] : [{ x: place.x, z }, { x: 0, z: z - 0.15 }];
    seat = undefined;
    walkTo(
      rear
        ? [...aisle, { x: 0, z: 5.0 }, { x: 0.35, z: 5.15 }, { x: 1.12, z: 5.15 }, { x: 1.7, z: 5.15, out: true }, { x: 2.5, z: 5.15, out: true }]
        : [...aisle, { x: 0, z: 0.6 }, { x: 0.24, z: -0.5 }, { x: 0.5, z: -1.5 }, { x: 1.12, z: -1.55 }, { x: 1.7, z: -1.55, out: true }, { x: 2.5, z: -1.55, out: true }],
      () => {
        const { x, z: far } = last;
        // Look along the bus, with the camera on the open side.
        const yaw = coach!.driver.state.yaw + 0.5;
        coach = undefined;
        finish();
        walker.teleport(x, far, yaw, 0.06);
      },
    );
    faceTurn = wrap(coach.driver.state.yaw - Math.PI / 2 - walker.yaw);
  }
  /** Whether somebody's head is in the way just in front of a seat. */
  const hidden = ({ taken }: Coach, s: Point) => [...taken].some((i) => s.z - seats[i].z > 0.1 && s.z - seats[i].z < 1.1 && Math.abs(s.x - seats[i].x) < 0.6);
  function sitOrStand() {
    if (!coach || path) return;
    if (seat !== undefined) {
      seat = undefined;
      const z = Math.min(8.6, place.z - 0.1);
      walkTo([{ x: place.x, z: place.z }, { x: 0, z }], () => {});
      Object.assign(place, { x: 0, z, floor: floorAt(z), face: 0 });
      return;
    }
    let best = -1,
      away = Infinity;
    for (const [i, s] of seats.entries()) {
      // A window seat that faces forward with a clear view, unless another is much nearer. The front row looks at a screen.
      if (coach.taken.has(i)) continue;
      const d = Math.abs(s.z - place.z) - (Math.abs(s.x) > 0.8 ? 0.2 : 0) + (s.face ? 2.5 : 0) + (hidden(coach, s) ? 1.4 : 0) + (s.z < 1.6 ? 1.2 : 0);
      if (d < away) [best, away] = [i, d];
    }
    if (best < 0) return;
    const s = seats[best];
    walkTo([{ x: place.x, z: place.z }, { x: 0, z: s.z - 0.1 }, { x: s.x, z: s.z }], () => {});
    seat = best;
    Object.assign(place, { x: s.x, z: s.z, floor: s.floor, face: s.face });
    faceTurn = wrap(coach.driver.state.yaw + s.face - walker.yaw);
  }

  function carryOnBus(dt: number) {
    const { state } = coach!.driver;
    let turn = wrap(state.yaw - busYaw);
    busYaw = state.yaw;
    if (faceTurn) {
      const part = reduced.matches ? faceTurn : faceTurn * (1 - Math.exp(-4 * dt));
      // Stop helping as soon as the player looks around.
      if (Math.abs(wrap(walker.yaw - seenYaw)) > 0.002) faceTurn = 0;
      else {
        faceTurn = Math.abs(faceTurn - part) < 0.01 ? 0 : faceTurn - part;
        turn += part;
      }
    }
    seenYaw = walker.yaw + turn;
    // The driver waits for anybody in the doorway.
    if (leaving && state.phase === "waiting") state.timer = Math.min(state.timer, bus.dwell - 1.5);
    if (path) {
      const { steps } = path;
      path.gone += dt * 1.9;
      let left = path.gone;
      let i = 1;
      let span = 0;
      for (; i < steps.length; i++) {
        span = Math.hypot(steps[i].x - steps[i - 1].x, steps[i].z - steps[i - 1].z);
        if (left < span) break;
        left -= span;
      }
      if (i >= steps.length) {
        last.copy(spot(steps[steps.length - 1]));
        const { done } = path;
        path = undefined;
        // Getting off changes the ride, so let this frame finish first.
        if (leaving) after = done;
        else done();
      } else last.copy(spot(steps[i - 1])).lerp(spot(steps[i]), left / span);
    } else {
      if (input.go && seat !== undefined) sitOrStand();
      else if (seat === undefined && (input.go || input.steer)) {
        const v = travelTarget(walker.yaw - state.yaw, input.go, input.steer, 1.5);
        place.z = MathUtils.clamp(place.z + v.z * dt, -0.2, 8.6);
        place.x = place.z < 0.4 ? 0.24 : 0;
        place.floor = floorAt(place.z);
      }
      const p = coach!.toWorld(place.x, place.floor, place.z);
      // Climb the step at the back instead of jumping it.
      last.set(p.x, Math.abs(p.y - last.y) > 0.6 ? p.y : MathUtils.damp(last.y, p.y, 12, dt), p.z);
    }
    if (coach!.asked && doorOpen(coach!)) getOff();
    return { x: last.x, y: last.y, z: last.z, turn };
  }
  let after: (() => void) | undefined;

  // Keys
  function act() {
    if (mode === "bus") {
      if (!coach || leaving) return;
      if (doorOpen(coach)) getOff();
      else {
        coach.asked = !coach.asked;
        say("");
      }
    } else if (mode) stepOff();
    else {
      if (besideCar()) return drive("parked");
      const open = openDoor();
      if (open) return getOn(open.coach, open.door.z);
      const near = nearestScooter();
      if (near) rideScooter(near);
    }
  }
  function toggleSkateboard() {
    if (mode === "bus") return;
    if (mode === "skateboard") stepOff();
    else if (housed()) say("Go outside to ride");
    else rideSkateboard();
  }
  /** The strip that Z opens. A digit or a click picks one. */
  const choices = { jetpack: wearJetpack, board: rideBoard, bike: rideBike, scooter: callScooter, skateboard: rideSkateboard, car: drive };
  function pick(n: number) {
    picking = 0;
    const [kind] = rideChoices[n];
    if (housed() && !(kind === "jetpack" && !indoors())) say("Go outside to ride");
    else choices[kind]();
  }
  const pop = (n: number, trick?: Trick) => () => {
    if (picking) pick(n);
    else if (mode === "car" && n === 0) drive("colorado");
    else if (trick && mode === "skateboard") skateboard.hop(trick);
  };
  const keys: Record<string, () => void> = {
    Digit1: pop(0, "ollie"),
    Digit2: pop(1, "heelflip"),
    Digit3: pop(2, "shove"),
    Digit4: pop(3, "tre"),
    Digit5: pop(4),
    Digit6: pop(5),
    KeyZ() {
      if (mode === "bus") return;
      if (mode) stepOff();
      else if (indoors()) say("Go outside to ride");
      else picking = picking ? 0 : clock + 14;
    },
    KeyX: toggleSkateboard,
    KeyB() {
      if (mode === "bus") return;
      if (mode === "board") stepOff();
      else if (housed()) say("Go outside to ride");
      else rideBoard();
    },
    KeyT() {
      if (mode === "scooter") stepOff();
      else if (mode === "bus") return;
      else if (housed()) say("Go outside to ride");
      else callScooter();
    },
    KeyE: act,
    KeyF: () => mode === "bus" && !leaving && sitOrStand(),
    KeyV() {
      if (mode !== "bus" || path) return;
      outside = !outside;
      view.cut();
    },
    Space() {
      space = true;
      spaceTime = clock;
      if (mode === "board") board.hop();
      if (mode === "bike") bike.hop();
      if (mode === "skateboard") skateboard.hop();
      if (mode === "jetpack") takeOff();
    },
  };
  const playing = () => document.body.classList.contains("playing") && !canvas.inert;
  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.code === "Escape") return cancelTakeoff();
    if (event.repeat || !(event.code in keys) || !playing()) return;
    if (event.target instanceof HTMLElement && event.target.closest("dialog[open], input, textarea, select, button:focus-visible")) return;
    keys[event.code]();
  });
  window.addEventListener("keyup", (event) => event.code === "Space" && (space = false));
  document.addEventListener("visibilitychange", cancelTakeoff);
  document.addEventListener("focusin", (event) => {
    if (event.target !== canvas) cancelTakeoff();
  });
  for (const type of ["blur", "pagehide"]) window.addEventListener(type, () => {
    space = false;
    spaceTime = -Infinity;
  });

  // Hint
  function hint() {
    const { x, z } = walker.position;
    const edge = Math.min(x - WALK_LIMITS.left, WALK_LIMITS.right - x, z - WALK_LIMITS.top, WALK_LIMITS.bottom - z);
    if (edge < 5.5 && inland) say("The map ends here");
    inland = edge > (inland ? 5.5 : 30);
    let words = clock < noticeEnds ? notice : "";
    let list: Key[] = [];
    let rank: Rank = words ? "notice" : mode ? "ride" : "action";
    const early = since < 9;
    const door = walker.indoors.places.some((p) => p.distance(x, z) < 3.5);
    if (picking) {
      if (clock > picking || indoors()) picking = 0;
      // Buttons for the mouse too, before anything else that could be said.
      else return hints.put("ride", "notice", { keys: [...rideChoices.map(([, does], n) => ({ key: String(n + 1), does, run: () => pick(n) })), { key: "Z", does: "Close", run: keys.KeyZ }] });
    }
    if (mode === "car") {
      if (!words) {
        if (early) list.push(["W A S D", "Drive"], ["Shift", "Faster"]);
        list.push(["Space", "Drift"], ["1", "Colorado Ave", keys.Digit1], ["E", "Park"]);
      }
    } else if (mode === "jetpack") {
      const { on, landing, low } = jetpack.state;
      // Beside the key of game day, not under it.
      if (on !== "ground" && !words) rank = "action";
      if (!surveyed && (space || !door)) {
        words ||= "Preparing for flight…";
        list = space ? [["Space", "Keep holding"]] : [["Hold Space", "Fly when ready"], ["Z", "Take it off"]];
      } else if (landing) list = [["Space", "Keep flying"]], (words ||= "Bringing you down");
      else if (on === "roof") list = [["Hold Space", "Take off"], ["Z", yard(x, z) ? "Take it off" : "Land and take it off"]];
      else if (on === "air") list = early || low > 0 ? [["Hold Space", "Climb"], ["C", "Come down"], ["Shift", "Burst"]] : [["C", "Come down"], since < 20 ? ["Shift", "Burst"] : ["Z", "Land and take it off"]];
      else if (door) list = [["Z", "Take it off to go inside"]];
      else list = early ? [["Hold Space", "Fly"], ["Z", "Take it off"]] : [["Hold Space", "Fly"]];
    } else if (mode === "board") {
      if (board.state.landing) words = "Coming down to let you off";
      else if (board.state.flying) list = early || board.state.y - height(x, z) < 6 ? [["Hold Space", "Climb"], ["C", "Come down"]] : [["C", "Come down"], ["B", "Land and step off"]];
      else if (door) list = [["B", "Step off to go inside"]];
      else if (early) list = [["Space", surveyed ? "Hop, hold to climb" : "Hop"], ["Shift", "Faster"], ["B", "Step off"]];
    } else if (mode === "skateboard") {
      const { balancing, balance } = skateboard.state;
      if (balancing) list = [balance > 0.3 ? ["W", "Lean forward"] : balance < -0.3 ? ["S", "Lean back"] : ["Let go of C", "Set down"]];
      else if (door) list = [["X", "Step off to go inside"]];
      else if (early) list = [["W", "Push"], ["S", "Brake"], ["Space", "Kickflip"], ["X", "Step off"]];
      else if (since < 17) list = [["1", "Ollie"], ["2", "Heelflip"], ["3", "Shove-it"], ["4", "360 flip"]];
      else if (since < 25) list = [["Tap again in the air", "Clean catch"], ["Hold C", "Manual"]];
    } else if (mode === "bike") {
      if (door) list = [["Z", "Step off to go inside"]];
      else if (early) list = [["W", "Pedal"], ["S", "Brake"], ["Shift", "Sprint"], ["Space", "Hop"], ["Z", "Step off"]];
    } else if (mode === "scooter") {
      if (door) list = [["E", "Step off to go inside"]];
      else if (early) list = [["W", "Go"], ["S", "Brake"], ["Shift", "Faster"], ["E", "Step off"]];
    } else if (mode === "bus" && coach && !leaving) {
      const { next, phase } = coach.driver.state;
      const { short } = busStops[next];
      const here = phase !== "driving" && phase !== "closing";
      const sit: Key[] = path ? [] : [["F", seat === undefined ? "Sit" : "Stand"], ["V", outside ? "Look from inside" : "Look from outside"]];
      const ahead = phase === "closing" ? busStops[(next + 1) % busStops.length].short : short;
      if (here) list = [["E", "Get off at " + short], ...sit];
      else {
        words ||= coach.asked ? "Stopping at " + ahead : "Next stop " + ahead;
        list = [["E", coach.asked ? "Stay on" : "Get off there"], ...sit];
      }
    } else if (!mode && !walker.inside) {
      if (besideCar()) list = [["E", "Drive"]];
      else if (openDoor()) list = [["E", "Get on the bus"]];
      else if (nearestScooter()) list = [["E", "Ride the scooter"]];
      else {
        const stop = fleet.signs.findIndex((s) => Math.hypot(s.x - x, s.z - z) < 9);
        if (stop >= 0) {
          const wait = fleet.wait(stop);
          if (!words) rank = "news";
          words ||= wait < 3 ? "The bus is at the stop" : wait < 25 ? "The bus is arriving" : `Bus in about ${wait < 50 ? "half a minute" : Math.round(wait / 60) < 2 ? "a minute" : Math.round(wait / 60) + " minutes"}`;
        }
      }
    }
    hints.put("ride", rank, { words, keys: list.map(([key, does, run]) => ({ key, does, run: key === "E" ? act : run })) });
  }

  const facing = new Matrix4(),
    chest = new Matrix4();
  const tilt = new Quaternion(),
    flat = new Quaternion(),
    eye = new Vector3();

  return {
    loadCar,
    /** Nobody whom the M3 or a bus covers is drawn. */
    coveredByCar: (p: Point & { y: number }) => (!!sedan?.group.visible && car.covers(p)) || fleet.topAt(p.x, p.z, -0.15) > p.y,
    get on() {
      return !!mode;
    },
    /** True while the player walks, with or without a jetpack on the back. */
    get afoot() {
      return !mode || (mode === "jetpack" && !wearing.carry);
    },
    /** False while the picture is what the rider sees. */
    get seen() {
      return mode !== "bus" || outside;
    },
    /** Extra degrees of view for speed, and for the inside of the bus. */
    get widening() {
      if (mode === "bus") return outside ? 0 : 12;
      if (reduced.matches) return 0;
      if (mode === "car") return 10 * car.state.pace;
      if (mode === "board") return 11 * Math.min(1, Math.max(0, board.state.speed) / pace.boost) ** 1.4;
      if (mode === "jetpack") return 13 * Math.min(1, Math.hypot(jetpack.state.speed, jetpack.state.slide) / jet.boost) ** 1.4;
      if (mode === "skateboard") return 6 * Math.min(1, skateboard.state.speed / skate.fast) ** 1.4;
      if (mode === "bike") return 6 * Math.min(1, Math.max(0, bike.state.speed) / cycling.fast) ** 1.4;
      return 5 * Math.min(1, Math.max(0, scooter.state.speed) / pedal.fast) ** 1.4;
    },
    /** For scripts and tests. */
    get state() {
      const carStatus = sedan ? "ready" : carFailed ? "unavailable" : "loading";
      return { mode, car: car.state, carStatus, trick: skateboard.trick, skateboard: skateboard.state, board: board.state, bike: bike.state, scooter: scooter.state, jetpack: jetpack.state, coach, coaches: fleet.coaches, path: !!path, seat, surveyed, crowd, spots: scooters, signs: fleet.signs };
    },
    leave,
    toggleSkateboard,
    toggleRides: keys.KeyZ,
    menuRides() {
      if (mode === "bus") act();
      else if (!picking) keys.KeyZ();
    },
    menuDrive() {
      picking = 0;
      if (mode !== "car") drive();
    },
    route: fleet.route,
    topAt,
    /** The highest solid thing over a point, without anything that moves. */
    roofAt: roofs.topAt,
    /** Dust and leaves on the ground below another player's jetpack. */
    blow: (dt: number, at: { x: number; y: number; z: number; yaw: number }, thrust: number) => void blow(dt, at, height(at.x, at.z), thrust),

    /** Before the walker moves. */
    update(dt: number) {
      if (playing()) clock += dt;
      since += dt;
      const { position } = walker;
      if (after) {
        after();
        after = undefined;
      } else if (mode && Math.hypot(position.x - last.x, position.z - last.z) > 0.5) {
        // Something else moved the player, so the ride stays behind.
        const { x, z } = position;
        const { yaw, pitch } = walker;
        leave();
        walker.teleport(x, z, yaw, pitch);
      }
      if (dropping && !aloft() && !(mode === "board" && board.state.airborne)) {
        say("");
        stepOff();
      }
      if (!surveyed) {
        const start = performance.now();
        const waiting = mode === "jetpack" && space;
        // While waiting, aim for a third of a frame so the walk stays smooth on faster screens.
        const slice = !playing() ? LONG_SLICE : waiting ? MathUtils.clamp(dt * 1000 / 3, SLICE, LONG_SLICE) : SLICE;
        while (!surveyed && performance.now() - start < slice) surveyed = !!survey.next().done;
        if (surveyed && mode === "jetpack") {
          since = 0; // Start the flight hints when the player can use them.
          if (waiting && playing()) takeOff();
        }
      }
      if (Math.hypot(position.x - crownsAt.x, position.z - crownsAt.z) > 8) {
        crownsAt = { x: position.x, z: position.z };
        crowns.length = trunks.length = 0;
        // The camera keeps out of trunks, but people and the thin posts of the lamps may pass in front of it.
        for (const trunk of world.trunks) if (trunk.r > 0.15 && Math.hypot(trunk.x - position.x, trunk.z - position.z) < 24) trunks.push(trunk);
        for (const tree of world.trees)
          if (Math.abs(tree.x - position.x) < 42 && Math.abs(tree.z - position.z) < 42) crowns.push(crownOf(tree, height(tree.x, tree.z)));
      }
      const low = position.y - height(position.x, position.z) < 3.4;
      fleet.still = reduced.matches;
      const obstacles = mode === "bus" || !low ? traffic : [...traffic, position];
      fleet.update(dt, parked[0].x < 1e9 ? [...obstacles, ...parked] : obstacles, position, coach, mode === "bus" && !outside);
      // Stationary pedestrians block the smaller rides. Keep them out of
      // the car's collisions even after switching directly from another ride.
      const riding = !!mode && mode !== "bus" && mode !== "car" && low;
      let used = 0;
      if (riding)
        for (const p of crowd) {
          if (used === posts.length || Math.hypot(p.x - position.x, p.z - position.z) > 24 || !isStill(p, dt)) continue;
          posts[used].x = p.x;
          posts[used++].z = p.z;
        }
      for (let i = used; i < posts.length; i++) posts[i].x = posts[i].z = 1e9;
      if (!world.nearTrunks.includes(posts[0])) world.nearTrunks.push(...posts, ...fleet.guard, ...parked);
    },

    /** After the people move and before anything is culled. */
    meet(dt: number) {
      people.places(crowd);
      people.places(traffic, 1.2);
      if (mode !== "jetpack" || wearing.carry) return;
      const { x, y, z } = walker.position;
      if (dt) Object.assign(stride, { x: (x - last.x) / dt, z: (z - last.z) / dt });
      last.copy(walker.position);
      // On the feet the state only follows the walker.
      Object.assign(jetpack.state, { x, y, z, yaw: walker.yaw, speed: walker.speed });
    },

    /** Turn the rider and the ride the right way. Call after `student.animate`. */
    pose(dt: number) {
      const { position } = walker;
      for (const item of scooters) if (item !== mount) item.model.group.visible = item.shown && Math.hypot(item.x - position.x, item.z - position.z) < 95;
      if (mode === "car" && sedan) {
        sedan.draw(car.state);
        // The left seat moves with the sprung body, independently of the chase camera.
        sedan.body.localToWorld(student.position.set(-0.38, 0.225, 0.117));
        sedan.body.getWorldQuaternion(student.quaternion);
      } else if (mode === "board") {
        const s = board.state;
        const { group } = boardModel;
        const bob = reduced.matches || s.airborne ? 0 : 0.012 * Math.sin(clock * 2.1);
        group.position.set(s.x, s.y + bob, s.z);
        group.rotation.set(s.pitch, s.yaw, s.lean);
        group.updateMatrixWorld();
        boardModel.setPower(Math.min(1, Math.abs(s.speed) / pace.boost + (s.rise > 1 ? 0.4 : 0)));
        if (since < 0.32) student.position.copy(position);
        else group.localToWorld(student.position.set(0, deckHeight, 0));
        student.rotation.set(s.pitch, s.yaw, s.lean * 0.85);
      } else if (mode === "skateboard") {
        const s = skateboard.state;
        skateModel.pose(s);
        student.position.copy(skateModel.group.position);
        student.rotation.set(s.pitch + 0.35 * s.pop + s.tilt, s.yaw, s.lean * 0.65 + s.wobble * 0.5);
      } else if (mode === "bike") {
        const s = bike.state;
        const { group } = bikeModel;
        const jolt = reduced.matches ? 0 : s.shake * 0.006 * Math.sin(clock * 43);
        group.position.set(s.x, s.y + jolt, s.z);
        group.rotation.set(s.pitch, s.yaw, s.lean + rock(bike.legs));
        bikeModel.set({ ...bike.legs, steer: s.steer });
        student.position.copy(since < 0.32 ? position : group.position);
        student.rotation.copy(group.rotation);
      } else if (mode === "scooter" && mount) {
        const s = scooter.state;
        const { group } = mount.model;
        group.visible = true;
        const jolt = reduced.matches ? 0 : s.shake * 0.006 * Math.sin(clock * 47);
        group.position.set(s.x, s.y + jolt, s.z);
        group.rotation.set(s.pitch, s.yaw, s.lean);
        group.updateMatrixWorld();
        mount.model.setSteer(s.steer);
        mount.model.setBrake(s.braking);
        if (since < 0.32) student.position.copy(position);
        else group.localToWorld(student.position.set(0, footrest, footing));
        student.rotation.copy(group.rotation);
      } else if (mode === "jetpack") {
        const s = jetpack.state;
        const t = reduced.matches ? 0 : clock;
        if (wearing.carry) hang(student, { ...s, y: s.y + (s.on === "air" ? 0.045 * Math.sin(t * 1.9) * (1 - s.low) : 0) });
        else jetpack.cool(dt);
        student.updateMatrixWorld();
        const { pose, yaw } = figure.drawn;
        if (pose) pack.group.matrix.copy(student.matrixWorld).multiply(facing.makeRotationY(yaw)).multiply(onBack(pose, chest));
        pack.group.matrixWorldNeedsUpdate = true;
        pack.set({ thrust: s.thrust, t, back: MathUtils.clamp(s.pitch * 0.25, -0.2, 0.2), right: MathUtils.clamp(s.lean * 0.3, -0.2, 0.2) });
        const onGround = s.floor < height(s.x, s.z) + 0.3;
        const slope = onGround ? ([(height(s.x + 0.8, s.z) - height(s.x - 0.8, s.z)) / 1.6, (height(s.x, s.z + 0.8) - height(s.x, s.z - 0.8)) / 1.6] as const) : undefined;
        pack.shine(s.x + Math.sin(s.yaw) * 0.3, s.floor, s.z + Math.cos(s.yaw) * 0.3, s.y - s.floor, s.thrust, slope);
      } else if (mode === "bus" && coach) {
        student.rotation.set(0, coach.driver.state.yaw + place.face, 0);
      }
      eyeHeight = reduced.matches ? (seat === undefined ? STANDING : SEATED) : MathUtils.damp(eyeHeight, seat !== undefined && (!path || path.gone > 0.6) ? SEATED : STANDING, 7, dt);
    },

    /** After `walker.placeCamera`. */
    placeCamera(camera: PerspectiveCamera, dt: number) {
      blowAbout(dt);
      downwash.update(dt, camera);
      if (mode === "bus" && coach) {
        const { body } = coach.model;
        if (outside) {
          const p = coach.toWorld(0, 2, 3.6);
          view.orbit(camera, dt, p, walker.yaw, walker.pitch, 19 * (walker.distance / CHASE));
          return;
        }
        eye.copy(walker.position);
        eye.y += eyeHeight;
        // Only the tilt of the bus, because its heading is already in the look.
        body.getWorldQuaternion(tilt);
        flat.setFromAxisAngle(new Vector3(0, 1, 0), coach.driver.state.yaw);
        tilt.multiply(flat.invert());
        view.eyes(camera, eye, tilt, walker.yaw, walker.pitch);
      } else if (mode === "car") {
        const { x, y, z, pace } = car.state;
        view.follow(camera, dt, { focus: { x, y: y + 0.38, z }, yaw: walker.yaw, tilt: walker.pitch,
          arm: Math.max(5.7, walker.distance), pace, high: 0, lean: 0 });
        camera.rotation.x -= 0.146;
      } else if (mode) {
        const s = mode === "board" ? board.state : mode === "skateboard" ? skateboard.state : mode === "jetpack" ? jetpack.state : mode === "bike" ? bike.state : scooter.state;
        view.follow(camera, dt, {
          focus: walker.position,
          yaw: walker.yaw,
          tilt: walker.pitch,
          arm: walker.distance,
          // Walking with a jetpack on keeps the camera of the walk.
          pace: mode === "jetpack" && !wearing.carry ? 0 : Math.min(1, Math.abs(s.speed) / pace.boost),
          high: walker.position.y - height(walker.position.x, walker.position.z),
          low: mode === "scooter" || mode === "bike" || mode === "skateboard",
          open: !!wearing.carry && mode === "jetpack" && yard(walker.position.x, walker.position.z),
          lean: s.lean,
        });
      }
    },

    /** Once a frame, when the picture is done. */
    hint,
  };
}
export type Rides = ReturnType<typeof createRides>;
