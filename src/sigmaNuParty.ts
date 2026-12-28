import { BufferGeometry, Color, Float32BufferAttribute, Group, LOD, Mesh, PerspectiveCamera, type Camera } from "three";
import { empties, type Face, type Litter } from "./empties.ts";
import type { P3 } from "./interiors/collider.ts";
import { rect } from "./kit/plan.ts";
import { dice } from "./people/dice.ts";
import { backlot, backlotSolids } from "./sigmaNuBacklot.ts";
import { onChapterWalk, pavingRise, porch, walkEdges } from "./sigmaNuWalks.ts";
import type { Elevation, Site } from "./site.ts";
import { plain } from "./surfaces/index.ts";

// One draw for every discarded drink outside and another for the stains.
function layer(group: Group, name: string, wet = false) {
  const positions: number[] = [], colors: number[] = [], color = new Color();
  const geometry = new BufferGeometry();
  const mesh = new Mesh(geometry, plain({ vertexColors: true, roughness: wet ? 0.25 : 0.4,
    transparent: wet, opacity: wet ? 0.47 : 1, depthWrite: !wet }));
  mesh.name = name;
  mesh.castShadow = !wet;
  mesh.receiveShadow = true;
  group.add(mesh);
  const draw: Face = (skin, points) => {
    color.setHex(skin.color);
    for (let i = 2; i < points.length; i++) {
      positions.push(...points[0], ...points[i - 1], ...points[i]);
      for (let j = 0; j < 3; j++) colors.push(color.r, color.g, color.b);
    }
  };
  return {
    draw,
    finish() {
      geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
      geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
      geometry.computeVertexNormals();
    },
  };
}

// The party is fictional. Cluster the mess where someone could put down a drink.
function front(ground: Elevation, litter: Litter, wet: Face) {
  const roll = dice(1015);
  const path = (x: number, z: number) => ground(x, z) + (onChapterWalk(x, z) ? pavingRise : 0);
  const drink = () => roll() < 0.42 ? "can" : roll() < 0.61 ? "bottle" : "cup";
  function spill(x: number, z: number, size: number, surface: Elevation) {
    const oil = { color: roll() < 0.2 ? 0x5f291f : 0x754218 };
    const point = (u: number, v: number): P3 => [u, surface(u, v) + 0.008, v];
    for (let i = 0; i < 10; i++) {
      const a = roll() * Math.PI * 2, d = i ? size * (1.05 + roll() * 0.52) : 0;
      const u = x + Math.cos(a) * d, v = z + Math.sin(a) * d * 0.66;
      const r = i ? size * (0.03 + roll() * 0.1) : size, edge: P3[] = [];
      for (let k = 0; k < 16; k++) {
        const t = -k * Math.PI / 8, f = r * (0.75 + roll() * 0.41);
        edge.push(point(u + f * Math.cos(t), v + f * Math.sin(t) * 0.66));
      }
      for (let k = 0; k < edge.length; k++) wet(oil, [point(u, v), edge[k], edge[(k + 1) % edge.length]]);
    }
  }
  const { center } = porch;
  // The glass block sill, the balcony handrail and the two stair parapets.
  for (const dx of [-2.83, -2.68, -2.53, -2.23, -1.15, -0.97, 0.6, 0.86, 1.06, 1.17, 2.55])
    litter(drink(), center + dx, porch.sill, porch.front - 0.07, roll() * 6);
  for (const dx of [-6.72, -6.49, -6.34, -4.38, -3.55, -3.37, -2.91, 0.73, 0.91, 3.51, 4.91, 5.06, 6.7])
    litter(drink(), center + dx, 14.71, -106.13, roll() * 6);
  for (const side of [-1, 1]) {
    const stair = center + side * porch.side;
    for (const s of [-1, 1]) {
      const x = stair + s * porch.wall;
      for (const d of [0.24, 0.47, 0.63, 0.82, 1.13, 1.45]) {
        if (roll() < 0.2) continue;
        litter(drink(), x + roll() * 0.26 - 0.13, porch.wallTop, porch.front + d, roll() * 6, d === 1.13);
      }
      spill(x, porch.front + 0.98, 0.16, () => porch.wallTop);
    }
    for (let j = 0; j < 11; j++) {
      const x = center + side * (0.28 + j * 0.32), z = -106.77 - roll() * 0.45;
      litter(drink(), x, 10.23, z, roll() * 6, roll() < 0.65);
    }
    spill(center + side * 2.1, -107.23, 0.48, () => 10.23);
    // Walk outwards from the gate, leaving the approach to both doors clear.
    for (let i = 0; i < 33; i++) {
      const z = -95.53 - i * 0.25 + roll() * 0.06;
      const { center, outer, inner } = walkEdges(z);
      const edge = i > 15 && roll() < 0.22 ? inner + 0.18 : outer + roll() * 0.75 - 0.41;
      const x = center + side * edge;
      litter(drink(), x, path(x, z), z, roll() * 6, roll() < 0.73);
    }
    for (const z of [-96.2, -98.12, -101.38, -103.24]) {
      const { center, outer } = walkEdges(z);
      spill(center + side * (outer - 0.56), z, 0.24 + roll() * 0.22, path);
    }
  }
}

// A shadow pass must not undo the player's choice of detail.
class PartyDetail extends LOD {
  override update(camera: Camera) {
    if (camera instanceof PerspectiveCamera) super.update(camera);
  }
}

export const sigmaNuParty: Site = {
  name: "Sigma Nu after the party",
  low: backlotSolids.map(([x, z, w, d]) => rect(x, z, w, d).map(([x, z]) => ({ x, z }))),
  build(ground) {
    const group = new Group();
    const drinks = layer(group, "Empties"), stains = layer(group, "Spills", true);
    const litter = empties(drinks.draw, 1063);
    backlot(group, ground, litter, stains.draw);
    front(ground, litter, stains.draw);
    drinks.finish();
    stains.finish();
    const detail = new PartyDetail();
    detail.position.set(-715, 10, -114);
    group.position.copy(detail.position).negate();
    detail.addLevel(group, 0);
    detail.addLevel(new Group(), 130, 0.06);
    return { group: new Group().add(detail), cull: "whole" };
  },
};
