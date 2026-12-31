import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dugTerrainShade } from "./sandboxTerrainShade.mjs";

const dir = dirname(fileURLToPath(import.meta.url));
const sandboxPath = resolve(dir, "main-vehicle-sandbox01.mjs");
const htmlPath = resolve(dir, "..", "experiments", "astral-graphics-chase01", "vehicle-sandbox01.html");
const sandboxSource = readFileSync(sandboxPath, "utf8");
const html = readFileSync(htmlPath, "utf8");

test("kaivuri: Kippaa maa -nappi on sivulla ja vähintään 44 px korkea", () => {
  // Manuaalinen kauhan kääntäminen oikealle ei tyhjentänyt kuormaa
  // selaintarkistuksessa (2026-12-31): kallistuksella kippaaminen
  // vaatii 0,34/0,30 rad kulman, jota kääntö ei saavuta. Napautettava
  // nappi kippaa kuorman kallistuskulmasta riippumatta.
  assert.match(html, /id="dumpSoilButton"/, "kippausnappi on sivulla");
  assert.match(html, /KIPPAÄ MAA/, "napin teksti on Kippaa maa");
  assert.match(html, /#dumpSoilButton\{[^}]*min-height:44px/, "nappi on vähintään 44 px korkea (mobiili)");
});

test("kaivuri: kippausnappi tyhjentää kuorman depositSoil-polulla kallistuksesta riippumatta", () => {
  // Napin käsittelijän on kutsuttava depositSoilia suoraan valitulle
  // asemalle; kallistuskulma (bucketDumpAngle) ei saa ehtoistaa sitä,
  // muuten nappi olisi yhtä sitkeä kuin kallistuksella kippaaminen.
  assert.match(sandboxSource, /document\.querySelector\("#dumpSoilButton"\)/, "nappi haetaan sivulta");
  const start = sandboxSource.indexOf('dumpSoilButton.addEventListener("click"');
  assert.ok(start >= 0, "napilla on click-käsittelijä");
  const end = sandboxSource.indexOf("\n  });", start);
  assert.ok(end > start, "käsittelijä loppuu odotetusti");
  const handler = sandboxSource.slice(start, end);
  assert.match(handler, /depositSoil\(selectedStation,tool\)/, "kippaus menee depositSoil-polun kautta valitulle asemalle");
  assert.doesNotMatch(handler, /bucketDumpAngle/, "kippaus ei riipu kallistuskulmasta");
  assert.match(handler, /soilLoads\[selectedStation\]/, "kippaus vaatii kuormaa");
});

test("kaivuri: kippausnappi on määritelty ennen ensimmäistä selectStation-kutsua (latausjärjestys)", () => {
  // Selaintarkistus 2026-12-31: esikatselun 3D ei latautunut lainkaan —
  // "Cannot access 'nr' before initialization". Syy: selectStation("rear")
  // latauksessa kutsuu refreshDumpButton():ia, mutta const dumpSoilButton
  // oli määritelty vasta kutsun jälkeen (TDZ), joten koko lataus kaatui
  // eikä sivu käynnistynyt. Napin on oltava määriteltynä ennen ensimmäistä
  // selectStation-kutsua, muuten sama vika toistuu.
  const buttonPos = sandboxSource.indexOf('const dumpSoilButton=document.querySelector("#dumpSoilButton")');
  assert.ok(buttonPos >= 0, "dumpSoilButton on määritelty lähteessä");
  // Puolipiste erottaa varsinaisen kutsun kommenteissa olevasta maininnasta.
  const firstSelectPos = sandboxSource.indexOf('selectStation("rear");');
  assert.ok(firstSelectPos >= 0, "selectStation(\"rear\") löytyy lähteestä");
  assert.ok(buttonPos < firstSelectPos, "dumpSoilButton määritellään ennen ensimmäistä selectStation(\"rear\")-kutsua");
});

test("kaivuri: kaivettu maa tummenee syvyyden mukaan", () => {
  // Tuore kaivettu maa on tummempaa ja kosteampaa. Tummuus on
  // suhteessa kaivusyvyyteen; koskematon ja nostettu maa pysyvät
  // alkuperäisen värisinä.
  assert.equal(dugTerrainShade(0), 1, "koskematon pinta ei tummennu");
  assert.equal(dugTerrainShade(0.5), 1, "nostettu maa (puskulevyn valli) ei tummennu");
  assert.ok(Math.abs(dugTerrainShade(-0.45) - 0.7) < 0.001, "puolen metrin kaivu on selvästi tummempi (0,7)");
  assert.equal(dugTerrainShade(-0.9), 0.4, "syvin kaivu on tummimmillaan (0,4)");
  assert.equal(dugTerrainShade(-3), 0.4, "tummuus rajautuu syvimmilläänkin 0,4:ään");
});

test("kaivuri: flushTerrain päivittää kaivettujen kärkien vertex-värit", () => {
  // Värien on päivityttävä samassa flushissa kuin sijainnit ja
  // normaalit, muuten tummuminen jäisi jälkeen kaivusta.
  assert.match(sandboxSource, /ground\.setVerticesData\("color",terrainColors,true\)/, "maalle luodaan väripuskuri");
  assert.match(sandboxSource, /ground\.useVertexColors=true/, "vertex-värit otetaan käyttöön");
  assert.match(sandboxSource, /terrainColors\.fill\(1\)/, "alkuväri on valkoinen eli materiaalin oma väri");
  assert.match(sandboxSource, /Float32Array\(terrainVertexCount\*4\)/, "väripuskuri on RGBA (4 lukua kärkeä kohden, kuten Babylon odottaa)");
  assert.match(sandboxSource, /const shade=dugTerrainShade\(terrainPositions\[i\+1\]\);/, "jokaisen kärjen väri lasketaan sen korkeudesta");
  assert.match(sandboxSource, /ground\.updateVerticesData\("color",terrainColors\)/, "värit työnnetään näytönohjaimelle flushissa");
});

test("kaivuri: kaivetun kärjen väri päivittyy maaston väripuskuriin (NullEngine)", async () => {
  // Todellinen Babylon-mekaniikka: väripuskuri on olemassa, se on
  // päivitettävä, ja materiaali lukee sen (useVertexColors + color-data
  // on juuri se ehto, jolla StandardMaterial ottaa vertex-värit käyttöön).
  const { NullEngine } = await import("@babylonjs/core/Engines/nullEngine.js");
  const { Scene } = await import("@babylonjs/core/scene.js");
  const { MeshBuilder } = await import("@babylonjs/core/Meshes/meshBuilder.js");
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const ground = MeshBuilder.CreateGround("test-platform", { width: 100, height: 100, subdivisions: 200, updatable: true }, scene);
  const positions = ground.getVerticesData("position");
  const vertexCount = positions.length / 3;
  const colors = new Float32Array(vertexCount * 4);
  colors.fill(1);
  ground.setVerticesData("color", colors, true);
  ground.useVertexColors = true;
  // Kaivetaan yksi kärki puoli metriä: sen on tummennuttava, muiden ei.
  const dugVertex = 201 * 100 + 100;
  const dugIndex = dugVertex * 3;
  positions[dugIndex + 1] = -0.45;
  for (let i = 0, j = 0; i < positions.length; i += 3, j += 4) {
    const shade = dugTerrainShade(positions[i + 1]);
    colors[j] = shade; colors[j + 1] = shade; colors[j + 2] = shade; colors[j + 3] = 1;
  }
  ground.updateVerticesData("color", colors);
  const readBack = ground.getVerticesData("color");
  assert.ok(readBack, "väripuskuri on luettavissa");
  assert.ok(Math.abs(readBack[dugVertex * 4] - 0.7) < 0.001, "kaivettu kärki on tummentunut (0,7)");
  assert.equal(readBack[0], 1, "koskematon kärki pysyy valkoisena");
  assert.equal(readBack[3], 1, "alfa pysyy ykkösenä");
  assert.equal(ground.isVerticesDataPresent("color"), true, "color-data on olemassa");
  assert.equal(ground.useVertexColors, true, "vertex-värit ovat käytössä");
  engine.dispose();
});
