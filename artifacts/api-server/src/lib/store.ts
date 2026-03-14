import { randomUUID } from "crypto";

export interface UrlEntry {
  id: string;
  url: string;
  label: string | null;
  enabled: boolean;
  visitCount: number;
  lastVisited: string | null;
  createdAt: string;
}

export interface ProxyEntry {
  id: string;
  proxy: string;
  type: "http" | "socks5";
  enabled: boolean;
  lastUsed: string | null;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error" | "success";
  message: string;
  url: string | null;
  sessionId: string | null;
}

export interface AutomationSettings {
  concurrentSessions: number;
  delayBetweenUrls: number;
  minRandomWait: number;
  maxRandomWait: number;
  scrollSpeed: "slow" | "medium" | "fast";
  headless: boolean;
  randomMouseMovement: boolean;
  clickInternalLinks: boolean;
  useProxies: boolean;
  rotateProxies: boolean;
}

export interface AutomationState {
  state: "idle" | "running" | "paused" | "stopping";
  activeSessions: number;
  completedSessions: number;
  totalUrlsProcessed: number;
  totalUrls: number;
  settings: AutomationSettings | null;
  startedAt: string | null;
}

export interface ScheduledTask {
  id: string;
  name: string;
  scheduledAt: string | null;
  runNow: boolean;
  settings: AutomationSettings;
  status: "pending" | "running" | "completed" | "failed";
  createdAt: string;
}

export interface LicenseState {
  activated: boolean;
  key: string | null;
  expiresAt: string | null;
  tier: string | null;
}

class InMemoryStore {
  urls: UrlEntry[] = [];
  proxies: ProxyEntry[] = [];
  logs: LogEntry[] = [];
  automation: AutomationState = {
    state: "idle",
    activeSessions: 0,
    completedSessions: 0,
    totalUrlsProcessed: 0,
    totalUrls: 0,
    settings: null,
    startedAt: null,
  };
  scheduledTasks: ScheduledTask[] = [];
  license: LicenseState = {
    activated: false,
    key: null,
    expiresAt: null,
    tier: null,
  };

  addLog(
    level: LogEntry["level"],
    message: string,
    url?: string,
    sessionId?: string
  ): LogEntry {
    const entry: LogEntry = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      level,
      message,
      url: url ?? null,
      sessionId: sessionId ?? null,
    };
    this.logs.push(entry);
    if (this.logs.length > 5000) {
      this.logs = this.logs.slice(-5000);
    }
    return entry;
  }

  addUrl(url: string, label?: string | null): UrlEntry {
    const entry: UrlEntry = {
      id: randomUUID(),
      url,
      label: label ?? null,
      enabled: true,
      visitCount: 0,
      lastVisited: null,
      createdAt: new Date().toISOString(),
    };
    this.urls.push(entry);
    return entry;
  }

  addProxy(proxy: string, type: "http" | "socks5" = "http"): ProxyEntry {
    const entry: ProxyEntry = {
      id: randomUUID(),
      proxy,
      type,
      enabled: true,
      lastUsed: null,
    };
    this.proxies.push(entry);
    return entry;
  }
}

export const store = new InMemoryStore();
