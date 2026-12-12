import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const outdir = resolve(root, "experiments/astral-senatintori-world01/dist");
const entry = "astral-graphics/main-senatintori-world.mjs";
const output = resolve(outdir, "senatintori-world.mjs");
await mkdir(outdir, { recursive: true });

const result = await build({
  entryPoints: [resolve(root, entry)],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2022"],
  minify: true,
  sourcemap: true,
  metafile: true,
  outfile: output,
  logLevel: "info",
});

const externalImports = Object.values(result.metafile.outputs)
  .flatMap(item => item.imports || [])
  .filter(item => item.external);
if (externalImports.length) {
  throw new Error("Senaatintori world bundle contains external runtime imports: " +
    externalImports.map(item => item.path).join(", "));
}

const metadata = {
  entry,
  outputs: Object.keys(result.metafile.outputs),
  inputs: Object.keys(result.metafile.inputs),
  externalImports,
  outputBytes: Object.values(result.metafile.outputs).reduce((sum, item) => sum + item.bytes, 0),
  sourceMap: true,
};
await writeFile(resolve(outdir, "senatintori-world.meta.json"), JSON.stringify(metadata, null, 2) + "\n");
console.log(`SENAATINTORI WORLD BUNDLE PASS · ${metadata.outputBytes} bytes · external imports 0`);
