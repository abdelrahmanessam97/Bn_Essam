import { Router } from "express";
import { authentication } from "./../../middleware/auth.js";
import { validation } from "./../../middleware/validation.js";
import * as US from "./messages.service.js";
import * as UV from "./messages.validation.js";

// the public submission route is in audiences/web.routes.ts
const messagesRouter = Router();

messagesRouter.get("/", authentication, US.listMessages);
messagesRouter.delete("/", authentication, US.deleteAllMessages);
messagesRouter.get("/:id", authentication, US.getMessage);

messagesRouter.patch(
  "/:id/read",
  authentication,
  validation(UV.updateMessageReadSchema),
  US.updateMessageRead,
);

messagesRouter.delete("/:id", authentication, US.deleteMessage);

export default messagesRouter;
export { messagesRouter };

