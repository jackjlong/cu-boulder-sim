import assert from "node:assert/strict";
import test from "node:test";
import { Group, Vector3, type Object3D } from "three";
import { ANKLE, BALL, HEEL, bone, place, spin } from "../people/skeleton.ts";
import { onSkateboard } from "./pose.ts";
import { createSkateboard, skate, tricks, type SkateInput, type SkateState, type Trick } from "./skateboard.ts";
import { createSkateboardModel } from "./skateboardModel.ts";

// Where the shoes really are against the deck and the ground, once the rider and the board are both drawn.

const STEP = 1 / 120;
const coast: SkateInput = { go: 0, fast: false, steer: 0, lift: 0 };
const push = { ...coast, go: 1 };
const flat = { rings: [], nearTrunks: [], elevationAt: (_x: number, _z: number) => 0 };
const model = createSkateboardModel(), student = new Group();
student.rotation.order = "YXZ";
const names = Object.keys(tricks) as Trick[];

/** Draw a moment as `pose` in index.ts does. Both soles are sampled at the heel, the ball and either side. */
function draw(s: SkateState, still = false) {
  model.pose(s);
  model.group.updateMatrixWorld(true);
  student.position.copy(model.group.position);
  student.rotation.set(s.pitch + 0.35 * s.pop + s.tilt, s.yaw, s.lean * 0.65 + s.wobble * 0.5);
  student.updateMatrixWorld(true);
  const frame = place(onSkateboard(s, still));
  const [front, back] = [bone.footL, bone.footR].map((foot) =>
    [HEEL, 0, -BALL / 2, -BALL].flatMap((z) => [-0.035, 0, 0.035].map((x) => {
      const offset = spin(frame.turns[foot], [x, -ANKLE, z]);
      return student.localToWorld(new Vector3(...frame.at[foot].map((v, k) => v + offset[k])));
    })));
  return { front, back, hips: student.localToWorld(new Vector3(...frame.at[bone.pelvis])) };
}
const heights = (sole: Vector3[], over: Object3D) => sole.map((p) => over.worldToLocal(p.clone()).y);
function planted(sole: Vector3[], why: string) {
  for (const y of heights(sole, model.group)) assert(Math.abs(y) < 0.0015, `${why}: ${(y * 1000).toFixed(1)} mm`);
}
/** Ride step by step. `see` gets every one of them. */
function go(ride: ReturnType<typeof createSkateboard>, seconds: number, input: SkateInput, see?: (s: SkateState) => void) {
  for (let n = Math.round(seconds / STEP); n > 0; n--) {
    ride.update(STEP, input);
    see?.(ride.state);
  }
}

test("planted shoes stay on the tilting deck through carves, hills, manuals and loose landings", () => {
  for (const grade of [-0.12, 0, 0.12])
    for (const steer of [-1, 1])
      for (const still of [false, true]) {
        const ride = createSkateboard({ ...flat, elevationAt: (x, z) => -z * grade + x * 0.03 });
        const check = (s: SkateState) => {
          const { front, back } = draw(s, still);
          if (s.clear === 0) planted(front, `front, lean ${s.lean}, pitch ${s.pitch}, pop ${s.pop}`);
          if (s.clear === 0 && s.push < 1e-4 && s.brake < 1e-4) planted(back, `back, lean ${s.lean}, pitch ${s.pitch}`);
        };
        ride.place(0, 0, 0);
        go(ride, 3, { ...push, fast: true }, check);
        go(ride, 0.6, { ...coast, steer }, check);
        go(ride, 0.5, { ...coast, manual: true }, check);
        ride.hop("tre");
        go(ride, 1.6, { ...coast, steer }, check);
        go(ride, 1, { ...coast, go: -1 }, check);
      }
});

test("the pushing shoe meets the ground without sinking into it, even in a hard carve", () => {
  for (const steer of [-1, 0, 1]) {
    const ride = createSkateboard(flat);
    ride.place(0, 0, 0);
    let touched = 0;
    go(ride, 4, { ...push, fast: true, steer }, (s) => {
      const low = Math.min(...draw(s).back.map((p) => p.y - s.y));
      assert(low > -0.004, `${(low * 1000).toFixed(1)} mm`);
      if (s.push > 0.99) {
        assert(low < 0.004);
        touched++;
      }
    });
    assert(touched > 20);
  }
});

test("no shoe passes through the board while it flips or spins, whichever end leads", () => {
  for (const trick of names)
    for (const first of [undefined, "shove"] as const) {
      const ride = createSkateboard(flat);
      ride.place(0, 0, 0);
      go(ride, 2, push);
      if (first) {
        ride.hop(first);
        go(ride, 1.5, push);
        go(ride, 0.8, coast);
        assert.equal(ride.state.facing, -1);
      }
      ride.hop(trick);
      go(ride, 1, coast, (s) => {
        if (!s.airborne || s.push > 0.01) return;
        const { front, back } = draw(s);
        const board = model.group.children[0];
        for (const p of [...front, ...back].map((q) => board.worldToLocal(q))) {
          const tip = Math.max(0, Math.abs(p.z) - 0.313) / 0.105;
          if (tip >= 1 || Math.abs(p.x) > 0.107 * Math.sqrt(1 - tip ** 2)) continue;
          const top = 0.006 * (p.x / 0.107) ** 2 + 1.65 * Math.max(0, Math.abs(p.z) - 0.248) ** 2;
          // Up to 8 mm of a flat sole rests in the curve of the concave and the kick.
          assert(p.y > top - 0.008 || p.y < top - 0.013, `${trick} at ${s.airTime.toFixed(3)}: ${((p.y - top) * 1000).toFixed(1)} mm`);
        }
      });
    }
});

