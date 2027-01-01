import { uniform, Fn, fog, positionWorld, cameraPosition, modelViewProjection, renderGroup, vec4 } from "three/tsl";
import {
  BackSide,
  DirectionalLight,
  Mesh,
  MeshBasicNodeMaterial,
  PMREMGenerator,
  Quaternion,
  Scene,
  SphereGeometry,
  Vector3,
  type Node,
  type Object3D,
  PerspectiveCamera,
  type WebGPURenderer,
} from "three/webgpu";
import { CSMShadowNode } from "three/addons/csm/CSMShadowNode.js";
import { SHADE, SHADE_LAYER } from "./trees/forest.ts";
import { createSkyFill } from "./fill.ts";
import { sunDirection, type V3 } from "./frame.ts";
import { createLamps } from "./lamps.ts";
import { skyOpen, surveySky } from "./shelter.ts";
import { frameTick, softShadow } from "./softShadow.ts";
import { dusk, fullSky, groundGlow, haze, night, overhead, skyLevel, sunLight, sunward, surroundings, turfSun, zenith } from "./sky.ts";

/** Direction to the sun over Boulder at a moment in time. x is east and z is south. Good to about 0.2 degrees. */
export function sunAt(when: Date, target = new Vector3()) {
  const rad = Math.PI / 180;
  const days = when.getTime() / 86400000 - 10957.5;
  const g = (357.529 + 0.98560028 * days) * rad;
  const q = 280.459 + 0.98564736 * days;
  const longitude = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const tilt = (23.439 - 3.6e-7 * days) * rad;
  const right = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const up = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const sidereal = ((18.697374558 + 24.06570982441908 * days) * 15 - 105.2635) * rad;
  const hour = sidereal - right;
  const lat = 40.0055 * rad;
  const height = Math.asin(Math.sin(lat) * Math.sin(up) + Math.cos(lat) * Math.cos(up) * Math.cos(hour));
  const east = -Math.cos(up) * Math.sin(hour);
  const north = Math.sin(up) * Math.cos(lat) - Math.cos(up) * Math.cos(hour) * Math.sin(lat);
  return target.set(east, Math.sin(height), -north).normalize();
}

/** Sky fill against direct sun. Fitted to shaded stone in the June 2025 photo. */
const FILL = 0.85;
export const fillStrength = uniform(FILL).setGroup(renderGroup);

/** Late September, 2:40 in the afternoon: the campus standard. */
export const campusTime = new Date("2025-09-26T20:40:00Z");

/** How much of each colour one thickness of clear air takes out of sunlight, a mile above the sea. */
const AIR = [0.09, 0.14, 0.26];
/** Thicknesses of air that light crosses from a sun at this height, by Kasten and Young. `up` is the sine of the height. */
const airMass = (up: number) => 1 / (up + 0.50572 * (Math.max(Math.asin(up), 0) * (180 / Math.PI) + 6.07995) ** -1.6364);
/** What the numbers in sky.ts were fitted for: the campus standard, with the sun 41.7 degrees up. */
const STANDARD = { up: 0.665, zenith: zenith.value, sun: sunLight.value.clone(), ground: groundGlow.value.clone() };

/** Colour and strength of sunlight, skylight and the light thrown back by the ground, for a sun at this height.
 * A camera opens up when the light falls, though not all the way. That is part of the numbers, so lamps indoors keep theirs. */
export function setHour({ y }: { y: number }) {
  night.value = y < 0 ? 1 : 0;
  // By night the eye makes more of the shade than of anything else, or nobody could see where they walk under a tree.
  fillStrength.value = FILL * (y < 0 ? 2.6 : 1);
  if (y < 0) return setNight();
  const up = Math.max(y, 0.02);
  const extra = airMass(up) - airMass(STANDARD.up);
  const [r, g, b] = AIR.map((lost) => Math.exp(-lost * extra));
  const opened = (0.213 * r + 0.715 * g + 0.072 * b) ** -0.95;
  sunLight.value.copy(STANDARD.sun);
  sunLight.value.r *= r * opened;
  sunLight.value.g *= g * opened;
  sunLight.value.b *= b * opened;
  skyLevel.value = Math.min(1, (up / STANDARD.up) ** 0.42) * opened;
  zenith.value = STANDARD.zenith * skyLevel.value;
  // Blades take the light that comes in level as well as that from above.
  const upright = (sine: number) => 1 + (0.35 * Math.sqrt(1 - sine * sine)) / sine;
  turfSun.value = upright(up) / upright(STANDARD.up);
  overhead.value = sunward(Math.acos(Math.min(up, 1)));
  dusk.value = 1 - Math.min(1, Math.max(0, (up - 0.13) / 0.32));
  // Level ground takes less of a low sun, and walls take more.
  const back = (up + 0.35) / (STANDARD.up + 0.35);
  groundGlow.value.copy(STANDARD.ground).multiply(sunLight.value).multiplyScalar(back);
  groundGlow.value.r /= STANDARD.sun.r;
  groundGlow.value.g /= STANDARD.sun.g;
  groundGlow.value.b /= STANDARD.sun.b;
}

