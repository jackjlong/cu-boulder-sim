import { kinds, type Mode } from "./courses.ts";

// The best run of this player on each course, to race against again. No page here, so it can be tested.

/** Milliseconds between two places on a kept run. */
const STEP = 200;
/** Numbers for each place: x, y, z, yaw, pitch and lean. */
const EACH = 6;
export type Pose = { x: number; y: number; z: number; yaw: number; pitch: number; lean: number };
export type Run = { ms: number; mode: Mode; /** Time at each gate, the finish last. */ splits: number[]; path: number[] };

const round = (n: number) => Math.round(n * 100) / 100;
export function createRecorder() {
  let path: number[] = [];
  return {
    begin: () => void (path = []),
    /** Call every frame with the time since GO. */
    keep(ms: number, { x, y, z, yaw, pitch, lean }: Pose) {
      while (ms >= (path.length / EACH) * STEP) path.push(...[x, y, z, yaw, pitch, lean].map(round));
    },
    run: (ms: number, mode: Mode, splits: number[]): Run => ({ ms: Math.round(ms), mode, splits: splits.map(Math.round), path }),
  };
}

/** A run from storage, or nothing if it is not one. The course may have other gates by now. */
export function tidyRun(saved: unknown, gates: number): Run | undefined {
  const { ms, mode, splits, path } = (saved ?? {}) as Partial<Run>;
  const numbers = (list: unknown): list is number[] => Array.isArray(list) && list.every(Number.isFinite);
  if (!Number.isFinite(ms) || !kinds.some(({ rides }) => rides.includes(mode!)) || !numbers(splits) || !numbers(path)) return;
  if (splits.length !== gates || path.length < EACH * 2 || path.length % EACH) return;
  return { ms: ms!, mode: mode!, splits, path };
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Where the run was at a time, along a smooth line, with the pace and how fast it turned. */
export function along({ path }: Run, ms: number): Pose & { speed: number; turn: number } {
  const count = path.length / EACH;
  const t = Math.min(count - 1.001, Math.max(0, ms / STEP)),
    i = Math.floor(t),
    f = t - i;
  const at = (k: number, n: number) => path[Math.min(count - 1, Math.max(0, k)) * EACH + n];
  const smooth = (n: number) => {
    const [a, b, c, d] = [at(i - 1, n), at(i, n), at(i + 1, n), at(i + 2, n)];
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3);
  };
  const mix = (n: number) => at(i, n) + wrap(at(i + 1, n) - at(i, n)) * f;
  const seconds = STEP / 1000;
  return {
    x: smooth(0),
    y: smooth(1),
    z: smooth(2),
    yaw: mix(3),
    pitch: mix(4),
    lean: mix(5),
    speed: Math.hypot(at(i + 1, 0) - at(i, 0), at(i + 1, 2) - at(i, 2)) / seconds,
    turn: wrap(at(i + 1, 3) - at(i, 3)) / seconds,
  };
}
