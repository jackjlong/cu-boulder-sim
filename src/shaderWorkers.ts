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

/** Runs in each worker as text, so it can use nothing from outside. */
async function work() {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: "high-performance" });
  // The same as three asks for on the page.
  const device = await adapter?.requestDevice({ requiredFeatures: [...adapter.features] as GPUFeatureName[] });
  if (device)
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
  postMessage(!!device);
}

/** Ask a worker, and go on without an answer after half a minute. None may keep the game from starting. */
const answered = (ask: (answer: (yes?: boolean) => void) => void) =>
  new Promise<boolean | undefined>((go) => {
    const limit = setTimeout(go, 30_000);
    ask((yes) => {
      clearTimeout(limit);
      go(yes);
    });
  });

/** Start one worker. Returns how to have a pipeline built there, or nothing if it has no graphics. */
async function hire(script: string) {
  const worker = new Worker(script);
  const ready = await answered((answer) => {
    worker.onmessage = ({ data }) => answer(data);
    worker.onerror = () => answer(false);
  });
  if (!ready) {
    worker.terminate();
    return undefined;
  }
  const jobs = new Map<number, () => void>();
  let last = 0;
  worker.onmessage = ({ data: job }) => {
    jobs.get(job)?.();
    jobs.delete(job);
  };
  return {
    jobs,
    build: (plan: Plan) =>
      answered((done) => {
        jobs.set(++last, done);
        worker.postMessage([last, plan]);
      }),
  };
}

type Hired = NonNullable<Awaited<ReturnType<typeof hire>>>;

/**
 * Have workers build every pipeline that three asks for in the background, before the page builds it. Returns whether they
 * can, once that is known. Until then the page builds alone.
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
  try {
    const script = URL.createObjectURL(new Blob([`(${work})()`], { type: "text/javascript" }));
    crew = (await Promise.all(Array.from({ length: count }, () => hire(script)))).filter((worker) => !!worker);
  } catch {
    // A page may not be allowed to start workers.
  }
  if (!crew.length) return false;

  const build = device.createRenderPipelineAsync;
  device.createRenderPipelineAsync = async (plan) => {
    // Three clears its plan as soon as this returns, and uses it again.
    const own = { ...plan, multisample: { ...plan.multisample } };
    await crew.reduce((a, b) => (b.jobs.size < a.jobs.size ? b : a)).build(plain(plan) as Plan);
    return build.call(device, own);
  };
  return true;
}
