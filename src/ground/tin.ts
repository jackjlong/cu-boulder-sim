// The ground as one net of right triangles, fine where the land bends and coarse where it is flat.
// scripts/ground/heights.ts bakes it. Each square tile is two triangles, and every triangle is a leaf or is cut in
// half at the middle of its long side. Neighbors share their corners, so there are no cracks, and the height at a
// point is found by walking down the halves. The walker, the rides and the picture all use the same triangles.

export type Elevation = (x: number, z: number) => number;

export interface Baked {
  /** North-west corner, tile size and number of tiles. Sizes are whole metres. */
  x0: number;
  z0: number;
  tile: number;
  columns: number;
  rows: number;
  /** Cuts that every tile has, whether the land needs them or not. They make the blocks for culling. */
  least: number;
  /** Heights are counted in this many metres. */
  unit: number;
  /** One bit for each triangle in walking order: is it cut? */
  cuts: string;
  /** For each new corner, how far it lies from the middle of the side it was cut from. */
  steps: string;
}

export interface Tin {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** Corner places in pairs, x and z. */
  places: Float32Array;
  /** Measured height of each corner. */
  heights: Float32Array;
  /** Corners of each triangle: the two ends of the long side, then the right angle. Seen from above, counterclockwise. */
  index: Uint32Array;
  /** End of each culling block in `index`. */
  ends: number[];
  /** Reads heights off the triangles, given one height for each corner. */
  read: (heights: ArrayLike<number>) => Elevation;
}

const bytes = (text: string) => {
  const raw = atob(text);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < out.length; i++) out[i] = raw.charCodeAt(i);
  return out;
};

/** Reads heights off the halves. Apart from `decode`, or it would hold on to every array that one works with. */
function reader({ x0, z0, tile, columns, rows }: Baked, roots: Int32Array, halves: Int32Array, net: Uint32Array): Tin["read"] {
  const wide = tile * columns + 1,
    deep = tile * rows + 1;
  return (values: ArrayLike<number>): Elevation => (px, pz) => {
    const x = Math.min(wide - 1.001, Math.max(0, px - x0)),
      z = Math.min(deep - 1.001, Math.max(0, pz - z0));
    const col = Math.floor(x / tile),
      row = Math.floor(z / tile);
    const w = col * tile,
      n = row * tile;
    const far = x - w + z - n > tile;
    let code = roots[(row * columns + col) * 2 + (far ? 1 : 0)];
    let ax = far ? w + tile : w,
      az = far ? n : n + tile,
      bx = far ? w : w + tile,
      bz = far ? n + tile : n,
      cx = far ? w + tile : w,
      cz = far ? n + tile : n;
    while (code >= 0) {
      const mx = (ax + bx) / 2,
        mz = (az + bz) / 2;
      // Which side of the cut from the right angle to the middle?
      if ((x - mx) * (ax - bx) + (z - mz) * (az - bz) > 0) {
        bx = ax;
        bz = az;
        ax = cx;
        az = cz;
        code = halves[code * 2];
      } else {
        ax = bx;
        az = bz;
        bx = cx;
        bz = cz;
        code = halves[code * 2 + 1];
      }
      cx = mx;
      cz = mz;
    }
    const t = ~code * 3;
    const ux = ax - cx,
      uz = az - cz,
      vx = bx - cx,
      vz = bz - cz;
    const size = ux * ux + uz * uz;
    const u = ((x - cx) * ux + (z - cz) * uz) / size,
      v = ((x - cx) * vx + (z - cz) * vz) / size;
    const y = values[net[t + 2]];
    return y + (values[net[t]] - y) * u + (values[net[t + 1]] - y) * v;
  };
}

