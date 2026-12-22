import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryPage } from "@/components/StoryPage";
import { getDocs, getEdition, getEditions } from "@/lib/content";
import { storyJsonLd } from "@/lib/feeds";
import { rank } from "@/lib/rank";
import { related } from "@/lib/related";
import { hasPage, shareImage, shareName } from "@/lib/share";
import { SITE_NAME } from "@/lib/taxonomy";

export const dynamicParams = false;
export const generateStaticParams = () => getEditions().filter((e) => hasPage(e.date, getEditions()[0].date)).flatMap((e) => e.stories.map((s) => ({ day: e.date, story: s.id })));
type Props = { params: Promise<{ day: string; story: string }> };

async function find(params: Props["params"]) {
  const { day, story: id } = await params;
  const edition = getEdition(day);
  const story = edition?.stories.find((s) => s.id === id);
  return edition && story ? { edition, story } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const hit = await find(params);
  if (!hit) return {};
  const { edition, story } = hit;
  const [url, description] = [`/${edition.date}/${story.id}/`, story.gist ?? story.whyRead];
  return {
    title: story.title, description, alternates: { canonical: url },
    openGraph: { title: story.title, description, type: "article", publishedTime: `${edition.date}T00:00:00Z`, url, siteName: SITE_NAME, images: [shareImage(shareName(edition.date, story.id), story.title)] },
  };
}

export default async function Page({ params }: Props) {
  const hit = await find(params);
  if (!hit) notFound();
  const { edition, story } = hit;
  const order = rank(edition.stories);
  const at = order.findIndex((s) => s.id === story.id);
  const near = (n: number) => { const s = order[at + n]; return s && { id: s.id, title: s.title }; };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: storyJsonLd(edition, story) }} />
      <StoryPage key={story.id} story={story} edition={{ date: edition.date, number: edition.number, title: edition.title, count: order.length }} place={at + 1} previous={near(-1)} next={near(1)} related={related(story.id, getDocs())} />
    </>
  );
}
