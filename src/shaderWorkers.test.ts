import assert from "node:assert/strict";
import { resolveObjectURL } from "node:buffer";
import { test } from "node:test";
import vm from "node:vm";
import type { WebGPURenderer } from "three/webgpu";
import { buildInWorkers } from "./shaderWorkers.ts";

/** A graphics device that writes down which shaders it builds. Its parts are empty objects, as in a browser. */
function device(built: string[], name: string) {
  const parts = new Map<object, any>();
  const part = (from: object) => {
    const made = {};
    parts.set(made, structuredClone(from));
    return made;
  };
  return {
    features: ["float32-filterable"],
    lost: new Promise<void>(() => {}),
    queue: { onSubmittedWorkDone: async () => {} },
    createShaderModule: part,
    createBindGroupLayout: part,
    createPipelineLayout: ({ bindGroupLayouts }: any) => {
      const made = {};
      parts.set(made, bindGroupLayouts.map((group: object) => parts.get(group).entries.length));
      return made;
    },
    async createRenderPipelineAsync({ label, layout, vertex, fragment, multisample }: any) {
      const text = `${name} ${label}: ${parts.get(vertex.module).code} ${fragment ? parts.get(fragment.module).code : "no fragment"}, groups ${parts.get(layout)}, ${multisample.count} samples`;
      await new Promise((later) => setTimeout(later, 5));
      built.push(text);
      return {};
    },
    createRenderBundleEncoder: () => ({ setPipeline: () => built.push(`${name} finished it`) }),
  };
}

/** The workers that were started and not let go. */
const staff: { onerror?: () => void }[] = [];
/** A worker as in a browser: its script lives in a world of its own, and only plain data gets in and out. */
function workers(t: { after(tidy: () => void): void }, gpu: (name: string) => object | undefined) {
  const hired: string[] = [];
  const own = Object.getOwnPropertyDescriptor(globalThis, "Worker");
  staff.length = 0;
  t.after(() => (own ? Object.defineProperty(globalThis, "Worker", own) : Reflect.deleteProperty(globalThis, "Worker")));
  const pass = (data: unknown, to: () => ((event: { data: unknown }) => void) | undefined) => {
    const copy = structuredClone(data);
    setImmediate(() => to()?.({ data: copy }));
  };
  class Worker {
    onmessage?: (event: { data: unknown }) => void;
    onerror?: () => void;
    world: { onmessage?: (event: { data: unknown }) => void };
    constructor(url: string) {
      const name = `worker ${hired.push(url)}`;
      staff.push(this);
      this.world = vm.createContext({ navigator: { gpu: gpu(name) }, postMessage: (data: unknown) => pass(data, () => this.onmessage) });
      void resolveObjectURL(url)!.text().then((script) => vm.runInContext(script, this.world));
    }
    postMessage(data: unknown) {
      pass(data, () => this.world.onmessage);
    }
    terminate() {
      staff.splice(staff.indexOf(this), 1);
      this.onmessage = this.world.onmessage = undefined;
    }
  }
  Object.defineProperty(globalThis, "Worker", { value: Worker, configurable: true });
  return hired;
}

const graphics = (built: string[]) => (name: string) => ({ requestAdapter: async () => ({ features: [], requestDevice: async () => device(built, name) }) });
const page = (built: string[]) => {
  const own = device(built, "page");
  const plan = (label: string, fragment = true) => ({
    label,
    layout: own.createPipelineLayout({ bindGroupLayouts: [own.createBindGroupLayout({ entries: [{ binding: 0 }, { binding: 1 }] })] }),
    vertex: { module: own.createShaderModule({ code: `vertex of ${label}` }) },
    ...(fragment && { fragment: { module: own.createShaderModule({ code: `fragment of ${label}` }) } }),
    multisample: { count: 4 },
  });
  return { own, plan, renderer: { backend: { device: own } } as unknown as WebGPURenderer };
};

test("a worker builds each shader from the same text before the page asks for it", async (t) => {
  const built: string[] = [], { own, plan, renderer } = page(built);
  assert.equal(workers(t, graphics(built)).length, 0);
  assert.equal(await buildInWorkers(renderer, 1), true);
  const wall = plan("wall"), done = own.createRenderPipelineAsync(wall);
  // Three clears its plan at once and uses it again.
  Object.assign(wall, { label: "", layout: undefined, vertex: undefined, fragment: undefined });
  wall.multisample.count = 1;
  await done;
  await own.createRenderPipelineAsync(plan("shadow", false));
  assert.deepEqual(built, [
    "worker 1 wall: vertex of wall fragment of wall, groups 2, 4 samples",
    "worker 1 finished it",
    "page wall: vertex of wall fragment of wall, groups 2, 4 samples",
    "worker 1 shadow: vertex of shadow no fragment, groups 2, 4 samples",
    "worker 1 finished it",
    "page shadow: vertex of shadow no fragment, groups 2, 4 samples",
  ]);
});

