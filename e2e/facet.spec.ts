import fs from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const DAY = "2026-12-22";
const THEMES = ["light", "paper", "ink", "dark", "midnight", "dusk"].flatMap((t) => [[t, false], [t, true]] as [string, boolean][]);
const PAGES = ["/", "/2026-12-21/", "/week/", "/archive/", "/topic/databases/", "/2026-12-22/how-sqlite-is-tested/", "/reading-list/", "/stats/", "/compose/", "/about/", "/privacy/", "/components/", "/print/2026-12-22/", "/reading-list/print/", "/nope/"];

async function axe(page: Page) {
  await page.waitForTimeout(450); // let entrance animations settle
  const r = await new AxeBuilder({ page }).analyze();
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`);
}
const ready = async (page: Page, path = "/") => {
  await page.goto(path);
  await expect(page.locator(".f-story-actions button").first()).toBeEnabled();
};
const more = (page: Page, n = 0) => page.getByRole("button", { name: /^More for/ }).nth(n).click();
const prefs = (page: Page, theme: string, highContrast: boolean) => page.addInitScript((p) => localStorage.setItem("facet-prefs", JSON.stringify(p)), { theme, contrast: highContrast ? "on" : "off" });

for (const [theme, hc] of THEMES) {
  test(`${theme}${hc ? " high contrast" : ""}: no axe violations, console errors or unmapped icon colours`, async ({ page }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error" && !m.location().url.includes("/nope/")) errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(e.message));
    await prefs(page, theme, hc);
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.locator("main h1")).toBeVisible();
      if (path === "/stats/") await expect(page.locator(".f-chart svg")).toHaveCount(4);
      expect(await axe(page), path).toEqual([]);
      const unmapped = await page.evaluate(() => [...document.querySelectorAll(".ip *")].some((el) => /rgb\(10, 11, [1-4]\)/.test(getComputedStyle(el).fill + getComputedStyle(el).stroke)));
      expect(unmapped, path).toBe(false);
    }
    if (theme !== "light" && theme !== "dark" && !(theme === "ink" && hc)) return expect(errors).toEqual([]);
    // Views with content and open dialogs.
    await ready(page);
    await page.getByRole("button", { name: "Filter" }).click();
    expect(await axe(page), "filter").toEqual([]);
    await page.getByRole("button", { name: /^Save to reading list/ }).first().click();
    await page.getByRole("link", { name: /^Summary of/ }).first().click();
    expect(await axe(page), "story panel").toEqual([]);
    await page.getByRole("button", { name: "Text settings" }).click();
    expect(await axe(page), "text settings").toEqual([]);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await more(page);
    expect(await axe(page), "menu").toEqual([]);
    await page.getByRole("menuitem", { name: "Add note" }).click();
    await page.getByRole("textbox").fill("A note");
    expect(await axe(page), "note").toEqual([]);
    await page.getByRole("button", { name: "Done" }).click();
    await page.goto("/reading-list/");
    await expect(page.locator(".f-list li")).toHaveCount(1);
    expect(await axe(page), "list").toEqual([]);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    for (const tab of ["Appearance", "Your view", "Features", "Storage", "App", "Versions", "About"]) {
      await page.getByRole("tab", { name: tab, exact: true }).click();
      expect(await axe(page), tab).toEqual([]);
    }
    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+k");
    await page.getByRole("combobox").fill("raft");
    await expect(page.getByRole("option").first()).toContainText("consensus");
    expect(await axe(page), "palette").toEqual([]);
    await page.keyboard.press("Escape");
    await page.goto("/compose/");
    await page.getByRole("button", { name: "New edition" }).click();
    expect(await axe(page), "compose").toEqual([]);
    await page.getByRole("combobox", { name: /^Type/ }).click();
    expect(await axe(page), "select").toEqual([]);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Choose date" }).click();
    expect(await axe(page), "calendar").toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("filter, sort and expand", async ({ page }) => {
  await ready(page);
  const cards = page.locator(".f-story");
  await expect(cards).toHaveCount(8);
  await expect(cards.first()).toHaveAttribute("data-look", "lead");
  await page.getByRole("button", { name: "Filter" }).click();
  await page.getByRole("button", { name: /^GitHub/ }).click();
  await expect(cards).toHaveCount(2);
  await expect(page.getByText("Showing 2 of 8 stories")).toBeVisible();
  await page.getByRole("button", { name: /^Essay/ }).click();
  await expect(page.getByRole("heading", { name: "No stories match these filters" })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(cards).toHaveCount(8);
  const topic = page.getByRole("button", { name: "Databases 3" });
  await topic.click();
  await expect(topic).toHaveAttribute("aria-pressed", "true");
  await expect(cards).toHaveCount(3);
  await topic.click();
  await expect(cards).toHaveCount(8);
  await page.getByRole("button", { name: "Usefulness" }).click();
  await expect(cards.first()).toContainText("Use the index, Luke");
  await expect(cards.first()).toContainText("Usefulness 10 of 10");
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await page.keyboard.press("f");
  await expect(page.getByRole("group", { name: "Topic" })).toBeHidden();
});

test("the front page has a lead and three tiers, right under the tabs", async ({ page }) => {
  await ready(page);
  const tier = (name: string) => page.getByRole("region", { name, exact: true });
  // Nothing may push the stories down.
  expect((await page.locator(".f-story").first().boundingBox())!.y).toBeLessThan(220);
  await expect(tier("Need to know").locator(".f-story")).toHaveCount(3);
  await expect(tier("Worth your time").locator(".f-story")).toHaveCount(4);
  await page.getByRole("link", { name: "Summary of How SQLite is tested" }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "How SQLite is tested" })).toBeVisible();
});

test("a story opens beside the list, keeps your place, and has an address of its own", async ({ page }) => {
  await ready(page);
  const panel = page.getByRole("dialog");
  const link = page.getByRole("link", { name: "Summary of ripgrep is faster than grep, ag, git grep, ucg, pt and sift" });
  await link.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  await link.click();
  await expect(page).toHaveURL(`/${DAY}/ripgrep-is-faster/`);
  await expect(panel.getByRole("heading", { level: 3 })).toHaveText(/^ripgrep/);
  const place = await panel.getByRole("heading", { level: 2 }).textContent();
  await page.keyboard.press("j");
  await expect(panel.getByRole("heading", { level: 2 })).not.toHaveText(place!);
  await page.keyboard.press("k");
  await expect(page).toHaveURL(`/${DAY}/ripgrep-is-faster/`);
  await page.goBack();
  await expect(panel).toHaveCount(0);
  await expect(page).toHaveURL("/");
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await page.goForward();
  await expect(panel.getByRole("heading", { level: 3 })).toHaveText(/^ripgrep/);
  // The first and last stories keep the focus inside the panel.
  await panel.getByRole("button", { name: "Next story" }).focus();
  for (let i = 0; i < 9; i++) await page.keyboard.press("Enter");
  await expect(panel.getByRole("heading", { level: 2 })).toHaveText("Story 8 of 8");
  await expect(panel.getByRole("button", { name: "Next story" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  // From the panel to another page, and back to the list.
  await page.locator(".f-story").first().focus();
  await page.keyboard.press("s");
  await panel.locator(".f-story-topic").click();
  await expect(page).toHaveURL(/\/topic\//);
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(page.locator(".f-story")).toHaveCount(8);
  await expect(panel).toHaveCount(0);
});

test("a story's page links to the original, its edition and the next story, and has a share picture", async ({ page }) => {
  await page.goto(`/${DAY}/how-sqlite-is-tested/`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How SQLite is tested");
  await expect(page.getByRole("link", { name: /^Read it on sqlite.org/ })).toHaveAttribute("href", /^https:\/\/(www\.)?sqlite\.org/);
  const image = (await page.locator('meta[property="og:image"]').getAttribute("content"))!;
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  for (const path of [new URL(image).pathname, "/og/facet.png", `/og/${DAY}.png`]) {
    const res = await page.request.get(path);
    expect(res.status(), path).toBe(200);
    const bytes = await res.body();
    // Width and height from the PNG header. WhatsApp ignores pictures over 600 KB.
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], path).toEqual([1200, 630]);
    expect(bytes.length, path).toBeLessThan(600_000);
  }
  await page.locator(".f-pager .next").click();
  await expect(page).not.toHaveURL(/how-sqlite/);
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("How SQLite is tested");
  await page.getByRole("link", { name: "See all 8 stories" }).click();
  await expect(page).toHaveURL(`/${DAY}/`);
});

test("text size, width and spacing change every story, and stay", async ({ page }) => {
  await page.goto(`/${DAY}/how-sqlite-is-tested/`);
  const p = page.locator(".f-read section p").first();
  const look = () => p.evaluate((e) => { const c = getComputedStyle(e); return { size: parseFloat(c.fontSize), line: parseFloat(c.lineHeight) / parseFloat(c.fontSize), width: parseFloat(c.maxWidth) / parseFloat(c.fontSize) }; });
  const before = await look();
  await page.getByRole("button", { name: "Text settings" }).click();
  await page.getByRole("radio", { name: "Largest" }).click();
  await page.getByRole("radio", { name: "Loose" }).click();
  await page.getByRole("radio", { name: "Narrow" }).click();
  const after = await look();
  expect(after.size).toBeGreaterThan(before.size * 1.2);
  expect(after.line).toBeGreaterThan(before.line);
  expect(after.width).toBeLessThan(before.width);
  await page.reload();
  expect(await look()).toEqual(after);
});

test("a topic has its own page, with stories that open beside the list", async ({ page }) => {
  await ready(page);
  await page.getByRole("link", { name: "Databases", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Databases");
  await expect(page.locator(".f-story")).toHaveCount(4);
  await page.getByRole("link", { name: "Summary of How SQLite is tested" }).click();
  await expect(page.getByRole("dialog").getByText("Read this to see what taking testing seriously looks like.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/topic/databases/");
  await page.getByRole("link", { name: "Tuesday, 22 December 2026" }).click();
  await expect(page).toHaveURL(`/${DAY}/`);
});

test("facets: switch, share, count, and an empty one offers the last edition that had something", async ({ page }) => {
  await ready(page);
  const cards = page.locator(".f-story");
  await page.getByRole("button", { name: "New tools 3" }).click();
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toHaveAttribute("data-look", "lead");
  await expect(page.locator(".f-mast")).toHaveAttribute("data-facet", "teal");
  await expect(page).toHaveURL("/?facet=toolbox");
  await page.keyboard.press("3");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Talk to an AI without opening a website");
  await page.keyboard.press("6");
  await page.getByRole("link", { name: "Older edition" }).first().click();
  await expect(page.getByRole("heading", { name: "Nothing for Security and outages in this edition" })).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.getByRole("link", { name: "Open Sun 20 December" }).click();
  await expect(cards).toHaveCount(1);
  await page.getByRole("link", { name: "Archive", exact: true }).click();
  await expect(page.locator(".f-cover")).toHaveCount(2);
  // A link to a story outside the facet still shows it.
  await page.goto(`/${DAY}/#parse-dont-validate`);
  await expect(page.locator("#parse-dont-validate")).toBeInViewport();
  await expect(cards).toHaveCount(8);
  expect((await page.request.get("/rss/frontier.xml")).status()).toBe(200);
});

