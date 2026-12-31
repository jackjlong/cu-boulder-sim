import type { CampusWorld } from "../campus.ts";
import { shape, handTurn } from "../people/postures.ts";
import { ringSet } from "../rings.ts";
import type { createStudent } from "../student.ts";
import type { Walker } from "../walk.ts";
import { FILL, fly, GREEN, powerAt, RELEASE, shoot, SWEET, type Shot } from "./ball.ts";
import { createKit } from "./kit.ts";

function court(world: CampusWorld, walker: Walker) {
  if (walker.ride || walker.inside || walker.airborne || walker.speed > 0.1) return;
  const { x, y, z } = walker.position, c = Math.cos(walker.yaw), s = Math.sin(walker.yaw);
  const blocked = ringSet(world.rings);
  for (const tree of world.trunks) {
    const dx = tree.x - x, dz = tree.z - z;
    const f = -dx * s - dz * c;
    if (f > -0.4 && f < 5.8 && Math.abs(dx * c - dz * s) < tree.r + 0.9) return;
  }
  const base = world.elevationAt(x - 5 * s, z - 5 * c) - y;
  for (let i = 0; i <= 22; i++) {
    const f = i / 4;
    for (const side of [-0.6, 0, 0.6]) {
      const a = x + side * c - f * s, b = z - side * s - f * c;
      const height = world.elevationAt(a, b) - y;
      if (Math.abs(height) > 0.18 || blocked(a, b, 0.18) || walker.indoors.within(a, b) || world.treadAt(a, b) !== null) return;
      if (i >= 20 && Math.abs(height - base) > 0.09) return;
    }
  }
  return base;
}

function scoreboard() {
  const hud = document.createElement("div");
  hud.id = "basketballScore";
  hud.style.cssText = "position:fixed;top:var(--top,16px);left:50%;transform:translateX(-50%);width:min(340px,92vw);padding:14px 18px;background:var(--glass,#14232b);border-radius:12px;pointer-events:none;z-index:12;text-align:center;font-size:14px";
  hud.innerHTML = `<strong style="color:var(--gold);font-variant-numeric:tabular-nums"></strong>
    <div style="position:relative;margin:12px 0;height:9px;border-radius:5px;background:#ffffff45">
      <div style="position:absolute;height:100%;left:${100 * (SWEET - GREEN)}%;width:${200 * GREEN}%;background:#63e7a4"></div>
      <i style="position:absolute;top:-4px;width:4px;height:17px;background:white;box-shadow:0 0 3px black;border-radius:2px;transform:translateX(-50%)"></i>
    </div><span role="status"></span>`;
  hud.hidden = true;
  document.body.append(hud);
  const score = hud.querySelector("strong")!, meter = hud.querySelector("div")!, mark = hud.querySelector("i")!, label = hud.querySelector("span")!;
  return { hud, score, meter, mark, label };
}

