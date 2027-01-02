"use client";

import { StatusScreen } from "@/components/shared/statusScreen";
import { useI18n } from "@/store/portfolioStore";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();
  return (
    <StatusScreen
      code="500"
      title={t("errorTitle", "Something Went Wrong")}
      description={t(
        "errorDesc",
        "An unexpected error occurred while rendering this view.",
      )}
      onRetry={reset}
    />
  );
}
