// Solid shapes as distance functions, and the steps that turn one into a light mesh. Metres, y up, -z forward.

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const bump = (x, c, w) => { const t = (x - c) / w; return Math.exp(-t * t); };

/** Join two shapes with a fillet about `k` wide. */
export const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const meet = (a, b, k) => -join(-a, -b, k);
export const cut = (a, b, k) => meet(a, -b, k);

export const ball = (x, y, z, r) => Math.sqrt(x * x + y * y + z * z) - r;
export function oval(x, y, z, a, b, c) {
  const k0 = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2);
  const k1 = Math.sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2 + (z / (c * c)) ** 2);
  return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
}
export function box(x, y, z, a, b, c, r) {
  const u = Math.abs(x) - a + r, v = Math.abs(y) - b + r, w = Math.abs(z) - c + r;
  return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(w, 0)) + Math.min(Math.max(u, v, w), 0) - r;
}
/** A capsule whose radius runs from `r0` at A to `r1` at B. */
export function rod(x, y, z, A, B, r0, r1 = r0) {
  const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2];
  const px = x - A[0], py = y - A[1], pz = z - A[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (r0 + (r1 - r0) * t);
}

/** Smooth curve through rows of numbers. The first column is the position. */
export function curve(rows) {
  const n = rows.length, m = rows[0].length, out = new Float64Array(m);
  const slope = rows.map((row, i) => {
    const a = rows[Math.max(0, i - 1)], b = rows[Math.min(n - 1, i + 1)];
    return row.map((v, k) => {
      if (i === 0 || i === n - 1) return (b[k] - a[k]) / (b[0] - a[0] || 1);
      const l = (v - a[k]) / (row[0] - a[0]), r = (b[k] - v) / (b[0] - row[0]);
      return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
    });
  });
  return (s) => {
    s = clamp(s, rows[0][0], rows[n - 1][0]);
    let i = 0;
    while (i < n - 2 && rows[i + 1][0] < s) i++;
    const a = rows[i], b = rows[i + 1], h = b[0] - a[0], t = (s - a[0]) / h, u = t * t, w = u * t;
    for (let k = 1; k < m; k++)
      out[k] = (2 * w - 3 * u + 1) * a[k] + (w - 2 * u + t) * h * slope[i][k] + (3 * u - 2 * w) * b[k] + (w - u) * h * slope[i + 1][k];
    return out;
  };
}

/**
 * A limb or trunk along the line from A toward B. Rows: [metres along, half width, front, back, sideways shift, forward shift].
 * `power` 2 is an oval section, larger is squarer. Returns the distance and leaves `at` with where the point lies.
 */
export function loft(A, B, rows, { power = 2, round = 0.02, front = [0, 0, -1] } = {}) {
  const len = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
  const ax = [(B[0] - A[0]) / len, (B[1] - A[1]) / len, (B[2] - A[2]) / len];
  const d = front[0] * ax[0] + front[1] * ax[1] + front[2] * ax[2];
  let f = [front[0] - d * ax[0], front[1] - d * ax[1], front[2] - d * ax[2]];
  const fl = Math.hypot(...f);
  f = f.map((v) => v / fl);
  let s = [f[1] * ax[2] - f[2] * ax[1], f[2] * ax[0] - f[0] * ax[2], f[0] * ax[1] - f[1] * ax[0]];
  if (s[0] < 0) s = s.map((v) => -v);
  const full = rows.map((r) => [r[0], r[1], r[2], r[3] ?? r[2], r[4] ?? 0, r[5] ?? 0]);
  const at_ = curve(full), lo = full[0][0], hi = full.at(-1)[0];
  const shape = (x, y, z) => {
    const px = x - A[0], py = y - A[1], pz = z - A[2];
    const along = px * ax[0] + py * ax[1] + pz * ax[2];
    const k = at_(along);
    const u = px * s[0] + py * s[1] + pz * s[2] - k[4], v = px * f[0] + py * f[1] + pz * f[2] - k[5];
    const a = k[1], b = v > 0 ? k[2] : k[3];
    const pu = Math.abs(u / a), pv = Math.abs(v / b);
    let side;
    if (pu + pv < 1e-6) side = -Math.min(a, b);
    else {
      const e = Math.pow(pu, power) + Math.pow(pv, power), n = Math.pow(e, 1 / power);
      const g = Math.pow(e, 1 / power - 1);
      side = (n - 1) / Math.max(1e-6, Math.hypot((g * Math.pow(pu, power - 1)) / a, (g * Math.pow(pv, power - 1)) / b));
      if (side < 0) side = Math.max(side, -Math.min(a, b));
    }
    shape.along = along;
    shape.u = u;
    shape.v = v;
    shape.turn = Math.atan2(u, v);
    const cap = Math.max(lo - along, along - hi);
    return cap < -round * 2 ? side : meet(side, cap, round * 2);
  };
  shape.axis = ax;
  shape.start = A;
  return shape;
}

