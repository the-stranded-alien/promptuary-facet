/** The pictures shown when a link is shared. app/og/ draws them at build time. */
const DAYS = 60;
export const shareName = (day: string, id?: string) => (id && isRecent(day) ? `${day}--${id}` : day);
/** Links are shared while they're new, so older stories use their edition's picture. That keeps the site small. */
export const isRecent = (day: string, now = Date.now()) => now - Date.parse(`${day}T00:00:00Z`) < DAYS * 86_400_000;
export const shareImage = (name: string, alt: string) => ({ url: `/og/${name}.png`, width: 1200, height: 630, alt });
