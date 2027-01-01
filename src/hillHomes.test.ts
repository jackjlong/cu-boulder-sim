import assert from "node:assert/strict";
import test from "node:test";
import { chapterHouses } from "./chapterHouses.ts";
import { ringOf, sites } from "./districts.ts";
import { measured } from "./ground/land.ts";
import { groundShrubs, groundTrees } from "./ground/trees.ts";
import { hillHome } from "./hillHomes.ts";
import { area, inside } from "./kit/plan.ts";
import { nearSet, ringSet } from "./rings.ts";
import { claims } from "./sites.ts";
import { coreBuildings } from "./worlds/boulder/main-campus/core/footprints.ts";

test("Hill roofs cover the measured plans without bridging their open corners", () => {
  const modeled = claims();
  for (const site of sites) {
    if (!("height" in site) || modeled.has(site.id)) continue;
    const ring = site.ring as [number, number][];
    let covered = 0;
    hillHome(site, measured, (_, a, b, c, d) => {
      if (d) return; // Eaves, hoods and balconies are separate quads.
      const x = (a[0] + b[0] + c[0]) / 3, z = (a[2] + b[2] + c[2]) / 3;
      assert(inside(ring, x, z), "roof outside " + site.id);
      covered += Math.abs(area([[a[0], a[2]], [b[0], b[2]], [c[0], c[2]]]));
    });
    assert(Math.abs(covered - Math.abs(area(ring))) < 0.001, "roof area of " + site.id);
  }
});

test("the roofline across the alley follows the five houses on University", () => {
  const heights = new Map([[-2000945290, 13.4], [-2000945370, 13.5], [-2000945420, 15.8], [-2000945150, 16.4], [-2000945440, 15.6]]);
  for (const [id, top] of heights) {
    const site = sites.find(s => s.id === id);
    assert(site && "height" in site);
    let peak = -Infinity;
    hillHome(site, measured, (_, a, b, c) => { peak = Math.max(peak, a[1], b[1], c[1]); });
    assert(Math.abs(peak - top) < 0.2, "roof height of " + id);
  }
});

test("flat, gabled and hipped roofs follow the laser scan at the ridge and eaves", () => {
  for (const [id, top, pitch, angle, x, z, half] of [
    [-2000724110, 1.64, 0, 0, 0, 0, Infinity],
    [-2000723200, 43.45, 0.93, 0.3, -831.01, 460.45, Infinity],
    [-2000890260, 78.22, 0.32, 179.5, -852.7, 915.87, 0],
  ]) {
    const site = sites.find(s => s.id === id);
    assert(site && "height" in site);
    const c = Math.cos(angle * Math.PI / 180), s = Math.sin(angle * Math.PI / 180);
    let peak = -Infinity;
    hillHome(site, measured, (_, a, b, d, quad) => {
      if (quad) return;
      for (const [u, y, v] of [a, b, d]) {
        const across = Math.abs((v - z) * c - (u - x) * s);
        const along = Math.abs((u - x) * c + (v - z) * s);
        assert(Math.abs(top - pitch * Math.max(across, along - half) - y) < 1e-5);
        peak = Math.max(peak, y);
      }
    });
    assert(Math.abs(peak - top) < 1e-5);
  }
});

test("the older outlines between campus and Baseline Road are homes, not campus blocks", () => {
  const modeled = claims();
  const blocks = sites.filter(({ id, ring: [[x, z]], district, name, ...site }) =>
    x < 440 && z > -640 && z < 1000 && !district && !name && !modeled.has(id) && !("height" in site));
  assert.deepEqual(blocks.map(({ id }) => id), []);
});

/** Where the doors of a home stand, front first, by the glass that only a door has, and which way they open. */
function doors(site: (typeof sites)[number]) {
  const found: { x: number; z: number; nx: number; nz: number }[] = [];
  hillHome(site as Parameters<typeof hillHome>[0], measured, (_, a, b, c, d, finish) => {
    const w = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (finish !== "pair" || Math.abs(w - 0.72) > 0.001 || Math.abs(c[1] - b[1] - 0.74) > 0.001) return;
    found.push({ x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, nx: (b[2] - a[2]) / w, nz: (a[0] - b[0]) / w });
  });
  return found;
}

test("the doors of the homes open onto free ground, not onto a neighbor or a tree", () => {
  const modeled = claims();
  const built = ringSet([...sites, ...coreBuildings].map(({ ring }) => ringOf(ring as number[][])));
  const plants = nearSet([...groundTrees(), ...groundShrubs()]);
  let count = 0;
  for (const site of sites) {
    if (!("height" in site) || modeled.has(site.id)) continue;
    for (const { x, z, nx, nz } of doors(site)) {
      count++;
      for (const d of [0.5, 1, 1.5])
        assert(!built(x + nx * d, z + nz * d) && !plants.near(x + nx * d, z + nz * d, 0.25), `door of ${site.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  assert(count > 1900, `${count} doors`);
});

test("a chapter house without a model of its own shows its front door to the place where visitors arrive", () => {
  for (const name of ["Alpha Chi Omega", "Phi Gamma Delta", "Pi Kappa Alpha"]) {
    const { id, x, z } = chapterHouses.find((house) => house.name === name)!;
    const site = sites.find((home) => home.id === id)!;
    assert("height" in site, name);
    const front = doors(site).find((door) => (x - door.x) * door.nx + (z - door.z) * door.nz > 4);
    assert(front && Math.hypot(x - front.x, z - front.z) < 30, name);
  }
});
