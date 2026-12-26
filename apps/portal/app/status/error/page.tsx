import { Suspense } from "react";
import { connection } from "next/server";
import { FullPageLoader } from "@/components/shared/spinner";

async function TriggerError(): Promise<never> {
  await connection();
  throw new Error("Forced failure for the error page test.");
}

export default function Page() {
  return (
    <Suspense fallback={<FullPageLoader label="Testing error boundary…" />}>
      <TriggerError />
    </Suspense>
  );
}
