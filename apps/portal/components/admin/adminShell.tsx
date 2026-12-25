"use client";

import {
  Bell,
  Box,
  Briefcase,
  ChevronRight,
  Cpu,
  Database,
  ExternalLink,
  Globe,
  Home,
  Image,
  Layers,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Palette,
  Rocket,
  Search,
  Sparkles,
  Terminal,
  User,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AeLogo } from "@/components/shared/aeLogo";
import { FullPageLoader } from "@/components/shared/spinner";
import { Input } from "@/components/ui/input";
import { apiRequest, clearApiCache } from "@/lib/api";
import { portfolioUrl } from "@/lib/config";
import { NAV_GROUPS, NAV_ITEMS, navItemFor, type NavItem } from "@/lib/nav";
import { notifySuccess } from "@/lib/toast";
import { useAuthStore } from "@/store/authStore";

const ICONS: Record<NavItem["icon"], typeof Home> = {
  home: Home,
  mail: Mail,
  user: User,
  menu: Menu,
  sparkles: Sparkles,
  zap: Zap,
  layers: Layers,
  cpu: Cpu,
  terminal: Terminal,
  briefcase: Briefcase,
  box: Box,
  rocket: Rocket,
  image: Image,
  palette: Palette,
  database: Database,
  globe: Globe,
};

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useAuthStore((state) => state.hydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const admin = useAuthStore((state) => state.admin);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [query, setQuery] = useState("");
  const [unread, setUnread] = useState(0);
  const current = navItemFor(pathname);

  useEffect(() => {
    if (hydrated && !accessToken) router.replace("/");
  }, [hydrated, accessToken, router]);

  useEffect(() => {
    if (!hydrated || !accessToken) return;
    let active = true;
    apiRequest<{ success: true; data: { count: number } }>(
      "/notifications/unread-count",
    )
      .then((result) => {
        if (active) setUnread(result.data.count);
      })
      .catch(() => {
        if (active) setUnread(0);
      });
    return () => {
      active = false;
    };
  }, [hydrated, accessToken]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      } else if (event.key === "/" && !typing) {
        event.preventDefault();
        setSearchOpen(true);
      } else if (event.key === "Escape") {
        setSearchOpen(false);
        setMenuOpen(false);
      }
    }
    function onOpenSearch() {
      setSearchOpen(true);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("portal-open-search", onOpenSearch);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("portal-open-search", onOpenSearch);
    };
  }, []);

  const results = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return NAV_ITEMS;
    return NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(text) ||
        item.group.toLowerCase().includes(text),
    );
  }, [query]);

  async function signOut() {
    setSigningOut(true);
    try {
      await apiRequest("/auth/logout", {
        method: "POST",
        headers: refreshToken ? { "X-Refresh-Token": refreshToken } : {},
      });
    } catch {
      // Local session is cleared even if the API call fails.
    } finally {
      clearApiCache();
      clearSession();
      notifySuccess("Signed out", "Your admin session has ended.");
      router.replace("/");
      setSigningOut(false);
    }
  }

  const sessionReady = hydrated && Boolean(accessToken);

  return (
    <>
      {!sessionReady ? <FullPageLoader label="Checking your session…" /> : null}
      <div className={sessionReady ? "min-h-screen bg-background" : "hidden"}>
        <header className="sticky top-0 z-[70] border-b border-border bg-[color-mix(in_srgb,var(--sidebar)_94%,transparent)] backdrop-blur-[16px]">
          <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-2 px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors duration-200 hover:border-primary hover:text-foreground lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="size-4" aria-hidden="true" />
            </button>
            <Link
              href="/overview"
              className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center"
              aria-label="Admin Studio home"
            >
              <AeLogo className="size-7" decorative />
            </Link>
            <div className="min-w-0">
              <div className="flex min-w-0 items-center gap-1.5 text-sm font-bold">
                <Link
                  href="/overview"
                  className="truncate transition-colors duration-200 hover:text-primary"
                >
                  Admin Studio
                </Link>
                <ChevronRight
                  className="size-3.5 shrink-0 text-muted-foreground/70"
                  aria-hidden="true"
                />
                <span className="truncate text-xs font-medium text-muted-foreground">
                  {current?.label ?? "Overview"}
                </span>
              </div>
              <p className="hidden truncate text-xs text-muted-foreground md:block">
                Edits sync directly to your portfolio website.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              className="inline-flex h-10 min-w-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-background px-0 text-xs text-muted-foreground transition-colors duration-200 hover:border-primary hover:text-foreground sm:h-9 sm:min-w-[200px] sm:justify-between sm:px-3"
              aria-label="Search every setting"
              onClick={() => setSearchOpen(true)}
            >
              <span className="inline-flex items-center gap-2">
                <Search className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Search settings…</span>
              </span>
              <kbd className="hidden rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
                ⌘K
              </kbd>
            </button>

            <a
              href={portfolioUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors duration-200 hover:border-primary hover:text-primary md:inline-flex"
            >
              <span>Live site</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>

            <Link
              href="/inbox"
              className="relative inline-flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors duration-200 hover:border-primary hover:text-foreground sm:size-9"
              aria-label={
                unread > 0
                  ? `Notifications (${unread} unread)`
                  : "Notifications"
              }
            >
              <Bell className="size-[17px]" aria-hidden="true" />
              {unread > 0 ? (
                <span className="absolute -right-1 -top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-extrabold text-primary-foreground">
                  {unread}
                </span>
              ) : null}
            </Link>

            <Link
              href="/profile"
              className="hidden h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors duration-200 hover:border-primary sm:inline-flex"
              aria-label="Open admin profile"
            >
              <User className="size-3.5 text-primary" aria-hidden="true" />
              <span className="max-w-[100px] truncate">
                {admin?.name ?? "Admin"}
              </span>
            </Link>

            <button
              type="button"
              disabled={signingOut}
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors duration-200 hover:border-destructive/60 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50 sm:size-9"
              aria-label="Sign out"
              onClick={() => void signOut()}
            >
              {signingOut ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="size-[17px]" aria-hidden="true" />
              )}
            </button>
          </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1600px] lg:grid lg:min-h-[calc(100vh-61px)] lg:grid-cols-12">
          {menuOpen ? (
            <button
              type="button"
              className="fixed inset-0 z-[80] cursor-pointer bg-black/70 backdrop-blur-xs lg:hidden"
              aria-label="Close navigation menu"
              onClick={() => setMenuOpen(false)}
            />
          ) : null}

          <aside
            aria-label="Admin navigation"
            className={`fixed inset-y-0 left-0 z-[90] w-[min(20rem,88vw)] overflow-y-auto border-r border-border bg-sidebar px-3 py-4 transition-transform duration-200 lg:static lg:col-span-3 lg:block lg:w-auto lg:translate-x-0 lg:bg-sidebar/60 xl:col-span-2 ${
              menuOpen ? "block translate-x-0" : "hidden lg:block"
            }`}
          >
            <div className="flex items-center justify-between gap-2 px-2.5 pb-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Control Center
              </p>
              <button
                type="button"
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors duration-200 hover:border-primary hover:text-foreground lg:hidden"
                aria-label="Close navigation menu"
                onClick={() => setMenuOpen(false)}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {NAV_GROUPS.map((group) => (
              <div key={group}>
                <p className="px-2.5 pb-1.5 pt-3.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                  {group}
                </p>
                <nav className="flex flex-col gap-0.5">
                  {NAV_ITEMS.filter((item) => item.group === group).map(
                    (item) => {
                      const active = pathname === item.href;
                      const Icon = ICONS[item.icon];
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={`flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition-colors duration-150 lg:min-h-9 ${
                            active
                              ? "bg-primary font-semibold text-primary-foreground shadow-[0_6px_18px_rgba(254,102,1,0.22)]"
                              : "font-medium text-muted-foreground hover:bg-card hover:text-foreground"
                          }`}
                        >
                          <Icon
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      );
                    },
                  )}
                </nav>
              </div>
            ))}
          </aside>

          <main className="min-w-0 px-4 py-5 sm:px-6 sm:py-6 lg:col-span-9 lg:px-8 lg:py-8 xl:col-span-10">
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </main>
        </div>

        {searchOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search settings"
            className="fixed inset-0 z-[100] bg-black/75 p-4 backdrop-blur-xs"
            onClick={() => setSearchOpen(false)}
          >
            <div
              className="mx-auto mt-[10vh] w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-[0_28px_70px_rgba(0,0,0,0.65)]"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
                <Search
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search sections, colors, profile, languages…"
                  className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="inline-flex cursor-pointer items-center rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground"
                >
                  ESC
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto p-2">
                {results.length === 0 ? (
                  <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                    No settings match &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  <div className="flex flex-col gap-0.5">
                    {results.map((item) => {
                      const Icon = ICONS[item.icon];
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-150 hover:bg-accent"
                          onClick={() => {
                            setSearchOpen(false);
                            setQuery("");
                          }}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon
                              className="size-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span className="truncate font-medium">
                              {item.label}
                            </span>
                          </span>
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            {item.group}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
