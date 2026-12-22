# Promptuary Newsletter: plan

Called Facet until 2.0 (renamed on 2026-12-22, because the word was hard to understand). A “facet” in this plan is a “view” on the site.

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

## Live since 2026-12-22

- [x] Repo, GitHub Pages, DNS record, and the scheduled task at 11:59 and 23:59 India time.
- [x] The 21 starter stories are gone. Every day from 1 November 2026 has real stories, put together afterwards with `npm run backfill`.
- [ ] On the hub, move Facet out of "Planned" and add a `/newsletter/` page.

## The road to 2.0

The goal: Facet should feel like a well-made magazine about engineering and AI, on a phone as much as on a desktop.

### What's wrong now

Measured on the live site on 2026-12-22, with 16 stories.

- **The news starts too late.** On a phone (390 × 844) the lead story starts at the very bottom of the first screen. On a laptop (1440 × 900) its headline is below the fold. The name, topic strip, title, intro and filters all come first.
- **Too much colour.** Each story colours its own icons, number, link and score bar, so five bright colours compete on every screen. Nothing looks important because everything does.
- **Controls look unfinished.** Browser-default dropdowns, two ways to see the same date, and the same four small icons under every story.
- **Phones get a squeezed desktop.** 104 of 121 controls are smaller than 44px. The page is 7,225px long. The topic strip wraps, so the last topic looks like the biggest. Text shows through the header while scrolling.
- **Printing wastes paper.** Five pages, with a third of the first one empty and links jammed under the titles.
- **Order isn't importance.** Stories are sorted by an average of the AI's scores, so a 2019 essay is second on a daily news page.
- **Stories have no page of their own.** Nothing to share, and no preview picture when a link is posted.

### Rules for every phase

- Each phase is one release that goes live on its own, with release notes.
- It must look right at 390px before it's called done, not only on a desktop.
- `npm run check`, the browser tests and axe in every theme pass. Before and after screenshots at 390, 820 and 1440px.
- Saved stories, notes and old links keep working. Published stories don't change.

### 1.1 A calm first screen (done 2026-12-22)

- [x] Study five of the best newsletter and magazine sites, and write down what to borrow and what to avoid.
- [x] Cut the masthead to one slim line: name, date, edition, story count. Move the filters behind one button.
- [x] One accent colour per page. Topic colours shrink to a small dot and label. Icons become a single neutral colour.
- [x] A proper type scale and spacing grid, with lighter weights and more contrast between sizes.
- [x] A serif for headlines and reading text by default, with more fonts in Settings.
- [x] Fix the topic strip on phones and make the header solid.
- **Done when:** the lead headline and its reason to read fit on the first screen at 390 × 844 and 1440 × 900.

### 1.2 Better components (done 2026-12-22)

- [x] Our own select, menu, date picker with a calendar, segmented control, side panel, bottom sheet, tooltip, tabs, loading and empty states. Built from the brand tokens, adapted from Kokonut UI or Watermelon UI where they fit.
- [x] One **Save** button per story. Note, mark as read, copy link and share move into a menu.
- [x] A hidden page showing every component in every state, which the browser tests check.
- **Done when:** no browser-default control is left, and every control works by keyboard, touch and screen reader.

### 1.3 Only relevant stories, in order of importance (done 2026-12-22)

