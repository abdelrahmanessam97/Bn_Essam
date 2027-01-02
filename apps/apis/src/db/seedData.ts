import {
  DefinitionModel,
  LanguageModel,
  ProjectModel,
  SiteContentModel,
  ThemeSettingsModel,
} from "./models/index.js";
import { websiteTranslations } from "../utils/i18n/website.js";

async function seedContent(): Promise<void> {
  const exists = await SiteContentModel.exists({ key: "main" });
  if (exists) return;

  await SiteContentModel.create({
    key: "main",
    spacing: 64,
    sections: [
      {
        id: "hero",
        label: "Hero + Kinetic 3D Stage",
        visible: true,
        order: 0,
        paddingY: 64,
        fields: {
          word1: "FRONT",
          word1b: "END",
          line2: "REACT & NEXT.JS",
          line3: "ARCHITECT",
          primaryCta: "START A PROJECT",
        },
      },
      {
        id: "marquee",
        label: "Kinetic Marquee & Metrics",
        visible: true,
        order: 1,
        paddingY: 64,
        fields: {
          kicker: "ENGINEERING PHILOSOPHY",
          statement: "PRECISION ARCHITECTURE MEETS KINETIC CRAFT.",
        },
      },
      {
        id: "projects",
        label: "Selected Projects (001–006)",
        visible: true,
        order: 2,
        paddingY: 64,
        fields: {
          title: "SELECTED WORK",
          sideNote: "(06) case studies · 2024 — 2026",
        },
      },
      {
        id: "capabilities",
        label: "Capabilities & Expertise",
        visible: true,
        order: 3,
        paddingY: 64,
        fields: { kicker: "WHAT I ENGINEER", title: "CAPABILITIES" },
      },
      {
        id: "arsenal",
        label: "Technical Arsenal Matrix",
        visible: true,
        order: 4,
        paddingY: 64,
        fields: {
          kicker: "FULL STACK & MOTION ECOSYSTEM",
          title: "TECHNICAL ARSENAL",
        },
      },
      {
        id: "experience",
        label: "Career Journey Timeline",
        visible: true,
        order: 5,
        paddingY: 64,
        fields: { title: "CAREER TIMELINE", currentRoleBadge: "CURRENT ROLE" },
      },
      {
        id: "contact",
        label: "Contact Us Form & Info",
        visible: true,
        order: 6,
        paddingY: 64,
        fields: { heading: "LET'S BUILD SOMETHING BOLD." },
      },
      {
        id: "footer",
        label: "Monumental Editorial Footer",
        visible: true,
        order: 7,
        paddingY: 64,
        fields: { line1: "Feel free to say Hi!", dockButton: "Let's talk" },
      },
    ],
    customText: {
      brandPart1: "ABD",
      brandPart2: "ELRAHMAN",
      brandSub: "ESSAM // STUDIO 26",
      heroWord1: "FRONT",
      heroWord1b: "END",
      heroLine2: "REACT & NEXT.JS",
      heroLine3: "ARCHITECT",
      availability: "AVAILABLE FOR WORK",
      primaryCta: "START A PROJECT",
      heroSub:
        "Crafting high-performance bilingual Arabic & English enterprise platforms, centralized design systems, and kinetic 3D web experiences using Next.js, React, Nuxt, Vue, TypeScript, Framer Motion, GSAP & Three.js.",
      contactTitle: "LET'S BUILD SOMETHING BOLD.",
      aboutGreeting: "Hola.",
      aboutName: "Abd Elrahman Essam Mohmed",
    },
    heroVisual: {
      mode: "hybrid",
      frame: "circle",
      avatarUrl: null,
      zoom: 1.05,
      focusX: 50,
      focusY: 22,
      badgeText: "",
      badgeShow: true,
      hintText: "Cartoon portrait",
      hintShow: true,
    },
    aboutAvatar: {
      url: null,
      show: false,
      frame: "circle",
      zoom: 1,
    },
    capabilities: [
      {
        title: "Frontend Architecture & Design Systems",
        desc: "Feature-based architectures, centralized design tokens, Tailwind CSS v4, shadcn/ui, shadcn-vue, and reusable component libraries.",
        iconType: "lucide",
        iconVal: "layers",
        tags: ["Next.js 15", "Nuxt 4", "shadcn/ui"],
      },
      {
        title: "Bilingual RTL / LTR & Multi-Language UX",
        desc: "Seamless Arabic, English, and French localization with pixel-accurate RTL layouts across tables, dialogs, forms, and navigation.",
        iconType: "lucide",
        iconVal: "globe",
        tags: ["RTL Mirroring", "Dynamic i18n", "Typography"],
      },
      {
        title: "Enterprise & Real-Time Workflows",
        desc: "Paymob checkout, OTP/2FA auth, granular RBAC permissions, SignalR live notifications, MapLibre GL vehicle tracking & DOCX previews.",
        iconType: "lucide",
        iconVal: "cpu",
        tags: ["RBAC", "SignalR", "MapLibre GL"],
      },
      {
        title: "Kinetic Motion, 3D & Performance",
        desc: "GSAP scroll-velocity physics, Framer Motion transitions, Three.js 3D shapes, SSR optimization, code splitting, and 60fps micro-interactions.",
        iconType: "lucide",
        iconVal: "sparkles",
        tags: ["Three.js", "GSAP", "Framer Motion"],
      },
    ],
    links: {
      email: "abdelrahmanessam99b@gmail.com",
      phone: "+966 55 941 7201",
      location: "Al-Falah District, Riyadh, KSA · Cairo, EG",
      whatsapp: "https://wa.me/966559417201",
      github: "",
      linkedin: "",
      resumeMediaId: null,
    },
  });
}

