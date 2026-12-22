import type { Metadata } from "next";
import { EditionView } from "@/components/EditionView";
import { getEditions } from "@/lib/content";
import { editionJsonLd } from "@/lib/feeds";

export const metadata: Metadata = { alternates: { canonical: "/", types: { "application/rss+xml": "/rss.xml" } } };

export default function Page() {
  const edition = getEditions()[0];
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: editionJsonLd(edition) }} /><EditionView edition={edition} /></>;
}
