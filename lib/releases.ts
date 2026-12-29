/** Release notes shown in Settings → Versions. Newest first; at most 4 points each. */
export const APP_VERSION = "2.4.0";
export interface Release { version: string; date: string; notes: string[] }
export const RELEASES: Release[] = [
  {
    version: "2.4.0",
    date: "2026-12-30",
    notes: [
      "Every new post on Hacker News is looked at, not only the popular ones, so good articles few people saw can make the page.",
      "Ten more sources, mostly on databases and systems, among them ParadeDB, Percona, QuestDB and matklad.",
    ],
  },
  {
    version: "2.3.0",
    date: "2026-12-30",
    notes: [
      "16 more sources, among them Qwen, DeepSeek, Epoch AI, SQLite, Spring, PHP and Let’s Encrypt.",
      "New versions of ComfyUI, Zed, Terraform, OpenTofu, Tailwind CSS and pandas are followed too.",
    ],
  },
  { version: "2.2.1", date: "2026-12-30", notes: ["The December editions have many more releases, tools and guides, each on the day it came out."] },
  {
    version: "2.2.0",
    date: "2026-12-30",
    notes: [
      "More to use and learn: new releases, tools, techniques and guides now come before news.",
      "More stories every day, and summaries that say what a tool does, how to get it and where it falls short.",
      "Over 130 new sources: AI labs and startups, languages, frameworks, databases and engineering teams.",
    ],
  },
  {
    version: "2.1.0",
    date: "2026-12-23",
    notes: [
      "Help, on the button at the top or with ?, answers questions and lists the shortcuts.",
      "Restoring a backup shows what’s inside first. Add it to what’s here, or replace it.",
      "The newsletter has its own logo, and tells you when a new version is ready.",
      "Settings have the same order as in the other Promptuary apps, with one switch to hide AI features.",
    ],
  },
  { version: "2.0.1", date: "2026-12-22", notes: ["Downloaded files are named promptuary-newsletter instead of facet."] },
  {
    version: "2.0.0",
    date: "2026-12-22",
    notes: [
      "A new look: colour throughout, pictures in full colour and bolder headlines. Facet is now called Promptuary Newsletter, at news.promptuary.in.",
      "Editions for every day since 1 November, put together afterwards from what came out on each day. The first sample stories are gone.",
      "The week in ten stories, finished every Sunday, with its own feed. Pages open faster and the email matches the site.",
      "Full screen: use the button beside the theme, or press Z.",
    ],
  },
  {
    version: "1.9.0",
    date: "2026-12-22",
    notes: [
      "A print preview for every edition: pick the stories and a style, and see each page before you print it.",
      "Magazine has a cover and columns. Compact puts the whole edition on one sheet, both sides.",
      "Print your reading list with your notes, boxes to tick and lines to write on.",
      "A ready PDF of every edition, and small QR codes that open the articles from paper.",
    ],
  },
  {
    version: "1.8.0",
    date: "2026-12-22",
    notes: [
      "Six themes: Light, Paper, Ink, Dark, Midnight and Dusk. See each one before you pick it in Settings, Appearance.",
      "High contrast works in every theme, on screen and in print. Press C, or let it follow your device.",
      "Pick one theme for the day and one for the night, and switch by the clock or with your device. Press T to swap them.",
      "Charts and pictures follow the theme, and email headlines use a reading typeface.",
    ],
  },
  {
    version: "1.7.0",
    date: "2026-12-22",
    notes: [
      "On phones, a bar at the bottom holds Today, Archive, Saved and Search",
      "Swipe a story left to save it, swipe an open story to move to the next one, and swipe the date to change day",
      "Sheets follow your finger and close when you pull them down. Every control is big enough for a thumb",
      "Add the newsletter to your home screen, with its own icon and opening screen",
    ],
  },
  {
    version: "1.6.0",
    date: "2026-12-22",
    notes: [
      "Every story has a page of its own, with the summary, related stories and the original link up front",
      "Press Summary or S to read a story beside the list. Your place is kept, and J and K move to the next one",
      "Shared links now show a picture with the headline",
      "Choose text size, line width and line spacing on any story or in Settings",
    ],
  },
  {
    version: "1.5.0",
    date: "2026-12-22",
    notes: [
      "A new front page: one clear lead, the day in 30 seconds, then Need to know, Worth your time and In brief",
      "The page fits the day: a huge story gets a huge lead, and a quiet day gets a quiet page",
      "Pictures are now fine line drawings, and the archive shows a cover for every edition",
      "Every topic has its own page, with what mattered most and every day before it",
    ],
  },
  {
    version: "1.4.0",
    date: "2026-12-22",
    notes: [
      "33 new sources, from Stripe, Rust and Project Zero to Krebs on Security, 404 Media and the EFF",
      "Each run now checks what other pages lead with, then finds and reads the original, so big stories are less likely to be missed",
      "Every site's rules for automated visitors are checked before anything on it is opened",
    ],
  },
  {
    version: "1.3.0",
    date: "2026-12-22",
    notes: [
      "Views: read only what you care about. Switch between All, Frontier, Plain English, Toolbox, Deep End and On Call at the top of any edition",
      "Settings, Your view sets the one you start in, lets you make your own, and hides stories with words you mute",
      "The most important story now leads. Several articles about one event become one story",
      "Every view has its own link and RSS feed",
    ],
  },
  {
    version: "1.2.0",
    date: "2026-12-22",
    notes: [
      "Press the date to jump to any day from a calendar.",
      "Each story has one Save button. Notes, mark as read, copy link and share are under More.",
      "On a phone, menus, filters, notes and settings open as sheets at the bottom of the screen.",
      "New menus, date picker, search fields and loading states, all usable by keyboard and screen reader.",
    ],
  },
  {
    version: "1.1.0",
    date: "2026-12-22",
    notes: [
      "A calmer page: the day's main story now fits the first screen, on a phone and on a laptop.",
      "Stories are set in Newsreader, a serif made for reading. Choose from five fonts in Settings → Appearance.",
      "One accent colour. Topics are a small dot, icons are plain, and pictures show the part that matters in amber.",
      "Filters and sorting are together behind one button, or press F.",
    ],
  },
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
