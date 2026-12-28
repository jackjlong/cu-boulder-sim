import { CanvasTexture, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { step, type Pt } from "./plan.ts";
import type { Site } from "../site.ts";

export type Sign = { text: string; at: Pt; up: number; w: number; h: number; faces: "n" | "e" | "s" | "w"; ink?: string; ground?: string; out?: number };

const COLUMNS = 4;
function lettering(signs: readonly Sign[]) {
  const LINES = Math.ceil(signs.length / COLUMNS);
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 128 * LINES;
  const ctx = canvas.getContext("2d")!, [cw, ch] = [canvas.width / COLUMNS, canvas.height / LINES];
  const angle = { n: Math.PI, e: Math.PI / 2, s: 0, w: -Math.PI / 2 };
  const faces = signs.map(({ text, at, up, w, h, faces: way, ink = "#f3ead8", ground: field = "#2b2a2c", out = 0.1 }, i) => {
    const column = i % COLUMNS, line = Math.floor(i / COLUMNS);
    ctx.fillStyle = field;
    ctx.fillRect(column * cw, line * ch, cw, ch);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 84px Arial, sans-serif";
    ctx.save();
    ctx.translate((column + 0.5) * cw, (line + 0.53) * ch);
    // Keep the letters' own shape on boards of any proportion.
    const natural = (cw / ch) / (w / h), size = Math.min(1, (cw * 0.9) / (Number(ctx.measureText(text).width) * natural || 1));
    ctx.scale(size * natural, size);
    ctx.fillText(text, 0, 0);
    ctx.restore();
    const face = new PlaneGeometry(w, h), uv = face.getAttribute("uv");
    for (let j = 0; j < uv.count; j++) uv.setXY(j, (column + 0.01 + 0.98 * uv.getX(j)) / COLUMNS, 1 - (line + 0.02 + 0.96 * (1 - uv.getY(j))) / LINES);
    const a = angle[way], [x, z] = at;
    const front: Pt = [x + Math.sin(a) * 0.6, z + Math.cos(a) * 0.6];
    face.rotateY(a).translate(x + Math.sin(a) * out, step(front) + up, z + Math.cos(a) * out);
    return face;
  });
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new Mesh(mergeGeometries(faces), new MeshStandardMaterial({ map, roughness: 0.75 }));
  mesh.name = "hill-shop-names";
  mesh.receiveShadow = true;
  return mesh;
}

// One atlas and one draw per block face. Only create the canvas when the scene is built.
export function shopSigns(name: string, signs: readonly Sign[]): Site {
  return { name, build: () => ({ group: new Group().add(lettering(signs)), cull: "whole" }) };
}
