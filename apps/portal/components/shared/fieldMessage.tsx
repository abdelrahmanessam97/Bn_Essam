import { AlertCircle } from "lucide-react";

export function FieldMessage({
  message,
  id,
}: {
  message?: string;
  id?: string;
}) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      aria-live="polite"
      className="mt-1 flex items-start gap-1.5 text-xs font-medium leading-4 text-destructive animate-in fade-in-0 slide-in-from-top-1 duration-150"
    >
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
