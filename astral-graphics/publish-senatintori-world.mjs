import { copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const source = resolve(root, "experiments/astral-senatintori-world01");
const sourceDist = resolve(source, "dist");
const target = resolve(root, "dist/seikka-senatintori-world");
const bundle = resolve(sourceDist, "senatintori-world.mjs");
const sourceMap = resolve(sourceDist, "senatintori-world.mjs.map");
const metadata = resolve(sourceDist, "senatintori-world.meta.json");
const sourceHtml = resolve(source, "index.html");

for (const path of [bundle, sourceMap, metadata, sourceHtml]) {
  const info = await stat(path);
  if (!info.isFile() || info.size === 0) throw new Error(`Missing or empty preview asset: ${path}`);
}

await mkdir(target, { recursive: true });
const html = (await readFile(sourceHtml, "utf8"))
  .replace('src="./dist/senatintori-world.mjs"', 'src="./senatintori-world.mjs"');
if (!html.includes('src="./senatintori-world.mjs"')) {
  throw new Error("Preview HTML did not resolve the local world bundle path.");
}
await writeFile(resolve(target, "index.html"), html);
await copyFile(bundle, resolve(target, "senatintori-world.mjs"));
await copyFile(sourceMap, resolve(target, "senatintori-world.mjs.map"));
await copyFile(metadata, resolve(target, "senatintori-world.meta.json"));

const bundleBytes = (await stat(bundle)).size;
const gzipBytes = JSON.parse(await readFile(metadata, "utf8")).gzipBytes;
console.log(`SENAATINTORI PREVIEW PUBLISH PASS · /seikka-senatintori-world/ · ${bundleBytes} bytes JS · ${gzipBytes} bytes gzip`);
