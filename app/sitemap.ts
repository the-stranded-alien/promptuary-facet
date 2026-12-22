import type { MetadataRoute } from "next";
import { getEditions } from "@/lib/content";
import { SITE_URL, TOPICS } from "@/lib/taxonomy";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  const editions = getEditions();
  return [
    ...["/", "/archive/", ...TOPICS.map((t) => `/topic/${t.id}/`), "/stats/"].map((p) => ({ url: SITE_URL + p, lastModified: editions[0].date })),
    ...["/about/", "/privacy/"].map((p) => ({ url: SITE_URL + p })),
    ...editions.map((e) => ({ url: `${SITE_URL}/${e.date}/`, lastModified: e.date })),
  ];
}
