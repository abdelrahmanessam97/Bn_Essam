import { Router } from "express";
import { authentication } from "./../../middleware/auth.js";
import { validation } from "./../../middleware/validation.js";
import * as US from "./profile.service.js";
import * as UV from "./profile.validation.js";

const profileRouter = Router();

profileRouter.use(authentication);

profileRouter.get("/", US.getAdminProfile);

profileRouter.patch("/", validation(UV.updateProfileSchema), US.updateAdminProfile);

profileRouter.patch(
  "/password",
  validation(UV.changePasswordSchema),
  US.changeAdminPassword,
);

export default profileRouter;
export { profileRouter };
