// ASTRAL – Fotorealistinen lohikäärme: rasitustesti, VAIHE 2.
// Selaimen suorituskykymittaus (vaihe 3:n pohja).
// Ladataan selaimessa sivulla, jossa Astralin 3D-taulu on auki
// (tai perf-harness.html-sivulla, joka lataa tämän moduulin).
// EI aja mitään automaattisesti tuottaessaan tuloksia: kutsu
//   window.AstralDragonPerf.runAll()
// DevTools-konsolissa tai paina sivun "Mittaa"-nappia.
// Tulokset tulostuvat konsoliin ja sivun taulukkoon; kopioi ne raporttiin.
//
// Mittaa: FPS (rAF), muisti (performance.memory, Chrome), 3MF-parse-ajan
// fixtureille, WebGL-tuen ja laitetiedot. Ei muuta sivun tilaa.
const Perf = {
  env() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl');
    let renderer = null;
    try {
      const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
      renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null;
    } catch (_) { /* ei saatavilla */ }
    return {
      userAgent: navigator.userAgent,
      hardwareConcurrency: navigator.hardwareConcurrency || null,
      deviceMemoryGB: navigator.deviceMemory || null,
      webgl: !!gl,
      webglRenderer: renderer,
      screen: `${screen.width}x${screen.height}`,
      devicePixelRatio: window.devicePixelRatio || 1,
      memoryAPI: !!performance.memory,
    };
  },
  memory() {
    if (!performance.memory) return { supported: false };
    const m = performance.memory;
    return {
      supported: true,
      usedJSHeapSizeMB: Math.round(m.usedJSHeapSize / 1048576),
      totalJSHeapSizeMB: Math.round(m.totalJSHeapSize / 1048576),
      jsHeapSizeLimitMB: Math.round(m.jsHeapSizeLimit / 1048576),
    };
  },
  fps(seconds = 5) {
    return new Promise((resolve) => {
      const frames = [];
      let last = performance.now();
      let count = 0;
      const start = performance.now();
      const tick = (t) => {
        frames.push(t - last);
        last = t;
        count++;
        if (t - start < seconds * 1000) requestAnimationFrame(tick);
        else {
          frames.shift();
          const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
          resolve({
            seconds, frames: count,
            fps: Math.round((count / ((performance.now() - start) / 1000)) * 10) / 10,
            avgFrameMs: Math.round(avg * 100) / 100,
            maxFrameMs: Math.round(Math.max(...frames) * 100) / 100,
          });
        }
      };
      requestAnimationFrame(tick);
    });
  },
  async parse3mf(url) {
    if (!window.Astral3MFD12?.parseArchive) return { url, status: 'NOT TESTED', reason: 'Astral3MFD12.parseArchive puuttuu sivulta' };
    const t0 = performance.now();
    const buf = await (await fetch(url)).arrayBuffer();
    const fetchMs = Math.round((performance.now() - t0) * 10) / 10;
    const t1 = performance.now();
    try {
      const model = window.Astral3MFD12.parseArchive(new Uint8Array(buf));
      return { url, status: 'ok', fetchMs, parseMs: Math.round((performance.now() - t1) * 10) / 10, parts: model.parts.length, triangles: model.triangles, bytes: buf.byteLength };
    } catch (e) {
      return { url, status: 'error', fetchMs, parseMs: Math.round((performance.now() - t1) * 10) / 10, error: e.message };
    }
  },
  async runAll(fixtureUrls = []) {
    const out = { at: new Date().toISOString(), env: this.env(), memoryBefore: this.memory() };
    out.fpsIdle = await this.fps(5);
    out.memoryAfterFps = this.memory();
    out.parse = [];
    for (const url of fixtureUrls) out.parse.push(await this.parse3mf(url));
    out.memoryAfterParse = this.memory();
    console.log('ASTRAL DRAGON PERF:', JSON.stringify(out, null, 2));
    return out;
  },
};
window.AstralDragonPerf = Perf;
export default Perf;
