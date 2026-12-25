import { Router } from "express";
import {
  loginRateLimiter,
} from "../../middleware/rateLimit.js";
import { validation } from "./../../middleware/validation.js";
import * as US from "./auth.service.js";
import * as UV from "./auth.validation.js";

const authRouter = Router();

authRouter.post("/login", loginRateLimiter, validation(UV.loginSchema), US.loginAdmin);

export default authRouter;
export { authRouter };
