import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { SPAWN, type CampusWorld } from "./campus.ts";
import { createRoomCamera, ROOM_CHASE } from "./interiors/camera.ts";
import { interiors } from "./interiors/list.ts";
import { createIndoors } from "./interiors/world.ts";
import { createShoulder, walkView } from "./walkView.ts";
import { cameraCeiling, porches } from "./sites.ts";
import { reducedMotion, settings } from "./screens/settings.ts";
import {
  advance,
  cameraReach,
  createJump,
  landingPoint,
  travelTarget,
  CHASE,
  CLOSE,
  GRIP,
  MAX_ZOOM,
  MIN_ZOOM,
  RUN,
  SPAWN_YAW,
  WALK,
  type Feet,
} from "./motion.ts";

export type Walker = ReturnType<typeof createWalker>;

type Drag = { id: number; x: number; y: number };

/** What the keys ask for. Forward and right run from -1 to 1, or 2 with two keys down. */
export type Steering = { forward: number; right: number; fast: boolean };

/** Something to ride. Set `walker.ride` to get on and set it to null to get off. Doors stay shut to rides. */
export interface Ride {
  /** Speed in m/s, and with Shift. */
  pace?: readonly [steady: number, fast: number];
  /** How fast it picks up speed and slows down. On foot it is 16 and 19, and lower is softer. */
  grip?: readonly [gain: number, loss: number];
  /** Height of the feet above the ground. */
  deck?: number;
  /** Length of the camera arm. The wheel still changes it. */
  chase?: number;
  /** No jumping. */
  grounded?: boolean;
  /** Runs every frame before the walker moves, with the keys that are down. */
  steer?(keys: Steering, dt: number): void;
  /** Carries the walker, for a bus. The keys and the walls no longer move them, only this pose does.
   * `y` is the floor under the feet. `turn` is added to the direction they look in. */
  carry?(dt: number): { x: number; y: number; z: number; turn?: number };
}

