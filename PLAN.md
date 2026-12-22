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

## Live since 2026-12-22

- [x] Repo, GitHub Pages, DNS record, and the scheduled task at 11:59 and 23:59 India time.
- [ ] Review or replace the 21 starter stories (20 and 21 December, and the first 8 on the 22nd). Their links work, but the summaries and scores are drafts.
- [ ] On the hub, move Facet out of "Planned" and add a `/facet/` page.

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

### 1.1 A calm first screen

- [ ] Study five of the best newsletter and magazine sites, and write down what to borrow and what to avoid.
- [ ] Cut the masthead to one slim line: name, date, edition, story count. Move the filters behind one button.
- [ ] One accent colour per page. Topic colours shrink to a small dot and label. Icons become a single neutral colour.
- [ ] A proper type scale and spacing grid, with lighter weights and more contrast between sizes.
- [ ] Fix the topic strip on phones and make the header solid.
- **Done when:** the lead headline and its reason to read fit on the first screen at 390 × 844 and 1440 × 900.

### 1.2 Better components

- [ ] Our own select, menu, date picker with a calendar, segmented control, side panel, bottom sheet, tooltip, tabs, loading and empty states. Built from the brand tokens, adapted from Kokonut UI or Watermelon UI where they fit.
- [ ] One **Save** button per story. Note, mark as read, copy link and share move into a menu.
- [ ] A hidden page showing every component in every state, which the browser tests check.
- **Done when:** no browser-default control is left, and every control works by keyboard, touch and screen reader.

### 1.3 Only relevant stories, in order of importance

- [ ] **Relevance gate.** A story must pass clear questions: does it help our reader do or understand something, is it new, is it the original, is there real substance? The answer and its reason are saved with the run, so a bad pick can be traced.
- [ ] **Importance** becomes its own score, separate from quality. A starting mix, to be tuned: reader impact 35%, how widely it's being discussed 30%, original source 20%, freshness 15%. It decides the order. Readers can still sort by the other scores.
- [ ] **One story per event.** Several articles about the same thing become one story with "also covered by" links.
- [ ] **A second check** before publishing: every number and name in a summary must appear in the article, and a fresh pass looks for claims the article doesn't make.
- [ ] **A daily limit** of 12 stories instead of up to 16, so the page stays readable. The night run leaves room for the midday one.
- [ ] A test set of 100 past articles marked relevant or not, to measure each change to the rules.
- **Done when:** the rules agree with the test set at least 90% of the time, and the top three feel right for seven days in a row.

### 1.4 More sources, and a sense of the day

- [ ] **Reference pages** tell a run what matters today. They are used only as hints: Facet looks for the original article, reads it and writes from that. Nothing is copied or credited from the reference page itself.
  - Start with Hacker News, Techmeme (its robots file allows Claude; read its terms first), GDELT (open for any use with credit, but noisy) and what the best newsletters link to.
  - **Not Google News.** Its feed forbids any use beyond a personal feed reader, and its robots file blocks bots, so even taking hints from it isn't allowed. The references above do the same job.
- [ ] **Finding originals:** the run may search the web for a story it learned about, then `npm run add -- <link>` puts the original through the same checks as everything else.
- [ ] **26 new sources.** On 2026-12-22 their feeds worked and no robots file blocked us: Stripe, Discord, Spotify, Fly.io, Tailscale, Vercel, PlanetScale, Neon, ClickHouse, DuckDB, Rust, Go, WebKit, Chrome, Dan Luu, Lilian Weng, Latent Space, Interconnects, Import AI, Sebastian Raschka, Quanta, Project Zero, Trail of Bits, Krebs on Security, Berkeley AI Research, Murat Demirbas.
- [ ] `collect` checks each site's `robots.txt` itself and skips a source that starts refusing.
- [ ] A small source report: what each source offered, what was picked, and which ones are failing or never useful.
- **Done when:** a week of runs misses no story that most of the references led with, unless the relevance gate rejected it.