async function seedTheme(): Promise<void> {
  const exists = await ThemeSettingsModel.exists({ key: "main" });
  if (exists) return;

  await ThemeSettingsModel.create({
    key: "main",
    activePreset: "noir",
    colors: {
      bg: "#000000",
      surface: "#0A0A0C",
      ink: "#E2E0E0",
      muted: "#8A8A93",
      border: "rgba(226,224,224,0.16)",
      accent: "#FE6601",
    },
    presets: [
      {
        id: "noir",
        label: "Noir Orange",
        note: "Reference Default",
        swatch: "#FE6601",
        colors: {
          bg: "#000000",
          surface: "#0A0A0C",
          ink: "#E2E0E0",
          muted: "#8A8A93",
          border: "rgba(226,224,224,0.16)",
          accent: "#FE6601",
        },
      },
      {
        id: "cyber",
        label: "Cyber Cyan",
        note: "Deep Slate + Glow",
        swatch: "#06B6D4",
        colors: {
          bg: "#020617",
          surface: "#0F172A",
          ink: "#E2E8F0",
          muted: "#94A3B8",
          border: "rgba(148,163,184,0.2)",
          accent: "#06B6D4",
        },
      },
      {
        id: "violet",
        label: "Royal Violet",
        note: "3D Studio Dark",
        swatch: "#8B5CF6",
        colors: {
          bg: "#090514",
          surface: "#120B24",
          ink: "#EDE9FE",
          muted: "#A78BFA",
          border: "rgba(167,139,250,0.2)",
          accent: "#8B5CF6",
        },
      },
      {
        id: "paper",
        label: "Editorial Light",
        note: "Warm Paper Mode",
        swatch: "#EA580C",
        colors: {
          bg: "#FAF7F2",
          surface: "#FFFFFF",
          ink: "#18181B",
          muted: "#71717A",
          border: "rgba(24,24,27,0.14)",
          accent: "#EA580C",
        },
      },
    ],
    motion: {
      textFx: "SplitText",
      pageTransition: "Curtain Wipe",
      projectLayout: "editorial",
      srDur: 780,
      srStagger: 70,
      srReplay: true,
      pageEnter: "depth",
      wordHighlight: true,
      countUp: true,
      preloaderOn: true,
      preloaderSpeed: 1,
      brandTextStyle: "shimmer",
      photoTilt: 15,
    },
    scroll: {
      scrollFx: "kinetic",
      smoothScroll: true,
      smoothLerp: 0.072,
      wheelMultiplier: 1,
      progressBar: true,
      sectionRail: true,
      parallax: true,
      velocitySkew: true,
      scrollMarquee: true,
      scroll3d: true,
      scrollPower: 1,
      photoScroll: true,
    },
    cursor: {
      cursorMode: "morph",
      cursorSpeed: 0.48,
      clickMode: "full",
      clickSpark: true,
      floatingDock: true,
      langSwitcher: true,
      cmdPalette: true,
    },
    scene3d: {
      shape3D: "torusKnot",
      shaderBg: "aurora",
      speed3D: 1.0,
      showProjectImages: true,
    },
  });
}

