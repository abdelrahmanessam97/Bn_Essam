import type { NextFunction, Request, Response } from "express";
import {
  AdminModel,
  MessageModel,
  NotificationModel,
  type MessageDocument,
} from "../../db/models/index.js";
import { buildContactMessageEmail } from "../../service/emailTemplate.js";
import { sendEmail } from "../../service/sendEmail.js";
import {
  AppError,
  asyncHandler,
  buildPagination,
  getPageParams,
  type PageParams,
} from "../../utils/index.js";
import { notifyNewMessage } from "../notifications/notifications.service.js";
import type {
  MessageData,
  MessagesListResponse,
  SubmitMessageRequest,
  UpdateMessageReadRequest,
} from "./messages.types.js";

function toMessageData(doc: MessageDocument): MessageData {
  return {
    id: doc.id,
    name: doc.name,
    email: doc.email,
    subject: doc.subject,
    message: doc.message,
    read: doc.read,
    readAt: doc.readAt?.toISOString() ?? null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

async function loadMessages(
  filters: { read?: boolean },
  params: PageParams,
): Promise<MessagesListResponse> {
  const query = filters.read === undefined ? {} : { read: filters.read };

  const [docs, total] = await Promise.all([
    MessageModel.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip(params.skip)
      .limit(params.limit),
    MessageModel.countDocuments(query),
  ]);
  return {
    success: true,
    data: docs.map(toMessageData),
    pagination: buildPagination(params, total),
  };
}

async function emailAdmins(message: MessageDocument): Promise<void> {
  try {
    const admins = await AdminModel.find({
      "notificationPreferences.email": { $ne: false },
    });
    const content = buildContactMessageEmail(message);
    const results = await Promise.allSettled(
      admins.map((admin) =>
        sendEmail({ to: admin.email, replyTo: message.email, ...content }),
      ),
    );
    for (const result of results) {
      if (result.status === "rejected") {
        console.error("Contact message email failed:", result.reason);
      }
    }
  } catch (error) {
    console.error("Contact message email failed:", error);
  }
}

//------------------------------------------ submitMessage ------------------------------------------------
export const submitMessage = asyncHandler(
  async (req: Request, res: Response) => {
    const input: SubmitMessageRequest = req.body;

    // save message
    const doc = await MessageModel.create({
      name: input.name,
      email: input.email,
      subject: input.subject,
      message: input.message,
    });

    // store the notification, but do not make the visitor wait for the email
    void emailAdmins(doc);
    await notifyNewMessage(doc);

    return res.status(201).json({
      success: true,
      message: "Your message has been sent",
    });
  },
);

//------------------------------------------ listMessages ------------------------------------------------
export const listMessages = asyncHandler(
  async (req: Request, res: Response) => {
    const read =
      req.query.read === "true"
        ? true
        : req.query.read === "false"
          ? false
          : undefined;

    const result = await loadMessages({ read }, getPageParams(req.query));
    return res.status(200).json(result);
  },
);

//------------------------------------------ getMessage ------------------------------------------------
export const getMessage = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    // get message
    const doc = await MessageModel.findById(String(id));
    if (!doc) {
      return next(new AppError("errors.message.notFound", 404));
    }

    return res.status(200).json({ success: true, data: toMessageData(doc) });
  },
);

//------------------------------------------ updateMessageRead ------------------------------------------------
export const updateMessageRead = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const input: UpdateMessageReadRequest = req.body;

    // get message
    const doc = await MessageModel.findById(String(id));
    if (!doc) {
      return next(new AppError("errors.message.notFound", 404));
    }

    // update read state
    if (doc.read !== input.read) {
      doc.read = input.read;
      doc.readAt = input.read ? new Date() : null;
      await doc.save();
    }

    return res.status(200).json({ success: true, data: toMessageData(doc) });
  },
);

//------------------------------------------ deleteMessage ------------------------------------------------
export const deleteMessage = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    // delete message
    const deleted = await MessageModel.findByIdAndDelete(String(id));
    if (!deleted) {
      return next(new AppError("errors.message.notFound", 404));
    }

    // keep the notifications, without a link to the deleted message
    await NotificationModel.updateMany(
      { messageId: deleted._id },
      { messageId: null },
    );

    return res.status(200).json({ success: true, message: "Message deleted" });
  },
);

//------------------------------------------ deleteAllMessages ------------------------------------------------
export const deleteAllMessages = asyncHandler(
  async (_req: Request, res: Response) => {
    // delete every inbox message
    const result = await MessageModel.deleteMany({});

    // keep the notifications, without a link to the deleted messages
    await NotificationModel.updateMany(
      { messageId: { $ne: null } },
      { messageId: null },
    );

    return res.status(200).json({
      success: true,
      message: "All messages deleted",
      data: { deletedCount: result.deletedCount },
    });
  },
);
