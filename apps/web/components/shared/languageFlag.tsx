"use client";

import type { ReactNode } from "react";

interface LanguageFlagProps {
  code: string;
  name?: string;
  size?: "sm" | "md";
  className?: string;
}

function resolveFlagKey(code: string, name?: string): string {
  const c = code.trim().toLowerCase().split(/[-_]/)[0] ?? "";
  const n = (name ?? "").trim().toLowerCase();

  // Handle custom admin codes like "gr" labeled "German"
  if (n.includes("german") || n.includes("deutsch")) return "de";
  if (n.includes("arabic") || n.includes("العرب")) return "eg";
  if (n.includes("english")) return "us";
  if (n.includes("french") || n.includes("franç")) return "fr";
  if (n.includes("italian")) return "it";
  if (n.includes("spanish") || n.includes("españ")) return "es";
  if (n.includes("greek") || n.includes("ελλην")) return "gr";
  if (n.includes("turkish") || n.includes("türk")) return "tr";
  if (n.includes("russian") || n.includes("рус")) return "ru";
  if (n.includes("portuguese") || n.includes("portugu")) return "pt";
  if (n.includes("dutch") || n.includes("nederland")) return "nl";
  if (n.includes("japanese") || n.includes("日本")) return "jp";
  if (n.includes("korean") || n.includes("한국")) return "kr";
  if (n.includes("chinese") || n.includes("中文")) return "cn";
  if (n.includes("polish") || n.includes("polski")) return "pl";
  if (n.includes("swedish") || n.includes("svensk")) return "se";
  if (n.includes("ukrainian")) return "ua";
  if (n.includes("hindi")) return "in";
  if (n.includes("urdu")) return "pk";
  if (n.includes("indonesian")) return "id";
  if (n.includes("vietnamese")) return "vn";
  if (n.includes("thai")) return "th";

  const map: Record<string, string> = {
    en: "us",
    gb: "gb",
    us: "us",
    ar: "eg",
    eg: "eg",
    sa: "sa",
    ae: "ae",
    de: "de",
    fr: "fr",
    it: "it",
    es: "es",
    pt: "pt",
    br: "br",
    nl: "nl",
    tr: "tr",
    ru: "ru",
    ja: "jp",
    jp: "jp",
    ko: "kr",
    kr: "kr",
    zh: "cn",
    cn: "cn",
    el: "gr",
    gr: "gr",
    hi: "in",
    in: "in",
    ur: "pk",
    pk: "pk",
    pl: "pl",
    sv: "se",
    se: "se",
    uk: "ua",
    ua: "ua",
    id: "id",
    vi: "vn",
    vn: "vn",
    th: "th",
    ro: "ro",
    cs: "cz",
    cz: "cz",
    hu: "hu",
    no: "no",
    nb: "no",
    da: "dk",
    dk: "dk",
    fi: "fi",
    at: "at",
    be: "be",
    ch: "ch",
    ie: "ie",
    fa: "ir",
    ir: "ir",
  };

  return map[c] ?? c;
}

