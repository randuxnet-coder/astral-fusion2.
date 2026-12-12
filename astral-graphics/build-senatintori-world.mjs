import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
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

const outputEntries = Object.entries(result.metafile.outputs);
const bundleEntry = outputEntries.find(([path]) => path.endsWith("senatintori-world.mjs"));
const mapEntry = outputEntries.find(([path]) => path.endsWith("senatintori-world.mjs.map"));
const bundleBytes = bundleEntry?.[1]?.bytes || 0;
const sourceMapBytes = mapEntry?.[1]?.bytes || 0;
const gzipBytes = gzipSync(await readFile(output)).length;
const metadata = {
  entry,
  outputs: Object.keys(result.metafile.outputs),
  inputs: Object.keys(result.metafile.inputs),
  externalImports,
  bundleBytes,
  gzipBytes,
  sourceMapBytes,
  sourceMap: true,
};
await writeFile(resolve(outdir, "senatintori-world.meta.json"), JSON.stringify(metadata, null, 2) + "\n");
console.log(`SENAATINTORI WORLD BUNDLE PASS · ${bundleBytes} bytes JS · ${gzipBytes} bytes gzip · ${sourceMapBytes} bytes map · external imports 0`);