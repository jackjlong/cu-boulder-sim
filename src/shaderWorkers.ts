import type { WebGPURenderer } from "three/webgpu";

// Safari 26 to 27.2 builds one shader after another, in the line that also draws, so the picture stands still for each. A
// worker has a line of its own, and several build at once. The system keeps what they have built. The page then asks for
// the same shader and gets it in a few milliseconds.

/** What a pipeline is built from, with plain text where the page has finished parts. Those cannot be sent to a worker. */
type Plan = Omit<GPURenderPipelineDescriptor, "layout" | "vertex" | "fragment"> & {
  layout: { bindGroupLayouts: GPUBindGroupLayoutDescriptor[] };
  vertex: Omit<GPUVertexState, "module"> & { module: GPUShaderModuleDescriptor };
  fragment?: Omit<GPUFragmentState, "module"> & { module: GPUShaderModuleDescriptor };
};

/**
 * Runs in each worker as text, so it can use nothing from outside. Its first message says whether it has graphics. A no
 * after that means that it has lost them.
 */
async function work() {
  const quit = () => postMessage(false);
  try {
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
    // The same as three asks for on the page.
    const device = await adapter!.requestDevice({ requiredFeatures: [...adapter!.features] as GPUFeatureName[] });
    void device.lost.then(quit);
    onmessage = async ({ data: [job, { layout, vertex, fragment, ...rest }] }: MessageEvent<[number, Plan]>) => {
      try {
        const bindGroupLayouts = layout.bindGroupLayouts.map((group) => device.createBindGroupLayout(group));
        const pipeline = await device.createRenderPipelineAsync({
          ...rest,
          layout: device.createPipelineLayout({ bindGroupLayouts }),
          vertex: { ...vertex, module: device.createShaderModule(vertex.module) },
          ...(fragment && { fragment: { ...fragment, module: device.createShaderModule(fragment.module) } }),
        });
        // Since 26.2 Safari finishes a pipeline only when something first uses it. This does, without drawing anything.
        device.createRenderBundleEncoder({ colorFormats: ["rgba8unorm"] }).setPipeline(pipeline);
        await device.queue.onSubmittedWorkDone();
      } catch {
        // The page builds it next, and three reports what is wrong.
      }
      postMessage(job);
    };
    postMessage(true);
  } catch {
    quit();
  }
}

/** Milliseconds without an answer after which nothing more is expected. No worker may keep the game from starting. */
const PATIENCE = 30_000;

/**
 * Start one worker. Returns how to have a pipeline built there, or nothing if it has no graphics. `silent` hears when it
 * stops answering, and `broken` when it cannot go on.
 */
async function hire(script: string, silent: () => void, broken: (worker: Hired) => void) {
  const worker = new Worker(script);
  let limit: ReturnType<typeof setTimeout> | undefined;
  const ready = await new Promise<boolean>((answer) => {
    limit = setTimeout(answer, PATIENCE, false);
    worker.onmessage = ({ data }) => answer(data);
    worker.onerror = () => answer(false);
  });
  clearTimeout(limit);
  if (!ready) {
    worker.terminate();
    return undefined;
  }
  const jobs = new Map<number, () => void>();
  let last = 0;
  // A slow worker may take its time, as long as it goes on answering. An answer may also lie here unread while the page is
  // busy, so look once more before giving up.
  const listen = () => {
    clearTimeout(limit);
    if (jobs.size) limit = setTimeout(() => (limit = setTimeout(silent)), PATIENCE);
  };
  const hired: Hired = {
    jobs,
    build: (plan) =>
      new Promise((done) => {
        jobs.set(++last, done);
        try {
          worker.postMessage([last, plan]);
          if (jobs.size === 1) listen();
        } catch {
          // It could not be sent.
          jobs.delete(last);
          done();
        }
      }),
    leave() {
      worker.terminate();
      hired.build = async () => {};
      for (const done of jobs.values()) done();
      jobs.clear();
      listen();
    },
  };
  worker.onmessage = ({ data: job }) => {
    if (job === false) return broken(hired);
    jobs.get(job)?.();
    jobs.delete(job);
    listen();
  };
  worker.onerror = () => broken(hired);
  return hired;
}

type Hired = {
  /** What it still has to answer. */
  jobs: Map<number, () => void>;
  /** Returns when the worker has built it, or cannot. */
  build(plan: Plan): Promise<void>;
  /** Let it go. The page builds what it still had to do. */
  leave(): void;
};

/**
 * Have workers build every pipeline that three asks for in the background, before the page builds it. Returns whether they
 * can, once that is known. Until then the page builds alone, and again when the last worker is gone.
 */
export async function buildInWorkers(renderer: WebGPURenderer, count = Math.max(2, navigator.hardwareConcurrency - 2)) {
  const { device } = renderer.backend as unknown as { device: GPUDevice };
  /** What each shader and layout was made from. */
  const sources = new WeakMap<object, unknown>();
  const plain = (part: unknown): unknown => {
    if (typeof part !== "object" || !part) return part;
    if (Array.isArray(part)) return part.map(plain);
    return sources.get(part) ?? Object.fromEntries(Object.entries(part).map(([key, value]) => [key, plain(value)]));
  };
  for (const name of ["createShaderModule", "createBindGroupLayout", "createPipelineLayout"] as const) {
    const make = device[name] as (from: object) => object;
    device[name] = ((from: object) => {
      const made = make.call(device, from);
      sources.set(made, plain(from));
      return made;
    }) as never;
  }

  let crew: Hired[] = [];
  /** One can break down while others still start, before it is in the crew. */
  const gone = new Set<Hired>();
  const dismiss = (some: Hired[]) => {
    crew = crew.filter((worker) => !some.includes(worker));
    for (const worker of some) {
      gone.add(worker);
      worker.leave();
    }
  };
  try {
    const script = URL.createObjectURL(new Blob([`(${work})()`], { type: "text/javascript" }));
    // When one falls silent, all go. Waiting as long for each of the others would only add up.
    const hired = Array.from({ length: count }, () => hire(script, () => dismiss(crew), (worker) => dismiss([worker])));
    crew = (await Promise.all(hired)).filter((worker) => !!worker).filter((worker) => !gone.has(worker));
  } catch {
    // A page may not be allowed to start workers.
  }
  if (!crew.length) return false;

  const build = device.createRenderPipelineAsync;
  device.createRenderPipelineAsync = async (plan) => {
    // Three clears its plan as soon as this returns, and uses it again.
    const own = { ...plan, multisample: { ...plan.multisample } };
    const [first, ...others] = crew;
    await others.reduce((a, b) => (b.jobs.size < a.jobs.size ? b : a), first)?.build(plain(plan) as Plan);
    return build.call(device, own);
  };
  return true;
}
