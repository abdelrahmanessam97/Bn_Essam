export interface NavItem {
  href: string;
  label: string;
  group: "Workspace" | "Website sections" | "Design" | "System" | "Account";
  icon:
    | "home"
    | "mail"
    | "user"
    | "menu"
    | "sparkles"
    | "zap"
    | "layers"
    | "cpu"
    | "terminal"
    | "briefcase"
    | "box"
    | "rocket"
    | "image"
    | "palette"
    | "database"
    | "globe";
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/overview", label: "Overview", group: "Workspace", icon: "home" },
  { href: "/inbox", label: "Messages Inbox", group: "Workspace", icon: "mail" },
  { href: "/sections/navbar", label: "Navbar", group: "Website sections", icon: "menu" },
  { href: "/sections/hero", label: "Hero", group: "Website sections", icon: "sparkles" },
  { href: "/sections/philosophy", label: "Philosophy & Marquee", group: "Website sections", icon: "zap" },
  { href: "/sections/projects", label: "Selected Work", group: "Website sections", icon: "layers" },
  { href: "/sections/capabilities", label: "Capabilities", group: "Website sections", icon: "cpu" },
  { href: "/sections/arsenal", label: "Technical Arsenal", group: "Website sections", icon: "terminal" },
  { href: "/sections/experience", label: "Career Timeline", group: "Website sections", icon: "briefcase" },
  { href: "/sections/contact", label: "Contact", group: "Website sections", icon: "mail" },
  { href: "/sections/footer", label: "Footer & Dock", group: "Website sections", icon: "box" },
  { href: "/sections/about", label: "About Page", group: "Website sections", icon: "user" },
  { href: "/sections/preloader", label: "Loading Screen", group: "Website sections", icon: "rocket" },
  { href: "/sections/projectDetail", label: "Project Detail Page", group: "Website sections", icon: "image" },
  { href: "/colors", label: "Colors", group: "Design", icon: "palette" },
  { href: "/motion", label: "Animations & Layout", group: "Design", icon: "zap" },
  { href: "/scroll", label: "Scroll, Cursor & Click", group: "Design", icon: "cpu" },
  { href: "/media", label: "Media & Résumé", group: "Design", icon: "image" },
  { href: "/definitions", label: "Definitions Registry", group: "System", icon: "database" },
  { href: "/languages", label: "Languages", group: "System", icon: "globe" },
];

export const PROFILE_NAV_ITEM: NavItem = {
  href: "/profile",
  label: "Profile & Security",
  group: "Account",
  icon: "user",
};

export const ALL_STUDIO_ITEMS: NavItem[] = [...NAV_ITEMS, PROFILE_NAV_ITEM];

export const NAV_GROUPS = ["Workspace", "Website sections", "Design", "System"] as const;

export function navItemFor(pathname: string): NavItem | undefined {
  return ALL_STUDIO_ITEMS.find((item) => item.href === pathname);
}
