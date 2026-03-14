/**
 * Standalone Express server for the Electron desktop app.
 * This bundles the API server logic for use inside Electron.
 * In production it is forked by the Electron main process.
 */

const express = require("express");
const cors = require("cors");
const { randomUUID } = require("crypto");
const path = require("path");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── In-memory store ─────────────────────────────────────────────────────────
const store = {
  urls: [],
  proxies: [],
  logs: [],
  automation: {
    state: "idle",
    activeSessions: 0,
    completedSessions: 0,
    totalUrlsProcessed: 0,
    totalUrls: 0,
    settings: null,
    startedAt: null,
  },
  scheduledTasks: [],
  license: { activated: false, key: null, expiresAt: null, tier: null },
};

function addLog(level, message, url, sessionId) {
  const entry = {
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    level,
    message,
    url: url ?? null,
    sessionId: sessionId ?? null,
  };
  store.logs.push(entry);
  if (store.logs.length > 5000) store.logs = store.logs.slice(-5000);
  return entry;
}

// ─── License ─────────────────────────────────────────────────────────────────
const VALID_KEYS = {
  "DEMO-1234-5678-9012": { tier: "starter", expiresAt: "2027-12-31T23:59:59Z" },
  "PRO-ABCD-EFGH-IJKL": { tier: "professional", expiresAt: "2027-12-31T23:59:59Z" },
  "ENT-XXXX-YYYY-ZZZZ": { tier: "enterprise", expiresAt: null },
};

