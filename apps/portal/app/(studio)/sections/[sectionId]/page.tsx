import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SectionLoader } from "@/components/shared/spinner";
import { navItemFor } from "@/lib/nav";
import { SectionEditorPage } from "@/screens/sectionEditorPage";

async function SectionRoute({
  params,
}: {
  params: Promise<{ sectionId: string }>;
}) {
  const { sectionId } = await params;
  const item = navItemFor(`/sections/${sectionId}`);
  if (!item) notFound();
  return <SectionEditorPage sectionId={sectionId} label={item.label} />;
}

export default function Page({
  params,
}: {
  params: Promise<{ sectionId: string }>;
}) {
  return (
    <Suspense fallback={<SectionLoader />}>
      <SectionRoute params={params} />
    </Suspense>
  );
}
