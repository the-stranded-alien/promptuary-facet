import { describe, expect, it } from "vitest";
import { weeklyRss } from "@/lib/feeds";
import { FACETS, storiesIn } from "@/lib/facets";
import { weekSpan } from "@/lib/format";
import { parseEditions } from "@/lib/load";
import { rank } from "@/lib/rank";
import { hasPage, storyPath } from "@/lib/share";
import { mondayOf, WEEK_TOP, weeksOf } from "@/lib/week";

const edition = (date: string, n: number, over: (i: number) => object = () => ({})) => ({
  name: `${date}.json`,
  text: JSON.stringify({ date, title: `Edition ${date}`, stories: Array.from({ length: n }, (_, i) => ({ id: `s-${date}-${i}`, title: `Story ${i} & co`, url: `https://example.com/${date}/${i}`, authors: ["A"], source: "blogs", type: "news", topic: "databases", whyRead: "Because.", scores: { interest: 5 }, importance: 5, ...over(i) })) }),
});

describe("the weekly edition", () => {
  it("runs from Monday to Sunday", () => {
    expect(["2026-12-21", "2026-12-27", "2026-12-28", "2027-01-01"].map(mondayOf)).toEqual(["2026-12-21", "2026-12-21", "2026-12-28", "2026-12-28"]);
    expect(weekSpan("2026-12-21", "2026-12-27")).toBe("21 to 27 December");
    expect(weekSpan("2026-12-28", "2027-01-03")).toBe("28 December to 3 January");
  });
  it("is done once the Sunday edition is out", () => {
    const upTo = (last: string) => weeksOf(parseEditions([edition("2026-12-21", 12), edition(last, 3)]))[0].done;
    expect(upTo("2026-12-26")).toBe(false);
    expect(upTo("2026-12-27")).toBe(true);
  });
  it("skips past weeks that fit in ten, but always has this one", () => {
    const weeks = weeksOf(parseEditions([edition("2026-12-28", 2), edition("2026-12-22", 4), edition("2026-12-15", 8), edition("2026-12-16", 8)]));
    expect(weeks.map((w) => [w.start, w.days, w.total])).toEqual([["2026-12-28", 1, 2], ["2026-12-14", 2, 16]]);
  });
  it("keeps the week's most important stories, whichever day they came out", () => {
    const [week] = weeksOf(parseEditions([edition("2026-12-23", 30, (i) => ({ importance: 1 + i / 10 })), edition("2026-12-21", 2, () => ({ importance: 9.5 }))]));
    const top = rank(week.items.map((x) => x.story)).slice(0, WEEK_TOP);
    expect(top.slice(0, 2).map((s) => s.id).sort()).toEqual(["s-2026-12-21-0", "s-2026-12-21-1"]);
    expect(week.items.length).toBeLessThan(32);
  });
  it("has enough for every facet to show its own ten", () => {
    const all = parseEditions([edition("2026-12-21", 30, () => ({ importance: 9 })), edition("2026-12-22", 12, () => ({ topic: "ai", importance: 2 }))]);
    const [week] = weeksOf(all);
    const frontier = FACETS.find((f) => f.id === "frontier")!;
    expect(storiesIn(week.items.map((x) => x.story), frontier).length).toBeGreaterThanOrEqual(WEEK_TOP);
  });
  it("puts finished weeks in the feed, and escapes them", () => {
    const xml = weeklyRss(weeksOf(parseEditions([edition("2026-12-28", 12), edition("2026-12-27", 12)])));
    expect(xml.match(/<item>/g)).toHaveLength(1);
    expect(xml).toContain("https://facet.promptuary.in/week/2026-12-21/");
    expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;|#)/);
  });
});

it("old story links lead to the story's place in its edition", () => {
  expect(storyPath("2026-12-22", "a")).toBe("/2026-12-22/a/");
  expect(hasPage("2026-01-01", "2026-03-31")).toBe(true);
  expect(hasPage("2026-01-01", "2026-04-01")).toBe(false);
  expect(storyPath("2026-01-01", "a", "2026-12-22")).toBe("/2026-01-01/#a");
});
