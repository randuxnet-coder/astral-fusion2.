/**
 * Three-layer facade orientation probe.
 * A bright, upward-pointing triangular marker in the upper-left makes vertical
 * inversion immediately recognizable in Canvas and GPU readback.
 * A rendered wall sample remains a separate third layer.
 */
export function runSenaatintoriTexturePixelProbe(Babylon, engine, scene) {
  const size = 64;
  const source = document.createElement("canvas");
  source.width = size;
  source.height = size;
  const sourceContext = source.getContext("2d", { willReadFrequently: true });

  // Strong horizontal bands make top/bottom easy to identify.
  sourceContext.fillStyle = "#ff0000";
  sourceContext.fillRect(0, 0, size, size / 2);
  sourceContext.fillStyle = "#0000ff";
  sourceContext.fillRect(0, size / 2, size, size / 2);

  // Traffic-sign-like orientation marker: yellow triangle, point UP, upper-left.
  sourceContext.fillStyle = "#ffd400";
  sourceContext.beginPath();
  sourceContext.moveTo(16, 5);
  sourceContext.lineTo(4, 29);
  sourceContext.lineTo(28, 29);
  sourceContext.closePath();
  sourceContext.fill();

  const readCanvasPixel = (x, y) => Array.from(sourceContext.getImageData(x, y, 1, 1).data);
  const isYellow = pixel => pixel[0] > 240 && pixel[1] > 180 && pixel[2] < 30;
  const canvasTop = readCanvasPixel(40, 0);
  const canvasBottom = readCanvasPixel(40, size - 1);
  const canvasMarkerTip = readCanvasPixel(16, 9);
  const canvasMarkerBase = readCanvasPixel(16, 26);
  const canvasMirroredMarker = readCanvasPixel(16, size - 1 - 16);
  const canvasPass = canvasTop[0] > 240 && canvasTop[2] < 15 &&
    canvasBottom[2] > 240 && canvasBottom[0] < 15 &&
    isYellow(canvasMarkerTip) && isYellow(canvasMarkerBase) &&
    !isYellow(canvasMirroredMarker);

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
  let renderedSurface = { status: "partial", reason: "Rendered surface readback was not attempted." };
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
        const textureBottom = pixelAt(40, 0);
        const textureTop = pixelAt(40, size - 1);
        // WebGL readPixels uses a bottom-left origin; convert Canvas Y explicitly.
        const markerTip = pixelAt(16, size - 1 - 9);
        const markerBase = pixelAt(16, size - 1 - 26);
        const mirroredMarker = pixelAt(16, 16);
        const markerPass = isYellow(markerTip) && isYellow(markerBase) && !isYellow(mirroredMarker);
        const pass = textureBottom[2] > 240 && textureBottom[0] < 15 &&
          textureTop[0] > 240 && textureTop[2] < 15 && markerPass;
        gpu = {
          status: pass ? "pass" : "fail",
          updateInvertY: true,
          readPixelsOrigin: "bottom-left",
          bottomRow: textureBottom,
          topRow: textureTop,
          orientationMarker: {
            shape: "triangle",
            pointsUp: markerPass,
            expectedCanvasCorner: "top-left",
            tip: markerTip,
            base: markerBase,
            verticallyMirroredSample: mirroredMarker,
          },
        };
      }

      // Render an isolated, deterministic orthographic test surface. Do not
      // place it relative to the live inspection camera: the probe must not
      // inherit camera roll, fog, clipping, or scene framing from the map.
      if (!Babylon.UniversalCamera || !Babylon.Vector3 || !Babylon.RenderTargetTexture || !Babylon.MeshBuilder || !Babylon.StandardMaterial) {
        renderedSurface = { status: "partial", reason: "Render-target, camera, or WebGL readback is unavailable." };
      } else {
        let surface = null;
        let material = null;
        let renderTarget = null;
        let probeCamera = null;
        let previousActiveCamera = scene.activeCamera;
        const previousFogMode = scene.fogMode;
        const previousFogColor = scene.fogColor;
        let surfaceFramebuffer = null;
        let previousSurfaceFramebuffer = null;
        try {
          probeCamera = new Babylon.UniversalCamera(
            "senatintori-pixel-probe-camera",
            new Babylon.Vector3(0, 0, -5),
            scene,
          );
          probeCamera.setTarget(new Babylon.Vector3(0, 0, 0));
          probeCamera.mode = Babylon.Camera?.ORTHOGRAPHIC_CAMERA ?? 1;
          probeCamera.orthoLeft = -2;
          probeCamera.orthoRight = 2;
          probeCamera.orthoTop = 2;
          probeCamera.orthoBottom = -2;
          probeCamera.minZ = 0.01;
          probeCamera.maxZ = 10;
          scene.activeCamera = probeCamera;
          scene.fogMode = Babylon.Scene?.FOGMODE_NONE ?? 0;

          surface = Babylon.MeshBuilder.CreatePlane(
            "senatintori-pixel-probe-surface",
            { size: 4, sideOrientation: Babylon.Mesh.DOUBLESIDE },
            scene,
          );
          surface.position.set(0, 0, 0);
          surface.rotation.set(0, 0, 0);
          surface.isPickable = false;
          surface.checkCollisions = false;
          material = new Babylon.StandardMaterial("senatintori-pixel-probe-material", scene);
          material.disableLighting = true;
          material.backFaceCulling = false;
          material.diffuseColor = Babylon.Color3.Black();
          material.specularColor = Babylon.Color3.Black();
          material.emissiveTexture = texture;
          material.emissiveTexture.level = 1;
          surface.material = material;
          renderTarget = new Babylon.RenderTargetTexture(
            "senatintori-pixel-probe-render-target",
            { width: size, height: size },
            scene,
            false,
            true,
          );
          renderTarget.activeCamera = probeCamera;
          renderTarget.renderList = [surface];
          renderTarget.clearColor = new Babylon.Color4(0, 0, 0, 1);
          renderTarget.render(true);

          const targetInternal = renderTarget.getInternalTexture?.() || renderTarget._texture;
          const targetTexture = targetInternal?._hardwareTexture?.underlyingResource || targetInternal?._webGLTexture;
          if (!targetTexture) {
            renderedSurface = { status: "partial", reason: "Rendered target does not expose a WebGL texture." };
          } else {
            previousSurfaceFramebuffer = gl.getParameter(gl.FRAMEBUFFER_BINDING);
            surfaceFramebuffer = gl.createFramebuffer();
            gl.bindFramebuffer(gl.FRAMEBUFFER, surfaceFramebuffer);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, targetTexture, 0);
            const surfaceFramebufferStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
            if (surfaceFramebufferStatus !== gl.FRAMEBUFFER_COMPLETE) {
              renderedSurface = { status: "partial", reason: "Rendered-surface framebuffer is incomplete.", surfaceFramebufferStatus };
            } else {
              const pixels = new Uint8Array(size * size * 4);
              gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
              const pixelAt = (x, y) => Array.from(pixels.slice((y * size + x) * 4, (y * size + x) * 4 + 4));
              // Sample inside the plane, away from rasterization boundaries.
              const top = pixelAt(40, size - 5);
              const bottom = pixelAt(40, 4);
              const markerTip = pixelAt(16, size - 10);
              const markerBase = pixelAt(16, size - 27);
              const mirroredMarker = pixelAt(16, 16);
              const markerPass = isYellow(markerTip) && isYellow(markerBase) && !isYellow(mirroredMarker);
              const pass = top[0] > 240 && top[2] < 15 &&
                bottom[2] > 240 && bottom[0] < 15 && markerPass;
              renderedSurface = {
                status: pass ? "pass" : "fail",
                method: "isolated orthographic Babylon RenderTargetTexture + WebGL readPixels",
                topRow: top,
                bottomRow: bottom,
                orientationMarker: {
                  shape: "triangle",
                  pointsUp: markerPass,
                  expectedCanvasCorner: "top-left",
                  tip: markerTip,
                  base: markerBase,
                  verticallyMirroredSample: mirroredMarker,
                },
              };
            }
          }
        } catch (error) {
          renderedSurface = { status: "partial", reason: error?.message || String(error) };
        } finally {
          if (previousSurfaceFramebuffer !== null) gl.bindFramebuffer(gl.FRAMEBUFFER, previousSurfaceFramebuffer);
          if (surfaceFramebuffer) gl.deleteFramebuffer(surfaceFramebuffer);
          scene.activeCamera = previousActiveCamera;
          scene.fogMode = previousFogMode;
          scene.fogColor = previousFogColor;
          renderTarget?.dispose();
          material?.dispose();
          surface?.dispose();
          probeCamera?.dispose();
        }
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
    canvas: {
      status: canvasPass ? "pass" : "fail",
      topRow: canvasTop,
      bottomRow: canvasBottom,
      orientationMarker: {
        shape: "triangle",
        pointsUp: isYellow(canvasMarkerTip) && isYellow(canvasMarkerBase) && !isYellow(canvasMirroredMarker),
        expectedCanvasCorner: "top-left",
        tip: canvasMarkerTip,
        base: canvasMarkerBase,
        verticallyMirroredSample: canvasMirroredMarker,
      },
    },
    babylonDynamicTexture: gpu,
    renderedSurface,
  });
}
