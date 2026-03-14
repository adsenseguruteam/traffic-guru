import { Router, type IRouter } from "express";
import { writeFileSync } from "fs";
import { join } from "path";
import { store } from "../lib/store.js";

const router: IRouter = Router();

router.get("/logs", (req, res) => {
  const limit = parseInt((req.query["limit"] as string) || "200", 10);
  const logs = store.logs.slice(-limit);
  res.json(logs);
});

router.post("/logs/clear", (_req, res) => {
  store.logs = [];
  res.json({ success: true, message: "Logs cleared" });
});

router.post("/logs/save", (_req, res) => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filePath = join(process.cwd(), `automation-logs-${timestamp}.txt`);

  const content = store.logs
    .map((l) => `[${l.timestamp}] [${l.level.toUpperCase()}] ${l.message}`)
    .join("\n");

  try {
    writeFileSync(filePath, content, "utf-8");
    res.json({ success: true, filePath });
  } catch (err: any) {
    res.status(500).json({ success: false, filePath: "", error: err.message });
  }
});

export default router;
