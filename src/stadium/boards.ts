import type { Group } from "three";
import { drawBuffalo } from "./art.ts";
import { roundels } from "./club.ts";
import type { Kit } from "./kit.ts";
import { centre, chords, club, fieldWall, midfield, reach, shoulder, spotAt, upperNorth, upperSections, upperWest, upper, upperY, type P2, type P3 } from "./plan.ts";
import { beam } from "./rim.ts";
import { screenMesh, screens, type, type Signs } from "./screens.ts";
import { struts } from "./street.ts";

/** South board, solved from the drone photograph of 2025 and the south photograph together: 39 m wide on a slight curve over the south rim, open at the top. The picture
 * is CU's 130 by 36 ft. `back` is the street face and `front` the side toward the field, as distances from the turning centre. */
export const board = { x: 336.04, half: 19.5, foot: 3.05, y0: 4.45, y1: 15.95, back: 79.8, front: 77.3, screen: { half: 19.3, y0: 4.65, y1: 15.65 } };
const gold = "#cfb87c";
const arc = (r: number, half: number, y: number, n = 16): P3[] => {
  const a = Math.asin(half / r);
  return [...Array(n + 1).keys()].map((i): P3 => {
    const t = -a + (2 * a * i) / n;
    return [board.x + r * Math.sin(t), y, centre.z + r * Math.cos(t)];
  });
};

export function southBoard(kit: Kit) {
  const { half, foot, y0, y1, back, front, screen } = board;
  const B = arc(back, half, 0);
  const F = arc(front, half, 0);
  const flat = ([x, , z]: P3): P2 => [x, z];
  const q = (p: P3, y: number): P3 => [p[0], y, p[2]];
  for (let i = 1; i < B.length; i++) {
    kit.wall("cladding", flat(B[i - 1]), flat(B[i]), y0, y1);
    kit.wall("black", flat(F[i]), flat(F[i - 1]), y0, y1);
    kit.quad("black", q(F[i - 1], y0), q(F[i], y0), q(B[i], y0), q(B[i - 1], y0));
    // Behind the two faces the top is open, over a dark floor and frame.
    kit.quad("black", q(B[i - 1], y1 - 1.5), q(B[i], y1 - 1.5), q(F[i], y1 - 1.5), q(F[i - 1], y1 - 1.5));
    if (kit.far) continue;
    kit.quad("frame", q(B[i], y1 - 1.5), q(B[i - 1], y1 - 1.5), q(B[i - 1], y1), q(B[i], y1));
    kit.quad("frame", q(F[i - 1], y1 - 1.5), q(F[i], y1 - 1.5), q(F[i], y1), q(F[i - 1], y1));
    kit.bar("frame", q(B[i], y1 - 0.12), q(F[i], y1 - 0.12), 0.12, 0.2);
    kit.bar("frame", q(B[i - 1], y1 - 0.2), q(F[i], y1 - 0.2), 0.08);
    // Lower edge beam, with its joists seen from the pavement.
    kit.bar("black", q(B[i], y0 - 0.08), q(F[i], y0 - 0.08), 0.16, 0.3);
  }
  const beam = arc(back - 0.16, half, 0);
  for (let i = 1; i < beam.length; i++) kit.bar("black", q(beam[i - 1], (foot + y0) / 2), q(beam[i], (foot + y0) / 2), 0.32, y0 - foot);
  for (const [p, r] of [[F[0], B[0]], [B.at(-1)!, F.at(-1)!]]) kit.wall("cladding", flat(p), flat(r), y0, y1);
  for (const y of [screen.y0 - 0.12, screen.y1 + 0.02]) {
    const rim = arc(front - 0.12, screen.half + 0.12, y);
    for (let i = 1; i < rim.length; i++) kit.bar("black", rim[i - 1], rim[i], 0.16, 0.12);
  }
  for (const { x, z } of struts) {
    const yaw = Math.atan2(x - centre.x, z - centre.z);
    const at = (o: number, y: number): P3 => [x + Math.sin(yaw) * o, y, z + Math.cos(yaw) * o];
    kit.box("black", x, z, -8.6, y0 + 0.05, 0.62, 0.78, yaw, "tb");
    kit.box("precast", x, z, -8.8, -8, 1.05, 1.15, yaw, "b");
    // Arms back to the wall.
    for (const y of [foot - 0.15, 1.2]) kit.bar("black", at(-2, y), at(0, y), 0.3, 0.4);
    kit.bar("black", at(-1.6, foot + 0.4), at(0, foot + 0.4), 0.3, 0.5);
  }
}

