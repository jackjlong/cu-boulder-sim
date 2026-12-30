import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

function credits() {
  const sources = ["THIRD_PARTY.md", "node_modules/three/LICENSE", "node_modules/three-mesh-bvh/LICENSE"];
  const notices = sources.map((file) => readFileSync(file, "utf8").trim()).join("\n\n");
  if (notices.includes("*/")) throw new Error("Unexpected comment terminator in asset credits");
  return "/*!\n" + notices + "\n*/";
}

/** Writes the revision into the page, so any copy of the game can say which version it is. */
function version(): Plugin {
  const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  let content = "unknown";
  try {
    content = git("rev-parse", "HEAD") + (git("status", "--porcelain") && " with local changes");
  } catch {
    // A downloaded copy without Git.
  }
  return { name: "version", apply: "build", transformIndexHtml: () => [{ tag: "meta", attrs: { name: "version", content }, injectTo: "head" }] };
}

/** Share cards need the full address of the page and its picture. It is `homepage` in package.json, which a release publishes to. */
const address: Plugin = {
  name: "address",
  transformIndexHtml: (html) => html.replaceAll("%homepage%", JSON.parse(readFileSync("package.json", "utf8")).homepage),
};

/** Names the campus pictures in the page, the largest first, so that they can arrive while the game is being built. */
const early: Plugin = {
  name: "early",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler(html, { bundle = {} }) {
      const pictures = Object.values(bundle).flatMap((file) =>
        file.type === "asset" && /\.(png|jpe?g|webp)$/.test(file.fileName) ? [[file.fileName, file.source.length] as const] : [],
      );
      return html.replace("[/* pictures */]", JSON.stringify(pictures.sort((a, b) => b[1] - a[1]).map(([name]) => "./" + name)));
    },
  },
};

export default defineConfig({
  plugins: [version(), address, early],
  base: "./",
  // One character past Latin-1 makes the browser keep the whole script at two bytes a character. Write those as escapes.
  esbuild: { charset: "ascii" },
  server: { host: "127.0.0.1", port: 5173 },
  build: {
    target: "es2022",
    // Both delivery formats use a single module. No preload runtime is needed.
    modulePreload: false,
    rollupOptions: { output: { banner: credits } },
  },
});
