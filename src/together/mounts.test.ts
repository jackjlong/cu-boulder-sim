import assert from "node:assert/strict";
import { test } from "node:test";
import { Matrix4, type InstancedMesh } from "three";
import { place } from "../people/skeleton.ts";
import { stand } from "../people/postures.ts";
import type { Rides } from "../rides/index.ts";
import { createMounts, ownRide, tip } from "./mounts.ts";
import { modes, packMoment, unpackMoment, type Moment } from "./wire.ts";

const at = { x: 10, y: 3, z: -4, yaw: 1, speed: 6, pitch: 0.1, lean: -0.2 };
const moment = (over: Partial<Moment>): Moment => ({ ...at, steer: 0.3, power: 0, jump: 0, mode: "foot", doing: "nothing", ...over });

test("every ride is told with its own numbers, and a jetpack that is off leaves its wearer on foot", () => {
  const own = (mode: string, more: object) => ownRide({ mode, [mode]: { ...at, ...more } } as unknown as Rides["state"]);
  assert.deepEqual(own("bike", { steer: 0.3, braking: true }), { ...at, mode: "bike", steer: 0.3, power: -1 });
  assert.deepEqual(own("jetpack", { steer: 0.3, thrust: 0.7 }), { ...at, mode: "jetpack", steer: 0.3, power: 0.7 });
  assert.deepEqual(own("jetpack", { steer: 0, thrust: 0 }), { mode: "jetpack" });
  assert.equal(ownRide({ mode: undefined } as Rides["state"]), undefined);
});

test("every ride but the bus is drawn, and only while somebody is on it", () => {
  const mounts = createMounts(4);
  const drawn = () => mounts.group.children.filter((flock) => flock.visible).length;
  for (const mode of modes) {
    const ride = mounts.rider(mode);
    if (mode === "foot" || mode === "bus") {
      assert.equal(ride, undefined, mode);
      continue;
    }
    mounts.start();
    const seat = ride!(moment({ mode, power: 0.7 }), 0.016, 1, 2);
    if (mode === "jetpack") mounts.wear(mode, new Matrix4());
    mounts.finish();
    assert(seat, mode);
    assert.equal(drawn(), 1, mode);
    // Upright on the ride, whatever it is.
    const { at: joints } = place(tip(seat.pose(), { pitch: 0, lean: 0 }));
    assert(joints.every((p) => p.every(Number.isFinite)), mode);
  }
  mounts.start();
  mounts.finish();
  assert.equal(drawn(), 0);
});

test("the flames of a jetpack show only while its engines run", () => {
  const mounts = createMounts(2),
    fly = mounts.rider("jetpack")!;
  /** Shapes with any size, of all that are drawn for one jetpack. */
  const shapes = (power: number) => {
    mounts.start();
    const seat = fly(moment({ mode: "jetpack", power }), 0.016, 1, 0);
    mounts.wear("jetpack", new Matrix4());
    mounts.finish();
    const flock = mounts.group.children.find((g) => g.visible)!;
    let n = 0;
    for (const mesh of flock.children as InstancedMesh[])
      for (let i = 0; i < mesh.count; i++) n += Math.abs(mesh.instanceMatrix.array[i * 16]) + Math.abs(mesh.instanceMatrix.array[i * 16 + 2]) > 0 ? 1 : 0;
    return { seat, n };
  };
  const off = shapes(0),
    on = shapes(0.8);
  assert.equal(off.seat, undefined, "on foot");
  assert(on.seat);
  assert.equal(on.n - off.n, 4, "two flames and two glowing mouths");
});

test("a body tilts about the straps of its jetpack, not about its soles", () => {
  const hips = stand(0).pelvis;
  const upright = tip(stand(0), { pitch: 0, lean: 0, pivot: 1.05 }).pelvis;
  assert.deepEqual(upright.map((v) => +v.toFixed(9)), hips.map((v) => +v.toFixed(9)));
  const flat = tip(stand(0), { pitch: -Math.PI / 2, lean: 0, pivot: 1.05 }).pelvis;
  assert(Math.abs(flat[1] - 1.05) < 0.05, `the hips stay near the straps: ${flat}`);
});

test("a jetpack at full power survives the trip", () => {
  const sent = moment({ mode: "jetpack", power: 1, pitch: -0.95, lean: 0.4 });
  const got = unpackMoment(packMoment(sent));
  assert.equal(got?.mode, "jetpack");
  assert(Math.abs(got!.power - 1) < 0.02 && Math.abs(got!.pitch + 0.95) < 0.02);
});
