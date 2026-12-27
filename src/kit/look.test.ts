import assert from "node:assert/strict";
import test from "node:test";
import { colorOf, paint, sheetViews } from "../../scripts/look.ts";
import { drawHall, type HallPlan } from "./hall.ts";
import { even, punched, row } from "./kinds.ts";
import { Sink } from "./mesh.ts";
import { box } from "./plan.ts";
import { hip } from "./roof.ts";

// The processor drawing has to show a hall's windows. If they sit behind the wall, this count falls to nothing.

test("windows show on the drawn south face", () => {
  const plan: HallPlan = {
    name: "Test",
    floor: 0,
    walls: "sandstone",
    masses: [{ outline: box(0, 20, 0, 10), roof: hip({ eave: 6, pitch: 20 }), faces: [{ on: "s", rows: [row(1.2, even(4), punched())] }] }],
  };
  const ground = () => 0;
  const sink = new Sink();
  drawHall(plan, sink, ground);
  const view = sheetViews([sink], ground).find((part) => part.name === "south")!.view;
  const rgb = paint([sink], ground, view, 320, 220);
  const glass = colorOf("glass");
  let seen = 0;
  for (let i = 0; i < rgb.length; i += 3) {
    const near = Math.abs(rgb[i] - glass[0]) + Math.abs(rgb[i + 1] - glass[1]) + Math.abs(rgb[i + 2] - glass[2]);
    if (near < 80) seen++;
  }
  assert.ok(seen > 40, `only ${seen} glass pixels; windows may be buried behind the wall`);
});

test("a tint changes each color by its own share", () => {
  const sink = new Sink();
  sink.tone = [1, 0.5, 0.2];
  sink.face("limestone", [[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]], [0, 0, 1]);
  const ground = () => -50;
  const view = { x: 5, y: 5, z: 8, yaw: 0, pitch: 0, hfov: 40, roll: 0 };
  const [r, g, b] = paint([sink], ground, view, 9, 9).subarray(40 * 3, 41 * 3);
  const [r0, g0, b0] = colorOf("limestone");
  const light = r / r0;
  // The game multiplies in linear light, where half the light looks about three quarters as bright.
  assert.ok(Math.abs(g / (g0 * light) - 0.73) < 0.03 && Math.abs(b / (b0 * light) - 0.47) < 0.05, `drawn as ${r}, ${g}, ${b}`);
});