export function decode(baked: Baked): Tin {
  const { x0, z0, tile, columns, rows, unit, least } = baked;
  const cuts = bytes(baked.cuts),
    steps = bytes(baked.steps);
  const wide = tile * columns + 1,
    deep = tile * rows + 1;
  // Which corner stands at each whole metre, counted from 1. Most of it is never touched.
  const known = new Int32Array(wide * deep);
  const most = steps.length + 1;
  const places = new Float32Array(most * 2),
    level = new Int32Array(most);
  const index = new Uint32Array(cuts.length * 8 * 3);
  const halves = new Int32Array(cuts.length * 8 * 2);
  const ends: number[] = [];
  let bit = 0,
    at = 0,
    corners = 0,
    nodes = 0,
    triangles = 0;

  /** The next stored difference. Small ones take one byte. */
  const step = () => {
    let value = 0,
      shift = 0,
      byte: number;
    do {
      byte = steps[at++];
      value |= (byte & 127) << shift;
      shift += 7;
    } while (byte & 128);
    return (value >>> 1) ^ -(value & 1);
  };
  const corner = (x: number, z: number, guess: number) => {
    const spot = z * wide + x;
    if (known[spot]) return known[spot] - 1;
    level[corners] = guess + step();
    places[corners * 2] = x + x0;
    places[corners * 2 + 1] = z + z0;
    known[spot] = corners + 1;
    return corners++;
  };
  function walk(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, a: number, b: number, c: number, depth: number): number {
    const cut = (cuts[bit >> 3] >> (bit & 7)) & 1;
    bit++;
    let code: number;
    if (cut) {
      const mx = (ax + bx) / 2,
        mz = (az + bz) / 2;
      const m = corner(mx, mz, (level[a] + level[b]) >> 1);
      code = nodes++;
      halves[code * 2] = walk(cx, cz, ax, az, mx, mz, c, a, m, depth + 1);
      halves[code * 2 + 1] = walk(bx, bz, cx, cz, mx, mz, b, c, m, depth + 1);
    } else {
      index[triangles * 3] = a;
      index[triangles * 3 + 1] = b;
      index[triangles * 3 + 2] = c;
      code = ~triangles++;
    }
    // A block holds a few hundred triangles or one tile.
    if (depth === least && triangles * 3 - (ends.at(-1) ?? 0) > 1200) ends.push(triangles * 3);
    return code;
  }
  const roots = new Int32Array(columns * rows * 2);
  let last = 0;
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= columns; c++) last = level[corner(c * tile, r * tile, last)];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      const w = c * tile,
        n = r * tile,
        e = w + tile,
        s = n + tile;
      const [nw, ne, sw, se] = [[w, n], [e, n], [w, s], [e, s]].map(([x, z]) => known[z * wide + x] - 1);
      const k = (r * columns + c) * 2;
      roots[k] = walk(w, s, e, n, w, n, sw, ne, nw, 0);
      roots[k + 1] = walk(e, n, w, s, e, s, ne, sw, se, 0);
      if (triangles * 3 > (ends.at(-1) ?? 0)) ends.push(triangles * 3);
    }

  const net = index.slice(0, triangles * 3);
  const heights = new Float32Array(corners);
  for (let i = 0; i < corners; i++) heights[i] = level[i] * unit;

  return {
    x0,
    z0,
    x1: x0 + wide - 1,
    z1: z0 + deep - 1,
    places: places.slice(0, corners * 2),
    heights,
    index: net,
    ends,
    read: reader(baked, roots, halves.slice(0, nodes * 2), net),
  };
}

/** Bakes a net from a height for every whole metre. A corner is kept where `strain` there is over 1. */
export function encode(shape: Omit<Baked, "cuts" | "steps">, height: Float32Array, strain: Float32Array): Baked {
  const { tile, columns, rows, unit, least } = shape;
  const wide = tile * columns + 1;
  const deep = tile * rows + 1;
  const need = strain.slice();
  // From the smallest triangles up, so that no triangle stays whole while one of its halves must be cut.
  const roots: number[][] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      const w = c * tile,
        n = r * tile,
        e = w + tile,
        s = n + tile;
      roots.push([w, s, e, n, w, n], [e, n, w, s, e, s]);
    }
  const depths = 2 * Math.log2(tile);
  const lift = (list: number[], depth: number, goal: number) => {
    const [ax, az, bx, bz, cx, cz] = list;
    const mx = (ax + bx) / 2,
      mz = (az + bz) / 2;
    if (depth < goal) {
      lift([cx, cz, ax, az, mx, mz], depth + 1, goal);
      lift([bx, bz, cx, cz, mx, mz], depth + 1, goal);
      return;
    }
    if (depth + 1 >= depths) return;
    const m = mz * wide + mx;
    const left = ((az + cz) / 2) * wide + (ax + cx) / 2,
      right = ((bz + cz) / 2) * wide + (bx + cx) / 2;
    need[m] = Math.max(need[m], need[left], need[right]);
  };
  for (let goal = depths - 1; goal >= 0; goal--) for (const root of roots) lift(root, 0, goal);

  const known = new Int32Array(wide * deep).fill(-2147483648);
  const cuts: number[] = [],
    steps: number[] = [];
  let bit = 0;
  const corner = (x: number, z: number, guess: number) => {
    const spot = z * wide + x;
    if (known[spot] !== -2147483648) return known[spot];
    const value = Math.round(height[spot] / unit);
    let coded = ((value - guess) << 1) ^ ((value - guess) >> 31);
    while (coded > 127) {
      steps.push((coded & 127) | 128);
      coded >>>= 7;
    }
    steps.push(coded);
    return (known[spot] = value);
  };
  function walk(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, depth: number) {
    const mx = (ax + bx) / 2,
      mz = (az + bz) / 2;
    const cut = depth < depths && (depth < least || need[mz * wide + mx] > 1);
    if (!(bit & 7)) cuts.push(0);
    if (cut) cuts[bit >> 3] |= 1 << (bit & 7);
    bit++;
    if (!cut) return;
    corner(mx, mz, (known[az * wide + ax] + known[bz * wide + bx]) >> 1);
    walk(cx, cz, ax, az, mx, mz, depth + 1);
    walk(bx, bz, cx, cz, mx, mz, depth + 1);
  }
  let last = 0;
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= columns; c++) last = corner(c * tile, r * tile, last);
  for (const [ax, az, bx, bz, cx, cz] of roots) walk(ax, az, bx, bz, cx, cz, 0);
  const text = (list: number[]) => Buffer.from(Uint8Array.from(list)).toString("base64");
  return { ...shape, cuts: text(cuts), steps: text(steps) };
}
