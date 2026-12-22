import { getEditions, getYears } from "@/lib/content";
import { TOPICS } from "@/lib/taxonomy";

export const dynamic = "force-static";
/** What the service worker keeps for offline reading: the app plus the 14 newest editions. */
export const GET = () => Response.json({
  pages: ["/", "/archive/", "/week/", ...TOPICS.map((t) => `/topic/${t.id}/`), "/reading-list/", "/compose/", "/stats/", "/about/", "/privacy/", ...getEditions().slice(0, 14).map((e) => `/${e.date}/`)],
  files: ["/editions.json", ...getYears().map((y) => `/search/${y}.json`), "/promptuary-mark.svg", "/icon-192.png"],
});