async function seedDefinitions(): Promise<void> {
  const count = await DefinitionModel.countDocuments();
  if (count > 0) return;

  await DefinitionModel.insertMany([
    {
      category: "Text Anim",
      key: "text.split-spring",
      label: "SplitText Char Spring",
      meta: "ReactBits · 32ms char stagger",
    },
    {
      category: "Text Anim",
      key: "text.decrypted",
      label: "DecryptedText Scramble",
      meta: "ReactBits · Cyber glyph matrix",
    },
    {
      category: "Transition",
      key: "page.curtain-wipe",
      label: "Curtain Wipe + AE Stamp",
      meta: "Framer Motion · 800ms shutter",
    },
    {
      category: "Transition",
      key: "page.pixel-dissolve",
      label: "Pixel Grid Dissolve",
      meta: "ReactBits · 48 staggered tiles",
    },
    {
      category: "Action FX",
      key: "fx.click-spark",
      label: "ClickSpark Radial Burst",
      meta: "10 accent sparks per click",
    },
    {
      category: "Action FX",
      key: "fx.tilt-spotlight",
      label: "3D Tilt + Spotlight",
      meta: "21st.dev · Pitch/Roll + radial glow",
    },
    {
      category: "3D / Shader",
      key: "scene.torus-knot",
      label: "Three.js Torus Knot",
      meta: "Wireframe + cursor parallax",
    },
    {
      category: "Color",
      key: "color.safety-orange",
      label: "Safety Orange Accent",
      meta: "#FE6601 · Primary Accent Token",
      value: "#FE6601",
    },
    {
      category: "Icon / Media",
      key: "media.brand-logo",
      label: "AE Geometric Monogram",
      meta: "SVG / Custom Upload Supported",
    },
  ]);
}

