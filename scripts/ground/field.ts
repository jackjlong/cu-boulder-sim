// Distance fields on a grid: how far each point is from the edge of a shape, below zero inside.
export type Line = number[][];

export class Field {
  readonly at: Float32Array;
  readonly x0: number;
  readonly z0: number;
  readonly step: number;
  readonly w: number;
  readonly h: number;
  readonly reach: number;
  constructor(x0: number, z0: number, step: number, w: number, h: number, reach: number) {
    Object.assign(this, { x0, z0, step, w, h, reach });
    this.x0 = x0; this.z0 = z0; this.step = step; this.w = w; this.h = h; this.reach = reach;
    this.at = new Float32Array(w * h).fill(reach);
  }
  like(reach = this.reach) {
    return new Field(this.x0, this.z0, this.step, this.w, this.h, reach);
  }
  private span(low: number, high: number, start: number, count: number) {
    return [Math.max(0, Math.ceil((low - start) / this.step - 0.5)), Math.min(count - 1, Math.floor((high - start) / this.step - 0.5))];
  }
  /** Distance to a chain of segments, visited near them only. */
  private near(line: Line, reach: number, visit: (k: number, away: number) => void) {
    const { step, w } = this;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1],
        [bx, bz] = line[i];
      const [c0, c1] = this.span(Math.min(ax, bx) - reach, Math.max(ax, bx) + reach, this.x0, w);
      const [r0, r1] = this.span(Math.min(az, bz) - reach, Math.max(az, bz) + reach, this.z0, this.h);
      const dx = bx - ax,
        dz = bz - az,
        l = dx * dx + dz * dz || 1;
      for (let r = r0; r <= r1; r++) {
        const z = this.z0 + (r + 0.5) * step - az;
        for (let c = c0; c <= c1; c++) {
          const x = this.x0 + (c + 0.5) * step - ax;
          const t = Math.max(0, Math.min(1, (x * dx + z * dz) / l));
          const away = Math.hypot(x - t * dx, z - t * dz);
          if (away <= reach) visit(r * w + c, away);
        }
      }
    }
  }
  line(line: Line, half: number) {
    const { at } = this;
    this.near(line, half + this.reach, (k, away) => {
      if (away - half < at[k]) at[k] = away - half;
    });
  }
  /** An outline, drawn `grow` metres larger. */
  ring(ring: Line, grow = 0) {
    const { at } = this;
    this.each(ring, (k, d) => {
      if (d - grow < at[k]) at[k] = d - grow;
    }, grow);
  }
  /** Take a shape out. */
  cut(ring: Line, grow = 0) {
    const { at } = this;
    this.each(ring, (k, d) => {
      if (grow - d > at[k]) at[k] = grow - d;
    }, grow);
  }
  cutLine(line: Line, half: number) {
    const { at } = this;
    this.near(line, half + this.reach, (k, away) => {
      if (half - away > at[k]) at[k] = half - away;
    });
  }
  private each(ring: Line, visit: (k: number, d: number) => void, grow: number) {
    const reach = this.reach + grow;
    const closed = [...ring, ring[0]];
    const [c0, c1] = this.span(Math.min(...ring.map((p) => p[0])) - reach, Math.max(...ring.map((p) => p[0])) + reach, this.x0, this.w);
    const [r0, r1] = this.span(Math.min(...ring.map((p) => p[1])) - reach, Math.max(...ring.map((p) => p[1])) + reach, this.z0, this.h);
    const cols = c1 - c0 + 1;
    if (cols < 1 || r1 < r0) return;
    const d = new Float32Array(cols * (r1 - r0 + 1)).fill(reach);
    this.near(closed, reach, (k, away) => {
      const i = (Math.floor(k / this.w) - r0) * cols + (k % this.w) - c0;
      if (away < d[i]) d[i] = away;
    });
    for (let r = r0; r <= r1; r++) {
      const z = this.z0 + (r + 0.5) * this.step;
      const cross: number[] = [];
      for (let i = 1; i < closed.length; i++) {
        const [ax, az] = closed[i - 1],
          [bx, bz] = closed[i];
        if (az > z !== bz > z) cross.push(((bx - ax) * (z - az)) / (bz - az) + ax);
      }
      cross.sort((a, b) => a - b);
      for (let i = 0, k = (r - r0) * cols; i < cols; i++, k++) {
        const x = this.x0 + (c0 + i + 0.5) * this.step;
        let inside = false;
        for (const at of cross) if (at < x) inside = !inside;
        visit(r * this.w + c0 + i, inside ? -d[k] : d[k]);
      }
    }
  }
  sample(x: number, z: number) {
    const u = Math.max(0, Math.min(this.w - 1.001, (x - this.x0) / this.step - 0.5)),
      v = Math.max(0, Math.min(this.h - 1.001, (z - this.z0) / this.step - 0.5));
    const i = Math.floor(u),
      k = Math.floor(v) * this.w + i;
    const a = this.at[k] + (this.at[k + 1] - this.at[k]) * (u - i),
      b = this.at[k + this.w] + (this.at[k + this.w + 1] - this.at[k + this.w]) * (u - i);
    return a + (b - a) * (v - Math.floor(v));
  }
  /** Round the inner corners near a point to a radius, as a kerb is laid. The field has to reach past the radius. */
  fillet(x: number, z: number, radius: number, around: number) {
    const { at, w, step } = this;
    const reach = around + radius + 1;
    const [c0, c1] = this.span(x - reach, x + reach, this.x0 + step, w - 2),
      [r0, r1] = this.span(z - reach, z + reach, this.z0 + step, this.h - 2);
    const feet: number[] = [];
    for (let r = r0 + 1; r < r1; r++)
      for (let c = c0 + 1; c < c1; c++) {
        const k = r * w + c;
        const d = at[k] - radius;
        if (Math.abs(d) > step * 0.8) continue;
        const gx = at[k + 1] - at[k - 1],
          gz = at[k + w] - at[k - w];
        const l = Math.hypot(gx, gz);
        if (l < step * 1.2) continue;
        feet.push(this.x0 + (c + 0.5) * step - (gx / l) * d, this.z0 + (r + 0.5) * step - (gz / l) * d);
      }
    if (!feet.length) return;
    const change: [number, number][] = [];
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const k = r * w + c;
        if (at[k] <= -0.6 || at[k] >= radius) continue;
        const px = this.x0 + (c + 0.5) * step,
          pz = this.z0 + (r + 0.5) * step;
        if (Math.hypot(px - x, pz - z) > around) continue;
        let best = Infinity;
        for (let i = 0; i < feet.length; i += 2) {
          const d = (feet[i] - px) ** 2 + (feet[i + 1] - pz) ** 2;
          if (d < best) best = d;
        }
        const d = radius - Math.sqrt(best);
        if (d < at[k] - 0.02) change.push([k, d]);
      }
    for (const [k, d] of change) at[k] = d;
  }
  /** Outlines where the field crosses `level`, inside on the left. */
  outlines(level = 0): Line[] {
    const { at, w, h } = this;
    const after = new Map<number, number>();
    const edge = (r: number, c: number, e: number) => (e === 0 ? (r * w + c) * 2 : e === 1 ? (r * w + c + 1) * 2 + 1 : e === 2 ? ((r + 1) * w + c) * 2 : (r * w + c) * 2 + 1);
    const table: number[][] = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []];
    for (let r = 0; r < h - 1; r++)
      for (let c = 0; c < w - 1; c++) {
        const k = r * w + c;
        const code = (at[k] < level ? 1 : 0) + (at[k + 1] < level ? 2 : 0) + (at[k + w + 1] < level ? 4 : 0) + (at[k + w] < level ? 8 : 0);
        const steps = table[code];
        for (let i = 0; i < steps.length; i += 2) after.set(edge(r, c, steps[i]), edge(r, c, steps[i + 1]));
      }
    const place = (key: number) => {
      const down = key & 1,
        k = key >> 1;
      const p = at[k] - level,
        q = at[k + (down ? w : 1)] - level;
      const t = p / (p - q);
      return [this.x0 + ((k % w) + 0.5 + (down ? 0 : t)) * this.step, this.z0 + (Math.floor(k / w) + 0.5 + (down ? t : 0)) * this.step];
    };
    const out: Line[] = [];
    const starts = new Set(after.keys());
    for (const to of after.values()) starts.delete(to);
    const run = (first: number) => {
      const line = [place(first)];
      let key = first;
      while (after.has(key)) {
        const next = after.get(key)!;
        after.delete(key);
        line.push(place(next));
        key = next;
      }
      return line;
    };
    for (const first of starts) out.push(run(first));
    while (after.size) out.push(run(after.keys().next().value!));
    return out;
  }
}

export function simplify(line: Line, tolerance: number): Line {
  if (line.length < 3) return line;
  const keep = new Uint8Array(line.length);
  keep[0] = keep[line.length - 1] = 1;
  const stack = [[0, line.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    if (b - a < 2) continue;
    const dx = line[b][0] - line[a][0],
      dz = line[b][1] - line[a][1],
      l = Math.hypot(dx, dz);
    let far = tolerance,
      at = -1;
    for (let i = a + 1; i < b; i++) {
      const [x, z] = [line[i][0] - line[a][0], line[i][1] - line[a][1]];
      const off = l > 1e-6 ? Math.abs(x * dz - z * dx) / l : Math.hypot(x, z);
      if (off > far) (far = off), (at = i);
    }
    if (at < 0) continue;
    keep[at] = 1;
    stack.push([a, at], [at, b]);
  }
  return line.filter((_, i) => keep[i]);
}
