import { LanguageModel } from "../../db/models/index.js";
import { builtInMessages, englishMessages, type TranslationCatalog } from "./messages.js";
import { websiteTranslations } from "./website.js";

export { arabicMessages, builtInMessages, englishMessages } from "./messages.js";

export type TranslationParams = Record<string, string | number>;

interface CachedLanguage {
  code: string;
  enabled: boolean;
  isDefault: boolean;
  translations: TranslationCatalog;
}

const FALLBACK_LANGUAGE = "en";

let languages: CachedLanguage[] = [];
let loaded = false;
let loading: Promise<void> | null = null;

function normalizeTranslations(value: unknown): TranslationCatalog {
  if (!value || typeof value !== "object") {
    return {};
  }

  const result: TranslationCatalog = {};
  for (const [key, text] of Object.entries(value as Record<string, unknown>)) {
    if (typeof text === "string") {
      result[key] = text;
    }
  }
  return result;
}

async function loadTranslations(): Promise<void> {
  const docs = await LanguageModel.find().lean();
  languages = docs.map((doc) => ({
    code: String(doc.code).toLowerCase(),
    enabled: doc.enabled !== false,
    isDefault: Boolean(doc.isDefault),
    translations: normalizeTranslations(doc.translations),
  }));
  loaded = true;
}

export async function refreshTranslationCache(): Promise<void> {
  if (loading) {
    await loading;
  }

  loading = (async () => {
    try {
      await loadTranslations();
    } catch (error) {
      console.error("Failed to load language translations:", error);
    } finally {
      loading = null;
    }
  })();

  await loading;
}

export async function ensureTranslationCache(): Promise<void> {
  if (!loaded) {
    await refreshTranslationCache();
  }
}

async function mergeCatalog(
  code: string,
  catalog: TranslationCatalog,
): Promise<void> {
  const doc = await LanguageModel.findOne({ code });
  if (!doc) {
    return;
  }

  const current = normalizeTranslations(doc.translations);
  const missing: TranslationCatalog = {};
  for (const [key, text] of Object.entries(catalog)) {
    if (typeof current[key] !== "string" || current[key]?.trim() === "") {
      missing[key] = text;
    }
  }

  if (Object.keys(missing).length > 0) {
    doc.translations = { ...current, ...missing };
    doc.markModified("translations");
    await doc.save();
  }
}

export async function mergeBuiltInTranslations(): Promise<void> {
  for (const [code, catalog] of Object.entries(builtInMessages)) {
    const doc = await LanguageModel.findOne({ code });
    if (!doc) {
      continue;
    }

    const current = normalizeTranslations(doc.translations);
    const missing: TranslationCatalog = {};
    for (const [key, text] of Object.entries(catalog)) {
      if (typeof current[key] !== "string" || current[key]?.trim() === "") {
        missing[key] = text;
      }
    }

    // replace the old reset-link wording when the stored text is still the previous default
    const outdated: Record<string, string> = {
      "errors.auth.resetTokenInvalid":
        code === "ar"
          ? "رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية. يرجى طلب رابط جديد."
          : "This password reset link is invalid or has expired. Please request a new one.",
      "fields.token": code === "ar" ? "رمز إعادة التعيين" : "reset token",
    };
    for (const [key, previous] of Object.entries(outdated)) {
      const next = catalog[key];
      if (current[key] === previous && typeof next === "string") {
        missing[key] = next;
      }
    }

    if (Object.keys(missing).length > 0) {
      doc.translations = { ...current, ...missing };
      doc.markModified("translations");
      await doc.save();
    }
  }

  for (const [code, catalog] of Object.entries(websiteTranslations)) {
    await mergeCatalog(code, catalog);
  }

  await refreshTranslationCache();
}

function findLanguage(code: string): CachedLanguage | undefined {
  return languages.find((language) => language.code === code);
}

function isEnabled(code: string): boolean {
  const language = findLanguage(code);
  if (language) {
    return language.enabled;
  }
  return languages.length === 0 && code in builtInMessages;
}

