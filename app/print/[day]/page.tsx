import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintEdition } from "@/components/PrintView";
import { getEdition, getEditions } from "@/lib/content";
import "../../print.css";

export const dynamicParams = false;
export const generateStaticParams = () => getEditions().map((e) => ({ day: e.date }));
type Props = { params: Promise<{ day: string }> };

/** The title is also the name of the file when it's saved as a PDF. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { day } = await params;
  return { title: { absolute: `Promptuary Newsletter ${day}` }, description: "Choose a style and the stories, then print this edition or save it as a PDF.", alternates: { canonical: `/${day}/` }, robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const edition = getEdition((await params).day);
  if (!edition) notFound();
  return <PrintEdition key={edition.date} edition={edition} />;
}
