# Changelog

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
