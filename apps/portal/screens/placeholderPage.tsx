import { ArrowLeft, Construction } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <section className="w-full max-w-3xl rounded-2xl border border-border bg-card p-6 sm:p-7">
      <div className="flex items-center gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/35 bg-primary/10 text-primary">
          <Construction className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
            Upcoming Module
          </p>
          <h1 className="text-lg font-bold tracking-tight">{title}</h1>
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        This editor route is wired and ready for the next phase. Navigation,
        search, and permissions are already active.
      </p>
      <Button asChild variant="outline" className="mt-5">
        <Link href="/overview">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to overview
        </Link>
      </Button>
    </section>
  );
}
