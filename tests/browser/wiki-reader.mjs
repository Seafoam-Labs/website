import assert from "node:assert/strict";
import { glob, readFile } from "node:fs/promises";
import { env } from "node:process";
import test from "node:test";
import { chromium, firefox, webkit, expect } from "@playwright/test";

const engine = { chromium, firefox, webkit }[env.OUTLINE_BROWSER ?? "chromium"];
const baseURL = env.OUTLINE_URL ?? "http://127.0.0.1:4321";
const cli = "/shelly-alpm/docs/cli-reference/";
const viewport = { width: 390, height: 844 };

test("the built Docs pages contain no stock mobile outline", async () => {
  let docsPages = 0;
  const duplicates = [];
  for await (const file of glob("dist/**/*.html")) {
    const html = await readFile(file, "utf8");
    if (!/<html\b[^>]*\bdata-has-sidebar\b/.test(html)) continue;
    docsPages++;
    if (/<mobile-starlight-toc[\s>]/.test(html)) duplicates.push(file);
  }
  assert.ok(docsPages > 0, "expected a production Docs build");
  assert.equal(
    duplicates.length,
    0,
    `${duplicates.length} pages have a stock outline, including ${duplicates[0]}`,
  );
});

test("authored Overview survives while articles without an outline keep their guide tree", async (t) => {
  const browser = await engine.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL,
    viewport: { ...viewport, width: 1440 },
  });
  await page.goto(cli);
  const outline = page.getByRole("navigation", {
    name: "On this page",
    exact: true,
  });
  await outline.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page).toHaveURL(new URL(cli + "#overview", baseURL).href);
  await expect(outline.locator('a[aria-current="location"]')).toHaveAttribute(
    "href",
    "#overview",
  );
  await page.setViewportSize(viewport);
  await page.goto("/aqueous/showcase/");
  await expect(
    page.locator(".docs-page-outline, .docs-guide-sections"),
  ).toHaveCount(0);
  await page.getByRole("button", { name: /Browse Docs navigation/ }).click();
  await expect(
    page.locator('#starlight__sidebar a[aria-current="page"]'),
  ).toBeVisible();
});

test("code regions follow measured overflow on initial load and resize", async (t) => {
  const browser = await engine.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ baseURL, viewport });
  await page.goto(cli);
  const blocks = page.locator("main .expressive-code pre");
  const firstText = await blocks.first().textContent();
  for (const width of [390, 1440, 390, 1440]) {
    await page.setViewportSize({ ...viewport, width });
    await expect
      .poll(() => page.evaluate(() => document.fonts.status))
      .toBe("loaded");
    await expect
      .poll(() =>
        blocks.evaluateAll(
          (elements) =>
            elements.filter((element) =>
              element.scrollWidth > element.clientWidth
                ? element.tabIndex !== 0 ||
                  element.getAttribute("role") !== "region"
                : element.hasAttribute("tabindex"),
            ).length,
        ),
      )
      .toBe(0);
    const overflowing = await blocks.evaluateAll(
      (elements) =>
        elements.filter((element) => element.scrollWidth > element.clientWidth)
          .length,
    );
    assert.equal(overflowing > 0, width === 390);
    assert.equal(await blocks.first().textContent(), firstText);
  }
});

test("ordinary commands reflow without extra keyboard stops when scripting is off", async (t) => {
  const browser = await engine.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL,
    viewport,
    javaScriptEnabled: false,
  });
  await page.goto(cli);
  const blocks = page.locator("main .expressive-code pre");
  await expect
    .poll(() => page.evaluate(() => document.fonts.status))
    .toBe("loaded");
  const text = await blocks.allTextContents();
  assert.ok(text.length > 1);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ ...viewport, width });
    assert.equal(
      await page.locator('main .expressive-code pre[tabindex="0"]').count(),
      0,
    );
    assert.equal(
      await blocks.evaluateAll(
        (elements) =>
          elements.filter((el) => el.scrollWidth > el.clientWidth + 1).length,
      ),
      0,
    );
    assert.deepEqual(await blocks.allTextContents(), text);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  // Start immediately before a command and let the browser choose its next focus target.
  await blocks.first().evaluate((pre) => {
    const origin = document.createElement("button");
    pre.before(origin);
    origin.focus();
  });
  await page.keyboard.press("Tab");
  assert.equal(
    await page.evaluate(() => document.activeElement.matches("pre")),
    false,
  );
});

test("a column-aligned diagram has one named keyboard scroll region", async (t) => {
  const browser = await engine.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL,
    viewport,
    javaScriptEnabled: false,
  });
  await page.goto("/shelly-alpm/docs/build/#how-the-build-engine-works");
  const diagram = page.getByRole("region", {
    name: "How the Build Engine Works",
    exact: true,
  });
  await expect(diagram).toHaveCount(1);
  assert.ok(await diagram.evaluate((el) => el.scrollWidth > el.clientWidth));
  assert.equal(await diagram.locator('pre[tabindex="0"]').count(), 0);
  await page
    .locator("#how-the-build-engine-works")
    .evaluate((heading) => heading.focus());
  for (
    let step = 0;
    step < 8 &&
    !(await diagram.evaluate((el) => el === document.activeElement));
    step++
  ) {
    await page.keyboard.press("Tab");
  }
  await expect(diagram).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => diagram.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
});

test("the native sidebar and its saved desktop groups switch at 62rem", async (t) => {
  const browser = await engine.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL,
    viewport: { ...viewport, width: 992 },
  });
  await page.goto("/pearl/overview/");
  const pane = page.locator("#starlight__sidebar");
  const summary = pane.locator("summary").filter({ hasText: /^Shelly ALPM$/ });
  const group = summary.locator("..");
  await expect(pane).toHaveJSProperty("popover", null);
  await expect(group).toHaveJSProperty("open", true);
  await summary.click();
  await expect(group).toHaveJSProperty("open", false);
  for (const width of [991, 900]) {
    await page.setViewportSize({ ...viewport, width });
    await expect(pane).toHaveJSProperty("popover", "auto");
  }
  await page.reload();
  await expect(group).toHaveJSProperty("open", true);
  await page.setViewportSize({ ...viewport, width: 992 });
  await page.reload();
  await expect(pane).toHaveJSProperty("popover", null);
  await expect(group).toHaveJSProperty("open", false);
});

if (engine === firefox) {
  test("the native sidebar breakpoint follows a 20px browser default", async (t) => {
    const browser = await firefox.launch({
      firefoxUserPrefs: { "font.size.variable.x-western": 20 },
    });
    t.after(() => browser.close());
    const page = await browser.newPage({
      baseURL,
      viewport: { ...viewport, width: 1239 },
    });
    await page.goto("/pearl/overview/");
    const pane = page.locator("#starlight__sidebar");
    await expect(pane).toHaveJSProperty("popover", "auto");
    await page.setViewportSize({ ...viewport, width: 1240 });
    await expect(pane).toHaveJSProperty("popover", null);
  });
}
