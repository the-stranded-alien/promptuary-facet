# Changelog

## 2.4.0 (2026-12-30)

- Every new post on Hacker News since the last run is a lead, whatever its points (`"list": "new"`). `collect` lists them apart, one line each, and `read` refuses articles older than a week, because people also post old ones.
- Ten more sources: ParadeDB, Farid Zakaria, boringSQL, Percona, Hazy Research, matklad, Tigris Data, turbopuffer, QuestDB and VictoriaMetrics.
- Antithesis and DBOS are in `blockedSites`, because their terms of use forbid reading the sites with scripts.

## 2.3.0 (2026-12-30)

- 16 more sources: Qwen, DeepSeek, Nous Research, Unsloth, Epoch AI, PortSwigger Research, GitHub Security Lab, Let's Encrypt, CISA (only holes attackers already use), Spring, Inside Java, Laravel News, PHP, SQLite, Turso and Tiger Data. Six more projects in `github-releases`: ComfyUI, Zed, Terraform, OpenTofu, Tailwind CSS and pandas.
- The Daily Diff (tdd.cat) is a reference page, with the new kind `digest`. Its headlines are leads to the original articles. Its text is never used.
- Arena, Artificial Analysis, CockroachDB and MongoDB stay off and are in `blockedSites`, because their terms of use forbid reading the sites with scripts.
- Pages that give their date only in the title or address, such as SQLite and DeepSeek, now have one (`dateIn` in `pipeline/web.ts`).

## 2.2.1 (2026-12-30)

- December follows the new mix: 157 more stories for 1 to 29 December (none on the 6th), mostly releases, tools, techniques and guides. They were added afterwards with `npm run backfill`, each on the day its article came out and with the same checks.
- The stories that were already there keep their text and links. Their `importance` got the same small lift or drop as new ones (`lean` in `lib/rank.ts`), so something useful leads more often.

## 2.2.0 (2026-12-30)

- Something to use or learn comes first. `lookFor`, `skip` and the search subjects are about releases, tools and techniques, and a page needs two of those for each news story or essay (`applyPicks`). Published editions are unchanged.
- More stories. `aim` in `config/sources.json` sets at least 8 stories and 25 articles read in each run, and a search for every subject. A run below that has to say why, and the log keeps it.
- Importance is now impact 45%, original source 25%, discussion 15% and freshness 15%, with a small lift for things to use or learn from.
- Over 130 new sources: AI labs and startups, languages, frameworks, databases, cloud and engineering blogs, Show HN, and new versions of open source projects (`github-releases`). MIT Technology Review, 404 Media and EFF are off.
- Articles may be 48 hours old, so a good one isn't lost between runs. What a recent run read and passed isn't offered again.

## 2.1.0 (2026-12-23)

- Help with search replaces the shortcuts dialog (`components/HelpDialog.tsx`). The word facet is gone from it and from About.
- Restore shows what is in a backup, then adds or replaces. A reminder once a month for people with notes or five saved stories.
- What's new card once after an update, and a message when a new version of the app is ready (`components/Notices.tsx`).
- Settings: 760px, App section, About last, Hide AI features. Settings and Help are last in the header. On phones the theme is under More.
- Own logo everywhere, home screen icons, and Newsletter as the tab title. Messages are shown inside an open dialog.
- Each deploy keeps the last build's files for tabs that are still open (`scripts/keep-previous-assets.mjs`).

## 2.0.1 (2026-12-22)

- Downloads (PDF, email HTML and text, reading list, backup) are named `promptuary-newsletter-…`. Backups with the old name still open.

## 2.0.0 (2026-12-22)

- Facet is now called Promptuary Newsletter, and its address is news.promptuary.in. A facet is called a view on the site. The code, the `?facet=` links and what readers saved keep the old word.
- New look. The top of an edition is one slim band in the facet's colour (`components/Masthead.tsx`, `components/FacetPattern.tsx`) with the facets as tabs under it. Pictures are solid blocks on the topic's colour, and headlines are in Bricolage Grotesque. Nothing sits above the lead story.
- Simpler names for the views: AI, Plain English, New tools, Long reads, Security and outages. Their ids, links and feeds are the same.
- Editions for every day from 1 November to 21 December 2026, put together afterwards with `npm run backfill`. Each story is on the day its article came out and passed the same checks. The 21 sample stories are removed, so links and saved items for them no longer lead anywhere.
- Full screen: a button beside the theme, the Z key and ⌘K. It's hidden where the browser can't do it.
- `/week/` shows the ten most important stories since Monday, and every past week with more than ten keeps a page. It follows the reader's facet. `/rss/weekly.xml` has the finished weeks.
- Pages carry the newest 14 editions and load the rest when needed. Search is split by year (`/search/<year>.json`). The archive shows three months at a time.
- `scripts/finish.ts` runs after the build: it removes duplicate files and turns stories older than 90 days into small pages that lead to their place in the edition. A made-up year of 365 editions with 25 stories each takes about 520 MB, plus PDFs.
- Lighthouse gives 100 for performance on every kind of page tested, with its phone profile and compressed files. The fade on opening a page is gone, because it made text count as late.
- Movement when opening the next story, changing day and saving (`components/motion.ts`), off when the reader prefers less motion.
- An edition ends with links to the week and to the editions around it.
- The email follows the front page: lead, the day in 30 seconds, then three tiers. It has phone sizes and dark colours, and 60 stories take 39 KB.
- Tablets show two covers beside the archive calendar instead of one large one. Opening pictures are only linked on iPhone and iPad.

## 1.9.0 (2026-12-22)

