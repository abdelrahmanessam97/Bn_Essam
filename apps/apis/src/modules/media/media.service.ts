import type { NextFunction, Request, Response } from "express";
import {
  MediaModel,
  type MediaDocument,
  type MediaKind,
} from "../../db/models/index.js";
import {
  deleteFromCloudinary,
  uploadBufferToCloudinary,
} from "../../service/cloudinary.js";
import {
  AppError,
  asyncHandler,
  buildPagination,
  getPageParams,
  type PageParams,
} from "../../utils/index.js";
import { emitContentUpdated } from "../../sockets/index.js";
import type {
  MediaData,
  MediaListResponse,
  UploadMediaBody,
} from "./media.types.js";

const IMAGE_MIME_PREFIXES = ["image/"];

function toMediaData(doc: MediaDocument): MediaData {
  return {
    id: doc.id,
    kind: doc.kind,
    originalName: doc.originalName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    url: doc.url,
    publicId: doc.publicId,
    resourceType: doc.resourceType,
    width: doc.width,
    height: doc.height,
    alt: doc.alt,
    isActiveResume: doc.isActiveResume,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function loadMedia(
  kind: MediaKind | undefined,
  params: PageParams,
): Promise<MediaListResponse> {
  const filter = kind ? { kind } : {};
  const [docs, total] = await Promise.all([
    MediaModel.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(params.skip)
      .limit(params.limit),
    MediaModel.countDocuments(filter),
  ]);
  return {
    success: true,
    data: docs.map(toMediaData),
    pagination: buildPagination(params, total),
  };
}

export async function loadActiveResume(): Promise<{
  success: true;
  data: MediaData | null;
}> {
  const doc = await MediaModel.findOne({
    kind: "resume",
    isActiveResume: true,
  }).sort({ createdAt: -1 });
  return { success: true, data: doc ? toMediaData(doc) : null };
}

//------------------------------------------ listMedia ------------------------------------------------
export const listMedia = asyncHandler(async (req: Request, res: Response) => {
  const kind =
    typeof req.query.kind === "string"
      ? (req.query.kind as MediaKind)
      : undefined;
  const result = await loadMedia(kind, getPageParams(req.query));
  return res.status(200).json(result);
});

//------------------------------------------ getActiveResume ------------------------------------------------
export const getActiveResume = asyncHandler(
  async (_req: Request, res: Response) => {
    const result = await loadActiveResume();
    return res.status(200).json(result);
  },
);

//------------------------------------------ uploadMedia ------------------------------------------------
export const uploadMedia = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const file = req.file;
    const body: UploadMediaBody = req.body;

    // check if file exists
    if (!file) {
      return next(
        new AppError("errors.media.fileRequired", 400, [
          { field: "file", message: "errors.media.fileRequired" },
        ]),
      );
    }

    const kind: MediaKind = body.kind ?? "image";
    const isImageKind = kind !== "resume";
    const isImageMime = IMAGE_MIME_PREFIXES.some((prefix) =>
      file.mimetype.startsWith(prefix),
    );

    // check file type
    if (isImageKind && !isImageMime) {
      const message = "errors.media.unsupportedType";
      return next(new AppError(message, 400, [{ field: "file", message }]));
    }

    // upload file
    const uploaded = await uploadBufferToCloudinary(file.buffer, {
      folder: `profile2/${kind}`,
      resourceType: kind === "resume" ? "raw" : "auto",
    });

    if (kind === "resume") {
      await MediaModel.updateMany(
        { kind: "resume", isActiveResume: true },
        { isActiveResume: false },
      );
    }

    // save media
    const doc = await MediaModel.create({
      kind,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      url: uploaded.url,
      publicId: uploaded.publicId,
      resourceType: uploaded.resourceType,
      width: uploaded.width,
      height: uploaded.height,
      alt: body.alt ?? "",
      isActiveResume: kind === "resume",
    });

    emitContentUpdated({
      resource: "media",
      updatedAt: new Date().toISOString(),
    });
    return res.status(201).json({ success: true, data: toMediaData(doc) });
  },
);

//------------------------------------------ deleteMedia ------------------------------------------------
export const deleteMedia = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    // get media
    const doc = await MediaModel.findById(String(id));
    if (!doc) {
      return next(new AppError("errors.media.notFound", 404));
    }

    // delete uploaded file
    try {
      await deleteFromCloudinary(doc.publicId, doc.resourceType);
    } catch {
      // Continue removing DB record even if remote asset was already deleted
    }

    await doc.deleteOne();
    emitContentUpdated({
      resource: "media",
      updatedAt: new Date().toISOString(),
    });
    return res.status(200).json({
      success: true,
      message: `Media "${doc.originalName}" deleted`,
    });
  },
);
