import { drawBuffalo } from "../stadium/art.ts";
import { screens, type, type Screen } from "../stadium/screens.ts";
import { MISSES, type Contest } from "./contest.ts";
import type { Outcome } from "./ball.ts";

// What the boards show on game day. No sponsors, and no names of real people or teams besides Colorado.

type G = CanvasRenderingContext2D;
const gold = "#cfb87c", pale = "#f3efe4", red = "#e4573d";
const sans = "900 100px 'Arial Black', Arial, sans-serif", plain = "bold 100px 'Helvetica Neue', Arial, sans-serif";

export type Card =
  | { is: "clock" }
  /** Words over the whole middle of the big boards. */
  | { is: "words"; big: string; small?: string }
  | { is: "kick"; contest: Contest }
  | { is: "result"; outcome: Outcome; contest: Contest }
  | { is: "over"; contest: Contest; best: boolean };

const ground = (g: G, w: number, h: number) => {
  const shine = g.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.6);
  shine.addColorStop(0, "#29241a"); shine.addColorStop(1, "#060606");
  g.fillStyle = shine; g.fillRect(0, 0, w, h);
};
const buffalo = (g: G, x: number, y: number, wide: number) => { g.save(); g.translate(x, y); drawBuffalo(g, wide, { body: "#0c0c0d", mark: gold, horn: "#ffffff", edge: gold, edgeWidth: 0.9 }); g.restore(); };
/** Text that never runs past `most` pixels. */
function words(g: G, text: string, x: number, y: number, size: number, color: string, most: number, font = sans) {
  g.save(); g.font = font;
  const m = g.measureText(text), wide = (m.width * size) / (m.actualBoundingBoxAscent || 72);
  g.restore();
  type(g, text, x, y, wide > most ? (size * most) / wide : size, color, { font });
}
/** Wind as someone facing the south goal feels it: up is toward the goal. */
function windArrow(g: G, x: number, y: number, r: number, wind: Contest["wind"]) {
  g.save(); g.translate(x, y);
  g.strokeStyle = "#4a4433"; g.lineWidth = r * 0.07; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
  if (wind.mph > 0) {
    // On the picture right is west and up is south.
    g.rotate(Math.atan2(-wind.x, wind.z));
    g.fillStyle = gold; g.beginPath();
    for (const [i, [a, b]] of [[0, -0.8], [0.5, -0.05], [0.18, -0.05], [0.18, 0.75], [-0.18, 0.75], [-0.18, -0.05], [-0.5, -0.05]].entries()) g[i ? "lineTo" : "moveTo"](a * r, b * r);
    g.fill();
  }
  g.restore();
}
const misses = (g: G, x: number, y: number, r: number, count: number) => {
  for (let i = 0; i < MISSES; i++) {
    const at = x + (i - 1) * r * 3;
    g.lineWidth = r * 0.34;
    g.strokeStyle = i < count ? red : "#5b5340";
    g.beginPath();
    if (i < count) { g.moveTo(at - r * 0.8, y - r * 0.8); g.lineTo(at + r * 0.8, y + r * 0.8); g.moveTo(at + r * 0.8, y - r * 0.8); g.lineTo(at - r * 0.8, y + r * 0.8); } else g.arc(at, y, r * 0.85, 0, 7);
    g.stroke();
  }
};
export const verdict = (outcome: Outcome) => (outcome === "good" ? "IT'S GOOD!" : outcome.toUpperCase());

function middle(g: G, x: number, y: number, w: number, h: number, card: Card) {
  const line = (text: string, at: number, size: number, color = pale, font = sans) => words(g, text, x, y + (at - 0.5) * h, size * h, color, w * 0.92, font);
  if (card.is === "clock") { buffalo(g, x, y, Math.min(w * 0.92, h * 1.12)); return; }
  if (card.is === "words") { line(card.big, card.small ? 0.42 : 0.5, 0.26, gold); if (card.small) line(card.small, 0.76, 0.1); return; }
  const { contest: c } = card;
  if (card.is === "kick") {
    line("FIELD GOAL", 0.17, 0.085, gold);
    words(g, String(c.yards), x - w * 0.2, y + h * 0.05, h * 0.4, pale, w * 0.5);
    words(g, "YARDS", x - w * 0.2, y + h * 0.37, h * 0.085, pale, w * 0.4);
    windArrow(g, x + w * 0.24, y + h * 0.0, h * 0.18, c.wind);
    words(g, c.wind.mph ? `${c.wind.mph} MPH` : "CALM", x + w * 0.24, y + h * 0.37, h * 0.085, pale, w * 0.4);
  } else if (card.is === "result") {
    line(verdict(card.outcome), 0.42, 0.25, card.outcome === "good" ? gold : red);
    line(card.outcome === "good" ? `+3 FROM ${c.longest} YARDS` : c.over ? "THREE MISSES" : `${MISSES - c.misses} ${MISSES - c.misses === 1 ? "MISS" : "MISSES"} LEFT`, 0.76, 0.095);
  } else {
    line(card.best ? "NEW BEST" : "FINAL", 0.2, 0.11, gold);
    line(`${c.points} POINTS`, 0.5, 0.24);
    line(c.longest ? `LONGEST ${c.longest} YARDS` : "GO BUFFS", 0.82, 0.09);
  }
}

