import { Suspense } from "react";
import { ResetPasswordPage } from "@/screens/resetPasswordPage";

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          <p className="text-sm text-muted-foreground">Loading reset form…</p>
        </main>
      }
    >
      <ResetPasswordPage />
    </Suspense>
  );
}
