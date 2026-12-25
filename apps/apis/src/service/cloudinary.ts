import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { env } from "../config/env.js";
import { AppError } from "../utils/index.js";

let isConfigured = false;

function ensureCloudinaryConfigured(): void {
  if (
    !env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  ) {
    console.error(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
    );
    throw new AppError("errors.upload.unavailable", 500);
  }

  if (!isConfigured) {
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
    });
    isConfigured = true;
  }
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  resourceType: string;
  width: number | null;
  height: number | null;
}

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  options: { folder: string; resourceType?: "auto" | "image" | "raw" },
): Promise<CloudinaryUploadResult> {
  ensureCloudinaryConfigured();

  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder,
        resource_type: options.resourceType ?? "auto",
      },
      (error, uploadResult) => {
        if (error || !uploadResult) {
          if (error) {
            console.error("Cloudinary upload failed:", error);
          }
          reject(new AppError("errors.upload.providerFailed", 502));
          return;
        }
        resolve(uploadResult);
      },
    );
    stream.end(buffer);
  });

  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType: result.resource_type,
    width: typeof result.width === "number" ? result.width : null,
    height: typeof result.height === "number" ? result.height : null,
  };
}

export async function deleteFromCloudinary(
  publicId: string,
  resourceType = "image",
): Promise<void> {
  if (
    !env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  ) {
    return;
  }
  ensureCloudinaryConfigured();
  await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
  });
}
