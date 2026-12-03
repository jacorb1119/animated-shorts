// re-render listed frames as single-tab PNG stills (skips ones already done): node scripts/refix.mjs <dir> <frames.txt> [scale=1]
import fs from "node:fs"; import path from "node:path";
const T = process.env.REMOTION_TMP || "/root/rtmp"; process.env.TEMP = process.env.TMP = T;
const { bundle } = await import("@remotion/bundler"); const { renderStill, selectComposition } = await import("@remotion/renderer");
const [dir, list, scaleArg = "1"] = process.argv.slice(2); const scale = scaleArg === "4/3" ? 4 / 3 : Number(scaleArg); fs.mkdirSync(dir, { recursive: true });
const inputProps = { quality: process.env.QUALITY || "final", captions: process.env.CAPTIONS !== "0" };
const frames = fs.readFileSync(list, "utf8").trim().split("\n").pop().split(",").map(Number);
// Browser + WebGL backend: Windows/GPU defaults to Chrome + ANGLE, Linux/cloud (no GPU) to /usr/bin/google-chrome + SwiftShader.
// Override with BROWSER=<path> and GL=angle|swangle|egl|vulkan. COMP picks the composition (default BridgeShort).
// QUALITY=draft|fast|final (default final) and CAPTIONS=0 (captions off) go to the composition as inputProps.
const WIN = process.platform === "win32";
const browserExecutable = process.env.BROWSER || (WIN ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : "/usr/bin/google-chrome");
const chromiumOptions = { gl: process.env.GL || (WIN ? "angle" : "swangle") };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ inputProps, serveUrl, id: process.env.COMP || "BridgeShort", browserExecutable, chromiumOptions });
let k = 0;
for (const f of frames) {
  const out = path.join(dir, `${String(f).padStart(4, "0")}.png`);
  if (fs.existsSync(out)) continue;
  await renderStill({ inputProps, composition, serveUrl, frame: f, output: out + ".tmp.png", imageFormat: "png", scale, browserExecutable, chromiumOptions, timeoutInMilliseconds: 300000 });
  fs.renameSync(out + ".tmp.png", out);
  if (++k % 20 === 0) console.log(new Date().toISOString(), "done", k);
}
console.log("ALL DONE");
