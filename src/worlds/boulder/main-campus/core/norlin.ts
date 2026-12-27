import { Float32BufferAttribute, type BufferGeometry } from "three";
import { sandstone, stonePanels, tile } from "../../../../surfaces/index.ts";

// Stone and roof finishes that the older halls share. Norlin itself is in src/halls/norlin.ts.

type Finish = "sandstone" | "panels" | "tile";

// Project stone in meters, including along the returns. Roof tiles follow the fall line.
export function projectFinish(geometry: BufferGeometry, finish: Finish) {
  const p = geometry.getAttribute("position");
  const n = geometry.getAttribute("normal");
  const uv = [];
  const scale = finish === "tile" ? 6.4 : finish === "panels" ? 5.6 : 5.1;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const across = Math.abs(n.getX(i)) > Math.abs(n.getZ(i));
    const horizontal = Math.abs(n.getY(i)) > 0.65;
    uv.push((across ? z : x) / scale, (horizontal ? (across ? x : z) : y) / scale);
  }
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
}

export const norlinFinishes = () => ({
  sandstone: sandstone(),
  tile: tile(),
  panels: stonePanels({ wide: 1.4, high: 0.93, color: 0xbfa88e }),
});
