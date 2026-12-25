import { Router } from "express";
import { authentication } from "./../../middleware/auth.js";
import { uploadSingleFile } from "../../middleware/upload.js";
import { validation } from "./../../middleware/validation.js";
import * as US from "./media.service.js";
import * as UV from "./media.validation.js";

const mediaRouter = Router();

mediaRouter.get("/", US.listMedia);
mediaRouter.get("/resume", US.getActiveResume);

mediaRouter.post(
  "/upload",
  authentication,
  uploadSingleFile,
  validation(UV.uploadMediaSchema),
  US.uploadMedia,
);

mediaRouter.delete("/:id", authentication, US.deleteMedia);

export default mediaRouter;
export { mediaRouter };
