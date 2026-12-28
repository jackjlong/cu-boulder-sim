import type { Clatter } from "../sound.ts";

/** What the ball falls on. */
export type Floor = "wood" | "stone" | "grass";

/** The sounds of a ball and a goal. `speed` is that of the blow in metres a second. Set the place with `clatter.at` first. */
export function createCourtSound({ tone, puff }: Clatter) {
  return {
    bounce(floor: Floor, speed: number) {
      const k = Math.min(1, speed / 7) ** 1.3;
      if (k < 0.02) return;
      if (floor === "grass") {
        puff(210, 0.7, 0.09, 1.1 * k);
        tone(105, 62, 0.08, 0.4 * k);
        return;
      }
      const wood = floor === "wood";
      tone(wood ? 118 : 150, wood ? 66 : 88, wood ? 0.17 : 0.1, 0.85 * k);
      // The air inside the ball rings for a moment.
      tone(wood ? 392 : 455, wood ? 372 : 430, 0.075, 0.16 * k);
      puff(wood ? 760 : 1500, 0.8, 0.028, 0.75 * k);
    },
    rim(speed: number) {
      const k = Math.min(1, speed / 6);
      for (const [pitch, loud, long] of [[298, 0.3, 0.2], [523, 0.24, 0.3], [917, 0.15, 0.22], [1490, 0.08, 0.13]]) tone(pitch, pitch * 0.995, long, loud * k);
      puff(620, 1, 0.04, 0.5 * k);
    },
    glass(speed: number) {
      const k = Math.min(1, speed / 7);
      tone(168, 104, 0.15, 0.7 * k);
      tone(342, 330, 0.11, 0.2 * k);
      puff(980, 1.2, 0.05, 0.6 * k);
    },
    net(speed: number) {
      const k = Math.min(1, 0.45 + speed / 12);
      puff(3100, 0.7, 0.17, 0.62 * k, 0.03);
      puff(1500, 0.9, 0.1, 0.4 * k, 0.012);
    },
    slam() {
      tone(92, 48, 0.3, 0.9);
      for (const [pitch, loud, long] of [[196, 0.4, 0.45], [287, 0.34, 0.6], [511, 0.22, 0.5], [903, 0.1, 0.32]]) tone(pitch, pitch * 0.99, long, loud);
      puff(700, 0.6, 0.13, 1);
    },
    catch() { puff(640, 0.9, 0.035, 0.5); },
    feet(floor: Floor, hard: number) {
      tone(floor === "wood" ? 96 : 80, 48, 0.12, 0.6 * hard);
      puff(floor === "grass" ? 260 : 520, 0.7, 0.05, 0.6 * hard);
    },
  };
}