/** The lettered street face and the picture for the bowl. */
export function boardFaces(signs: Signs, group: Group) {
  const { half, foot: y0, y1, back, front, screen } = board;
  // The lettering hangs 5 cm off the box, so the two never fight.
  const h = y1 - y0 - 0.04;
  signs.wrap(signs.draw(2 * half, h, 2048, streetFace), arc(back + 0.05, half, y0 + 0.02), h);
  // The left side of the picture is the east end.
  group.add(screenMesh(screens().south, arc(front - 0.1, screen.half, screen.y0).reverse(), screen.y1 - screen.y0));
}

function streetFace(g: CanvasRenderingContext2D, w: number, h: number) {
  const m = w / (2 * board.half);
  const Y = (y: number) => ((board.y1 - y) / (board.y1 - board.foot)) * h;
  const X = (x: number) => (x - board.x + board.half) * m;
  const rect = (x0: number, x1: number, y0: number, y1: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(X(x0), Y(y1), (x1 - x0) * m, Y(y0) - Y(y1));
  };
  const ribs = (x0: number, x1: number, y0: number, y1: number, base: string, light: string, dark: string, step: number) => {
    rect(x0, x1, y0, y1, base);
    for (let x = x0; x < x1; x += step) {
      rect(x, Math.min(x1, x + step * 0.45), y0, y1, light);
      rect(x + step * 0.45, Math.min(x1, x + step * 0.6), y0, y1, dark);
    }
  };
  // Widths are measured along the curve from the middle, on the drone photograph.
  const x0 = board.x;
  const [l, r] = [x0 - board.half, x0 + board.half];
  ribs(l, r, 4.45, 13.1, "#8b8a88", "#9d9c9a", "#6c6b6a", 0.31);
  ribs(x0 - 5.7, x0 + 5.25, 4.5, 13.1, "#dcdbd8", "#e6e5e2", "#cfcecb", 0.31);
  ribs(l, r, 13.22, 16, "#c9c8c5", "#d3d2cf", "#bbbab7", 0.62);
  rect(l, r, 13.1, 13.24, "#7b7a78");
  for (const x of [-6.02, 5.57]) rect(x0 + x - 0.32, x0 + x + 0.32, 4.45, 13.1, "#26262a");
  ribs(l, r, 3, 4.45, "#2a2a2d", "#303034", "#212124", 0.31);
  for (const [a, b] of [[-17.7, -8.75], [8.5, 17.4]]) {
    rect(x0 + a, x0 + b, 5.45, 10.6, "#1a1a1c");
    rect(x0 + a + 0.13, x0 + b - 0.13, 5.58, 10.47, "#26241f");
  }
  const line = "italic 900 100px 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif";
  type(g, "COLORADO BUFFALOES", X(x0 - 0.18) + 0.12 * m, Y(14.2), 1.6 * m, "#8d8c89", { width: 15 * m, font: line });
  type(g, "COLORADO BUFFALOES", X(x0 - 0.18), Y(14.25), 1.6 * m, "#18181a", { width: 15 * m, font: line });
  type(g, "FOLSOM FIELD", X(x0 - 0.09), Y(3.8), 0.9 * m, gold, { width: 4.7 * m, font: line });
  g.save();
  g.translate(X(x0 - 0.1), Y(8.55));
  g.shadowColor = "rgba(0,0,0,0.45)";
  g.shadowBlur = 0.2 * m;
  g.shadowOffsetX = 0.12 * m;
  g.shadowOffsetY = 0.2 * m;
  drawBuffalo(g, 8.65 * m, { body: "#17181b", mark: gold, horn: "#ffffff", edge: gold, edgeWidth: 1.5 });
  g.restore();
}

/** Ribbon boards on the field side of the beam and along the east club. */
export function ribbons(group: Group) {
  const { ribbonWest, ribbonEast, ribbonClub } = screens();
  const y = (beam.y0 + beam.y1) / 2 - ribbonWest.high / 2;
  const run = (a: number, b: number) => chords(a, b, 3.4).map((u): P3 => {
    const [x, z] = spotAt(u, beam.r0 - 0.05);
    return [x, y, z];
  }).reverse();
  group.add(screenMesh(ribbonWest, run(upperWest + 0.8, -13.8)), screenMesh(ribbonEast, run(13.8, shoulder - 0.8)));
  const line = chords(shoulder + 1, upperNorth - 1, 3.4, 6).map((u): P3 => {
    const [x, z] = spotAt(u, reach(u, club.front) - 0.08);
    return [x, 13.72, z];
  }).reverse();
  group.add(screenMesh(ribbonClub, line));
}

