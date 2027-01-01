import assert from "node:assert/strict";
import { test } from "node:test";
import { DirectionalLight, Group, LightsNode, Mesh, MeshStandardMaterial, type Node, Scene, WebGPURenderer } from "three/webgpu";
import { buildInTurns, buildsBeside, chipDone, drawAhead, drawnByProcessor, keepNames, linkPrograms, refused, wholeWebGPU } from "./programs.ts";
import { tint, withNodes } from "./surfaces/material.ts";
import { shaderOf } from "./testShader.ts";

/** A renderer that knows no shaders yet. Three waits for a new one unless it is given a list for the promise. */
function renderer() {
  const waited: string[] = [], seen: string[] = [];
  const shaders = {
    get: ({ initialCacheKey }: { initialCacheKey?: string }) => ({ pipeline: { name: initialCacheKey } }),
    getForRender(object: string, building: Promise<void>[] | null = null) {
      if (building) building.push(Promise.resolve());
      else waited.push(object);
    },
  };
  // Every object has a shader of its own, and writing one takes two milliseconds.
  const written = new Map<unknown, string>();
  const texts = {
    nodeBuilderCache: written,
    getForRender({ initialCacheKey: name }: { initialCacheKey: string }) {
      if (!written.has(name)) for (const end = performance.now() + 2; performance.now() < end; );
      written.set(name, "text");
    },
  };
  const three = {
    backend: { get: () => ({}) },
    _pipelines: shaders,
    _nodes: texts,
    _objects: { get: ({ name }: { name: string }) => ({ initialCacheKey: name, _nodeBuilderState: undefined }) },
    _renderObjectDirect(object: { name: string }) {
      three._nodes.getForRender(three._objects.get(object));
      seen.push(object.name);
    },
  };
  return { waited, seen, shaders, three, renderer: three as unknown as WebGPURenderer };
}

test("a draw builds its shaders in the background and hands them back", () => {
  const { waited, shaders, renderer: r } = renderer();
  const own: Promise<void>[] = [];
  const building = drawAhead(r, () => {
    shaders.getForRender("wall");
    shaders.getForRender("shadow of the wall", null);
    // Three's own precompiling keeps its own list.
    shaders.getForRender("roof", own);
  });
  assert.equal(building.length, 2);
  assert.equal(own.length, 1);
  assert.deepEqual(waited, []);
});

test("later draws wait again, even after one that failed", () => {
  const { waited, shaders, renderer: r } = renderer();
  assert.throws(() => drawAhead(r, () => { throw new Error("lost"); }), /lost/);
  shaders.getForRender("sky");
  assert.deepEqual(waited, ["sky"]);
});

test("a refused shader stops the game only if every picture needs it", () => {
  const { three, shaders, renderer: r } = renderer();
  // Three notes on the pipeline that the browser refused it, and goes on.
  const broken = new Set<string>();
  Object.assign(three.backend, { get: ({ name }: { name: string }) => ({ error: broken.has(name) }) });
  shaders.getForRender = (({ object, material }: { object: { name: string }; material: { name: string } }) => (material.name ? material : object)) as never;
  const draw = (object: object, name = "") => drawAhead(r, () => void shaders.getForRender({ object, material: { name } } as never));
  draw({ name: "core-ground" });
  draw({ name: "scooter" });
  for (const effect of ["GTAO", "Sharpen"]) draw({ isQuadMesh: true, name: "" }, effect);
  assert.equal(refused(r), false);
  broken.add("scooter").add("GTAO");
  assert.equal(refused(r), false, "a ride and the soft shade in corners");
  for (const name of ["core-ground", "Sharpen"]) {
    broken.clear();
    assert.equal(refused(broken.add(name) && r), true, name);
  }
  // With WebGL 2 only the program itself can tell.
  const gl = { LINK_STATUS: 1, getProgramParameter: (program: string) => !broken.has(program) };
  Object.assign(three.backend, { gl, get: ({ name }: { name: string }) => ({ programGPU: name }) });
  assert.equal(refused(r), true);
  broken.clear();
  assert.equal(refused(r), false);
});

