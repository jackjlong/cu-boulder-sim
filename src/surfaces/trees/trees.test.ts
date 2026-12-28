import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PerspectiveCamera, Vector3, type BufferGeometry } from "three/webgpu";
import { lightCrown, type Spray } from "./crown.ts";
import { LEAF_PIXELS } from "./foliage.ts";
import { createForest } from "./forest.ts";
import { growTree, randomFrom, stance, type Species } from "./grow.ts";
import { liftOf, withLift } from "./lift.ts";
import { windBefore, windNow } from "./wind.ts";

const all: Species[] = ["ash", "maple", "locust", "elm", "oak", "linden", "pine", "spruce", "lilac"];
/** The first corner of each spray, and how many corners lie along its foot: two, or three where it is bent. */
function sprays(leaves: BufferGeometry) {
  const leaf = leaves.getAttribute("leaf");
  const out: { first: number; wide: number }[] = [];
  for (let i = 0; i < leaf.count; ) {
    const wide = leaf.getW(i + 2) ? 2 : 3;
    out.push({ first: i, wide });
    i += wide * 2;
  }
  return out;
}
const mean = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;

/** A ball of evenly scattered sprays, all given the same place in the crown so that only the leaves around them count. */
function ball(count: number, radius = 4) {
  const random = randomFrom(9);
  const sprays: Spray[] = [];
  while (sprays.length < count) {
    const at = new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(2 * radius);
    if (at.length() > radius) continue;
    sprays.push({ at, along: new Vector3(0, 1, 0), size: 0.6, open: 0.6, out: at.clone().normalize() });
  }
  return sprays;
}

test("sprays under open sky are lighter than sprays below or inside a crown", () => {
  const sprays = ball(4000);
  const lit = lightCrown(sprays, randomFrom(1));
  const light = (where: (p: Vector3) => boolean) => mean(lit.filter((_, i) => where(sprays[i].at)).map((l) => l.light));
  const top = light((p) => p.y > 3);
  assert(top > light((p) => p.y < -3) * 1.2);
  assert(top > light((p) => p.length() < 1.5) * 1.3);
  for (const { light, tone, toward } of lit) {
    assert(light >= 0 && light <= 1 && tone > 0 && tone < 1);
    assert(Math.abs(toward.length() - 1) < 1e-6);
  }
  assert.deepEqual(lightCrown([], randomFrom(1)), []);
});

test("a bough has a tone of its own, and every tone is equally common", () => {
  const sprays = ball(3000);
  const lit = lightCrown(sprays, randomFrom(1));
  const tones = lit.map((l) => l.tone).sort((a, b) => a - b);
  tones.forEach((tone, i) => assert(Math.abs(tone - (i + 0.5) / tones.length) < 1e-9));
  const near: number[] = [];
  const far: number[] = [];
  for (let i = 0; i < 600; i++)
    for (let j = 0; j < i; j++) {
      const away = sprays[i].at.distanceTo(sprays[j].at);
      const apart = Math.abs(lit[i].tone - lit[j].tone);
      if (away < 0.7) near.push(apart);
      else if (away > 3) far.push(apart);
    }
  assert(mean(near) < mean(far) * 0.85, `${mean(near)} beside ${mean(far)}`);
});

test("a tree keeps its light and colour when it changes models", () => {
  for (const species of all) {
    const { levels } = growTree(species, 1);
    const read = (level: number, part: "getX" | "getY") => {
      const leaf = levels[level].leaves.getAttribute("leaf");
      return mean(sprays(levels[level].leaves).map(({ first }) => leaf[part](first)));
    };
    assert(Math.abs(read(0, "getX") - read(1, "getX")) < 0.03, species + " light");
    assert(Math.abs(read(0, "getY") - read(1, "getY")) < 0.03, species + " tone");
    for (const { leaves } of levels)
      for (const name in leaves.attributes) assert(leaves.attributes[name].array.every(Number.isFinite), `${species} ${name}`);
  }
});

test("the same seed grows the same tree", () => {
  const [a, b] = [growTree("maple", 2), growTree("maple", 2)];
  for (const name of ["position", "normal", "leaf"])
    assert.deepEqual(a.levels[0].leaves.getAttribute(name).array, b.levels[0].leaves.getAttribute(name).array);
});

test("leaf edges are measured in the pixels of the real picture", () => {
  const file = readFileSync(new URL("../tex/leaves.webp", import.meta.url));
  assert.equal(file.toString("latin1", 12, 16), "VP8X");
  assert.equal(file.readUIntLE(24, 3) + 1, LEAF_PIXELS);
});

