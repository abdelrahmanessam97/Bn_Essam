import { Router } from "express";
import * as US from "./health.service.js";

const healthRouter = Router();

healthRouter.get("/", US.getHealth);

export default healthRouter;
export { healthRouter };
