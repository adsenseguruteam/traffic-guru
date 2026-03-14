import { Router, type IRouter } from "express";
import { randomUUID } from "crypto";
import { store, ScheduledTask } from "../lib/store.js";
import { CreateScheduledTaskBody, DeleteScheduledTaskParams } from "@workspace/api-zod";
import { startAutomation } from "../lib/automation-engine.js";

const router: IRouter = Router();
const schedulerTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();

function scheduleTask(task: ScheduledTask): void {
  if (task.runNow) {
    setTimeout(() => {
      task.status = "running";
      store.addLog("info", `Scheduler: Running task "${task.name}" now`);
      startAutomation(task.settings).then(() => {
        task.status = "completed";
      }).catch(() => {
        task.status = "failed";
      });
    }, 100);
    return;
  }

  if (task.scheduledAt) {
    const targetTime = new Date(task.scheduledAt).getTime();
    const delay = targetTime - Date.now();

    if (delay < 0) {
      task.status = "failed";
      store.addLog("warn", `Scheduler: Task "${task.name}" scheduled in the past, skipped`);
      return;
    }

    store.addLog("info", `Scheduler: Task "${task.name}" scheduled in ${Math.round(delay / 1000)}s`);

    const timer = setTimeout(() => {
      task.status = "running";
      store.addLog("info", `Scheduler: Running task "${task.name}"`);
      startAutomation(task.settings).then(() => {
        task.status = "completed";
      }).catch(() => {
        task.status = "failed";
      });
      schedulerTimers.delete(task.id);
    }, delay);

    schedulerTimers.set(task.id, timer);
  }
}

router.get("/scheduler", (_req, res) => {
  res.json(store.scheduledTasks);
});

router.post("/scheduler", (req, res) => {
  const parseResult = CreateScheduledTaskBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "validation_error", message: "Invalid task data" });
    return;
  }

  const { name, scheduledAt, runNow, settings } = parseResult.data;

  const task: ScheduledTask = {
    id: randomUUID(),
    name,
    scheduledAt: scheduledAt ?? null,
    runNow: runNow ?? false,
    settings,
    status: "pending",
    createdAt: new Date().toISOString(),
  };

  store.scheduledTasks.push(task);
  scheduleTask(task);

  res.status(201).json(task);
});

router.delete("/scheduler/:id", (req, res) => {
  const paramsResult = DeleteScheduledTaskParams.safeParse(req.params);
  if (!paramsResult.success) {
    res.status(400).json({ error: "validation_error", message: "Invalid params" });
    return;
  }

  const idx = store.scheduledTasks.findIndex((t) => t.id === paramsResult.data.id);
  if (idx === -1) {
    res.status(404).json({ error: "not_found", message: "Task not found" });
    return;
  }

  const timer = schedulerTimers.get(paramsResult.data.id);
  if (timer) {
    clearTimeout(timer);
    schedulerTimers.delete(paramsResult.data.id);
  }

  store.scheduledTasks.splice(idx, 1);
  res.json({ success: true, message: "Task deleted" });
});

export default router;
