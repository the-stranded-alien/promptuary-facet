import Link from "next/link";
import { TOPICS } from "@/lib/taxonomy";

export function TopicLinks({ current }: { current?: string }) {
  return (
    <nav className="f-topics" aria-label="Topics">
      {TOPICS.map((t) => <Link key={t.id} href={`/topic/${t.id}/`} aria-current={t.id === current ? "page" : undefined}><i className="f-dot" data-facet={t.facet} aria-hidden="true" />{t.label}</Link>)}
    </nav>
  );
}
