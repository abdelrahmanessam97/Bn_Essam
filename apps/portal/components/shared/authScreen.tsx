export function AuthScreen({ children }: { children: React.ReactNode }) {
  return (
    <main
      className="flex min-h-screen items-center justify-center px-[18px] py-7"
      style={{
        background:
          "radial-gradient(circle at 18% 12%, rgba(254,102,1,0.16), transparent 34%), #050506",
      }}
    >
      {children}
    </main>
  );
}

export const authCardClassName =
  "w-full max-w-[440px] rounded-[22px] border border-[rgba(244,244,245,0.12)] bg-[#0c0c0e] px-6 py-7 shadow-[0_28px_70px_rgba(0,0,0,0.45)] sm:px-7 sm:py-8";

export const authInputClassName =
  "min-h-[46px] rounded-xl border-border bg-[#09090b] px-3 text-[15px] focus-visible:border-primary focus-visible:ring-0";

export const authSubmitClassName =
  "mt-3 min-h-[46px] w-full rounded-xl bg-primary text-sm font-bold text-[#140800] hover:bg-primary/90";
