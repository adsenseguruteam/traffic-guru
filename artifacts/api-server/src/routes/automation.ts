import { Router, type IRouter } from "express";
import { StartAutomationBody } from "@workspace/api-zod";
import { store } from "../lib/store.js";
import {
  startAutomation,
  stopAutomation,
  pauseAutomation,
  resumeAutomation,
} from "../lib/automation-engine.js";

const router: IRouter = Router();

router.post("/automation/start", async (req, res) => {
  const parseResult = StartAutomationBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "validation_error", message: "Invalid settings" });
    return;
  }

  if (store.automation.state === "running" || store.automation.state === "paused") {
    res.status(409).json({ error: "already_running", message: "Automation is already running" });
    return;
  }

  const enabledUrls = store.urls.filter((u) => u.enabled);
  if (enabledUrls.length === 0) {
    res.status(400).json({ error: "no_urls", message: "No enabled URLs to process" });
    return;
  }

  await startAutomation(parseResult.data);
  res.json(store.automation);
});

router.post("/automation/stop", (_req, res) => {
  stopAutomation();
  res.json(store.automation);
});

router.post("/automation/pause", (_req, res) => {
  pauseAutomation();
  res.json(store.automation);
});

router.post("/automation/resume", (_req, res) => {
  resumeAutomation();
  res.json(store.automation);
});

router.get("/automation/status", (_req, res) => {
  res.json(store.automation);
});

export default router;
