import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WeekView } from "@/components/WeekView";
import { getWeeks } from "@/lib/content";
import { weekSpan } from "@/lib/format";

export const dynamicParams = false;
export const generateStaticParams = () => getWeeks().map((w) => ({ start: w.start }));
type Props = { params: Promise<{ start: string }> };
const find = async (params: Props["params"]) => { const { start } = await params; return getWeeks().find((w) => w.start === start); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const w = await find(params);
  return w ? { title: `The week of ${weekSpan(w.start, w.end)}`, description: "The week's ten most important stories in Facet.", alternates: { canonical: `/week/${w.start}/` } } : {};
}

export default async function Page({ params }: Props) {
  const week = await find(params);
  if (!week) notFound();
  return <WeekView key={week.start} week={week} others={getWeeks().filter((w) => w.start !== week.start).slice(0, 12).map(({ start, end }) => ({ start, end }))} />;
}
