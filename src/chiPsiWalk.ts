// Street end of the existing 1.8 m paved path, and surveyed centre of the lodge entrance.
// The mapped walk aims at the old estimated porch, slightly north of the measured steps.
const sidewalk = { x: -341.1, z: 203.36 };
export const lodgeDoor = { x: -326.2, z: 202.35 };
export const lodgeStop = { ...sidewalk, yaw: Math.atan2(sidewalk.x - lodgeDoor.x, sidewalk.z - lodgeDoor.z) };
export const apron = { west: -332.2, east: -331.14, half: 1.65 };

export function onLodgeWalk(x: number, z: number) {
  if (x < sidewalk.x || x > lodgeDoor.x || Math.abs(z - lodgeDoor.z) > 2.2) return false;
  if (x >= apron.west - 0.1) return Math.abs(z - lodgeDoor.z) < apron.half + 0.1;
  const center = sidewalk.z - (x - sidewalk.x) * 1.55 / 12.46;
  return Math.abs(z - center) < 1;
}
