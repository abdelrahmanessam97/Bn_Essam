import type { NextFunction, Request, Response } from "express";
import {
  SiteContentModel,
  type SiteContentDocument,
} from "../../db/models/index.js";
import { emitContentUpdated } from "../../sockets/index.js";
import { AppError, asyncHandler } from "../../utils/index.js";
import type {
  ContentResponse,
  ReorderSectionsRequest,
  SectionResponse,
  SiteContentData,
  UpdateContentRequest,
  UpdateSectionRequest,
} from "./content.types.js";

function toContentData(doc: SiteContentDocument): SiteContentData {
  const sortedSections = [...doc.sections].sort((a, b) => a.order - b.order);
  return {
    spacing: doc.spacing,
    sections: sortedSections,
    customText: doc.customText,
    heroVisual: doc.heroVisual,
    aboutAvatar: doc.aboutAvatar,
    capabilities: doc.capabilities,
    links: doc.links,
    updatedAt: doc.updatedAt.toISOString(),
  };
}

async function getContentDoc(): Promise<SiteContentDocument> {
  const doc = await SiteContentModel.findOne({ key: "main" });
  if (!doc) {
    throw new AppError("errors.content.notInitialized", 404);
  }
  return doc;
}

export async function loadSiteContent(): Promise<ContentResponse> {
  const doc = await getContentDoc();
  return { success: true, data: toContentData(doc) };
}

export async function loadContentSection(
  sectionId: string,
): Promise<SectionResponse> {
  const doc = await getContentDoc();
  const section = doc.sections.find((item) => item.id === sectionId);
  if (!section) {
    throw new AppError("errors.content.sectionNotFound", 404);
  }
  return { success: true, data: section };
}

//------------------------------------------ getSiteContent ------------------------------------------------
export const getSiteContent = asyncHandler(
  async (_req: Request, res: Response) => {
    const result = await loadSiteContent();
    return res.status(200).json(result);
  },
);

//------------------------------------------ getContentSection ------------------------------------------------
export const getContentSection = asyncHandler(
  async (req: Request, res: Response) => {
    const { sectionId } = req.params;
    const result = await loadContentSection(String(sectionId));
    return res.status(200).json(result);
  },
);

//------------------------------------------ updateSiteContent ------------------------------------------------
export const updateSiteContent = asyncHandler(
  async (req: Request, res: Response) => {
    const input: UpdateContentRequest = req.body;

    // get content
    const doc = await getContentDoc();

    // update content
    if (input.spacing !== undefined) doc.spacing = input.spacing;
    if (input.sections !== undefined) doc.sections = input.sections;
    if (input.capabilities !== undefined) doc.capabilities = input.capabilities;
    if (input.customText) {
      doc.customText = { ...doc.customText, ...input.customText };
      doc.markModified("customText");
    }
    if (input.heroVisual) {
      doc.heroVisual = { ...doc.heroVisual, ...input.heroVisual };
      doc.markModified("heroVisual");
    }
    if (input.aboutAvatar) {
      doc.aboutAvatar = { ...doc.aboutAvatar, ...input.aboutAvatar };
      doc.markModified("aboutAvatar");
    }
    if (input.links) {
      doc.links = { ...doc.links, ...input.links };
      doc.markModified("links");
    }

    await doc.save();
    emitContentUpdated({
      resource: "content",
      updatedAt: doc.updatedAt.toISOString(),
    });
    return res.status(200).json({ success: true, data: toContentData(doc) });
  },
);

//------------------------------------------ updateContentSection ------------------------------------------------
export const updateContentSection = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { sectionId } = req.params;
    const input: UpdateSectionRequest = req.body;

    // get content
    const doc = await getContentDoc();
    const section = doc.sections.find((item) => item.id === String(sectionId));

    // check if section exists
    if (!section) {
      return next(new AppError("errors.content.sectionNotFound", 404));
    }

    // update section
    if (input.label !== undefined) section.label = input.label;
    if (input.visible !== undefined) section.visible = input.visible;
    if (input.order !== undefined) section.order = input.order;
    if (input.paddingY !== undefined) section.paddingY = input.paddingY;
    if (input.fields !== undefined) {
      section.fields = { ...section.fields, ...input.fields };
    }

    doc.markModified("sections");
    await doc.save();
    emitContentUpdated({
      resource: "content",
      updatedAt: doc.updatedAt.toISOString(),
    });
    return res.status(200).json({ success: true, data: section });
  },
);

//------------------------------------------ reorderContentSections ------------------------------------------------
export const reorderContentSections = asyncHandler(
  async (req: Request, res: Response) => {
    const input: ReorderSectionsRequest = req.body;

    // get content
    const doc = await getContentDoc();
    const orderMap = new Map(input.sectionIds.map((id, index) => [id, index]));

    // update order
    let fallbackOrder = input.sectionIds.length;
    for (const section of doc.sections) {
      const mapped = orderMap.get(section.id);
      section.order = mapped !== undefined ? mapped : fallbackOrder++;
    }

    doc.sections.sort((a, b) => a.order - b.order);
    doc.markModified("sections");
    await doc.save();
    emitContentUpdated({
      resource: "content",
      updatedAt: doc.updatedAt.toISOString(),
    });
    return res.status(200).json({ success: true, data: toContentData(doc) });
  },
);
