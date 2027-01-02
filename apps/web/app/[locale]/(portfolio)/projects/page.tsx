import { Suspense } from "react";
import { ProjectsPage } from "@/screens/projectsPage";

export default function AllProjectsRoute() {
  return (
    <Suspense fallback={null}>
      <ProjectsPage />
    </Suspense>
  );
}
