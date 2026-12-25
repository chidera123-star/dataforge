export type One<T> = T | T[] | null | undefined;
/** Supabase returns joined rows as an object or a one-item array depending on the relation. */
export const one = <T,>(v: One<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));

const tz = "Africa/Lagos";

export const dateTime = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: tz }) : "—";

export const dateShort = (s: string | null | undefined) =>
  s ? new Date(s.length === 10 ? s + "T00:00:00" : s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: tz }) : "—";

export const money = (amount: number | string | null | undefined, currency = "NGN") =>
  amount == null ? "—" : new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount));

/** Value for <input type="datetime-local"> in Lagos time. */
export function toLocalInput(s: string | null | undefined) {
  if (!s) return "";
  const d = new Date(s);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour") === "24" ? "00" : get("hour")}:${get("minute")}`;
}

/** Parse a datetime-local value entered in Lagos time (UTC+1, no DST). */
export function fromLocalInput(v: string) {
  if (!v) return null;
  const d = new Date(`${v}:00+01:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function initials(name: string | null | undefined) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

/** Turn a YouTube, Vimeo or Loom link into an embeddable URL. */
export function embedUrl(url: string | null | undefined) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v") ?? u.pathname.split("/").pop();
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (u.hostname === "youtu.be") return `https://www.youtube-nocookie.com/embed${u.pathname}`;
    if (u.hostname.includes("vimeo.com")) return `https://player.vimeo.com/video/${u.pathname.split("/").filter(Boolean).pop()}`;
    if (u.hostname.includes("loom.com")) return url.replace("/share/", "/embed/");
    if (/\.(mp4|webm)$/i.test(u.pathname)) return url;
  } catch {}
  return null;
}

export const isHttpUrl = (v: string) => /^https?:\/\/\S+$/i.test(v);
