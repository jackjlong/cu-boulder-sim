import assert from "node:assert/strict";
import { test } from "node:test";
import { write } from "./write.ts";

/** An element that counts how often somebody writes into it. */
function element() {
  let words = "", writes = 0;
  const set = (value: string) => void ((words = value), writes++);
  return { get textContent() { return words; }, set textContent(value) { set(value); }, get innerHTML() { return words; }, set innerHTML(value) { set(value); }, get writes() { return writes; } } as unknown as Element & { writes: number };
}

test("words are written once, and again only when they change", () => {
  const name = element();
  for (const words of ["Old Main", "Old Main", "", "Old Main"]) write(name, words);
  assert.equal(name.writes, 3);
  assert.equal(name.textContent, "Old Main");
});

test("a translated page keeps its translation", () => {
  const name = element();
  write(name, "You are near Norlin Quad");
  name.textContent = "Sie sind in der Nähe von Norlin Quad";
  for (let frame = 0; frame < 60; frame++) write(name, "You are near Norlin Quad");
  assert.equal(name.textContent, "Sie sind in der Nähe von Norlin Quad");
  write(name, "You are near Old Main");
  assert.equal(name.textContent, "You are near Old Main");
});
