"use client";

import { CheckCircle, Link as LinkIcon, Message, More, Notes, Share } from "@/icons";
import type { Story } from "@/lib/schema";
import { SITE_URL } from "@/lib/taxonomy";
import { useFacet } from "./FacetProvider";
import { Menu } from "./ui";

/** Everything you can do with a story besides reading and saving it. */
export function StoryMenu({ story, day }: { story: Story; day: string }) {
  const { library, libraryState, markRead, toast, ui } = useFacet();
  const busy = libraryState !== "ready";
  const read = Boolean(library.read[story.id]);
  const noted = Boolean(library.notes[story.id]?.body.trim());
  const link = `${SITE_URL}/${day}/${story.id}/`;
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      toast({ message: "Link copied." });
    } catch {
      toast({ tone: "error", message: "Your browser blocked copying. Open the story and copy its address instead." });
    }
  }
  const share = () => void navigator.share({ title: story.title, text: story.gist ?? story.whyRead, url: link }).catch(() => undefined);
  return (
    <Menu label={`More for ${story.title}`} title="More" items={[
      { label: noted ? "Edit note" : "Add note", icon: Notes, disabled: busy, onSelect: () => ui.setNote({ id: story.id, day, title: story.title, url: story.url }) },
      { label: read ? "Mark as unread" : "Mark as read", icon: CheckCircle, disabled: busy, onSelect: () => markRead(story.id, !read) },
      { divider: true },
      { label: "Copy link", icon: LinkIcon, onSelect: copyLink },
      ...(typeof navigator !== "undefined" && "share" in navigator ? [{ label: "Share…", icon: Share, onSelect: share }] : []),
      ...(story.discussionUrl ? [{ label: "Open the discussion", icon: Message, onSelect: () => window.open(story.discussionUrl, "_blank", "noopener,noreferrer") }] : []),
    ]}><More size={18} /></Menu>
  );
}