test("a draw with little time to spare writes one new shader and still draws what is known", () => {
  const { seen, three, renderer: r } = renderer();
  const show = (...names: string[]) => () => names.forEach((name) => three._renderObjectDirect({ name }));
  drawAhead(r, show("wall"));
  drawAhead(r, show("roof", "door", "wall"), 1);
  assert.deepEqual(seen.splice(0), ["wall", "roof", "wall"]);
  // One that was written between two draws counts too, but a draw without a limit leaves nothing out.
  three._nodes.nodeBuilderCache.set("far hall", "text");
  drawAhead(r, show("door"), 1);
  assert.deepEqual(seen.splice(0), []);
  three._nodes.nodeBuilderCache.set("farther hall", "text");
  drawAhead(r, show("door"));
  assert.deepEqual(seen.splice(0), ["door"]);
  // A pass that finishes the picture cannot be left out.
  drawAhead(r, () => three._renderObjectDirect({ name: "haze", isQuadMesh: true } as { name: string }), 0);
  assert.deepEqual(seen.splice(0), ["haze"]);
  // Outside such a draw nothing is left out.
  show("door", "sky")();
  assert.deepEqual(seen, ["door", "sky"]);
});

test("with WebGL 2, new shaders are drawn with for the first time in several draws, each waited for", () => {
  const { seen, three, renderer: r } = renderer();
  const programs = new Map<string, object>(), state = { currentProgram: null as object | null };
  const program = (name: string) => programs.get(name) ?? programs.set(name, {}).get(name)!;
  let waits = 0;
  // The first draw with a shader takes two milliseconds.
  const gl = { getError: () => { waits++; for (const end = performance.now() + 2; performance.now() < end; ); } };
  Object.assign(three.backend, { gl, state, get: ({ name }: { name: string }) => ({ programGPU: program(name) }) });
  const { _renderObjectDirect: drawObject } = three;
  three._renderObjectDirect = (object) => {
    drawObject(object);
    state.currentProgram = program(object.name);
  };
  const names = ["wall", "wall", "roof", "door"];
  for (const name of names) three._nodes.nodeBuilderCache.set(name, "text");
  const draw = () => drawAhead(r, () => names.forEach((name) => three._renderObjectDirect({ name })), 1).length;
  drawAhead(r, () => {});
  assert.equal(draw(), 2, "the roof and the door are left out");
  assert.deepEqual(seen.splice(0), ["wall", "wall"]);
  assert.equal(draw(), 1);
  assert.deepEqual(seen.splice(0), ["wall", "wall", "roof"]);
  assert.equal(draw(), 0, "the picture is whole");
  assert.deepEqual(seen, names);
  assert.equal(waits, 3);
});

test("where the page has to wait while a shader is built, that time counts too", () => {
  const { seen, shaders, three, renderer: r } = renderer();
  const built = new Set<string>(), { _renderObjectDirect: drawObject } = three;
  // Firefox builds one with WebGL 2 as soon as three asks for it. It takes ten milliseconds here.
  shaders.getForRender = (name) => {
    if (!built.has(name)) for (const end = performance.now() + 10; performance.now() < end; );
    built.add(name);
  };
  three._renderObjectDirect = (object) => {
    shaders.getForRender(object.name);
    drawObject(object);
  };
  const names = ["wall", "roof", "door"], draw = () => drawAhead(r, () => names.forEach((name) => three._renderObjectDirect({ name })), 9).length;
  assert.equal(draw(), 2, "the roof and the door are left out");
  assert.deepEqual(seen.splice(0), ["wall"]);
  assert.equal(draw(), 1);
  assert.equal(draw(), 0);
  assert.deepEqual(seen, ["wall", "roof", ...names]);
});

test("what joins the campus late gets its shaders while it is still hidden, in the light of the campus", async () => {
  const scene = new Scene(), car = new Group(), paint = new Mesh(), hall = new Mesh();
  scene.add(hall, car.add(paint));
  hall.visible = car.visible = false;
  const asked: unknown[][] = [];
  const { compileAsync } = WebGPURenderer.prototype;
  WebGPURenderer.prototype.compileAsync = async (part, _camera, whole) => void asked.push([part, whole, car.visible, paint.frustumCulled, hall.visible]);
  try {
    const r = { compileAsync } as unknown as WebGPURenderer, camera = {} as never;
    const main = { compileAsync: (by: WebGPURenderer) => by.compileAsync(scene, camera) };
    await linkPrograms(r, scene, main, undefined, car);
    assert.deepEqual(asked.pop(), [car, scene, true, false, false]);
    assert.deepEqual([car.visible, paint.frustumCulled], [false, true], "put back at once");
    await linkPrograms(r, scene, main);
    assert.deepEqual(asked.pop(), [scene, null, true, false, true]);
  } finally {
    WebGPURenderer.prototype.compileAsync = compileAsync;
  }
});

