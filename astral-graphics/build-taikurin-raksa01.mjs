import { build } from "esbuild";
import { resolve } from "node:path";
const root=process.cwd();
const outdir=resolve(root,"experiments/astral-graphics-chase01/dist");
const result=await build({
  entryPoints:[resolve(root,"astral-graphics/main-taikurin-raksa01.mjs")],
  bundle:true,format:"esm",platform:"browser",target:["es2022"],minify:true,sourcemap:true,metafile:true,
  outfile:resolve(outdir,"taikurin-raksa01.mjs"),logLevel:"info",
});
const external=Object.values(result.metafile.outputs).flatMap(x=>x.imports||[]).filter(x=>x.external);
if(external.length)throw new Error("Taikurin Raksa has external imports: "+external.map(x=>x.path).join(", "));
console.log("TAIKURIN RAKSA 01 BUNDLE PASS");
