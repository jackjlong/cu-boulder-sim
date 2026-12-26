import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace } from "three";

/** Large grey CU monogram on the Champions deck, as in the aerials. */
export function deckMark() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  // Large grey interlocking CU monogram.
  ctx.translate(256, 256);
  ctx.strokeStyle = "#8f959c";
  ctx.fillStyle = "#8f959c";
  const drawPath = (pts: [number, number][], lw: number) => {
    ctx.lineWidth = lw;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  // Athletic octagonal "C" on left/upper-left, opening right.
  drawPath(
    [
      [34, -84],
      [34, -124],
      [-126, -124],
      [-156, -94],
      [-156, 46],
      [-126, 76],
      [34, 76],
      [34, 36],
    ],
    40,
  );
  // Interlocking athletic "U" on right/lower-right, opening up.
  ctx.globalCompositeOperation = "destination-out";
  drawPath(
    [
      [-34, -46],
      [-34, 108],
      [-6, 136],
      [120, 136],
      [148, 108],
      [148, -46],
    ],
    58,
  );
  ctx.globalCompositeOperation = "source-over";
  drawPath(
    [
      [-34, -42],
      [-34, 108],
      [-6, 136],
      [120, 136],
      [148, 108],
      [148, -42],
    ],
    40,
  );
  ctx.fillRect(-58, -50, 48, 18);
  ctx.fillRect(124, -50, 48, 18);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return new MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    roughness: 0.9,
    metalness: 0.02,
  });
}
