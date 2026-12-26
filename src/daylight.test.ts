import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BoxGeometry,
  Color,
  DirectionalLight,
  FogExp2,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  Scene,
  CustomToneMapping,
  DataTexture,
  type Texture,
} from "three";
import {
  MeshStandardNodeMaterial,
  StandardNodeLibrary,
  type Node,
  type WebGPURenderer,
} from "three/webgpu";
import { hazeShare, toneCurve } from "./atmosphere.ts";
import { campusDaylight } from "./daylight.ts";
import {
  air,
  applyLook,
  glassMaterial,
  harmonize,
  light,
  palette,
  sunOffset,
} from "./look.ts";
import { paintFinish, sandstone } from "./surfaces.ts";
import { withBlankCanvas } from "./testWorld.ts";

/** The parts of the renderer that the look sets, with three's own material and tone library. */
const stubRenderer = () => ({ library: new StandardNodeLibrary() }) as unknown as WebGPURenderer;
/** Every fixed number in a shader graph. */
function constants(node: Node) {
  const found: number[] = [];
  node.traverse((part) => {
    const { value } = part as unknown as { value?: unknown };
    if (typeof value === "number") found.push(value);
  });
  return found;
}

const luminance = ({ r, g, b }: Color) => 0.213 * r + 0.715 * g + 0.072 * b;

test("one sun, one shade and one haze cover the whole campus", () => {
  const scene = new Scene();
  const sun = new DirectionalLight();
  const renderer = stubRenderer();
  const daylight = campusDaylight(scene, renderer, sun);
  withBlankCanvas(daylight.prepareSky);
  assert(scene.getObjectByName("Campus sky"));
  assert.equal(scene.children.filter((child) => child instanceof HemisphereLight).length, 1);
  assert.equal((scene.fog as FogExp2).density, air.density);
  assert.equal(scene.environmentIntensity, light.environment);
  assert.equal(renderer.toneMappingExposure, light.exposure);
  assert.deepEqual(sun.position, sunOffset);
});

test("shade is cooler than sunlight and never close to black", () => {
  const sun = new Color(light.sun).multiplyScalar(light.sunIntensity / Math.PI);
  const shade = new Color(light.skyFill)
    .lerp(new Color(light.groundFill), 0.5)
    .multiplyScalar(light.fillIntensity / Math.PI);
  const lit = sun.clone().add(shade);
  const contrast = luminance(lit) / luminance(shade);
  assert(contrast > 2.2 && contrast < 5, "contrast " + contrast);
  assert(shade.b / shade.r > lit.b / lit.r + 0.15);
});

test("haze keeps landmarks at 700 m and separates the mountains without erasing them", () => {
  const hazeAt = hazeShare;
  // The shader that every material runs caps the haze at the same share.
  const scene = new Scene();
  campusDaylight(scene, stubRenderer(), new DirectionalLight());
  assert(scene.fogNode);
  assert(constants(scene.fogNode).includes(air.most), "the haze shader does not use air.most");
  assert(hazeAt(40) < 0.02);
  assert(hazeAt(700) < 0.25);
  assert(hazeAt(2200) > hazeAt(700) + 0.2);
  assert(hazeAt(9000) <= air.most && air.most < 0.9);
});

test("the look pulls stray tints toward the palette, keeps wall/roof separation and leaves glass alone", () => {
  const distance = (a: Color, b: Color) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
  const target = new Color(palette.tile);
  const stray = new Color(0xc93a12);
  const before = distance(stray, target);
  assert(distance(harmonize(stray.clone()), target) < before);
  assert(luminance(harmonize(new Color(0x050505))) > 0.03);

  const sandstone = harmonize(new Color(palette.sandstone));
  const tile = harmonize(new Color(palette.tile));
  const brick = harmonize(new Color(palette.brick));
  const limestone = harmonize(new Color(palette.limestone));
  assert(luminance(sandstone) > luminance(tile) + 0.08);
  assert(tile.r - tile.g > sandstone.r - sandstone.g);
  assert(luminance(tile) > luminance(brick));
  assert(luminance(limestone) >= luminance(new Color(palette.limestone)));

  const group = new Group();
  const dark = new MeshStandardMaterial({ color: 0x000000 });
  const glass = glassMaterial();
  const original = glass.color.getHex();
  group.add(new Mesh(new BoxGeometry(), dark), new Mesh(new BoxGeometry(), dark), new Mesh(new BoxGeometry(), glass));
  applyLook(group);
  // A material shared by two meshes is only moved once.
  assert.equal(dark.color.getHex(), harmonize(new Color(0)).getHex());
  assert.equal(glass.color.getHex(), original);
});

test("three.js picks up every shared shader part, and applying the look twice changes nothing", () => {
  const scene = new Scene();
  const sun = new DirectionalLight();
  const renderer = stubRenderer();
  campusDaylight(scene, renderer, sun);
  const { library } = renderer as unknown as { library: StandardNodeLibrary };
  assert.equal(renderer.toneMapping, CustomToneMapping);
  assert.equal((library as unknown as { getToneMappingFunction(type: number): unknown }).getToneMappingFunction(CustomToneMapping), toneCurve);
  assert(scene.fogNode, "no haze over the scene");
  assert((sun as DirectionalLight & { colorNode?: Node }).colorNode, "no soft sunlight");

  // The renderer converts each material with this call before it writes a shader.
  const drawn = (material: MeshStandardMaterial) =>
    (library as unknown as { fromMaterial(m: MeshStandardMaterial): MeshStandardNodeMaterial }).fromMaterial(material);
  const map = new DataTexture(new Uint8Array(4), 1, 1) as Texture;
  const stone = sandstone({ map });
  const plain = new MeshStandardMaterial({ map });
  paintFinish(plain);
  const finish = drawn(stone).colorNode;
  assert(drawn(stone) instanceof MeshStandardNodeMaterial && finish);
  // Shared, or each wall would need a shader of its own.
  assert.equal(drawn(plain).colorNode, finish);
  assert.equal(drawn(stone.clone()).colorNode, finish);
  const glass = glassMaterial();
  assert(drawn(glass).emissiveNode && drawn(glass).emissiveNode === drawn(glass.clone()).emissiveNode);

  const group = new Group().add(new Mesh(new BoxGeometry(), stone));
  applyLook(group);
  const { version } = stone;
  applyLook(group);
  assert.equal(stone.colorNode, finish);
  assert.equal(stone.version, version);
});
