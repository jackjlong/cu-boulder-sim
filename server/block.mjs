// Adds words or phrases to those that the open chat refuses. One on each line, small letters, no accents:
//   node --experimental-strip-types block.mjs < words.txt
import { readFileSync, writeFileSync } from "node:fs";
import { blocked } from "./blocked.ts";
import { mark } from "./words.ts";

const lines = readFileSync(0, "utf8").split("\n").map((line) => line.trim()).filter(Boolean);
const all = [...new Set([...blocked, ...lines.map(mark)])].sort((a, b) => a - b).map((n) => n.toString(36));
const rows = [];
for (const n of all) rows.length && rows.at(-1).length + n.length < 118 ? (rows[rows.length - 1] += " " + n) : rows.push(n);
writeFileSync(new URL("./blocked.ts", import.meta.url), `// Written by block.mjs. Words and phrases that nobody may write in the open chat, as numbers, so that the words are not here.
const numbers = \`
${rows.join("\n")}
\`;
export const blocked: ReadonlySet<number> = new Set(numbers.trim().split(/\\s+/).map((n) => parseInt(n, 36)));
`);
console.log(all.length, "blocked");
