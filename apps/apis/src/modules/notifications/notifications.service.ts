import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedAdmin } from "../../middleware/auth.js";
import {
  AdminModel,
  DeviceTokenModel,
  NotificationModel,
  type AdminDocument,
  type MessageDocument,
  type NotificationDocument,
} from "../../db/models/index.js";
import { sendPush } from "../../service/firebase.js";
import { emitNewNotification } from "../../sockets/index.js";
import {
  AppError,
  asyncHandler,
  buildPagination,
  getPageParams,
  type PageParams,
} from "../../utils/index.js";
import type {
  NotificationData,
  NotificationsListResponse,
  RegisterDeviceRequest,
} from "./notifications.types.js";

const BODY_PREVIEW_LENGTH = 140;
const NOTIFICATION_ICON = "/notification-icon.png";

function previewText(value: string): string {
  const text = value.trim();
  if (text.length <= BODY_PREVIEW_LENGTH) return text;
  return `${text.slice(0, BODY_PREVIEW_LENGTH - 3)}...`;
}

function buildMessageAlert(message: MessageDocument): { title: string; body: string } {
  const name = message.name.trim() || "Visitor";
  const subject = message.subject.trim();
  const detail = message.message.trim();
  const body = subject ? (detail ? `${subject} — ${detail}` : subject) : detail;

  return {
    title: `New message from ${name}`,
    body: previewText(body || "A visitor sent a new contact message."),
  };
}

function toNotificationData(doc: NotificationDocument): NotificationData {
  return {
    id: doc.id,
    type: doc.type,
    title: doc.title,
    body: doc.body,
    messageId: doc.messageId?.toString() ?? null,
    read: doc.read,
    readAt: doc.readAt?.toISOString() ?? null,
    createdAt: doc.createdAt.toISOString(),
  };
}

async function loadNotifications(
  adminId: string,
  filters: { read?: boolean },
  params: PageParams,
): Promise<NotificationsListResponse> {
  const query =
    filters.read === undefined ? { adminId } : { adminId, read: filters.read };

  const [docs, total] = await Promise.all([
    NotificationModel.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip(params.skip)
      .limit(params.limit),
    NotificationModel.countDocuments(query),
  ]);
  return {
    success: true,
    data: docs.map(toNotificationData),
    pagination: buildPagination(params, total),
  };
}

function countUnread(adminId: string): Promise<number> {
  return NotificationModel.countDocuments({ adminId, read: false });
}

async function deliverToSockets(
  adminId: string,
  notification: NotificationData,
): Promise<void> {
  try {
    emitNewNotification(adminId, {
      notification,
      unreadCount: await countUnread(adminId),
    });
  } catch (error) {
    console.error("Realtime notification failed:", error);
  }
}

async function deliverToDevices(
  adminId: string,
  notification: NotificationData,
): Promise<void> {
  try {
    const devices = await DeviceTokenModel.find({ adminId });
    const invalidTokens = await sendPush(
      devices.map((device) => device.token),
      {
        title: notification.title,
        body: notification.body,
        data: {
          type: notification.type,
          notificationId: notification.id,
          messageId: notification.messageId ?? "",
          icon: NOTIFICATION_ICON,
          href: "/inbox",
        },
      },
    );
    if (invalidTokens.length > 0) {
      await DeviceTokenModel.deleteMany({ token: { $in: invalidTokens } });
    }
  } catch (error) {
    console.error("Push notification failed:", error);
  }
}

async function notifyAdmin(
  admin: AdminDocument,
  message: MessageDocument,
): Promise<void> {
  const alert = buildMessageAlert(message);

  // the record is stored first so it survives any delivery failure
  const doc = await NotificationModel.create({
    adminId: admin._id,
    type: "message",
    title: alert.title,
    body: alert.body,
    messageId: message._id,
  });
  const notification = toNotificationData(doc);

  // preferences control delivery only
  if (admin.notificationPreferences.inApp) {
    void deliverToSockets(admin.id, notification);
  }
  if (admin.notificationPreferences.push) {
    void deliverToDevices(admin.id, notification);
  }
}

// never throws, so a notification problem cannot fail the visitor's request
export async function notifyNewMessage(message: MessageDocument): Promise<void> {
  try {
    const admins = await AdminModel.find();
    const results = await Promise.allSettled(
      admins.map((admin) => notifyAdmin(admin, message)),
    );
    for (const result of results) {
      if (result.status === "rejected") {
        console.error("Saving a notification failed:", result.reason);
      }
    }
  } catch (error) {
    console.error("Saving notifications failed:", error);
  }
}

//------------------------------------------ listNotifications ------------------------------------------------
export const listNotifications = asyncHandler(
  async (req: Request, res: Response) => {
    const adminId = getAuthenticatedAdmin(req).id;
    const read =
      req.query.read === "true"
        ? true
        : req.query.read === "false"
          ? false
          : undefined;

    const result = await loadNotifications(
      adminId,
      { read },
      getPageParams(req.query),
    );
    return res.status(200).json(result);
  },
);

//------------------------------------------ getUnreadCount ------------------------------------------------
export const getUnreadCount = asyncHandler(
  async (req: Request, res: Response) => {
    const count = await countUnread(getAuthenticatedAdmin(req).id);
    return res.status(200).json({ success: true, data: { count } });
  },
);

//------------------------------------------ markAllNotificationsRead ------------------------------------------------
export const markAllNotificationsRead = asyncHandler(
  async (req: Request, res: Response) => {
    const adminId = getAuthenticatedAdmin(req).id;

    // update notifications
    const result = await NotificationModel.updateMany(
      { adminId, read: false },
      { read: true, readAt: new Date() },
    );

    return res
      .status(200)
      .json({ success: true, data: { updated: result.modifiedCount } });
  },
);

//------------------------------------------ markNotificationRead ------------------------------------------------
export const markNotificationRead = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const adminId = getAuthenticatedAdmin(req).id;
    const { id } = req.params;

    // get notification
    const doc = await NotificationModel.findOne({ _id: String(id), adminId });
    if (!doc) {
      return next(new AppError("errors.notification.notFound", 404));
    }

    // update read state
    if (!doc.read) {
      doc.read = true;
      doc.readAt = new Date();
      await doc.save();
    }

    return res
      .status(200)
      .json({ success: true, data: toNotificationData(doc) });
  },
);

//------------------------------------------ registerDevice ------------------------------------------------
export const registerDevice = asyncHandler(
  async (req: Request, res: Response) => {
    const adminId = getAuthenticatedAdmin(req).id;
    const input: RegisterDeviceRequest = req.body;
    const deviceToken = String(req.headers["x-device-token"]).trim();
    const lastSeenAt = new Date();

    // create the device, or refresh it when the token is already registered
    const result = await DeviceTokenModel.updateOne(
      { token: deviceToken },
      { adminId, platform: input.platform, lastSeenAt },
      { upsert: true, runValidators: true },
    );

    return res.status(result.upsertedCount > 0 ? 201 : 200).json({
      success: true,
      data: {
        platform: input.platform,
        lastSeenAt: lastSeenAt.toISOString(),
      },
    });
  },
);

//------------------------------------------ removeDevice ------------------------------------------------
export const removeDevice = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const adminId = getAuthenticatedAdmin(req).id;
    const deviceToken = String(req.headers["x-device-token"]).trim();

    // delete device
    const deleted = await DeviceTokenModel.findOneAndDelete({
      token: deviceToken,
      adminId,
    });
    if (!deleted) {
      return next(new AppError("errors.device.notFound", 404));
    }

    return res.status(200).json({ success: true, message: "Device removed" });
  },
);
