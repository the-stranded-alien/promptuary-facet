import { getEditions, getYears } from "@/lib/content";
import { toDocs } from "@/lib/search";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => getYears().map((y) => ({ file: `${y}.json` }));
/** The search index, a file for each year. Fetched the first time someone searches. */
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const year = (await params).file.slice(0, 4);
  return Response.json(toDocs(getEditions().filter((e) => e.date.startsWith(year))));
}
