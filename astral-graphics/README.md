# Astral Graphics Engine

Tämä kansio sisältää Astralin yhteisen 3D-moottorin ensimmäisen rajatun perustan.

- `BabylonRuntime.mjs`: ainoa Babylon.js-luokkien import-rajapinta.
- `EngineFactory.mjs`: WebGPU-ensin ja WebGL2-varareitti; WebGL1 ei kelpaa.
- `EngineFactory.test.mjs`: valinnan, fallbackin ja virhetilanteiden testit.

Chase-sceneä, render loopia, materiaaleja, valaistusta tai offline-WASM-resursseja ei ole vielä kytketty. Älä käytä tätä tuotannossa. Katso G0/G1-työmuistiosta hyväksymisrajat.
