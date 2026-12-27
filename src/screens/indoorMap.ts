import type { Interior } from "../interiors/interior.ts";

/** Frame the walkable routes, including their approaches, with space for map controls. */
export function indoorFrame(room: Interior) {
  const points = room.paths?.flat();
  if (!points?.length) return;
  const xs = points.map(([x]) => x), zs = points.map(([, , z]) => z);
  const west = Math.min(...xs), east = Math.max(...xs), north = Math.min(...zs), south = Math.max(...zs);
  return { x: (west + east) / 2, z: (north + south) / 2, wide: east - west + 44, high: south - north + 38 };
}

// These are navigation lines. The room's collision bounds overlap between floors,
// so drawing their edges as walls would show barriers across open corridors.
export function drawIndoorRoutes(ctx: CanvasRenderingContext2D, room: Interior, height: number, scale: number) {
  ctx.save();
  ctx.beginPath();
  for (const [west, east, north, south] of room.plan) ctx.rect(west, north, east - west, south - north);
  ctx.fillStyle = "#16363bee";
  ctx.fill();
  ctx.lineCap = ctx.lineJoin = "round";
  for (const pass of ["outline", "level"] as const) {
    for (const path of room.paths ?? []) {
      for (let i = 1; i < path.length; i++) {
        const [x, y, z] = path[i - 1], [u, v, w] = path[i];
        const near = Math.min(y, v) <= height + 1.5 && Math.max(y, v) >= height - 1.5;
        ctx.strokeStyle = pass === "outline" ? "#10292e" : !near ? "#799597" : Math.abs(y - v) > 0.2 ? "#ffd36b" : "#9feadd";
        ctx.lineWidth = (pass === "outline" ? 7 : 3) / scale;
        ctx.beginPath();
        ctx.moveTo(x, z);
        ctx.lineTo(u, w);
        ctx.stroke();
      }
    }
  }
  for (const door of room.doors) {
    if (!door.name) continue;
    ctx.fillStyle = "#ffd36b";
    ctx.strokeStyle = "#10292e";
    ctx.lineWidth = 2 / scale;
    ctx.beginPath();
    ctx.arc(door.x, door.z, 6 / scale, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
