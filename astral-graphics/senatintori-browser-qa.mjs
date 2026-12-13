import assert from "node:assert/strict";
import { mkdir, stat } from "node:fs/promises";
import { chromium } from "playwright";

const baseUrl = process.env.QA_BASE_URL || "http://127.0.0.1:8000";
const outputDir = "artifacts";
await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--enable-unsafe-webgpu",
  ],
});

async function verifyWorld({ backend, lighting, screenshot }) {
  const page = await browser.newPage({
    viewport: { width: 393, height: 852 },
    // DPR 1 keeps SwiftShader's software-rendered pixel load tractable;
    // physical-device pixel density remains a separate Android acceptance gate.
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    userAgent: "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36",
  });
  const pageErrors = [];
  const consoleErrors = [];
  const requestFailures = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("requestfailed", request => requestFailures.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on("console", message => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  const url = new URL("/experiments/astral-senatintori-world01/", baseUrl);
  url.searchParams.set("diagnostics", "1");
  if (backend) url.searchParams.set("backend", backend);
  url.searchParams.set("lighting", lighting);
  if (process.env.QA_MIN_Z) url.searchParams.set("minz", process.env.QA_MIN_Z);
  // No quality parameter: the viewer must default to full quality on every device.

  const response = await page.goto(url.toString(), { waitUntil: "domcontentloaded" });
  try {
    await page.waitForFunction(
      () => typeof window.AstralSenaatintoriWorldDiag === "function",
      null,
      { timeout: 30000 },
    );
  } catch (error) {
    const debug = await page.evaluate(() => ({
      title: document.title,
      body: document.body?.innerText?.slice(0, 2500) || "",
      startupError: document.querySelector("#error")?.textContent || "",
      status: document.querySelector("#world-status")?.textContent || "",
      hasCanvas: !!document.querySelector("#renderCanvas"),
      canvasSize: (() => { const c = document.querySelector("#renderCanvas"); return c ? [c.width, c.height] : null; })(),
      diagnosticsType: typeof window.AstralSenaatintoriWorldDiag,
    })).catch(e => ({ evaluateError: e.message }));
    await page.screenshot({ path: screenshot, fullPage: false }).catch(() => {});
    console.error("SENAATINTORI BROWSER STARTUP DEBUG", JSON.stringify({
      url: url.toString(),
      httpStatus: response?.status(),
      debug,
      pageErrors,
      consoleErrors,
      requestFailures,
    }));
    throw error;
  }

  const pixelProbe = await page.evaluate(() => {
    try { return window.AstralSenaatintoriPixelProbe?.() || null; }
    catch (error) { return { probeError: error.message }; }
  });
  assert.ok(pixelProbe, "Facade pixel probe was not exposed in diagnostic mode.");
  assert.equal(pixelProbe.canvas.status, "pass", "Canvas source pixel order and upper-left triangle marker must be correct.");
  assert.equal(pixelProbe.canvas.orientationMarker.pointsUp, true,
    "Canvas orientation marker must be an upward-pointing triangle in the upper-left corner.");
  assert.equal(pixelProbe.babylonDynamicTexture.status, "pass",
    "Babylon DynamicTexture GPU upload orientation failed: " + JSON.stringify(pixelProbe.babylonDynamicTexture));
  assert.equal(pixelProbe.babylonDynamicTexture.orientationMarker?.pointsUp, true,
    "Babylon GPU readback must preserve the upward-pointing triangle in the upper-left corner: " + JSON.stringify(pixelProbe.babylonDynamicTexture));
  assert.equal(pixelProbe.renderedSurface.status, "pass",
    "Rendered plane UV/raster orientation must match the source texture: " + JSON.stringify(pixelProbe.renderedSurface));
  assert.equal(pixelProbe.renderedSurface.orientationMarker?.pointsUp, true,
    "Rendered surface must preserve the upward marker in the source upper-left corner.");
  console.log("SENAATINTORI FACADE PIXEL PROBE", JSON.stringify(pixelProbe));

  await page.waitForFunction(
    () => Number.isFinite(window.AstralSenaatintoriWorldDiag()?.startup?.firstFrameMs),
    null,
    { timeout: 30000 },
  );
  const diagnostics = await page.evaluate(() => {
    try { return window.AstralSenaatintoriWorldDiag(); }
    catch (error) { return { diagnosticsError: error.message }; }
  });
  assert.ok(Number.isFinite(diagnostics.startup?.readyMs) && diagnostics.startup.readyMs > 0,
    "Viewer-ready startup time must be measured.");
  assert.ok(Number.isFinite(diagnostics.startup?.firstFrameMs) &&
    diagnostics.startup.firstFrameMs >= diagnostics.startup.readyMs,
    "First-frame startup time must follow viewer readiness.");
  assert.ok(diagnostics?.world?.renderedTriangles > 0, `No rendered triangles: ${JSON.stringify(diagnostics)}`);
  assert.equal(diagnostics?.lighting?.mode, lighting, "Requested lighting test mode must be active.");
  assert.equal(diagnostics?.quality, "high", "Lighting A/B must use the fixed high-quality texture/render profile.");
  const expectedMinZ = Number(process.env.QA_MIN_Z || 0.1);
  assert.equal(diagnostics?.camera?.minZ, expectedMinZ, "Requested near-plane diagnostic value must reach the free camera.");
  assert.equal(diagnostics?.hardwareScalingLevel, 1,
    "At the DPR-1 software-emulation baseline, the city viewer must keep native viewport resolution.");
  assert.equal(typeof diagnostics?.lighting?.shadowsEnabled, "boolean", "Shadow state must be reported.");
  if (lighting === "off") {
    assert.equal(diagnostics.lighting.shadowsEnabled, false, "Lighting-off run must disable shadows.");
    assert.ok(diagnostics.lighting.sceneLights.length > 0, "Lighting-off run must report the scene light inventory.");
    assert.ok(diagnostics.lighting.sceneLights.every(light => light.enabled === false),
      "Every direct scene light must be disabled in the lighting-off run.");
  } else {
    assert.equal(diagnostics.lighting.shadowsEnabled, true, "Lighting-on high-quality run must keep shadows enabled.");
    assert.equal(diagnostics.lighting.shadowMapRefreshRate, 0,
      "Babylon's render-once refresh mode is 0; the static city shadow map must not repeat unchanged GPU work every frame.");
    assert.ok(diagnostics.lighting.sceneLights.length > 0, "Integrated full-world test must contain scene lights.");
    assert.ok(diagnostics.lighting.sceneLights.every(light => light.enabled === true),
      "Every direct scene light must be enabled in the integrated run.");
  }
  assert.equal(typeof diagnostics?.gpuTimerQuery?.available, "boolean", "GPU timer-query support must be explicitly reported.");
  assert.equal(diagnostics?.gpuTimerQuery?.measurementEnabled, true, "GPU timing instrumentation must be enabled only in diagnostic mode.");
  if (!diagnostics.gpuTimerQuery.available) {
    assert.equal(diagnostics.gpuTimerQuery.frameTimeMs, null, "Unsupported GPU timing must be reported as null, not as a fabricated zero.");
  }
  assert.equal(diagnostics?.camera?.type, "UniversalCamera", "The map viewer must use a true free-flight camera.");
  assert.equal(diagnostics?.camera?.checkCollisions, false, "The free inspection camera must never collide with map geometry.");
  assert.equal(diagnostics?.camera?.applyGravity, false, "The inspection camera must not be pulled back to the ground.");
  assert.equal(diagnostics?.camera?.maxZ, 0, "The free camera must not have a far-distance clipping limit.");
  assert.ok(diagnostics?.world?.batchCount > 0, `No render batches: ${JSON.stringify(diagnostics)}`);
  assert.ok(["webgpu", "webgl2"].includes(String(diagnostics.backend).toLowerCase()), `Unexpected backend: ${diagnostics.backend}`);
  if (backend === "webgl2" || !backend) assert.equal(String(diagnostics.backend).toLowerCase(), "webgl2", "Mobile should use the validated WebGL2 route by default.");
  assert.equal(diagnostics.world.loadedParts, diagnostics.world.map.parts,
    `The full map must stay mounted: ${diagnostics.world.loadedParts}/${diagnostics.world.map.parts} parts`);
  assert.equal(diagnostics.world.loadedChunkCount, diagnostics.world.map.chunks,
    `Every map chunk must stay mounted: ${diagnostics.world.loadedChunkCount}/${diagnostics.world.map.chunks} chunks`);
  assert.ok(diagnostics.world.loadedChunks.every(chunk => chunk.state === "full"),
    "Every mounted map chunk must remain at full detail.");
  assert.ok(diagnostics.world.renderedTriangles > 0, "No map triangles were rendered.");
  assert.ok(diagnostics.world.vertexCount > 0, "No rendered vertices were reported.");
  assert.ok(diagnostics.world.vertexCount < diagnostics.world.renderedTriangles * 3,
    "Static batch vertices were not reused where position, normal and UV are identical.");
  assert.equal(diagnostics.world.batchDetails.length, diagnostics.world.batchCount,
    "Every render batch must expose its own geometry counts.");
  assert.equal(diagnostics.world.batchDetails.reduce((sum, batch) => sum + batch.vertexCount, 0),
    diagnostics.world.vertexCount, "Per-batch vertex counts must reconcile with the world total.");
  assert.equal(diagnostics.world.batchDetails.reduce((sum, batch) => sum + batch.indexCount, 0),
    diagnostics.world.renderedTriangles * 3, "Per-batch index counts must reconcile with all rendered triangles.");
  assert.equal(diagnostics.world.batchDetails.reduce((sum, batch) => sum + batch.triangleCount, 0),
    diagnostics.world.renderedTriangles, "Per-batch triangle counts must reconcile with the world total.");
  assert.ok(diagnostics.world.batchDetails.every(batch => batch.vertexCount > 0 && batch.indexCount > 0),
    "Every render batch must contain actual geometry.");
  assert.ok(diagnostics.world.batchCount > 0, "No static render batches were created.");
  assert.equal(diagnostics.world.skyDome, true, "Sky dome is missing.");
  assert.ok(diagnostics.world.materials.textures >= 33, "Sky and city surface textures are incomplete.");
  assert.ok(diagnostics.world.materials.textures <= 60,
    `Texture-count budget exceeded: ${diagnostics.world.materials.textures}`);
  assert.ok(diagnostics.world.materials.materials <= 120,
    `Material-count budget exceeded: ${diagnostics.world.materials.materials}`);
  assert.equal(diagnostics.world.materials.frozenMaterials, diagnostics.world.materials.materials,
    "Every immutable city material must be frozen after setup.");
  assert.ok(diagnostics.world.materials.textureBytesEstimate <= 64 * 1024 * 1024,
    `Texture-memory budget exceeded: ${diagnostics.world.materials.textureBytesEstimate} bytes`);
  assert.ok(diagnostics.world.batchCount <= 200,
    `Render-batch budget exceeded: ${diagnostics.world.batchCount}`);
  assert.ok(diagnostics.world.pointLights >= 0);
  assert.equal((await page.locator("#error").textContent()).trim(), "", "Viewer displayed a startup error.");
  await page.waitForFunction(
    () => (window.AstralSenaatintoriWorldDiag()?.framePerformance?.sampleCount || 0) >= 60,
    null,
    { timeout: 45000 },
  );
  const measuredDiagnostics = await page.evaluate(() => window.AstralSenaatintoriWorldDiag());
  if (!process.env.QA_MIN_Z) assert.equal(measuredDiagnostics.camera.minZ, 0.1, "The tested near-plane default must be 0.1.");
  assert.match(await page.locator("#world-status").innerText(), /CPU-render/, "Diagnostic status must expose CPU render timing.");
  if (measuredDiagnostics.gpuTimerQuery.available) {
    assert.ok(Number.isFinite(measuredDiagnostics.gpuTimerQuery.frameTimeMs?.lastSecondAverage),
      "Supported GPU timer query must return a numeric asynchronous frame-time sample.");
  } else {
    assert.equal(measuredDiagnostics.gpuTimerQuery.frameTimeMs, null,
      "Unsupported GPU timer query must remain explicitly unavailable.");
  }
  assert.ok(
    measuredDiagnostics.framePerformance.frameIntervalMs.p95 >= measuredDiagnostics.framePerformance.frameIntervalMs.median,
    "Frame-time percentile ordering is invalid.",
  );
  console.log("SENAATINTORI WORLD BROWSER DIAGNOSTICS", JSON.stringify({
    backend: measuredDiagnostics.backend,
    camera: measuredDiagnostics.camera,
    world: measuredDiagnostics.world,
    framePerformance: measuredDiagnostics.framePerformance,
    gpuTimerQuery: measuredDiagnostics.gpuTimerQuery,
    lighting: measuredDiagnostics.lighting,
    status: await page.locator("#world-status").textContent(),
    canvas: await page.locator("#renderCanvas").evaluate(canvas => ({ width: canvas.width, height: canvas.height })),
  }));
  await page.screenshot({ path: screenshot, fullPage: false });

  const portrait = await page.evaluate(() => {
    const rect = document.querySelector("#renderCanvas").getBoundingClientRect();
    return { viewport: [innerWidth, innerHeight], canvas: [Math.round(rect.width), Math.round(rect.height)] };
  });
  assert.ok(Math.abs(portrait.canvas[0] - portrait.viewport[0]) <= 2, "Portrait canvas width mismatch: " + JSON.stringify(portrait));
  assert.ok(Math.abs(portrait.canvas[1] - portrait.viewport[1]) <= 2, "Portrait canvas height mismatch: " + JSON.stringify(portrait));
  await page.setViewportSize({ width: 852, height: 393 });
  await page.waitForTimeout(500);
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  const landscape = await page.evaluate(() => {
    const rect = document.querySelector("#renderCanvas").getBoundingClientRect();
    return { viewport: [innerWidth, innerHeight], canvas: [Math.round(rect.width), Math.round(rect.height)] };
  });
  assert.ok(Math.abs(landscape.canvas[0] - landscape.viewport[0]) <= 2, "Landscape canvas width mismatch: " + JSON.stringify(landscape));
  assert.ok(Math.abs(landscape.canvas[1] - landscape.viewport[1]) <= 2, "Landscape canvas height mismatch: " + JSON.stringify(landscape));
  assert.ok(await page.locator("#fullscreen-toggle").isVisible(), "Fullscreen control is not visible in landscape.");
  await page.screenshot({ path: screenshot.replace(".png", "-landscape.png"), fullPage: false });
  await page.setViewportSize({ width: 393, height: 852 });
  await page.waitForTimeout(500);
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  const returnedPortrait = await page.evaluate(() => {
    const rect = document.querySelector("#renderCanvas").getBoundingClientRect();
    return [Math.round(rect.width), Math.round(rect.height)];
  });
  assert.ok(Math.abs(returnedPortrait[0] - 393) <= 2 && Math.abs(returnedPortrait[1] - 852) <= 2, "Returning to portrait did not resize canvas: " + returnedPortrait);

  const image = await stat(screenshot);
  assert.ok(image.size > 12000, `Screenshot appears blank or too small: ${image.size} bytes`);

  const initialPosition = diagnostics.camera.position;
  const initialRotation = diagnostics.camera.rotation;
  const dragStart = await page.locator("#renderCanvas").boundingBox();
  assert.ok(dragStart, "Canvas must be available for camera movement.");
  await page.mouse.move(dragStart.x + dragStart.width * 0.45, dragStart.y + dragStart.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(dragStart.x + dragStart.width * 0.65, dragStart.y + dragStart.height * 0.55, { steps: 8 });
  await page.mouse.up();
  await page.waitForFunction(
    rotation => {
      const current = window.AstralSenaatintoriWorldDiag()?.camera?.rotation;
      return current && current.some((value, index) => Math.abs(value - rotation[index]) > 0.01);
    },
    initialRotation,
    { timeout: 10000 },
  );
  const afterDrag = await page.evaluate(() => window.AstralSenaatintoriWorldDiag()?.camera);
  assert.equal(afterDrag.checkCollisions, false, "Camera controls must remain collision-free after pointer movement.");
  const canvasBox = await page.locator("#renderCanvas").boundingBox();
  assert.ok(canvasBox && canvasBox.width > 0 && canvasBox.height > 0, "Canvas has no interactive area.");
  await page.mouse.move(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2);

  // Travel a long distance through and beyond the map, then reverse the same
  // movement. This checks camera freedom without relying on an orbit radius.
  for (let attempt = 0; attempt < 4; attempt++) {
    await page.mouse.wheel(0, -5000);
    await page.waitForTimeout(100);
  }
  await page.waitForFunction(
    start => {
      const position = window.AstralSenaatintoriWorldDiag()?.camera?.position;
      return position && Math.hypot(...position.map((value, index) => value - start[index])) > 1000;
    },
    afterDrag.position,
    { timeout: 15000 },
  );
  const travelled = await page.evaluate(() => window.AstralSenaatintoriWorldDiag());
  assert.equal(travelled.quality, "high", "Full quality must remain active during free-flight travel.");
  assert.equal(travelled.hardwareScalingLevel, diagnostics.hardwareScalingLevel,
    "Camera travel must not change the device-ratio render scale.");
  assert.equal(travelled.lighting.mode, "on", "Lighting must remain enabled during free-flight travel.");
  assert.equal(travelled.world.loadedParts, diagnostics.world.loadedParts,
    "Moving far outside the map must not hide or unload map geometry.");
  assert.equal(travelled.world.loadedChunkCount, diagnostics.world.loadedChunkCount,
    "Moving outside the map must keep every map chunk mounted.");
  assert.equal(travelled.world.refreshCount, diagnostics.world.refreshCount,
    "Camera movement must not rebuild or refresh static world batches.");

  for (let attempt = 0; attempt < 4; attempt++) {
    await page.mouse.wheel(0, 5000);
    await page.waitForTimeout(100);
  }
  await page.waitForFunction(
    start => {
      const position = window.AstralSenaatintoriWorldDiag()?.camera?.position;
      return position && Math.hypot(...position.map((value, index) => value - start[index])) < 2;
    },
    afterDrag.position,
    { timeout: 15000 },
  );
  await page.waitForTimeout(1200);
  const zoomed = await page.evaluate(() => window.AstralSenaatintoriWorldDiag());
  assert.equal(zoomed.quality, "high", "Full quality must remain active after camera travel.");
  assert.equal(zoomed.lighting.mode, "on", "Lighting must remain enabled after camera travel.");
  assert.equal(zoomed.world.loadedParts, diagnostics.world.loadedParts,
    "Free camera travel must preserve full map geometry.");
  assert.equal(zoomed.world.refreshCount, diagnostics.world.refreshCount,
    "Returning the camera must not rebuild or refresh static world batches.");
  const closeupScreenshot = screenshot.replace(".png", "-closeup.png");
  await page.screenshot({ path: closeupScreenshot, fullPage: false });
  const closeupImage = await stat(closeupScreenshot);
  assert.ok(closeupImage.size > 12000, `Free camera screenshot appears blank: ${closeupImage.size} bytes`);

  await page.locator("#reset-camera").click();
  await page.waitForFunction(
    start => {
      const position = window.AstralSenaatintoriWorldDiag()?.camera?.position;
      return position && Math.hypot(...position.map((value, index) => value - start[index])) < 1;
    },
    initialPosition,
    { timeout: 10000 },
  );
  await page.waitForTimeout(2500);
  const completed = await page.evaluate(() => ({
    diagnostics: window.AstralSenaatintoriWorldDiag(),
    memory: performance.memory ? {
      usedJSHeapSize: performance.memory.usedJSHeapSize,
      totalJSHeapSize: performance.memory.totalJSHeapSize,
      jsHeapSizeLimit: performance.memory.jsHeapSizeLimit,
    } : null,
  }));
  assert.equal(completed.diagnostics.quality, "high", "Integrated scenario ended below full quality.");
  assert.equal(completed.diagnostics.lighting.mode, "on", "Integrated scenario ended with lighting disabled.");
  assert.equal(completed.diagnostics.world.loadedParts, diagnostics.world.loadedParts,
    "The complete map must remain mounted at the end of the scenario.");
  assert.equal(completed.diagnostics.world.loadedChunkCount, diagnostics.world.loadedChunkCount,
    "Every full-detail chunk must remain mounted at the end of the scenario.");
  console.log("SENAATINTORI INTEGRATED SCENARIO METRICS", JSON.stringify({
    initial: diagnostics,
    afterTravel: travelled,
    afterReturn: zoomed,
    completed: completed.diagnostics,
    memory: completed.memory,
  }));
  assert.deepEqual(pageErrors, [], `Browser page errors: ${pageErrors.join(" | ")}`);
  assert.deepEqual(consoleErrors, [], `Browser console errors: ${consoleErrors.join(" | ")}`);
  assert.deepEqual(requestFailures, [], `Browser request failures: ${JSON.stringify(requestFailures)}`);

  await page.close();
  return {
    backend: diagnostics.backend,
    lighting,
    loadedParts: diagnostics.world.loadedParts,
    travelledParts: travelled.world.loadedParts,
    returnedParts: zoomed.world.loadedParts,
    loadedChunks: diagnostics.world.loadedChunkCount,
    batches: diagnostics.world.batchCount,
    triangles: diagnostics.world.renderedTriangles,
    screenshot,
    screenshotBytes: image.size,
    closeupScreenshot,
    closeupScreenshotBytes: closeupImage.size,
    portraitCanvas: portrait.canvas,
    landscapeCanvas: landscape.canvas,
    orientationReturn: returnedPortrait,
  };
}

try {
  // One integrated, production-like scenario: full quality, real scene lighting,
  // full map geometry, mobile viewport changes and unrestricted camera travel.
  const integrated = await verifyWorld({
    backend: "webgl2",
    lighting: "on",
    screenshot: `${outputDir}/senatintori-mobile-integrated-high.png`,
  });
  console.log("SENAATINTORI INTEGRATED FULL-WORLD QA PASS", JSON.stringify(integrated));
} finally {
  await browser.close();
}
