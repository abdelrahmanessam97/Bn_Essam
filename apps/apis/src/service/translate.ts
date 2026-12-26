import { languages, translate } from "google-translate-api-x";

const BATCH_SIZE = 50;
const REQUEST_TIMEOUT_MS = 15_000;
const PLACEHOLDER = /\{\{.*?\}\}/g;

const CODE_ALIASES: Record<string, string> = {
  zh: "zh-CN",
  "zh-sg": "zh-CN",
  "zh-hk": "zh-TW",
  "zh-mo": "zh-TW",
  nb: "no",
  nn: "no",
  jv: "jw",
};

// The translator still uses these outdated codes.
const STANDARD_CODES: Record<string, string> = { iw: "he", jw: "jv" };

const supportedCodes = new Map(
  Object.keys(languages)
    .filter((code) => code !== "auto")
    .map((code) => [code.toLowerCase(), code]),
);

// Every supported language as lowercase code -> English name.
export const translatorLanguages: ReadonlyMap<string, string> = new Map(
  Object.entries(languages)
    .filter(([code]) => code !== "auto")
    .map(([code, name]) => {
      const normalized = code.toLowerCase();
      return [STANDARD_CODES[normalized] ?? normalized, String(name)];
    }),
);

// Maps codes such as "es-mx" to the closest code the translator supports.
export function resolveTranslatorCode(code: string): string | null {
  const normalized = code.trim().toLowerCase();
  const base = normalized.split("-")[0] ?? normalized;
  return (
    CODE_ALIASES[normalized] ??
    supportedCodes.get(normalized) ??
    CODE_ALIASES[base] ??
    supportedCodes.get(base) ??
    (base === "he" ? "iw" : null)
  );
}

export async function translateCatalog(
  source: Record<string, string>,
  target: string,
): Promise<Record<string, string>> {
  const entries = Object.entries(source).filter(([, text]) => text.trim());
  if (target === "en") {
    return Object.fromEntries(entries);
  }

  const result: Record<string, string> = {};

  for (let start = 0; start < entries.length; start += BATCH_SIZE) {
    const batch = entries.slice(start, start + BATCH_SIZE);

    // number the placeholders so their names aren't translated
    const texts = batch.map(([, text]) => {
      let index = 0;
      return text.replace(PLACEHOLDER, () => `{{${index++}}}`);
    });

    const translated = await translate(texts, {
      from: "en",
      to: target,
      rejectOnPartialFail: false,
      requestOptions: { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    });

    batch.forEach(([key, original], position) => {
      const text = translated[position]?.text;
      if (!text?.trim()) return;

      const placeholders = original.match(PLACEHOLDER) ?? [];
      const restored = text.replace(
        /\{\{\s*(\d+)\s*\}\}/g,
        (match, index: string) => placeholders[Number(index)] ?? match,
      );

      // leave out damaged text so lookups fall back to the default language
      if (placeholders.every((placeholder) => restored.includes(placeholder))) {
        result[key] = restored;
      }
    });
  }

  return result;
}
