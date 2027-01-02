import { PortfolioShell } from "@/components/layout/portfolioShell";

export default function PortfolioGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PortfolioShell>{children}</PortfolioShell>;
}
