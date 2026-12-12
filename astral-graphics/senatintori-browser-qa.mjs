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
  });
  const pageErrors = [];
  const consoleErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  const url = new URL("/experiments/astral-senatintori-world01/", baseUrl);
  url.searchParams.set("diagnostics", "1");
  if (backend) url.searchParams.set("backend", backend);

  await page.goto(url.toString(), { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => {
    if (typeof window.AstralSenaatintoriWorldDiag !== "function") return false;
    const diagnostics = window.AstralSenaatintoriWorldDiag();
    return diagnostics?.world?.renderedTriangles > 0 && diagnostics?.world?.batchCount > 0;
  }, null, { timeout: 60000 });

  const diagnostics = await page.evaluate(() => window.AstralSenaatintoriWorldDiag());
  assert.ok(["webgpu", "webgl2"].includes(String(diagnostics.backend).toLowerCase()), `Unexpected backend: ${diagnostics.backend}`);
  if (backend === "webgl2") assert.equal(String(diagnostics.backend).toLowerCase(), "webgl2");
  assert.ok(diagnostics.world.loadedParts > 0, "No map parts were mounted.");
  assert.ok(diagnostics.world.renderedTriangles > 0, "No map triangles were rendered.");
  assert.ok(diagnostics.world.batchCount > 0, "No static render batches were created.");
  assert.equal(diagnostics.world.skyDome, true, "Sky dome is missing.");
  assert.ok(diagnostics.world.pointLights >= 0);
  assert.equal((await page.locator("#error").textContent()).trim(), "", "Viewer displayed a startup error.");
  await page.waitForTimeout(2500);
  await page.screenshot({ path: screenshot, fullPage: false });

  const image = await stat(screenshot);
  assert.ok(image.size > 12000, `Screenshot appears blank or too small: ${image.size} bytes`);
  assert.deepEqual(pageErrors, [], `Browser page errors: ${pageErrors.join(" | ")}`);
  assert.deepEqual(consoleErrors, [], `Browser console errors: ${consoleErrors.join(" | ")}`);

  await page.close();
  return {
    backend: diagnostics.backend,
    loadedParts: diagnostics.world.loadedParts,
    loadedChunks: diagnostics.world.loadedChunkCount,
    batches: diagnostics.world.batchCount,
    triangles: diagnostics.world.renderedTriangles,
    screenshot,
    screenshotBytes: image.size,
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