test("shaders are built a few at a time, and what is in the picture goes first", async () => {
  const started: string[] = [], finish: (() => void)[] = [];
  const device = {
    createRenderPipelineAsync({ label }: { label: string }) {
      started.push(label);
      return new Promise<void>((ok) => finish.push(ok));
    },
  };
  const { renderer: r } = renderer();
  Object.assign(r, { backend: { device } });
  const settle = () => new Promise((ok) => setTimeout(ok));
  let first!: () => void, built = 0;
  buildInTurns(r, [new Promise<void>((ok) => (first = ok))], 2, () => built++);
  // Three empties its plan as soon as the call returns.
  const ask = (label: string) => {
    const plan = { label, multisample: {} };
    void device.createRenderPipelineAsync(plan);
    plan.label = "";
  };
  ["bus", "car", "far hall"].forEach(ask);
  drawAhead(r, () => ask("tree"));
  assert.deepEqual(started, ["bus"]);
  first();
  await settle();
  assert.deepEqual(started, ["bus", "tree"]);
  finish.forEach((ok) => ok());
  await settle();
  assert.deepEqual(started, ["bus", "tree", "car", "far hall"]);
  assert.equal(built, 3, "the bar counts the first one too");
});

test("a shader that was asked for in advance goes first once something in the picture needs it", async () => {
  const started: string[] = [];
  let finish = () => {};
  const device = {
    createRenderPipelineAsync({ label }: { label: string }) {
      started.push(label);
      return new Promise<void>((ok) => (finish = ok));
    },
  };
  const { shaders, renderer: r } = renderer();
  const backend = { device, createRenderPipeline: ({ pipeline }: { pipeline: { label: string } }) => void device.createRenderPipelineAsync(pipeline) };
  Object.assign(r, { backend });
  // Like three, which asks for each shader only once.
  const known = new Map<string, object>();
  shaders.getForRender = ((label: string) => {
    const pipeline = known.get(label) ?? { label, multisample: {} };
    if (!known.has(label)) backend.createRenderPipeline({ pipeline: known.set(label, pipeline).get(label) as never });
    return pipeline;
  }) as never;
  buildInTurns(r, [], 1);
  for (const name of ["quad", "far hall", "car", "lodge"]) shaders.getForRender(name);
  drawAhead(r, () => shaders.getForRender("car"));
  for (let i = 0; i < 3; i++) {
    finish();
    await new Promise((ok) => setTimeout(ok));
  }
  assert.deepEqual(started, ["quad", "car", "far hall", "lodge"]);
});

test("the game opens early only where shaders are built beside the picture, and older Safari tries workers", async (t) => {
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)";
  let tried = 0;
  // These workers have no graphics.
  class Worker {
    onmessage?: (event: { data: boolean }) => void;
    constructor() {
      tried++;
      setImmediate(() => this.onmessage?.({ data: false }));
    }
    terminate() {}
  }
  Object.defineProperty(globalThis, "Worker", { value: Worker, configurable: true });
  t.after(() => Reflect.deleteProperty(globalThis, "Worker"));
  const early = async (userAgent: string, backend: object = { device: {} }) => {
    t.mock.getter(globalThis, "navigator", () => ({ userAgent, hardwareConcurrency: 8 }));
    tried = 0;
    const answer = await buildsBeside({ backend } as unknown as WebGPURenderer);
    return tried ? `${answer} after ${tried} workers` : answer;
  };
  const chrome = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36";
  assert.equal(await early(chrome), true);
  assert.equal(await early(chrome, { gl: {} }), false, "WebGL 2");
  assert.equal(await early(`${mac} Version/27.3 Safari/605.1.15`), true);
  assert.equal(await early(`${mac} Version/28.0 Safari/605.1.15`), true);
  assert.equal(await early(`${mac} Version/27.2.1 Safari/605.1.15`), "false after 6 workers");
  assert.equal(await early(`${mac} Version/26.4 Safari/605.1.15`), "false after 6 workers");
  assert.equal(await early(`${mac} Version/26.4 Safari/605.1.15`, { gl: {} }), false, "WebGL 2");
  assert.equal(await early("Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:162.0) Gecko/20100101 Firefox/162.0"), false);
});

