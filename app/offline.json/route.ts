import { getEditions } from "@/lib/content";
import { TOPICS } from "@/lib/taxonomy";

export const dynamic = "force-static";
/** Pages the service worker keeps for offline reading: the app plus the 14 newest editions. */
export const GET = () => Response.json(["/", "/archive/", ...TOPICS.map((t) => `/topic/${t.id}/`), "/reading-list/", "/compose/", "/stats/", "/about/", "/privacy/", ...getEditions().slice(0, 14).map((e) => `/${e.date}/`)]);
