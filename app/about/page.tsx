import type { Metadata } from "next";
import Link from "next/link";
import { HUB_URL } from "@/lib/taxonomy";

export const metadata: Metadata = { title: "About", description: "What Facet is and how stories are chosen.", alternates: { canonical: "/about/" } };
export default function Page() {
  return (
    <div className="f-page">
      <header className="f-page-head"><h1>About Facet</h1></header>
      <div className="f-prose">
        <p>Facet is Promptuary&apos;s newsletter. Each edition is a short list of engineering and AI reading, with one plain reason to read each piece.</p>
        <p>The name comes from the Promptuary logo, a cube with coloured faces. Each edition shows one more side of the field.</p>
        <p>The pictures are built from the same cube. Each topic has its own colour, and the strip at the top of an edition shows how much of it each topic takes up. Press a topic there to see only its stories.</p>
        <h2>How stories are chosen</h2>
        <p>We choose the sources: engineering blogs, AI labs, research papers, Hacker News and a few news sites. Twice a day an AI model, Claude, goes through what&apos;s new there, opens the articles that look useful, and writes the reason to read and the summary in its own words.</p>
        <p>Nobody checks a story before it&apos;s published, so a summary can be wrong. Every story links to the original. Trust that over our notes.</p>
        <h2>How stories are scored</h2>
        <p>Every story gets a score from 1 to 10 for interest, and usually for depth, usefulness and novelty as well. The overall score is a weighted average: interest counts for 40%, depth 25%, usefulness 20% and novelty 15%. The scores are the AI&apos;s opinion, there to help you pick what to read first.</p>
        <h2>Ways to read</h2>
        <ul>
          <li>On this site, which also works offline once you&apos;ve visited.</li>
          <li>In a feed reader, with the <a href="/rss.xml">RSS feed</a>.</li>
          <li>On paper or as a PDF: use the print button on any edition.</li>
          <li>As data: the latest edition as <a href="/latest.json">JSON</a>, and every edition as Markdown, listed in <a href="/llms.txt">llms.txt</a>.</li>
        </ul>
        <h2>Part of Promptuary</h2>
        <p><a href={HUB_URL}>Promptuary</a> is a family of small, private tools that run in your browser. Read how Facet handles your data on the <Link href="/privacy/">privacy page</Link>.</p>
      </div>
    </div>
  );
}
