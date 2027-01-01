import assert from "node:assert/strict";
import { test } from "node:test";
import type { Mesh } from "three";
import type { MeshStandardNodeMaterial, Node } from "three/webgpu";
import { sites } from "./districts.ts";
import { measured } from "./ground/land.ts";
import { eastSkyline } from "./perimeter.ts";
import { claims } from "./sites.ts";
import { night } from "./surfaces/index.ts";
import { withBlankCanvas } from "./testWorld.ts";

test("the plain blocks of the wider city have a row of separate windows on every floor", () => {
  const { position, pane } = withBlankCanvas(() => eastSkyline(measured)).geometry.attributes;
  let rows = 0;
  for (let i = 0; i < pane.count; i += 1) {
    // The first corner of a legacy pane. Only a row says how many windows it holds.
    if (pane.getX(i) || pane.getY(i) || Math.round(pane.getZ(i) * 255) !== 85 || !pane.getW(i)) continue;
    rows += 1;
    const width = Math.hypot(position.getX(i + 1) - position.getX(i), position.getZ(i + 1) - position.getZ(i));
    const each = width / Math.round(pane.getW(i) * 255);
    assert(each > 1.8 && each < 4.3, `a window every ${each.toFixed(1)} m`);
  }
  const modeled = claims();
  const plain = sites.filter((site) => !site.district && !("height" in site) && !modeled.has(site.id));
  const floors = plain.flatMap(({ ring, levels }) =>
    ring.map(([x, z], i) => (Math.hypot(ring[(i + 1) % ring.length][0] - x, ring[(i + 1) % ring.length][1] - z) > 5 ? levels : 0)));
  assert(rows > 20000);
  assert.equal(rows, floors.reduce((sum, n) => sum + n, 0));
});

test("the windows of the homes do not go on shining like the day at night", () => {
  const { material } = withBlankCanvas(() => eastSkyline(measured)) as Mesh;
  const parts: Node[] = [];
  ((material as MeshStandardNodeMaterial).emissiveNode as Node).traverse((part) => parts.push(part));
  assert(parts.includes(night as unknown as Node), "the panes give off the same light at every hour");
});
