import { Router } from "express";
import { authentication } from "./../../middleware/auth.js";
import { validation } from "./../../middleware/validation.js";
import * as US from "./theme.service.js";
import * as UV from "./theme.validation.js";

const themeRouter = Router();

themeRouter.get("/", US.getThemeSettings);

themeRouter.patch(
  "/",
  authentication,
  validation(UV.updateThemeSchema),
  US.updateThemeSettings,
);

themeRouter.post(
  "/presets/:presetId",
  authentication,
  US.applyThemePreset,
);

export default themeRouter;
export { themeRouter };
