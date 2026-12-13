/**
 * Three-layer facade orientation probe.
 * This stage verifies Canvas source pixels and Babylon GPU upload.
 * A rendered wall sample remains pending until deterministic render-target readback exists.
 */
export function runSenaatintoriTexturePixelProbe(Babylon, engine, scene) {
  const size = 8;
  const source = document.createElement("canvas");
  source.width = size;
  source.height = size;
  const sourceContext = source.getContext("2d", { willReadFrequently: true });
  sourceContext.fillStyle = "#ff0000";
  sourceContext.fillRect(0, 0, size, size / 2);
  sourceContext.fillStyle = "#0000ff";
  sourceContext.fillRect(0, size / 2, size, size / 2);
  const readCanvasPixel = y => Array.from(sourceContext.getImageData(0, y, 1, 1).data);
  const canvasTop = readCanvasPixel(0);
  const canvasBottom = readCanvasPixel(size - 1);
  const canvasPass = canvasTop[0] > 240 && canvasTop[2] < 15 &&
    canvasBottom[2] > 240 && canvasBottom[0] < 15;

  const texture = new Babylon.DynamicTexture(
    "senatintori-pixel-probe",
    { width: size, height: size },
    scene,
    false,
    Babylon.Texture?.NEAREST_SAMPLINGMODE,
  );
  let framebuffer = null;
  let previousFramebuffer = null;
  let gpu = { status: "partial", reason: "GPU readback was not attempted." };
  try {
    const textureContext = texture.getContext();
    textureContext.clearRect(0, 0, size, size);
    textureContext.drawImage(source, 0, 0);
    texture.update(true);
    const gl = engine?._gl;
    const internal = texture.getInternalTexture?.() || texture._texture;
    const webGLTexture = internal?._hardwareTexture?.underlyingResource || internal?._webGLTexture;
    if (!gl || !webGLTexture) {
      gpu = { status: "partial", reason: "Active backend does not expose a WebGL texture for readback.", internalTextureKeys: internal ? Object.keys(internal).slice(0, 24) : [] };
    } else {
      previousFramebuffer = gl.getParameter(gl.FRAMEBUFFER_BINDING);
      framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, webGLTexture, 0);
      const framebufferStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      if (framebufferStatus !== gl.FRAMEBUFFER_COMPLETE) {
        gpu = { status: "partial", reason: "DynamicTexture framebuffer is incomplete.", framebufferStatus };
      } else {
        const pixels = new Uint8Array(size * size * 4);
        gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        const pixelAt = (x, y) => Array.from(pixels.slice((y * size + x) * 4, (y * size + x) * 4 + 4));
        const textureBottom = pixelAt(0, 0);
        const textureTop = pixelAt(0, size - 1);
        const pass = textureBottom[2] > 240 && textureBottom[0] < 15 &&
          textureTop[0] > 240 && textureTop[2] < 15;
        gpu = {
          status: pass ? "pass" : "fail",
          updateInvertY: true,
          readPixelsOrigin: "bottom-left",
          bottomRow: textureBottom,
          topRow: textureTop,
        };
      }
    }
  } catch (error) {
    gpu = { status: "partial", reason: error?.message || String(error) };
  } finally {
    if (previousFramebuffer !== null && engine?._gl) engine._gl.bindFramebuffer(engine._gl.FRAMEBUFFER, previousFramebuffer);
    if (framebuffer && engine?._gl) engine._gl.deleteFramebuffer(framebuffer);
    texture.dispose();
  }

  return Object.freeze({
    canvas: { status: canvasPass ? "pass" : "fail", topRow: canvasTop, bottomRow: canvasBottom },
    babylonDynamicTexture: gpu,
    renderedSurface: {
      status: "not-tested",
      reason: "Rendered wall/plane orientation is a separate third layer; texture upload readback does not prove it.",
    },
  });
}