test("only a browser with all of WebGPU draws with it", async (t) => {
  const whole = (requestAdapter?: (wish: { featureLevel?: string }) => Promise<object | null>) => {
    t.mock.getter(globalThis, "navigator", () => ({ gpu: requestAdapter && { requestAdapter } }));
    return wholeWebGPU();
  };
  assert.equal(await whole(async () => ({})), true);
  assert.equal(await whole(), false, "no WebGPU");
  assert.equal(await whole(async () => null), false, "no graphics chip");
  assert.equal(await whole(async ({ featureLevel }) => (featureLevel === "compatibility" ? {} : null)), false, "only the reduced form");
  assert.equal(await whole(() => Promise.reject(new Error("No graphics"))), false);
});

test("the first build of a shader does not change its name, and a new light does", () => {
  keepNames();
  const material = withNodes(new MeshStandardMaterial(), { colorNode: tint() });
  const name = (node: Node) => node.getCacheKey(true);
  const before = name(material.colorNode as Node);
  shaderOf(material);
  assert.equal(name(material.colorNode as Node), before);

  const lights = new LightsNode().setLights([new DirectionalLight()]);
  const one = name(lights);
  assert.notEqual(name(lights.setLights([new DirectionalLight(), new DirectionalLight()])), one);
});

test("the game hears when the chip has finished, with WebGPU and with WebGL 2", async () => {
  const log: string[] = [], wait = (backend: object) => chipDone({ backend } as unknown as WebGPURenderer);
  await wait({ device: { queue: { onSubmittedWorkDone: async () => void log.push("told") } } });
  assert.deepEqual(log.splice(0), ["told"]);
  /** A chip that is busy for the first three questions. */
  const gl = (mark: object | null, after = "ALREADY_SIGNALED", busy = 3) => ({
    SYNC_GPU_COMMANDS_COMPLETE: 1,
    TIMEOUT_EXPIRED: "TIMEOUT_EXPIRED",
    fenceSync: () => (log.push("mark"), mark),
    flush: () => log.push("send"),
    clientWaitSync: (_: object, flags: number, wait: number) => (log.push(`asked ${flags} ${wait}`), busy-- > 0 ? "TIMEOUT_EXPIRED" : after),
    deleteSync: () => log.push("clear"),
  });
  await wait({ gl: gl({}) });
  assert.deepEqual(log.splice(0), ["mark", "send", ...Array(4).fill("asked 0 0"), "clear"]);
  // A context that is lost meanwhile, and one that was lost before.
  await wait({ gl: gl({}, "WAIT_FAILED", 1) });
  assert.deepEqual(log.splice(0), ["mark", "send", "asked 0 0", "asked 0 0", "clear"]);
  await wait({ gl: gl(null) });
  assert.deepEqual(log, ["mark"]);
});

test("a browser that draws without a graphics chip is known by the name it gives", () => {
  const gpu = (adapterInfo?: object) => ({ backend: { device: { adapterInfo } } });
  const gl = (plain: string, whole?: string) => ({ backend: { gl: { RENDERER: 1, getExtension: () => (whole ? { UNMASKED_RENDERER_WEBGL: 2 } : null), getParameter: (key: number) => (key === 1 ? plain : whole) } } });
  const ask = (renderer: object) => drawnByProcessor(renderer as WebGPURenderer);
  for (const slow of [
    gpu({ vendor: "microsoft", architecture: "warp", description: "" }),
    gpu({ vendor: "google", architecture: "swiftshader", description: "" }),
    gl("WebKit WebGL", "ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)"),
    gl("WebKit WebGL", "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)"),
    gl("llvmpipe, or similar"),
  ])
    assert.equal(ask(slow), true);
  for (const fine of [
    gpu({ vendor: "apple", architecture: "metal-3", description: "" }),
    gpu({ vendor: "intel", architecture: "gen-12lp", description: "Intel(R) Iris(R) Xe Graphics" }),
    gpu({ vendor: "", architecture: "" }),
    gpu(),
    gl("WebKit WebGL", "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)"),
    gl("Apple GPU"),
    gl("WebKit WebGL"),
  ])
    assert.equal(ask(fine), false);
});
