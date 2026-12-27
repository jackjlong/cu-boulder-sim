import assert from "node:assert/strict";
import test from "node:test";
import { distanceBar, radarScale, radarStep } from "./mapRange.ts";

test("the distance bar is a round length that fits at every zoom", () => {
  for (let scale = 0.05; scale <= 7; scale *= 1.03) {
    const { metres, pixels } = distanceBar(scale);
    assert(pixels <= 110.001 && pixels >= 43.9, `${pixels} px at ${scale}`);
    assert.match(String(metres), /^[125]0*$/);
  }
  assert.equal(distanceBar(0.5).label, "200 m");
  assert.equal(distanceBar(0.1).label, "1 km");
});

test("the small map widens smoothly with a fast ride and returns on foot", () => {
  let scale = radarScale.walk;
  assert.equal(radarStep(scale, false, 9, 0.065), radarScale.walk);
  assert.equal(radarStep(scale, true, 0, 0.065), radarScale.walk);
  for (let i = 0; i < 100; i++) {
    const next = radarStep(scale, true, 9, 0.065);
    assert(next <= scale && scale - next < 0.08);
    scale = next;
  }
  assert.equal(scale, radarScale.ride);
  for (let i = 0; i < 100; i++) scale = radarStep(scale, false, 0, 0.065);
  assert.equal(scale, radarScale.walk);
});

test("less motion keeps one view for the whole ride", () => {
  for (const speed of [0, 5, 9]) assert.equal(radarStep(radarScale.walk, true, speed, 0.065, true), radarScale.ride);
});
