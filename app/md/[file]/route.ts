import { getEdition, getEditions } from "@/lib/content";
import { editionMarkdown } from "@/lib/feeds";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => getEditions().map((e) => ({ file: `${e.date}.md` }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const e = getEdition((await params).file.replace(/\.md$/, ""));
  return e ? new Response(editionMarkdown(e), { headers: { "Content-Type": "text/markdown; charset=utf-8" } }) : new Response("Not found", { status: 404 });
}
