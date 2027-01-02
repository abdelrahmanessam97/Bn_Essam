"use client";

import { StatusPage } from "@/components/shared/statusPages";

export default function StudioError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <StatusPage
      code="500"
      variant="error"
      title="Something went wrong"
      description="This studio page ran into an unexpected problem. Try reloading or return to the overview."
      action={{ label: "Try again", onClick: reset }}
      secondaryAction={{ label: "Back to overview", href: "/overview" }}
    />
  );
}
