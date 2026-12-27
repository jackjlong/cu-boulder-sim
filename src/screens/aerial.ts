import { Euler, Vector3, type PerspectiveCamera } from "three";
import { stops } from "../map.ts";
import type { Walker } from "../walk.ts";
import { reducedMotion } from "./settings.ts";

const eye = new Vector3(837, 470, 842);

const pins: Record<string, Vector3> = {
  leeds: new Vector3(632, 16, 355),
  folsom: new Vector3(336, 10, -60),
  quad: new Vector3(-105, 0, 0),
  umc: new Vector3(-80, 19, 208),
};

export function createAerial(walker: Walker, travel: () => void, start: () => void, land: (id: string) => void) {
  const dialog = document.querySelector<HTMLDialogElement>("#aerial")!;
  const choices = document.getElementById("airChoices")!;
  const back = document.getElementById("airBack")!;
  const buttons = [...dialog.querySelectorAll<HTMLElement>("[data-land]")];
  let destination = "";
  let departed = 0;
  let air = 0;
  const point = new Vector3();
  const approach = new Vector3();

  function finish() {
    air = 0;
    dialog.close();
    if (destination) land(destination);
    else start();
  }
  back.onclick = finish;
  dialog.oncancel = (event) => {
    event.preventDefault();
    finish();
  };
  for (const button of buttons)
    button.onclick = () => {
      destination = button.dataset.land!;
      const stop = stops.find((s) => s.id === destination)!;
      travel();
      walker.reset();
      if (destination === "umc") walker.teleport(-80.45, 160, Math.PI, 0.04);
      else walker.teleport(stop.x, stop.z, stop.yaw, stop.pitch);
      // Build rooms before even a skipped landing hands control back.
      for (const place of walker.indoors.places) if (place.distance(walker.position.x, walker.position.z) < place.near) place.prepare();
      if (reducedMotion.matches) return finish();
      choices.hidden = true;
      back.textContent = "Skip flight   Esc";
      back.focus();
      departed = performance.now();
    };
  return {
    get clarity() {
      return air;
    },
    get active() {
      return dialog.open;
    },
    open() {
      destination = "";
      choices.hidden = false;
      back.textContent = "Back   Esc";
      dialog.showModal();
    },
    draw(camera: PerspectiveCamera) {
      if (!dialog.open) return;
      const t = Math.min((performance.now() - departed) / 5500, 1);
      if (destination && t >= 1) return finish();
      const u = destination ? t * t * (3 - 2 * t) : 0;
      // Approach from behind the walking camera. The final stretch follows its heading.
      air = (1 - u) ** 2;
      const remaining = (1 - u) ** 3;
      approach.set(0, 0, 1).applyQuaternion(camera.quaternion);
      approach.y = 0;
      approach.normalize();
      const dx = eye.x - camera.position.x,
        dz = eye.z - camera.position.z;
      const behind = Math.atan2(approach.x, approach.z);
      const arc = Math.atan2(dx, dz) - behind;
      const angle = behind + Math.atan2(Math.sin(arc), Math.cos(arc)) * (1 - u) ** 2;
      const range = Math.hypot(dx, dz) * remaining + 155 * u * (1 - u);
      camera.position.x += Math.sin(angle) * range;
      camera.position.z += Math.cos(angle) * range;
      camera.position.y += (eye.y - camera.position.y) * remaining + 118 * u * (1 - u);
      const heading = new Euler().setFromQuaternion(camera.quaternion, "YXZ");
      const turn = Math.atan2(Math.sin(0.72 - angle), Math.cos(0.72 - angle));
      camera.rotation.set(heading.x + (-0.56 - heading.x) * (1 - u) - 0.9 * u * (1 - u), angle + turn * remaining, 0, "YXZ");
      camera.fov += (54 - camera.fov) * (1 - u);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      if (!destination)
        for (const button of buttons) {
          point.copy(pins[button.dataset.land!]).project(camera);
          button.style.left = 50 + 50 * point.x + "%";
          button.style.top = 50 - 50 * point.y + "%";
        }
    },
  };
}