export function createBasketball(world: CampusWorld, walker: Walker, student: ReturnType<typeof createStudent>) {
  const { hud, score, meter, mark, label } = scoreboard();
  let kit: ReturnType<typeof createKit> | undefined;
  let active = false, charging = false, elapsed = 0, power = 0, warning = 0;
  let made = 0, attempts = 0, lift = 0, windup = 0, netTime = 0;
  let shot: Shot | undefined;

  function pose() {
    const y = 1.22 + lift * (RELEASE.y - 1.22), f = 0.38 + lift * (RELEASE.f - 0.38);
    return shape({
      hips: [0, 0.91 + 0.04 * lift, 0.035], head: [-0.27, 0, 0], shrug: lift * 0.2,
      feet: [{ x: -0.16, z: 0.05 }, { x: 0.16, z: -0.08 }],
      hands: [
        { at: [RELEASE.x - 0.16, y - 0.08, -f + 0.06], elbow: [-1, -1, 0], turn: handTurn("left", [0.3, 0.6, -1], [1, 0, 0]) },
        { at: [RELEASE.x + 0.04, y - 0.16, -f + 0.06], elbow: [0.45, -1, 0.5], turn: handTurn("right", [0, 0.4, -1], [0, 1, 0]) },
      ],
    });
  }

  function tally() { score.textContent = `Free throws  ·  ${made} / ${attempts}  ·  O to exit`; }
  function ready() {
    shot = undefined;
    elapsed = power = lift = windup = netTime = 0;
    mark.style.left = "0%";
    label.innerHTML = `Hold Space and release in green<span class="unseen">, after about ${(SWEET * FILL).toFixed(1)} seconds</span>`;
    kit!.dots.visible = false;
    kit!.net.scale.y = 1;
    kit!.ball.position.set(RELEASE.x, 1.22, -0.38);
  }
  function stop() {
    hud.hidden = true;
    warning = 0;
    if (!active) return;
    active = charging = false;
    kit!.root.removeFromParent();
    student.hold(null, 0.18);
  }
  function toggle() {
    if (active) return stop();
    const base = court(world, walker);
    hud.hidden = false;
    score.hidden = meter.hidden = base === undefined;
    if (base === undefined) {
      label.textContent = walker.inside ? "Step outside to play basketball" : "Stand still facing open, level ground";
      warning = 2.5;
      return;
    }
    warning = made = attempts = 0;
    kit ??= createKit();
    kit.root.position.copy(walker.position);
    kit.root.rotation.y = walker.yaw;
    kit.base.position.y = 0.1 + base;
    kit.post.position.y = 1.72 + base / 2;
    kit.post.scale.y = 1 - base / 3.2;
    world.scene.add(kit.root);
    active = true;
    ready();
    tally();
    student.hold(pose, 0.18);
  }
  function press() {
    if (!active || charging || windup || shot) return;
    charging = true;
    kit!.dots.visible = true;
  }
  function cancelCharge() {
    if (!charging) return;
    charging = false;
    ready();
  }
  function release() {
    if (!charging) return;
    charging = false;
    windup = 0.14;
    label.textContent = "Shot away";
    kit!.dots.visible = false;
  }
  function update(dt: number) {
    if (warning > 0 && (warning -= dt) <= 0) hud.hidden = true;
    if (!active || !kit) return;
    const { root, ball, net } = kit;
    if (walker.speed > 0.1 || walker.airborne || walker.ride || walker.inside || walker.position.distanceToSquared(root.position) > 0.01) return stop();
    student.group.rotation.y = root.rotation.y;
    if (charging) {
      elapsed += dt;
      power = powerAt(elapsed);
      mark.style.left = `${100 * power}%`;
      kit.preview(power);
      lift = Math.min(0.63, elapsed * 2.4);
    }
    if (windup) {
      lift += (1 - lift) * Math.min(1, dt / windup);
      windup = Math.max(0, windup - dt);
      if (!windup) {
        shot = shoot(power);
        attempts++;
        tally();
      }
    }
    if (!shot) {
      ball.position.set(RELEASE.x, 1.22 + lift * (RELEASE.y - 1.22), -0.38 - lift * (RELEASE.f - 0.38));
      return;
    }
    const previous = shot.result;
    fly(shot, dt);
    const { p, seconds, result } = shot;
    ball.position.set(p.x, p.y, -p.f);
    ball.rotation.x += dt * 8;
    lift = Math.min(1, Math.max(0, (0.84 - seconds) * 2));
    if (!previous && result) {
      if (result === "made") {
        made++;
        tally();
        netTime = 0.36;
        label.textContent = shot.touched ? "Basket!" : "Swish!";
      } else label.textContent = power < SWEET ? "Short" : "Too strong";
    }
    netTime = Math.max(0, netTime - dt);
    net.scale.y = 1 + 0.24 * Math.sin(Math.PI * netTime / 0.36);
    if (shot.done || (result && seconds > 2.25)) ready();
  }
  return { toggle, press, release, cancelCharge, update, stop, get on() { return active; } };
}
