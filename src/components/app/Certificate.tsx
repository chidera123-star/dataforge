import { headers } from "next/headers";
import QRCode from "qrcode";
import { LogoMark } from "@/components/site/Logo";
import { dateShort } from "@/lib/format";

export async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

/** The printable certificate: name, programme, date, unique ID, branding, QR verification. */
export async function Certificate({ code, studentName, programmeTitle, issuedOn, revoked }: {
  code: string; studentName: string; programmeTitle: string; issuedOn: string; revoked?: boolean;
}) {
  const verifyUrl = `${await siteOrigin()}/verify?code=${code}`;
  const qr = await QRCode.toString(verifyUrl, { type: "svg", margin: 0, color: { dark: "#0B1F3A", light: "#00000000" } });

  return (
    <div className="certificate relative mx-auto aspect-[1.414] w-full max-w-[960px] overflow-hidden rounded-2xl border border-line bg-white p-[5%] text-center shadow-[0_30px_80px_-40px_rgba(11,31,58,0.35)] print:rounded-none print:border-0 print:shadow-none">
      <div className="pointer-events-none absolute inset-[2.2%] rounded-xl border border-navy/15" />
      <div className="absolute inset-x-0 top-0 h-[6px] bg-gradient-to-r from-teal via-teal to-orange" />
      {revoked && <div className="absolute right-6 top-6 rounded-full bg-error px-3 py-1 text-[11px] font-semibold text-white">REVOKED</div>}
      <div className="flex h-full flex-col items-center justify-between">
        <div className="flex flex-col items-center">
          <LogoMark size={44} />
          <p className="mt-2 font-display text-[15px] font-bold tracking-[-0.02em]"><span className="text-navy">Data</span><span className="text-orange">Forge</span> <span className="font-medium text-slate">Analytics Limited</span></p>
        </div>
        <div>
          <p className="eyebrow">Certificate of completion</p>
          <p className="mt-[3%] text-[13px] text-slate">This certifies that</p>
          <p className="mt-2 font-serif text-[clamp(28px,5vw,54px)] italic leading-tight text-navy">{studentName}</p>
          <p className="mt-3 text-[13px] text-slate">has successfully completed</p>
          <p className="mt-2 font-display text-[clamp(18px,2.6vw,28px)] font-semibold tracking-[-0.03em] text-navy">{programmeTitle}</p>
        </div>
        <div className="flex w-full items-end justify-between gap-6 text-left">
          <div className="text-[11.5px]">
            <p className="text-muted">Date of completion</p>
            <p className="font-medium text-navy">{dateShort(issuedOn)}</p>
            <p className="mt-3 text-muted">Certificate ID</p>
            <p className="font-mono font-medium tracking-wider text-navy">{code}</p>
          </div>
          <div className="flex items-end gap-3 text-right">
            <p className="max-w-[150px] text-[10.5px] leading-snug text-muted">Scan to verify, or enter the ID at {verifyUrl.replace(/^https?:\/\//, "").replace(/\?.*$/, "")}</p>
            <div className="h-[72px] w-[72px] [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
          </div>
        </div>
      </div>
    </div>
  );
}
