import type { Refusal } from "../src/together/wire.ts";
import { blocked } from "./blocked.ts";

// What may be written in the open chat. Ordinary swearing may. Slurs, threats, sexual messages, links and phone numbers may
// not. This is a sieve and not a judge: somebody who tries hard gets through, and then muting and reporting do the rest.

/** The longest blocked phrase, in words. */
const PHRASE = 7;
/** Signs that stand in for a letter. */
const looks: Record<string, string> = Object.fromEntries(
  ["0o", "1i", "3e", "4a", "5s", "7t", "8b", "9g", "@a", "$s", "!i", "|i", "+t", "€e", "£l", "аa", "еe", "іi", "оo", "рp", "сc", "уy", "хx", "ѕs", "ıi", "łl", "øo"].map((pair) => [...pair] as [string, string]),
);

/** A word or phrase as a number. The list holds only these, because this repository is public. */
export function mark(words: string) {
  let hash = 0x811c9dc5;
  for (const letter of words) hash = Math.imul(hash ^ letter.codePointAt(0)!, 0x01000193) >>> 0;
  return hash;
}

const letters = (word: string) => [...word].map((sign) => looks[sign] ?? sign).join("").replace(/[^\p{L}]/gu, "");
/** "sooo" and "soo" are the same word. */
const short = (word: string) => word.replace(/(.)\1{2,}/gu, "$1");
const paired = (word: string) => word.replace(/(.)\1{2,}/gu, "$1$1");

/** Every spelling worth looking up: as written, with stretched letters, and in the singular. */
function* spellings(word: string) {
  for (const form of new Set([word, short(word), paired(word)])) {
    yield form;
    if (/[^s]s$|z$/.test(form)) yield form.slice(0, -1);
  }
}

/** An address somebody could open. Endings that are also words count only with a path behind them, as in t.me/abc. */
function link(text: string) {
  const plain = text.replace(/\s*[([{]?\s*\bdot\b\s*[)\]}]?\s*/g, ".");
  return (
    /https?:|www\.|:\/\/|\S@\S+\.\S/.test(plain) ||
    /[\p{L}\p{N}-]\s?\.\s?(?:com|net|org|gg|io|xyz|ru)\b/u.test(plain) ||
    /[\p{L}\p{N}-]\.(?:tv|ly|app|dev|info|link|site|shop|live|online|store|club|cc|uk|edu|gov|ai)\b/u.test(plain) ||
    /[\p{L}\p{N}-]\.\p{L}{2,}\/\S/u.test(plain)
  );
}
/** Ten digits or more with little between them, or the short American form. */
const phone = (text: string) => /(?:\d[\s().+-]{0,3}){10,}/.test(text) || /(?<!\d)\d{3}[-. ]\d{4}(?!\d)/.test(text);

/** Why a line may not be sent, or null. */
export function judge(text: string, list: ReadonlySet<number> = blocked): Refusal | null {
  const low = text.normalize("NFKC").toLowerCase();
  if (link(low)) return "link";
  if (phone(low)) return "number";
  const has = (words: string) => list.has(mark(words));
  const bare = low.normalize("NFD").replace(/\p{M}/gu, "").replace(/['’`]/g, "");
  if (/\b14\s?88\b/.test(bare)) return "words";

  const row: string[] = [];
  let lone = "";
  for (const chunk of bare.split(/\s+/)) {
    // A mark at the end of a word is a mark, not a letter: "no!" is not "noi".
    const word = chunk.replace(/^[^\p{L}\p{N}@$]+|[^\p{L}\p{N}$]+$/gu, "");
    const parts = word.split(/[^\p{L}\p{N}@$!|+€£]+/u).map(letters).filter(Boolean);
    // Also f.u.n and fun42.
    for (const whole of [letters(word), letters(word.replace(/\d+$/, "")), letters(word.replace(/^\d+/, ""))]) for (const form of spellings(whole)) if (has(form)) return "words";
    for (const part of parts) {
      for (const form of spellings(part)) if (has(form)) return "words";
      row.push(short(part));
      // And f u n.
      lone = part.length === 1 ? lone + part : "";
      if (lone.length > 2) for (let from = 0; from < lone.length - 2; from++) for (const form of spellings(lone.slice(from))) if (has(form)) return "words";
    }
  }
  for (let from = 0; from < row.length; from++) for (let to = from + 2; to <= Math.min(row.length, from + PHRASE); to++) if (has(row.slice(from, to).join(" "))) return "words";
  return null;
}
