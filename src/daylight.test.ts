import { test } from "node:test";
import assert from "node:assert/strict";
import { BoxGeometry, Color, DataTexture, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import type { Node } from "three/webgpu";
import { applyLook, glassMaterial, harmonize, palette } from "./look.ts";
import { REAL } from "./surfaces/plain.ts";
import { campusTime, haze, hazeRange, hazeShare, limestone, metal, plain, sandstone, sunAt, tile, turfSun, zenith } from "./surfaces/index.ts";
import { setHour } from "./surfaces/light.ts";
import { sunLight } from "./surfaces/sky.ts";

const luminance = ({ r, g, b }: Color) => 0.213 * r + 0.715 * g + 0.072 * b;
const degrees = 180 / Math.PI;

test("the sun stands where the almanac puts it over Boulder", () => {
  const place = (when: string | Date) => {
    const { x, y, z } = sunAt(new Date(when), new Vector3());
    return { up: Math.asin(y) * degrees, bearing: (Math.atan2(x, -z) * degrees + 360) % 360 };
  };
  // Declination 23.43 at the June solstice, so noon stands at 90 - 40.0055 + 23.43.
  const noon = place("2025-06-21T19:03:00Z");
  assert(Math.abs(noon.up - 73.4) < 0.3, "noon height " + noon.up);
  assert(Math.abs(noon.bearing - 180) < 2, "noon bearing " + noon.bearing);
  // The campus standard: 107 minutes after solar noon with the sun 1.3 degrees below the equator.
  const usual = place(campusTime);
  assert(Math.abs(usual.up - 42) < 1 && Math.abs(usual.bearing - 217) < 2, JSON.stringify(usual));
  assert(place("2025-12-21T06:00:00Z").up < 0, "sun up at night");
});

test("a low sun is warmer and weaker than the sky's share of it, and the campus standard is left as it was fitted", () => {
  const at = (when: string | Date) => {
    setHour(sunAt(new Date(when), new Vector3()));
    const { r, g, b } = sunLight.value;
    return { warmth: r / b, sun: luminance(sunLight.value), sky: zenith.value, turf: turfSun.value, white: [r, g, b] };
  };
  const golden = at("2025-09-26T23:40:00Z");
  const evening = at("2025-09-26T23:20:00Z");
  const usual = at(campusTime);
  usual.white.forEach((v, i) => assert(Math.abs(v - [1, 0.945, 0.865][i]) < 0.01, "sunlight " + usual.white));
  assert(Math.abs(usual.sky - 0.135) < 0.002 && Math.abs(usual.turf - 1) < 0.01);
  assert(golden.warmth > evening.warmth * 1.15 && evening.warmth > usual.warmth * 1.2);
  assert(golden.turf > evening.turf && evening.turf > 1.2);
  assert(golden.sun > 0.6 && golden.sun < 1.1, "golden sun " + golden.sun);
});

test("haze keeps landmarks at 700 m and separates the mountains without erasing them", () => {
  assert(hazeShare(40) < 0.02);
  assert(hazeShare(700) < 0.25);
  assert(hazeShare(2200) > hazeShare(700) + 0.2);
  assert(hazeShare(9000) < 0.9);
  // The shader reads the same distance.
  const parts: Node[] = [];
  (haze().amount as unknown as Node).traverse((part) => parts.push(part));
  assert(parts.includes(hazeRange as unknown as Node), "the haze shader does not use hazeRange");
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

test("walls of one finish share a shader, whatever their tint, and applying the look twice changes nothing", () => {
  const shader = (material: unknown) => (material as { colorNode: Node }).colorNode;
  for (const make of [sandstone, limestone, tile, metal, plain]) {
    const first = shader(make());
    assert(first, make.name + " has no pattern");
    assert.equal(shader(make({ color: 0x808080 })), first, make.name + " builds a shader for each tint");
  }

  const stone = sandstone({ color: 0xccbbaa });
  const bare = new MeshStandardMaterial({ color: palette.concrete });
  const sign = new MeshStandardMaterial({ map: new DataTexture(new Uint8Array(4), 1, 1) });
  const group = new Group().add(...[stone, bare, sign].map((material) => new Mesh(new BoxGeometry(), material)));
  const pattern = shader(stone);
  applyLook(group);
  // Shared stone keeps its measured color. Bare paint gets wear. A printed sign only reflects like a real one.
  assert.equal(stone.color.getHex(), 0xccbbaa);
  assert.equal(shader(bare), shader(plain()));
  assert(Math.abs(sign.color.r - REAL) < 1e-6);
  const state = () => [stone, bare, sign].map((m) => [m.color.getHex(), m.version, shader(m) === undefined]);
  const once = state();
  applyLook(group);
  assert.deepEqual(state(), once);
  assert.equal(shader(stone), pattern);
});
