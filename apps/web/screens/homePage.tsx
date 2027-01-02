"use client";

import {
  ArsenalSection,
  CapabilitiesSection,
  ExperienceSection,
  HeroSection,
  HomeContactSection,
  MarqueeSection,
  ProjectsSection,
} from "@/components/home/homeSections";
import { PageHydrated } from "@/components/shared/pageHydrated";
import { ShaderBackdrop } from "@/components/three/shaderBackdrop";
import { usePortfolioStore } from "@/store/portfolioStore";
import type { ContentSection } from "@/types/api";

const DEFAULT_SECTIONS: ContentSection[] = [
  { id: "hero", label: "Hero", visible: true, order: 0, fields: {} },
  { id: "marquee", label: "Marquee", visible: true, order: 1, fields: {} },
  { id: "projects", label: "Projects", visible: true, order: 2, fields: {} },
  { id: "capabilities", label: "Capabilities", visible: true, order: 3, fields: {} },
  { id: "arsenal", label: "Arsenal", visible: true, order: 4, fields: {} },
  { id: "experience", label: "Experience", visible: true, order: 5, fields: {} },
  { id: "contact", label: "Contact", visible: true, order: 6, fields: {} },
];

export function HomePage() {
  const content = usePortfolioStore((s) => s.content);
  const sourceSections = content?.sections ?? DEFAULT_SECTIONS;

  const visibleSections = [...sourceSections]
    .filter((sec) => sec.visible)
    .sort((a, b) => a.order - b.order);

  return (
    <main className="relative mx-auto min-w-0 max-w-7xl">
      <ShaderBackdrop />
      <div className="relative z-10">
        {visibleSections.map((section) => (
          <SectionRenderer key={section.id} section={section} />
        ))}
      </div>
      <PageHydrated />
    </main>
  );
}

function SectionRenderer({ section }: { section: ContentSection }) {
  switch (section.id) {
    case "hero":
      return <HeroSection section={section} />;
    case "marquee":
    case "philosophy":
      return <MarqueeSection section={section} />;
    case "projects":
      return <ProjectsSection section={section} />;
    case "capabilities":
      return <CapabilitiesSection section={section} />;
    case "arsenal":
      return <ArsenalSection section={section} />;
    case "experience":
      return <ExperienceSection section={section} />;
    case "contact":
      return <HomeContactSection section={section} />;
    default:
      return null;
  }
}