test("trees stand still while the clock does, as it does for reduced motion", () => {
  const forest = createForest([{ species: "lilac", x: 0, y: 0, z: -6, height: 3 }]);
  const camera = new PerspectiveCamera(60, 1.6, 0.1, 500);
  camera.updateMatrixWorld();
  for (let frame = 0; frame < 3; frame++) forest.update(camera, 0);
  assert.equal(windNow.value, 0);
  assert.equal(windBefore.value, 0);
});

test("the leaf picture's right and up can be told from the normal and the tangent", () => {
  for (const species of all)
    for (const { leaves } of growTree(species, 1).levels) {
      const [position, normal, tangent, uv] = ["position", "normal", "tangent", "uv"].map((name) => leaves.getAttribute(name));
      const at = (list: typeof position, i: number) => new Vector3().fromBufferAttribute(list as never, i);
      for (const { first: i, wide } of sprays(leaves)) {
        // Corners run left to right along the foot of a card and then along its top. Half of the cards are mirrored.
        const flip = uv.getX(i + 1) < uv.getX(i) ? -1 : 1;
        const right = at(position, i + wide - 1).sub(at(position, i)).multiplyScalar(flip);
        // In the middle where there is one. A bent spray faces two ways at its sides.
        const k = i + wide - 2;
        const up = at(position, k + wide).sub(at(position, k));
        const n = at(normal, k), t = at(tangent, k);
        assert(t.dot(right) > 0.999 * right.length(), species + " right");
        assert(n.cross(t).multiplyScalar(tangent.getW(i)).dot(up) >= 0, species + " up");
      }
    }
});

test("the lowest leaves of a grown tree hang where its stance says", () => {
  for (const species of all)
    for (const seed of [1, 2]) {
      const { height, levels } = growTree(species, seed);
      const position = levels[0].leaves.getAttribute("position");
      const middles = sprays(levels[0].leaves).map(({ first, wide }) => (position.getY(first) + position.getY(first + wide)) / 2 / height).sort((a, b) => a - b);
      const foot = middles[Math.floor(middles.length * 0.05)];
      assert(Math.abs(foot - stance[species].foot) < 0.04, `${species} ${foot}`);
      assert.equal(height, stance[species].height);
    }
});

test("a crown is raised to its measured height, more on its open side, and never off the tree", () => {
  const foot = stance.maple.foot * 14;
  const lift = liftOf({ species: "maple", height: 14, base: 4, open: { base: 6, x: 1, z: 1 } });
  assert(Math.abs(foot + lift.all - 4) < 1e-9 && Math.abs(foot + lift.all + lift.more - 6) < 1e-9);
  assert.equal(lift.toward, Math.PI / 4);
  assert.deepEqual(liftOf({ species: "ash", height: 12 }), { all: 0, more: 0, toward: 0 });
  assert(stance.maple.foot * 5 + liftOf({ species: "maple", height: 5, base: 9 }).all < 5 * 0.63);
  // Turning, warmth and brightness come out of the packed numbers as they went in.
  for (const [all, yaw] of [[-1.35, 0.4], [0, 6], [4.8, 3]]) {
    const [turned, warmth, light] = withLift([0.93, 1.12, 1.1], { ...lift, all }, yaw);
    const steps = Math.floor(turned / 2);
    const side = Math.floor(light / 2);
    assert(Math.abs(steps * 0.05 - all) < 0.026 && Math.abs(turned - steps * 2 - 0.93) < 1e-9);
    assert(Math.abs(Math.floor(side / 64) * 0.25 - lift.more) < 0.13 && Math.abs(light - side * 2 - 1.1) < 1e-9);
    assert(Math.cos(((side % 64) / 64) * 2 * Math.PI - (lift.toward - yaw)) > 0.99);
    assert.equal(warmth, 1.12);
  }
  assert.deepEqual(withLift([0.2, 0, 1], { all: 0, more: 0, toward: 0 }, 2), [0.2, 0, 1]);
});

test("a tenth to a fifth of a broadleaf crown is bent, and it has no more triangles for that", () => {
  for (const species of all) {
    const { leaves } = growTree(species, 1).levels[0];
    const cards = sprays(leaves);
    const bent = cards.filter(({ wide }) => wide === 3).length;
    if (species === "pine" || species === "spruce") assert.equal(bent, 0);
    else assert(bent > cards.length * 0.1 && bent < cards.length * 0.2 && bent < (cards.length / 0.85) * 0.17, `${species} ${bent} of ${cards.length}`);
  }
});
