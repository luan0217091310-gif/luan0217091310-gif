// node render.mjs <scene> [--at 0,40,80] [--width 1270] [--samples 24] [--out dir]
// Renders PNG frames with headless Chrome on the GPU. Without --at it renders the whole loop.
import { createServer } from "node:http";
import { readFile, mkdir, rm, writeFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright-core";

const root = resolve(import.meta.dirname, ".."), [scene, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(`--${k}`); return i < 0 ? d : rest[i + 1]; };
const [shard, shards] = opt("shard", "0/1").split("/").map(Number); // --shard 1/3 renders every third frame
const types = { ".html": "text/html", ".js": "text/javascript", ".ttf": "font/ttf" };
const server = createServer(async (req, res) => { try { const p = join(root, decodeURIComponent(new URL(req.url, "http://x").pathname)); if (!p.startsWith(root)) throw 0; const body = await readFile(p); res.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" }).end(body); } catch { res.writeHead(404).end(); } }).listen(0, "127.0.0.1");
await new Promise((ok) => server.once("listening", ok));
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu"] });
try {
  const page = await browser.newPage(); page.setDefaultTimeout(40000);
  page.on("pageerror", (e) => console.error("page:", e.message)); page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/ReadPixels|favicon|404/.test(m.text())) console.error("console:", m.text().slice(0, 900)); });
  const q = new URLSearchParams({ scene }); for (const k of ["width", "samples"]) if (opt(k)) q.set(k, opt(k));
  await page.goto(`http://127.0.0.1:${server.address().port}/studio/stage.html?${q}`); await page.waitForFunction("window.ready");
  const info = await page.evaluate("window.info"), list = opt("at") ? opt("at").split(",").map(Number) : [...Array(info.frames).keys()].filter((i) => i % shards === shard);
  const out = resolve(opt("out", join(import.meta.dirname, "frames", scene))); if (!opt("at") && !opt("shard")) await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
  const t0 = Date.now();
  for (const i of list) await writeFile(join(out, `${String(i).padStart(4, "0")}.png`), Buffer.from(await page.evaluate((n) => window.frame(n), i), "base64"));
  console.log(`${scene}: ${list.length} frames, ${((Date.now() - t0) / list.length).toFixed(0)} ms each -> ${out}`);
} finally { await browser.close(); server.close(); }
