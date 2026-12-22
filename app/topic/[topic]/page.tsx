import type { Metadata } from "next";
import { TopicView } from "@/components/TopicView";
import { getEditions } from "@/lib/content";
import { TOPICS, topicLabel, type TopicId } from "@/lib/taxonomy";

/** Older stories stay findable in the archive's search. */
const SHOWN = 150;

export const dynamicParams = false;
export const generateStaticParams = () => TOPICS.map((t) => ({ topic: t.id }));
type Props = { params: Promise<{ topic: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params;
  const label = topicLabel(topic);
  return { title: label, description: `Every ${label} story in the newsletter, newest first.`, alternates: { canonical: `/topic/${topic}/` } };
}

export default async function Page({ params }: Props) {
  const topic = (await params).topic as TopicId;
  const all = getEditions().flatMap((e) => e.stories.filter((s) => s.topic === topic).map((story) => ({ day: e.date, story })));
  return <TopicView topic={topic} items={all.slice(0, SHOWN)} total={all.length} />;
}