test("the shaders are shared out among the workers", async (t) => {
  const built: string[] = [], { own, plan, renderer } = page(built), hired = workers(t, graphics(built));
  await buildInWorkers(renderer, 3);
  await Promise.all(["a", "b", "c", "d", "e", "f"].map((name) => own.createRenderPipelineAsync(plan(name))));
  for (const [i] of hired.entries()) assert.equal(built.filter((line) => line.startsWith(`worker ${i + 1} `) && line.includes("vertex")).length, 2);
});

test("a shader that a worker cannot build is still built by the page", async (t) => {
  const built: string[] = [], { own, plan, renderer } = page(built);
  workers(t, (name) => ({ requestAdapter: async () => ({ features: [], requestDevice: async () => ({ ...device(built, name), createShaderModule: () => { throw Error("no"); } }) }) }));
  await buildInWorkers(renderer, 1);
  await own.createRenderPipelineAsync(plan("wall"));
  assert.deepEqual(built, ["page wall: vertex of wall fragment of wall, groups 2, 4 samples"]);
});

test("a worker that never answers does not keep the game waiting", async (t) => {
  const built: string[] = [], { own, plan, renderer } = page(built), never = () => new Promise<never>(() => {});
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const settled = async (milliseconds: number) => {
    await new Promise(setImmediate);
    t.mock.timers.tick(milliseconds);
  };
  workers(t, () => ({ requestAdapter: never }));
  const beside = buildInWorkers(renderer, 1);
  await settled(30_000);
  assert.equal(await beside, false);

  workers(t, (name) => ({ requestAdapter: async () => ({ features: [], requestDevice: async () => ({ ...device(built, name), createRenderPipelineAsync: never }) }) }));
  assert.equal(await buildInWorkers(renderer, 1), true);
  const wall = own.createRenderPipelineAsync(plan("wall"));
  await settled(29_000);
  await settled(5);
  assert.deepEqual(built, []);
  await settled(1000);
  await settled(5);
  await settled(5);
  await wall;
  assert.deepEqual(built, ["page wall: vertex of wall fragment of wall, groups 2, 4 samples"]);
});

/** Let everything happen that needs no more time. */
const settle = async () => {
  for (let i = 0; i < 20; i++) await new Promise(setImmediate);
};
const names = ["a", "b", "c", "d"];
const alone = names.map((name) => `page ${name}: vertex of ${name} fragment of ${name}, groups 2, 4 samples`);
/** The page builds at once here, so that only the workers take time. */
const quick = (own: ReturnType<typeof device>, built: string[]) =>
  Object.assign(own, { createRenderPipelineAsync: async ({ label }: any) => void built.push(alone[names.indexOf(label)]) });

test("workers that stop answering hold the game up once, not once for each shader", async (t) => {
  const built: string[] = [], { own, plan, renderer } = page(built), never = () => new Promise<never>(() => {});
  t.mock.timers.enable({ apis: ["setTimeout"] });
  quick(own, built);
  workers(t, (name) => ({ requestAdapter: async () => ({ features: [], requestDevice: async () => ({ ...device(built, name), createRenderPipelineAsync: never }) }) }));
  assert.equal(await buildInWorkers(renderer, 2), true);
  // One at a time, as during play.
  const all = (async () => { for (const name of names) await own.createRenderPipelineAsync(plan(name)); })();
  await settle();
  t.mock.timers.tick(29_000);
  await settle();
  assert.deepEqual(built, []);
  t.mock.timers.tick(1010);
  await settle();
  assert.deepEqual(built, alone);
  assert.equal(staff.length, 0);
  await all;
});

test("a worker that breaks down leaves its shaders to the page, and the others go on", async (t) => {
  const built: string[] = [], { own, plan, renderer } = page(built);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  quick(own, built);
  workers(t, (name) => ({ requestAdapter: async () => ({ features: [], requestDevice: async () => ({ ...device(built, name), createRenderPipelineAsync: async ({ label }: any) => (built.push(`${name} ${label}`), {}) }) }) }));
  assert.equal(await buildInWorkers(renderer, 2), true);
  const [first] = staff, one = own.createRenderPipelineAsync(plan("a"));
  first.onerror!();
  await settle();
  assert.deepEqual(built.splice(0), alone.slice(0, 1));
  await one;
  await own.createRenderPipelineAsync(plan("b"));
  assert.deepEqual(built.splice(0), ["worker 2 b", "worker 2 finished it", alone[1]]);
  // The last one goes too.
  staff[0].onerror!();
  await own.createRenderPipelineAsync(plan("c"));
  assert.deepEqual(built, [alone[2]]);
});