export function getDefaultLanguage(): string {
  const preferred = languages.find((language) => language.isDefault && language.enabled);
  if (preferred) {
    return preferred.code;
  }
  if (isEnabled(FALLBACK_LANGUAGE)) {
    return FALLBACK_LANGUAGE;
  }
  return languages.find((language) => language.enabled)?.code ?? FALLBACK_LANGUAGE;
}

function matchSupportedLanguage(candidate: string): string | null {
  const normalized = candidate.trim().toLowerCase().replace(/_/g, "-");
  if (!normalized || normalized === "*") {
    return null;
  }
  if (isEnabled(normalized)) {
    return normalized;
  }

  const base = normalized.split("-")[0];
  if (base && isEnabled(base)) {
    return base;
  }

  const regional = languages.find(
    (language) => language.enabled && language.code.split("-")[0] === normalized,
  );
  return regional?.code ?? null;
}

function parseAcceptLanguage(header: string): string[] {
  return header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...parameters] = part.trim().split(";");
      const qualityParameter = parameters.find((parameter) =>
        parameter.trim().startsWith("q="),
      );
      const quality = qualityParameter
        ? Number.parseFloat(qualityParameter.trim().slice(2))
        : 1;
      return {
        tag: tag.trim(),
        quality: Number.isFinite(quality) ? quality : 0,
        index,
      };
    })
    .filter((item) => item.tag && item.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index)
    .map((item) => item.tag);
}

export function resolveLanguage(
  queryLanguage: unknown,
  acceptLanguage: string | undefined,
): string {
  if (typeof queryLanguage === "string") {
    const matched = matchSupportedLanguage(queryLanguage);
    if (matched) {
      return matched;
    }
  }

  if (acceptLanguage) {
    for (const candidate of parseAcceptLanguage(acceptLanguage)) {
      const matched = matchSupportedLanguage(candidate);
      if (matched) {
        return matched;
      }
    }
  }

  return getDefaultLanguage();
}

function readCatalogValue(
  catalog: TranslationCatalog | undefined,
  key: string,
): string | undefined {
  const value = catalog?.[key];
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

function lookup(language: string, key: string): string | undefined {
  const defaultLanguage = getDefaultLanguage();
  const candidates = [language, defaultLanguage, FALLBACK_LANGUAGE];

  for (const candidate of candidates) {
    const stored = readCatalogValue(findLanguage(candidate)?.translations, key);
    if (stored) {
      return stored;
    }
    const builtIn = readCatalogValue(builtInMessages[candidate], key);
    if (builtIn) {
      return builtIn;
    }
  }

  return readCatalogValue(englishMessages, key);
}

function interpolate(template: string, params: TranslationParams): string {
  return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}

export function isTranslationKey(value: string): boolean {
  return /^(errors|fields)\.[A-Za-z0-9_.-]+$/.test(value);
}

export function translate(
  language: string,
  key: string,
  params: TranslationParams = {},
): string {
  const template = lookup(language, key) ?? key;
  return interpolate(template, params);
}

function humanizeFieldName(field: string): string {
  const last = field.split(".").filter((part) => !/^\d+$/.test(part)).pop() ?? field;
  return last
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .toLowerCase();
}

export function translateFieldLabel(language: string, field: string): string {
  const normalized = field
    .split(".")
    .filter((part) => !/^\d+$/.test(part))
    .join(".");

  const exact = lookup(language, `fields.${normalized}`);
  if (exact) {
    return exact;
  }

  const last = normalized.split(".").pop() ?? normalized;
  const byLastSegment = lookup(language, `fields.${last}`);
  if (byLastSegment) {
    return byLastSegment;
  }

  return humanizeFieldName(normalized);
}

export function translateMessage(
  language: string,
  message: string,
  params: TranslationParams = {},
): string {
  if (isTranslationKey(message)) {
    return translate(language, message, params);
  }
  return interpolate(message, params);
}

export function capitalizeFirst(text: string): string {
  if (!text) {
    return text;
  }
  return text.charAt(0).toUpperCase() + text.slice(1);
}