// Noise
const perm = new Uint8Array(512);
{
  let seed = 7;
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    const j = (seed >>> 8) % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}
const grad = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
/** Smooth noise from about -1 to 1. */
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  x -= X; y -= Y; z -= Z;
  const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
  const a = perm[X & 255] + (Y & 255), b = perm[(X + 1) & 255] + (Y & 255), k = Z & 255;
  const A = perm[a & 511] + k, B = perm[(a + 1) & 511] + k, C = perm[b & 511] + k, D = perm[(b + 1) & 511] + k;
  return lerp(
    lerp(lerp(grad(perm[A & 511], x, y, z), grad(perm[C & 511], x - 1, y, z), u), lerp(grad(perm[B & 511], x, y - 1, z), grad(perm[D & 511], x - 1, y - 1, z), u), v),
    lerp(lerp(grad(perm[(A + 1) & 511], x, y, z - 1), grad(perm[(C + 1) & 511], x - 1, y, z - 1), u), lerp(grad(perm[(B + 1) & 511], x, y - 1, z - 1), grad(perm[(D + 1) & 511], x - 1, y - 1, z - 1), u), v),
    w,
  );
}
/** Soft creases in cloth: broad rounded ridges with a few narrower valleys. About -1 to 0.6. */
export const crease = (x, y, z) => { const n = noise(x * 0.72, y * 0.72, z * 0.72), m = noise(x * 0.4 + 9, y * 0.4, z * 0.4); return (0.45 - 1.25 * Math.exp(-n * n * 11)) * (0.55 + 0.9 * smooth(-0.25, 0.45, m)) + 0.3 * m; };

/** Surface of a distance function inside a box, as a closed mesh of about `h` sized faces. */
export function mesh(f, [x0, y0, z0], [x1, y1, z1], h) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1;
  const grid = new Float32Array(nx * ny * nz).fill(1);
  const B = 6;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(x0 + (i + B / 2) * h, y0 + (j + B / 2) * h, z0 + (k + B / 2) * h);
    const far = Math.abs(c) > B * h * 1.9;
    for (let c2 = k; c2 < Math.min(nz, k + B); c2++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++)
      grid[(c2 * ny + b) * nx + a] = far ? c : f(x0 + a * h, y0 + b * h, z0 + c2 * h);
  }
  const ids = new Int32Array(nx * ny * nz).fill(-1);
  const P = [];
  const step = [1, nx, nx * ny];
  const edges = [];
  for (let a = 0; a < 8; a++) for (let d = 0; d < 3; d++) if (!(a & (1 << d))) edges.push([a, a | (1 << d)]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = (k * ny + j) * nx + i;
    let mask = 0;
    for (let a = 0; a < 8; a++) if (grid[o + (a & 1) + (a & 2 ? nx : 0) + (a & 4 ? nx * ny : 0)] < 0) mask |= 1 << a;
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of edges) {
      if (((mask >> a) & 1) === ((mask >> b) & 1)) continue;
      const ga = grid[o + (a & 1) + (a & 2 ? nx : 0) + (a & 4 ? nx * ny : 0)], gb = grid[o + (b & 1) + (b & 2 ? nx : 0) + (b & 4 ? nx * ny : 0)];
      const t = ga / (ga - gb);
      sx += lerp(a & 1, b & 1, t); sy += lerp((a >> 1) & 1, (b >> 1) & 1, t); sz += lerp((a >> 2) & 1, (b >> 2) & 1, t);
      n++;
    }
    ids[o] = P.length / 3;
    P.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
  }
  const T = [];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = (k * ny + j) * nx + i;
    const inside = grid[o] < 0;
    for (let d = 0; d < 3; d++) {
      if (grid[o + step[d]] < 0 === inside) continue;
      const u = step[(d + 1) % 3], v = step[(d + 2) % 3];
      const a = ids[o], b = ids[o - u], c = ids[o - u - v], e = ids[o - v];
      if (a < 0 || b < 0 || c < 0 || e < 0) continue;
      const D = (p, q) => (P[p * 3] - P[q * 3]) ** 2 + (P[p * 3 + 1] - P[q * 3 + 1]) ** 2 + (P[p * 3 + 2] - P[q * 3 + 2]) ** 2;
      const q = inside ? [a, b, c, e] : [a, e, c, b];
      if (D(q[0], q[2]) < D(q[1], q[3])) T.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      else T.push(q[0], q[1], q[3], q[1], q[2], q[3]);
    }
  }
  const m = { P: Float64Array.from(P), T: Int32Array.from(T) };
  settle(f, m.P, h * 0.6, 3);
  return m;
}

