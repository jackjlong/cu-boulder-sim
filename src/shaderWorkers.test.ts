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

/** A worker as in a browser: its script lives in a world of its own, and only plain data gets in and out. */
function workers(t: { after(tidy: () => void): void }, gpu: (name: string) => object | undefined) {
  const hired: string[] = [];
  const own = Object.getOwnPropertyDescriptor(globalThis, "Worker");
  t.after(() => (own ? Object.defineProperty(globalThis, "Worker", own) : Reflect.deleteProperty(globalThis, "Worker")));
  const pass = (data: unknown, to: () => ((event: { data: unknown }) => void) | undefined) => {
    const copy = structuredClone(data);
    setImmediate(() => to()?.({ data: copy }));
  };
  class Worker {
    onmessage?: (event: { data: unknown }) => void;
    world: { onmessage?: (event: { data: unknown }) => void };
    constructor(url: string) {
      const name = `worker ${hired.push(url)}`;
      this.world = vm.createContext({ navigator: { gpu: gpu(name) }, postMessage: (data: unknown) => pass(data, () => this.onmessage) });
      void resolveObjectURL(url)!.text().then((script) => vm.runInContext(script, this.world));
    }
    postMessage(data: unknown) {
      pass(data, () => this.world.onmessage);
    }
    terminate() {}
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
  await wall;
  assert.deepEqual(built, ["page wall: vertex of wall fragment of wall, groups 2, 4 samples"]);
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
