#!/usr/bin/env node
/**
 * Responsive layout check (TECHSAHI_QUALITY_STANDARDS.md §3.5, §5). No dependencies: drives
 * the locally installed Chrome over the DevTools protocol with device emulation.
 *
 *   node scripts/responsive-check.mjs [baseUrl] [--shots=dir] [--json=out.json] [--scheme=light|dark]
 *
 * For each page at 390px (phone) and 768px (tablet) it fails when the page scrolls
 * sideways, and lists the elements sticking out past the viewport (wide tables inside
 * their own scroll box are fine). --shots saves full-page screenshots for a human look.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const BASE = (args.find((a) => a.startsWith("http")) ?? "https://techsahi.com").replace(/\/$/, "");
const SHOTS = args.find((a) => a.startsWith("--shots="))?.slice(8);
const JSON_OUT = args.find((a) => a.startsWith("--json="))?.slice(7);
const SCHEME = args.find((a) => a.startsWith("--scheme="))?.slice(9); // light | dark
const results = [];
const PAGES = [
  "/",
  "/blog",
  "/category/gadgets",
  "/blog/best-laptops-2026-top-5-picks-and-buying-guide",
  "/blog/typescript-vs-javascript-which-should-you-pick-in-2026",
  "/about",
  "/contact",
  "/search?q=ai",
];
const VIEWPORTS = [
  { name: "phone", width: 390, height: 844, mobile: true },
  { name: "tablet", width: 768, height: 1024, mobile: true },
];
const CHROME =
  process.env.CHROME_PATH ??
  [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find(existsSync);
if (!CHROME) {
  console.log("Chrome not found (set CHROME_PATH)");
  process.exit(2);
}

const profile = mkdtempSync(join(tmpdir(), "rc-"));
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);
const wsUrl = await new Promise((resolve, reject) => {
  let buf = "";
  chrome.stderr.on("data", (d) => {
    buf += d;
    const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
    if (m) resolve(m[1]);
  });
  setTimeout(() => reject(new Error("Chrome did not start")), 20_000);
});

const browser = new WebSocket(wsUrl);
await new Promise((r) => browser.addEventListener("open", r, { once: true }));
let nextId = 0;
const pending = new Map();
const listeners = new Set();
browser.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  } else listeners.forEach((fn) => fn(msg));
});
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    browser.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
const waitFor = (sessionId, method, timeoutMs = 45_000) =>
  new Promise((resolve) => {
    const fn = (msg) => {
      if (msg.sessionId === sessionId && msg.method === method) {
        listeners.delete(fn);
        resolve(true);
      }
    };
    listeners.add(fn);
    setTimeout(() => {
      listeners.delete(fn);
      resolve(false);
    }, timeoutMs);
  });

// Runs in the page: anything wider than the viewport, outside a horizontal scroll box.
const PROBE = `(() => {
  const vw = document.documentElement.clientWidth
  const scrollsSideways = document.documentElement.scrollWidth > vw + 1
  const inScroller = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p).overflowX
      if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true
    }
    return false
  }
  const offenders = []
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect()
    if (r.width && (r.right > vw + 1 || r.left < -1) && !inScroller(el)) {
      const name = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/).slice(0, 3).join('.') : '')
      offenders.push(name + ' (' + Math.round(r.left) + '–' + Math.round(r.right) + 'px)')
      if (offenders.length >= 5) break
    }
  }
  return { vw, scrollWidth: document.documentElement.scrollWidth, scrollsSideways, offenders }
})()`;

let failures = 0;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
try {
  for (const vp of VIEWPORTS) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    await send("Page.enable", {}, sessionId);
    await send(
      "Emulation.setDeviceMetricsOverride",
      { width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: vp.mobile },
      sessionId,
    );
    await send("Emulation.setTouchEmulationEnabled", { enabled: true }, sessionId);
    if (SCHEME) {
      await send(
        "Emulation.setEmulatedMedia",
        { features: [{ name: "prefers-color-scheme", value: SCHEME }] },
        sessionId,
      );
    }
    for (const path of PAGES) {
      const loaded = waitFor(sessionId, "Page.loadEventFired");
      await send("Page.navigate", { url: BASE + path }, sessionId);
      await loaded;
      await new Promise((r) => setTimeout(r, 800)); // fonts and images settle
      const { result } = await send(
        "Runtime.evaluate",
        { expression: PROBE, returnByValue: true },
        sessionId,
      );
      const r = result.value;
      const bad = r.scrollsSideways || r.offenders.length;
      if (bad) failures += 1;
      results.push({
        viewport: vp.width,
        path,
        ok: !bad,
        scrollWidth: r.scrollWidth,
        offenders: r.offenders,
      });
      console.log(
        `  ${bad ? "✗" : "✓"} ${vp.name.padEnd(6)} ${String(vp.width).padEnd(4)} ${path}${r.scrollsSideways ? `  scrolls sideways (${r.scrollWidth}px)` : ""}${r.offenders.length ? `  overflow: ${r.offenders.join(", ")}` : ""}`,
      );
      if (SHOTS) {
        const { data } = await send(
          "Page.captureScreenshot",
          { format: "png", captureBeyondViewport: true },
          sessionId,
        );
        writeFileSync(
          join(SHOTS, `${vp.name}${path.replace(/[/?=]+/g, "_") || "_home"}.png`),
          Buffer.from(data, "base64"),
        );
      }
    }
    await send("Target.closeTarget", { targetId });
  }
} finally {
  browser.close();
  chrome.kill();
  setTimeout(() => rmSync(profile, { recursive: true, force: true }), 500);
}
console.log(
  failures
    ? `\n✗ ${failures} page/viewport combination(s) overflow`
    : "\n✓ no horizontal overflow at 390px or 768px",
);
if (JSON_OUT)
  writeFileSync(
    JSON_OUT,
    `${JSON.stringify({ date: new Date().toISOString(), base: BASE, failures, results }, null, 1)}\n`,
  );
process.exitCode = failures ? 1 : 0;
