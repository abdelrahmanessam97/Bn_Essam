import type { NextFunction, Request, Response } from "express";
import { LanguageModel, type LanguageDocument } from "../../db/models/index.js";
import {
  resolveTranslatorCode,
  translateCatalog,
  translatorLanguages,
} from "../../service/translate.js";
import {
  capitalizeFirst,
  englishMessages,
  getDefaultLanguage,
  refreshTranslationCache,
  translate,
} from "../../utils/i18n/index.js";
import { websiteTranslations } from "../../utils/i18n/website.js";
import { emitContentUpdated } from "../../sockets/index.js";
import {
  AppError,
  asyncHandler,
  buildPagination,
  getPageParams,
  type PageParams,
} from "../../utils/index.js";
import type {
  CreateLanguageRequest,
  LanguageData,
  LanguageOption,
  LanguageResponse,
  LanguagesListResponse,
  UpdateLanguageRequest,
} from "./languages.types.js";

function toLanguageData(doc: LanguageDocument): LanguageData {
  return {
    id: doc.id,
    code: doc.code,
    name: doc.name,
    nativeName: doc.nativeName,
    direction: doc.direction,
    isDefault: doc.isDefault,
    enabled: doc.enabled,
    translations: doc.translations ?? {},
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

const RTL_LANGUAGES = new Set([
  "ar", "he", "iw", "fa", "ur", "ps", "sd", "ug", "yi", "dv", "ckb", "bal",
]);

function detectDirection(code: string): "ltr" | "rtl" {
  const [base = code, variant] = code.split("-");
  if (variant === "arab" || variant === "nkoo") return "rtl";
  if (variant === "latn") return "ltr";
  return RTL_LANGUAGES.has(base) ? "rtl" : "ltr";
}

function getIntlName(code: string, locale: string): string | undefined {
  try {
    if (Intl.DisplayNames.supportedLocalesOf([locale]).length === 0) {
      return undefined;
    }
    const names = new Intl.DisplayNames([locale], {
      type: "language",
      fallback: "none",
    });
    const name = names.of(code);
    return name && capitalizeFirst(name);
  } catch {
    // the code isn't a language tag that Intl recognizes
    return undefined;
  }
}

function describeLanguage(code: string): Omit<LanguageOption, "added"> {
  const name = translatorLanguages.get(code) ?? getIntlName(code, "en") ?? code;
  return {
    code,
    name,
    nativeName: getIntlName(code, code) ?? name,
    direction: detectDirection(code),
  };
}

async function loadEnglishCatalog(): Promise<Record<string, string>> {
  const english = await LanguageModel.findOne({ code: "en" }).lean();
  return {
    ...englishMessages,
    ...websiteTranslations.en,
    ...(english?.translations ?? {}),
  };
}

async function autoTranslateMissing(
  code: string,
  current: Record<string, string>,
): Promise<{ translations: Record<string, string>; warning?: string }> {
  const target = resolveTranslatorCode(code);
  if (!target) {
    return {
      translations: current,
      warning: "errors.language.translateUnsupported",
    };
  }

  try {
    const missing = pickMissing(await loadEnglishCatalog(), current);
    const automatic = await translateCatalog(missing, target);
    return { translations: { ...current, ...automatic } };
  } catch (error) {
    console.error(`Automatic translation to "${code}" failed:`, error);
    return {
      translations: current,
      warning: "errors.language.translateFailed",
    };
  }
}

function pickMissing(
  source: Record<string, string>,
  current: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(source).filter(([key]) => !current[key]?.trim()),
  );
}

export async function loadLanguages(
  params: PageParams,
): Promise<LanguagesListResponse> {
  const [docs, total] = await Promise.all([
    LanguageModel.find()
      .select("-translations")
      .sort({ isDefault: -1, code: 1, _id: 1 })
      .skip(params.skip)
      .limit(params.limit),
    LanguageModel.countDocuments(),
  ]);
  return {
    success: true,
    data: docs.map((doc) => {
      const { translations: _translations, ...summary } = toLanguageData(doc);
      return summary;
    }),
    pagination: buildPagination(params, total),
  };
}

// The public website needs the translations of every enabled language.
export async function loadEnabledLanguages(
  params: PageParams,
): Promise<LanguagesListResponse<LanguageData>> {
  const query = { enabled: { $ne: false } };
  const [docs, total] = await Promise.all([
    LanguageModel.find(query)
      .sort({ isDefault: -1, code: 1, _id: 1 })
      .skip(params.skip)
      .limit(params.limit),
    LanguageModel.countDocuments(query),
  ]);
  return {
    success: true,
    data: docs.map(toLanguageData),
    pagination: buildPagination(params, total),
  };
}

export async function loadLanguageByCode(
  code: string,
): Promise<LanguageResponse> {
  const normalized = code.toLowerCase().trim();
  const doc = await LanguageModel.findOne({ code: normalized });
  if (!doc) {
    throw new AppError("errors.language.notFound", 404);
  }
  return { success: true, data: toLanguageData(doc) };
}

//------------------------------------------ listLanguages ------------------------------------------------
export const listLanguages = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await loadLanguages(getPageParams(req.query));
    return res.status(200).json(result);
  },
);

//------------------------------------------ listLanguageOptions ------------------------------------------------
export const listLanguageOptions = asyncHandler(
  async (req: Request, res: Response) => {
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().toLowerCase()
        : "";

    // get languages that were already added
    const addedCodes = new Set<string>(await LanguageModel.distinct("code"));

    const options: LanguageOption[] = [...translatorLanguages.keys()]
      .map((code) => ({
        ...describeLanguage(code),
        added: addedCodes.has(code),
      }))
      .filter((option) =>
        [option.code, option.name, option.nativeName].some((text) =>
          text.toLowerCase().includes(search),
        ),
      )
      .sort((a, b) => a.name.localeCompare(b.name, "en"));

    // return the full list unless a page was requested
    if (req.query.page === undefined && req.query.limit === undefined) {
      return res.status(200).json({ success: true, data: options });
    }
    const params = getPageParams(req.query);
    return res.status(200).json({
      success: true,
      data: options.slice(params.skip, params.skip + params.limit),
      pagination: buildPagination(params, options.length),
    });
  },
);

