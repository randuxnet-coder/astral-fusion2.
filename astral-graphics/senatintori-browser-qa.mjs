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

async function verifyWorld({ backend, screenshot }) {
  const page = await browser.newPage({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 2,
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

  const diagnostics = await page.evaluate(() => {
    try { return window.AstralSenaatintoriWorldDiag(); }
    catch (error) { return { diagnosticsError: error.message }; }
  });
  assert.ok(diagnostics?.world?.renderedTriangles > 0, `No rendered triangles: ${JSON.stringify(diagnostics)}`);
  assert.ok(diagnostics?.world?.batchCount > 0, `No render batches: ${JSON.stringify(diagnostics)}`);
  assert.ok(["webgpu", "webgl2"].includes(String(diagnostics.backend).toLowerCase()), `Unexpected backend: ${diagnostics.backend}`);
  if (backend === "webgl2" || !backend) assert.equal(String(diagnostics.backend).toLowerCase(), "webgl2", "Mobile should use the validated WebGL2 route by default.");
  assert.ok(diagnostics.world.loadedParts > 0, "No map parts were mounted.");
  assert.ok(diagnostics.world.renderedTriangles > 0, "No map triangles were rendered.");
  assert.ok(diagnostics.world.batchCount > 0, "No static render batches were created.");
  assert.equal(diagnostics.world.skyDome, true, "Sky dome is missing.");
  assert.ok(diagnostics.world.materials.textures >= 33, "Sky and city surface textures are incomplete.");
  assert.ok(diagnostics.world.pointLights >= 0);
  assert.equal((await page.locator("#error").textContent()).trim(), "", "Viewer displayed a startup error.");
  await page.waitForTimeout(2500);
  console.log("SENAATINTORI WORLD BROWSER DIAGNOSTICS", JSON.stringify({
    backend: diagnostics.backend,
    camera: diagnostics.camera,
    world: diagnostics.world,
    status: await page.locator("#world-status").textContent(),
    canvas: await page.locator("#renderCanvas").evaluate(canvas => ({ width: canvas.width, height: canvas.height })),
  }));
  await page.screenshot({ path: screenshot, fullPage: false });

  const image = await stat(screenshot);
  assert.ok(image.size > 12000, `Screenshot appears blank or too small: ${image.size} bytes`);

  const initialRadius = diagnostics.camera.radius;
  await page.mouse.move(196, 426);
  await page.mouse.wheel(0, -900);
  await page.waitForFunction(
    radius => window.AstralSenaatintoriWorldDiag()?.camera?.radius < radius * 0.8,
    initialRadius,
    { timeout: 10000 },
  );
  await page.waitForTimeout(1200);
  const zoomed = await page.evaluate(() => window.AstralSenaatintoriWorldDiag());
  assert.ok(zoomed.world.loadedParts >= diagnostics.world.loadedParts,
    `Zooming closer did not restore LOD detail: ${diagnostics.world.loadedParts} -> ${zoomed.world.loadedParts}`);
  const closeupScreenshot = screenshot.replace(".png", "-closeup.png");
  await page.screenshot({ path: closeupScreenshot, fullPage: false });
  const closeupImage = await stat(closeupScreenshot);
  assert.ok(closeupImage.size > 12000, `Close-up screenshot appears blank: ${closeupImage.size} bytes`);

  await page.locator("#reset-camera").click();
  await page.waitForFunction(
    radius => Math.abs(window.AstralSenaatintoriWorldDiag()?.camera?.radius - radius) < 1,
    initialRadius,
    { timeout: 10000 },
  );
  assert.deepEqual(pageErrors, [], `Browser page errors: ${pageErrors.join(" | ")}`);
  assert.deepEqual(consoleErrors, [], `Browser console errors: ${consoleErrors.join(" | ")}`);
  assert.deepEqual(requestFailures, [], `Browser request failures: ${JSON.stringify(requestFailures)}`);

  await page.close();
  return {
    backend: diagnostics.backend,
    loadedParts: diagnostics.world.loadedParts,
    zoomedParts: zoomed.world.loadedParts,
    loadedChunks: diagnostics.world.loadedChunkCount,
    batches: diagnostics.world.batchCount,
    triangles: diagnostics.world.renderedTriangles,
    screenshot,
    screenshotBytes: image.size,
    closeupScreenshot,
    closeupScreenshotBytes: closeupImage.size,
  };
}

try {
  const webgl = await verifyWorld({
    backend: "webgl2",
    screenshot: `${outputDir}/senatintori-mobile-webgl2.png`,
  });
  console.log("SENAATINTORI MOBILE BROWSER QA PASS", JSON.stringify(webgl));

  const automatic = await verifyWorld({
    backend: null,
    screenshot: `${outputDir}/senatintori-mobile-auto.png`,
  });
  console.log("SENAATINTORI AUTO BACKEND QA PASS", JSON.stringify(automatic));
} finally {
  await browser.close();
}