/** On the campus date the real moon had set by now, so this one is placed by hand: in the southeast, where it lights the
 * Flatirons and leaves the west front of Norlin to its lamps. */
export const moonAt = new Vector3(0.44, 0.62, 0.65).normalize();
/** Eyes that have got used to the dark, or a camera left open for them: moonlight is a fifth of the sun and lamps win over it. */
function setNight() {
  sunLight.value.setRGB(0.155, 0.18, 0.23);
  skyLevel.value = 0.14;
  zenith.value = 0.017;
  turfSun.value = 1;
  overhead.value = 1;
  dusk.value = 0;
  groundGlow.value.setRGB(0.031, 0.031, 0.033);
}

/** Cascades fitted to a lens of our own. The game widens its view a little at a run, and refitting the shadow maps
 * for that would make every edge crawl. */
class SteadyCascades extends CSMShadowNode {
  lens = new PerspectiveCamera(60, 16 / 9, 0.1, 14500);
  _init(builder: { renderer: unknown }) {
    // @ts-expect-error three keeps this method out of its types
    super._init({ camera: this.lens, renderer: builder.renderer });
  }
}
/** Fields of view, in degrees, that the shadow maps are fitted to. */
const LENSES = [24, 40, 60, 90, 120];
/** The tree shadows that can fall in each shadow map. */
const CASTERS = [[SHADE.near], [SHADE.near, SHADE.middle, SHADE.far], [SHADE.middle, SHADE.far]];
/** Below this sine of its height the sun throws the shadow of a tall tree farther than `NEAR_SHADE`, so the nearest map needs
 * the far trees too. */
const LOW_SUN = 0.57;
/** Metres toward the sun from the view in which a shadow map looks for what casts. At golden hour a tall hall shades the
 * ground 200 m away. */
const TOWARD_SUN = 270;
const DEPTH = 800;

export type LightOptions = {
  when?: Date;
  /** Sun shadows reach this far from the eye, in metres. */
  shadowRange?: number;
  shadowSize?: number;
};

