import type { Metadata } from "next";
import { ArchiveView } from "@/components/ArchiveView";
import { getMetas } from "@/lib/content";

export const metadata: Metadata = { title: "Archive", description: "Every edition of the newsletter, by month, with search.", alternates: { canonical: "/archive/" } };
export default function Page() {
  const metas = getMetas();
  const facets: Record<string, number> = {};
  for (const m of metas) for (const [id, n] of Object.entries(m.facets)) facets[id] = (facets[id] ?? 0) + n;
  return <ArchiveView totals={{ editions: metas.length, stories: metas.reduce((n, m) => n + m.count, 0), facets }} />;
}
