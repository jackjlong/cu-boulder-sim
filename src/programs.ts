import type { Material, Object3D, Scene } from "three";
import { LightsNode, Node, WebGPURenderer } from "three/webgpu";
import { buildInWorkers } from "./shaderWorkers.ts";

// Shaders are most of the wait on a first visit. This file decides when they are built, and three does the building.

/** The parts of three's renderer that are steered here. A render object is one mesh with its shader and what the shader reads. */
type RenderObject = { initialCacheKey: unknown; _nodeBuilderState: unknown };
type Insides = {
  backend: {
    get(pipeline: object): { programGPU?: WebGLProgram; error?: boolean };
    createRenderPipeline(object: { pipeline?: object }, building: Promise<void>[] | null): void;
    gl?: WebGL2RenderingContext;
    state?: { currentProgram: WebGLProgram | null };
  };
  _pipelines: { get(object: unknown): { pipeline?: object }; getForRender(object: { object?: Object3D; material?: Material }, building?: Promise<void>[] | null): object };
  _nodes: { nodeBuilderCache: Map<unknown, unknown>; getForRender(object: unknown): unknown };
  _objects: { get(object: unknown, material: unknown, scene: unknown, camera: unknown, lights: unknown, context: unknown, clipping: unknown, pass: unknown): RenderObject };
  _currentRenderContext: unknown;
  _renderObjectDirect(object: Object3D, material: unknown, scene: unknown, camera: unknown, lights: unknown, group: unknown, clipping: unknown, pass: unknown): void;
};

/**
 * Three names a shader after the nodes of its material, and works the name out again for every object. The first build
 * changes nodes that read from the material, and the name with them, so the same shader was built again for the next
 * object. Nodes here stay as they were made, so the first name holds. Lights come and go, and are named anew each time.
 */
export function keepNames() {
  const { getCacheKey } = Node.prototype;
  const names = new WeakMap<Node, number>();
  Node.prototype.getCacheKey = function (this: Node, force?: boolean, ignores?: Set<Node>) {
    // Only a material and the lights are asked like this. For the nodes below them three passes `ignores` along.
    if (!force || ignores || this instanceof LightsNode) return getCacheKey.call(this, force, ignores);
    const name = names.get(this) ?? getCacheKey.call(this, true);
    names.set(this, name);
    return name;
  };
}

/** A draw is going on, so the shaders that are asked for now belong to something in the picture. */
let drawing = false;
/** How many shaders the page had written when the last draw ended. */
let known = 0;
/** With WebGL 2, the shaders that something was drawn with. */
const used = new WeakSet<WebGLProgram>();
/** The shaders that every picture needs. */
const needed = new Set<object>();
/** The shaders that wait for their turn, and whether something in the picture needs them. */
const waiting = new Map<object, { go(): void; seen: boolean }>();

/**
 * Draw without waiting for shaders. What needs one that is not built yet is left out of the picture, and the shader is
 * built in the background. Returns a promise for each new shader and for each thing that was left out for lack of time.
 *
 * A draw that waits builds them one after another, and Safari takes up to a second for each. Asked for this way, it
 * builds as many at a time as the computer has cores.
 *
 * Before the browser can build a shader the page has to write it, which takes 10 to 20 ms. With WebGL 2 the browser also
 * finishes a shader only when it first draws with it, which takes up to a second. `spare` is how many milliseconds this
 * draw may spend on both. What needs more is left for a later draw.
 */
