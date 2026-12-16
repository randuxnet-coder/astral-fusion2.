import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const demoPath = resolve(root, "astral-graphics/main-karttapohja-demo.mjs");
const bundlePath = resolve(root, "experiments/astral-graphics-chase01/dist/karttapohja-demo.mjs");

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

// Poista mount-metodin runko (aaltosulkeet tasapainossa) lähteestä.
function withoutMountBody(source) {
  const start = source.indexOf("mount({ scene: mountScene, babylon }) {");
  assert.ok(start !== -1, "mount-metodia ei löytynyt demosta");
  // Rungon avaava sulje on vasta parametrilistan `})` jälkeen
  // (allekirjoituksen `{` on destrukturointia, ei rungon alku).
  const sigEnd = source.indexOf("})", start);
  let depth = 0;
  let i = source.indexOf("{", sigEnd);
  for (; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(0, start) + source.slice(i + 1);
    }
  }
  throw new Error("mount-metodin loppusuljetta ei löytynyt");
}

test("karttapohja-demo: pieni `babylon` on käytössä vain mountin sisällä", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  const outsideMount = withoutMountBody(source);
  // Mountin ulkopuolella ainoa sallittu `babylon` on ominaisuusavain
  // createAstralGraphicsCore-kutsussa (`babylon: Babylon`).
  for (const match of outsideMount.matchAll(/\bbabylon\b/g)) {
    const rest = outsideMount.slice(match.index + match[0].length);
    assert.match(rest, /^\s*:/, "vapaa `babylon`-tunniste mountin ulkopuolella (kierros 4: 'babylon is not defined')");
  }
  // Mountin sisällä parametria käytetään yhä (poistotarkistus).
  assert.match(source, /mount\(\{ scene: mountScene, babylon \}\)/);
  assert.match(source, /new babylon\.Mesh\(/);
});

test("karttapohja-demo: bucketMaterial käyttää tuotua Babylon-nimiavaruutta", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  const start = source.indexOf("function bucketMaterial(");
  assert.ok(start !== -1, "bucketMaterial-funktiota ei löytynyt");
  const body = source.slice(start, source.indexOf("const adapter = {", start));
  assert.match(body, /new Babylon\.StandardMaterial\(/);
  assert.match(body, /new Babylon\.Color3\(/);
  assert.doesNotMatch(body, /\bbabylon\./, "bucketMaterial viittaa pieneen `babylon`-tunnisteeseen, jota ei ole sen näkyvyysalueella");
});

test("karttapohja-demo: rakennetussa bundlessa ei ole vapaita `babylon.`-viitteitä", () => {
  const build = spawnSync(process.execPath, ["astral-graphics/build-karttapohja-demo.mjs"], {
    cwd: root, encoding: "utf8",
  });
  assert.equal(build.status, 0, `karttapohja-bundle build epäonnistui: ${build.stderr || build.stdout}`);
  assert.ok(existsSync(bundlePath), "karttapohja-demo.mjs-bundle puuttuu buildin jälkeen");
  const bundle = readFileSync(bundlePath, "utf8");
  // Vapaa `babylon`-tunniste bundlessa kaataa käynnistyksen selaimessa
  // (kierros 4: "babylon is not defined"); Babylonin oma koodi ei
  // käytä näitä nimiä vapaana tunnisteena.
  for (const name of ["StandardMaterial", "Color3", "Mesh", "VertexData", "DynamicTexture"]) {
    assert.doesNotMatch(bundle, new RegExp(`\\bbabylon\\.${name}\\b`), `bundle sisältää vapaan viitteen babylon.${name}`);
  }
  assert.match(bundle, /StandardMaterial/, "bundle ei sisällä Babylonin StandardMaterial-koodia lainkaan");
});
