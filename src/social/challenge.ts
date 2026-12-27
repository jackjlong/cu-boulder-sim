export const moves = ["Bounce", "Heel step", "Hands up"];
// Two complete dance cycles for each call.
export const interval = 2 / 0.9;
const rounds = 6;

export function challenge(random = Math.random) {
  let target = Math.floor(random() * moves.length);
  let round = 1, elapsed = 0, score = 0, answer = -1;
  return {
    get target() { return target; },
    get done() { return round > rounds; },
    get label() {
      if (this.done) return `${score}/${rounds} matched`;
      const cue = answer < 0 ? "Match " + moves[target] : answer === target ? "In sync!" : "Missed";
      return `${round}/${rounds} · ${cue}`;
    },
    pick(move: number) {
      if (this.done || answer !== -1) return false;
      answer = move;
      if (move === target) score++;
      return true;
    },
    update(dt: number) {
      elapsed += dt;
      while (!this.done && elapsed >= interval) {
        elapsed -= interval;
        round++;
        answer = -1;
        if (!this.done) target = (target + 1 + Math.floor(random() * (moves.length - 1))) % moves.length;
      }
    },
  };
}
