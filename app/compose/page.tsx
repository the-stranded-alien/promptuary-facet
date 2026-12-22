import type { Metadata } from "next";
import { ComposeView } from "@/components/ComposeView";

export const metadata: Metadata = { title: "Compose", description: "Build an edition of the newsletter in your browser.", robots: { index: false } };
export default function Page() { return <ComposeView />; }
