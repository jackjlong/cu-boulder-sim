import { eastSkyline } from "./perimeter.ts";
import { SurfaceMaterial, concrete } from "./surfaces/index.ts";
import { landGeometry, type Land } from "./ground/land.ts";
import { campusNodes, leedsNodes } from "./ground/paint.ts";
import { kerbs, leedsPatch } from "./leedsGround.ts";
import { vertexNormals } from "./normals.ts";
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, PlaneGeometry } from "three";

type Elevation = (x: number, z: number) => number;

/** The land, painted from the baked pictures. */
export function campusSurface(land: Land) {
  const surface = new Mesh(landGeometry(land), new SurfaceMaterial("ground", {}, campusNodes()));
  surface.add(eastSkyline(land.elevationAt));
  surface.name = "core-ground";
  surface.receiveShadow = true;
  return surface;
}

/** Measured ground around Leeds on a 1 m grid, with its kerbs. */
export function leedsSurface(elevationAt: Elevation) {
  const { x0, z0, x1, z1, xs, zs } = leedsPatch;
  const grid = new PlaneGeometry(x1 - x0, z1 - z0, xs.length - 1, zs.length - 1);
  const points = grid.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < points.count; i++) {
    const x = xs[i % xs.length],
      z = zs[Math.floor(i / xs.length)];
    points.setXYZ(i, x, elevationAt(x, z), z);
  }
  vertexNormals(grid);
  const surface = new Mesh(grid, new SurfaceMaterial("ground", { name: "leeds-ground" }, leedsNodes()));
  surface.name = "leeds-ground";
  surface.receiveShadow = true;

  // Kerb stones follow the ground every half metre.
  const position: number[] = [],
    index: number[] = [];
  for (const line of kerbs) {
    const spots: [number, number][] = [];
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1],
        [bx, bz] = line[i];
      const parts = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.5));
      for (let t = i === 1 ? 0 : 1; t <= parts; t++) spots.push([ax + ((bx - ax) * t) / parts, az + ((bz - az) * t) / parts]);
    }
    spots.forEach(([x, z], i) => {
      const a = spots[Math.max(0, i - 1)],
        b = spots[Math.min(spots.length - 1, i + 1)];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = ((b[1] - a[1]) / long) * 0.08,
        nz = (-(b[0] - a[0]) / long) * 0.08;
      const y = elevationAt(x, z);
      const row = position.length / 3;
      // Foot, shoulder, shoulder, foot. The top corners are eased by a narrow chamfer.
      for (const [side, h] of [[1.25, -0.2], [1, 0.11], [0.8, 0.13], [-0.8, 0.13], [-1, 0.11], [-1.25, -0.2]])
        position.push(x + nx * side, y + h, z + nz * side);
      if (i) for (let k = 0; k < 5; k++) index.push(row + k - 6, row + k - 5, row + k, row + k, row + k - 5, row + k + 1);
      // Close both ends.
      if (i === 0 || i === spots.length - 1) for (let k = 1; k < 5; k++) index.push(row, row + k, row + k + 1);
    });
  }
  const stones = new BufferGeometry();
  stones.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  stones.setIndex(index);
  const flat = stones.toNonIndexed();
  flat.computeVertexNormals();
  const kerb = new Mesh(flat, concrete({ color: 0xbfa58f, boards: false, side: DoubleSide }));
  kerb.name = "leeds-kerbs";
  kerb.castShadow = kerb.receiveShadow = true;
  surface.add(kerb);
  return surface;
}