- `/print/<day>/` shows an edition as real pages, in Magazine or Compact, on A4 or US Letter, in colour or black and white, with or without pictures and QR codes. The choices are saved with the other settings.
- `lib/print.ts` lays the pages out. Stories are never split, the last page is levelled, and spare room goes to longer summaries and bigger type. The first real 29-story edition takes four pages.
- `/reading-list/print/` prints saved stories with the reader's notes, or lines to write on.
- QR codes replace printed links. Their dots are always the same size on paper, and a very long link leads to the story on Facet instead.
- `npm run pdf` makes a PDF of every edition after the build, and the deploy publishes them at `/pdf/<day>.pdf`. Finished ones are reused until the edition or the design changes.
- Checkboxes and short buttons are 44 pixels on touch screens.

## 1.8.0 (2026-12-22)

- Themes are palettes in `lib/themes.ts`, and `npm run themes` writes `app/themes.css`. Tests check that Light and Dark match the brand tokens, and that text reaches 4.5:1 in every theme and 7:1 in high contrast.
- High contrast is a separate switch with a version of every theme: stronger text and lines, heavier icons, underlined links, a thick outline on what's chosen, and no tints or shadows. It follows the device's contrast setting until the reader chooses. An earlier choice to turn it on is kept.
- Theme picker with live previews (`components/ThemePicker.tsx`): one theme, match the device, or by time of day (7 am to 7 pm). Every theme is also in ⌘K. New keys: T and C.
- Charts take their text, lines and surfaces from the theme, and show their numbers in high contrast. The email preview has a high contrast version; the email that's sent is the same for everyone.
- Email headlines use the reading typeface, or Georgia where it isn't installed.
- Fixed: Compose didn't quite match its built page, because one icon had a random id.

## 1.7.0 (2026-12-22)

- Bottom bar on phones (`components/PhoneBar.tsx`) with a count of saved stories still to read. The header scrolls away with the page.
- Swipes follow the finger (`components/useDrag.ts`): left on a story saves it, sideways on an open story moves to the next or previous one, and sideways on the date row changes day. Each has a button that does the same. The edges of the screen are left to the phone's back gesture.
- An open story on a phone has Read, Save, previous and next at the bottom of the sheet.
- Buttons, chips, tabs and fields are at least 44 by 44 pixels on touch screens, and a browser test checks them.
- Safe areas for notches in portrait and landscape. An iPhone icon, opening screens for iPhone and iPad, and Settings, Features says how to install.

## 1.6.0 (2026-12-22)

- Story pages at `/<day>/<story>/`, with the reason to read, the summary, the plain-language version when there is one, related stories, and next and previous. Archive search, ⌘K, Copy link and Share lead there. Old `/<day>/#<story>` links still work.
- `components/StoryPanel.tsx` opens a story beside an edition or a topic page, and as a sheet on phones. The address changes to the story's own, and Back closes it.
- `app/og/` draws a 1200 × 630 share picture at build time for every edition and for each story from the last 60 days. Older stories use their edition's picture.
- Text size, line width and line spacing, saved with the other settings and applied before the first paint.
- Related stories are worked out from shared rare words (`lib/related.ts`), and left out when nothing fits.
- Story pages name the original article in their structured data, and are in the sitemap. Offline, a story page that was never opened leads to the story in its edition.

## 1.5.0 (2026-12-22)

- The front page has a lead, “The day in 30 seconds” and three tiers. `lib/front.ts` divides the stories and picks one of three layouts.
- Stories have a new optional `gist`: what happened, in one sentence. Every run writes one, checked against the article like the rest. Stories already published got one too; nothing else in them changed.
- Pictures are drawn as thin outlines with line shading and one amber block. Only the top four stories have one.
- Archive covers, tinted by the edition's main topic. Topic pages at `/topic/<topic>/`, linked from every story, the archive and search.
- Fixed: some pictures were drawn in a different order in the browser than in the built page.

## 1.4.0 (2026-12-22)

- 33 new sources: company engineering blogs, languages and browsers, researchers, security, and news for people who don't write code. Each feed was tested on 2026-12-22.
- Reference pages (Techmeme, TLDR, world news coverage from GDELT) give a run hints about what matters today. Each hint needs an answer. Their headlines are never published or stored; the log keeps the link and the answer.
- `checkRobots` runs before every source and every article, including the ones Hacker News links to. GitHub trending is now read from the address its robots.txt allows.
- `npm run sources` shows what each source offered, what was picked, which ones fail or never help, and sites worth adding.
- Short words in `include` and `exclude`, such as “AI”, now have to match the whole word.

## 1.3.0 (2026-12-22)

- Facets: All, Frontier (AI), Plain English (for people who don't write code), Toolbox, Deep End and On Call. Tabs with counts at the top of every edition and the archive, keys 1 to 9, a link and an RSS feed for each (`/rss/frontier.xml`).
- Settings, Your facet: choose the default, make up to eight of your own from topics, kinds, sources and words, with a live count of what matches, and mute words everywhere. Backups include them.
- The lead, order, counts, archive, search, print and on-device summary follow the facet. A link to one story always shows it. An empty facet offers the last edition that had something.
- Importance decides the order: impact 35%, discussion 30%, original source 20%, freshness 15%. You can also sort by newest.
- Stories can have a plain-language version, tags (security, reliability, breaking change) and "Also covered by" links.
- Publishing: three relevance questions and a reason for each pick, a decision for every article read, a log of each run in `content/runs/`, and a check that refuses numbers and names the article doesn't have.
- `npm run judge` measures the relevance rules against 89 marked articles.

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
