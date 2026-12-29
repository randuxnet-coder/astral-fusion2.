import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const root=process.cwd();
const outdir=resolve(root,"experiments/astral-graphics-chase01/dist");
await mkdir(outdir,{recursive:true});
const result=await build({
  entryPoints:[resolve(root,"astral-graphics/main-vehicle-test01.mjs")],
  bundle:true,format:"esm",platform:"browser",target:["es2022"],
  minify:true,sourcemap:true,metafile:true,
  outfile:resolve(outdir,"vehicle-test01.mjs"),logLevel:"info",
});
const external=Object.values(result.metafile.outputs).flatMap(x=>x.imports||[]).filter(x=>x.external);
if(external.length)throw new Error("Vehicle test has external imports: "+external.map(x=>x.path).join(", "));
await writeFile(resolve(outdir,"vehicle-test01.meta.json"),JSON.stringify({
  entry:"astral-graphics/main-vehicle-test01.mjs",
  inputs:Object.keys(result.metafile.inputs),externalImports:external
},null,2));
console.log("ASTRAL VEHICLE TEST 01 BUNDLE PASS");