test("the default facet opens every time without showing the others first", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("facet-prefs", JSON.stringify({ facet: "deep-end" }));
    const seen: string[] = ((window as unknown as { seen: string[] }).seen = []);
    const look = () => { const s = document.querySelector(".f-stories"); if (s && getComputedStyle(s).visibility === "visible") seen.push(document.querySelector('.f-tabs [aria-pressed="true"]')?.textContent ?? ""); requestAnimationFrame(look); };
    look();
  });
  await ready(page);
  await expect(page.locator(".f-story")).toHaveCount(3);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => [...new Set((window as unknown as { seen: string[] }).seen)])).toEqual(["Long reads 3"]);
});

test("make a facet, mute a word, and get both back from a backup", async ({ page }) => {
  await ready(page);
  await page.keyboard.press(",");
  await page.getByRole("tab", { name: "Your view" }).click();
  await page.getByRole("button", { name: "Make your own" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Data");
  await dialog.getByRole("button", { name: "Databases", exact: true }).click();
  await expect(dialog.getByText("Matches 3 of 8 stories in the latest edition")).toBeVisible();
  await dialog.getByLabel("Never show stories with").fill("duckdb");
  await page.keyboard.press("Enter");
  await expect(dialog.getByText("Matches 2 of 8 stories in the latest edition")).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await dialog.getByRole("button", { name: "Add view" }).click();
  await dialog.getByRole("radio", { name: /^Data/ }).check();
  await dialog.getByLabel("Muted words").fill("sqlite,");
  await page.getByRole("tab", { name: "Storage" }).click();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Back up" }).click();
  const path = await (await dl).path();
  await page.keyboard.press("Escape");
  await expect(page.locator(".f-story")).toHaveCount(1);
  await page.getByText("1 story hidden by your muted words.").getByRole("button", { name: "Show" }).click();
  await expect(page.locator(".f-story")).toHaveCount(2);
  await page.reload();
  await expect(page.locator('.f-tabs [aria-pressed="true"]')).toHaveText(/^Data/);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await ready(page);
  await expect(page.locator(".f-story")).toHaveCount(8);
  await page.keyboard.press(",");
  await page.getByRole("tab", { name: "Storage" }).click();
  await page.getByLabel("Backup file").setInputFiles({ name: "b.zip", mimeType: "application/zip", buffer: fs.readFileSync(path) });
  await expect(page.getByText("1 view", { exact: false }).first()).toBeVisible();
  await page.getByRole("button", { name: "Restore", exact: true }).click();
  await expect(page.getByText("and 1 view you made")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /^Data/ })).toBeVisible();
});