/** Sun with cascaded shadows, sky backdrop, soft fill from the sky and ground, and distant haze. */
export function createLight(
  scene: Scene,
  camera: PerspectiveCamera,
  renderer: WebGPURenderer,
  { when = campusTime, shadowRange = 260, shadowSize = 2048 }: LightOptions = {},
) {
  const sun = new DirectionalLight(0xffffff, Math.PI);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.084 / DEPTH;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 2.4;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = DEPTH;
  const cascades = new SteadyCascades(sun, {
    cascades: 3,
    maxFar: shadowRange,
    mode: "custom",
    lightMargin: TOWARD_SUN,
    customSplitsCallback: (_count: number, _near: number, far: number, breaks: number[]) => {
      breaks.push(16 / far, 70 / far, 1);
    },
  });
  cascades.fade = true;
  sun.shadow.shadowNode = cascades as never;
  sun.shadow.filterNode = softShadow as never;
  scene.add(sun, sun.target);
  const { lamps, shine, update: lampsUpdate } = createLamps();
  scene.add(lamps, shine);

  const backdrop = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  backdrop.colorNode = Fn(() => fullSky(positionWorld.sub(cameraPosition).normalize() as V3, true))();
  // At the very end of the depth range, because the farthest peaks lie behind the dome.
  const place = modelViewProjection as Node<"vec4">;
  backdrop.vertexNode = vec4(place.xy, place.ww);
  const dome = new Mesh(new SphereGeometry(1, 48, 24), backdrop);
  dome.name = "sky";
  dome.frustumCulled = false;
  // What stands far off is drawn last, so that the chip works out nothing that something nearer covers: trees in the
  // distance are 6, the hills 7 and the sky is 10.
  dome.renderOrder = 10;
  scene.add(dome);

  const air = haze();
  scene.fogNode = fog(air.tone, air.amount);

  // The fill light is the same sky, blurred by three into every roughness.
  const small = new Scene();
  const all = new MeshBasicNodeMaterial({ side: BackSide, fog: false });
  all.colorNode = Fn(() => surroundings(positionWorld.normalize() as V3))();
  small.add(new Mesh(new SphereGeometry(10, 48, 32), all));
  const blur = new PMREMGenerator(renderer);
  const fill = createSkyFill(renderer);
  // Three reads this node once for gloss and once for diffuse light. Held in a variable, the shelter is worked out once.
  const open = Fn(() => skyOpen.toVar())().toVar();
  scene.environmentNode = fill.node.mul(open).mul(fillStrength) as never;

  /** Move the sun. The fill light is redrawn, so do not call this every frame. */
  const setTime = (moment: Date) => {
    sunAt(moment, sunDirection.value);
    setHour(sunDirection.value);
    // The moon takes the sun's place, shadows and all.
    if (night.value) sunDirection.value.copy(moonAt);
    sun.color.copy(sunLight.value);
    sun.position.copy(sunDirection.value).multiplyScalar(300);
    const blurred = blur.fromScene(small, 0, 0.1, 100);
    fill.draw(blurred.texture);
    blurred.dispose();
    for (const { shadow } of cascades.lights) shadow!.needsUpdate = true;
  };
  setTime(when);
  let nearest = shadowSize;
  const placed = new Vector3(1e6);
  const facing = new Quaternion();

  return {
    sun,
    cascades,
    setTime,
    /** For slow graphics chips: a smaller map for the shadows near the eye. */
    coarsen(on: boolean) {
      nearest = on ? 1536 : shadowSize;
    },
    /** Record what covers the ground, so porches and courts lose sky light. `solids` are children of the scene. */
    survey: (solids: Object3D[], centre: { x: number; z: number }, span?: number, size?: number) => surveySky(renderer, scene, solids, centre, span, size),
    /** Call each frame before drawing. */
    update() {
      const { lens } = cascades;
      const fov = LENSES.find((wide) => wide >= camera.fov + 0.01) ?? 150;
      const aspect = Math.max(camera.aspect, 1.2);
      if (lens.fov !== fov || Math.abs(lens.aspect - aspect) > 0.01) {
        lens.fov = fov;
        lens.aspect = aspect;
        lens.updateProjectionMatrix();
        cascades.updateFrustums();
      }
      lens.position.copy(camera.position);
      lens.quaternion.copy(camera.quaternion);
      lens.updateMatrixWorld();
      frameTick.value = (frameTick.value + 1) % 64;
      // The nearest shadow map is drawn every frame and the two wider ones take turns. The lens they are fitted to is
      // wider than the view, so what a turn brings in is already covered. A jump draws them all.
      const jumped = placed.distanceToSquared(lens.position) > 4 || facing.angleTo(lens.quaternion) > 0.2;
      placed.copy(lens.position);
      facing.copy(lens.quaternion);
      cascades.lights.forEach(({ shadow }, i) => {
        if (i === 0) shadow!.mapSize.setScalar(nearest);
        shadow!.camera.layers.mask = 1;
        shadow!.camera.layers.enable(SHADE_LAYER);
        for (const layer of i === 0 && sunDirection.value.y < LOW_SUN ? CASTERS[1] : CASTERS[i]) shadow!.camera.layers.enable(layer);
        shadow!.autoUpdate = i === 0;
        if (jumped || frameTick.value % 2 === i % 2) shadow!.needsUpdate = true;
      });
      lampsUpdate(camera.position);
      dome.position.copy(camera.position);
      dome.scale.setScalar(camera.far * 0.9);
      dome.updateMatrixWorld();
    },
    /** Draw something else, such as a reflection, with the shadow maps left as they are. */
    hold(draw: () => void) {
      const maps = cascades.lights.map((light) => light.shadow!);
      const before = maps.map((map) => [map.autoUpdate, map.needsUpdate]);
      for (const map of maps) map.autoUpdate = map.needsUpdate = false;
      draw();
      maps.forEach((map, i) => ([map.autoUpdate, map.needsUpdate] = before[i]));
    },
  };
}
