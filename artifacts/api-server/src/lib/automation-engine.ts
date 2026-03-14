import { store, AutomationSettings } from "./store.js";
import { chromium, firefox, Browser, BrowserContext, Page } from "playwright";

let stopFlag = false;
let pauseFlag = false;
let runningWorkers = 0;

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function sleep(ms: number): Promise<void> {
  return new Promise((res) => setTimeout(res, ms));
}

async function waitWhilePaused(): Promise<boolean> {
  while (pauseFlag && !stopFlag) {
    await sleep(500);
  }
  return stopFlag;
}

function getNextProxy(index: number): string | null {
  const enabled = store.proxies.filter((p) => p.enabled);
  if (!enabled.length) return null;
  return enabled[index % enabled.length].proxy;
}

function parseProxyUrl(proxyStr: string): { server: string; username?: string; password?: string } {
  // Supports: ip:port or user:pass@ip:port
  if (proxyStr.includes("@")) {
    const [creds, host] = proxyStr.split("@");
    const [username, password] = creds.split(":");
    return { server: `http://${host}`, username, password };
  }
  return { server: `http://${proxyStr}` };
}

async function simulateBrowsing(
  page: Page,
  url: string,
  settings: AutomationSettings,
  sessionId: string
): Promise<void> {
  store.addLog("info", `[${sessionId}] Visiting ${url}`, url, sessionId);

  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  store.addLog("success", `[${sessionId}] Loaded ${url}`, url, sessionId);

  // Random wait after load
  const waitTime = randomInt(settings.minRandomWait, settings.maxRandomWait);
  await sleep(waitTime);

  // Auto scroll
  const scrollDelayMap = { slow: 150, medium: 80, fast: 30 };
  const scrollDelay = scrollDelayMap[settings.scrollSpeed];

  const scrollHeight = await page.evaluate(() => document.body.scrollHeight);
  const viewportHeight = await page.evaluate(() => window.innerHeight);
  const steps = Math.ceil(scrollHeight / viewportHeight);

  for (let i = 0; i <= steps; i++) {
    if (await waitWhilePaused()) return;
    const y = Math.min(i * viewportHeight, scrollHeight);
    await page.evaluate((scrollY) => window.scrollTo({ top: scrollY, behavior: "smooth" }), y);
    await sleep(scrollDelay + randomInt(0, 50));

    // Random mouse movement
    if (settings.randomMouseMovement) {
      const x = randomInt(100, 1200);
      const my = randomInt(100, 600);
      await page.mouse.move(x, my).catch(() => {});
    }
  }

  store.addLog("info", `[${sessionId}] Scrolled ${url}`, url, sessionId);

  // Optional: click internal links
  if (settings.clickInternalLinks) {
    try {
      const baseOrigin = new URL(url).origin;
      const links = await page.$$eval(
        "a[href]",
        (anchors, origin) =>
          anchors
            .map((a) => (a as HTMLAnchorElement).href)
            .filter((h) => h.startsWith(origin))
            .slice(0, 3),
        baseOrigin
      );
      if (links.length > 0) {
        const link = links[randomInt(0, links.length - 1)];
        store.addLog("info", `[${sessionId}] Clicking internal link: ${link}`, link, sessionId);
        await page.goto(link, { waitUntil: "domcontentloaded", timeout: 15000 });
        await sleep(randomInt(settings.minRandomWait, settings.maxRandomWait));
      }
    } catch {
      // Ignore link clicking errors
    }
  }
}

async function runSession(
  urlIndex: number,
  proxyIndex: number,
  settings: AutomationSettings
): Promise<void> {
  const urlEntry = store.urls.filter((u) => u.enabled)[urlIndex];
  if (!urlEntry) return;

  const sessionId = `s-${Date.now()}-${urlIndex}`;
  store.automation.activeSessions++;

  let browser: Browser | null = null;
  try {
    const launchOptions: Parameters<typeof chromium.launch>[0] = {
      headless: settings.headless,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    };

    let contextOptions: Parameters<Browser["newContext"]>[0] = {
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      viewport: { width: 1280, height: 720 },
    };

    if (settings.useProxies) {
      const proxyStr = getNextProxy(proxyIndex);
      if (proxyStr) {
        const parsed = parseProxyUrl(proxyStr);
        contextOptions.proxy = parsed;
        store.addLog("info", `[${sessionId}] Using proxy: ${proxyStr}`, undefined, sessionId);
        const idx = store.proxies.findIndex((p) => p.proxy === proxyStr);
        if (idx !== -1) store.proxies[idx].lastUsed = new Date().toISOString();
      }
    }

    browser = await chromium.launch(launchOptions);
    const context: BrowserContext = await browser.newContext(contextOptions);
    const page: Page = await context.newPage();

    await simulateBrowsing(page, urlEntry.url, settings, sessionId);

    urlEntry.visitCount++;
    urlEntry.lastVisited = new Date().toISOString();

    store.automation.totalUrlsProcessed++;
    store.automation.completedSessions++;
    store.addLog("success", `[${sessionId}] Completed ${urlEntry.url}`, urlEntry.url, sessionId);
  } catch (err: any) {
    store.addLog("error", `[${sessionId}] Error on ${urlEntry.url}: ${err?.message}`, urlEntry.url, sessionId);
  } finally {
    if (browser) await browser.close().catch(() => {});
    store.automation.activeSessions = Math.max(0, store.automation.activeSessions - 1);
    runningWorkers--;
  }
}

export async function startAutomation(settings: AutomationSettings): Promise<void> {
  if (store.automation.state === "running") return;

  stopFlag = false;
  pauseFlag = false;
  runningWorkers = 0;

  store.automation.state = "running";
  store.automation.activeSessions = 0;
  store.automation.completedSessions = 0;
  store.automation.totalUrlsProcessed = 0;
  store.automation.settings = settings;
  store.automation.startedAt = new Date().toISOString();

  const enabledUrls = store.urls.filter((u) => u.enabled);
  store.automation.totalUrls = enabledUrls.length;

  store.addLog("info", `Automation started. ${enabledUrls.length} URLs queued.`);

  // Run async in background
  (async () => {
    let urlIndex = 0;
    let proxyIndex = 0;

    while (urlIndex < enabledUrls.length && !stopFlag) {
      if (await waitWhilePaused()) break;

      while (runningWorkers >= settings.concurrentSessions) {
        await sleep(200);
        if (stopFlag) break;
      }

      if (stopFlag) break;

      runningWorkers++;
      runSession(urlIndex, proxyIndex, settings);
      urlIndex++;
      if (settings.rotateProxies) proxyIndex++;

      if (urlIndex < enabledUrls.length) {
        await sleep(settings.delayBetweenUrls);
      }
    }

    // Wait for remaining workers
    while (runningWorkers > 0) {
      await sleep(300);
    }

    if (!stopFlag) {
      store.automation.state = "idle";
      store.addLog("success", "Automation completed all URLs.");
    } else {
      store.automation.state = "idle";
      store.addLog("warn", "Automation stopped by user.");
    }
    store.automation.activeSessions = 0;
  })();
}

export function stopAutomation(): void {
  stopFlag = true;
  pauseFlag = false;
  store.automation.state = "stopping";
  store.addLog("warn", "Automation stop requested.");
}

export function pauseAutomation(): void {
  if (store.automation.state === "running") {
    pauseFlag = true;
    store.automation.state = "paused";
    store.addLog("info", "Automation paused.");
  }
}

export function resumeAutomation(): void {
  if (store.automation.state === "paused") {
    pauseFlag = false;
    store.automation.state = "running";
    store.addLog("info", "Automation resumed.");
  }
}
