import { BufferGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh } from "three";
import { bedStrips, lodgeDoor } from "../../chiPsiWalk.ts";
import { hedges } from "../../hedge.ts";
import type { Elevation, Specimen } from "../../site.ts";
import { mulch, plain } from "../../surfaces/index.ts";

// Planting in front of the Chi Psi lodge. The bed north of the steps follows the newest photograph, placed with its solved
// camera and the 2020 scan. South of the steps only the slim tree is in a photograph, so the rest repeats the north side.

const mirror = (z: number) => 2 * lodgeDoor.z - z;
/** Clipped box in front of the porch, as [north end, south end]. */
const clipped = [[196.55, 198.05], [198.2, 199.75]].flatMap(([a, b]) => [[a, b], [mirror(b), mirror(a)]]);

type Shrub = readonly [x: number, z: number, height: number, crown: number];
const north: readonly Shrub[] = [
  [-329.55, 187.2, 1.1, 0.95], [-330.15, 188.7, 0.9, 0.95], [-329.95, 190.4, 1, 0.95], [-329.3, 192.45, 1, 1], [-328.9, 193.9, 1.15, 0.9],
  [-325.6, 186, 1.35, 0.85], // before the bay
  [-327.75, 195.55, 2.5, 1.1], // loose and tall, at the end of the porch
  [-330.35, 198.35, 1.55, 0.8], [-330.65, 199.6, 1.7, 0.85], // white roses under the rail
];
const south: readonly Shrub[] = [
  [-328.8, mirror(188.9), 1, 0.95], [-328.7, mirror(190.75), 1.1, 0.9], [-328.9, mirror(195.2), 1.25, 0.9],
  [-330.4, mirror(198.4), 1.6, 0.8], [-330.6, mirror(199.8), 1.65, 0.85],
];
export const planting: Specimen[] = [
  ...[...north, ...south].map(([x, z, height, crown]) => ({ x, z, height, crown, species: "lilac" as const })),
  // A low wide tree by the north corner and a slim one before the south windows.
  { x: -329.3, z: 188.95, height: 5.9, crown: 2.7, species: "locust" },
  { x: -329.2, z: 210.9, height: 5.7, crown: 1.4, species: "ash" },
];

/** Loose stones along the edge of the bed. */
const stones = [[-330.6, 191.7, 0.12], [-330.05, 195.25, 0.17], [-330.6, 195.75, 0.11], [-331.95, 197.7, 0.1], [-329.8, mirror(192.6), 0.13], [-330.25, mirror(195.5), 0.14]];

export function lodgeBeds(ground: Elevation) {
  const group = new Group(), soil = mulch(), across = 6;
  group.name = "Chi Psi beds";
  for (const strip of bedStrips) {
    const position: number[] = [], index: number[] = [];
    strip.forEach(([[x0, z0], [x1, z1]], i) => {
      for (let j = 0; j <= across; j++) {
        const t = j / across, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        // Bark is heaped a little and thins out to the grass.
        position.push(x, ground(x, z) + (j ? 0.055 : -0.03), z);
        if (!i || !j) continue;
        const d = position.length / 3 - 1, c = d - 1, b = d - across - 1, a = b - 1;
        index.push(a, b, c, c, b, d);
      }
    });
    // Both strips have to face up, whichever way they run.
    const [[ax, az], [bx, bz]] = strip[0], [cx, cz] = strip[1][0];
    if ((bz - az) * (cx - ax) - (bx - ax) * (cz - az) < 0) index.reverse();
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const bed = new Mesh(geometry, soil);
    bed.receiveShadow = true;
    group.add(bed);
  }
  const rock = plain({ color: 0x83634f, roughness: 1 });
  stones.forEach(([x, z, r], i) => {
    const shape = new IcosahedronGeometry(r, 2), { array } = shape.attributes.position;
    for (let k = 0; k < array.length; k++) array[k] *= 0.86 + 0.22 * Math.abs(Math.sin(array[k - (k % 3)] * 37 + array[k] * 23 + i));
    shape.scale(1.25, 0.72, 1).rotateY(i * 1.7).translate(x, ground(x, z) + r * 0.3, z);
    shape.computeVertexNormals();
    const stone = new Mesh(shape, rock);
    stone.castShadow = stone.receiveShadow = true;
    group.add(stone);
  });
  group.add(hedges(clipped.map(([a, b]) => {
    const foot = ground(-331.35, (a + b) / 2);
    return { west: -331.68, east: -331.02, north: a, south: b, foot: foot - 0.05, top: foot + 0.48 };
  })));
  return { group };
}
export const lowHedges = clipped.map(([a, b]) => [{ x: -331.6, z: a }, { x: -331.1, z: a }, { x: -331.1, z: b }, { x: -331.6, z: b }]);
