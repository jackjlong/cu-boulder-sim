import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { SPAWN, type CampusWorld } from "./campus.ts";
import {
  advance,
  cameraReach,
  createJump,
  landingPoint,
  jumpFollow,
  travelTarget,
  CHASE,
  CLOSE,
  followCamera,
  MAX_ZOOM,
  MIN_ZOOM,
  RUN,
  WALK,
} from "./motion.ts";

export type Walker = ReturnType<typeof createWalker>;

type Drag = { id: number; x: number; y: number };

export function createWalker(canvas: HTMLCanvasElement, world: CampusWorld) {
  const keys = new Set<string>();
  const jump = createJump();
  const down = (key: string) => Number(keys.has(key));
  const position = new Vector3();
  const velocity = { x: 0, z: 0 };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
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
  let drag: Drag | undefined;

  function stop() {
    keys.clear();
    drag = undefined;
    speed = velocity.x = velocity.z = 0;
  }

  function teleport(x: number, z: number, heading = -Math.PI / 2, tilt = 0.06) {
    stop();
    jump.reset();
    const ground = landingPoint(x, z, world);
    position.set(ground.x, world.elevationAt(ground.x, ground.z), ground.z);
    groundY = position.y;
    viewYaw = yaw = heading;
    viewTilt = pitch = tilt;
    distance = zoom;
    fresh = true;
  }

  function reset() {
    zoom = CHASE;
    teleport(SPAWN.x, SPAWN.z);
  }

  function toggleView() {
    zoom = zoom < (CHASE + CLOSE) / 2 ? CHASE : CLOSE;
  }

  function look(dx: number, dy: number) {
    yaw -= dx;
    pitch = MathUtils.clamp(pitch - dy, -0.946, 0.434);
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
      if (!event.repeat) jump.begin();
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
    if (document.pointerLockElement === canvas) look(event.movementX * 0.0022, event.movementY * 0.0022);
  });

  canvas.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || event.metaKey) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      event.preventDefault();
      zoom = MathUtils.clamp(zoom + event.deltaY * unit * 0.005, MIN_ZOOM, MAX_ZOOM);
    },
    { passive: false },
  );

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
    look((event.clientX - drag.x) * 0.0035, (event.clientY - drag.y) * 0.0035);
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
    const pace = down("ShiftLeft") || down("ShiftRight") ? RUN : WALK;
    speed = advance(position, velocity, travelTarget(yaw, forward, right, pace), dt, world);
    jump.update(dt);
    const surface = world.elevationAt(position.x, position.z);
    position.y = surface + jump.height;
    const damp = (value: number, target: number, rate: number) =>
      reduced.matches || Math.abs(value - target) < 0.00001 ? target : MathUtils.damp(value, target, rate, dt);
    groundY = damp(groundY, surface, 18);
    viewYaw = damp(viewYaw, yaw, 27);
    viewTilt = damp(viewTilt, pitch, 27);
    distance = damp(distance, zoom, 11);
    const space = cameraReach(position, viewYaw, world, distance);
    clearance = fresh ? space : Math.min(space, damp(clearance, space, 7));
    fresh = false;
  }

  function placeCamera(camera: PerspectiveCamera) {
    // Preset renders and map jumps may place a camera before the next tick.
    if (fresh) {
      clearance = cameraReach(position, viewYaw, world, distance);
      fresh = false;
    }
    const pose = followCamera(distance, viewTilt, clearance, camera.fov);
    const x = position.x + Math.sin(viewYaw) * pose.back;
    const z = position.z + Math.cos(viewYaw) * pose.back;
    const up = Math.max(pose.up, world.elevationAt(x, z) + 0.45 - groundY);
    const correction = Math.atan2(pose.up, pose.back) - Math.atan2(up, pose.back);
    camera.position.set(x, groundY + up + jumpFollow(pose.back, jump.height), z);
    camera.rotation.set(pose.pitch + correction, viewYaw, 0, "YXZ");
  }

  return {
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
    position,
    reset,
    teleport,
    toggleView,
    update,
    placeCamera,
  };
}
