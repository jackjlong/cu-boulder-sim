// What the browser remembers between visits. Private windows and strict settings can refuse storage. The game then
// remembers for as long as the page is open.

const NAME = "cu-boulder-sim";
type Box = Pick<Storage, "getItem" | "setItem">;

function browserStorage(): Box | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function createStore(box: Box | undefined = browserStorage()) {
  let all: Record<string, unknown> = {};
  try {
    const saved: unknown = JSON.parse(box?.getItem(NAME) ?? "{}");
    if (saved && typeof saved === "object" && !Array.isArray(saved)) all = saved as typeof all;
  } catch {
    // Blocked or damaged storage counts as a first visit.
  }
  return {
    get: (key: string): unknown => all[key],
    set(key: string, value: unknown) {
      all[key] = value;
      try {
        box?.setItem(NAME, JSON.stringify(all));
      } catch {
        // Kept in memory instead.
      }
    },
  };
}

export const store = createStore();