for (const [width, height] of [[390, 844], [1440, 900]]) {
  test(`the lead story's headline and reason fit the first screen at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await ready(page);
    const why = (await page.locator('[data-look="lead"] .f-story-why').boundingBox())!;
    expect(why.y + why.height).toBeLessThanOrEqual(height);
  });
}

test("the reading font can be changed, and stays", async ({ page }) => {
  const font = () => page.locator(".f-story-why").first().evaluate((e) => getComputedStyle(e).fontFamily);
  await ready(page);
  expect(await font()).toMatch(/^"?Newsreader/);
  await page.keyboard.press(",");
  await page.getByRole("radio", { name: /^Atkinson/ }).check();
  expect(await font()).toMatch(/^"?Atkinson/);
  await page.reload();
  expect(await font()).toMatch(/^"?Atkinson/);
});

test("save, note, read and keep it after a reload, with undo and history", async ({ page, context }) => {
  await context.route(/^https:\/\/(?!127)/, (r) => r.fulfill({ body: "ok", contentType: "text/html" }));
  await ready(page);
  await page.keyboard.press("j");
  await expect(page.locator(".f-story").first()).toBeFocused();
  await page.keyboard.press("b");
  await expect(page.getByRole("button", { name: /^Saved/ })).toHaveCount(1);
  await page.keyboard.press("n");
  const box = page.getByRole("dialog").getByRole("textbox");
  await box.fill("First");
  await page.getByRole("button", { name: "Done" }).click();
  await more(page);
  await page.getByRole("menuitem", { name: "Edit note" }).click();
  await box.fill("Second");
  await page.getByText("Earlier versions (1)").click();
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(box).toHaveValue("First");
  await page.keyboard.press("Escape");
  const popup = context.waitForEvent("page");
  await page.locator(".f-story-title a").first().click();
  await (await popup).close();
  await expect(page.locator(".f-story[data-read]")).toHaveCount(1);

  await page.reload();
  await expect(page.locator(".f-story[data-read]")).toHaveCount(1);
  await page.goto("/reading-list/");
  await page.getByRole("button", { name: /^Read / }).click();
  await expect(page.locator(".f-list .note")).toHaveText("First");
  await page.getByRole("button", { name: /^Remove from reading list/ }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.locator(".f-list li")).toHaveCount(1);
});

test("every control works by keyboard, and no browser default is left", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    expect(await page.locator("select, input[type=date]").count(), path).toBe(0);
  }
  await page.goto("/components/");
  const select = page.getByRole("combobox", { name: /^Story type/ });
  await select.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(select).toHaveText("Research");
  await expect(select).toBeFocused();
  await page.keyboard.type("gu");
  await page.keyboard.press("Enter");
  await expect(select).toHaveText("Guide");
  // The calendar: a week back, a month forward, then choose.
  await page.getByRole("button", { name: "Choose edition date" }).click();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("PageDown");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Edition date", { exact: true })).toHaveValue("2027-01-15");
  const menu = page.getByRole("button", { name: "More actions" });
  await menu.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("End");
  await expect(page.getByRole("menuitem", { name: "Mark as read" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await page.getByRole("radio", { name: "Edit" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Preview" })).toBeChecked();
});

test("the week's ten stories, with their days and a story beside the list", async ({ page }) => {
  await page.goto("/2026-12-22/");
  await page.locator(".f-week-link").click();
  await expect(page).toHaveURL(/\/week\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This week");
  const stories = page.locator(".f-stories article");
  expect(await stories.count()).toBeLessThanOrEqual(10);
  await expect(stories.first()).toContainText(/Monday|Tuesday/);
  await stories.first().getByRole("link", { name: /^(Summary|Details) of/ }).click();
  await expect(page).toHaveURL(/\/2026-12-2[12]\/[a-z0-9-]+\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/week\/$/);
  expect(await (await page.request.get("/rss/weekly.xml")).text()).toContain("<channel>");
});

test("an edition ends with links to the days around it", async ({ page }) => {
  await page.goto("/2026-12-21/");
  const near = page.getByRole("navigation", { name: "More editions" });
  await expect(near.getByRole("link")).toHaveCount(2);
  await near.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/2026-12-20\/$/);
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`movement when a story is saved: ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.addInitScript(() => {
      const w = window as unknown as { moves: number }, real = Element.prototype.animate;
      w.moves = 0;
      Element.prototype.animate = function (...a) { w.moves++; return real.apply(this, a); };
    });
    await ready(page);
    await page.getByRole("button", { name: /^Save/ }).first().click();
    await expect.poll(() => page.evaluate(() => (window as unknown as { moves: number }).moves)).toBe(reducedMotion === "reduce" ? 0 : 1);
  });
}

