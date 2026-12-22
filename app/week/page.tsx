import type { Metadata } from "next";
import { WeekView } from "@/components/WeekView";
import { getWeeks } from "@/lib/content";

export const metadata: Metadata = { title: "This week", description: "The ten most important stories of the week in Facet.", alternates: { canonical: "/week/", types: { "application/rss+xml": "/rss/weekly.xml" } } };
export default function Page() {
  const [week, ...others] = getWeeks();
  return <WeekView week={week} others={others.slice(0, 12).map(({ start, end }) => ({ start, end }))} />;
}
