// The first thing the game does: have its pictures fetched while it builds the campus. See the script in index.html.

declare global {
  interface Window {
    earlyPictures?: (go: boolean) => void;
  }
}
window.earlyPictures?.(true);
/** The game asks for the rest itself from now on. */
export const picturesAsked = () => window.earlyPictures?.(false);

/**
 * Between two long pieces of work, so that the page can answer a press on Play. Nobody presses in a tab behind another
 * one, and browsers let a timer there wait for up to a second.
 */
export const breathe = () => new Promise<void>((next) => (document.hidden ? next() : setTimeout(next)));