test("go to another day from the calendar", async ({ page }) => {
  await ready(page);
  await page.getByRole("button", { name: /Go to another day/ }).click();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/2026-12-20/");
});

test("on a phone, menus and dialogs are sheets at the bottom", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page);
  const atBottom = async (sel: string) => { await page.waitForTimeout(400); const b = (await page.locator(sel).boundingBox())!; expect([Math.round(b.x), Math.round(b.width), Math.round(b.y + b.height)], sel).toEqual([0, 390, 844]); };
  await more(page);
  await atBottom(".f-popover");
  await page.locator(".f-scrim").click({ position: { x: 200, y: 60 } });
  await expect(page.locator(".f-popover")).toHaveCount(0);
  await page.getByRole("button", { name: "Filter" }).click();
  await atBottom(".f-dialog");
  await page.getByRole("button", { name: /^GitHub/ }).click();
  await page.getByRole("button", { name: "Show 2 stories" }).click();
  await expect(page.locator(".f-story")).toHaveCount(2);
});

test.describe("on a phone with a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const swipe = async (page: Page, from: { x: number; y: number }, dx: number, dy = 0) => {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", i = 0) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: from.x + (dx * i) / 8, y: from.y + (dy * i) / 8 }] });
    await touch("touchStart");
    for (let i = 1; i <= 8; i++) { await touch("touchMove", i); await page.waitForTimeout(12); }
    await touch("touchEnd");
  };

  test("the bar at the bottom reaches everything, and counts what's saved", async ({ page }) => {
    await ready(page);
    const bar = page.getByRole("navigation", { name: "Main places" });
    const box = (await bar.boundingBox())!;
    expect(box.y + box.height).toBe(844);
    await expect(bar.getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page");
    await page.getByRole("button", { name: /^Save to reading list/ }).first().click();
    await bar.getByRole("link", { name: /^Saved 1 to read/ }).click();
    await expect(page.locator(".f-list li")).toHaveCount(1);
    await bar.getByRole("button", { name: "Search" }).click();
    await page.getByRole("combobox").fill("raft");
    await page.getByRole("option").first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("consensus");
    expect(await axe(page)).toEqual([]);
  });

  test("swipe to save, between stories and between days, and pull a sheet down to close it", async ({ page }) => {
    await ready(page);
    const card = page.locator('[data-look="need"]').first();
    await card.scrollIntoViewIfNeeded();
    const at = (await card.boundingBox())!;
    await swipe(page, { x: 300, y: at.y + 40 }, -130);
    await expect(card.getByRole("button", { name: /^Saved/ })).toBeVisible();
    // A short or a vertical move does nothing.
    await swipe(page, { x: 300, y: at.y + 40 }, -30);
    await swipe(page, { x: 200, y: 600 }, 6, -160);
    await expect(page.getByRole("button", { name: /^Saved/ })).toHaveCount(1);
    await page.getByRole("link", { name: /^Summary of/ }).nth(1).click();
    const place = page.getByRole("dialog").getByRole("heading", { level: 2 });
    await expect(place).toHaveText("Story 2 of 8");
    await page.waitForTimeout(400);
    await swipe(page, { x: 300, y: 600 }, -140);
    await expect(place).toHaveText("Story 3 of 8");
    await swipe(page, { x: 90, y: 600 }, 140);
    await expect(place).toHaveText("Story 2 of 8");
    expect(await axe(page)).toEqual([]);
    await swipe(page, { x: 150, y: 56 }, 0, 200);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.evaluate(() => scrollTo(0, 0));
    await swipe(page, { x: 200, y: 84 }, 140);
    await expect(page).toHaveURL("/2026-12-21/");
  });

  test("every control is at least 44 pixels high and wide", async ({ page }) => {
    const small = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>("button, .f-btn, .f-act, .f-chip, input, [role=tab], [role=combobox], .f-phonebar a, .f-topics a")]
      .filter((e) => e.offsetParent && !e.matches(".f-linkbtn, [role=switch], input[type=radio]")).map((e) => ({ e, r: (e.closest("label") ?? e).getBoundingClientRect() })).filter(({ r }) => r.width > 0 && (r.height < 43.5 || r.width < 43.5))
      .map(({ e, r }) => `${e.className || e.tagName} ${e.textContent?.slice(0, 20)} ${Math.round(r.width)}x${Math.round(r.height)}`));
    for (const path of PAGES) { await page.goto(path); await page.waitForTimeout(100); expect(await small(), path).toEqual([]); }
    await ready(page);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.waitForTimeout(400);
    for (const tab of ["Appearance", "Your view", "Features", "Storage"]) { await page.getByRole("tab", { name: tab, exact: true }).click(); expect(await small(), tab).toEqual([]); }
  });

  test("can be installed, with its own icon and opening picture", async ({ page }) => {
    // Only iPhones and iPads use opening pictures, so only they get the links.
    await page.addInitScript(() => Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1" }));
    await page.goto("/");
    expect((await page.request.get((await page.locator('link[rel="apple-touch-icon"]').getAttribute("href"))!)).status()).toBe(200);
    const splash = page.locator('link[rel="apple-touch-startup-image"]');
    await expect.poll(() => splash.count()).toBeGreaterThan(10);
    const bytes = await (await page.request.get("/splash/1170x2532.png")).body();
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1170, 2532]);
  });
});