//------------------------------------------ getLanguageByCode ------------------------------------------------
export const getLanguageByCode = asyncHandler(
  async (req: Request, res: Response) => {
    const { code } = req.params;
    const result = await loadLanguageByCode(String(code));
    return res.status(200).json(result);
  },
);

//------------------------------------------ createLanguage ------------------------------------------------
export const createLanguage = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const input: CreateLanguageRequest = req.body;
    const code = input.code.toLowerCase().trim();

    // check if language exists
    const existing = await LanguageModel.findOne({ code });
    if (existing) {
      const message = "errors.language.codeExists";
      return next(
        new AppError(message, 409, [{ field: "code", message }], {
          value: code,
        }),
      );
    }

    // check if language is supported, unless translations were written by hand
    const provided = input.translations ?? {};
    const target = resolveTranslatorCode(code);
    if (!target && !Object.values(provided).some((text) => text.trim())) {
      const message = "errors.language.codeUnsupported";
      return next(
        new AppError(message, 400, [{ field: "code", message }], {
          value: code,
        }),
      );
    }

    // create language first so a slow translator cannot drop the new record
    const defaults = describeLanguage(code);
    const doc = await LanguageModel.create({
      code,
      name: input.name ?? defaults.name,
      nativeName: input.nativeName ?? defaults.nativeName,
      direction: input.direction ?? defaults.direction,
      enabled: input.enabled ?? true,
      translations: provided,
    });

    const translated = await autoTranslateMissing(code, provided);
    if (
      Object.keys(translated.translations).length > Object.keys(provided).length
    ) {
      doc.translations = translated.translations;
      doc.markModified("translations");
      await doc.save();
    }

    await refreshTranslationCache();
    emitContentUpdated({
      resource: "languages",
      updatedAt: new Date().toISOString(),
    });
    return res.status(201).json({
      success: true,
      ...(translated.warning && {
        message: translate(
          req.language ?? getDefaultLanguage(),
          translated.warning,
        ),
      }),
      data: toLanguageData(doc),
    });
  },
);

//------------------------------------------ translateLanguage ------------------------------------------------
export const translateLanguage = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const code = String(req.params.code).toLowerCase().trim();

    // get language
    const existing = await LanguageModel.findOne({ code }).lean();
    if (!existing) {
      return next(new AppError("errors.language.notFound", 404));
    }
    const target = resolveTranslatorCode(code);
    if (!target) {
      return next(new AppError("errors.language.translateUnsupported", 400));
    }

    // translate missing text
    const missing = pickMissing(
      await loadEnglishCatalog(),
      existing.translations ?? {},
    );
    let automatic: Record<string, string>;
    try {
      automatic = await translateCatalog(missing, target);
    } catch (error) {
      console.error(`Automatic translation to "${code}" failed:`, error);
      return next(new AppError("errors.language.translateFailed", 502));
    }

    // reload the language to keep edits made while translating
    const doc = await LanguageModel.findOne({ code });
    if (!doc) {
      return next(new AppError("errors.language.notFound", 404));
    }
    const current = doc.translations ?? {};
    const added = pickMissing(automatic, current);
    doc.translations = { ...current, ...added };
    doc.markModified("translations");
    await doc.save();

    await refreshTranslationCache();
    emitContentUpdated({
      resource: "languages",
      updatedAt: new Date().toISOString(),
    });
    return res.status(200).json({
      success: true,
      message: `${Object.keys(added).length} translations added`,
      data: toLanguageData(doc),
    });
  },
);

//------------------------------------------ updateLanguage ------------------------------------------------
export const updateLanguage = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { code } = req.params;
    const input: UpdateLanguageRequest = req.body;
    const normalized = String(code).toLowerCase().trim();

    // get language
    const doc = await LanguageModel.findOne({ code: normalized });
    if (!doc) {
      return next(new AppError("errors.language.notFound", 404));
    }

    // update language
    if (input.name !== undefined) doc.name = input.name;
    if (input.nativeName !== undefined) doc.nativeName = input.nativeName;
    if (input.direction !== undefined) doc.direction = input.direction;
    if (input.enabled !== undefined) doc.enabled = input.enabled;
    if (input.translations !== undefined) {
      doc.translations = { ...(doc.translations ?? {}), ...input.translations };
      doc.markModified("translations");
    }

    await doc.save();
    await refreshTranslationCache();
    emitContentUpdated({
      resource: "languages",
      updatedAt: new Date().toISOString(),
    });
    return res.status(200).json({ success: true, data: toLanguageData(doc) });
  },
);

//------------------------------------------ deleteLanguage ------------------------------------------------
export const deleteLanguage = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { code } = req.params;
    const normalized = String(code).toLowerCase().trim();

    // get language
    const doc = await LanguageModel.findOne({ code: normalized });
    if (!doc) {
      return next(new AppError("errors.language.notFound", 404));
    }
    if (doc.isDefault) {
      return next(new AppError("errors.language.defaultDelete", 400));
    }

    // delete language
    await doc.deleteOne();
    await refreshTranslationCache();
    emitContentUpdated({
      resource: "languages",
      updatedAt: new Date().toISOString(),
    });
    return res.status(200).json({
      success: true,
      message: `Language "${normalized}" deleted`,
    });
  },
);
