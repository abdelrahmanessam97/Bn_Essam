"use client";

import { StatusScreen } from "@/components/shared/statusScreen";
import { useI18n } from "@/store/portfolioStore";

export function NotFoundView() {
  const { t } = useI18n();
  return (
    <StatusScreen
      code="404"
      title={t("notFoundTitle", "Page Not Found")}
      description={t(
        "notFoundDesc",
        "The route you requested does not exist on this portfolio.",
      )}
    />
  );
}
