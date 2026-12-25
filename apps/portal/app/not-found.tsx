import { StatusPage } from "@/components/shared/statusPages";

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      variant="not-found"
      title="Page not found"
      description="The page you requested does not exist or may have been moved inside Admin Studio."
      action={{ label: "Go to overview", href: "/overview" }}
      secondaryAction={{ label: "Back to sign in", href: "/" }}
    />
  );
}