app.post("/api/license/activate", async (req, res) => {
  const { key } = req.body;
  if (!key) return res.status(400).json({ error: "invalid_request", message: "Key required" });

  const trimmed = key.trim().toUpperCase();

  // Try external API
  const apiUrl = process.env.LICENSE_API_URL;
  if (apiUrl) {
    try {
      const resp = await fetch(`${apiUrl}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: trimmed }),
        signal: AbortSignal.timeout(5000),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.valid) {
          store.license = { activated: true, key: trimmed, expiresAt: data.expiresAt ?? null, tier: data.tier ?? "standard" };
          return res.json(store.license);
        }
        return res.status(400).json({ error: "invalid_license", message: data.message ?? "Invalid key" });
      }
    } catch {}
  }

  // Local fallback
  const entry = VALID_KEYS[trimmed];
  if (!entry) return res.status(400).json({ error: "invalid_license", message: "Invalid license key. Use DEMO-1234-5678-9012 to try." });

  if (entry.expiresAt && Date.now() > new Date(entry.expiresAt).getTime()) {
    return res.status(400).json({ error: "expired_license", message: "License expired." });
  }

  store.license = { activated: true, key: trimmed, expiresAt: entry.expiresAt, tier: entry.tier };
  res.json(store.license);
});

app.get("/api/license/status", (_req, res) => res.json(store.license));

// ─── URLs ─────────────────────────────────────────────────────────────────────
app.get("/api/urls", (_req, res) => res.json(store.urls));
app.post("/api/urls", (req, res) => {
  const { url, label } = req.body;
  try { new URL(url); } catch { return res.status(400).json({ error: "invalid_url", message: "Invalid URL" }); }
  const entry = { id: randomUUID(), url, label: label ?? null, enabled: true, visitCount: 0, lastVisited: null, createdAt: new Date().toISOString() };
  store.urls.push(entry);
  res.status(201).json(entry);
});
app.post("/api/urls/import", (req, res) => {
  const lines = (req.body.text || "").split("\n").map(l => l.trim()).filter(Boolean);
  let imported = 0, skipped = 0;
  const urls = [];
  for (const line of lines) {
    try {
      new URL(line);
      if (store.urls.find(u => u.url === line)) { skipped++; continue; }
      const e = { id: randomUUID(), url: line, label: null, enabled: true, visitCount: 0, lastVisited: null, createdAt: new Date().toISOString() };
      store.urls.push(e); urls.push(e); imported++;
    } catch { skipped++; }
  }
  res.json({ imported, skipped, urls });
});
app.get("/api/urls/export", (_req, res) => res.json({ text: store.urls.map(u => u.url).join("\n"), count: store.urls.length }));
app.put("/api/urls/:id", (req, res) => {
  const idx = store.urls.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "not_found", message: "Not found" });
  const { url, label, enabled } = req.body;
  if (url !== undefined) store.urls[idx].url = url;
  if (label !== undefined) store.urls[idx].label = label ?? null;
  if (enabled !== undefined) store.urls[idx].enabled = enabled;
  res.json(store.urls[idx]);
});
app.delete("/api/urls/:id", (req, res) => {
  const idx = store.urls.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "not_found", message: "Not found" });
  store.urls.splice(idx, 1);
  res.json({ success: true, message: "Deleted" });
});

// ─── Automation ───────────────────────────────────────────────────────────────
let stopFlag = false, pauseFlag = false, runningWorkers = 0;

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
async function waitWhilePaused() { while (pauseFlag && !stopFlag) { await sleep(500); } return stopFlag; }
function getProxyEntry(i) {
  const e = store.proxies.filter(p => p.enabled);
  return e.length ? e[i % e.length] : null;
}

function parseProxy(proxyString, type) {
  const scheme = type === "socks5" ? "socks5" : "http";
  const proxy = proxyString.trim();
  if (proxy.includes("@")) {
    const atIdx = proxy.indexOf("@");
    const creds = proxy.slice(0, atIdx);
    const host = proxy.slice(atIdx + 1);
    const colonIdx = creds.indexOf(":");
    const username = colonIdx >= 0 ? creds.slice(0, colonIdx) : creds;
    const password = colonIdx >= 0 ? creds.slice(colonIdx + 1) : "";
    return { server: `${scheme}://${host}`, username, password };
  }
  return { server: `${scheme}://${proxy}` };
}

async function runSession(urlEntry, proxyIndex, settings) {
  const { chromium } = require("playwright");
  const sessionId = `s-${Date.now()}`;
  store.automation.activeSessions++;
  let browser = null;
  try {
    const ctxOpts = {
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
      viewport: { width: 1280, height: 720 },
    };
    if (settings.useProxies) {
      const entry = getProxyEntry(proxyIndex);
      if (entry) {
        ctxOpts.proxy = parseProxy(entry.proxy, entry.type || "http");
        addLog("info", `[${sessionId}] Using proxy [${entry.type}]: ${entry.proxy}`, undefined, sessionId);
      }
    }
    browser = await chromium.launch({ headless: settings.headless, args: ["--no-sandbox", "--disable-setuid-sandbox"] });
    const ctx = await browser.newContext(ctxOpts);
    const page = await ctx.newPage();
    addLog("info", `[${sessionId}] Visiting ${urlEntry.url}`, urlEntry.url, sessionId);
    await page.goto(urlEntry.url, { waitUntil: "domcontentloaded", timeout: 30000 });
    addLog("success", `[${sessionId}] Loaded ${urlEntry.url}`, urlEntry.url, sessionId);
    await sleep(randomInt(settings.minRandomWait, settings.maxRandomWait));
    const scrollDelay = { slow: 150, medium: 80, fast: 30 }[settings.scrollSpeed] || 80;
    const sh = await page.evaluate(() => document.body.scrollHeight);
    const vh = await page.evaluate(() => window.innerHeight);
    const steps = Math.ceil(sh / vh);
    for (let i = 0; i <= steps; i++) {
      if (await waitWhilePaused()) { await browser.close(); store.automation.activeSessions = Math.max(0, store.automation.activeSessions - 1); runningWorkers--; return; }
      await page.evaluate(y => window.scrollTo({ top: y, behavior: "smooth" }), Math.min(i * vh, sh));
      await sleep(scrollDelay + randomInt(0, 50));
      if (settings.randomMouseMovement) await page.mouse.move(randomInt(100, 1200), randomInt(100, 600)).catch(() => {});
    }
    addLog("info", `[${sessionId}] Scrolled ${urlEntry.url}`, urlEntry.url, sessionId);
    if (settings.clickInternalLinks) {
      try {
        const origin = new URL(urlEntry.url).origin;
        const links = await page.$$eval("a[href]", (as, o) => as.map(a => a.href).filter(h => h.startsWith(o)).slice(0, 3), origin);
        if (links.length) { const l = links[randomInt(0, links.length - 1)]; await page.goto(l, { timeout: 15000 }); addLog("info", `[${sessionId}] Clicked internal: ${l}`, l, sessionId); }
      } catch {}
    }
    urlEntry.visitCount++;
    urlEntry.lastVisited = new Date().toISOString();
    store.automation.totalUrlsProcessed++;
    store.automation.completedSessions++;
    addLog("success", `[${sessionId}] Completed ${urlEntry.url}`, urlEntry.url, sessionId);
  } catch (err) {
    addLog("error", `[${sessionId}] Error: ${err?.message}`, urlEntry.url, sessionId);
  } finally {
    if (browser) await browser.close().catch(() => {});
    store.automation.activeSessions = Math.max(0, store.automation.activeSessions - 1);
    runningWorkers--;
  }
}

function startAutomation(settings) {
  if (store.automation.state === "running") return;
  stopFlag = false; pauseFlag = false; runningWorkers = 0;
  store.automation = { state: "running", activeSessions: 0, completedSessions: 0, totalUrlsProcessed: 0, totalUrls: store.urls.filter(u => u.enabled).length, settings, startedAt: new Date().toISOString() };
  addLog("info", `Automation started. ${store.automation.totalUrls} URLs queued.`);
  (async () => {
    const enabled = store.urls.filter(u => u.enabled);
    let idx = 0, pi = 0;
    while (idx < enabled.length && !stopFlag) {
      if (await waitWhilePaused()) break;
      while (runningWorkers >= settings.concurrentSessions) { await sleep(200); if (stopFlag) break; }
      if (stopFlag) break;
      runningWorkers++;
      runSession(enabled[idx], pi, settings);
      idx++; if (settings.rotateProxies) pi++;
      if (idx < enabled.length) await sleep(settings.delayBetweenUrls);
    }
    while (runningWorkers > 0) await sleep(300);
    store.automation.state = "idle"; store.automation.activeSessions = 0;
    addLog(stopFlag ? "warn" : "success", stopFlag ? "Automation stopped by user." : "Automation completed all URLs.");
  })();
}

app.post("/api/automation/start", (req, res) => {
  if (store.automation.state !== "idle") return res.status(409).json({ error: "running", message: "Already running" });
  if (!store.urls.filter(u => u.enabled).length) return res.status(400).json({ error: "no_urls", message: "No enabled URLs" });
  startAutomation(req.body);
  res.json(store.automation);
});
app.post("/api/automation/stop", (_req, res) => { stopFlag = true; pauseFlag = false; store.automation.state = "stopping"; addLog("warn", "Stop requested."); res.json(store.automation); });
app.post("/api/automation/pause", (_req, res) => { if (store.automation.state === "running") { pauseFlag = true; store.automation.state = "paused"; addLog("info", "Paused."); } res.json(store.automation); });
app.post("/api/automation/resume", (_req, res) => { if (store.automation.state === "paused") { pauseFlag = false; store.automation.state = "running"; addLog("info", "Resumed."); } res.json(store.automation); });
app.get("/api/automation/status", (_req, res) => res.json(store.automation));

// ─── Proxies ──────────────────────────────────────────────────────────────────
app.get("/api/proxies", (_req, res) => res.json(store.proxies));
app.post("/api/proxies", (req, res) => {
  const { proxy, type } = req.body;
  const entry = { id: randomUUID(), proxy, type: type ?? "http", enabled: true, lastUsed: null };
  store.proxies.push(entry); res.status(201).json(entry);
});
app.delete("/api/proxies/:id", (req, res) => {
  const idx = store.proxies.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "not_found", message: "Not found" });
  store.proxies.splice(idx, 1); res.json({ success: true, message: "Deleted" });
});
app.post("/api/proxies/import", (req, res) => {
  const lines = (req.body.text || "").split("\n").map(l => l.trim()).filter(Boolean);
  let imported = 0, skipped = 0;
  for (const line of lines) {
    if (store.proxies.find(p => p.proxy === line)) { skipped++; continue; }
    const isSocks = line.toLowerCase().startsWith("socks5://");
    store.proxies.push({ id: randomUUID(), proxy: line.replace(/^socks5:\/\//i, "").replace(/^http:\/\//i, ""), type: isSocks ? "socks5" : "http", enabled: true, lastUsed: null });
    imported++;
  }
  res.json({ imported, skipped });
});

// ─── Logs ─────────────────────────────────────────────────────────────────────
app.get("/api/logs", (req, res) => { const limit = parseInt(req.query.limit || "200", 10); res.json(store.logs.slice(-limit)); });
app.post("/api/logs/clear", (_req, res) => { store.logs = []; res.json({ success: true, message: "Cleared" }); });
app.post("/api/logs/save", (_req, res) => {
  const filePath = path.join(process.env.ELECTRON_DATA_PATH || process.cwd(), `automation-logs-${Date.now()}.txt`);
  const content = store.logs.map(l => `[${l.timestamp}] [${l.level.toUpperCase()}] ${l.message}`).join("\n");
  try { fs.writeFileSync(filePath, content, "utf-8"); res.json({ success: true, filePath }); }
  catch (err) { res.json({ success: false, filePath: "" }); }
});

// ─── Scheduler ────────────────────────────────────────────────────────────────
const schedulerTimers = new Map();
app.get("/api/scheduler", (_req, res) => res.json(store.scheduledTasks));
app.post("/api/scheduler", (req, res) => {
  const { name, scheduledAt, runNow, settings } = req.body;
  const task = { id: randomUUID(), name, scheduledAt: scheduledAt ?? null, runNow: !!runNow, settings, status: "pending", createdAt: new Date().toISOString() };
  store.scheduledTasks.push(task);
  if (runNow) { setTimeout(() => { task.status = "running"; addLog("info", `Scheduler: Running "${name}"`); startAutomation(settings); task.status = "completed"; }, 100); }
  else if (scheduledAt) {
    const delay = new Date(scheduledAt).getTime() - Date.now();
    if (delay < 0) { task.status = "failed"; return res.status(201).json(task); }
    addLog("info", `Scheduler: "${name}" in ${Math.round(delay / 1000)}s`);
    const t = setTimeout(() => { task.status = "running"; startAutomation(settings); schedulerTimers.delete(task.id); task.status = "completed"; }, delay);
    schedulerTimers.set(task.id, t);
  }
  res.status(201).json(task);
});
app.delete("/api/scheduler/:id", (req, res) => {
  const idx = store.scheduledTasks.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "not_found", message: "Not found" });
  const t = schedulerTimers.get(req.params.id);
  if (t) { clearTimeout(t); schedulerTimers.delete(req.params.id); }
  store.scheduledTasks.splice(idx, 1);
  res.json({ success: true, message: "Deleted" });
});

// ─── Health ───────────────────────────────────────────────────────────────────
app.get("/api/healthz", (_req, res) => res.json({ status: "ok" }));

// ─── Serve built frontend (SPA) so Electron can load from same origin as API ───
const frontendPath = process.env.FRONTEND_PATH;
if (frontendPath && fs.existsSync(frontendPath)) {
  app.use(express.static(frontendPath));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(frontendPath, "index.html"));
  });
} else {
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.status(200).type("html").end(`
      <!DOCTYPE html><html><head><meta charset="utf-8"><title>Browser Automation Tool</title></head>
      <body style="font-family:sans-serif;max-width:560px;margin:2rem auto;padding:1rem;">
        <h1>Browser Automation Tool</h1>
        <p>Frontend not built or not found. Either:</p>
        <ol>
          <li><strong>Build the frontend</strong> from repo root: <code>cd artifacts/browser-automation && PORT=5173 BASE_PATH=/ pnpm run build</code>, then run this app again.</li>
          <li><strong>Run in dev mode</strong>: start the React dev server (<code>PORT=25370 BASE_PATH=/ ELECTRON_DEV_API_PORT=3001 pnpm run dev</code> in <code>artifacts/browser-automation</code>), then in <code>electron-desktop</code> run <code>npm run dev:live</code>.</li>
        </ol>
        <p>API is available at <a href="/api/healthz">/api/healthz</a>.</p>
      </body></html>
    `);
  });
}

// ─── Start ────────────────────────────────────────────────────────────────────
const desiredPort = parseInt(process.env.PORT || "3001", 10);

function tryListen(port) {
  const server = app.listen(port, () => {
    console.log(`Browser Automation Server running on port ${port}`);
    if (process.send) process.send({ ready: true, port });
  });
  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.warn(`Port ${port} in use, trying ${port + 1}...`);
      tryListen(port + 1);
    } else {
      throw err;
    }
  });
}

tryListen(desiredPort);
