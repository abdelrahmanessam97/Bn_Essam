import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthHydration } from "@/components/shared/authHydration";
import { ThemeBootstrap } from "@/components/shared/brandLogo";
import { Toaster } from "@/components/ui/sonner";
import { THEME_BOOT_SCRIPT } from "@/lib/themeBoot";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Admin Studio",
  description: "Manage the portfolio website.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          id="portal-theme-boot"
          dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }}
        />
      </head>
      <body className="min-h-full bg-background text-foreground" suppressHydrationWarning>
        <AuthHydration />
        <ThemeBootstrap />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
