import { BoxGeometry, CanvasTexture, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, ShapeGeometry, SRGBColorSpace } from "three";
import { palette } from "./palette.ts";
import { limestone, plain, sandstone } from "./surfaces/index.ts";

/** From the 2020 scan and the two corner photographs: 2.45 m wide with its top 2.7 m above the lawn. `lift` is from the lawn. */
export const corner = { x: -679.6, z: -99.8, scale: 0.89, lift: 0.63 };
const width = 2.76, height = 1.27, rise = 0.405;

// Painted boards and the arched heading on the southeast corner. Draw the
// lettering at sign scale so the smallest line survives the walk up 11th.
function lettering() {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = Math.round(canvas.width * height / width);
  const ctx = canvas.getContext("2d")!;
  const w = canvas.width, h = canvas.height, arch = h * rise / height;
  ctx.fillStyle = "#bbc1c6";
  ctx.fillRect(0, 0, w, h);
  for (let y = h - 28; y > 0; y -= 28) {
    ctx.fillStyle = "#a4abb1";
    ctx.fillRect(0, y, w, 2);
    ctx.fillStyle = "#cbd1d6";
    ctx.fillRect(0, y + 2, w, 2);
  }
  const ink = "#2e2822", gold = "#c39a4e";
  for (const [inset, thick, color] of [[6, 11, gold], [25, 28, ink], [42, 6, gold]] as const) {
    ctx.beginPath();
    ctx.moveTo(inset, h - inset);
    const end = inset + arch * (1 - 2 * inset / w) ** 2;
    ctx.lineTo(inset, end);
    ctx.quadraticCurveTo(w / 2, 2 * inset - end, w - inset, end);
    ctx.lineTo(w - inset, h - inset);
    ctx.closePath();
    ctx.lineWidth = thick;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.font = '237px "Times New Roman", serif';
  const title = "SIGMA NU", offsets = [-558, -459, -330, -143, 49, 202, 385, 559];
  for (let i = 0; i < title.length; i++) {
    const x = offsets[i];
    ctx.save();
    ctx.translate(w / 2 + x, 249 + 0.00043 * x * x);
    ctx.rotate(Math.atan(0.00086 * x));
    ctx.fillStyle = gold;
    ctx.fillText(title[i], -6, -5);
    ctx.fillStyle = ink;
    ctx.fillText(title[i], 0, 0);
    ctx.restore();
  }
  ctx.fillStyle = ink;
  ctx.font = '98px "Times New Roman", serif';
  ctx.fillText("GAMMA KAPPA CHAPTER", w / 2, 519, w - 190);
  ctx.font = '93px "Times New Roman", serif';
  ctx.fillText("ESTABLISHED MAY 2, 1902", w / 2, 616, w - 240);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function chapterSign(foot: number) {
  const sign = new Group();
  sign.name = "11th and Pleasant";
  sign.position.set(corner.x, foot + corner.lift, corner.z);
  sign.scale.setScalar(corner.scale);
  sign.rotation.y = Math.PI / 4;
  const stone = sandstone(), coping = limestone(), trim = plain({ color: palette.ink });
  for (const s of [-1, 1]) {
    const x = s * 1.04;
    for (const [y, side, h, finish] of [[0.05, 0.47, 1.45, stone], [0.8, 0.56, 0.075, coping], [0.97, 0.17, 0.36, trim]] as const) {
      const pier = new Mesh(new BoxGeometry(side, h, side), finish);
      pier.position.set(x, y, 0);
      sign.add(pier);
    }
  }
  const half = width / 2;
  const arch = new Shape();
  arch.moveTo(-half, 0);
  arch.lineTo(half, 0);
  arch.lineTo(half, height - rise);
  arch.quadraticCurveTo(0, height + rise, -half, height - rise);
  arch.closePath();
  const backing = new Mesh(new ExtrudeGeometry(arch, { depth: 0.113, bevelThickness: 0.012, bevelSize: 0.014, bevelSegments: 2 }), trim);
  backing.position.set(0, 1.05, -0.0565);
  const board = new ShapeGeometry(arch), uv = board.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + uv.getX(i) / width, uv.getY(i) / height);
  const face = new Mesh(board, new MeshStandardMaterial({ map: lettering(), roughness: 0.87 }));
  face.position.set(0, 1.05, 0.071);
  sign.add(backing, face);
  for (const child of sign.children) child.castShadow = child.receiveShadow = true;
  return sign;
}
