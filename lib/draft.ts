import { domainOf, slugify } from "./format";
import type { Draft, DraftStory } from "./library";
import type { EditionFile } from "./schema";

export const newKey = () => crypto.randomUUID();

export const blankStory = (): DraftStory => ({
  key: newKey(), id: "", title: "", url: "", authors: "", source: "blogs", type: "deep_dive", topic: "engineering",
  art: "", whyRead: "", summary: "", interest: "7", depth: "", novelty: "", utility: "", discussionUrl: "",
});
export const blankDraft = (date: string): Draft => ({ id: newKey(), date, title: "", intro: "", stories: [blankStory()], updatedAt: Date.now() });

/** What a pasted link says about a story. Only fills in what's certain. */
export function guessFromUrl(url: string): Partial<Pick<DraftStory, "source" | "type" | "title">> {
  const host = domainOf(url);
  if (host === "github.com") {
    const [, repo] = new URL(url).pathname.split("/").filter(Boolean);
    return { source: "github", type: "tool", ...(repo ? { title: repo } : {}) };
  }
  if (host === "arxiv.org" || host === "dl.acm.org" || host === "openreview.net") return { source: "papers", type: "research" };
  if (host === "news.ycombinator.com") return { source: "hn" };
  return {};
}

const num = (s: string) => (s.trim() === "" ? undefined : Number(s));

/** Form values → the edition file's shape. The result still has to pass checkEdition(). */
export function draftToEdition(d: Draft): unknown {
  return {
    date: d.date,
    title: d.title.trim(),
    ...(d.intro.trim() ? { intro: d.intro.trim() } : {}),
    stories: d.stories.map((s) => {
      const scores: Record<string, number | undefined> = { interest: num(s.interest), depth: num(s.depth), novelty: num(s.novelty), utility: num(s.utility) };
      for (const k of Object.keys(scores)) if (scores[k] === undefined) delete scores[k];
      return {
        id: s.id.trim() || slugify(s.title),
        title: s.title.trim(),
        url: s.url.trim(),
        authors: s.authors.split(",").map((a) => a.trim()).filter(Boolean),
        source: s.source, type: s.type, topic: s.topic,
        ...(s.art ? { art: s.art } : {}),
        whyRead: s.whyRead.trim(),
        ...(s.summary.trim() ? { summary: s.summary.trim() } : {}),
        scores,
        ...s.extra,
        ...(s.discussionUrl.trim() ? { discussionUrl: s.discussionUrl.trim() } : {}),
      };
    }),
  };
}

export function editionToDraft(e: EditionFile): Draft {
  const str = (n?: number) => (n === undefined ? "" : String(n));
  return {
    id: newKey(), date: e.date, title: e.title, intro: e.intro ?? "", updatedAt: Date.now(),
    stories: e.stories.map((s) => ({
      key: newKey(), id: s.id, title: s.title, url: s.url, authors: s.authors.join(", "), source: s.source, type: s.type, topic: s.topic,
      art: s.art ?? "", whyRead: s.whyRead, summary: s.summary ?? "", discussionUrl: s.discussionUrl ?? "",
      interest: str(s.scores.interest), depth: str(s.scores.depth), novelty: str(s.scores.novelty), utility: str(s.scores.utility),
      extra: Object.fromEntries((["gist", "importance", "published", "also", "tags", "plain"] as const).filter((k) => s[k] !== undefined).map((k) => [k, s[k]])),
    })),
  };
}

export const stamp = (d: Draft): Draft => ({ ...d, updatedAt: Date.now() });
