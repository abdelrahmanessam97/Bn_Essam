export function AuthScreen({ children }: { children: React.ReactNode }) {
  return (
    <main
      className="flex min-h-screen items-center justify-center bg-background px-[18px] py-7 text-foreground"
      style={{
        backgroundImage:
          "radial-gradient(circle at 18% 12%, color-mix(in srgb, var(--primary) 18%, transparent), transparent 36%)",
      }}
    >
      {children}
    </main>
  );
}

export const authCardClassName =
  "w-full max-w-[440px] rounded-[22px] border border-border bg-card px-6 py-7 shadow-[0_28px_70px_rgba(0,0,0,0.32)] sm:px-7 sm:py-8";

export const authInputClassName =
  "min-h-[46px] rounded-xl border-border bg-background px-3 text-[15px] focus-visible:border-primary focus-visible:ring-0";

export const authSubmitClassName =
  "mt-3 min-h-[46px] w-full rounded-xl bg-primary text-sm font-bold text-primary-foreground hover:bg-primary/90";
