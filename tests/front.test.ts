import { describe, expect, it } from "vitest";
import { frontPage } from "@/lib/front";
import type { Story } from "@/lib/schema";

const stories = (n: number, first?: number): Story[] => Array.from({ length: n }, (_, i) => ({
  id: `s${i}`, title: `Story ${i}`, url: "https://example.com", authors: [], source: "blogs", type: "news", topic: "ai", whyRead: "Read this.", scores: { interest: 7 },
  importance: i === 0 && first ? first : 6,
}));

describe("the front page", () => {
  it("keeps every story, in order, whatever the number", () => {
    for (let n = 1; n <= 40; n++) {
      const all = stories(n);
      const f = frontPage(all);
      expect([f.lead, ...f.need, ...f.worth, ...f.brief].map((s) => s.id)).toEqual(all.map((s) => s.id));
      expect(f.brief.length).not.toBe(1);
    }
  });
  it("fits the layout to the day", () => {
    expect(frontPage(stories(3)).layout).toBe("quiet");
    expect(frontPage(stories(12)).layout).toBe("standard");
    expect(frontPage(stories(12, 9)).layout).toBe("big");
    expect(frontPage(stories(12, 6.5)).layout).toBe("standard");
    expect(frontPage(stories(12)).short).toHaveLength(3);
    expect(frontPage(stories(4)).short).toHaveLength(0);
  });
});