async function seedLanguages(): Promise<void> {
  const count = await LanguageModel.countDocuments();
  if (count > 0) return;

  await LanguageModel.insertMany([
    {
      code: "en",
      name: "English",
      nativeName: "English",
      direction: "ltr",
      isDefault: true,
      enabled: true,
      translations: {
        navWork: "WORK",
        navCapabilities: "EXPERTISE",
        navExperience: "CAREER",
        navContact: "CONTACT",
        philKicker: "ENGINEERING PHILOSOPHY",
        philTitle: "PRECISION ARCHITECTURE MEETS KINETIC CRAFT.",
        philBody:
          "From high-volume B2B/B2C e-commerce checkouts and real-time fleet maps to multilingual RBAC admin portals, I turn complex business workflows into fast, maintainable, unforgettable interfaces.",
        projectsBigTitle: "SELECTED WORK",
        capBigTitle: "CAPABILITIES",
        arsenalBigTitle: "TECHNICAL ARSENAL",
        expBigTitle: "CAREER TIMELINE",
        footerHi: "Feel free to say Hi!",
        footerTextMe: "Text-me",
        footerResumePrompt: "If you'd like to chew the fat check my",
        footerResume: "Resume",
        aboutGreeting: "Hola.",
        heroWord1: "FRONT",
        heroWord1b: "END",
        ...websiteTranslations.en,
      },
    },
    {
      code: "ar",
      name: "Arabic",
      nativeName: "العربية",
      direction: "rtl",
      isDefault: false,
      enabled: true,
      translations: {
        navWork: "أعمالي",
        navCapabilities: "الخبرات",
        navExperience: "المسيرة",
        navContact: "تواصل معي",
        philKicker: "فلسفة التطوير",
        philTitle: "هندسة برمجية دقيقة مع حركة تفاعلية استثنائية.",
        philBody:
          "من منصات التجارة الإلكترونية الضخمة وخرائط تتبع الأساطيل المباشرة إلى لوحات الإدارة متعددة اللغات، أحوّل متطلبات الأعمال المعقدة إلى واجهات سريعة ومبهرة.",
        projectsBigTitle: "أبرز المشاريع",
        capBigTitle: "القدرات والخبرات",
        arsenalBigTitle: "الترسانة التقنية",
        expBigTitle: "المسيرة المهنية",
        footerHi: "يسعدني تواصلك دائماً!",
        footerTextMe: "راسلني الآن",
        footerResumePrompt: "للاطلاع على خبرتي الكاملة تصفّح",
        footerResume: "السيرة الذاتية",
        aboutGreeting: "أهلاً.",
        heroWord1: "مطوّر",
        heroWord1b: "واجهات",
        ...websiteTranslations.ar,
      },
    },
  ]);
}

