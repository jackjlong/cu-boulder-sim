import assert from "node:assert/strict";
import test from "node:test";
import { chapterHouses } from "./chapterHouses.ts";
import { frontWalk } from "./halls/parts/frontWalk.ts";
import { fromPath, houseWalks } from "./houseWalks.ts";
import { Sink } from "./kit/index.ts";

test("a front walk is as wide as its row says and follows the ground around a corner", () => {
  const slope = (x: number, z: number) => 0.1 * x - 0.05 * z;
  const walk = { house: "Test", path: [[0, 0], [6, 0], [6, 5]], half: 0.9 } as const;
  const sink = new Sink(false);
  frontWalk(walk)({ sink, ground: slope, floor: 0, wall() {}, low() {}, step() {} });
  const { list, length } = sink.position, { list: up } = sink.normal;
  let tops = 0;
  for (let i = 0; i < length; i += 3) {
    const [x, y, z] = [list[i], list[i + 1], list[i + 2]];
    // The mitred outer corner is the farthest any point lies from the line.
    assert(fromPath(walk.path, x, z) <= 0.9 * Math.SQRT2 + 1e-4);
    if (up[i + 1] < 0.9) continue;
    tops++;
    assert(Math.abs(y - slope(x, z) - 0.03) < 1e-4, `floats at ${x}, ${z}`);
  }
  assert(tops > 100);
});

test("every front walk belongs to a mapped house and has a width a person fits", () => {
  for (const { house, path, half } of houseWalks) {
    assert(chapterHouses.some(({ name }) => name === house), house);
    assert(path.length > 1 && half > 0.4 && half < 3, house);
  }
});
