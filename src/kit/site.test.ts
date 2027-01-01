import assert from "node:assert/strict";
import test from "node:test";
import { MeshBasicMaterial, PerspectiveCamera } from "three";
import { hale } from "../halls/hale.ts";
import { HallModel, supplyFinishes } from "./site.ts";

test("a hall that is left far behind is given back to the renderer", () => {
  const paint = new MeshBasicMaterial();
  supplyFinishes(() => ({ plain: paint, leaving: paint, arriving: paint }));
  const { plan } = hale, model = new HallModel(plan, () => plan.floor), camera = new PerspectiveCamera();
  const { x, z } = model.far.seen[0].geometry.boundingSphere!.center;
  const look = (away: number) => {
    camera.position.set(x + away, plan.floor + 2, z);
    camera.updateMatrixWorld();
    model.update(camera);
  };
  look(0);
  const { near } = model;
  assert.ok(near, "stands near the player");
  const given = new Set<object>();
  for (const mesh of [...near.seen, near.shade]) mesh.addEventListener("dispose", ({ target }) => given.add(target));
  look(1000);
  assert.equal(model.near, undefined);
  assert.equal(given.size, near.seen.length + 1);
  look(0);
  assert.ok(model.near && model.near !== near, "stands there again");
});
