// The sharpest picture that this computer still draws smoothly. Drawing fewer dots helps every graphics chip, changes
// nothing in the scene, and the smoothing pass hides most of it. The words on screen are not part of the picture.
// For slow chips the last two levels also draw a little less of the scene.

/** The most dots in one frame at each level, sharpest first. A dense display shows them scaled up. */
export const DOTS = [2.4e6, 1.7e6, 1.15e6, 0.8e6, 0.8e6, 0.55e6] as const;
export const SMOOTHEST = DOTS.length - 1;
/** From this level on the campus is drawn as `lighten` in campus.ts says. */
export const LIGHT = 4;
/** More milliseconds a frame than this asks for the next level. The step is as big as it takes to reach the goal. */
const SLOW = 1000 / 45,
  GOAL = 1000 / 55;
/** The last level looks soft, so it is only for computers that stay below this. */
const SLOWEST = 1000 / 33;
/** Milliseconds in one measurement, and the pause after a change. Two slow measurements in a row are needed. */
const LOOK = 2000,
  SETTLE = 1000;
/** A step must bring at least a tenth. Otherwise the wait is for the processor, or the browser holds the pace down. */
const WORTH = 0.9;
/** That wait can be over later, as when the game was still loading or another program was busy. So after this much more play
 * it tries again, and then once more. */
const AGAIN = [40e3, 160e3];

/** `start` is the level that an earlier visit ended on. It begins one sharper, because that visit may have been a busy moment. */
export function createFit(start: unknown, changed: (level: number) => void) {
  let level = typeof start === "number" && Number.isInteger(start) ? Math.max(0, Math.min(SMOOTHEST, start) - 1) : 0;
  let times: number[] = [],
    sum = 0,
    slow = 0,
    wait = 0,
    before = 0,
    tries = 0;
  let tried: { from: number; pace: number } | undefined;

  function set(next: number) {
    level = next;
    wait = SETTLE;
    slow = 0;
    changed(level);
  }
  function judge(pace: number) {
    if (tried && pace > tried.pace * WORTH) {
      set(tried.from);
      tried = undefined;
      wait = AGAIN[tries++] ?? Infinity;
      return;
    }
    tried = undefined;
    slow = pace > (level < LIGHT ? SLOW : SLOWEST) ? slow + 1 : 0;
    if (slow < 2 || level === SMOOTHEST) return;
    const wanted = DOTS.findIndex((dots) => dots <= (DOTS[level] * GOAL) / pace);
    tried = { from: level, pace };
    set(Math.max(level + 1, wanted < 0 ? LIGHT : Math.min(wanted, LIGHT)));
  }

  return {
    get level() {
      return level;
    },
    /** Every frame. `playing` is false behind the title and in the panels, where the pace says nothing. */
    frame(ms: number, playing: boolean) {
      // One gap that long is a hidden page or a jump. The slowest computers need it for every frame.
      const pause = ms > 400 && before < 200;
      before = ms;
      if (!playing || pause) {
        times = [];
        sum = 0;
        return;
      }
      if (wait > 0) return void (wait -= ms);
      times.push(ms);
      sum += ms;
      if (sum < LOOK) return;
      // A few hitches do not make a slow computer.
      const usual = times.sort((a, b) => a - b).slice(0, Math.ceil(times.length * 0.95));
      times = [];
      sum = 0;
      judge(usual.reduce((all, one) => all + one, 0) / usual.length);
    },
  };
}
