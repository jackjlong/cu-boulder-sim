import baked from "./heights.json" with { type: "json" };
import { BufferAttribute, BufferGeometry } from "three";
import hillLand from "../hill/land.json" with { type: "json" };
import { hillBox, inHill } from "../hill/box.ts";
import { leedsPatch } from "../leedsGround.ts";
import { vertexNormals } from "../normals.ts";
import { decode, type Elevation, type Tin } from "./tin.ts";

// The land of the whole map: the laser scan on Main Campus, a coarser survey round it, and University Hill.

const net = decode(baked);
export const landEnds = { x0: net.x0, z0: net.z0, x1: net.x1, z1: net.z1 };

/** The net on its own, without the Hill. */
export const surveyed: Elevation = net.read(net.heights);
/** University Hill has a finer net, let into this one and reaching farther west. scripts/ground/hill.ts bakes it. */
const hill = decode(hillLand);
const hillSurvey = hill.read(hill.heights);

/** The ground as measured, before any site digs or levels it. */
export const measured: Elevation = (x, z) => (inHill(x, z) ? hillSurvey(x, z) : surveyed(x, z));

/** Leeds has finer ground of its own, let into this one. */
const inPatch = (x: number, z: number) => x > leedsPatch.x0 && z > leedsPatch.z0 && x < leedsPatch.x1 && z < leedsPatch.z1;

export interface Land {
  /** Height of the drawn triangle at a place. */
  elevationAt: Elevation;
  /** Height at each corner of the net. */
  heights: Float32Array;
  /** The same for the net of University Hill. */
  hill: Float32Array;
}

/** Fits the nets to the ground after the sites have worked on it. `graded` is that ground at any point. */
export function layLand(graded: Elevation): Land {
  const fit = ({ places, heights }: Tin) => heights.map((_, i) => graded(places[i * 2], places[i * 2 + 1]));
  const [heights, own] = [fit(net), fit(hill)];
  const [drawn, drawnHill] = [net.read(heights), hill.read(own)];
  return { heights, hill: own, elevationAt: (x, z) => (inPatch(x, z) ? graded(x, z) : inHill(x, z) ? drawnHill(x, z) : drawn(x, z)) };
}

/** A narrow skirt hangs from the edge, over the seam with the land of src/foothills.ts. Metres out and down. */
const SKIRT = [[0, 0], [5, 2.5]];

/** `userData.buildingEnds` marks the blocks of a mesh that are drawn or skipped together. */
export const landGeometry = ({ heights }: Pick<Land, "heights">) =>
  meshOf(net, heights, (x, z) => inPatch(x, z) || inHill(x, z), (x, z) => x === net.x0 && z > hillBox.z0 && z < hillBox.z1);
/** Where the Hill meets the land of campus both nets have the same corners, so no skirt hangs there. */
export const hillGeometry = (land: Pick<Land, "hill">) => meshOf(hill, land.hill, () => false, (x, z) => x > net.x0 || (x === net.x0 && z !== hillBox.z0 && z !== hillBox.z1));

/** A net as one mesh, without the triangles in `gone` and the skirt where it is `joined` to other land. */
function meshOf(net: Tin, heights: Float32Array, gone: (x: number, z: number) => boolean, joined: (x: number, z: number) => boolean) {
  const { places, index, ends, x0, z0, x1, z1 } = net;
  const count = heights.length;
  const rim: number[] = [],
    rimIndex: number[] = [];
  const read = net.read(heights);
  const round: [number, number][] = [];
  for (let x = x0; x < x1; x += 32) round.push([x, z0]);
  for (let z = z0; z < z1; z += 32) round.push([x1, z]);
  for (let x = x1; x > x0; x -= 32) round.push([x, z1]);
  for (let z = z1; z > z0; z -= 32) round.push([x0, z]);
  const n = round.length;
  for (const [by, down] of SKIRT)
    for (const [x, z] of round) rim.push(x === x0 ? x - by : x === x1 ? x + by : x, read(x, z) - down, z === z0 ? z - by : z === z1 ? z + by : z);
  for (let r = 0; r + 1 < SKIRT.length; r++)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (joined((round[i][0] + round[j][0]) / 2, (round[i][1] + round[j][1]) / 2)) continue;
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
      if (gone(x, z)) continue;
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
