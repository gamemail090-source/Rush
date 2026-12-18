// Web build only (playtests and screenshots): load Skia's CanvasKit engine.
// canvaskit.wasm is copied next to index.html when the web build is made
// (see DEVLOG.md, 2026-12-17); if it isn't there, the web build draws LOW.
export async function loadSkiaWeb(): Promise<void> {
  try {
    const { LoadSkiaWeb } = require("@shopify/react-native-skia/lib/module/web");
    await Promise.race([
      LoadSkiaWeb({ locateFile: (file: string) => `/${file}` }),
      new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 8000)),
    ]);
  } catch {
    // no engine: the LOW look is used
  }
}
