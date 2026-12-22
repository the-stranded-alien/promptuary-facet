import type { Metadata } from "next";
import { ComponentsView } from "@/components/ComponentsView";

/** Not linked from anywhere: a place to see every control in every state. The browser tests check it. */
export const metadata: Metadata = { title: "Components", robots: { index: false } };
export default function Page() { return <ComponentsView />; }