### 1.5 A real front page

- [ ] Sections by importance: **the lead**, **need to know** (3), **worth your time** (4 to 6), **in brief** (one line each).
- [ ] Several page layouts, chosen by the day's stories. A huge story gets a huge lead, a quiet day gets a quiet page.
- [ ] Redrawn pictures: finer, fewer and only for the top stories. The rest are text, set well.
- [ ] "The day in 30 seconds" at the top: three lines you can read and leave.
- [ ] An archive that shows covers instead of a list, and topic pages with their own history.
- **Done when:** a new reader can say what the day's biggest story was after five seconds.

### 1.6 A page for every story

- [ ] `/2026-12-22/story-name/` with the reason to read, key points, the summary, what it means for you, the original link up front, related stories, and next and previous.
- [ ] Open a story in a side panel on desktop and a full sheet on phones, without losing your place.
- [ ] A share picture for every story and edition, made at build time.
- [ ] Reading settings: text size, width and spacing.
- **Done when:** a shared link shows a proper preview in WhatsApp, Slack, LinkedIn and X.

### 1.7 Built for the phone

- [ ] A bottom bar within thumb reach: Today, Archive, Saved, Search.
- [ ] Swipe between stories and between days. Swipe to save, with a button that does the same.
- [ ] All controls at least 44px. Filters, notes and settings open as bottom sheets.
- [ ] Safe areas, landscape, foldables and tablets. Add to the home screen with a proper icon and splash screen.
- [ ] Test on a real iPhone and a real Android phone, not only in a resized browser.
- **Done when:** everything can be done with one hand, and a 12-story page is no more than six screens long.

### 1.8 Themes and type

- [ ] **Paper** (warm), **Midnight** (true black for OLED), **Ink** (black and white only) and **Dusk** (soft, low contrast glare), next to today's light, dark and high contrast.
- [ ] A theme picker with live previews, and automatic switching by time of day.
- [ ] A serif for long text, if you agree (see decisions).
- [ ] Charts, pictures, share images and the email follow the theme's rules.
- **Done when:** every theme passes contrast checks on every page.

### 1.9 Print and PDF

- [ ] Three print styles: **Magazine** (columns, cover, page numbers), **Compact** (the whole edition on one sheet, both sides) and **Reading list** (your saved stories with your notes).
- [ ] A preview that lets you pick the stories and style first.
- [ ] Small QR codes instead of long links. No split stories, no half-empty pages, A4 and US Letter.
- [ ] A ready-made PDF of every edition to download.
- **Done when:** a 12-story edition prints on three pages or fewer in Magazine style.

### 2.0 The finish

- [ ] Motion with a purpose: opening a story, changing day, saving. Off when the reader prefers less motion.
- [ ] Speed: 95 or more in Lighthouse on a mid-range phone, and an archive that stays quick after a year. Two runs a day add up to about 4,000 stories, so the search index is split by year.
- [ ] A weekly edition every Sunday: the week's ten most important stories.
- [ ] Email layout that matches the new design, tested in Gmail, Outlook and Apple Mail.
- [ ] A last review of every page, state and message at every size, then fix all of it.
- [ ] A `/facet/` page on the hub to launch it.
- **Done when:** five people who didn't build it use it on their own phones, and nothing they trip over is left.

### Decisions for you

1. **A serif for reading text.** The brand allows only Inter and JetBrains Mono. A serif such as Newsreader or Source Serif for story text would help Facet feel like a magazine. It needs a small exception in `brand/BRAND.md`. Recommended: yes, for Facet only.
2. **Web search for the scheduled run** (1.4). It's needed to find originals, but it lets the run open pages outside your list. Recommended: yes, with the same checks on everything it finds.
3. **12 stories a day** (1.3) instead of up to 16. Recommended: yes.

## Later

- [ ] **Sending by email** needs a service (decision D5 in `../PLAN.md`) and a signup form with double opt-in.
- [ ] Try on-device AI in Chrome with the real model. The tests use a stand-in.
