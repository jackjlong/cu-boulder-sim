// node scripts/people/look.mjs <out.png> <sheet>   A quick picture of the figures without a browser. Sheets are at the end.
import { readFileSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { readPieces } from "../../src/people/pieces.ts";
import * as sk from "../../src/people/skeleton.ts";
import { gaitPose, strideAt } from "../../src/people/gait.ts";

const { zones, pieces } = readPieces(readFileSync(new URL("../../src/people/data/pieces.bin", import.meta.url)));
const lin = (h) => [16, 8, 0].map((s) => (((h >> s) & 255) / 255) ** 2.2);
export const paint = { skin: 0xc08a68, face: 0xc08a68, top: 0x2a2b2f, trim: 0xc9a54a, bottom: 0x34445c, shoe: 0xe8e6e0, sole: 0xf4f2ec, hair: 0x3a2618, bag: 0x3b3e44, strap: 0x23252a, under: 0xc9a13f, metal: 0xd0a83c, lace: 0xffffff, bottle: 0x7d8c94 };
const outfit = {
  you: ["head", "neck", "hands", "hair", "jacket", "collar", "hood", "hem", "jeans", "shoes", "soles", "laces", "pack", "straps", "pulls", "bottle"].map((n) => "you-" + n),
  m: ["m-head", "m-neck", "m-hands", "hair-neat", "m-hoodie", "m-hood", "m-jeans", "shoes", "soles"],
  f: ["f-head", "f-neck", "f-hands", "hair-long", "f-sweater", "f-slim", "shoes", "soles"],
  tee: ["m-head", "m-neck", "m-hands", "m-arms", "m-legs", "m-socks", "hair-curls", "m-tee", "m-shorts", "shoes", "soles", "m-pack", "m-straps"],
  ftee: ["f-head", "f-neck", "f-hands", "f-arms", "f-legs", "f-socks", "hair-tail", "f-tee", "f-shorts", "shoes", "soles", "tote"],
};
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const sun = norm([-0.55, 0.72, 0.45]);

function canvas(w, h) { return { w, h, c: new Float32Array(w * h * 3).fill(0.42), z: new Float32Array(w * h).fill(1e9) }; }
function draw(cv, [ox, oy, ow, oh], list, level, pose, { yaw = 0, pitch = 0.05, dist = 4, look = [0, 0.92, 0], fov = 0.45, tint = {}, tall = 1 } = {}) {
  const m = new Float32Array(sk.BONES * 12);
  sk.matrices(sk.place(pose), m);
  // The eye circles the figure. Yaw 0 looks at the back, as in the game.
  const f = [-Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  const r = [Math.cos(yaw), 0, -Math.sin(yaw)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const eye = look.map((v, k) => v - f[k] * dist), scale = oh / 2 / Math.tan(fov / 2);
  for (const name of list) {
    const p = pieces.get(name), l = p.levels[Math.min(level, p.levels.length - 1)];
    if (!l) continue;
    const zone = zones[p.zone], col = lin(tint[zone] ?? paint[zone]);
    const n = l.position.length / 3, S = new Float32Array(n * 3), N = new Float32Array(n * 3), P = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = [0, 0, 0], q = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const w = l.weights[i * 4 + k] / 255;
        if (!w) continue;
        const o = l.bones[i * 4 + k] * 12;
        for (let a = 0; a < 3; a++) {
          v[a] += w * (m[o + a * 4] * l.position[i * 3] + m[o + a * 4 + 1] * l.position[i * 3 + 1] + m[o + a * 4 + 2] * l.position[i * 3 + 2] + m[o + a * 4 + 3]);
          q[a] += w * (m[o + a * 4] * l.normal[i * 3] + m[o + a * 4 + 1] * l.normal[i * 3 + 1] + m[o + a * 4 + 2] * l.normal[i * 3 + 2]);
        }
      }
      for (let a = 0; a < 3; a++) v[a] *= tall;
      const d = v.map((c, a) => c - eye[a]);
      const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
      S.set([ox + ow / 2 + ((d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / z) * scale, oy + oh / 2 - ((d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / z) * scale, z], i * 3);
      N.set(norm(q), i * 3); P.set(v, i * 3);
    }
    for (let t = 0; t < l.index.length; t += 3) {
      const [a, b, c] = [l.index[t], l.index[t + 1], l.index[t + 2]];
      const ax = S[a * 3], ay = S[a * 3 + 1], bx = S[b * 3], by = S[b * 3 + 1], cx = S[c * 3], cy = S[c * 3 + 1];
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (area >= 0) continue;
      for (let y = Math.max(oy, Math.floor(Math.min(ay, by, cy))); y <= Math.min(oy + oh - 1, Math.ceil(Math.max(ay, by, cy))); y++)
        for (let x = Math.max(ox, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(ox + ow - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
          const w0 = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area, w1 = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area, w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          let lock = 1;
          if (l.locks) {
            // Strands of a lock, cut the way src/people/paint.ts cuts them.
            const [u, v] = [0, 1].map((k) => (w0 * l.locks[a * 3 + k] + w1 * l.locks[b * 3 + k] + w2 * l.locks[c * 3 + k]) / 255), own = l.locks[a * 3 + 2] / 255;
            if (v > 0.01 && own < 0.99) {
              const at = u * 11 + own * 83, r = Math.abs(Math.sin(Math.floor(at) * 127.1) * 43758.5453) % 1, end = r * 0.42 + 0.6;
              if (v > end || Math.abs(u * 2 - 1) > 1 - v ** 2.2 * 0.85 || Math.abs((at % 1) - 0.5) > 0.5 - 0.3 * Math.max(0, v / end - 0.25)) continue;
              lock = (own * 0.5 + 0.62) * (r * 0.4 + 0.8) * (0.6 + v * 0.6);
            }
          }
          const z = w0 * S[a * 3 + 2] + w1 * S[b * 3 + 2] + w2 * S[c * 3 + 2], o = y * cv.w + x;
          if (z >= cv.z[o]) continue;
          cv.z[o] = z;
          const nn = norm([0, 1, 2].map((k) => w0 * N[a * 3 + k] + w1 * N[b * 3 + k] + w2 * N[c * 3 + k]));
          const ao = (w0 * l.shade[a] + w1 * l.shade[b] + w2 * l.shade[c]) / 255;
          const s = Math.max(0, nn[0] * sun[0] + nn[1] * sun[1] + nn[2] * sun[2]) * 2.1 * Math.min(1, ao * 1.5), h = (0.55 + 0.45 * nn[1]) * 0.75 * ao;
          for (let k = 0; k < 3; k++) cv.c[o * 3 + k] = lock * col[k] * (s * [1, 0.95, 0.86][k] + h * [0.85, 0.95, 1.1][k]);
        }
    }
  }
}
function save(cv, file, ss = 2) {
  const w = cv.w / ss, h = cv.h / ss, raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) {
    let v = 0;
    for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) v += Math.min(1, cv.c[((y * ss + j) * cv.w + x * ss + i) * 3 + k]);
    raw[y * (w * 3 + 1) + 1 + x * 3 + k] = 255 * (v / ss / ss) ** (1 / 2.2);
  }
  const crc = (b) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
  const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(data.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
}
const grid = (cols, rows, w, h, cell) => { const cv = canvas(cols * w * 2, rows * h * 2); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) cell(cv, [i * w * 2, j * h * 2, w * 2, h * 2], j * cols + i); return cv; };

import * as po from "../../src/people/postures.ts";
const held = [["stand", () => po.stand(1)], ["talk", () => po.talk(2)], ["phone", () => po.phone(1)], ["sit", () => po.sit(1)], ["phone seat", () => po.sit(1, { doing: "phone", legs: "ahead" })], ["crossed", () => po.sit(1, { legs: "crossed", doing: "read" })], ["wheel", () => po.sit(1, { doing: "wheel" })], ["lawn", () => po.lawn(1)],
  ["lounge", () => po.lawn(1, { doing: "lounge" })], ["read", () => po.lawn(1, { doing: "read" })], ["board", () => po.hoverboard({ crouch: 0.5 })], ["scooter", () => po.scooter()], ["rail", () => po.holdRail()], ["cheer", () => po.cheer(0.2)], ["clap", () => po.cheer(0, { doing: "clap" })], ["cycle", () => po.cycle(0.1)]];
const calm = sk.newPose();
const styles = ["short", "neat", "buzz", "curls", "afro", "long", "wavy", "bob", "bun", "tail", "braids", "beard"];
const sheets = {
  hair: () => grid(6, 4, 300, 330, (cv, r, i) => { const n = styles[i % 12]; draw(cv, r, ["m-head", "m-neck", "m-tee", ...(n === "beard" ? ["hair-neat"] : []), "hair-" + n], 0, calm, { yaw: i < 12 ? 0.5 : 2.6, pitch: 0.05, dist: 1.6, look: [0, 1.58, 0], fov: 0.26, tint: { hair: 0x8d683f, top: 0x9a9c9e } }); }),
  turn: () => grid(5, 1, 320, 620, (cv, r, i) => draw(cv, r, outfit.you, 0, gaitPose(0.1, 0.01), { yaw: [0, 0.8, 1.57, 2.4, Math.PI][i], pitch: 0.08 })),
  rest: () => grid(4, 1, 400, 620, (cv, r, i) => draw(cv, r, outfit[["m", "f", "tee", "ftee"][i]], 0, calm, { yaw: 2.6, tint: { top: 0x8a9a7a } })),
  head: () => grid(4, 2, 420, 420, (cv, r, i) => draw(cv, r, outfit[i < 4 ? "you" : "f"], 0, calm, { yaw: [Math.PI, 2.45, 1.57, 0.3][i % 4], pitch: 0.02, dist: 1.6, look: [0, 1.62, 0], fov: 0.25 })),
  hand: () => grid(3, 1, 420, 420, (cv, r, i) => draw(cv, r, outfit.you, 0, calm, { yaw: [1.57, -1.57, 2.6][i], dist: 1.4, look: [0.53, 0.88, -0.01], fov: 0.22 })),
  shoe: () => grid(3, 1, 420, 420, (cv, r, i) => draw(cv, r, outfit.you, 0, calm, { yaw: [1.57, 2.5, 0.3][i], pitch: 0.35, dist: 1.6, look: [0.1, 0.1, -0.05], fov: 0.28 })),
  back: () => grid(3, 1, 520, 620, (cv, r, i) => draw(cv, r, outfit.you, 0, gaitPose(0.1, 0.01), { yaw: [0, 0.5, -0.9][i], pitch: 0.1, dist: 2.6, look: [0, 1.3, 0], fov: 0.38 })),
  walk: () => grid(8, 2, 230, 420, (cv, r, i) => draw(cv, r, outfit.you, 0, gaitPose((i % 8) / 8, 1.4), { yaw: i < 8 ? Math.PI / 2 : 0.35 })),
  run: () => grid(8, 2, 230, 420, (cv, r, i) => draw(cv, r, outfit.you, 0, gaitPose((i % 8) / 8, i < 8 ? 3 : 5.4), { yaw: Math.PI / 2 })),
  held: () => grid(8, 2, 230, 420, (cv, r, i) => draw(cv, r, outfit.m, 0, held[i][1](), { yaw: 2.2, pitch: 0.12, look: [0, 0.9, 0], tint: { top: 0x8a7a4a } })),
  held2: () => grid(8, 2, 230, 420, (cv, r, i) => draw(cv, r, outfit.you, 0, held[i][1](), { yaw: 0.9, pitch: 0.12, look: [0, 0.9, 0] })),
  kick: () => grid(8, 1, 230, 420, (cv, r, i) => draw(cv, r, outfit.m, 0, po.kick([0, 0.2, 0.46, 0.62, 0.74, 0.94, 1.2, 1.5][i]), { yaw: 1.35, pitch: 0.1, look: [0, 0.9, 0.2] })),
  talk: () => grid(8, 2, 230, 420, (cv, r, i) => draw(cv, r, outfit[i < 8 ? "tee" : "f"].filter((n) => !/pack|straps/.test(n)), 0, po.talk(i % 8, { lively: i < 8 ? 1 : 0.45, hip: i < 8 ? 1 : -1 }), { yaw: 2.6, pitch: 0.08, tint: { top: 0xa9a59a } })),
  clothes: () => grid(6, 2, 300, 400, (cv, r, i) => draw(cv, r, outfit[["m", "tee", "f", "ftee", "tee", "ftee"][i % 6]].map((n) => (i % 6 === 0 ? n.replace("m-hoodie", "m-sweater") : n)).filter((n) => !(i % 6 === 0 && n === "m-hood") && !(i % 6 > 3 && /pack|straps|tote/.test(n))), i < 6 ? 0 : 1, i % 6 === 4 ? po.cheer(0.2) : i % 6 === 5 ? po.sit(1) : calm, { yaw: [2.7, 3.6, 2.6, 3.5, 2.7, 2.4][i % 6], pitch: 0.1, dist: 3, look: [0, i % 6 === 4 ? 1.35 : i % 6 === 5 ? 0.95 : 1.28, 0], fov: 0.36, tint: { top: [0x9a9c9e, 0xc8c8c4, 0x8a7a4a, 0x8c3b34, 0x6a5278, 0x7d8f6a][i % 6], hair: i % 6 === 1 ? 0x66392a : 0x3a2618 } })),
  crowd: () => grid(6, 1, 260, 560, (cv, r, i) => draw(cv, r, outfit[["m", "f", "tee", "ftee", "m", "f"][i]], i > 3 ? 2 : 1, gaitPose(i / 6, 1.35), { yaw: i % 2 ? 0.4 : 2.6, tint: { top: [0x7d8f6a, 0xb7a58c, 0xc8c8c4, 0x8c3b34, 0x46607a, 0x55585c][i] } })),
};
const [out, ...names] = process.argv.slice(2);
if (out) for (const n of names) save(sheets[n](), out.replace("*", n));
export { draw, grid, save, sheets, outfit, strideAt };