- [x] **Relevance gate.** A story must pass clear questions: does it help our reader do or understand something, is it new, is it the original, is there real substance? The answer and its reason are saved with the run, so a bad pick can be traced.
- [x] **Importance** becomes its own score, separate from quality. A starting mix, to be tuned: reader impact 35%, how widely it's being discussed 30%, original source 20%, freshness 15%. It decides the order. Readers can still sort by the other scores.
- [x] **One story per event.** Several articles about the same thing become one story with "also covered by" links.
- [x] **A second check** before publishing: every number and name in a summary must appear in the article, and a fresh pass looks for claims the article doesn't make.
- [x] **No limit on the number of stories** (done in 1.0.1). Relevance alone decides, so a big news day can have 20 or more and a quiet one 3. The front page has to stay readable at any length: importance decides how much room a story gets.
- [ ] A test set of 100 past articles marked relevant or not, to measure each change to the rules. (Started in 1.3: 89 articles in `tests/relevance.json`, marked by Claude and waiting for your review. `npm run judge` compares a set of choices with them. The rules haven't been measured yet.)
- **Done when:** the rules agree with the test set at least 90% of the time, and the top three feel right for seven days in a row.

#### Facets: read only what you care about (requested 2026-12-22, part of 1.3)

One newsletter, several ways to look at it. A facet changes which stories you see, which one leads, and their order.

| Facet | For | What's in it |
|---|---|---|
| **All stories** (default) | Everyone | Every story, by importance |
| **AI** (was Frontier) | People who follow AI | Models, research, agents and AI tools only |
| **Plain English** | People who don't write code | AI and tech news that affects everyone, with its own title, reason and summary in everyday words |
| **New tools** (was Toolbox) | Builders | Releases, tools and guides to use this week |
| **Long reads** (was Deep End) | Engineers with an hour | Papers, deep dives and case studies, by depth |
| **Security and outages** (was On Call) | People who keep things running | Security, outages, postmortems and breaking changes |

- [x] A switcher at the top of every edition, a key for it, and a link for each facet, so it can be bookmarked and shared.
- [x] Settings → Your facet sets the default for this device, and lets you make your own from topics, types, sources and words to always show or always hide.
- [x] The lead, order, story count, archive, search, print and RSS follow the facet. Each has its own feed.
- [x] The scheduled run writes the plain-language version for stories that matter to everyone, and looks for news non-technical readers care about (1.4 adds sources for it).
- [x] An edition with nothing for a facet says so, and offers the last one that had something.

### 1.4 More sources, and a sense of the day (done 2026-12-22)

- [ ] **Reference pages** tell a run what matters today. They are used only as hints: Facet looks for the original article, reads it and writes from that. Nothing is copied or credited from the reference page itself.
  - Start with Hacker News, Techmeme (its robots file allows Claude; read its terms first), GDELT (open for any use with credit, but noisy) and what the best newsletters link to.
  - **Not Google News.** Its feed forbids any use beyond a personal feed reader, and its robots file blocks bots, so even taking hints from it isn't allowed. The references above do the same job.
- [x] **Searching the web** (done in 1.0.1): every run searches for articles from the last 12 hours, then `npm run add -- <link>` puts the original through the same checks as everything else.
- [x] **26 new sources.** On 2026-12-22 their feeds worked and no robots file blocked us: Stripe, Discord, Spotify, Fly.io, Tailscale, Vercel, PlanetScale, Neon, ClickHouse, DuckDB, Rust, Go, WebKit, Chrome, Dan Luu, Lilian Weng, Latent Space, Interconnects, Import AI, Sebastian Raschka, Quanta, Project Zero, Trail of Bits, Krebs on Security, Berkeley AI Research, Murat Demirbas.
- [x] `collect` checks each site's `robots.txt` itself and skips a source that starts refusing.
- [x] A small source report: what each source offered, what was picked, and which ones are failing or never useful.
- **Done when:** a week of runs misses no story that most of the references led with, unless the relevance gate rejected it.

### 1.5 A real front page (done 2026-12-22)

- [x] Sections by importance: **the lead**, **need to know** (3), **worth your time** (4 to 6), **in brief** (one line each).
- [x] Several page layouts, chosen by the day's stories. A huge story gets a huge lead, a quiet day gets a quiet page.
- [x] Redrawn pictures: finer, fewer and only for the top stories. The rest are text, set well.
- [x] "The day in 30 seconds" at the top: three lines you can read and leave.
- [x] An archive that shows covers instead of a list, and topic pages with their own history.
- **Done when:** a new reader can say what the day's biggest story was after five seconds.

### 1.6 A page for every story (done 2026-12-22)

- [x] `/2026-12-22/story-name/` with the original link up front, what happened in one line, the reason to read, the summary, a plain-language version when there is one, related stories, and next and previous.
- [x] Open a story in a side panel on desktop and a full sheet on phones, without losing your place.
- [x] A share picture for every story and edition, made at build time.
- [x] Reading settings: text size, width and spacing.
- [ ] Check the preview by sending yourself a link in WhatsApp, Slack, LinkedIn and X. The tests check the picture's size and tags, not the apps.
- **Done when:** a shared link shows a proper preview in WhatsApp, Slack, LinkedIn and X.

### 1.7 Built for the phone (done 2026-12-22)

- [x] A bottom bar within thumb reach: Today, Archive, Saved, Search.
- [x] Swipe between stories and between days. Swipe to save, with a button that does the same.
- [x] All controls at least 44px. Filters, notes and settings open as bottom sheets.
- [x] Safe areas, landscape, foldables and tablets. Add to the home screen with a proper icon and splash screen.
- [ ] Test on a real iPhone and a real Android phone. So far it was tested in Chrome with real touch input at phone sizes, not on a phone.
- **Done when:** everything can be done with one hand, and a 20-story page can be skimmed in ten screens or fewer.

### 1.8 Themes and type (done 2026-12-22)

- [x] **Paper** (warm), **Midnight** (true black for OLED), **Ink** (black and white only) and **Dusk** (soft, low contrast glare), next to today's light, dark and high contrast.
- [x] **High contrast for every theme**, like in Promptuary Markdown (requested 2026-12-22). It stays its own switch, next to the theme and not one of the themes: `html.high-contrast` plus an override for each theme.
  - Text one step stronger, solid strong borders, heavier icon lines, no gradients, tints, blur or text shadow. Links in text are always underlined, and what's chosen shows by shape as well as colour.
  - Turning it on keeps the theme you picked, so Paper still looks like Paper. It follows the device's own contrast setting until you choose.
  - Reachable in Settings, in search (⌘K) and with a key, and it works in print, charts, pictures and the email preview.
  - The browser tests check every theme with and without it. Reading text reaches 7:1 (WCAG AAA) with it on, and every control's edge 3:1.
- [x] A theme picker with live previews, and automatic switching by time of day.
- [x] Finish the font choices from 1.1 across print, share images and email.
- [x] Charts, pictures, share images and the email follow the theme's rules.
- **Done when:** every theme passes contrast checks on every page, with high contrast on and off.

### 1.9 Print and PDF (done 2026-12-22)

- [x] Three print styles: **Magazine** (columns, cover, page numbers), **Compact** (the whole edition on one sheet, both sides) and **Reading list** (your saved stories with your notes).
- [x] A preview that lets you pick the stories and style first.
- [x] Small QR codes instead of long links. No split stories, no half-empty pages, A4 and US Letter.
- [x] A ready-made PDF of every edition to download.
- **Done when:** a 20-story edition prints on five pages or fewer in Magazine style.

### 2.0 The finish (done 2026-12-22)

- [x] Motion with a purpose: opening a story, changing day, saving. Off when the reader prefers less motion.
- [x] Speed: 95 or more in Lighthouse on a mid-range phone, and an archive that stays quick after a year. Two runs a day add up to about 4,000 stories, so the search index is split by year.
- [x] Keep the site under GitHub Pages' 1 GB. Every page carries the list of all editions, and a story page takes about 100 KB, so at 20 stories a day it would fill up within months. Pages should carry only the newest editions and load the rest.
- [x] A weekly edition every Sunday: the week's ten most important stories.
- [x] A bolder look (requested 2026-12-22): a band in the facet's colour with a pattern of cubes, facets as coloured tabs, pictures on solid topic colours and a headline typeface with character. No sections above the stories.
- [x] Simpler facet names. The ids and links stay the same.
- [x] A new name and address: Promptuary Newsletter, news.promptuary.in.
- [x] Full screen, beside the theme button, with the Z key.
- [x] Email layout that matches the new design, with phone sizes and dark colours.
- [ ] Test the email in Gmail, Outlook and Apple Mail. So far it was only looked at in Chrome.
- [x] A last review of every page, state and message at every size, then fix all of it.
- [ ] A `/newsletter/` page on the hub to launch it. It belongs to the hub's own repo.
- **Done when:** five people who didn't build it use it on their own phones, and nothing they trip over is left.

### Decided on 2026-12-22

1. **Fonts:** a serif suited to reading is the default, with more fonts in Settings. This is an exception to the brand's font rule, for Facet only.
2. **Searching the web:** every scheduled run searches for articles from the last 12 hours, and leaves out what's already published.
3. **Number of stories:** no minimum and no maximum. If it's relevant, it's published.

## Later

- [ ] **Sending by email** needs a service (decision D5 in `../PLAN.md`) and a signup form with double opt-in.
- [ ] Try on-device AI in Chrome with the real model. The tests use a stand-in.
