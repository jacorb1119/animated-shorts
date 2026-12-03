// Renders the short on this computer's GPU with the audio included.
// node scripts/render-local.mjs [out.mp4]   env: QUALITY=final|fast|draft  CAPTIONS=0  FRAMES=0-299 (test a range)  SCALE=1 (4/3 = 2K)
import fs from "node:fs"; import path from "node:path";
const tmp = path.resolve(".remotion-tmp"); fs.mkdirSync(tmp, { recursive: true }); process.env.TEMP = process.env.TMP = tmp;
const { bundle } = await import("@remotion/bundler"); const { renderMedia, selectComposition } = await import("@remotion/renderer");
const out = path.resolve(process.argv[2] || "out/final.mp4"); fs.mkdirSync(path.dirname(out), { recursive: true });
const WIN = process.platform === "win32";
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].find((p) => fs.existsSync(p));
const browserExecutable = process.env.BROWSER || (WIN ? chrome : undefined) || null; // null: Remotion downloads its own headless browser
const chromiumOptions = { gl: process.env.GL || (WIN ? "angle" : "swangle") };     // angle = the GPU on Windows
const inputProps = { quality: process.env.QUALITY || "final", captions: process.env.CAPTIONS !== "0" };
const scale = process.env.SCALE === "4/3" ? 4 / 3 : Number(process.env.SCALE || 1);
console.log(`Preparing (quality ${inputProps.quality}, captions ${inputProps.captions ? "on" : "off"}, ${Math.round(1080 * scale)}x${Math.round(1920 * scale)})...`);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "WalkieShort", inputProps, browserExecutable, chromiumOptions });
const frameRange = process.env.FRAMES ? process.env.FRAMES.split("-").map(Number) : null;
const t0 = Date.now(); let lastPct = -1;
await renderMedia({ composition, serveUrl, inputProps, codec: "h264", crf: 16, audioCodec: "aac", audioBitrate: "256k", outputLocation: out, scale, frameRange,
  browserExecutable, chromiumOptions, timeoutInMilliseconds: 300000,
  concurrency: process.env.CONCURRENCY ? Number(process.env.CONCURRENCY) : null,
  onProgress: ({ progress, renderedFrames }) => { const p = Math.floor(progress * 100); if (p !== lastPct && p % 5 === 0) { lastPct = p; const s = (Date.now() - t0) / 1000; console.log(`${p}%  ${renderedFrames} frames  ${s.toFixed(0)} s  (${(renderedFrames / Math.max(1, s)).toFixed(1)} fps)`); } } });
console.log(`Done in ${((Date.now() - t0) / 60000).toFixed(1)} min: ${out}`);