export type Shown = { card: Card; clock: string; contest?: Contest; best: number };
function side(g: G, x: number, w: number, h: number, name: string, score: number, color: string, foot: string) {
  words(g, name, x, h * 0.2, h * 0.085, color, w * 0.86);
  words(g, String(score), x, h * 0.5, h * 0.27, pale, w * 0.8);
  words(g, foot, x, h * 0.82, h * 0.075, gold, w * 0.86, plain);
}
const south = (s: Shown) => (g: G, w: number, h: number) => {
  ground(g, w, h);
  g.fillStyle = gold;
  for (const x of [w * 0.205, w * 0.795]) g.fillRect(x - 2, h * 0.06, 4, h * 0.88);
  middle(g, w / 2, h / 2, w * 0.57, h * 0.94, s.card);
  if (s.contest) {
    words(g, "POINTS", w * 0.103, h * 0.2, h * 0.075, gold, w * 0.17);
    words(g, String(s.contest.points), w * 0.103, h * 0.5, h * 0.27, pale, w * 0.17);
    words(g, `BEST ${s.best}`, w * 0.103, h * 0.82, h * 0.075, gold, w * 0.17, plain);
    words(g, "MISSES", w * 0.897, h * 0.2, h * 0.075, gold, w * 0.17);
    misses(g, w * 0.897, h * 0.5, h * 0.075, s.contest.misses);
    words(g, `KICK ${s.contest.kicks + (s.contest.over || s.card.is === "result" ? 0 : 1)}`, w * 0.897, h * 0.82, h * 0.075, gold, w * 0.17, plain);
  } else {
    side(g, w * 0.103, w * 0.2, h, "COLORADO", 0, gold, "HOME");
    side(g, w * 0.897, w * 0.2, h, "VISITOR", 0, pale, `KICKOFF ${s.clock}`);
  }
};
const north = (s: Shown) => (g: G, w: number, h: number) => {
  ground(g, w, h);
  if (s.card.is === "clock") buffalo(g, w / 2, h * 0.34, h * 0.82); else middle(g, w / 2, h * 0.34, w * 0.94, h * 0.6, s.card);
  g.fillStyle = "#0a0a0a"; g.fillRect(0, h * 0.68, w, h * 0.32); g.fillStyle = gold; g.fillRect(0, h * 0.68, w, 4);
  const [a, b, c] = s.contest ? [["POINTS", s.contest.points], ["MISSES", `${s.contest.misses}/${MISSES}`], ["BEST", s.best]] : [["COLORADO", 0], ["KICKOFF", s.clock], ["VISITOR", 0]];
  for (const [i, [name, value]] of [a, b, c].entries()) { const x = w * (0.18 + i * 0.32); words(g, String(name), x, h * 0.75, h * 0.045, gold, w * 0.28); words(g, String(value), x, h * 0.88, h * 0.12, pale, w * 0.27); }
};
const ribbon = (text: string, color: string) => (g: G, w: number, h: number) => {
  g.save(); g.font = sans;
  const m = g.measureText(text), wide = (m.width * h * 0.56) / (m.actualBoundingBoxAscent || 72) + h * 4.4, n = Math.max(1, Math.floor(w / wide));
  g.restore();
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) * w) / n; words(g, text, x + h * 0.8, h / 2, h * 0.56, i % 2 ? pale : color, w); buffalo(g, x - wide / 2 + h * 1.35, h / 2, h * 1.02); }
};

/** Keeps the boards up to date and never draws more than one of them in a frame. */
export function createBoards() {
  const all = screens(), queue = new Map<Screen, (g: G, w: number, h: number) => void>();
  let last = "", ribbons = "";
  const put = (screen: Screen, picture: (g: G, w: number, h: number) => void) => void queue.set(screen, picture);
  return {
    show(s: Shown) {
      const c = s.contest, key = JSON.stringify([s.card.is, "big" in s.card ? s.card.big + s.card.small : "", "outcome" in s.card ? s.card.outcome : "", c?.kicks, c?.points, c?.misses, c?.over, s.best, c ? "" : s.clock]);
      if (key === last) return;
      last = key;
      put(all.south, south(s)); put(all.north, north(s));
      const text = s.card.is === "words" ? s.card.big : s.card.is === "result" ? verdict(s.card.outcome) : s.card.is === "kick" ? (s.card.contest.yards >= 50 ? "FROM WAY OUT" : "MAKE SOME NOISE") : s.card.is === "over" ? "GO BUFFS" : "GO BUFFS";
      if (text === ribbons) return;
      ribbons = text;
      const picture = ribbon(text, s.card.is === "result" && s.card.outcome !== "good" ? red : gold);
      for (const screen of [all.ribbonClub, all.ribbonWest, all.ribbonEast]) put(screen, picture);
    },
    /** Draws what waits. Call once a frame. */
    update() { for (const [screen, picture] of queue) { queue.delete(screen); screen.draw(picture); return; } },
    /** Back to the buffalo. */
    rest() { last = ribbons = ""; queue.clear(); for (const screen of [all.south, all.north, all.ribbonClub, all.ribbonWest, all.ribbonEast]) queue.set(screen, undefined as never); },
    get busy() { return queue.size > 0; },
  };
}