/** Painted signs inside the bowl: field walls, the club's name and the section numbers. */
export function bowlSigns(signs: Signs) {
  const dark = "#141517";
  const banner = signs.draw(22, 0.98, 2048, (g, w, h) => {
    g.fillStyle = dark;
    g.fillRect(0, 0, w, h);
    const font = "italic 900 100px 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif";
    type(g, "COLORADO", w * 0.25, h / 2, h * 0.62, "#e9e8e4", { font, width: w * 0.32 });
    type(g, "BUFFALOES", w * 0.75, h / 2, h * 0.62, "#e9e8e4", { font, width: w * 0.32 });
    g.translate(w / 2, h / 2);
    drawBuffalo(g, h * 1.15, { body: dark, mark: gold, horn: "#ffffff", edge: gold, edgeWidth: 1 });
  });
  for (const side of [-1, 1])
    for (const z of [midfield.z - 33, midfield.z, midfield.z + 33]) {
      const x = centre.x + side * (fieldWall.s - 0.02);
      const [z0, z1] = side < 0 ? [z + 11, z - 11] : [z - 11, z + 11];
      signs.hang(banner, [[x, -20.24, z0], [x, -20.24, z1], [x, -19.26, z1], [x, -19.26, z0]]);
    }
  signs.hang(banner, [[325, -19.95, -146.98], [347, -19.95, -146.98], [347, -18.97, -146.98], [325, -18.97, -146.98]]);
  const name = signs.draw(26, 1.5, 2048, (g, w, h) => {
    g.fillStyle = "#b9b7b2";
    g.fillRect(0, 0, w, h);
    type(g, "UNIVERSITY OF COLORADO", w / 2, h / 2, h * 0.7, "#1b1b1e", { font: "700 100px 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif", width: w * 0.84 });
    for (const x of [0.04, 0.96]) {
      g.save();
      g.translate(w * x, h / 2);
      drawBuffalo(g, h * 1.05, { body: "#1b1b1e", mark: "#b9b7b2", horn: "#b9b7b2" });
      g.restore();
    }
  });
  const wall = (z0: number, z1: number, y0: number, y1: number, box: ReturnType<Signs["draw"]>) => {
    const line = [...Array(7).keys()].map((i): P3 => {
      const u = 90 + centre.z - (z0 + ((z1 - z0) * i) / 6);
      const [x, z] = spotAt(u, reach(u, club.front) - 0.13);
      return [x, y0, z];
    });
    signs.wrap(box, line, y1 - y0);
  };
  wall(-78, -52, 23.3, 24.8, name);
  wall(-74, -56, 18.95, 19.75, signs.draw(18, 0.8, 1024, (g, w, h) => {
    g.fillStyle = "#b9b7b2";
    g.fillRect(0, 0, w, h);
    type(g, "1990 NATIONAL CHAMPIONS", w / 2, h / 2, h * 0.72, "#1b1b1e", { font: "700 100px 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif" });
  }));
  const seal = signs.draw(1, 1, 104, (g, w) => {
    g.fillStyle = "#1b1b1e";
    g.fillRect(0, 0, w, w);
    g.fillStyle = "#d9d5c8";
    g.beginPath();
    g.arc(w / 2, w / 2, w * 0.43, 0, 2 * Math.PI);
    g.fill();
    g.translate(w / 2, w / 2);
    drawBuffalo(g, w * 0.66, { body: "#1b1b1e", mark: gold, horn: "#ffffff" });
  });
  for (const { x, y, z, r, both } of roundels) {
    signs.disc(seal, [x + 0.03, y, z], r);
    if (both) signs.disc(seal, [x - 0.03, y, z], r, true);
  }
  // Section numbers over the last row of the east stand.
  for (const { number, from, to } of upperSections) {
    if (from < shoulder - 3) continue;
    const u = (Math.max(from, shoulder) + to) / 2;
    const box = signs.draw(1.5, 0.7, 128, (g, w, h) => {
      g.fillStyle = "#1a1a1c";
      g.fillRect(0, 0, w, h);
      type(g, String(number), w / 2, h / 2, h * 0.62, "#ecebe7", { font: "700 100px Arial, sans-serif" });
    });
    const at = (v: number): P3 => {
      const [x, z] = spotAt(v, reach(v, club.wall) - 0.04);
      return [x, upperY(upper.east - 1) + 1.65, z];
    };
    const k = Math.abs(u) > 90 ? 0.75 : 0.5;
    signs.wrap(box, [at(u + k), at(u - k)], 0.7);
  }
}
