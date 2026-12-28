import {
  BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial, SRGBColorSpace,
} from "three";
import { fract, positionLocal, sin, uv, vec3 } from "three/tsl";
import { breezeTime } from "./breeze.ts";
import { withNodes } from "./surfaces/index.ts";

// The August 2014 view from the lawn shows Colorado, the US, then a folded
// black, white and gold flag. Use the chapter colours and a simplified coil
// for the partly hidden emblem. One canvas across all three cloths.
function flagColors() {
  const sheet = document.createElement("canvas");
  sheet.width = 3 * 768;
  sheet.height = 512;
  const ctx = sheet.getContext("2d")!;
  const blue = "#193564", red = "#b42437", white = "#fff9ed", gold = "#eeb632";
  ctx.fillStyle = white;
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  for (const [x, top, bottom] of [[0, blue, blue], [1536, "#201e1d", gold]] as const) {
    ctx.fillStyle = top;
    ctx.fillRect(x, 0, 768, 171);
    ctx.fillStyle = bottom;
    ctx.fillRect(x, 341, 768, 171);
  }
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.arc(324, 256, 86, 0, 2 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = red;
  ctx.lineWidth = 86;
  ctx.beginPath();
  ctx.arc(324, 256, 128, 0.37, Math.PI * 2 - 0.37);
  ctx.stroke();

  ctx.translate(768, 0);
  ctx.fillStyle = red;
  for (let j = 0; j < 13; j += 2) ctx.fillRect(0, j * 512 / 13, 768, 512 / 13 + 0.5);
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, 0.4 * 768, 7 * 512 / 13);
  ctx.fillStyle = white;
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 6 - j % 2; i++) {
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = k * Math.PI / 5, r = k % 2 ? 6.2 : 15;
        ctx.lineTo((2 * i + 1 + j % 2) * 25.6 + r * Math.sin(a) / 1.27, (j + 1) * 27.57 - r * Math.cos(a));
      }
      ctx.fill();
    }

  ctx.translate(768 + 384, 256);
  ctx.beginPath();
  ctx.moveTo(-121, 57);
  ctx.bezierCurveTo(210, 113, 111, -23, -43, 24);
  ctx.bezierCurveTo(-192, 70, 123, 74, 75, 0);
  ctx.bezierCurveTo(43, -54, -75, 28, -30, -45);
  ctx.lineTo(42, -64);
  ctx.lineCap = "round";
  for (const [width, color] of [[31, "#382912"], [20, gold]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  const map = new CanvasTexture(sheet);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function chapterFlags(staffs: { x: number; top: number; z: number }[]) {
  const positions: number[] = [], coords: number[] = [], index: number[] = [];
  staffs.forEach(({ x, top, z }, flag) => {
    const length = [2.08, 2.64, 1.7][flag], height = length / [1.5, 1.9, 1.5][flag];
    for (let j = 0; j <= 14; j++)
      for (let i = 0; i <= 32; i++) {
        const u = i / 32, v = j / 14, k = positions.length / 3;
        const fold = 11 * u + 1.6 * v + flag;
        positions.push(x + 0.088 + length * u * (0.7 - 0.17 * u - 0.11 * v),
          top - 0.19 - height * v - length * u * (0.45 + 0.23 * u), z + 0.19 * Math.sin(fold) * Math.sqrt(u));
        coords.push((flag + 0.005 + u * 0.99) / 3, 1 - v);
        if (i && j) index.push(k - 34, k - 33, k, k, k - 1, k - 34);
      }
  });
  const cloth = new BufferGeometry();
  cloth.setAttribute("position", new Float32BufferAttribute(positions, 3));
  cloth.setAttribute("uv", new Float32BufferAttribute(coords, 2));
  cloth.setIndex(index);
  cloth.computeVertexNormals();
  // Keep the hoists pinned and move only the fly ends in the campus breeze.
  const t = fract(uv().x.mul(3)), beat = breezeTime.mul(2.7).sub(uv().x.mul(28)).add(uv().y);
  const material = withNodes(new MeshStandardMaterial({ map: flagColors(), side: DoubleSide, roughness: 0.88 }), {
    positionNode: positionLocal.add(vec3(0, sin(beat).mul(0.084), sin(beat.mul(1.35)).mul(0.17)).mul(t)),
  });
  const flags = new Mesh(cloth, material);
  flags.name = "Colorado, United States and Sigma Nu";
  flags.castShadow = flags.receiveShadow = true;
  return flags;
}
