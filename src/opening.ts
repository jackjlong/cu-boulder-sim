import type { PerspectiveCamera } from "three";

// The first view of the campus. The film on the title screen is this same view with a slow camera, so wherever the
// film stands when somebody presses Play, the live camera starts there and settles into the game.

/** The film's picture: its shape, its height in degrees, and how far right of the middle the student stands. */
const film = { shape: 16 / 9, view: 52, beside: 0.36 };
/** Length of the camera's way round, where no film gives it. */
export const ROUND = 9;
/** Seconds from the film's camera to the player's own. */
const SETTLE = 1.6;

export function createOpening() {
  let gone = 0;
  /** 1 on the title screen, 0 once the camera is the player's. */
  let hold = 1;
  return {
    get hold() {
      return hold;
    },
    /** `waiting` is the title screen. `at once` skips the way there, after a jump or with reduced motion. */
    update(dt: number, waiting: boolean, atOnce: boolean) {
      gone = atOnce ? 1 : waiting ? 0 : Math.min(1, gone + dt / SETTLE);
      hold = 1 - gone ** 3 * (gone * (gone * 6 - 15) + 10);
    },
    /** The film fills the window, so a wider window sees a lower slice of it. */
    view(own: number, aspect: number) {
      const slice = Math.min(1, film.shape / aspect);
      return own + ((Math.atan(Math.tan((film.view * Math.PI) / 360) * slice) * 360) / Math.PI - own) * hold;
    },
    /** How far right of the middle the student stands, as a share of half the window. */
    beside: (aspect: number) => film.beside * Math.max(1, film.shape / aspect) * hold,
    /** Move the camera from behind the student to where the film has it. `part` is how much of the film has passed. */
    place(camera: PerspectiveCamera, feet: { x: number; y: number; z: number }, part: number) {
      const angle = part * Math.PI * 2;
      const swell = ((1 - Math.cos(angle)) / 2) * hold;
      const { x, y, z } = camera.position;
      const back = Math.hypot(x - feet.x, z - feet.z);
      const up = y - feet.y;
      const turn = camera.rotation.y + 0.13 * Math.sin(angle) * hold;
      const far = back + 1.5 * swell;
      const rise = up + 0.95 * swell;
      // Keep the student at the same height in the picture.
      const pitch = camera.rotation.x - 0.8 * (Math.atan2(rise - 1.2, far) - Math.atan2(up - 1.2, back));
      camera.position.set(feet.x + Math.sin(turn) * far, feet.y + rise, feet.z + Math.cos(turn) * far);
      camera.rotation.set(pitch, turn, 0, "YXZ");
      camera.updateMatrixWorld();
    },
  };
}
