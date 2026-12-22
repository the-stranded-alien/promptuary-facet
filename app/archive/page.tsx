import type { Metadata } from "next";
import { ArchiveView } from "@/components/ArchiveView";

export const metadata: Metadata = { title: "Archive", description: "Every edition of Facet, by month, with search.", alternates: { canonical: "/archive/" } };
export default function Page() { return <ArchiveView />; }
