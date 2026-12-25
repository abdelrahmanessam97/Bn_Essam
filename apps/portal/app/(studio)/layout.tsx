import { AdminShell } from "@/components/admin/adminShell";

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