function renderFlagSvg(key: string, fallbackCode: string): ReactNode {
  switch (key) {
    case "us":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#B22234" />
          <path
            d="M0 2h24M0 4.6h24M0 7.2h24M0 9.8h24M0 12.4h24M0 15h24"
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
          <rect width="10.5" height="8.6" fill="#3C3B6E" />
          <g fill="#FFFFFF">
            <circle cx="2.2" cy="2" r="0.65" />
            <circle cx="4.6" cy="2" r="0.65" />
            <circle cx="7" cy="2" r="0.65" />
            <circle cx="9" cy="2" r="0.65" />
            <circle cx="3.4" cy="4.2" r="0.65" />
            <circle cx="5.8" cy="4.2" r="0.65" />
            <circle cx="8.1" cy="4.2" r="0.65" />
            <circle cx="2.2" cy="6.4" r="0.65" />
            <circle cx="4.6" cy="6.4" r="0.65" />
            <circle cx="7" cy="6.4" r="0.65" />
            <circle cx="9" cy="6.4" r="0.65" />
          </g>
        </svg>
      );
    case "gb":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0l24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3" />
          <path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.5" />
          <path d="M12 0v16M0 8h24" stroke="#FFFFFF" strokeWidth="4.6" />
          <path d="M12 0v16M0 8h24" stroke="#C8102E" strokeWidth="2.6" />
        </svg>
      );
    case "eg":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="5.33" fill="#CE1126" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.67" width="24" height="5.33" fill="#111111" />
          <path
            d="M12 6.1l1.1 1.1-.4 2.4h-1.4l-.4-2.4L12 6.1z"
            fill="#C09300"
          />
        </svg>
      );
    case "sa":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#006C35" />
          <rect x="5" y="5.5" width="14" height="2" rx="1" fill="#FFFFFF" />
          <rect x="6.5" y="10" width="11" height="1.2" rx="0.6" fill="#FFFFFF" />
        </svg>
      );
    case "ae":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect x="6" width="18" height="5.33" fill="#00732F" />
          <rect x="6" y="5.33" width="18" height="5.34" fill="#FFFFFF" />
          <rect x="6" y="10.67" width="18" height="5.33" fill="#111111" />
          <rect width="6.5" height="16" fill="#FF0000" />
        </svg>
      );
    case "de":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="5.33" fill="#111111" />
          <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
          <rect y="10.67" width="24" height="5.33" fill="#FFCE00" />
        </svg>
      );
    case "fr":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="8" height="16" fill="#0055A4" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#EF4135" />
        </svg>
      );
    case "it":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="8" height="16" fill="#009246" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#CE2B37" />
        </svg>
      );
    case "es":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="4" fill="#AA151B" />
          <rect y="4" width="24" height="8" fill="#F1BF00" />
          <rect y="12" width="24" height="4" fill="#AA151B" />
          <rect x="5" y="6" width="3" height="4" rx="0.6" fill="#AA151B" />
        </svg>
      );
    case "pt":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="9.5" height="16" fill="#006600" />
          <rect x="9.5" width="14.5" height="16" fill="#FF0000" />
          <circle cx="9.5" cy="8" r="2.8" fill="#FFCC00" />
        </svg>
      );
    case "br":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#009C3B" />
          <polygon points="12,2 21,8 12,14 3,8" fill="#FFDF00" />
          <circle cx="12" cy="8" r="3.2" fill="#002776" />
        </svg>
      );
    case "nl":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="5.33" fill="#AE1C28" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.67" width="24" height="5.33" fill="#21468B" />
        </svg>
      );
    case "tr":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#E30A17" />
          <circle cx="9.5" cy="8" r="4" fill="#FFFFFF" />
          <circle cx="10.7" cy="8" r="3.2" fill="#E30A17" />
          <circle cx="14.6" cy="8" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case "ru":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="5.33" fill="#FFFFFF" />
          <rect y="5.33" width="24" height="5.34" fill="#0039A6" />
          <rect y="10.67" width="24" height="5.33" fill="#D52B1E" />
        </svg>
      );
    case "jp":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#FFFFFF" />
          <circle cx="12" cy="8" r="4.5" fill="#BC002D" />
        </svg>
      );
    case "kr":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#FFFFFF" />
          <path d="M12 4a4 4 0 0 1 0 8 2 2 0 0 1 0-4 2 2 0 0 0 0-4z" fill="#CD2E3A" />
          <path d="M12 12a4 4 0 0 1 0-8 2 2 0 0 0 0 4 2 2 0 0 1 0 4z" fill="#0047A0" />
        </svg>
      );
    case "cn":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#DE2910" />
          <circle cx="5.2" cy="4.8" r="2" fill="#FFDE00" />
          <circle cx="8.8" cy="2.8" r="0.6" fill="#FFDE00" />
          <circle cx="9.8" cy="4.6" r="0.6" fill="#FFDE00" />
          <circle cx="9.6" cy="6.7" r="0.6" fill="#FFDE00" />
          <circle cx="8.4" cy="8.2" r="0.6" fill="#FFDE00" />
        </svg>
      );
    case "gr":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#0D5EAF" />
          <path
            d="M0 2.6h24M0 6.2h24M0 9.8h24M0 13.4h24"
            stroke="#FFFFFF"
            strokeWidth="1.7"
          />
          <rect width="9" height="9" fill="#0D5EAF" />
          <path d="M4.5 0v9M0 4.5h9" stroke="#FFFFFF" strokeWidth="1.8" />
        </svg>
      );
    case "pl":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="8" fill="#FFFFFF" />
          <rect y="8" width="24" height="8" fill="#DC143C" />
        </svg>
      );
    case "se":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#006AA7" />
          <path d="M8.5 0v16M0 8h24" stroke="#FECC00" strokeWidth="3" />
        </svg>
      );
    case "ua":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="8" fill="#0057B7" />
          <rect y="8" width="24" height="8" fill="#FFD700" />
        </svg>
      );
    case "in":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="5.33" fill="#FF9933" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.67" width="24" height="5.33" fill="#138808" />
          <circle cx="12" cy="8" r="1.6" fill="none" stroke="#000080" strokeWidth="0.7" />
        </svg>
      );
    case "pk":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="6" height="16" fill="#FFFFFF" />
          <rect x="6" width="18" height="16" fill="#01411C" />
          <circle cx="15" cy="8" r="3.4" fill="#FFFFFF" />
          <circle cx="16.2" cy="7.3" r="2.8" fill="#01411C" />
        </svg>
      );
    case "id":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="8" fill="#CE1126" />
          <rect y="8" width="24" height="8" fill="#FFFFFF" />
        </svg>
      );
    case "vn":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#DA251D" />
          <polygon
            points="12,3.4 13.2,6.8 16.8,6.8 13.9,8.9 15,12.3 12,10.2 9,12.3 10.1,8.9 7.2,6.8 10.8,6.8"
            fill="#FFFF00"
          />
        </svg>
      );
    case "th":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#A51931" />
          <rect y="2.6" width="24" height="10.8" fill="#FFFFFF" />
          <rect y="5.3" width="24" height="5.4" fill="#2D2A4A" />
        </svg>
      );
    case "ro":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="8" height="16" fill="#002B7F" />
          <rect x="8" width="8" height="16" fill="#FCD116" />
          <rect x="16" width="8" height="16" fill="#CE1126" />
        </svg>
      );
    case "be":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="8" height="16" fill="#111111" />
          <rect x="8" width="8" height="16" fill="#FAE042" />
          <rect x="16" width="8" height="16" fill="#ED2939" />
        </svg>
      );
    case "ie":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="8" height="16" fill="#169B62" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#FF883E" />
        </svg>
      );
    case "at":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="5.33" fill="#ED2939" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.67" width="24" height="5.33" fill="#ED2939" />
        </svg>
      );
    case "ch":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#FF0000" />
          <path d="M12 3.2v9.6M7.2 8h9.6" stroke="#FFFFFF" strokeWidth="2.8" />
        </svg>
      );
    case "no":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#BA0C2F" />
          <path d="M8.5 0v16M0 8h24" stroke="#FFFFFF" strokeWidth="3.6" />
          <path d="M8.5 0v16M0 8h24" stroke="#00205B" strokeWidth="2" />
        </svg>
      );
    case "dk":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#C60C30" />
          <path d="M8.5 0v16M0 8h24" stroke="#FFFFFF" strokeWidth="2.6" />
        </svg>
      );
    case "fi":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="16" fill="#FFFFFF" />
          <path d="M8.5 0v16M0 8h24" stroke="#003580" strokeWidth="3.2" />
        </svg>
      );
    case "hu":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="5.33" fill="#CD2A3E" />
          <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
          <rect y="10.67" width="24" height="5.33" fill="#436F4D" />
        </svg>
      );
    case "cz":
      return (
        <svg viewBox="0 0 24 16" className="size-full">
          <rect width="24" height="8" fill="#FFFFFF" />
          <rect y="8" width="24" height="8" fill="#D7141A" />
          <polygon points="0,0 11,8 0,16" fill="#11457E" />
        </svg>
      );
    default:
      return (
        <span className="display-mono flex size-full items-center justify-center bg-foreground/12 text-[9px] font-bold tracking-tight text-foreground uppercase">
          {fallbackCode.slice(0, 2).toUpperCase()}
        </span>
      );
  }
}

export function LanguageFlag({
  code,
  name,
  size = "md",
  className = "",
}: LanguageFlagProps) {
  const key = resolveFlagKey(code, name);
  const dims = size === "sm" ? "h-3.5 w-5" : "h-4 w-6";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex ${dims} shrink-0 overflow-hidden rounded-[4px] border border-white/15 shadow-xs ${className}`}
    >
      {renderFlagSvg(key, code)}
    </span>
  );
}
