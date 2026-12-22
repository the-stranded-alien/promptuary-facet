import { getEditions } from "@/lib/content";
import { ALL, FACETS } from "@/lib/facets";
import { rss } from "@/lib/feeds";

export const dynamic = "force-static";
export const dynamicParams = false;
const facets = FACETS.filter((f) => f.id !== ALL.id);
export const generateStaticParams = () => facets.map((f) => ({ file: `${f.id}.xml` }));

/** One feed per facet, such as /rss/frontier.xml. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const file = (await params).file;
  const f = facets.find((x) => `${x.id}.xml` === file);
  return f ? new Response(rss(getEditions(), f), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } }) : new Response("Not found", { status: 404 });
}
