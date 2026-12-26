import { Router } from "express";
import { authentication } from "./../../middleware/auth.js";
import { validation } from "./../../middleware/validation.js";
import * as US from "./content.service.js";
import * as UV from "./content.validation.js";

const contentRouter = Router();

contentRouter.get("/", US.getSiteContent);
contentRouter.get("/sections/:sectionId", US.getContentSection);

contentRouter.patch(
  "/",
  authentication,
  validation(UV.updateContentSchema),
  US.updateSiteContent,
);

contentRouter.put(
  "/sections/reorder",
  authentication,
  validation(UV.reorderSectionsSchema),
  US.reorderContentSections,
);

contentRouter.patch(
  "/sections/:sectionId",
  authentication,
  validation(UV.updateSectionSchema),
  US.updateContentSection,
);

export default contentRouter;
export { contentRouter };
