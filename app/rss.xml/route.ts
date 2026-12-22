import { getEditions } from "@/lib/content";
import { rss } from "@/lib/feeds";

export const dynamic = "force-static";
export const GET = () => new Response(rss(getEditions()), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
