// The board beside the café counter. What the real one says is not known, so this is a plain list without names or prices.
const drinks = ["Espresso", "Americano", "Cappuccino", "Latte", "Mocha", "Cold brew", "Hot tea"];

export function menu(ctx: CanvasRenderingContext2D, wide: number, high: number) {
  ctx.fillStyle = "#24443a";
  ctx.fillRect(0, 0, wide, high);
  ctx.fillStyle = "#e9e6d8";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${high * 0.066}px Helvetica, Arial, sans-serif`;
  ctx.fillText("COFFEE & TEA", wide * 0.12, high * 0.13, wide * 0.76);
  ctx.fillRect(wide * 0.12, high * 0.19, wide * 0.76, high * 0.004);
  ctx.font = `400 ${high * 0.05}px Helvetica, Arial, sans-serif`;
  drinks.forEach((name, i) => ctx.fillText(name, wide * 0.12, high * (0.28 + i * 0.09), wide * 0.76));
}
