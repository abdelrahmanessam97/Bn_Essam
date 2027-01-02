import type { Metadata } from "next";
import { Cairo, Geist, Geist_Mono, Syne } from "next/font/google";
import { ThemeRestore } from "@/components/layout/themeRestore";
import { WEB_LOCALE_BOOT_SCRIPT } from "@/lib/localeBoot";
import { fetchThemeColors } from "@/lib/localeServer";
import { WEB_THEME_BOOT_SCRIPT } from "@/lib/themeBoot";
import {
  isLightTheme,
  themeCssText,
  themeHtmlStyle,
} from "@/lib/themeDom";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["700", "800"],
});

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Abd Elrahman Essam — Portfolio",
  description:
    "Crafting high-performance bilingual Arabic & English enterprise platforms, centralized design systems, and kinetic 3D web experiences.",
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon", sizes: "48x48" },
      { url: "/icon", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/icon", type: "image/png" }],
    shortcut: [{ url: "/favicon.ico", type: "image/x-icon" }],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const themeColors = await fetchThemeColors();
  const light = themeColors ? isLightTheme(themeColors) : false;

  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${syne.variable} ${cairo.variable}${light ? "" : " dark"}`}
      style={themeColors ? themeHtmlStyle(themeColors) : undefined}
    >
      <head>
        <link rel="icon" href="/favicon.ico" type="image/x-icon" sizes="48x48" />
        <link rel="shortcut icon" href="/favicon.ico" type="image/x-icon" />
        <link rel="icon" href="/icon" type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/icon" />
        {themeColors ? (
          <style
            id="web-theme-ssr"
            dangerouslySetInnerHTML={{ __html: themeCssText(themeColors) }}
          />
        ) : null}
        <script
          id="web-theme-boot"
          dangerouslySetInnerHTML={{ __html: WEB_THEME_BOOT_SCRIPT }}
        />
        <script
          id="web-locale-boot"
          dangerouslySetInnerHTML={{ __html: WEB_LOCALE_BOOT_SCRIPT }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-background text-foreground antialiased"
      >
        <ThemeRestore />
        {children}
      </body>
    </html>
  );
}
