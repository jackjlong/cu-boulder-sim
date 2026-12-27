import { float, mix, positionWorld, sin, texture, vec2 } from "three/tsl";
import { CanvasTexture, SRGBColorSpace, type Node } from "three/webgpu";
import { groundFrame, near, slope, tilted, type V2, type V3 } from "../surfaces/frame.ts";
import { SurfaceMaterial, shared } from "../surfaces/material.ts";
import { surfaceMap } from "../surfaces/textures.ts";
import { drawBuffalo, drawLetter } from "./art.ts";
import { centre, midfield, pitch } from "./plan.ts";

const grainUrl = new URL("../surfaces/tex/grain.jpg", import.meta.url).href;

const yard = 0.9144;
const gold = "#c9ab6a";
const white = "#eef0ea";
const black = "#131416";

/** The painted sheet, in world metres. */
export const sheet = { west: 298, east: 375, north: -150, south: -8 };

/** Everything painted on the turf, as in the June 2025 drone photograph. */
function paint(scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((sheet.east - sheet.west) * scale);
  canvas.height = Math.round((sheet.south - sheet.north) * scale);
  const g = canvas.getContext("2d")!;
  g.scale(scale, scale);
  g.translate(-sheet.west, -sheet.north);
  const rect = (x0: number, x1: number, z0: number, z1: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(x0, z0, x1 - x0, z1 - z0);
  };
  const { west, east, north, south, goalNorth, goalSouth } = pitch;
  const mid = midfield.x;
  // Plain darker green all round, and a lighter field.
  rect(sheet.west, sheet.east, sheet.north, sheet.south, "#2f6d2c");
  g.fillStyle = "#4d7a22";
  g.beginPath();
  g.roundRect(west - 4.2, north - 1.2, east - west + 8.4, south - north + 4.6, 2.4);
  g.fill();
  for (let i = 0; i < 10; i++) rect(west, east, goalNorth + (i * 2 + 1) * 5 * yard, goalNorth + (i * 2 + 2) * 5 * yard, "#3f7120");
  rect(west, east, north, goalNorth, black);
  rect(west, east, goalSouth, south, black);

  // Six foot border, and the bench band between the twenty yard lines.
  const edge = 0.9;
  rect(west - edge, west, north - edge, south + edge, white);
  rect(east, east + edge, north - edge, south + edge, white);
  rect(west - edge, east + edge, north - edge, north, white);
  rect(west - edge, east + edge, south, south + edge, white);
  const twenty = 20 * yard;
  rect(west - 3.3, west - edge + 0.01, goalNorth + twenty, goalSouth - twenty, white);
  rect(east + edge - 0.01, east + 3.3, goalNorth + twenty, goalSouth - twenty, white);

  for (let i = 0; i <= 20; i++) {
    const w = i % 20 ? 0.11 : 0.22;
    const z = goalNorth + i * 5 * yard;
    rect(west, east, z - w / 2, z + w / 2, white);
  }
  for (let i = 1; i < 100; i++) {
    if (i % 5 === 0) continue;
    const z = goalNorth + i * yard;
    for (const x of [west + 0.1, east - 0.71, mid - 6.1 - 0.61, mid + 6.1]) rect(x, x + 0.61, z - 0.055, z + 0.055, white);
  }
  for (let i = 1; i < 20; i++) for (const x of [mid - 6.1, mid + 6.1]) rect(x - 0.055, x + 0.055, goalNorth + i * 5 * yard - 0.3, goalNorth + i * 5 * yard + 0.3, white);
  for (const z of [goalNorth + 3 * yard, goalSouth - 3 * yard]) rect(mid - 0.45, mid + 0.45, z - 0.055, z + 0.055, white);
  // Dashed limit line outside the border.
  const dash = (x0: number, z0: number, x1: number, z1: number) => {
    const l = Math.hypot(x1 - x0, z1 - z0);
    g.strokeStyle = white;
    g.lineWidth = 0.1;
    g.setLineDash([0.32, 0.6]);
    g.beginPath();
    g.moveTo(x0, z0);
    g.lineTo(x1, z1);
    if (l > 0) g.stroke();
    g.setLineDash([]);
  };
  dash(west - 5.6, north - 1, west - 5.6, south - 2);
  dash(east + 5.6, north - 1, east + 5.6, south - 2);
  dash(west - 5.6, south - 2, west + 1, south + 4.1);
  dash(east + 5.6, south - 2, east - 1, south + 4.1);
  dash(west + 1, south + 4.1, east - 1, south + 4.1);

  // Numbers read from their own sideline. Arrows point to the nearer goal.
  for (let i = 1; i < 10; i++) {
    const n = String(10 * Math.min(i, 10 - i));
    const z = goalNorth + i * 10 * yard;
    for (const side of [-1, 1]) {
      const x = side < 0 ? west + 8 * yard : east - 8 * yard;
      for (const k of [0, 1]) {
        g.save();
        g.translate(x, z + side * (k ? -1.05 : 1.05));
        g.rotate(side < 0 ? Math.PI / 2 : -Math.PI / 2);
        g.font = "700 100px Rockwell, 'Roboto Slab', Georgia, serif";
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        const m = g.measureText("0");
        const tall = m.actualBoundingBoxAscent;
        g.scale(1.2 / m.width, 1.83 / tall);
        g.fillStyle = white;
        g.fillText(n[k], 0, tall / 2);
        g.restore();
      }
      if (i === 5) continue;
      const to = i < 5 ? -1 : 1;
      g.fillStyle = white;
      g.beginPath();
      g.moveTo(x - 0.23, z + to * 1.95);
      g.lineTo(x + 0.23, z + to * 1.95);
      g.lineTo(x, z + to * 2.85);
      g.fill();
    }
  }

  // BUFFALOES in each end zone. Both read from inside the field.
  const word = (text: string, z: number, turn: number) =>
    [...text].forEach((letter, i) => {
      g.save();
      g.translate(mid, z);
      g.rotate(turn);
      g.translate((i - (text.length - 1) / 2) * 3.98, 0);
      drawLetter(g, letter, 3.3, 6.1, gold, black, white, 0.1);
      g.restore();
    });
  word("BUFFALOES", (north + goalNorth) / 2, 0);
  word("BUFFALOES", (south + goalSouth) / 2, Math.PI);

  // Midfield buffalo between the hash marks: back to the east, head to the south.
  g.save();
  g.translate(mid, midfield.z);
  g.rotate(Math.PI / 2);
  drawBuffalo(g, 16.4, { body: black, mark: gold, horn: white, edge: gold, edgeWidth: 0.9 });
  g.restore();
  return canvas;
}