async function seedProjects(): Promise<void> {
  const count = await ProjectModel.countDocuments();
  if (count > 0) return;

  await ProjectModel.insertMany([
    {
      slug: "elsewedy-electric",
      idx: "001",
      order: 0,
      visible: true,
      showImage: true,
      title: { en: "ELSEWEDY ELECTRIC", ar: "السويدي إلكتريك" },
      category: { en: "B2C & B2B E-Commerce", ar: "تجارة إلكترونية" },
      description: {
        en: "Bilingual B2C & B2B electrical cables & products e-commerce platform covering discovery, cable estimation, Paymob checkout with duplicate protection, OTP/2FA, and full order tracking.",
        ar: "منصة تجارة إلكترونية ثنائية اللغة للكابلات والمنتجات الكهربائية والدفع عبر Paymob.",
      },
      scope: "E-Commerce / React",
      highlights: [
        "React 19, TypeScript, Vite, Tailwind CSS & Zustand with AR/EN RTL",
        "Paymob checkout, coupons, fees & duplicate-request protection",
        "Phone OTP, 2FA, B2B cable estimator, Meta Pixel & Google Analytics",
      ],
      stack: ["React 19", "TypeScript", "Tailwind", "Zustand", "Paymob", "RTL"],
      photos: [],
    },
    {
      slug: "tashafy",
      idx: "002",
      order: 1,
      visible: true,
      showImage: true,
      title: { en: "TASHAFY", ar: "تشافي" },
      category: { en: "Healthcare & AI Advisor", ar: "الرعاية الصحية" },
      description: {
        en: "Bilingual patient-facing healthcare & medical tourism platform featuring SSR provider discovery, URL-synced filtering, WhatsApp lead flows, and an AI healthcare advisor.",
        ar: "منصة رعاية صحية وسياحة علاجية ثنائية اللغة مع بحث SSR ومستشار صحي ذكي.",
      },
      scope: "Web App / Next.js",
      highlights: [
        "Next.js App Router + SSR provider search & URL state",
        "Conversational AI healthcare advisor with personalized recommendations",
        "OTP consultation forms, CMS blogs & WhatsApp lead integration",
      ],
      stack: ["Next.js", "TypeScript", "SSR Search", "AI Advisor", "Zustand"],
      photos: [],
    },
    {
      slug: "kama-logistics",
      idx: "003",
      order: 2,
      visible: true,
      showImage: true,
      title: { en: "KAMA LOGISTICS", ar: "كاما للوجستيات" },
      category: { en: "Fleet & Live Tracking", ar: "إدارة الأسطول" },
      description: {
        en: "Logistics & fleet management admin portal with feature-based architecture, live MapLibre GL vehicle tracking, SignalR real-time alerts, and centralized design tokens.",
        ar: "بوابة إدارة أساطيل ونقل مع تتبع مباشر للمركبات وإشعارات فورية.",
      },
      scope: "Admin Portal / Nuxt",
      highlights: [
        "Nuxt 4, Vue 3, TypeScript, shadcn-vue & Tailwind v4 tokens",
        "MapLibre GL live tracking & SignalR real-time alerts",
        "Coordinated token refresh, lookup caching & Zod/VeeValidate",
      ],
      stack: ["Nuxt 4", "Vue 3", "shadcn-vue", "MapLibre GL", "SignalR"],
      photos: [],
    },
    {
      slug: "kandil-portal",
      idx: "004",
      order: 3,
      visible: true,
      showImage: true,
      title: { en: "KANDIL PORTAL", ar: "بوابة قنديل" },
      category: { en: "Document & RBAC Admin", ar: "إدارة المستندات" },
      description: {
        en: "Internal employee document management platform with granular user/role access control, Mammoth in-browser DOCX previews, bulk actions, and Recycle Bin recovery.",
        ar: "منصة داخلية لإدارة المستندات مع معاينة DOCX داخل المتصفح وصلاحيات دقيقة.",
      },
      scope: "Admin Portal / Nuxt",
      highlights: [
        "In-browser DOCX previewing via Mammoth & RBAC access rules",
        "Reusable tables, bulk actions, global search & Recycle Bin restore",
        "Full Arabic/English Nuxt i18n RTL dialogs & tables",
      ],
      stack: ["Nuxt 4", "Mammoth DOCX", "RBAC", "Zod", "i18n"],
      photos: [],
    },
    {
      slug: "salahly",
      idx: "005",
      order: 4,
      visible: true,
      showImage: true,
      title: { en: "SALAHLY", ar: "صلّحلي" },
      category: { en: "Field Operations Admin", ar: "إدارة الصيانة" },
      description: {
        en: "Bilingual home-services marketplace admin portal for service requests, technician calendar dispatch, zones, packages, spare parts, and RBAC routes.",
        ar: "لوحة عمليات الصيانة المنزلية وجدولة الفنيين والمناطق وقطع الغيار.",
      },
      scope: "Web App / Next.js",
      highlights: [
        "Calendar-based technician assignment & scheduling",
        "Catalog management for categories, zones, packages & spare parts",
        "Protected RBAC routes & Arabic/English localization",
      ],
      stack: ["React", "Next.js", "Calendar UI", "RBAC", "REST APIs"],
      photos: [],
    },
    {
      slug: "kandil-steel",
      idx: "006",
      order: 5,
      visible: true,
      showImage: true,
      title: { en: "KANDIL STEEL", ar: "قنديل للصلب" },
      category: { en: "Trilingual Web & CMS", ar: "موقع متعدد اللغات" },
      description: {
        en: "Multilingual (Arabic, English, French) industrial website and admin dashboard featuring RBAC, server-side pagination, and debounced search.",
        ar: "موقع صناعي ولوحة إدارة بثلاث لغات (عربي، إنجليزي، فرنسي).",
      },
      scope: "Corporate Web / Nuxt",
      highlights: [
        "AR / EN / FR multilingual Nuxt 3 website & dashboard",
        "Server-side pagination, debounced search & RBAC",
      ],
      stack: ["Nuxt 3", "AR / EN / FR", "RBAC", "Pagination"],
      photos: [],
    },
  ]);
}

export async function seedInitialData(): Promise<void> {
  await Promise.all([
    seedContent(),
    seedTheme(),
    seedDefinitions(),
    seedLanguages(),
    seedProjects(),
  ]);
}
