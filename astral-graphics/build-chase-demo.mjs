import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const outdir = resolve(root, "experiments/astral-graphics-chase01/dist");
const result = await build({
  entryPoints: [resolve(root, "astral-graphics/main-chase-demo.mjs")],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  minify: true,
  sourcemap: true,
  metafile: true,
  outfile: resolve(outdir, "graphics-demo.mjs"),
  logLevel: "info",
});

const externalImports = Object.values(result.metafile.outputs)
  .flatMap((output) => output.imports || [])
  .filter((entry) => entry.external);
if (externalImports.length) {
  throw new Error(`Grafiikkademoon jäi ulkoisia runtime-importteja: ${externalImports.map((x) => x.path).join(", ")}`);
}
await mkdir(outdir, { recursive: true });
await writeFile(resolve(outdir, "graphics-demo.meta.json"), JSON.stringify({
  inputs: Object.keys(result.metafile.inputs),
  outputs: Object.keys(result.metafile.outputs),
  externalImports,
}, null, 2));
console.log("Astral Graphics Engine Chase demo bundled locally; external runtime imports: 0.");
