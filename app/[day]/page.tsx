import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditionView } from "@/components/EditionView";
import { getEdition, getEditions } from "@/lib/content";
import { editionJsonLd } from "@/lib/feeds";
import { shareImage } from "@/lib/share";
import { SITE_NAME } from "@/lib/taxonomy";

export const dynamicParams = false;
export const generateStaticParams = () => getEditions().map((e) => ({ day: e.date }));
type Props = { params: Promise<{ day: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = getEdition((await params).day);
  if (!e) return {};
  return {
    title: e.title, description: e.intro,
    alternates: { canonical: `/${e.date}/`, types: { "text/markdown": `/md/${e.date}.md`, "application/rss+xml": "/rss.xml" } },
    openGraph: { title: e.title, description: e.intro, type: "article", publishedTime: `${e.date}T00:00:00Z`, url: `/${e.date}/`, siteName: SITE_NAME, images: [shareImage(e.date, e.title)] },
  };
}

export default async function Page({ params }: Props) {
  const edition = getEdition((await params).day);
  if (!edition) notFound();
  const all = getEditions(), at = all.findIndex((e) => e.date === edition.date);
  const near = (n: number) => { const e = all[at + n]; return e && { date: e.date, title: e.title }; };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: editionJsonLd(edition) }} /><EditionView key={edition.date} edition={edition} older={near(1)} newer={near(-1)} /></>;
}
