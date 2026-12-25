import { Router } from "express";
import { authentication } from "./../../middleware/auth.js";
import { validation } from "./../../middleware/validation.js";
import * as US from "./notifications.service.js";
import * as UV from "./notifications.validation.js";

const notificationsRouter = Router();

notificationsRouter.get("/", authentication, US.listNotifications);
notificationsRouter.get("/unread-count", authentication, US.getUnreadCount);

notificationsRouter.patch(
  "/read-all",
  authentication,
  US.markAllNotificationsRead,
);

notificationsRouter.post(
  "/devices",
  authentication,
  validation(UV.deviceTokenHeaderSchema, "headers"),
  validation(UV.registerDeviceSchema),
  US.registerDevice,
);

notificationsRouter.delete(
  "/devices",
  authentication,
  validation(UV.deviceTokenHeaderSchema, "headers"),
  US.removeDevice,
);

notificationsRouter.patch("/:id/read", authentication, US.markNotificationRead);

export default notificationsRouter;
export { notificationsRouter };
