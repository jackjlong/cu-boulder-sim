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

/** How long the chip works on one picture, in milliseconds. `draw` sends a picture off, and `done` waits until the chip has
 * finished it. Only the wait counts, because the page itself is slow in its first moments. Something else can hold an answer
 * up, mostly shaders that are still being built, so the best of several counts. A good one ends it, and so do three that leave
 * no doubt. */
export async function timePicture(draw: () => void, done: () => Promise<unknown>, now = () => performance.now()) {
  await done();
  for (let best = Infinity, asked = 1; ; asked++) {
    draw();
    const sent = now();
    await done();
    best = Math.min(best, now() - sent);
    if (best <= SLOW || asked === 15 || (asked >= 3 && best > 2 * SLOW)) return best;
  }
}

/** Calls back whenever the window has come to a finer or coarser screen. It keeps its size there, so browsers say nothing. */
export function onNewScreen(then: () => void) {
  const moved = () => {
    then();
    onNewScreen(then);
  };
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener("change", moved, { once: true });
}

/** `start` is the level that an earlier visit ended on. It begins one sharper, because that visit may have been a busy moment.
 * `most` says how many dots fill the window at its full density. In a small one the first levels are all the same. */
export function createFit(start: unknown, changed: (level: number) => void, most = () => Infinity) {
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
  const tooSlow = (pace: number) => pace > (level < LIGHT ? SLOW : SLOWEST) && level < SMOOTHEST;
  /** To the first level that should reach the goal. */
  function lower(pace: number) {
    const dots = (at: number) => Math.min(DOTS[at], most());
    const wanted = DOTS.findIndex((_, at) => dots(at) <= (dots(level) * GOAL) / pace);
    tried = { from: level, pace };
    set(Math.max(level + 1, wanted < 0 ? LIGHT : Math.min(wanted, LIGHT)));
  }
  function judge(pace: number) {
    if (tried && pace > tried.pace * WORTH) {
      set(tried.from);
      tried = undefined;
      wait = AGAIN[tries++] ?? Infinity;
      return;
    }
    tried = undefined;
    slow = tooSlow(pace) ? slow + 1 : 0;
    if (slow >= 2) lower(pace);
  }

  return {
    get level() {
      return level;
    },
    /** What `timePicture` found behind the title. A slow chip starts with the size that suits it, in place of ten seconds of
     * stutter until the game can judge its own pace. In some browsers the chip begins while the page still prepares the rest of
     * the picture, so the wait is up to a fifth too short. */
    begin(wait: number) {
      if (tooSlow(wait)) lower(wait * 1.1);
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
