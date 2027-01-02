"use client";

import {
  Box,
  Briefcase,
  ChevronDown,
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
import { useEffect, useMemo, useRef, useState } from "react";
import { AdminFooter } from "@/components/admin/adminFooter";
import { NotificationsBell } from "@/components/admin/notificationsPanel";
import { ResetAllButton } from "@/components/admin/resetAllButton";
import { BrandLogo } from "@/components/shared/brandLogo";
import { RemoteImage } from "@/components/shared/RemoteImage";
import { FullPageLoader } from "@/components/shared/spinner";
import { Input } from "@/components/ui/input";
import { apiRequest, clearApiCache, invalidateApiCache, peekApiCache } from "@/lib/useApi";
import { registerAdminPush } from "@/lib/firebasePush";
import {
  ALL_STUDIO_ITEMS,
  NAV_GROUPS,
  NAV_ITEMS,
  navItemFor,
  type NavItem,
} from "@/lib/nav";
import { persistPortalSession } from "@/lib/sessionCookie";
import { connectAdminSocket, disconnectAdminSocket } from "@/lib/realtime";
import { notifySuccess } from "@/lib/toast";
import { useAuthStore } from "@/store/authStore";
import { useThemeStore } from "@/store/themeStore";
import type {
  MediaData,
  MessageData,
  ProjectSummary,
  ThemeSettings,
} from "@/types/api";

const portfolioUrl =
  process.env.NEXT_PUBLIC_PORTFOLIO_URL ?? "http://localhost:3001";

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

function initialsFor(name?: string): string {
  if (!name) return "AD";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "AD";
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useAuthStore((state) => state.hydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const admin = useAuthStore((state) => state.admin);
  const clearSession = useAuthStore((state) => state.clearSession);
  const setStudioTheme = useThemeStore((state) => state.setTheme);
  const setStudioLogoUrl = useThemeStore((state) => state.setLogoUrl);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [studioEpoch, setStudioEpoch] = useState(0);
  const [query, setQuery] = useState("");
  const [unread, setUnread] = useState(0);
  const [searchProjects, setSearchProjects] = useState<ProjectSummary[]>([]);
  const [searchMessages, setSearchMessages] = useState<MessageData[]>([]);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const current = navItemFor(pathname);
  const isProfileActive = pathname === "/profile";

  useEffect(() => {
    if (hydrated && !accessToken) router.replace("/");
  }, [hydrated, accessToken, router]);

  useEffect(() => {
    if (!hydrated) return;
    if (!accessToken) {
      disconnectAdminSocket();
      persistPortalSession(false);
      return;
    }
    persistPortalSession(true);
    const disconnect = connectAdminSocket(accessToken, (unreadCount) => {
      invalidateApiCache("/notifications");
      invalidateApiCache("/messages");
      setUnread((count) => unreadCount ?? count + 1);
    });
    void registerAdminPush(accessToken);
    return () => {
      disconnect();
    };
  }, [hydrated, accessToken]);

  useEffect(() => {
    if (!searchOpen || !accessToken) return;
    let active = true;
    void Promise.allSettled([
      apiRequest<{ success: true; data: ProjectSummary[] }>(
        "/projects?page=1&limit=20",
      ),
      apiRequest<{ success: true; data: MessageData[] }>(
        "/messages?page=1&limit=20",
      ),
    ]).then(([projectsResult, messagesResult]) => {
      if (!active) return;
      if (projectsResult.status === "fulfilled") {
        setSearchProjects(projectsResult.value.data);
      }
      if (messagesResult.status === "fulfilled") {
        setSearchMessages(messagesResult.value.data);
      }
    });
    return () => {
      active = false;
    };
  }, [searchOpen, accessToken]);

  const trimmedQuery = query.trim().toLowerCase();
  const projectResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return searchProjects
      .filter(
        (p) =>
          p.title.en.toLowerCase().includes(trimmedQuery) ||
          (p.title.ar ?? "").toLowerCase().includes(trimmedQuery) ||
          p.category.en.toLowerCase().includes(trimmedQuery) ||
          (p.scope ?? "").toLowerCase().includes(trimmedQuery),
      )
      .slice(0, 5);
  }, [searchProjects, trimmedQuery]);

  const messageResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return searchMessages
      .filter(
        (m) =>
          m.name.toLowerCase().includes(trimmedQuery) ||
          m.email.toLowerCase().includes(trimmedQuery) ||
          m.subject.toLowerCase().includes(trimmedQuery),
      )
      .slice(0, 5);
  }, [searchMessages, trimmedQuery]);

  useEffect(() => {
    if (!hydrated || !accessToken) return;
    let active = true;
    const cachedUnread = peekApiCache<{ success: true; data: { count: number } }>(
      "/notifications/unread-count",
    );
    const cachedTheme = peekApiCache<{ success: true; data: ThemeSettings }>("/theme");
    const cachedLogo = peekApiCache<{ success: true; data: MediaData[] }>(
      "/media?page=1&limit=1&kind=logo",
    );
    if (cachedUnread) {
      queueMicrotask(() => {
        if (active) setUnread(cachedUnread.data.count);
      });
    }
    if (cachedTheme) {
      setStudioTheme(cachedTheme.data.colors, cachedTheme.data.activePreset);
    }
    if (cachedLogo?.data[0]?.url) setStudioLogoUrl(cachedLogo.data[0].url);
    if (!cachedUnread) {
      apiRequest<{ success: true; data: { count: number } }>(
        "/notifications/unread-count",
      )
        .then((result) => {
          if (active) setUnread(result.data.count);
        })
        .catch(() => {
          if (active) setUnread(0);
        });
    }
    if (!cachedTheme) {
      apiRequest<{ success: true; data: ThemeSettings }>("/theme")
        .then((result) => {
          if (active) {
            setStudioTheme(result.data.colors, result.data.activePreset);
          }
        })
        .catch(() => {});
    }
    if (!cachedLogo) {
      apiRequest<{ success: true; data: MediaData[] }>(
        "/media?page=1&limit=1&kind=logo",
      )
        .then((result) => {
          if (active && result.data[0]?.url) {
            setStudioLogoUrl(result.data[0].url);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [hydrated, accessToken, setStudioLogoUrl, setStudioTheme]);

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
        setProfileOpen(false);
      }
    }
    function onPointerDown(event: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    }
    function onOpenSearch() {
      setSearchOpen(true);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("portal-open-search", onOpenSearch);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("portal-open-search", onOpenSearch);
    };
  }, []);

  const results = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return ALL_STUDIO_ITEMS;
    return ALL_STUDIO_ITEMS.filter(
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
      disconnectAdminSocket();
      persistPortalSession(false);
      clearApiCache();
      clearSession();
      setProfileOpen(false);
      notifySuccess("Signed out", "Your admin session has ended.");
      router.replace("/");
      setSigningOut(false);
    }
  }

  const sessionReady = hydrated && Boolean(accessToken);

  return (
    <>
      {!sessionReady ? <FullPageLoader label="Checking your session…" /> : null}
      <div
        className={
          sessionReady
            ? "min-h-screen bg-background lg:flex lg:h-screen lg:flex-col lg:overflow-hidden"
            : "hidden"
        }
      >
        <header className="sticky top-0 z-[70] shrink-0 border-b border-border bg-[color-mix(in_srgb,var(--sidebar)_94%,transparent)] backdrop-blur-[16px]">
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
                className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg transition-transform duration-200 hover:scale-105"
                aria-label="Admin Studio home"
              >
                <BrandLogo size="sm" />
              </Link>
              <div className="min-w-0">
                <Link
                  href="/overview"
                  className="block truncate text-sm font-bold transition-colors duration-200 hover:text-primary"
                >
                  Admin Studio
                </Link>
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

              <ResetAllButton
                onReset={() => setStudioEpoch((value) => value + 1)}
              />

              <a
                href={portfolioUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors duration-200 hover:border-primary hover:text-primary md:inline-flex"
              >
                <span>Live site</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>

              <NotificationsBell
                unread={unread}
                onUnreadChange={setUnread}
              />

              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  aria-label="Account menu"
                  onClick={() => setProfileOpen((open) => !open)}
                  className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border bg-background px-2 text-xs font-medium transition-colors duration-200 sm:h-9 sm:px-2.5 ${
                    isProfileActive || profileOpen
                      ? "border-primary text-foreground"
                      : "border-border text-foreground hover:border-primary"
                  }`}
                >
                  {admin?.avatarUrl ? (
                    <RemoteImage
                      src={admin.avatarUrl}
                      alt=""
                      className="size-6 shrink-0 rounded-full border border-border object-cover"
                    />
                  ) : (
                    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-extrabold text-primary">
                      {initialsFor(admin?.name)}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate sm:inline">
                    {admin?.name ?? "Admin"}
                  </span>
                  <ChevronDown
                    className={`size-3.5 text-muted-foreground transition-transform duration-200 ${
                      profileOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {profileOpen ? (
                  <div
                    role="menu"
                    className="absolute end-0 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-card p-1.5 shadow-[0_22px_55px_rgba(0,0,0,0.6)]"
                  >
                    <div className="border-b border-border px-2.5 py-2">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {admin?.name ?? "Admin"}
                      </p>
                      {admin?.email ? (
                        <p className="truncate text-[11px] text-muted-foreground">
                          {admin.email}
                        </p>
                      ) : null}
                    </div>

                    <div className="py-1">
                      <Link
                        href="/profile"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors duration-150 ${
                          isProfileActive
                            ? "bg-primary/12 text-primary"
                            : "text-foreground hover:bg-accent"
                        }`}
                      >
                        <User className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span>Profile &amp; security</span>
                      </Link>
                      <a
                        href={portfolioUrl}
                        target="_blank"
                        rel="noreferrer"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-accent md:hidden"
                      >
                        <span>View live site</span>
                        <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden="true" />
                      </a>
                    </div>

                    <div className="border-t border-border pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        disabled={signingOut}
                        onClick={() => void signOut()}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive transition-colors duration-150 hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {signingOut ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <LogOut className="size-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{signingOut ? "Signing out…" : "Sign out"}</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1600px] lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-12 lg:overflow-hidden">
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
            className={`fixed inset-y-0 start-0 z-[90] w-[min(20rem,88vw)] overflow-y-auto overscroll-contain border-e border-border bg-sidebar px-3 py-4 transition-transform duration-200 lg:static lg:col-span-3 lg:block lg:h-full lg:w-auto lg:translate-x-0 lg:bg-sidebar/60 xl:col-span-2 ${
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
                              ? "bg-primary font-semibold text-primary-foreground shadow-[0_6px_18px_color-mix(in_srgb,var(--primary)_28%,transparent)]"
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

          <main className="min-w-0 overflow-x-hidden px-4 pt-5 pb-0 sm:px-6 sm:pt-6 sm:pb-0 lg:col-span-9 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:px-8 lg:pt-7 lg:pb-0 xl:col-span-10">
            <div className="flex min-h-full w-full min-w-0 flex-col">
              <nav
                aria-label="Breadcrumb"
                className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
              >
                <Link
                  href="/overview"
                  className="inline-flex cursor-pointer items-center gap-1.5 font-medium transition-colors duration-150 hover:text-primary"
                >
                  <Home className="size-3.5" aria-hidden="true" />
                  <span>Studio</span>
                </Link>
                {current?.group ? (
                  <>
                    <ChevronRight
                      className="size-3.5 shrink-0 text-muted-foreground/60"
                      aria-hidden="true"
                    />
                    <span>{current.group}</span>
                  </>
                ) : null}
                <ChevronRight
                  className="size-3.5 shrink-0 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <span
                  aria-current="page"
                  className="font-semibold text-foreground"
                >
                  {current?.label ?? "Overview"}
                </span>
              </nav>

              <div className="flex-1 pb-6" key={studioEpoch}>
                {children}
              </div>
              <AdminFooter />
            </div>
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
                {results.length === 0 &&
                projectResults.length === 0 &&
                messageResults.length === 0 ? (
                  <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                    No settings, projects, or messages match &ldquo;{query}&rdquo;.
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
                    {projectResults.map((project) => (
                      <Link
                        key={`project-${project.id}`}
                        href="/sections/projects"
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-150 hover:bg-accent"
                        onClick={() => {
                          setSearchOpen(false);
                          setQuery("");
                        }}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Layers
                            className="size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">
                            {project.title.en}
                          </span>
                        </span>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          Project
                        </span>
                      </Link>
                    ))}
                    {messageResults.map((msg) => (
                      <Link
                        key={`msg-${msg.id}`}
                        href="/inbox"
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-150 hover:bg-accent"
                        onClick={() => {
                          setSearchOpen(false);
                          setQuery("");
                        }}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Mail
                            className="size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">
                            {msg.subject}
                          </span>
                        </span>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          Message · {msg.name}
                        </span>
                      </Link>
                    ))}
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
