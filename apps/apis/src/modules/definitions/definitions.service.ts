import type { NextFunction, Request, Response } from "express";
import {
  DefinitionModel,
  type DefinitionDocument,
} from "../../db/models/index.js";
import {
  AppError,
  asyncHandler,
  buildPagination,
  getPageParams,
  type PageParams,
} from "../../utils/index.js";
import type {
  CreateDefinitionRequest,
  DefinitionData,
  DefinitionsListResponse,
  UpdateDefinitionRequest,
} from "./definitions.types.js";

function toDefinitionData(doc: DefinitionDocument): DefinitionData {
  return {
    id: doc.id,
    category: doc.category,
    key: doc.key,
    label: doc.label,
    meta: doc.meta,
    value: doc.value,
    active: doc.active,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function loadDefinitions(
  filters: { category?: string; activeOnly?: boolean },
  params: PageParams,
): Promise<DefinitionsListResponse> {
  const query: Record<string, unknown> = {};
  if (filters.category) query.category = filters.category;
  if (filters.activeOnly) query.active = { $ne: false };

  const [docs, total] = await Promise.all([
    DefinitionModel.find(query)
      .sort({ category: 1, key: 1, _id: 1 })
      .skip(params.skip)
      .limit(params.limit),
    DefinitionModel.countDocuments(query),
  ]);
  return {
    success: true,
    data: docs.map(toDefinitionData),
    pagination: buildPagination(params, total),
  };
}

//------------------------------------------ listDefinitions ------------------------------------------------
export const listDefinitions = asyncHandler(
  async (req: Request, res: Response) => {
    const category =
      typeof req.query.category === "string" ? req.query.category : undefined;
    const result = await loadDefinitions(
      { category },
      getPageParams(req.query),
    );
    return res.status(200).json(result);
  },
);

//------------------------------------------ createDefinition ------------------------------------------------
export const createDefinition = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const input: CreateDefinitionRequest = req.body;

    // check if definition exists
    const existing = await DefinitionModel.findOne({ key: input.key });
    if (existing) {
      const message = "errors.definition.keyExists";
      return next(
        new AppError(message, 409, [{ field: "key", message }], {
          value: input.key,
        }),
      );
    }

    // create definition
    const doc = await DefinitionModel.create({
      category: input.category,
      key: input.key,
      label: input.label,
      meta: input.meta ?? "",
      value: input.value ?? null,
      active: input.active ?? true,
    });

    return res.status(201).json({ success: true, data: toDefinitionData(doc) });
  },
);

//------------------------------------------ updateDefinition ------------------------------------------------
export const updateDefinition = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const input: UpdateDefinitionRequest = req.body;

    // get definition
    const doc = await DefinitionModel.findById(String(id));
    if (!doc) {
      return next(new AppError("errors.definition.notFound", 404));
    }

    // check duplicate key
    if (input.key && input.key !== doc.key) {
      const duplicate = await DefinitionModel.findOne({ key: input.key });
      if (duplicate) {
        const message = "errors.definition.keyExists";
        return next(
          new AppError(message, 409, [{ field: "key", message }], {
            value: input.key,
          }),
        );
      }
      doc.key = input.key;
    }

    // update definition
    if (input.category !== undefined) doc.category = input.category;
    if (input.label !== undefined) doc.label = input.label;
    if (input.meta !== undefined) doc.meta = input.meta;
    if (input.value !== undefined) doc.value = input.value || null;
    if (input.active !== undefined) doc.active = input.active;

    await doc.save();
    return res.status(200).json({ success: true, data: toDefinitionData(doc) });
  },
);

//------------------------------------------ deleteDefinition ------------------------------------------------
export const deleteDefinition = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    // delete definition
    const deleted = await DefinitionModel.findByIdAndDelete(String(id));
    if (!deleted) {
      return next(new AppError("errors.definition.notFound", 404));
    }

    return res.status(200).json({
      success: true,
      message: `Definition "${deleted.key}" deleted`,
    });
  },
);
