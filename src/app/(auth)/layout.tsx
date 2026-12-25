import { Logo, LogoMark } from "@/components/site/Logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[360px]">{children}</div>
        </div>
        <p className="text-[11px] text-muted">© 2026 DataForge Analytics Limited</p>
      </div>
      <div className="relative hidden overflow-hidden bg-navy lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(50%_60%_at_20%_90%,rgba(14,154,167,0.35),transparent_70%),radial-gradient(45%_55%_at_90%_10%,rgba(242,107,33,0.22),transparent_70%)]" />
        <div className="relative flex h-full flex-col justify-between p-14">
          <LogoMark size={44} outline />
          <div>
            <p className="font-display text-[44px] font-semibold leading-[1.05] tracking-[-0.035em] text-white">
              From zero
              <br />
              to <span className="font-serif font-normal italic text-orange">job-ready.</span>
            </p>
            <p className="mt-5 max-w-[360px] text-[13.5px] leading-relaxed text-white/55">
              Learn, practise, build projects and prepare for your data career. All in one place.
            </p>
          </div>
          <div className="flex items-end gap-2" aria-hidden="true">
            {[28, 44, 36, 60, 52, 78, 70, 96].map((h, i) => (
              <div key={i} className={`w-6 rounded-t-md ${i === 7 ? "bg-orange" : i % 2 ? "bg-teal" : "bg-teal-light/70"}`} style={{ height: h }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