export function slope(f, x, y, z, e, out) {
  const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
  const l = Math.hypot(gx, gy, gz) || 1;
  out[0] = gx / l; out[1] = gy / l; out[2] = gz / l;
  return l / (2 * e);
}
/** Move points onto the surface. */
export function settle(f, P, most, rounds = 3) {
  const n = [0, 0, 0];
  for (let i = 0; i < P.length; i += 3) for (let r = 0; r < rounds; r++) {
    const d = f(P[i], P[i + 1], P[i + 2]);
    if (Math.abs(d) < 5e-5) break;
    const g = slope(f, P[i], P[i + 1], P[i + 2], 0.0006, n);
    const s = clamp(d / Math.max(0.35, g), -most, most);
    P[i] -= n[0] * s; P[i + 1] -= n[1] * s; P[i + 2] -= n[2] * s;
  }
}

/** Join edges until about `target` triangles remain, spending them where the shape bends. `care(x,y,z)` above 1 keeps more. */
export function lighten({ P, T }, target, care = () => 1) {
  const nv = P.length / 3;
  let live = T.length / 3;
  if (live <= target) return { P, T };
  P = Float64Array.from(P); T = Int32Array.from(T);
  const Q = new Float64Array(nv * 10), own = Array.from({ length: nv }, () => []);
  const cross = (a, b, c) => {
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  };
  for (let t = 0; t < T.length; t += 3) {
    const [a, b, c] = [T[t], T[t + 1], T[t + 2]];
    const n = cross(a, b, c), l = Math.hypot(...n) || 1e-12;
    const [x, y, z] = n.map((v) => v / l), w = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]);
    const s = l * care(P[a * 3], P[a * 3 + 1], P[a * 3 + 2]);
    const q = [x * x, x * y, x * z, x * w, y * y, y * z, y * w, z * z, z * w, w * w];
    for (const v of [a, b, c]) { for (let k = 0; k < 10; k++) Q[v * 10 + k] += q[k] * s; own[v].push(t); }
  }
  // A small pull toward even triangles, so flat parts do not collapse into slivers.
  const even = 2e-7;
  const stamp = new Int32Array(nv), dead = new Uint8Array(nv), gone = new Uint8Array(T.length / 3);
  const heap = [];
  const less = (a, b) => a[0] < b[0];
  const push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (!less(heap[i], heap[p])) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++; if (!less(heap[c], heap[i])) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return top; };
  const q = new Float64Array(10);
  const err = (x, y, z) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const plan = (a, b) => {
    for (let k = 0; k < 10; k++) q[k] = Q[a * 10 + k] + Q[b * 10 + k];
    const A = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], B = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], M = A.map((v, k) => (v + B[k]) / 2);
    const size = (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2 + (A[2] - B[2]) ** 2;
    let best = M, e = err(...M);
    for (const c of [A, B]) { const d = err(...c); if (d < e) { e = d; best = c; } }
    const det = q[0] * (q[4] * q[7] - q[5] * q[5]) - q[1] * (q[1] * q[7] - q[5] * q[2]) + q[2] * (q[1] * q[5] - q[4] * q[2]);
    if (Math.abs(det) > 1e-16) {
      const [r, s, t] = [-q[3], -q[6], -q[8]];
      const X = [
        (r * (q[4] * q[7] - q[5] * q[5]) - q[1] * (s * q[7] - q[5] * t) + q[2] * (s * q[5] - q[4] * t)) / det,
        (q[0] * (s * q[7] - q[5] * t) - r * (q[1] * q[7] - q[5] * q[2]) + q[2] * (q[1] * t - s * q[2])) / det,
        (q[0] * (q[4] * t - s * q[5]) - q[1] * (q[1] * t - s * q[2]) + r * (q[1] * q[5] - q[4] * q[2])) / det,
      ];
      if ((X[0] - M[0]) ** 2 + (X[1] - M[1]) ** 2 + (X[2] - M[2]) ** 2 < size * 1.5) { const d = err(...X); if (d < e) { e = d; best = X; } }
    }
    push([Math.max(0, e) + size * size * even * 1e3 + size * 1e-12, a, b, stamp[a], stamp[b], best]);
  };
  for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = T[t + k], b = T[t + ((k + 1) % 3)]; if (a < b) plan(a, b); }
  // Thin and curly shapes run out of tidy joins. A second go then takes untidy ones, which far views do not show.
  let loose = false;
  while (live > target) {
    if (!heap.length) {
      if (loose) break;
      loose = true;
      for (let t = 0; t < T.length; t += 3) if (!gone[t / 3]) for (let k = 0; k < 3; k++) { const a = T[t + k], b = T[t + ((k + 1) % 3)]; if (a < b) plan(a, b); }
      if (!heap.length) break;
    }
    const [, a, b, sa, sb, X] = pop();
    if (dead[a] || dead[b] || stamp[a] !== sa || stamp[b] !== sb) continue;
    // Refuse a join that folds a face over or pinches the surface.
    const ring = (v) => { const s = new Set(); for (const t of own[v]) if (!gone[t / 3]) for (let k = 0; k < 3; k++) s.add(T[t + k]); s.delete(v); return s; };
    const ra = ring(a), rb = ring(b);
    let common = 0;
    for (const v of ra) if (rb.has(v)) common++;
    if (loose ? common > 6 : common !== 2) continue;
    let bad = false;
    const keep = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2], P[b * 3], P[b * 3 + 1], P[b * 3 + 2]];
    const faces = [...own[a], ...own[b]].filter((t) => !gone[t / 3] && !((T[t] === a || T[t + 1] === a || T[t + 2] === a) && (T[t] === b || T[t + 1] === b || T[t + 2] === b)));
    const before = faces.map((t) => cross(T[t], T[t + 1], T[t + 2]));
    P.set(X, a * 3); P.set(X, b * 3);
    for (let i = 0; i < faces.length && !bad; i++) {
      const n = cross(T[faces[i]], T[faces[i] + 1], T[faces[i] + 2]), m = before[i], l = Math.hypot(...n), k = Math.hypot(...m);
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < (loose ? -0.3 : 0.25) * l * k || l < 1e-12) bad = true;
    }
    if (bad) { P.set(keep.slice(0, 3), a * 3); P.set(keep.slice(3), b * 3); continue; }
    for (let k = 0; k < 10; k++) Q[a * 10 + k] += Q[b * 10 + k];
    for (const t of own[b]) {
      if (gone[t / 3]) continue;
      if (T[t] === a || T[t + 1] === a || T[t + 2] === a) { gone[t / 3] = 1; live--; continue; }
      for (let k = 0; k < 3; k++) if (T[t + k] === b) T[t + k] = a;
      own[a].push(t);
    }
    own[a] = own[a].filter((t) => !gone[t / 3]);
    dead[b] = 1;
    stamp[a]++;
    for (const v of ring(a)) plan(a, v);
  }
  const map = new Int32Array(nv).fill(-1), NP = [], NT = [];
  for (let t = 0; t < T.length; t += 3) if (!gone[t / 3]) for (let k = 0; k < 3; k++) {
    const v = T[t + k];
    if (map[v] < 0) { map[v] = NP.length / 3; NP.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); }
    NT.push(map[v]);
  }
  return { P: Float64Array.from(NP), T: Int32Array.from(NT) };
}
