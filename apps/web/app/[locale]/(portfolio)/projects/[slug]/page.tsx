import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProjectDetailPage } from "@/screens/projectDetailPage";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

export async function generateStaticParams() {
  try {
    const response = await fetch(`${API_BASE}/web/projects?page=1&limit=100`);
    if (response.ok) {
      const payload = (await response.json()) as {
        data?: Array<{ slug?: string }>;
      };
      const slugs = (payload.data ?? [])
        .map((project) => project.slug)
        .filter((slug): slug is string => Boolean(slug))
        .map((slug) => ({ slug }));
      if (slugs.length > 0) return slugs;
    }
  } catch {
    // Fall through to a known seed slug so Cache Components can validate.
  }
  return [{ slug: "elsewedy-electric" }];
}

async function ProjectRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let missing = false;
  try {
    const response = await fetch(
      `${API_BASE}/web/projects/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );
    missing = response.status === 404;
  } catch {
    // The client screen handles API downtime.
  }
  if (missing) notFound();

  return <ProjectDetailPage />;
}

export default function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <ProjectRoute params={params} />
    </Suspense>
  );
}

