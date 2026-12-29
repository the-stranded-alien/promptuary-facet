# Promptuary Newsletter

The Promptuary newsletter: engineering and AI reading worth your time, with the reason to read each piece.
Stories are chosen and summarised by Claude, twice a day, from the sources in `config/sources.json`.
Part of [Promptuary](https://promptuary.in), the unified hub for AI skills, knowledge, and dev tools.

A static site. There are no accounts, no server and no tracking. Reading lists, notes and drafts are saved in the reader's own browser.

## What it does

- **Editions** laid out like a front page: a lead story, then “Need to know”, “Worth your time” and “In brief”. Filter by topic, source and type, or sort by depth, usefulness or novelty.
- **Views** show only what a reader cares about, such as AI, tools or plain-English news. Readers can make their own.
- **A page for every story**, and **the week in ten stories** at `/week/`, finished every Sunday.
- **Original pictures** that show each story's idea, built from solid blocks like the Promptuary cube, in the topic's colours. No image files.
- **Archive** with a calendar and full search.
- **Reading list and private notes** with version history, Markdown export, and backup and restore.
- **Compose** builds an edition in a form, then exports JSON for the site and HTML or plain text for email, laid out like the site.
- **On-device AI** (optional, in browsers that have it) summarises an edition and drafts text in Compose.
- RSS, Markdown and JSON versions of every edition, a print preview with three styles, a ready PDF of every edition, offline reading, six themes, and high contrast in each.

## Sources and the twice-daily run

`config/sources.json` is the only file to edit when you want different stories.

- **See how each source is doing** with `npm run sources`. It points out the ones that fail or never give a story, and sites worth adding.
- **Reference pages** under `references` only hint at what matters today. Their headlines are never published. Google News is one of them, through its topic pages (`google-topic`): its `robots.txt` allows those, and closes its feeds, searches and article links. The Daily Diff (`digest`, a feed that lists each issue's headlines) is another: a run looks for the original articles and never uses its words.
- **Add a source** to `sources`. `kind` says how to read it:
  - `feed`: any RSS or Atom address. Use this whenever a site has one.
  - `page`: a page that lists articles and has no feed. `links` is a pattern for the article paths, such as `^/news/[^/]+$`. Articles without a findable date are skipped.
    Before adding a site, read its `robots.txt` and its terms of use. If either forbids reading it with scripts, leave it off and add it to `blockedSites`.
  - `github-releases`: new versions of the projects in `repos`. Test versions and small fixes are left out.
  - `hackernews` (`"list": "show_hn"` for things people made, `"list": "new"` for every post since the last run, whatever its points), `hf-papers`, `github-trending`: built in. `minPoints` sets how popular an item must be, for the first two.
- **Per source:** `limit`, `maxAgeHours`, and `include` or `exclude` words. `"enabled": false` switches one off.
- **For all:** `lookFor`, `skip` and `audience` describe what's relevant, in plain words. `aim` is how many stories a run aims for and how many articles it reads at least; a run below that has to say why. There's no maximum. A page needs two stories to use or learn from for each news story. `maxAgeHours` is how old an item from a source may be.
- **Searching the web:** every run also searches for the subjects in `search.topics`, for articles from the last `search.maxAgeHours` hours. Sites in `blockedSites`, and pages their `robots.txt` closes to Claude, are refused.

`group` is the label shown on the site: `blogs`, `labs`, `papers`, `github`, `hn` or `news`.

A Claude scheduled task runs at 11:59 and 23:59 India time and follows `.claude/skills/publish-edition/SKILL.md`. The first adds to today's page, the second starts tomorrow's. Each run pushes to `main`, and GitHub deploys it. By hand:

```bash
npm run collect                     # what's new, and which page it's for
npm run add -- https://example.com  # add an article found by searching
npm run read -- cloudflare-1        # open articles by key
npm run publish-edition             # check .facet/picks.json, write the edition, build
npm run publish-edition -- --push   # the same, then commit and push
```

The scripts refuse stories that weren't collected and read, were published before (by link, paper number or title), or copy the article's sentences. Articles found by searching must also be from the last 48 hours (`search.maxAgeHours`). They never change stories that are already published.

Before you add a source, check that its `robots.txt` and terms allow this use. Google News (its feed may only be shown in a personal feed reader, also for free projects), Lobsters, The Verge, The Register and Ars Technica are in the file but switched off, each with the reason in `note`.

## Past days

`npm run backfill` puts together editions for days that have none, with the same checks as a scheduled run. A story only goes on the day its article came out. It can also add stories to a day that has some, and leaves those as they are. The editions from 1 November to 21 December 2026 were made this way, and on 30 December more releases, tools and guides were added to 1 to 29 December.

```bash
npm run backfill -- collect 2026-11-01 2026-12-21   # what every source published in those days
npm run backfill -- list 2026-11-01 2026-11-03      # the titles, by day
npm run backfill -- read <key>                      # open articles, one command at a time
npm run backfill -- publish picks.json              # check the picks and write the editions
```

## Write an edition yourself

1. Open `/compose/`, start a new edition and add stories. Drafts save as you type.
2. Choose **Export JSON for the site** and put the file in `content/editions/`. Its name must be its date: `2026-12-25.json`.
3. Run `npm run check && npm run build`. An invalid edition fails the build with the file name and the problem.
4. For email, choose **Copy email HTML** and replace `{{unsubscribe_url}}` with your sending service's own tag.

Story ids must be unique across all editions, and shouldn't change once published: saved stories and notes use them.

`content/stats.jsonl` is optional. Each line, such as `{"date":"2026-12-22","inputTokens":1200,"outputTokens":300,"costUsd":0.02}`, adds AI cost charts to the Stats page.

## Develop

```bash
npm install
npm run dev            # http://localhost:3000
npm run check          # lint, types, unit tests (incl. content validation)
npm run build          # static export to out/
npm run test:browser   # builds e2e/content into out-test/, then Playwright in real Chrome + axe
npm run preview        # serve out/ on http://127.0.0.1:4330
```

Stack: Next.js (App Router, static export), Tailwind v4 with the Promptuary tokens (`styles/`), IconPark icons via `icons.tsx`, IndexedDB via `idb`, ECharts on the Stats page, Inter and JetBrains Mono self-hosted by `next/font`.

`.github/workflows/deploy.yml` deploys to GitHub Pages from `main` after lint, tests, build and browser tests pass. Domain: `public/CNAME`.