/** COLORADO on the black bank, drawn flat round the turning centre. The sheet is the same as the field's. */
function paintBank(g: CanvasRenderingContext2D) {
  const word = "COLORADO";
  [...word].forEach((letter, i) => {
    const a = ((3.5 - i) * 11.6 * Math.PI) / 180;
    g.save();
    g.translate(centre.x + 30.6 * Math.sin(a), centre.z + 30.6 * Math.cos(a));
    g.rotate(Math.PI - a);
    drawLetter(g, letter, 4.1, 4.9, gold, black, white, 0.11);
    g.restore();
  });
}

let field: { canvas: HTMLCanvasElement; map: CanvasTexture } | undefined;
/** The field's painted picture. Another module may draw on `canvas` in world metres, then set `map.needsUpdate`. */
export function fieldPicture() {
  if (field) return field;
  const canvas = paint(26);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 16;
  return (field = { canvas, map });
}

const over = () => positionWorld.xz.sub(vec2(sheet.west, sheet.north)).div(vec2(sheet.east - sheet.west, sheet.south - sheet.north)) as unknown as V2;

/** Short artificial grass with the paint in it. It leans one way and then the other, so the bands also catch the light. */
export function turf() {
  return new SurfaceMaterial("ground", { name: "stadium-turf" }, shared("stadium-turf", 0, () => {
    const f = groundFrame();
    const grain = surfaceMap(grainUrl);
    const uv = over();
    const ink = texture(fieldPicture().map, vec2(uv.x, uv.y.oneMinus())).rgb as unknown as V3;
    // Blades a few millimetres wide close to the eye, soft drifts far away.
    const blade = texture(grain, f.uv.div(vec2(0.11, 0.16))).b.toVar();
    const tuft = texture(grain, f.uv.div(0.42)).b;
    const worn = texture(grain, f.uv.div(vec2(23, 31))).b.sub(0.5).mul(0.16);
    const seam = sin(f.uv.y.mul(Math.PI / 4.572)).mul(0.03);
    const close = near(f, 0.012);
    const colorNode = ink.mul(worn.add(seam).add(1)).mul(mix(float(1), blade.mul(1.1).add(0.45), close.mul(0.75))).mul(mix(float(1), tuft.mul(0.5).add(0.75), 0.4));
    return { colorNode: colorNode as Node, roughnessNode: float(0.93), normalNode: tilted(f, slope(texture(grain, f.uv.div(0.16)), close.mul(0.8))) };
  }));
}

/** Black bank with the lettering, on a picture of its own. */
export function bank() {
  const s = 20;
  const box = { west: centre.x - 38, east: centre.x + 38, north: centre.z + 6, south: centre.z + 38 };
  const canvas = document.createElement("canvas");
  canvas.width = (box.east - box.west) * s;
  canvas.height = (box.south - box.north) * s;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#17181b";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.scale(s, s);
  g.translate(-box.west, -box.north);
  paintBank(g);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 16;
  return new SurfaceMaterial("ground", { name: "stadium-bank" }, shared("stadium-bank", 0, () => {
    const f = groundFrame();
    const grain = surfaceMap(grainUrl);
    const at = positionWorld.xz.sub(vec2(box.west, box.north)).div(vec2(box.east - box.west, box.south - box.north));
    const ink = texture(map, vec2(at.x, at.y.oneMinus())).rgb as unknown as V3;
    const speck = texture(grain, f.uv.div(vec2(0.11, 0.16))).b;
    const colorNode = ink.mul(mix(float(1), speck.mul(1.2).add(0.4), near(f, 0.012).mul(0.75)));
    return { colorNode: colorNode as Node, roughnessNode: float(0.9), normalNode: tilted(f, slope(texture(grain, f.uv.div(0.16)), near(f, 0.012).mul(0.8))) };
  }));
}