test("an ollie keeps the board against both soles, and each flip is flicked its own way", () => {
  const kicks: number[] = [];
  for (const trick of names) {
    const ride = createSkateboard(flat);
    ride.place(0, 0, 0);
    go(ride, 2, push);
    go(ride, 0.8, coast);
    ride.hop(trick);
    let kick = 0, clear = 0, lag = 0;
    go(ride, 1, coast, (s) => {
      if (Math.abs(s.kick) > Math.abs(kick)) kick = s.kick;
      clear = Math.max(clear, s.clear);
      const { front, back } = draw(s);
      const [a, b] = [front, back].map((sole) => Math.min(...heights(sole, model.group)));
      lag = Math.max(lag, Math.abs(a - b));
      if (trick === "ollie") {
        planted(front, trick);
        planted(back, trick);
      }
    });
    kicks.push(Math.round(kick));
    assert(lag < 0.04, `${trick}: the shoes leave ${lag} m apart`);
    assert(trick === "ollie" ? clear === 0 : clear > 0.5);
    assert(ride.state.kick === 0 && ride.state.scoop === 0 && ride.state.clear === 0);
  }
  assert.deepEqual(kicks.map((k) => k + 0), names.map((name) => Math.sign(tricks[name].flips)));
});

test("the knees take up a kerb, feel nothing on a steady hill, and the hips never lurch", () => {
  const kerb = createSkateboard({ ...flat, elevationAt: (_x, z) => (z < -14 ? 0.12 : 0) });
  kerb.place(0, 0, 0);
  go(kerb, 2.2, push);
  go(kerb, 0.4, coast);
  let last = draw(kerb.state).hips.y, boardLast = kerb.state.y, fastest = 0, board = 0, astray = 0, felt = 0;
  go(kerb, 1.4, coast, (s) => {
    const { hips } = draw(s);
    fastest = Math.max(fastest, Math.abs(hips.y - last));
    board = Math.max(board, Math.abs(s.y - boardLast));
    astray = Math.max(astray, Math.abs(hips.z - s.z));
    felt = Math.max(felt, s.bump);
    last = hips.y;
    boardLast = s.y;
  });
  assert(kerb.state.z < -15 && felt > 0.05 && Math.abs(kerb.state.bump) < 0.002);
  assert(fastest < board * 0.5, `hips ${fastest}, board ${board}`);
  assert(astray < 0.09, `hips ${astray} m off the board`);

  const hill = createSkateboard({ ...flat, elevationAt: (_x, z) => -z * 0.1 });
  hill.place(0, 0, 0);
  go(hill, 3, push, (s) => assert(Math.abs(s.bump) < 0.03));
  go(hill, 0.6, coast);
  assert(Math.abs(hill.state.bump) < 0.004 && Math.abs(hill.state.slope - hill.state.pitch) < 1e-3);
  assert(Math.abs(draw(hill.state).hips.z - hill.state.z) < 0.05);
});

test("a carve leans the hips inside the turn, and a manual carries them back over the rear wheels", () => {
  for (const steer of [-1, 1]) {
    const ride = createSkateboard(flat);
    ride.place(0, 0, 0);
    go(ride, 3, push);
    go(ride, 0.6, { ...coast, steer });
    const { hips } = draw(ride.state), s = ride.state;
    const right = (hips.x - s.x) * Math.cos(s.yaw) - (hips.z - s.z) * Math.sin(s.yaw);
    assert(right * steer > 0.15, `${right}`);
  }
  const ride = createSkateboard(flat);
  ride.place(0, 0, 0);
  go(ride, 3, push);
  go(ride, 0.5, { ...coast, manual: true });
  const { hips } = draw(ride.state);
  assert(ride.state.balancing && Math.abs(hips.z - ride.state.z - skate.axle) < 0.06);
});

test("the body moves the same at any frame rate", () => {
  const world = { ...flat, elevationAt: (x: number, z: number) => 0.1 * Math.sin(z * 0.8) + (z < -9 ? 0.1 : 0) + 0.02 * x };
  function run(dt: number) {
    const ride = createSkateboard(world);
    const seen: number[][] = [];
    ride.place(0, 0, 0);
    for (const [input, trick] of [[push], [{ ...push, steer: 1 }], [coast, "kickflip"], [{ ...coast, steer: -1 }], [coast, "tre"]] as [SkateInput, Trick?][]) {
      if (trick) ride.hop(trick);
      for (let part = 0; part < 5; part++) {
        for (let left = 0.2; left > 1e-9; left -= dt) ride.update(Math.min(dt, left), input);
        const s = ride.state;
        seen.push([s.bump, s.slope, s.clear, s.kick, s.scoop, ...onSkateboard(s).pelvis]);
      }
    }
    return seen.flat();
  }
  const steady = run(STEP);
  for (const dt of [1 / 30, 1 / 60, 1 / 144, 1 / 240, 0.0173])
    run(dt).forEach((v, i) => assert(Math.abs(v - steady[i]) < 1e-6, `${dt}: ${v} and ${steady[i]}`));
});
