import { Router } from "express";
import { authentication } from "./../../middleware/auth.js";
import { validation } from "./../../middleware/validation.js";
import * as US from "./languages.service.js";
import * as UV from "./languages.validation.js";

const languagesRouter = Router();

languagesRouter.get("/", US.listLanguages);
languagesRouter.get("/options", US.listLanguageOptions);
languagesRouter.get("/:code", US.getLanguageByCode);

languagesRouter.post(
  "/",
  authentication,
  validation(UV.createLanguageSchema),
  US.createLanguage,
);

languagesRouter.post("/:code/translate", authentication, US.translateLanguage);

languagesRouter.patch(
  "/:code",
  authentication,
  validation(UV.updateLanguageSchema),
  US.updateLanguage,
);

languagesRouter.delete("/:code", authentication, US.deleteLanguage);

export default languagesRouter;
export { languagesRouter };