export function createWalker(canvas: HTMLCanvasElement, world: CampusWorld) {
  const keys = new Set<string>();
  const jump = createJump();
  const down = (key: string) => Number(keys.has(key));
  /** Feet on the floor, without the height of a jump. `position` is what the student shows. */
  const feet = { x: 0, y: 0, z: 0, lift: 0 };
  const position = new Vector3();
  const indoors = createIndoors(world, interiors);
  const roomCamera = createRoomCamera();
  const outdoorHeight = world.elevationAt;
  // From here on, whoever asks for the height under a point gets the floor the walker is on.
  world.elevationAt = (x, z) => indoors.floorAt(x, feet.y, z) ?? outdoorHeight(x, z);
  /** The drawn step under a sole on the level the walker is on, or null away from stairs. For `createStudent`. */
  const treads = (x: number, z: number) => {
    const inside = indoors.treadAt(x, feet.y, z);
    return inside === undefined ? world.treadAt(x, z) : inside;
  };
  const ground = { ...world, indoors };
  const shoulder = createShoulder(ground);
  let placedCamera: Vector3 | undefined;
  const velocity = { x: 0, z: 0 };
  const reduced = reducedMotion;
  let yaw = 0;
  let pitch = 0;
  let speed = 0;
  let groundY = 0;
  let viewYaw = 0;
  let viewTilt = 0;
  let zoom = CHASE;
  let distance = CHASE;
  let clearance = MAX_ZOOM;
  let fresh = true;
  /** Where the room camera last stood, until the outdoor one takes over. */
  let roomEye: { x: number; z: number } | undefined;
  /** 0 outdoors, 1 in a room. */
  let roomy = 0;
  let falling = 0;
  let step = 0;
  let ride: Ride | null = null;
  let drag: Drag | undefined;

  function stop() {
    keys.clear();
    drag = undefined;
    speed = velocity.x = velocity.z = 0;
  }

  /** `y` picks the floor in a building with several. Leave it out for the one you enter on. */
  function teleport(x: number, z: number, heading = -Math.PI / 2, tilt = 0.06, y?: number) {
    stop();
    jump.reset();
    const place = ride ? undefined : indoors.enter(x, z);
    const spot = landingPoint(x, z, ground, place && (y ?? place.interior.entry));
    feet.x = spot.x;
    feet.z = spot.z;
    feet.y = spot.y ?? 0;
    feet.y = world.elevationAt(spot.x, spot.z);
    feet.lift = falling = 0;
    position.set(feet.x, feet.y, feet.z);
    groundY = feet.y;
    roomy = place ? 1 : 0;
    roomCamera.reset();
    roomEye = undefined;
    viewYaw = yaw = heading;
    viewTilt = pitch = tilt;
    distance = zoom;
    fresh = true;
  }

  function reset() {
    zoom = CHASE;
    teleport(SPAWN.x, SPAWN.z, SPAWN_YAW);
  }

  function toggleView(atOnce = false) {
    const far = ride?.chase ?? CHASE;
    zoom = zoom < (far + CLOSE) / 2 ? far : CLOSE;
    if (atOnce) distance = zoom;
  }

  function look(dx: number, dy: number) {
    yaw -= dx;
    pitch = MathUtils.clamp(pitch - dy, -0.946, 0.434);
  }

  /** The mouse, at the speed and the way round that the player likes. */
  function aim(dx: number, dy: number) {
    look(dx * settings.mouse, dy * settings.mouse * (settings.invert ? -1 : 1));
  }

  reset();
  window.addEventListener("keydown", (event) => {
    if (canvas.inert) return;
    // Browsers can suppress keyup while a system shortcut owns the keyboard.
    if (event.metaKey || event.ctrlKey || event.altKey || event.code === "Escape") {
      stop();
      return;
    }
    if (event.defaultPrevented) return;
    if (
      event.target instanceof HTMLElement &&
      event.target.closest("dialog[open], input, textarea, select, [contenteditable]")
    )
      return;
    if (event.code === "Space") {
      if (event.target instanceof HTMLElement && event.target.closest("button:focus-visible")) return;
      event.preventDefault();
      if (!event.repeat && !ride?.grounded) jump.begin();
      return;
    }
    if (event.code.startsWith("Arrow")) event.preventDefault();
    if (event.repeat) return;
    if (event.code === "KeyV") toggleView();
    else keys.add(event.code);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.code));
  window.addEventListener("blur", stop);
  window.addEventListener("pagehide", stop);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  document.addEventListener("focusin", (event) => {
    if (event.target instanceof HTMLElement && event.target.closest("dialog[open]")) stop();
  });
  document.addEventListener("visibilitychange", stop);
  document.addEventListener("pointerlockchange", () => {
    drag = undefined;
    if (document.pointerLockElement !== canvas) stop();
  });
  document.addEventListener("mousemove", (event) => {
    if (document.pointerLockElement === canvas) aim(event.movementX * 0.0022, event.movementY * 0.0022);
  });

  canvas.addEventListener(
    "wheel",
    (event) => {
      // Two fingers spread on a trackpad arrive as Ctrl and the wheel. Left alone, the page grows past the window.
      if (event.metaKey) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      event.preventDefault();
      zoom = MathUtils.clamp(zoom + event.deltaY * unit * 0.005, MIN_ZOOM, MAX_ZOOM);
    },
    { passive: false },
  );

  // The spread of two fingers in Safari, and the menu of the right button.
  for (const type of ["gesturestart", "gesturechange", "contextmenu"]) canvas.addEventListener(type, (event) => event.preventDefault());

  canvas.addEventListener("pointerdown", (event) => {
    if (document.pointerLockElement === canvas || event.button !== 0) return;
    if (drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!(event.buttons & 1)) {
      release(event);
      return;
    }
    aim((event.clientX - drag.x) * 0.0035, (event.clientY - drag.y) * 0.0035);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  function release(event: PointerEvent) {
    if (drag?.id === event.pointerId) drag = undefined;
  }
  canvas.addEventListener("lostpointercapture", release);

  function update(dt: number) {
    look((down("KeyL") - down("KeyJ")) * dt * 1.8, (down("KeyK") - down("KeyI")) * dt * 1.35);
    const forward = down("KeyW") + down("ArrowUp") - down("KeyS") - down("ArrowDown");
    const right = down("KeyD") + down("ArrowRight") - down("KeyA") - down("ArrowLeft");
    const fast = !!(down("ShiftLeft") || down("ShiftRight"));
    ride?.steer?.({ forward, right, fast }, dt);
    jump.update(dt);
    feet.lift = jump.height;
    let surface: number;
    if (ride?.carry) {
      const { x, y, z, turn = 0 } = ride.carry(dt);
      speed = dt ? Math.hypot(x - feet.x, z - feet.z) / dt : 0;
      feet.x = x;
      feet.z = z;
      surface = y;
      yaw += turn;
      viewYaw += turn;
      falling = 0;
    } else {
      const [steady, quick] = ride?.pace ?? [WALK, RUN];
      const target = travelTarget(yaw, forward, right, fast ? quick : steady);
      speed = advance(feet, velocity, target, dt, ground, ride?.grip ?? GRIP);
      surface = world.elevationAt(feet.x, feet.z);
      // Stepping off a ledge indoors. Outdoors the feet stay on the ground, however steep.
      if (indoors.within(feet.x, feet.z) && surface < feet.y - 0.5) {
        falling += 20 * dt;
        surface = Math.max(surface, feet.y - falling * dt);
      } else falling = 0;
    }
    feet.y = surface;
    position.set(feet.x, surface + (ride?.deck ?? 0) + jump.height, feet.z);
    indoors.update(feet, dt);
    step += dt;
    const damp = (value: number, target: number, rate: number) =>
      reduced.matches || Math.abs(value - target) < 0.00001 ? target : MathUtils.damp(value, target, rate, dt);
    groundY = damp(groundY, surface, 18);
    viewYaw = damp(viewYaw, yaw, 27);
    viewTilt = damp(viewTilt, pitch, 27);
    distance = damp(distance, zoom, 11);
    const inside = indoors.within(feet.x, feet.z);
    // With reduced motion, move the camera with the walker over three metres.
    // An instant switch at the threshold changed the framing by a fifth of the screen.
    const travel = speed * dt / 3;
    roomy = reduced.matches
      ? MathUtils.clamp(roomy + (inside ? travel : -travel), 0, 1)
      : MathUtils.damp(roomy, Number(inside), 5, dt);
    const space = cameraReach(position, viewYaw, ground, distance);
    clearance = fresh ? space : Math.min(space, damp(clearance, space, 7));
    fresh = false;
  }

  function placeCamera(camera: PerspectiveCamera) {
    // Preset renders and map jumps may place a camera before the next tick.
    if (fresh) {
      clearance = cameraReach(position, viewYaw, ground, distance);
      fresh = false;
    }
    const dt = step;
    step = 0;
    // An inspection view moves the camera after this. Then show the rooms that it sees, not those of the walker.
    const held = !!placedCamera && placedCamera.distanceToSquared(camera.position) > 1e-6;
    if (held) indoors.see(camera, dt);
    placeWalkCamera(camera, dt, held);
    placedCamera = (placedCamera ?? new Vector3()).copy(camera.position);
  }

  function placeWalkCamera(camera: PerspectiveCamera, dt: number, held: boolean) {
    // The arm uses the rooms' own walls while either end of it is in one.
    const arm = MathUtils.lerp(distance, Math.min(distance, ROOM_CHASE), roomy);
    const reach = Math.cos(0.2) * arm;
    const rooms =
      indoors.placeAt(feet.x, feet.z) ??
      // A porch above a basement must use its own walls even if the far end
      // of the arm is over a downstairs room.
      (cameraCeiling(feet.x, feet.z, porches) === Infinity
        ? indoors.placeAt(position.x + Math.sin(viewYaw) * reach, position.z + Math.cos(viewYaw) * reach)
        : undefined) ??
      // On the way out, keep to the rooms until the camera itself has left them.
      (roomEye && indoors.placeAt(roomEye.x, roomEye.z));
    if (rooms && !ride) {
      const lift = jump.height;
      const pitch = roomCamera.place(camera.position, rooms.collider!, feet, groundY, lift, viewYaw, viewTilt, arm, camera.fov, dt);
      const { x, z } = camera.position;
      roomEye = { x, z };
      if (!indoors.placeAt(x, z)) camera.position.y = Math.max(camera.position.y, outdoorHeight(x, z) + 0.45);
      camera.rotation.set(pitch, viewYaw, 0, "YXZ");
      if (!held) indoors.see(camera, dt);
      return;
    }
    roomCamera.reset();
    roomEye = undefined;
    const eye = walkView(position, groundY, jump.height, viewYaw, arm, viewTilt, clearance, camera.fov, world.elevationAt, shoulder);
    camera.position.set(eye.x, groundY + eye.up, eye.z);
    camera.rotation.set(eye.pitch, viewYaw, 0, "YXZ");
    if (!held) indoors.see(camera, dt);
  }

  return {
    /** Let go of every key, and stand. */
    stop,
    get yaw() {
      return yaw;
    },
    get pitch() {
      return pitch;
    },
    get speed() {
      return speed;
    },
    get airborne() {
      return jump.airborne;
    },
    get jumpHeight() {
      return jump.height;
    },
    get closeView() {
      return zoom < (CHASE + CLOSE) / 2;
    },
    get distance() {
      return distance;
    },
    /** The building the walker is in, if any. */
    get inside() {
      return indoors.placeAt(feet.x, feet.z)?.interior;
    },
    /** The same for a walker on foot. A rider is only ever over the rooms, because doors stay shut to rides. */
    get room() {
      return ride ? undefined : indoors.placeAt(feet.x, feet.z)?.interior;
    },
    /** What the walker is riding. It cannot be set indoors. */
    get ride() {
      return ride;
    },
    set ride(next: Ride | null) {
      if (next && indoors.within(feet.x, feet.z)) return;
      if (next?.chase || ride?.chase) zoom = MathUtils.clamp(next?.chase ?? CHASE, MIN_ZOOM, MAX_ZOOM);
      ride = next;
      indoors.locked = !!next;
      // Who takes off a jetpack in the stadium may hang over a table or a fence, where no step is possible.
      if (!next && indoors.within(feet.x, feet.z)) Object.assign(feet, landingPoint(feet.x, feet.z, ground, feet.y));
    },
    /** The keys that are down now. */
    get keys(): ReadonlySet<string> {
      return keys;
    },
    indoors,
    position,
    treads,
    /** Height of the ground outdoors, whatever floor the walker is on. */
    outdoorHeight,
    reset,
    teleport,
    toggleView,
    update,
    placeCamera,
  };
}
