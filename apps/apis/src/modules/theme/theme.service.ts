import type { NextFunction, Request, Response } from "express";
import {
  ThemeSettingsModel,
  type ThemeSettingsDocument,
} from "../../db/models/index.js";
import { emitContentUpdated } from "../../sockets/index.js";
import { AppError, asyncHandler } from "../../utils/index.js";
import type {
  ThemeResponse,
  ThemeSettingsData,
  UpdateThemeRequest,
} from "./theme.types.js";

function toThemeData(doc: ThemeSettingsDocument): ThemeSettingsData {
  return {
    activePreset: doc.activePreset,
    colors: doc.colors,
    presets: doc.presets,
    motion: doc.motion,
    scroll: doc.scroll,
    cursor: doc.cursor,
    scene3d: doc.scene3d,
    updatedAt: doc.updatedAt.toISOString(),
  };
}

async function getThemeDoc(): Promise<ThemeSettingsDocument> {
  const doc = await ThemeSettingsModel.findOne({ key: "main" });
  if (!doc) {
    throw new AppError("errors.theme.notInitialized", 404);
  }
  return doc;
}

export async function loadThemeSettings(): Promise<ThemeResponse> {
  const doc = await getThemeDoc();
  return { success: true, data: toThemeData(doc) };
}

//------------------------------------------ getThemeSettings ------------------------------------------------
export const getThemeSettings = asyncHandler(
  async (_req: Request, res: Response) => {
    const result = await loadThemeSettings();
    return res.status(200).json(result);
  },
);

//------------------------------------------ updateThemeSettings ------------------------------------------------
export const updateThemeSettings = asyncHandler(
  async (req: Request, res: Response) => {
    const input: UpdateThemeRequest = req.body;

    // get theme
    const doc = await getThemeDoc();

    // update theme
    if (input.activePreset !== undefined) doc.activePreset = input.activePreset;
    if (input.colors) {
      doc.colors = { ...doc.colors, ...input.colors };
    }
    if (input.motion) {
      doc.motion = { ...doc.motion, ...input.motion };
      doc.markModified("motion");
    }
    if (input.scroll) {
      doc.scroll = { ...doc.scroll, ...input.scroll };
      doc.markModified("scroll");
    }
    if (input.cursor) {
      doc.cursor = { ...doc.cursor, ...input.cursor };
      doc.markModified("cursor");
    }
    if (input.scene3d) {
      doc.scene3d = { ...doc.scene3d, ...input.scene3d };
      doc.markModified("scene3d");
    }

    await doc.save();
    emitContentUpdated({
      resource: "theme",
      updatedAt: doc.updatedAt.toISOString(),
    });
    return res.status(200).json({ success: true, data: toThemeData(doc) });
  },
);

//------------------------------------------ applyThemePreset ------------------------------------------------
export const applyThemePreset = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { presetId } = req.params;

    // get theme
    const doc = await getThemeDoc();
    const preset = doc.presets.find((item) => item.id === String(presetId));

    // check if preset exists
    if (!preset) {
      return next(new AppError("errors.theme.presetNotFound", 404));
    }

    // apply preset
    doc.activePreset = preset.id;
    doc.colors = { ...preset.colors };
    await doc.save();
    emitContentUpdated({
      resource: "theme",
      updatedAt: doc.updatedAt.toISOString(),
    });
    return res.status(200).json({ success: true, data: toThemeData(doc) });
  },
);
