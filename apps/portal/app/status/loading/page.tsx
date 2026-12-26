import { Suspense } from "react";
import { connection } from "next/server";
import { FullPageLoader } from "@/components/shared/spinner";

async function DelayedReady() {
  await connection();
  await new Promise((resolve) => setTimeout(resolve, 8000));
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <p className="text-sm text-muted-foreground">The loading page finished.</p>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<FullPageLoader label="Loading Admin Studio…" />}>
      <DelayedReady />
    </Suspense>
  );
}
