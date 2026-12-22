"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { artFor } from "@/lib/art";
import { longDate, plural } from "@/lib/format";
import type { Story } from "@/lib/schema";
import type { SearchDoc } from "@/lib/search";
import { StoryArt } from "./StoryArt";
import { StoryBody } from "./StoryBody";

interface Near { id: string; title: string }
/** One story on its own: where shared links, search and the archive lead. */
export function StoryPage({ story, edition, place, previous, next, related }: { story: Story; edition: { date: string; number: number; title: string; count: number }; place: number; previous?: Near; next?: Near; related: SearchDoc[] }) {
  const router = useRouter();
  const to = (n?: Near) => n && (() => router.push(`/${edition.date}/${n.id}/`));
  return (
    <div className="f-page f-story-page">
      <div className="f-read-art"><StoryArt art={artFor(story)} /></div>
      <StoryBody story={story} day={edition.date} related={related} onPrevious={to(previous)} onNext={to(next)} />
      <aside className="f-read-from" aria-label="Edition">
        <p>Story {place} of {edition.count} in</p>
        <Link href={`/${edition.date}/`}><b>{edition.title}</b></Link>
        <p>Edition {edition.number}, {longDate(edition.date)}</p>
        <Link className="f-btn f-btn-secondary" href={`/${edition.date}/`}>See {edition.count === 1 ? "the edition" : `all ${plural(edition.count, "story", "stories")}`}</Link>
      </aside>
      {(previous || next) && (
        <nav className="f-pager" aria-label="More from this edition">
          {previous && <Link href={`/${edition.date}/${previous.id}/`}><span>Previous story</span><b>{previous.title}</b></Link>}
          {next && <Link href={`/${edition.date}/${next.id}/`} className="next"><span>Next story</span><b>{next.title}</b></Link>}
        </nav>
      )}
    </div>
  );
}
