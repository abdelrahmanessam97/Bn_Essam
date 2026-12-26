import { cn } from "cn";

export function Skeleton({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "animate-pulse rounded-lg bg-[color-mix(in_srgb,var(--foreground)_9%,transparent)]",
        className,
      )}
      {...props}
    />
  );
}
