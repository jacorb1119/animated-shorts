// usage: node scripts/render.mjs <comp> <out.mp4> <scale> [from-to] [concurrency]
import fs from "node:fs"; import path from "node:path";
const T = process.env.REMOTION_TMP || "/root/rtmp"; fs.mkdirSync(T, { recursive: true }); process.env.TEMP = process.env.TMP = T;
const { bundle } = await import("@remotion/bundler"); const { renderMedia, selectComposition } = await import("@remotion/renderer");
const [comp, out, scale = "1", range, conc = "2"] = process.argv.slice(2);
const inputProps = { quality: process.env.QUALITY || "final", captions: process.env.CAPTIONS !== "0" };
// Browser + WebGL backend: Windows/GPU defaults to Chrome + ANGLE, Linux/cloud (no GPU) to /usr/bin/google-chrome + SwiftShader.
// Override with BROWSER=<path> and GL=angle|swangle|egl|vulkan. COMP picks the composition (default BridgeShort).
// QUALITY=draft|fast|final (default final) and CAPTIONS=0 (captions off) go to the composition as inputProps.
const WIN = process.platform === "win32";
const browserExecutable = process.env.BROWSER || (WIN ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : "/usr/bin/google-chrome");
const chromiumOptions = { gl: process.env.GL || (WIN ? "angle" : "swangle") };
const serveUrl = process.env.SERVE || await bundle({ entryPoint: path.resolve(process.env.ENTRY || "src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ inputProps, serveUrl, id: comp, browserExecutable, chromiumOptions });
const frameRange = range ? range.split("-").map(Number) : null;
const t0 = Date.now(); let last = 0;
await renderMedia({ inputProps, composition, serveUrl, codec: "h264", crf: 16, outputLocation: out, scale: Number(scale), frameRange, concurrency: Number(conc),
  browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000, muted: true,
  onProgress: ({ renderedFrames }) => { if (renderedFrames - last >= 30) { last = renderedFrames; console.log("frames", renderedFrames, ((Date.now() - t0) / 1000).toFixed(0) + "s"); } } });
console.log("done", out, ((Date.now() - t0) / 1000).toFixed(0) + "s");
