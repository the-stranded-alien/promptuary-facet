import type { Metadata } from "next";
import { PrintList } from "@/components/PrintView";
import "../../print.css";

export const metadata: Metadata = { title: { absolute: "Promptuary Newsletter reading list" }, description: "Print your saved stories with your notes.", robots: { index: false } };
export default function Page() { return <PrintList />; }
