import type { Metadata } from "next";
import Link from "next/link";
import { StoryArt } from "@/components/StoryArt";
import { ALL, FACETS } from "@/lib/facets";
import { HUB_URL } from "@/lib/taxonomy";

const COLOURS = ["ink", "violet", "amber", "teal", "magenta", "coral"];

export const metadata: Metadata = { title: "About", description: "What Promptuary Newsletter is and how stories are chosen.", alternates: { canonical: "/about/" } };
export default function Page() {
  return (
    <div className="f-page">
      <header className="f-page-head f-hero f-face" data-facet="amber">
        <div className="f-hero-art"><StoryArt art="loop" /></div>
        <h1>About the newsletter</h1>
        <p className="f-lede">Promptuary Newsletter comes out every day. Each edition is a short list of engineering and AI reading, with one plain reason to read each piece.</p>
      </header>
      <div className="f-prose">
        <p>The pictures are built from the cube in the Promptuary logo. The block in a different colour is the part the story is about. Every topic has its own colour, and Filter shows only the topics, sources or types you want.</p>
        <h2>Views</h2>
        <p>A view is a way to read the same newsletter, such as only AI or only plain English. It decides which stories you see, which one leads and in what order. Switch at the top of any edition, or press 1 to 9. Settings, Your view sets the one you start in, and lets you make your own from topics, sources and words. Your choices stay on your device.</p>
      </div>
      <ul className="f-face-list">{FACETS.map((f, i) => (
        <li key={f.id} className="f-face" data-facet={COLOURS[i % COLOURS.length]}>
          <b>{f.name}</b><p>{f.about}</p>
          <div className="f-row"><a className="f-btn f-btn-primary" href={`/?facet=${f.id}`}>Open<span className="sr-only"> {f.name}</span></a><a className="f-btn f-btn-secondary" href={f.id === ALL.id ? "/rss.xml" : `/rss/${f.id}.xml`}>RSS<span className="sr-only"> for {f.name}</span></a></div>
        </li>
      ))}</ul>
      <div className="f-prose">
        <h2>How stories are chosen</h2>
        <p>Most stories are something to use or learn: new releases, tools, techniques, guides and engineering write-ups. News is the smaller part. We choose the sources: AI labs and startups, open source projects, engineering blogs, research papers, Hacker News and a few news sites. We also look at what other pages lead with, only to know what to look for. We never copy from them. Twice a day an AI model, Claude, goes through what&apos;s new there, opens the articles that look useful, and writes the reason to read and the summary in its own words. A story has to be useful, new and backed by real detail. Each run aims for at least eight stories, and publishes fewer when there aren&apos;t enough good ones. Several articles about one event become one story.</p>
        <p>A script refuses numbers and names that aren&apos;t in the article. No person checks a story before it&apos;s published, so a summary can still be wrong. Every story links to the original. Trust that over our notes.</p>
        <p>The newsletter started on 22 December 2026. The editions from 1 November to 21 December were put together afterwards, with the same rules, from articles published on those days. On 30 December, more releases, tools and guides were added to the December editions in the same way.</p>
        <h2>How stories are ordered</h2>
        <p>The most important story comes first. Importance is worked out from how much it changes for readers (45%), whether it comes from the people who did the work (25%), how much it&apos;s being discussed (15%) and how new it is (15%). Things to use or learn from get a small lift, and news and essays move down a little. Filter lets you sort by date, depth, usefulness or novelty instead. The scores behind those are the AI&apos;s opinion, from 1 to 10.</p>
        <h2>Ways to read</h2>
        <ul>
          <li>On this site, which also works offline once you&apos;ve visited.</li>
          <li>Once a week: <Link href="/week/">the week&apos;s ten most important stories</Link>, finished on Sunday. It has <a href="/rss/weekly.xml">its own feed</a>.</li>
          <li>In a feed reader, with the <a href="/rss.xml">RSS feed</a> of every story, or one view&apos;s feed from the cards above.</li>
          <li>On paper or as a PDF: use the print button on any edition. You can pick the stories and the style, or download the PDF.</li>
          <li>As data: the latest edition as <a href="/latest.json">JSON</a>, and every edition as Markdown, listed in <a href="/llms.txt">llms.txt</a>.</li>
        </ul>
        <h2>Part of Promptuary</h2>
        <p><a href={HUB_URL}>Promptuary</a> is a family of small, private tools that run in your browser. Read how the newsletter handles your data on the <Link href="/privacy/">privacy page</Link>.</p>
      </div>
    </div>
  );
}
