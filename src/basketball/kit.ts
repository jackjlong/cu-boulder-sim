import {
  BoxGeometry, BufferGeometry, Group, InstancedMesh, LineBasicMaterial, LineSegments,
  Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3,
} from "three";
import { BALL_R, BOARD, fly, RIM, shoot } from "./ball.ts";

export function createKit() {
  const root = new Group(), stand = new Group(), ball = new Group();
  root.name = "Free throws";
  root.add(stand, ball);
  const black = new MeshStandardMaterial({ color: 0x20272b });
  const white = new MeshStandardMaterial({ color: 0xfdf9ed });
  const red = new MeshStandardMaterial({ color: 0xff4310 });
  function box(x: number, y: number, f: number, w: number, h: number, d: number, material = black) {
    const m = new Mesh(new BoxGeometry(w, h, d), material);
    m.position.set(x, y, -f);
    m.castShadow = true;
    stand.add(m);
    return m;
  }
  const pole = BOARD.f + 0.55;
  const base = box(0, 0.1, pole, 0.8, 0.24, 0.88);
  const post = box(0, 1.72, pole, 0.105, 3.2, 0.105);
  box(0, 3.25, pole - 0.27, 0.105, 0.105, 0.55);
  box(0, BOARD.low + BOARD.height / 2, BOARD.f + 0.025, BOARD.width, BOARD.height, 0.05, white);
  for (const side of [-1, 1]) {
    box(side * 0.28, RIM.y + 0.2, BOARD.f - 0.004, 0.035, 0.43, 0.01);
    box(0, RIM.y + 0.2 + side * 0.2, BOARD.f - 0.004, 0.59, 0.035, 0.01);
  }
  box(0, RIM.y, BOARD.f - 0.075, 0.14, 0.035, 0.15, red);
  const rim = new Mesh(new TorusGeometry(RIM.r, RIM.tube, 8, 48), red);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, RIM.y, -RIM.f);
  stand.add(rim);
  const cords: Vector3[] = [];
  function knot(i: number, row: number) {
    const a = (i + row / 2) * Math.PI / 6, r = RIM.r - 0.018 * Math.min(row, 5);
    return new Vector3(Math.cos(a) * r, -row * 0.065, Math.sin(a) * r);
  }
  for (let row = 0; row < 6; row++) for (let i = 0; i < 12; i++) {
    cords.push(knot(i, row), knot(i, row + 1), knot(i, row), knot(i - 1, row + 1));
  }
  const net = new LineSegments(new BufferGeometry().setFromPoints(cords), new LineBasicMaterial({ color: 0xffffff }));
  net.position.copy(rim.position);
  stand.add(net);

  const leather = new Mesh(new SphereGeometry(BALL_R, 32, 20), new MeshStandardMaterial({ color: 0xf66613 }));
  leather.castShadow = true;
  ball.add(leather);
  const seam = new TorusGeometry(BALL_R, 0.003, 5, 48);
  for (const angle of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
    const band = new Mesh(seam, black);
    if (angle === 0) band.rotation.x = Math.PI / 2;
    else band.rotation.y = angle;
    ball.add(band);
  }

  const dots = new InstancedMesh(new SphereGeometry(0.022, 8, 6), new MeshBasicMaterial({ color: 0xffdf92 }), 19);
  root.add(dots);
  const matrix = new Matrix4();
  function preview(power: number) {
    const s = shoot(power);
    dots.count = 0;
    for (let i = 0; i < 19; i++) {
      fly(s, 0.064);
      if (s.touched || s.p.y < BALL_R + 0.01) break;
      dots.setMatrixAt(dots.count++, matrix.makeTranslation(s.p.x, s.p.y, -s.p.f));
    }
    dots.instanceMatrix.needsUpdate = true;
    dots.computeBoundingSphere();
  }
  return { root, base, post, ball, dots, preview, net };
}
