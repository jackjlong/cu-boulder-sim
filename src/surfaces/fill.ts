import { cubeTexture, float, Fn, select, texture, uniform, uv, vec2, vec3, vec4 } from "three/tsl";
import { CubeTexture, HalfFloatType, LinearMipmapLinearFilter, MeshBasicNodeMaterial, Node, QuadMesh, RenderTarget, type NodeBuilder, type Texture, type TextureNode, type WebGPURenderer } from "three/webgpu";
import { onSquare, type F, type V2, type V3 } from "./frame.ts";

// Three blurs the sky into every roughness and leaves it on the six sides of a cube. Every surface reads it, and a shader that
// reads a cube takes Safari a fifth of a second longer to build. So the cube is copied to one flat picture.

/** Side of the picture in pixels, about as fine as three's cube, and its levels, from a mirror to fully rough. */
const SIDE = 640;
const LEVELS = 6;
/** Room around the map for what lies past its edges: half a pixel of the smallest level, so that every level blends over them. */
const EDGE = 0.5 / (SIDE >> (LEVELS - 1));

/** Light from the whole sky at once: sharp for gloss, and even for a matt surface. */
class SkyNode extends Node {
  map: TextureNode<"vec4">;
  constructor(map: TextureNode<"vec4">) {
    super("vec3");
    this.map = map;
  }
  setup(builder: NodeBuilder) {
    const { getUV, getTextureLevel } = (builder as unknown as { context: { getUV(node: Node, builder: NodeBuilder): V3; getTextureLevel(node: Node): F } }).context;
    const rough = getTextureLevel(this).clamp();
    // Three's own rule for the level that holds a roughness.
    const level = rough.mul(float(2).sub(rough)).mul(LEVELS - 1);
    return this.map.sample(onSquare(getUV(this, builder)).mul(1 - 2 * EDGE).add(EDGE)).level(level).rgb;
  }
}

export function createSkyFill(renderer: WebGPURenderer) {
  const target = new RenderTarget(SIDE, SIDE, { type: HalfFloatType, minFilter: LinearMipmapLinearFilter, depthBuffer: false });
  for (let level = 0; level < LEVELS; level++) target.texture.mipmaps!.push({ width: SIDE >> level, height: SIDE >> level } as never);
  const cube = cubeTexture(new CubeTexture());
  const level = uniform(0);
  const copy = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, fog: false });
  copy.fragmentNode = Fn(() => {
    const p = uv().sub(0.5).div(0.5 - EDGE).toVar() as V2;
    // Past an edge the map goes on from the same edge, turned about its middle.
    p.assign(select(p.x.abs().greaterThan(1), vec2(p.x.sign().mul(2).sub(p.x), p.y.negate()), p));
    p.assign(select(p.y.abs().greaterThan(1), vec2(p.x.negate(), p.y.sign().mul(2).sub(p.y)), p));
    const up = float(1).sub(p.x.abs()).sub(p.y.abs()).toVar();
    const side = select(up.lessThan(0), p.yx.abs().oneMinus().mul(p.sign()), p);
    return vec4(cube.sample(vec3(side.x, up, side.y).normalize()).level(level).rgb, 1);
  })();
  const quad = new QuadMesh(copy);
  return {
    node: new SkyNode(texture(target.texture)) as unknown as V3,
    /** Take over a sky that three has just blurred. */
    draw(blurred: Texture) {
      cube.value = blurred as CubeTexture;
      const before = renderer.getRenderTarget();
      for (let i = 0; i < LEVELS; i++) {
        level.value = i;
        renderer.setRenderTarget(target, 0, i);
        quad.render(renderer);
      }
      renderer.setRenderTarget(before);
    },
  };
}
