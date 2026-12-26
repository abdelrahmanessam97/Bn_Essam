import { notFound } from "next/navigation";
import { navItemFor } from "@/lib/nav";
import { PlaceholderPage } from "@/screens/placeholderPage";

export default async function Page({
  params,
}: {
  params: Promise<{ sectionId: string }>;
}) {
  const { sectionId } = await params;
  const item = navItemFor(`/sections/${sectionId}`);
  if (!item) notFound();
  return <PlaceholderPage title={item.label} />;
}
