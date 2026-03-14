import { Router, type IRouter } from "express";
import { ActivateLicenseBody } from "@workspace/api-zod";
import { verifyLicense, activateLicense } from "../lib/license.js";
import { store } from "../lib/store.js";

const router: IRouter = Router();

router.post("/license/activate", async (req, res) => {
  const parseResult = ActivateLicenseBody.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({ error: "validation_error", message: "Invalid request body" });
    return;
  }

  const { key } = parseResult.data;
  const result = await verifyLicense(key);

  if (!result.valid) {
    res.status(400).json({ error: "invalid_license", message: result.message });
    return;
  }

  activateLicense(key, result.tier!, result.expiresAt);
  res.json({
    activated: true,
    key,
    expiresAt: result.expiresAt,
    tier: result.tier,
  });
});

router.get("/license/status", (_req, res) => {
  res.json(store.license);
});

export default router;
