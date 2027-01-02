import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { ProjectModel, type ProjectDocument } from "../../db/models/index.js";
import { emitContentUpdated } from "../../sockets/index.js";
import {
  AppError,
  asyncHandler,
  buildPagination,
  getPageParams,
  type PageParams,
} from "../../utils/index.js";
import type {
  CreateProjectRequest,
  ProjectData,
  ProjectResponse,
  ProjectsListResponse,
  ReorderProjectsRequest,
  UpdateProjectRequest,
} from "./projects.types.js";

function toProjectData(doc: ProjectDocument): ProjectData {
  return {
    id: doc.id,
    slug: doc.slug,
    idx: doc.idx,
    order: doc.order,
    visible: doc.visible,
    showImage: doc.showImage,
    title: doc.title,
    category: doc.category,
    description: doc.description,
    scope: doc.scope,
    highlights: doc.highlights,
    stack: doc.stack,
    coverUrl: doc.coverUrl,
    liveUrl: doc.liveUrl,
    repoUrl: doc.repoUrl,
    photos: doc.photos,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatIndex(order: number): string {
  return String(order + 1).padStart(3, "0");
}

export async function loadProjects(
  filters: { visible?: boolean; scope?: string },
  params: PageParams,
): Promise<ProjectsListResponse> {
  const query: Record<string, unknown> = {};
  if (filters.visible !== undefined) query.visible = filters.visible;
  if (filters.scope) query.scope = filters.scope;

  const [docs, total] = await Promise.all([
    ProjectModel.find(query)
      .sort({ order: 1, createdAt: 1, _id: 1 })
      .skip(params.skip)
      .limit(params.limit),
    ProjectModel.countDocuments(query),
  ]);
  return {
    success: true,
    data: docs.map(toProjectData),
    pagination: buildPagination(params, total),
  };
}

export async function loadProject(idOrSlug: string): Promise<ProjectResponse> {
  const doc = mongoose.isValidObjectId(idOrSlug)
    ? await ProjectModel.findById(idOrSlug)
    : await ProjectModel.findOne({ slug: idOrSlug.toLowerCase() });

  if (!doc) {
    throw new AppError("errors.project.notFound", 404);
  }
  return { success: true, data: toProjectData(doc) };
}

//------------------------------------------ listProjects ------------------------------------------------
export const listProjects = asyncHandler(
  async (req: Request, res: Response) => {
    const visible =
      req.query.visible === "true"
        ? true
        : req.query.visible === "false"
          ? false
          : undefined;
    const scope =
      typeof req.query.scope === "string" ? req.query.scope : undefined;

    const result = await loadProjects(
      { visible, scope },
      getPageParams(req.query),
    );
    return res.status(200).json(result);
  },
);

//------------------------------------------ getProject ------------------------------------------------
export const getProject = asyncHandler(async (req: Request, res: Response) => {
  const { idOrSlug } = req.params;
  const result = await loadProject(String(idOrSlug));
  return res.status(200).json(result);
});

//------------------------------------------ createProject ------------------------------------------------
export const createProject = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const input: CreateProjectRequest = req.body;
    const slug = input.slug || slugify(input.title.en);

    // check if project exists
    const existing = await ProjectModel.findOne({ slug });
    if (existing) {
      const message = "errors.project.slugExists";
      return next(
        new AppError(message, 409, [{ field: "slug", message }], {
          value: slug,
        }),
      );
    }

    // create project
    const count = await ProjectModel.countDocuments();
    const doc = await ProjectModel.create({
      slug,
      idx: formatIndex(count),
      order: count,
      visible: input.visible ?? true,
      showImage: input.showImage ?? true,
      title: input.title,
      category: input.category ?? { en: "" },
      description: input.description ?? { en: "" },
      scope: input.scope ?? "Web App / Next.js",
      highlights: input.highlights ?? [],
      stack: input.stack ?? [],
      coverUrl: input.coverUrl || null,
      liveUrl: input.liveUrl || null,
      repoUrl: input.repoUrl || null,
      photos: input.photos ?? [],
    });

    emitContentUpdated({
      resource: "projects",
      updatedAt: new Date().toISOString(),
    });
    return res.status(201).json({ success: true, data: toProjectData(doc) });
  },
);

