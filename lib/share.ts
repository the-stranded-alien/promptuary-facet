/** The pictures shown when a link is shared. app/og/ draws them at build time. */
const DAYS = 30;
/** Newer stories have a page of their own. Older ones lead to their place in the edition (scripts/finish.ts), which keeps the site under 1 GB. */
export const STORY_DAYS = 90;
export const hasPage = (day: string, newest: string) => Date.parse(`${newest}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`) < STORY_DAYS * 86_400_000;
export const storyPath = (day: string, id: string, newest = day) => (hasPage(day, newest) ? `/${day}/${id}/` : `/${day}/#${id}`);
export const shareName = (day: string, id?: string) => (id && isRecent(day) ? `${day}--${id}` : day);
/** Links are shared while they're new, so older stories use their edition's picture. That keeps the site small. */
export const isRecent = (day: string, now = Date.now()) => now - Date.parse(`${day}T00:00:00Z`) < DAYS * 86_400_000;
export const shareImage = (name: string, alt: string) => ({ url: `/og/${name}.png`, width: 1200, height: 630, alt });
