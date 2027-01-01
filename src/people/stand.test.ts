import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { PerspectiveCamera } from "three/webgpu";
import { streetView } from "../stadium/gates.ts";
import { seats } from "../stadium/plan.ts";

// Vite writes the carved pieces into the page as text. Do the same here.
registerHooks({
  load(url, context, next) {
    if (!url.endsWith(".bin?url&inline")) return next(url, context);
    const text = readFileSync(new URL(url.slice(0, url.indexOf("?")))).toString("base64");
    return { format: "module", shortCircuit: true, source: `export default "data:;base64,${text}"` };
  },
});
const { createStand } = await import("./stand.ts");

test("a crowd leaves out exactly the fans that something hides", () => {
  const places = [...seats()].filter((_, i) => i % 5 === 0), all = createStand(places, { filled: 1 }), some = createStand(places, { filled: 1, behind: streetView });
  const drawn = (stand: typeof all, camera: PerspectiveCamera) => { stand.update(camera, 0); return stand.drawn().reduce((sum, n) => sum + n, 0); };
  // Wide enough to have the whole ground in the picture.
  const camera = new PerspectiveCamera(160, 2, 0.1, 1000);
  for (const [x, y, z] of [[336.3, -5.4, 63.5], [336.3, -6, 46], [371, -6.3, 42], [352, -6, 47], [336, 1.5, 130], [420, -5, 60], [336.3, 12, 60]]) {
    camera.position.set(x, y, z);
    camera.lookAt(336.3, -8, -60);
    const hidden = streetView(camera.position);
    assert.equal(drawn(all, camera), places.length, "the whole ground is in the picture");
    assert.equal(drawn(some, camera), places.filter((s) => !hidden?.(s.x, s.y, s.z)).length, `from ${x}, ${y}, ${z}`);
  }
});
