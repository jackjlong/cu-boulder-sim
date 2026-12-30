// Pictures download while the renderer prepares the campus. Keep the download
// visible until the last image, then count the remaining graphics work.
export function loadProgress(show: (percent: number) => void) {
  let downloaded = false;
  let built = 0;
  let shown = 0;
  function advance(percent: number) {
    // Thousands of draw calls can share a percentage. Only update the button once.
    if (percent <= shown) return;
    shown = percent;
    show(percent);
  }
  return {
    images(loaded: number, total: number) {
      if (!total || loaded > total) return;
      downloaded = loaded === total;
      advance(downloaded ? 90 + built : Math.min(89, Math.round(30 + (60 * loaded) / total)));
    },
    programs({ loaded, total }: Pick<ProgressEvent, "loaded" | "total">) {
      // Only the first playable frame can say 100%.
      if (!total || loaded > total) return;
      built = Math.max(built, Math.floor((9 * loaded) / total));
      if (downloaded) advance(90 + built);
    },
  };
}
