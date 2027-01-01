import { placeOf } from "../map.ts";
import { postcard } from "../postcard.ts";
import type { Walker } from "../walk.ts";

// Photo mode: nothing on the screen but the campus and one small bar, which goes away while the mouse rests.
// The bar is part of the page and never in the picture.

/** `titled` gives the name that a jump just showed, for as long as the player keeps to its view. */
export function createPhoto(canvas: HTMLCanvasElement, walker: Walker, titled: () => string | undefined, show: () => void) {
  const el = (id: string) => document.getElementById(id)!;
  const { classList } = document.body;
  let on = false;
  let wanted = false;
  let timer = 0;
  function wake() {
    if (!on) return;
    classList.remove("resting");
    clearTimeout(timer);
    timer = window.setTimeout(() => classList.add("resting"), 3500);
  }
  function set(next: boolean) {
    on = next;
    classList.toggle("photo", on);
    classList.remove("resting");
    clearTimeout(timer);
    el("photoBar").hidden = !on;
    if (on) wake();
    else wanted = false;
  }
  addEventListener("mousemove", wake);
  el("photoBar").addEventListener("focusin", () => {
    clearTimeout(timer);
    classList.remove("resting");
  });
  el("take").onclick = () => (wanted = true);
  el("leavePhoto").onclick = () => {
    set(false);
    canvas.focus();
  };
  return {
    get on() {
      return on;
    },
    set,
    /** True when the key was for photo mode. Everything else, such as walking, goes on as usual. */
    key(code: string) {
      if (!on) return false;
      // Enter on a button of the bar presses that button.
      if (code === "Enter" && el("photoBar").contains(document.activeElement)) return false;
      if (code === "KeyP" || code === "Enter") wanted = true;
      else if (code === "Escape") set(false);
      else {
        if (/^Key[MHR]$/.test(code)) set(false);
        return false;
      }
      return true;
    },
    /** Right after a frame is drawn, because the canvas is empty again later. A picture that just grew is `rough` for some frames. */
    afterRender(rough: boolean) {
      if (!wanted || rough) return;
      wanted = false;
      const name = titled() ?? placeOf(walker);
      const image = postcard(canvas, name);
      (el("preview") as HTMLImageElement).src = image;
      const save = el("save") as HTMLAnchorElement;
      save.href = image;
      save.download = "CU Boulder Sim - " + name + ".png";
      set(false);
      show();
    },
  };
}
