import { importance } from "./rank";
import type { Story } from "./schema";

/**
 * How the front page is laid out. big: one story towers over the rest. standard: a lead with the day in short beside it.
 * quiet: a handful of stories, in one calm column.
 */
export type Layout = "big" | "standard" | "quiet";
export interface Front {
  layout: Layout;
  lead: Story;
  /** The day in 30 seconds: what happened in the top stories. Empty when the page is short enough to read as it is. */
  short: Story[];
  /** Need to know. */
  need: Story[];
  /** Worth your time. */
  worth: Story[];
  /** In brief: one line each. */
  brief: Story[];
}

/** Divides stories that are already in order. Never drops or reorders one. */
export function frontPage(stories: Story[]): Front {
  const [lead, ...rest] = stories;
  if (stories.length <= 4) return { layout: "quiet", lead, short: [], need: [], worth: rest, brief: [] };
  const first = importance(lead);
  const big = lead.importance !== undefined && first >= 8 && first - importance(rest[0]) >= 1.2;
  const after = rest.slice(3);
  // Six get their reason to read, unless that leaves a single line under “In brief”.
  const n = after.length <= 6 ? after.length : after.length === 7 ? 5 : 6;
  return { layout: big ? "big" : "standard", lead, short: stories.slice(0, 3), need: rest.slice(0, 3), worth: after.slice(0, n), brief: after.slice(n) };
}
