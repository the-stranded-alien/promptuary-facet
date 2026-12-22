export function longDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
export function shortDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
/** "Tue 22 December", for narrow screens. */
export function weekDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" }).replace(",", "");
}
/** "21 to 27 December", or "28 December to 3 January" across two months. */
export function weekSpan(start: string, end: string): string {
  const say = (d: string, month: boolean) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", ...(month ? { month: "long" } : {}), timeZone: "UTC" });
  return `${say(start, start.slice(0, 7) !== end.slice(0, 7))} to ${say(end, true)}`;
}
export function monthName(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}
export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
export const addDays = (day: string, n: number): string => iso(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000);
/** The same day in another month, or that month's last day when it's shorter. */
export function addMonths(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return iso(Date.UTC(y, m - 1 + n, Math.min(d, new Date(Date.UTC(y, m + n, 0)).getUTCDate())));
}
/** A month as weeks that start on Monday, with null outside it. */
export function monthWeeks(month: string): (string | null)[][] {
  const [y, m] = month.split("-").map(Number);
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((lead + days) / 7) }, (_, w) => Array.from({ length: 7 }, (_, i) => { const d = w * 7 + i - lead + 1; return d >= 1 && d <= days ? `${month}-${String(d).padStart(2, "0")}` : null; }));
}
export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
export function byline(authors: string[]): string {
  if (authors.length <= 2) return authors.join(" and ");
  return `${authors[0]} and ${authors.length - 1} others`;
}
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ'’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
}
/** Today in the reader's own time zone, as YYYY-MM-DD. */
export function today(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function download(name: string, body: BlobPart, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
