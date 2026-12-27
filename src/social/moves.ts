import { shape } from "../people/postures.ts";

export function danceMove(time: number, style: number, move: number) {
  const phase = time * Math.PI * 1.8;
  const sway = Math.sin(phase), bounce = Math.cos(2 * phase - 0.45);

  if (move === 1 || move === 2) {
    const party = move === 2;
    // One foot stays planted. The other clears the floor between home and the tap.
    const foot = (side: number) => {
      const step = Math.max(0, side * sway) ** 2;
      return {
        x: side * (0.14 + (party ? 0.17 : 0.045) * step),
        y: 0.16 * step * (1 - step),
        z: party ? 0 : -0.31 * step,
        pitch: party ? -0.22 * step : 0.37 * step,
        out: 0.12 + 0.15 * step,
      };
    };
    const pump = Math.sin(phase - 0.22 + 0.12 * Math.sin(style));
    const hand = (side: number) => party ? {
      swing: 2.52 + 0.23 * side * pump - 0.12 * bounce,
      out: 0.45 + 0.12 * side * pump,
      bend: 0.54 - 0.27 * side * pump + 0.15 * bounce,
      across: 0.08, curl: 0.16,
    } : {
      swing: 0.27 - 0.72 * side * pump,
      out: 0.31 + 0.09 * side * pump,
      bend: 1.06 + 0.22 * bounce + 0.19 * side * pump,
      across: 0.42, curl: 0.78,
    };
    return shape({
      hips: [(party ? 0.12 : -0.095) * sway, 0.91, 0.015],
      straight: (party ? 0.92 : 0.91) - 0.052 * bounce,
      pelvis: [0, (party ? 0.08 : 0.15) * sway, 0.05 * sway],
      trunk: [party ? 0.035 : 0.1 + 0.07 * bounce, -0.34 * pump, (party ? 0.1 : -0.15) * sway],
      head: [0.08 * Math.cos(2 * phase - 1), 0.23 * pump, -0.08 * sway],
      shrug: party ? 0.15 - 0.05 * bounce : 0,
      feet: [foot(-1), foot(1)],
      hands: [hand(-1), hand(1)],
    });
  }

  // Casual bounce
  const lift = (1 + Math.sin(phase / 4 + style)) ** 3 / 8;
  const hand = (side: number) => {
    const reach = side === (style % 2 ? 1 : -1) ? lift : 0;
    return {
      swing: 0.32 + 0.36 * side * sway + 1.85 * reach,
      out: 0.36 + 0.15 * Math.cos(phase + style) + 0.4 * reach,
      bend: 1.12 + 0.3 * bounce - 0.7 * reach,
      across: 0.45 - 0.38 * reach, curl: 0.65,
    };
  };
  return shape({
    hips: [0.104 * sway, 0.91, 0.04], straight: 0.93 - 0.045 * bounce,
    pelvis: [0, 0.13 * sway, 0.06 * sway],
    trunk: [0.11 + 0.06 * bounce, -0.29 * Math.sin(phase - 0.4), -0.16 * sway],
    head: [0.085 * Math.cos(2 * phase - 1), 0.2 * Math.sin(phase / 2), 0.09 * sway],
    feet: [
      { x: -0.19, z: 0.06, pitch: -0.4 * Math.max(0, sway) ** 2 },
      { x: 0.19, z: -0.06, pitch: -0.4 * Math.max(0, -sway) ** 2 },
    ],
    hands: [hand(-1), hand(1)],
  });
}
