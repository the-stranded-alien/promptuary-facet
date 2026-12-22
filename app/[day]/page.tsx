import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditionView } from "@/components/EditionView";
import { getEdition, getEditions } from "@/lib/content";
import { editionJsonLd } from "@/lib/feeds";

export const dynamicParams = false;
export const generateStaticParams = () => getEditions().map((e) => ({ day: e.date }));
type Props = { params: Promise<{ day: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = getEdition((await params).day);
  if (!e) return {};
  return {
    title: e.title, description: e.intro,
    alternates: { canonical: `/${e.date}/`, types: { "text/markdown": `/md/${e.date}.md`, "application/rss+xml": "/rss.xml" } },
    openGraph: { title: e.title, description: e.intro, type: "article", publishedTime: `${e.date}T00:00:00Z`, url: `/${e.date}/` },
  };
}

export default async function Page({ params }: Props) {
  const edition = getEdition((await params).day);
  if (!edition) notFound();
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: editionJsonLd(edition) }} /><EditionView key={edition.date} edition={edition} /></>;
}