export function drawAhead(renderer: WebGPURenderer, draw: () => void, spare = Infinity) {
  const three = renderer as unknown as Insides;
  const { backend, _pipelines: shaders, _nodes: texts, _objects: objects } = three;
  const { getForRender: ask } = shaders, { getForRender: write } = texts, { _renderObjectDirect: drawObject } = three;
  const building: Promise<void>[] = [];
  /** A moment for the page to answer, before a later draw goes on. */
  let moment: Promise<void> | undefined;
  // Those that `linkPrograms()` wrote since the last draw count as well, at about 10 ms each.
  let spent = 10 * Math.max(0, texts.nodeBuilderCache.size - known);
  shaders.getForRender = (object, own) => {
    const start = performance.now(), before = spent;
    const shader = ask.call(shaders, object, own ?? building), thing = object.object;
    // Firefox makes the page wait in here while it links a program for WebGL 2. Writing the text is a part of this.
    const took = performance.now() - start;
    if (took > 5) spent = before + took;
    // It may have been asked for in advance. Somebody looks at it now.
    const turn = waiting.get(shader);
    if (turn) turn.seen = true;
    // The finishing passes are quads. Without the soft shade in corners (GTAO) the picture is still whole.
    if (thing?.name === "core-ground" || (thing && "isQuadMesh" in thing && object.material?.name !== "GTAO")) needed.add(shader);
    return shader;
  };
  texts.getForRender = (object) => {
    const start = performance.now();
    const text = write.call(texts, object);
    spent += performance.now() - start;
    return text;
  };
  three._renderObjectDirect = (object, material, scene, camera, lights, group, clipping, pass) => {
    // The finishing passes are quads. Without one of them there is no picture at all.
    if (spent >= spare && !("isQuadMesh" in object)) {
      const own = objects.get(object, material, scene, camera, lights, three._currentRenderContext, clipping, pass);
      const { pipeline } = shaders.get(own), program = pipeline && backend.get(pipeline).programGPU;
      if ((!own._nodeBuilderState && !texts.nodeBuilderCache.has(own.initialCacheKey)) || (backend.gl && !(program && used.has(program)))) {
        building.push((moment ??= new Promise((next) => setTimeout(next))));
        return;
      }
    }
    drawObject.call(three, object, material, scene, camera, lights, group, clipping, pass);
    const program = backend.state?.currentProgram;
    if (!program || used.has(program)) return;
    used.add(program);
    // Any question makes the page wait for the draw. Safari ends the game when such a wait takes longer than 15 seconds, so
    // the work of many shaders must not pile up.
    const start = performance.now();
    backend.gl!.getError();
    spent += performance.now() - start;
  };
  drawing = true;
  try {
    draw();
  } finally {
    drawing = false;
    known = texts.nodeBuilderCache.size;
    shaders.getForRender = ask;
    texts.getForRender = write;
    three._renderObjectDirect = drawObject;
  }
  return building;
}

/**
 * Whether the browser refused a shader that every picture needs, so that there is no campus to see. Three only writes that
 * to the console and leaves out what needs the shader. A tree or a ride may be missing.
 */
export function refused(renderer: WebGPURenderer) {
  const { backend } = renderer as unknown as Insides, { gl } = backend;
  return [...needed].some((shader) => {
    const { error, programGPU } = backend.get(shader);
    return error || (gl && programGPU && gl.getProgramParameter(programGPU, gl.LINK_STATUS) === false);
  });
}

/**
 * Whether the browser has all of WebGPU here. To an older graphics chip some browsers give a reduced form, which three
 * accepts. The campus stays black on that, without a word, so it needs WebGL 2.
 */
export async function wholeWebGPU() {
  try {
    return !!(await navigator.gpu?.requestAdapter({ powerPreference: "high-performance" }));
  } catch {
    return false;
  }
}

/**
 * Whether the game can be played while shaders are being built. Chrome and its relatives build them beside the picture, and
 * so does Safari since 27.3. Older ones need workers for that. WebGL 2 finishes a shader only when it is drawn with, and
 * Firefox builds them in the line that also draws, in workers as well, so both count as slow. Ask as soon as the renderer
 * is ready, because workers must know every shader from the first.
 */
export async function buildsBeside(renderer: WebGPURenderer) {
  const [, chrome, major, minor] = /(Chrome)|Version\/(\d+)\.(\d+)\S* Safari/.exec(navigator.userAgent) ?? [];
  if (!("device" in renderer.backend) || !(chrome || major)) return false;
  return !!chrome || +major > 27 || (+major === 27 && +minor > 2) || buildInWorkers(renderer);
}

/**
 * Whether the processor draws in place of a graphics chip, because acceleration is switched off or missing. Windows and
 * Linux then still give the page WebGPU or WebGL 2, at a picture or two a second. Ask nothing of a browser that hides it.
 */
