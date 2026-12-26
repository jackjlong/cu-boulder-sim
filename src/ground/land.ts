import baked from "./heights.json" with { type: "json" };
import { BufferAttribute, BufferGeometry } from "three";
import { leedsPatch } from "../leedsGround.ts";
import { vertexNormals } from "../normals.ts";
import { decode, type Elevation } from "./tin.ts";

// The land of the whole map: the laser scan on Main Campus and a coarser survey round it.

const net = decode(baked);
export const landEnds = { x0: net.x0, z0: net.z0, x1: net.x1, z1: net.z1 };

/** The ground as measured, before any site digs or levels it. */
export const measured: Elevation = net.read(net.heights);

/** Leeds has finer ground of its own, let into this one. */
const inPatch = (x: number, z: number) => x > leedsPatch.x0 && z > leedsPatch.z0 && x < leedsPatch.x1 && z < leedsPatch.z1;

export interface Land {
  /** Height of the drawn triangle at a place. */
  elevationAt: Elevation;
  /** Height at each corner of the net. */
  heights: Float32Array;
}

/** Fits the net to the ground after the sites have worked on it. `graded` is that ground at any point. */
export function layLand(graded: Elevation): Land {
  const heights = new Float32Array(net.heights.length);
  for (let i = 0; i < heights.length; i++) heights[i] = graded(net.places[i * 2], net.places[i * 2 + 1]);
  const drawn = net.read(heights);
  return { heights, elevationAt: (x, z) => (inPatch(x, z) ? graded(x, z) : drawn(x, z)) };
}

/** How far the land runs on past the net, so that no edge shows through the haze. */
const APRON = [40, 200, 900];

/** The net as one mesh. `userData.buildingEnds` marks the blocks that are drawn or skipped together. */
export function landGeometry({ heights }: Pick<Land, "heights">) {
  const { places, index, ends, x0, z0, x1, z1 } = net;
  const count = heights.length;
  const rim: number[] = [],
    rimIndex: number[] = [];
  // Rings of quads round the edge. The land keeps the height it has there.
  const read = net.read(heights);
  const sides = [...APRON.keys()].map((k) => APRON[k]);
  const round: [number, number][] = [];
  for (let x = x0; x < x1; x += 64) round.push([x, z0]);
  for (let z = z0; z < z1; z += 64) round.push([x1, z]);
  for (let x = x1; x > x0; x -= 64) round.push([x, z1]);
  for (let z = z1; z > z0; z -= 64) round.push([x0, z]);
  const n = round.length;
  for (const by of [0, ...sides])
    for (const [x, z] of round) rim.push(x === x0 ? x - by : x === x1 ? x + by : x, read(x, z), z === z0 ? z - by : z === z1 ? z + by : z);
  for (let r = 0; r < sides.length; r++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [a, b, c, d] = [count + r * n + i, count + r * n + j, count + (r + 1) * n + i, count + (r + 1) * n + j];
      rimIndex.push(a, b, c, b, d, c);
    }
  const points = new Float32Array(count * 3 + rim.length);
  for (let i = 0; i < count; i++) {
    points[i * 3] = places[i * 2];
    points[i * 3 + 1] = heights[i];
    points[i * 3 + 2] = places[i * 2 + 1];
  }
  points.set(rim, count * 3);
  const list = new Uint32Array(index.length + rimIndex.length);
  const marks: number[] = [];
  let size = 0,
    from = 0;
  for (const end of ends) {
    for (let t = from; t < end; t += 3) {
      const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
      const x = (places[a * 2] + places[b * 2] + places[c * 2]) / 3,
        z = (places[a * 2 + 1] + places[b * 2 + 1] + places[c * 2 + 1]) / 3;
      if (inPatch(x, z)) continue;
      list[size++] = a;
      list[size++] = b;
      list[size++] = c;
    }
    from = end;
    if (size > (marks.at(-1) ?? 0)) marks.push(size);
  }
  list.set(rimIndex, size);
  size += rimIndex.length;
  marks.push(size);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(points, 3));
  geometry.setIndex(new BufferAttribute(list.slice(0, size), 1));
  vertexNormals(geometry);
  geometry.userData.buildingEnds = marks;
  return geometry;
}
