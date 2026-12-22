/** Release notes shown in Settings → Versions. Newest first; at most 4 points each. */
export const APP_VERSION = "1.0.1";
export interface Release { version: string; date: string; notes: string[] }
export const RELEASES: Release[] = [
  {
    version: "1.0.1",
    date: "2026-12-22",
    notes: [
      "Every update now also searches the web for articles from the last 12 hours.",
      "No limit on the number of stories. If something is relevant, it's published.",
    ],
  },
  {
    version: "1.0.0",
    date: "2026-12-22",
    notes: [
      "Read each edition as a front page, with original pictures and a colour for every topic. Filter it, sort it, and search the archive.",
      "Save stories and write private notes. They stay on your device, with version history, Markdown export and backups.",
      "Build an edition in Compose, then export it for the site or as a ready-to-send email.",
      "Works offline, prints to a clean PDF, and comes in light, dark and high contrast.",
    ],
  },
];