export function drawnByProcessor({ backend }: WebGPURenderer) {
  const { device, gl } = backend as unknown as { device?: GPUDevice; gl?: WebGL2RenderingContext };
  const { vendor, architecture, description } = device?.adapterInfo ?? {};
  const names = gl ? [gl.RENDERER, gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL].map((key) => key && gl.getParameter(key)) : [vendor, architecture, description];
  return /swiftshader|llvmpipe|softpipe|basic render|\bwarp\b/i.test(names.join(" "));
}

/** Waits until the graphics chip has finished everything that was sent to it so far. With WebGL 2 the page has to ask again and again. */
export async function chipDone({ backend }: WebGPURenderer) {
  const { device, gl } = backend as unknown as { device?: GPUDevice; gl?: WebGL2RenderingContext };
  if (!gl) return device?.queue.onSubmittedWorkDone();
  const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!mark) return;
  gl.flush();
  while (gl.clientWaitSync(mark, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((next) => setTimeout(next));
  gl.deleteSync(mark);
}

/**
 * From now on, start building a shader only when fewer than `atOnce` are being built. Each keeps a core of the computer
 * busy for up to a second, and the game needs some for itself. Those in `first` were asked for before and count too. What
 * a draw asks for goes ahead of what is only built in advance. Calls `built` after each.
 */
export function buildInTurns(renderer: WebGPURenderer, first: Promise<void>[], atOnce = Math.max(1, (navigator.hardwareConcurrency >> 1) - 1), built?: () => void) {
  const { backend } = renderer as unknown as Insides, { device } = renderer.backend as unknown as { device: GPUDevice };
  const build = device.createRenderPipelineAsync, { createRenderPipeline } = backend;
  /** The shader that three asks for, as `drawAhead()` knows it. */
  let asked: object | undefined;
  backend.createRenderPipeline = (object, building) => {
    asked = object.pipeline;
    createRenderPipeline.call(backend, object, building);
    asked = undefined;
  };
  let busy = first.length;
  const done = () => {
    built?.();
    busy--;
    if (busy >= atOnce || !waiting.size) return;
    const all = [...waiting], [shader, { go }] = all.find(([, { seen }]) => seen) ?? all[0];
    waiting.delete(shader);
    busy++;
    go();
  };
  for (const shader of first) void shader.then(done);
  device.createRenderPipelineAsync = async (plan) => {
    // Three clears its plan as soon as this returns, and uses it again.
    const own = { ...plan, multisample: { ...plan.multisample } };
    if (busy < atOnce) busy++;
    else await new Promise<void>((go) => waiting.set(asked ?? own, { go, seen: drawing }));
    try {
      return await build.call(device, own);
    } finally {
      done();
    }
  };
}

/**
 * Build every shader that is still missing, near or far, without drawing anything. Otherwise each one is only asked for
 * when a player first sees something that needs it, and that thing comes into view late.
 *
 * The haze, lights, sky and instance colors must exist by now, because they choose the shaders. The reflections share the
 * layout of the main picture, so one pipeline for each material serves them all.
 */
export async function linkPrograms(
  renderer: WebGPURenderer,
  scene: Scene,
  main: { compileAsync(renderer: WebGPURenderer): Promise<void> },
  progress?: (event: ProgressEvent) => void,
  /** Only what belongs to this, which joined the scene later. */
  late?: Object3D,
) {
  const restore = showAll(late ?? scene);
  // Three's scene pass has no place for a progress callback or for a part of the scene, so add them to the call it makes.
  renderer.compileAsync = (all, camera) => WebGPURenderer.prototype.compileAsync.call(renderer, (late as Scene) ?? all, camera, late ? scene : null, progress);
  // The renderer collects the objects before its first wait, so they can be put back at once.
  const built = main.compileAsync(renderer);
  delete (renderer as Partial<WebGPURenderer>).compileAsync;
  restore();
  await built;
}

/** Show the whole campus, or a part of it, at once. Call the result to put everything back. */
export function showAll(scene: Object3D) {
  const before: [Object3D, boolean, boolean][] = [];
  scene.traverse((object) => {
    before.push([object, object.visible, object.frustumCulled]);
    object.visible = true;
    object.frustumCulled = false;
  });
  return () => {
    for (const [object, visible, culled] of before) {
      object.visible = visible;
      object.frustumCulled = culled;
    }
  };
}
