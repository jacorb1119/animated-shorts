// resumable chunked final render: node scripts/render_chunks.mjs <outDir> [scale=1] [chunk=150]
import fs from "node:fs"; import path from "node:path";
const T = process.env.REMOTION_TMP || "/root/rtmp"; fs.mkdirSync(T, { recursive: true }); process.env.TEMP = process.env.TMP = T;
const { bundle } = await import("@remotion/bundler"); const { renderMedia, selectComposition } = await import("@remotion/renderer");
// default output 1080x1920 (scale 1); pass "4/3" for 1440x2560
const inputProps = { quality: process.env.QUALITY || "final", captions: process.env.CAPTIONS !== "0" };
const [dir, scale = "1", chunk = "150"] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
// Browser + WebGL backend: Windows/GPU defaults to Chrome + ANGLE, Linux/cloud (no GPU) to /usr/bin/google-chrome + SwiftShader.
// Override with BROWSER=<path> and GL=angle|swangle|egl|vulkan. COMP picks the composition (default BridgeShort).
// QUALITY=draft|fast|final (default final) and CAPTIONS=0 (captions off) go to the composition as inputProps.
const WIN = process.platform === "win32";
const browserExecutable = process.env.BROWSER || (WIN ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : "/usr/bin/google-chrome");
const chromiumOptions = { gl: process.env.GL || (WIN ? "angle" : "swangle") };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ inputProps, serveUrl, id: process.env.COMP || "BridgeShort", browserExecutable, chromiumOptions });
const n = composition.durationInFrames, C = Number(chunk);
for (let a = 0; a < n; a += C) {
  const b = Math.min(n, a + C) - 1, out = path.join(dir, `c_${String(a).padStart(4, "0")}.mp4`);
  if (fs.existsSync(out)) continue;
  const t0 = Date.now();
  await renderMedia({ inputProps, composition, serveUrl, codec: "h264", crf: 16, outputLocation: out + ".tmp.mp4", scale: scale === "4/3" ? 4 / 3 : Number(scale), frameRange: [a, b], concurrency: 2,
    browserExecutable, chromiumOptions, timeoutInMilliseconds: 300000, muted: true });
  fs.renameSync(out + ".tmp.mp4", out);
  console.log(new Date().toISOString(), "chunk", a, b, ((Date.now() - t0) / 1000).toFixed(0) + "s");
}
console.log("ALL DONE");
