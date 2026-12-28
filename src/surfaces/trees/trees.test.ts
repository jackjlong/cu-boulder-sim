import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PerspectiveCamera, Vector3 } from "three/webgpu";
import { lightCrown, type Spray } from "./crown.ts";
import { LEAF_PIXELS } from "./foliage.ts";
import { createForest } from "./forest.ts";
import { growTree, randomFrom, type Species } from "./grow.ts";
import { windBefore, windNow } from "./wind.ts";

const all: Species[] = ["ash", "maple", "locust", "elm", "oak", "linden", "pine", "spruce", "lilac"];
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
      return mean(Array.from({ length: leaf.count }, (_, i) => leaf[part](i)));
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
      for (let i = 0; i < position.count; i += 4) {
        // Corners run left to right along the foot of a card and then along its top. Half of the cards are mirrored.
        const flip = uv.getX(i + 1) < uv.getX(i) ? -1 : 1;
        const right = at(position, i + 1).sub(at(position, i)).multiplyScalar(flip);
        const up = at(position, i + 2).sub(at(position, i));
        const n = at(normal, i), t = at(tangent, i);
        assert(t.dot(right) > 0.999 * right.length(), species + " right");
        assert(n.cross(t).multiplyScalar(tangent.getW(i)).dot(up) >= 0, species + " up");
      }
    }
});
