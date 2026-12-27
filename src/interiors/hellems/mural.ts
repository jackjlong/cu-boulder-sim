// A picture for the big wall by the porch doors. The real mural is an artist's work, so this is a different, original one with
// the same place and size: the Flatirons at dusk behind yucca and prairie flowers.
export function mural(ctx: CanvasRenderingContext2D, wide: number, high: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, high * 0.8);
  for (const [at, color] of [[0, "#4b4a78"], [0.4, "#a8697a"], [0.72, "#dd9560"], [1, "#efc48a"]] as const) sky.addColorStop(at, color);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, wide, high);
  const at = (x: number, y: number) => [x * wide, y * high] as const;
  const shape = (color: string, points: readonly (readonly [number, number])[]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(...at(x, y)) : ctx.moveTo(...at(x, y))));
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = "#f7dcae";
  ctx.beginPath();
  ctx.arc(...at(0.71, 0.36), high * 0.11, 0, 7);
  ctx.fill();
  shape("#7b5a78", [[0, 0.62], [0.14, 0.5], [0.27, 0.57], [0.42, 0.44], [0.6, 0.56], [0.78, 0.47], [1, 0.6], [1, 1], [0, 1]]);
  // Five leaning slabs, each with a dark side.
  for (let i = 0; i < 5; i++) {
    const x = 0.05 + i * 0.185, top = 0.36 + [0.1, 0, 0.05, 0.11, 0.17][i];
    shape("#a4553d", [[x, 0.86], [x + 0.1, top], [x + 0.15, top + 0.05], [x + 0.24, 0.86]]);
    shape("#6a3437", [[x + 0.1, top], [x + 0.15, top + 0.05], [x + 0.24, 0.86], [x + 0.17, 0.86]]);
  }
  shape("#2f4238", [[0, 0.8], [0.2, 0.75], [0.45, 0.82], [0.7, 0.76], [1, 0.83], [1, 1], [0, 1]]);
  // Yucca: pale blades from one root.
  for (const [x, y, size] of [[0.24, 0.98, 0.5], [0.8, 1, 0.42]]) for (let i = 0; i < 19; i++) {
    const a = -Math.PI * (0.08 + (0.84 * i) / 18), r = size * (0.72 + 0.28 * Math.sin(i * 2.6 + x)), s = high / wide;
    const [dx, dy] = [Math.cos(a) * r, Math.sin(a) * r];
    shape(i % 3 ? "#e8e2c8" : "#b9c3a0", [[x, y], [x + (dx * 0.5 - dy * 0.03) * s, y + dy * 0.5 + dx * 0.03], [x + dx * s, y + dy], [x + (dx * 0.5 + dy * 0.03) * s, y + dy * 0.5 - dx * 0.03]]);
  }
  // Red flowers on thin stems.
  for (let i = 0; i < 26; i++) {
    const x = 0.36 + ((i * 0.618) % 1) * 0.34, y = 0.62 + ((i * 0.377) % 1) * 0.26;
    ctx.strokeStyle = "#55683d";
    ctx.lineWidth = high * 0.006;
    ctx.beginPath();
    ctx.moveTo(...at(x, y));
    ctx.lineTo(...at(x + 0.02 * Math.sin(i), 1));
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      ctx.fillStyle = i % 4 ? "#b4283a" : "#eba63f";
      ctx.beginPath();
      ctx.arc(x * wide + Math.cos(k * 1.257) * high * 0.017, y * high + Math.sin(k * 1.257) * high * 0.017, high * 0.014, 0, 7);
      ctx.fill();
    }
  }
}
