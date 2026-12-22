import type { Metadata } from "next";
import { ReadingListView } from "@/components/ReadingListView";

export const metadata: Metadata = { title: "Reading list", description: "Your saved stories and private notes, kept on this device.", robots: { index: false } };
export default function Page() { return <ReadingListView />; }
