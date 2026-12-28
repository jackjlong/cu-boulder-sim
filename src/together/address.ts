/** Letters and digits of a room, without those that look alike. The server takes the same ones. */
const letters = "abcdefghjkmnpqrstuvwxyz23456789";
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letters[n % letters.length]).join("");

const here = (name: string) => name === "localhost" || name === "127.0.0.1";

/** Where the rooms are, or null where there can be none: a file, GitHub Pages, and a copy on this computer that names no server. */
export function serverFor(page: string): URL | null {
  const { protocol, hostname, searchParams, href } = new URL(page);
  if (!/^https?:$/.test(protocol) || /(^|\.)github\.io$/.test(hostname)) return null;
  if (!here(hostname)) {
    const url = new URL("/together", href);
    url.protocol = protocol === "https:" ? "wss:" : "ws:";
    return url;
  }
  const named = URL.canParse(searchParams.get("together") ?? "") ? new URL(searchParams.get("together")!) : null;
  return named && /^wss?:$/.test(named.protocol) && here(named.hostname) ? new URL("/together", named) : null;
}

/** The room a link invites to. */
export function invitedTo(page: string) {
  const code = new URL(page).searchParams.get("room")?.toLowerCase() ?? "";
  return code.length === 6 && [...code].every((letter) => letters.includes(letter)) ? code : null;
}

/** The address of this page with another room, or none. */
export function linkTo(page: string, room: string | null) {
  const from = new URL(page),
    link = new URL(from.pathname, from);
  if (room) link.searchParams.set("room", room);
  const named = from.searchParams.get("together");
  if (named && here(from.hostname)) link.searchParams.set("together", named);
  return link.href;
}