test("back up, clear, restore", async ({ page }) => {
  await ready(page);
  await page.getByRole("button", { name: /^Save to reading list/ }).first().click();
  await page.keyboard.press(",");
  await page.getByRole("tab", { name: "Storage" }).click();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Back up" }).click();
  const path = await (await dl).path();
  await page.getByRole("button", { name: "Delete everything…" }).click();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.getByRole("button", { name: "Delete everything", exact: true }).click();
  await expect(page.getByText("0 saved stories")).toBeVisible();
  await page.getByLabel("Backup file").setInputFiles({ name: "b.zip", mimeType: "application/zip", buffer: fs.readFileSync(path) });
  await expect(page.locator(".f-found")).toContainText("1 saved story, 0 notes");
  expect(await axe(page), "restore").toEqual([]);
  await page.getByRole("button", { name: "Restore", exact: true }).click();
  await expect(page.getByText("Restored 1 saved story")).toBeVisible();
  await page.getByLabel("Backup file").setInputFiles({ name: "b.zip", mimeType: "application/zip", buffer: Buffer.from("junk") });
  await expect(page.getByText("This file isn't a newsletter backup")).toBeVisible();
});

test("compose an edition, keep the draft, export JSON and email", async ({ page }) => {
  await page.goto("/compose/");
  await page.getByRole("button", { name: "New edition" }).click();
  await page.getByLabel("Title", { exact: true }).first().fill("My edition");
  await page.getByLabel("Date", { exact: true }).fill("2026-12-25");
  await page.getByLabel("Link", { exact: true }).fill("https://github.com/duckdb/duckdb");
  await expect(page.getByRole("combobox", { name: /^Source/ })).toHaveText("GitHub");
  await expect(page.getByLabel("Title", { exact: true }).nth(1)).toHaveValue("duckdb");
  await expect(page.getByRole("button", { name: /Export JSON/ })).toBeDisabled();
  await page.getByLabel("Why read this").fill("Because it's fast.");
  await expect(page.getByText("Draft saved on this device")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /^Continue/ }).click();
  await expect(page.getByLabel("Why read this")).toHaveValue("Because it's fast.");
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export JSON/ }).click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe("2026-12-25.json");
  expect(JSON.parse(fs.readFileSync(await file.path(), "utf8"))).toMatchObject({ title: "My edition", stories: [{ id: "duckdb", source: "github" }] });
  await page.getByRole("radio", { name: "Preview" }).click();
  await expect(page.getByText("Because it's fast.")).toBeVisible();
  await page.getByRole("radio", { name: "Email" }).click();
  await expect(page.frameLocator("iframe").getByRole("heading", { name: "My edition" })).toBeVisible();
  await expect(page.frameLocator("iframe").getByText("Edition 4")).toBeVisible();
  await page.getByRole("button", { name: "Delete draft" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("heading", { name: "My edition" })).toBeVisible();
});

