import { Router } from "express";
import { authentication } from "./../../middleware/auth.js";
import { validation } from "./../../middleware/validation.js";
import * as US from "./definitions.service.js";
import * as UV from "./definitions.validation.js";

const definitionsRouter = Router();

definitionsRouter.get("/", US.listDefinitions);

definitionsRouter.post(
  "/",
  authentication,
  validation(UV.createDefinitionSchema),
  US.createDefinition,
);

definitionsRouter.patch(
  "/:id",
  authentication,
  validation(UV.updateDefinitionSchema),
  US.updateDefinition,
);

definitionsRouter.delete("/:id", authentication, US.deleteDefinition);

export default definitionsRouter;
export { definitionsRouter };