test("a slow worker may take its time as long as it answers", async (t) => {
  const built: string[] = [], { own, plan, renderer } = page(built);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  quick(own, built);
  // It builds one after another, and each takes 20 seconds.
  let line = Promise.resolve();
  const slow = ({ label }: any) => (line = line.then(() => new Promise((ok) => setTimeout(ok, 20_000))).then(() => void built.push(`worker ${label}`)));
  workers(t, (name) => ({ requestAdapter: async () => ({ features: [], requestDevice: async () => ({ ...device(built, name), createRenderPipelineAsync: slow }) }) }));
  assert.equal(await buildInWorkers(renderer, 1), true);
  const all = Promise.all(names.map((name) => own.createRenderPipelineAsync(plan(name))));
  for (let i = 0; i < 4; i++) {
    await settle();
    t.mock.timers.tick(20_000);
  }
  await all;
  assert.deepEqual(built, names.flatMap((name, i) => [`worker ${name}`, "worker 1 finished it", alone[i]]));
});

test("a worker whose graphics are refused or lost says so at once", async (t) => {
  const built: string[] = [], { own, plan, renderer } = page(built);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  quick(own, built);
  workers(t, () => ({ requestAdapter: async () => ({ features: [], requestDevice: async () => { throw Error("refused"); } }) }));
  let answer: boolean | undefined;
  void buildInWorkers(renderer, 2).then((able) => (answer = able));
  await settle();
  assert.equal(answer, false);

  let lose!: () => void;
  const lost = new Promise<void>((ok) => (lose = ok));
  workers(t, (name) => ({ requestAdapter: async () => ({ features: [], requestDevice: async () => ({ ...device(built, name), lost }) }) }));
  assert.equal(await buildInWorkers(renderer, 1), true);
  lose();
  await settle();
  assert.equal(staff.length, 0);
  await own.createRenderPipelineAsync(plan("a"));
  assert.deepEqual(built, alone.slice(0, 1));
});

test("a worker that breaks down while others still start gets no work", async (t) => {
  const built: string[] = [], { own, plan, renderer } = page(built);
  quick(own, built);
  let lose!: () => void, start!: () => void;
  const lost = new Promise<void>((ok) => (lose = ok)), late = new Promise<void>((ok) => (start = ok));
  workers(t, (name) => ({
    requestAdapter: async () => {
      if (name === "worker 2") await late;
      return { features: [], requestDevice: async () => ({ ...device(built, name), ...(name === "worker 1" && { lost }), createRenderPipelineAsync: async ({ label }: any) => (built.push(`${name} ${label}`), {}) }) };
    },
  }));
  const beside = buildInWorkers(renderer, 2);
  await settle();
  lose();
  await settle();
  start();
  assert.equal(await beside, true);
  await own.createRenderPipelineAsync(plan("a"));
  assert.deepEqual(built, ["worker 2 a", "worker 2 finished it", alone[0]]);
});

test("a plan that cannot be sent to a worker is built by the page", async (t) => {
  const built: string[] = [], { own, plan, renderer } = page(built);
  quick(own, built);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  workers(t, (name) => ({ requestAdapter: async () => ({ features: [], requestDevice: async () => ({ ...device(built, name), createRenderPipelineAsync: async () => ({}) }) }) }));
  assert.equal(await buildInWorkers(renderer, 1), true);
  await own.createRenderPipelineAsync({ ...plan("a"), extra: () => {} });
  assert.deepEqual(built.splice(0), alone.slice(0, 1));
  // The worker is still there for the next one.
  t.mock.timers.tick(60_000);
  await own.createRenderPipelineAsync(plan("b"));
  assert.deepEqual(built, ["worker 1 finished it", alone[1]]);
});

test("without graphics in the workers, or without workers, the page builds alone", async (t) => {
  const built: string[] = [], { own, plan, renderer } = page(built);
  workers(t, () => undefined);
  assert.equal(await buildInWorkers(renderer, 2), false);
  Reflect.deleteProperty(globalThis, "Worker");
  assert.equal(await buildInWorkers(renderer, 2), false);
  await own.createRenderPipelineAsync(plan("wall"));
  assert.deepEqual(built, ["page wall: vertex of wall fragment of wall, groups 2, 4 samples"]);
});