test("on-device AI: hidden without it, works with it, and switches off", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { Summarizer: { availability: async () => "available", create: async () => ({ summarize: async () => "A short summary.", destroy() {} }) } });
  });
  await ready(page);
  await page.getByRole("button", { name: "Summarise this edition" }).click();
  await expect(page.getByText("A short summary.")).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.keyboard.press(",");
  await page.getByRole("tab", { name: "Features" }).click();
  await page.getByRole("switch", { name: "Hide AI features" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByText("A short summary.")).toBeHidden();
});

test("archive search and links to a story", async ({ page }) => {
  await page.goto("/archive/");
  await page.getByRole("searchbox", { name: "Search stories" }).fill("sqlite tested");
  await page.getByRole("link", { name: "How SQLite is tested" }).click();
  await expect(page).toHaveURL(`/${DAY}/how-sqlite-is-tested/`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How SQLite is tested");
});

test("works offline after the first visit", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.goto("/2026-12-20/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Systems that hold up");
  await expect(page.locator(".f-story-actions button").first()).toBeEnabled(); // scripts loaded too
  await page.getByRole("link", { name: "Archive", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Archive");
  // A story's page that was never opened leads to the story in its edition.
  await page.goto(`/${DAY}/how-sqlite-is-tested/`);
  await expect(page.locator("#how-sqlite-is-tested")).toBeInViewport();
});

test("fits every width, and menus stay on screen", async ({ page }) => {
  for (const width of [1280, 1100, 900, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of PAGES) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} at ${width}`).toBeLessThanOrEqual(0);
      const overlap = await page.evaluate(() => {
        const r = [...document.querySelectorAll(".f-header > *")].map((e) => e.getBoundingClientRect()).filter((x) => x.width);
        return r.some((x, i) => i > 0 && x.left < r[i - 1].right - 1);
      });
      expect(overlap, `header on ${path} at ${width}`).toBe(false);
      const gap = await page.evaluate(() => { const h = document.querySelector(".f-header")!.getBoundingClientRect(); const p = parseFloat(getComputedStyle(document.querySelector(".f-header")!).paddingRight); return h.right - p - document.querySelector(".f-header-end")!.getBoundingClientRect().right; });
      expect(Math.abs(gap), `header actions sit at the right on ${path} at ${width}`).toBeLessThanOrEqual(1);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "More", exact: true }).click();
  const box = (await page.getByRole("menu").boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "More", exact: true })).toBeFocused();
  await page.goto("/compose/");
  await page.getByRole("button", { name: "New edition" }).click();
  await expect(page.getByLabel("Date", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("asks nothing of any other site", async ({ page }) => {
  const outside: string[] = [];
  page.on("request", (r) => { if (!/^(http:\/\/127\.0\.0\.1:4330|data:|blob:)/.test(r.url())) outside.push(r.url()); });
  for (const path of PAGES) { await page.goto(path); await page.waitForLoadState("networkidle"); }
  expect(outside).toEqual([]);
});

test("prints summaries in light colours", async ({ page }) => {
  await prefs(page, "dark", false);
  await ready(page);
  await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".f-summary").first()).toBeVisible();
  await expect(page.locator(".f-header")).toBeHidden();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("themes: by the clock, by the device, and one you pick", async ({ page }) => {
  const root = page.locator("html");
  await page.clock.install({ time: new Date("2026-12-22T18:58:00") });
  await page.addInitScript(() => { if (!localStorage.getItem("facet-prefs")) localStorage.setItem("facet-prefs", JSON.stringify({ theme: "time", day: "paper", night: "dusk" })); });
  await page.goto("/");
  await expect(root).toHaveClass(/theme-paper/);
  await page.clock.runFor(3 * 60_000);
  await expect(root).toHaveClass(/theme-dusk dark|dark.*theme-dusk|theme-dusk.*dark/);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("radio", { name: /^Dusk/ })).toBeChecked();
  await page.getByRole("radio", { name: "One theme" }).click();
  await page.getByRole("radio", { name: /^Ink/ }).check({ force: true });
  await expect(root).toHaveClass(/theme-ink/);
  await page.keyboard.press("Escape");
  await page.keyboard.press("t");
  await expect(root).toHaveClass(/theme-dusk/);
  await page.keyboard.press("t");
  await expect(root).toHaveClass(/theme-ink/);
  await page.reload();
  await expect(root).toHaveClass(/theme-ink/);
});

test("full screen: a button, a key, and nothing where the browser can't do it", async ({ page }) => {
  await ready(page);
  const full = () => page.evaluate(() => !!document.fullscreenElement);
  await page.getByRole("button", { name: "Full screen", exact: true }).click();
  await expect(page.getByRole("button", { name: "Exit full screen" })).toBeVisible();
  expect(await full()).toBe(true);
  // Another page keeps it.
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Archive" }).click();
  await expect(page).toHaveURL(/archive/);
  expect(await full()).toBe(true);
  await page.keyboard.press("z");
  await expect(page.getByRole("button", { name: "Full screen", exact: true })).toBeVisible();
  expect(await full()).toBe(false);
  await page.addInitScript(() => Object.defineProperty(document, "fullscreenEnabled", { value: false }));
  await page.reload();
  await expect(page.getByRole("button", { name: "Full screen", exact: true })).toBeHidden();
});

test("high contrast follows the device until you choose, and works in every theme", async ({ page }) => {
  const root = page.locator("html");
  await page.emulateMedia({ contrast: "more" });
  await ready(page);
  await expect(root).toHaveClass(/high-contrast/);
  await page.keyboard.press("c");
  await expect(root).not.toHaveClass(/high-contrast/);
  await page.reload();
  await expect(root).not.toHaveClass(/high-contrast/);
  await expect(page.locator(".f-story-actions button").first()).toBeEnabled();
  await page.keyboard.press("c");
  await expect(root).toHaveClass(/high-contrast/);
  await page.emulateMedia({ media: "print", contrast: "more" });
  await expect(root).toHaveClass(/high-contrast/);
});

for (const paper of ["a4", "letter"]) for (const style of ["magazine", "compact"]) {
  test(`print, ${style} on ${paper}: whole stories, full pages, no page too many`, async ({ page }) => {
    await page.addInitScript((p) => localStorage.setItem("facet-prefs", JSON.stringify(p)), { theme: "dark", print: { paper, style } });
    await page.goto(`/print/${DAY}/`);
    const sheets = page.locator("[data-print-ready] .f-sheet");
    await expect(sheets.first()).toBeVisible();
    const n = await sheets.count();
    expect(n).toBeLessThanOrEqual(3);
    // Every story once, and nothing sticks out of its column or runs into the foot.
    await expect(sheets.locator(".piece, .lead")).toHaveCount(8);
    const cut = await page.evaluate(() => [...document.querySelectorAll(".f-sheet")].flatMap((s) => {
      const foot = s.querySelector(".foot")!.getBoundingClientRect().top + 1, right = s.getBoundingClientRect().right;
      return [...s.querySelectorAll(".piece, .lead, .inside")].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > foot + 8 || r.right > right || e.scrollWidth > e.clientWidth + 1; }).map((e) => e.textContent!.slice(0, 60));
    }));
    expect(cut).toEqual([]);
    await page.emulateMedia({ media: "print" });
    const pdf = (await page.pdf({ preferCSSPageSize: true, printBackground: true })).toString("latin1");
    expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g)).toHaveLength(n);
    expect(pdf).toMatch(paper === "a4" ? /MediaBox \[0 0 59[45][.\d]* 84[12]/ : /MediaBox \[0 0 612 792/);
  });
}

test("choose what to print", async ({ page }) => {
  await ready(page);
  await page.getByRole("link", { name: "Print or save as PDF" }).click();
  await expect(page).toHaveURL(`/print/${DAY}/`);
  const stories = page.locator(".f-sheet").locator(".piece, .lead");
  await expect(stories).toHaveCount(8);
  await page.getByRole("checkbox", { name: "How SQLite is tested" }).uncheck();
  await expect(stories).toHaveCount(7);
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(page.getByRole("heading", { name: "No stories to print" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Print or save as PDF" })).toBeDisabled();
  await page.getByRole("button", { name: "Choose all" }).click();
  await expect(stories).toHaveCount(8);
  await page.getByRole("radio", { name: "Compact" }).click();
  await expect(page.getByRole("status").filter({ hasText: "page" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("radio", { name: "Compact" })).toBeChecked();
});

test("the reading list prints with its notes", async ({ page }) => {
  await ready(page);
  await page.getByRole("button", { name: /^Save to reading list|to reading list:/ }).first().click();
  await more(page, 1);
  await page.getByRole("menuitem", { name: "Add note" }).click();
  await page.getByRole("textbox").fill("Try this on Monday");
  await page.getByRole("button", { name: "Done" }).click();
  await page.goto("/reading-list/");
  await page.getByRole("link", { name: "Print" }).click();
  await expect(page.locator(".f-sheet .piece")).toHaveCount(1);
  await page.getByRole("radio", { name: "All" }).click();
  await expect(page.locator(".f-sheet .piece")).toHaveCount(2);
  await expect(page.locator(".f-sheet .note").filter({ hasText: "Try this on Monday" })).toBeVisible();
});

test("help answers, and opens the settings it talks about", async ({ page }) => {
  await ready(page);
  await page.getByRole("button", { name: "Help", exact: true }).click();
  const help = page.getByRole("dialog", { name: "Help" });
  expect(await axe(page)).toEqual([]);
  await expect(help).not.toContainText(/facet/i);
  await help.getByRole("searchbox").fill("another device");
  await expect(help.getByRole("heading", { level: 4 })).toHaveCount(1);
  await help.getByRole("button", { name: "Open Storage" }).click();
  await expect(page.getByRole("tab", { name: "Storage" })).toHaveAttribute("aria-selected", "true");
});

test("what's new shows once after an update, and never to a new reader", async ({ page }) => {
  const card = page.getByRole("complementary", { name: /What’s new/ });
  await ready(page);
  await expect(page).toHaveTitle(/(^| · )Newsletter$/);
  await expect(card).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem("facet-last-version", "2.0.1"));
  await page.reload();
  await expect(card).toBeVisible();
  expect(await axe(page)).toEqual([]);
  await page.reload();
  await expect(card).toHaveCount(0);
});
