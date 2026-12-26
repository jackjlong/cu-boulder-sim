import { Matrix4, type Object3D, Plane, Quaternion, Vector3, Vector4, type PerspectiveCamera, type RenderTarget } from "three";
import { PerspectiveCamera as Lens, type WebGPURenderer } from "three/webgpu";
import { uniform } from "three/tsl";
import { sideTarget } from "./surfaces/index.ts";

// The mirror picture for Varsity Lake. It is drawn before the main picture, and only near the water.

const SCALE = 0.35;
const REACH = 89;
/** Under WebGPU a camera's depth runs from 0 to 1, under WebGL 2 from -1 to 1. */
const WEBGPU_DEPTH = 2001;

export const mirrorTarget = sideTarget(8, 8);
/** 0 far from the lake, 1 near it. */
export const mirrorStrength = uniform(0);
/** World to picture, for the view the mirror last drew. */
export const mirrorView = uniform(new Matrix4());

const lens = new Lens();
const flip = new Matrix4();
const plane = new Plane();
const clip = new Vector4();
const corner = new Vector4();
const lastPosition = new Vector3();
const lastTurn = new Quaternion();
let last = -Infinity;
let aspect = 0;

type Draw = (target: RenderTarget, camera: PerspectiveCamera) => void;

export function drawMirror(renderer: WebGPURenderer, camera: PerspectiveCamera, water: Object3D, draw: Draw) {
  const centre = water.position;
  const d = camera.position.distanceTo(centre);
  mirrorStrength.value = Math.min(1, Math.max(0, (REACH - d) / 20));
  if (d >= REACH || camera.position.y <= centre.y) return;
  const now = performance.now();
  const elapsed = now - last;
  const moved = camera.position.distanceToSquared(lastPosition);
  const turned = camera.quaternion.angleTo(lastTurn);
  const resized = Math.abs(aspect - camera.projectionMatrix.elements[0]) > 0.02;
  // The surface still ripples every frame. Skip the second drawing while the camera is settled,
  // and redraw at once after a teleport or a fast turn.
  if (!resized && moved < 1 && turned < 0.16 && (elapsed < 50 || (elapsed < 480 && moved < 0.0064 && turned < 0.014))) return;
  lastPosition.copy(camera.position);
  lastTurn.copy(camera.quaternion);
  last = now;
  aspect = camera.projectionMatrix.elements[0];

  // The same scene seen by a camera turned over in the water, with its up axis kept so faces stay the right way round.
  const { width, height } = renderer.domElement;
  mirrorTarget.setSize(Math.max(8, Math.round(width * SCALE)), Math.max(8, Math.round(height * SCALE)));
  flip.makeScale(1, -1, 1).setPosition(0, 2 * centre.y, 0);
  lens.coordinateSystem = camera.coordinateSystem;
  lens.near = camera.near;
  lens.far = camera.far;
  lens.matrixAutoUpdate = false;
  // Mirror the pose, then mirror left and right in the lens itself.
  lens.matrix.multiplyMatrices(flip, camera.matrixWorld).multiply(new Matrix4().makeScale(1, -1, 1));
  lens.matrix.decompose(lens.position, lens.quaternion, lens.scale);
  lens.matrixWorld.copy(lens.matrix);
  lens.matrixWorldInverse.copy(lens.matrix).invert();
  lens.projectionMatrix.copy(camera.projectionMatrix);
  lens.projectionMatrix.elements[9] *= -1;

  // Cut away what lies under the water. Eric Lengyel, "Oblique View Frustum Depth Projection and Clipping".
  plane.set(new Vector3(0, 1, 0), -centre.y).applyMatrix4(lens.matrixWorldInverse);
  clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
  const e = lens.projectionMatrix.elements;
  corner.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
  clip.multiplyScalar(1 / clip.dot(corner));
  e[2] = clip.x;
  e[6] = clip.y;
  e[10] = lens.coordinateSystem === WEBGPU_DEPTH ? clip.z : clip.z + 1;
  e[14] = clip.w;
  lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();

  // The water cannot sample the picture it is being drawn into.
  const { visible } = water;
  water.visible = false;
  draw(mirrorTarget, lens);
  water.visible = visible;
  mirrorView.value.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse);
}
