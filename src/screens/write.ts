// The words on screen that change while somebody plays.

const said = new WeakMap<Element, string>();

/** Writes words into an element when they are new. It remembers what it wrote and does not read it back from the page: a
 * browser that translates the page changes the words there, and both would then write over each other in every frame. */
export function write(element: Element, words: string, as: "textContent" | "innerHTML" = "textContent") {
  if (said.get(element) === words) return;
  said.set(element, words);
  element[as] = words;
}
