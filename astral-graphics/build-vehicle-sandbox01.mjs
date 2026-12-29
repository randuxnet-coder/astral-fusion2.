import { build } from "esbuild";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const root=process.cwd();
const outdir=resolve(root,"experiments/astral-graphics-chase01/dist");
await mkdir(outdir,{recursive:true});
const result=await build({
  entryPoints:[resolve(root,"astral-graphics/main-vehicle-sandbox01.mjs")],
  bundle:true,format:"esm",platform:"browser",target:["es2022"],
  minify:true,sourcemap:true,metafile:true,
  outfile:resolve(outdir,"vehicle-sandbox01.mjs"),logLevel:"info"
});
const external=Object.values(result.metafile.outputs).flatMap(x=>x.imports||[]).filter(x=>x.external);
if(external.length)throw new Error("Vehicle sandbox has external imports: "+external.map(x=>x.path).join(", "));
console.log("ASTRAL VEHICLE-ONLY SANDBOX BUNDLE PASS");
