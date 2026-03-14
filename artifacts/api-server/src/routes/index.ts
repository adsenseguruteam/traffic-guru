import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import licenseRouter from "./license.js";
import urlsRouter from "./urls.js";
import automationRouter from "./automation.js";
import proxiesRouter from "./proxies.js";
import logsRouter from "./logs.js";
import schedulerRouter from "./scheduler.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(licenseRouter);
router.use(urlsRouter);
router.use(automationRouter);
router.use(proxiesRouter);
router.use(logsRouter);
router.use(schedulerRouter);

export default router;
