# Changelog

## 1.2.0 (2026-12-22)

- Own components for select, calendar, date field, segmented control, switch, search field, menu, side panel, bottom sheet, loading and empty states. No browser-default control is left.
- One Save button per story, with the rest under **More**: note, mark as read, copy link, share (where the browser has it) and discussion.
- The date in an edition opens a calendar of every edition.
- Menus and dialogs are bottom sheets on phones. Notes open in a side panel on larger screens.
- `/components/` shows every control in every state. It isn't linked, and the browser tests check it.
- Browser tests run in parallel.

## 1.1.0 (2026-12-22)

- The first screen belongs to the lead story. The large wordmark, topic strip and two dropdowns are gone; the date, edition number and story count share one line.
- Stories, titles and long text are set in Newsreader. Settings → Appearance also offers Source Serif, Literata, Inter and Atkinson Hyperlegible. All are served from this site.
- One accent colour, neutral pictures with one amber block, plain outline icons, topic dots.
- Filter by topic, source and type, and sort, in one panel (`F`).
- A solid header, so text no longer shows through it.

## 1.0.1 (2026-12-22)

- Every scheduled run searches the web for articles from the last 12 hours, next to the sources in the config. `npm run add -- <link>` checks each one: its date, whether it was already published, and whether the site's `robots.txt` allows it.
- No minimum or maximum number of stories, in a run or from one source. Relevance decides.

## 1.0.0 (2026-12-22)

The first version of Facet, the Promptuary newsletter.

- Editions laid out like a front page, with original pictures and a colour for every topic. Filter by topic, source and type, sort by score, and browse or search the archive.
- Stories come from the sources in `config/sources.json`. A scheduled run chooses and summarises new ones twice a day, and never repeats or changes a published story.
- Reading list and private notes, saved on your device, with version history, undo, Markdown export, backup and restore.
- Compose: build an edition, preview it, and export it as JSON for the site or as an email.
- Stats, RSS, Markdown and JSON feeds, print and PDF, offline reading, optional on-device AI, light, dark and high contrast.
