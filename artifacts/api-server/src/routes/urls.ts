import { Router, type IRouter } from "express";
import { randomUUID } from "crypto";
import {
  CreateUrlBody,
  UpdateUrlBody,
  UpdateUrlParams,
  DeleteUrlParams,
  ImportUrlsBody,
} from "@workspace/api-zod";
import { store } from "../lib/store.js";

const router: IRouter = Router();

router.get("/urls", (_req, res) => {
  res.json(store.urls);
});

router.post("/urls", (req, res) => {
  const parseResult = CreateUrlBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "validation_error", message: "Invalid URL data" });
    return;
  }

  const { url, label } = parseResult.data;

  // Validate URL format
  try {
    new URL(url);
  } catch {
    res.status(400).json({ error: "invalid_url", message: "Invalid URL format" });
    return;
  }

  const entry = store.addUrl(url, label);
  res.status(201).json(entry);
});

router.post("/urls/import", (req, res) => {
  const parseResult = ImportUrlsBody.safeParse(req.body);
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
  const newUrls = [];

  for (const line of lines) {
    try {
      new URL(line);
      const existing = store.urls.find((u) => u.url === line);
      if (existing) {
        skipped++;
        continue;
      }
      const entry = store.addUrl(line);
      newUrls.push(entry);
      imported++;
    } catch {
      skipped++;
    }
  }

  res.json({ imported, skipped, urls: newUrls });
});

router.get("/urls/export", (_req, res) => {
  const text = store.urls.map((u) => u.url).join("\n");
  res.json({ text, count: store.urls.length });
});

router.put("/urls/:id", (req, res) => {
  const paramsResult = UpdateUrlParams.safeParse(req.params);
  if (!paramsResult.success) {
    res.status(400).json({ error: "validation_error", message: "Invalid params" });
    return;
  }

  const bodyResult = UpdateUrlBody.safeParse(req.body);
  if (!bodyResult.success) {
    res.status(400).json({ error: "validation_error", message: "Invalid body" });
    return;
  }

  const idx = store.urls.findIndex((u) => u.id === paramsResult.data.id);
  if (idx === -1) {
    res.status(404).json({ error: "not_found", message: "URL not found" });
    return;
  }

  const { url, label, enabled } = bodyResult.data;
  if (url !== undefined) store.urls[idx].url = url;
  if (label !== undefined) store.urls[idx].label = label ?? null;
  if (enabled !== undefined) store.urls[idx].enabled = enabled;

  res.json(store.urls[idx]);
});

router.delete("/urls/:id", (req, res) => {
  const paramsResult = DeleteUrlParams.safeParse(req.params);
  if (!paramsResult.success) {
    res.status(400).json({ error: "validation_error", message: "Invalid params" });
    return;
  }

  const idx = store.urls.findIndex((u) => u.id === paramsResult.data.id);
  if (idx === -1) {
    res.status(404).json({ error: "not_found", message: "URL not found" });
    return;
  }

  store.urls.splice(idx, 1);
  res.json({ success: true, message: "URL deleted" });
});

export default router;
