import { Router } from "express";
import {
  loginRateLimiter,
} from "../../middleware/rateLimit.js";
import { validation } from "./../../middleware/validation.js";
import * as US from "./auth.service.js";
import * as UV from "./auth.validation.js";

const authRouter = Router();

authRouter.post("/login", loginRateLimiter, validation(UV.loginSchema), US.loginAdmin);
authRouter.post("/refresh", validation(UV.refreshSchema, "headers"), US.refreshSession);
authRouter.post("/logout", validation(UV.logoutSchema, "headers"), US.logoutAdmin);

export default authRouter;
export { authRouter };
