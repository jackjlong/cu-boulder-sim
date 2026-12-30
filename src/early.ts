// The first thing the game does: have its pictures fetched while it builds the campus. See the script in index.html.

declare global {
  interface Window {
    earlyPictures?: (go: boolean) => void;
  }
}
window.earlyPictures?.(true);
/** The game asks for the rest itself from now on. */
export const picturesAsked = () => window.earlyPictures?.(false);