//------------------------------------------ updateProject ------------------------------------------------
export const updateProject = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    const input: UpdateProjectRequest = req.body;

    // get project
    const doc = await ProjectModel.findById(String(id));
    if (!doc) {
      return next(new AppError("errors.project.notFound", 404));
    }

    // check duplicate slug
    if (input.slug && input.slug !== doc.slug) {
      const duplicate = await ProjectModel.findOne({ slug: input.slug });
      if (duplicate) {
        const message = "errors.project.slugExists";
        return next(
          new AppError(message, 409, [{ field: "slug", message }], {
            value: input.slug,
          }),
        );
      }
      doc.slug = input.slug;
    }

    // update project
    if (input.visible !== undefined) doc.visible = input.visible;
    if (input.showImage !== undefined) doc.showImage = input.showImage;
    if (input.title !== undefined) {
      doc.title = { ...doc.title, ...input.title };
      doc.markModified("title");
    }
    if (input.category !== undefined) {
      doc.category = { ...doc.category, ...input.category };
      doc.markModified("category");
    }
    if (input.description !== undefined) {
      doc.description = { ...doc.description, ...input.description };
      doc.markModified("description");
    }
    if (input.scope !== undefined) doc.scope = input.scope;
    if (input.highlights !== undefined) doc.highlights = input.highlights;
    if (input.stack !== undefined) doc.stack = input.stack;
    if (input.coverUrl !== undefined) doc.coverUrl = input.coverUrl || null;
    if (input.liveUrl !== undefined) doc.liveUrl = input.liveUrl || null;
    if (input.repoUrl !== undefined) doc.repoUrl = input.repoUrl || null;
    if (input.photos !== undefined) doc.photos = input.photos;

    await doc.save();
    emitContentUpdated({
      resource: "projects",
      updatedAt: new Date().toISOString(),
    });
    return res.status(200).json({ success: true, data: toProjectData(doc) });
  },
);

//------------------------------------------ reorderProjects ------------------------------------------------
export const reorderProjects = asyncHandler(
  async (req: Request, res: Response) => {
    const input: ReorderProjectsRequest = req.body;

    // get projects
    const docs = await ProjectModel.find().sort({ order: 1 });
    const orderMap = new Map(input.projectIds.map((id, index) => [id, index]));

    // update order
    let fallback = input.projectIds.length;
    const updates = docs.map((doc) => {
      const mapped = orderMap.get(doc.id);
      const nextOrder = mapped !== undefined ? mapped : fallback++;
      return ProjectModel.updateOne(
        { _id: doc._id },
        { order: nextOrder, idx: formatIndex(nextOrder) },
      );
    });

    await Promise.all(updates);

    // return every project in the new order
    const reordered = await ProjectModel.find().sort({
      order: 1,
      createdAt: 1,
      _id: 1,
    });
    emitContentUpdated({
      resource: "projects",
      updatedAt: new Date().toISOString(),
    });
    return res
      .status(200)
      .json({ success: true, data: reordered.map(toProjectData) });
  },
);

//------------------------------------------ deleteProject ------------------------------------------------
export const deleteProject = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;

    // delete project
    const deleted = await ProjectModel.findByIdAndDelete(String(id));
    if (!deleted) {
      return next(new AppError("errors.project.notFound", 404));
    }

    emitContentUpdated({
      resource: "projects",
      updatedAt: new Date().toISOString(),
    });
    return res.status(200).json({
      success: true,
      message: `Project "${deleted.slug}" deleted`,
    });
  },
);
