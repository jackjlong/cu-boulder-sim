import type { Group } from "three";
import { drawBuffalo } from "./art.ts";
import type { Kit } from "./kit.ts";
import { centre, chords, club, fieldWall, midfield, reach, shoulder, spotAt, upperNorth, upperSections, upperWest, upper, upperY, type P2, type P3 } from "./plan.ts";
import { beam } from "./rim.ts";
import { screenMesh, screens, type, type Signs } from "./screens.ts";
import { struts } from "./street.ts";

/** South board, solved from the south photograph: 37 m wide and 12.4 m high, on a slight curve over the south rim.
 * CU gives the picture as 130 by 36 ft and the maker as 117 by 40 ft. The photograph agrees with the second. */
export const board = { x: 335.9, half: 18.4, y0: 2.9, y1: 15.35, back: 81.9, front: 78.9, screen: { half: 18.1, y0: 4.05, y1: 15.05 } };
const gold = "#cfb87c";
const arc = (r: number, half: number, y: number, n = 16): P3[] => {
  const a = Math.asin(half / r);
  return [...Array(n + 1).keys()].map((i): P3 => {
    const t = -a + (2 * a * i) / n;
    return [board.x + r * Math.sin(t), y, centre.z + r * Math.cos(t)];
  });
};

export function southBoard(kit: Kit) {
  const { half, y0, y1, back, front, screen } = board;
  const B = arc(back, half, 0);
  const F = arc(front, half, 0);
  const flat = ([x, , z]: P3): P2 => [x, z];
  // Closed box: top, foot, ends and the dark field side round the screen.
  for (let i = 1; i < B.length; i++) {
    kit.wall("cladding", flat(B[i - 1]), flat(B[i]), y0, y1);
    kit.wall("black", flat(F[i]), flat(F[i - 1]), y0, y1);
    const q = (p: P3, y: number): P3 => [p[0], y, p[2]];
    kit.quad("cladding", q(B[i - 1], y1), q(B[i], y1), q(F[i], y1 - 0.25), q(F[i - 1], y1 - 0.25));
    kit.quad("black", q(F[i - 1], y0), q(F[i], y0), q(B[i], y0), q(B[i - 1], y0));
    for (const r of [0, 1]) if (i % 2 === r && r) kit.bar("black", [B[i][0], y0 - 0.02, B[i][2]], [F[i][0], y0 - 0.02, F[i][2]], 0.16, 0.3);
  }
  for (const [p, q] of [[F[0], B[0]], [B.at(-1)!, F.at(-1)!]]) kit.wall("cladding", flat(p), flat(q), y0, y1);
  for (const y of [screen.y0 - 0.12, screen.y1 + 0.02]) {
    const rim = arc(front - 0.12, screen.half + 0.12, y);
    for (let i = 1; i < rim.length; i++) kit.bar("black", rim[i - 1], rim[i], 0.16, 0.12);
  }
  for (const { x, z } of struts) {
    kit.box("black", x, z, -8.4, y0 + 0.05, 0.62, 0.78, 0, "tb");
    kit.box("precast", x, z, -8.6, -7.7, 1.05, 1.15, 0, "b");
    // Arms back to the wall.
    for (const y of [y0 - 0.2, 1.2]) kit.box("black", x, z - 1.6, y - 0.2, y + 0.2, 0.3, 3.4);
  }
  for (let i = 0; i + 1 < struts.length; i++) kit.bar("black", [struts[i].x, y0 - 0.25, struts[i].z], [struts[i + 1].x, y0 - 0.25, struts[i + 1].z], 0.36, 0.5);
}

/** The lettered street face and the picture for the bowl. */
export function boardFaces(signs: Signs, group: Group) {
  const { half, y0, y1, back, front, screen } = board;
  // The lettering hangs 5 cm off the box, so the two never fight.
  const h = y1 - y0 - 0.04;
  signs.wrap(signs.draw(2 * half, h, 2048, streetFace), arc(back + 0.05, half, y0 + 0.02), h);
  // The left side of the picture is the east end.
  group.add(screenMesh(screens().south, arc(front - 0.1, screen.half, screen.y0).reverse(), screen.y1 - screen.y0));
}

function streetFace(g: CanvasRenderingContext2D, w: number, h: number) {
  const m = w / (2 * board.half);
  const Y = (y: number) => ((board.y1 - y) / (board.y1 - board.y0)) * h;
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
  const [l, r] = [board.x - board.half, board.x + board.half];
  ribs(l, r, 4.35, 12.6, "#8b8a88", "#9d9c9a", "#6c6b6a", 0.31);
  ribs(330.9, 341.4, 4.35, 12.6, "#dcdbd8", "#e6e5e2", "#cfcecb", 0.31);
  ribs(l, r, 12.6, 15.4, "#c9c8c5", "#d3d2cf", "#bbbab7", 0.62);
  rect(l, r, 12.5, 12.62, "#7b7a78");
  for (const x of [330.6, 341.7]) rect(x - 0.32, x + 0.32, 4.35, 12.5, "#26262a");
  ribs(l, r, 2.8, 4.35, "#2a2a2d", "#303034", "#212124", 0.31);
  for (const x of [323.4, 348.4]) {
    rect(x - 4.25, x + 4.25, 5.45, 10.4, "#1a1a1c");
    rect(x - 4.12, x + 4.12, 5.58, 10.27, "#26241f");
  }
  const line = "italic 900 100px 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif";
  type(g, "COLORADO BUFFALOES", X(336.1) + 0.12 * m, Y(14.0) + 0.1 * m, 1.35 * m, "#8d8c89", { width: 14.6 * m, font: line });
  type(g, "COLORADO BUFFALOES", X(336.1), Y(14.05), 1.35 * m, "#18181a", { width: 14.6 * m, font: line });
  type(g, "FOLSOM FIELD", X(336.05), Y(3.6), 0.82 * m, gold, { width: 4.7 * m, font: line });
  g.save();
  g.translate(X(336.1), Y(8.75));
  g.shadowColor = "rgba(0,0,0,0.45)";
  g.shadowBlur = 0.2 * m;
  g.shadowOffsetX = 0.12 * m;
  g.shadowOffsetY = 0.2 * m;
  drawBuffalo(g, 8.3 * m, { body: "#17181b", mark: gold, horn: "#ffffff", edge: gold, edgeWidth: 1.5 });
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
      const [x, z] = spotAt(u, reach(u, club.front) - 0.03);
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
