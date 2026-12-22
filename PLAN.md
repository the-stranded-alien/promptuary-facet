# Promptuary Facet: plan

Facet is the Promptuary newsletter: engineering and AI reading, chosen and summarised by Claude from a list of sources, with a reason to read each piece. The site is client side only. The name comes from the logo's cube: each edition shows one more side of the field.

The feature list was inspired by The Daily Diff (tdd.cat). No code, text, artwork or editions were taken from it, since it has no licence.

## Done (1.0.0, 2026-12-22)

- [x] **1. Scaffold:** Next.js static export, brand tokens, amber facet, themes, icons, deploy workflow.
- [x] **2. Reading:** validated editions, front-page layout, pictures, filters, sorting, archive, search, RSS, Markdown, JSON, `llms.txt`, sitemap, JSON-LD.
- [x] **3. Reading list:** saved stories, notes with history, read marks, tab sync, backup and restore, ⌘K, keyboard shortcuts.
- [x] **4. Compose:** autosaved drafts, reorder by hand or score, preview, JSON, email HTML and plain text, optional on-device AI.
- [x] **5. Stats, print, offline:** ECharts, A4 print styles, service worker.
- [x] **6. Ship checks:** unit tests, browser tests, axe in four themes, shared brand docs and the hub's Planned list.
- [x] **7. Publishing:** sources in one config file, collect, read and publish scripts, a runbook for the scheduled run, tests with their own content.

## Before it goes live

- [ ] Review or replace the first 21 stories (20 to 22 December, except the last 8 on the 22nd). Their links work, but the summaries and scores are drafts.
- [ ] Create the GitHub repo, push, and turn on Pages.
- [ ] Create the scheduled task (11:59 and 23:59 India time) in an environment with full network access.
- [ ] Add the DNS record: `facet` CNAME to `the-stranded-alien.github.io`.
- [ ] On the hub, move Facet out of "Planned" and add a `/facet/` page.
- [ ] Run Lighthouse on the live site, and try the email in Gmail, Outlook and Apple Mail.
- [ ] Try on-device AI in Chrome with the real model. The tests use a stand-in.

## Later

- [ ] **Sending by email** needs a service (decision D5 in `../PLAN.md`) and a signup form with double opt-in.
- [ ] **Old editions.** Two runs a day add up to about 5,000 stories a year. Split the search index by year before it gets slow.
