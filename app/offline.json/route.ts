import { getEditions } from "@/lib/content";

export const dynamic = "force-static";
/** Pages the service worker keeps for offline reading: the app plus the 14 newest editions. */
export const GET = () => Response.json(["/", "/archive/", "/reading-list/", "/compose/", "/stats/", "/about/", "/privacy/", ...getEditions().slice(0, 14).map((e) => `/${e.date}/`)]);
