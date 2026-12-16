import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const outdir = resolve(root, "experiments/astral-graphics-chase01/dist");
const item = {
  entry: "astral-graphics/main-karttapohja-demo.mjs",
  output: "karttapohja-demo.mjs",
  metadata: "karttapohja-demo.meta.json",
};
await mkdir(outdir, { recursive: true });
const result = await build({
  entryPoints: [resolve(root, item.entry)],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  minify: true,
  sourcemap: true,
  metafile: true,
  outfile: resolve(outdir, item.output),
  logLevel: "info",
});
const externalImports = Object.values(result.metafile.outputs)
  .flatMap((output) => output.imports || [])
  .filter((entry) => entry.external);
if (externalImports.length) {
  throw new Error(`${item.output} contains external runtime imports: ${externalImports.map((x) => x.path).join(", ")}`);
}
await writeFile(resolve(outdir, item.metadata), JSON.stringify({
  entry: item.entry,
  inputs: Object.keys(result.metafile.inputs),
  outputs: Object.keys(result.metafile.outputs),
  externalImports,
}, null, 2));
console.log(`ASTRAL KARTTAPOHJA BUNDLE PASS ${item.output}; external runtime imports: 0.`);
