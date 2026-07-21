import { Router, type IRouter } from "express";
import healthRouter from "./health";
import trakcareRouter from "./trakcare";

const router: IRouter = Router();

router.use(healthRouter);
router.use(trakcareRouter);

export default router;
