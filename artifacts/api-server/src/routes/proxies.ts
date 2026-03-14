import { Router, type IRouter } from "express";
import { store } from "../lib/store.js";
import { AddProxyBody, DeleteProxyParams, ImportProxiesBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/proxies", (_req, res) => {
  res.json(store.proxies);
});

router.post("/proxies", (req, res) => {
  const parseResult = AddProxyBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "validation_error", message: "Invalid proxy data" });
    return;
  }
  const { proxy, type } = parseResult.data;
  const entry = store.addProxy(proxy, (type as "http" | "socks5") ?? "http");
  res.status(201).json(entry);
});

router.delete("/proxies/:id", (req, res) => {
  const paramsResult = DeleteProxyParams.safeParse(req.params);
  if (!paramsResult.success) {
    res.status(400).json({ error: "validation_error", message: "Invalid params" });
    return;
  }

  const idx = store.proxies.findIndex((p) => p.id === paramsResult.data.id);
  if (idx === -1) {
    res.status(404).json({ error: "not_found", message: "Proxy not found" });
    return;
  }

  store.proxies.splice(idx, 1);
  res.json({ success: true, message: "Proxy deleted" });
});

router.post("/proxies/import", (req, res) => {
  const parseResult = ImportProxiesBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "validation_error", message: "Invalid request" });
    return;
  }

  const lines = parseResult.data.text
    .split("\n")
    .map((l: string) => l.trim())
    .filter((l: string) => l.length > 0);

  let imported = 0;
  let skipped = 0;

  for (const line of lines) {
    const existing = store.proxies.find((p) => p.proxy === line);
    if (existing) {
      skipped++;
      continue;
    }
    // Detect socks5:// prefix
    const isSocks = line.toLowerCase().startsWith("socks5://");
    const cleanProxy = line.replace(/^socks5:\/\//i, "").replace(/^http:\/\//i, "");
    store.addProxy(cleanProxy, isSocks ? "socks5" : "http");
    imported++;
  }

  res.json({ imported, skipped });
});

export default router;
