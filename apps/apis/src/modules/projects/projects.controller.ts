import { Router } from "express";
import { authentication } from "./../../middleware/auth.js";
import { validation } from "./../../middleware/validation.js";
import * as US from "./projects.service.js";
import * as UV from "./projects.validation.js";

const projectsRouter = Router();

projectsRouter.get("/", US.listProjects);

projectsRouter.put(
  "/reorder",
  authentication,
  validation(UV.reorderProjectsSchema),
  US.reorderProjects,
);

projectsRouter.get("/:idOrSlug", US.getProject);

projectsRouter.post(
  "/",
  authentication,
  validation(UV.createProjectSchema),
  US.createProject,
);

projectsRouter.patch(
  "/:id",
  authentication,
  validation(UV.updateProjectSchema),
  US.updateProject,
);

projectsRouter.delete("/:id", authentication, US.deleteProject);

export default projectsRouter;
export { projectsRouter };
