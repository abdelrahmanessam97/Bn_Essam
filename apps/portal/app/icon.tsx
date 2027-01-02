import { ImageResponse } from "next/og";
import {
  DEFAULT_THEME_COLORS,
  buildBrandLogoSvg,
} from "@/lib/themeDom";
import type { ThemeColors } from "@/types/api";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
).replace(/\/+$/, "");

export const size = { width: 192, height: 192 };
export const contentType = "image/png";

async function fetchStudioTheme(): Promise<ThemeColors> {
  try {
    const response = await fetch(`${API_BASE}/web/theme`, { cache: "no-store" });
    if (!response.ok) return DEFAULT_THEME_COLORS;
    const payload = (await response.json()) as {
      data?: { colors?: ThemeColors };
    };
    const colors = payload.data?.colors;
    if (
      !colors?.bg ||
      !colors.surface ||
      !colors.ink ||
      !colors.muted ||
      !colors.border ||
      !colors.accent
    ) {
      return DEFAULT_THEME_COLORS;
    }
    return colors;
  } catch {
    return DEFAULT_THEME_COLORS;
  }
}

async function fetchStudioLogo(): Promise<string | null> {
  try {
    const response = await fetch(
      `${API_BASE}/web/media?page=1&limit=1&kind=logo`,
      { cache: "no-store" },
    );
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      data?: Array<{ url?: string }>;
    };
    const url = payload.data?.[0]?.url;
    return url ? String(url) : null;
  } catch {
    return null;
  }
}

async function loadLogoBytes(
  logoUrl: string,
): Promise<{ bytes: number[]; type: string } | null> {
  try {
    const response = await fetch(logoUrl, { cache: "no-store" });
    if (!response.ok) return null;
    return {
      bytes: Array.from(new Uint8Array(await response.arrayBuffer())),
      type: response.headers.get("content-type") || "image/png",
    };
  } catch {
    return null;
  }
}

function toDataUrl(bytes: number[] | string, type: string): string {
  const buffer =
    typeof bytes === "string"
      ? Buffer.from(bytes)
      : Buffer.from(Uint8Array.from(bytes));
  return `data:${type};base64,${buffer.toString("base64")}`;
}

export async function renderStudioIcon(sizePx: number) {
  const [colors, logoUrl] = await Promise.all([
    fetchStudioTheme(),
    fetchStudioLogo(),
  ]);

  let src = toDataUrl(buildBrandLogoSvg(colors), "image/svg+xml");
  if (logoUrl) {
    const logo = await loadLogoBytes(logoUrl);
    if (logo) src = toDataUrl(logo.bytes, logo.type);
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: colors.bg,
        }}
      >
        <img src={src} width={sizePx} height={sizePx} />
      </div>
    ),
    {
      width: sizePx,
      height: sizePx,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    },
  );
}

export default async function Icon() {
  return renderStudioIcon(192);
}
