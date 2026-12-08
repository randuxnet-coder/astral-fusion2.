import assert from "node:assert/strict";
import fs from "node:fs";

const rootPackage = JSON.parse(fs.readFileSync("package.json", "utf8"));
const apiPackage = JSON.parse(fs.readFileSync("api/package.json", "utf8"));
const vercel = JSON.parse(fs.readFileSync("vercel.json", "utf8"));

const builds = Array.isArray(vercel.builds) ? vercel.builds : [];
const staticBuilders = builds.filter(
  entry => entry.src === "package.json" && entry.use === "@vercel/static-build"
);
const apiBuilders = builds.filter(
  entry => entry.src === "api/*.js" && entry.use === "@vercel/node"
);
const apiEntrypoints = fs.readdirSync("api").filter(name => name.endsWith(".js"));

assert.equal(staticBuilders.length, 1, "Expected exactly one root static builder");
assert.equal(apiBuilders.length, 1, "Expected exactly one API wildcard builder");
assert.ok(apiEntrypoints.length > 0, "Expected API function entrypoints");
assert.equal(apiPackage.type, "module", "API package must retain ESM mode");
assert.ok(
  !apiPackage.scripts?.["vercel-build"],
  "API package must not inherit the root build hook"
);
assert.ok(
  typeof rootPackage.scripts?.build === "string" &&
    rootPackage.scripts.build.includes("node build.mjs"),
  "Root package must retain the canonical BUILD01 runner in its build script"
);
assert.ok(
  !rootPackage.scripts?.["vercel-build"],
  "Root package must not expose the full project build as a Vercel Function hook"
);

console.log("VERCEL-BUILD-SCOPE01 PASS " + JSON.stringify({
  rootStaticBuilders: staticBuilders.length,
  apiBuilderPatterns: apiBuilders.length,
  apiFunctionEntrypoints: apiEntrypoints.length,
  apiBuildHookIsolated: true,
  rootUsesStaticBuildScript: true
}));
