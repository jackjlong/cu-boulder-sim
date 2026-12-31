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
  /** What is saved right now, perhaps by another tab. Blocked or damaged storage counts as a first visit. */
  function saved(): Record<string, unknown> {
    try {
      const found: unknown = JSON.parse(box?.getItem(NAME) ?? "{}");
      if (found && typeof found === "object" && !Array.isArray(found)) return found as Record<string, unknown>;
    } catch {
      // Nothing usable.
    }
    return {};
  }
  const all = saved();
  /** What this tab changed and could not save yet. */
  let unsaved: Record<string, unknown> = {};
  return {
    get: (key: string): unknown => all[key],
    set(key: string, value: unknown) {
      all[key] = unsaved[key] = value;
      try {
        // Only the change, because another tab may have saved something else since this one opened.
        box?.setItem(NAME, JSON.stringify({ ...saved(), ...unsaved }));
        unsaved = {};
      } catch {
        // Kept in memory instead.
      }
    },
  };
}

export const store = createStore();
