// Use a QA installation of @playwright/test and its browsers (playwright install).
// The package can be installed locally or supplied via NODE_PATH. Start pnpm run preview, then run:
// OUTLINE_URL=http://localhost:4321 node --test tests/browser/wiki-page-outline.mjs
// OUTLINE_BROWSER can be chromium (default), firefox or webkit.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { env } from "node:process";
import test from "node:test";

const { chromium, firefox, webkit, expect } = createRequire(import.meta.url)(
  "@playwright/test",
);
const engines = { chromium, firefox, webkit };
const welcome = new URL(
  "/welcome/",
  env.OUTLINE_URL ?? "http://localhost:4321",
);
const aqueous = "#-aqueous";
const last = "#community--source-code";
const shelly = new URL("/shelly-alpm/overview/", welcome);

async function openPage(t, options) {
  const browser = await engines[env.OUTLINE_BROWSER ?? "chromium"].launch();
  t.after(() => browser.close());
  return browser.newPage(options);
}

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
}

function outline(page) {
  return page.getByRole("navigation", { name: "On this page", exact: true });
}

async function expectCurrent(page, hash) {
  await settle(page);
  const current = outline(page).locator("a[aria-current]");
  if (!hash) {
    await expect(current).toHaveCount(0);
    return;
  }
  await expect(current).toHaveCount(1);
  await expect(current).toHaveAttribute("aria-current", "location");
  await expect(current).toHaveAttribute("href", hash);
}

async function expectRestoredSection(page) {
  await settle(page);
  const id = await page.evaluate(() => {
    const line = parseFloat(
      getComputedStyle(document.documentElement).scrollPaddingTop,
    );
    return [...document.querySelectorAll("main h2[id], main h3[id]")].findLast(
      (h) => h.getBoundingClientRect().top <= line + 1,
    )?.id;
  });
  await expectCurrent(page, id && "#" + id);
}

async function jump(page, hash) {
  await outline(page).locator(`a[href="${hash}"]`).click();
  assert.equal(new URL(page.url()).hash, hash);
  await expectCurrent(page, hash === "#_top" ? undefined : hash);
  const visible = await page.locator(hash).evaluate((heading) => {
    const top = heading.getBoundingClientRect().top;
    return (
      top >=
        document.querySelector(".page > .header").getBoundingClientRect()
          .bottom -
          1 && top < innerHeight
    );
  });
  assert.ok(visible, `${hash} is visible below the masthead`);
}

for (const javaScriptEnabled of [true, false]) {
  const scripting = javaScriptEnabled
    ? "with JavaScript"
    : "without JavaScript";
  void test(`Shelly’s outline title returns to the article start ${scripting}`, async (t) => {
    const page = await openPage(t, {
      viewport: { width: 1422, height: 800 },
      javaScriptEnabled,
    });
    await page.goto(shelly.href);
    const nav = outline(page);
    const outlineHeading = nav.getByRole("heading", { level: 2 });
    const title = outlineHeading.getByRole("link", {
      name: "On this page — Back to top",
      exact: true,
    });
    await expect(title).toHaveAttribute("href", "#_top");
    await expect(nav.locator('a[href="#_top"]')).toHaveCount(1);
    await expect(
      nav.getByRole("link", { name: "Overview", exact: true }),
    ).toHaveCount(0);
    await expect(nav.getByRole("list").getByRole("link")).toHaveCount(6);
    const headingColor = await outlineHeading.evaluate(
      (h) => getComputedStyle(h).color,
    );
    async function expectTitleAndSection(hash) {
      if (javaScriptEnabled) await expectCurrent(page, hash);
      else await expect(nav.locator("a[aria-current]")).toHaveCount(0);
      await expect(title).toHaveCSS("color", headingColor);
      await expect(title).toHaveCSS("font-weight", "500");
    }
    await title.hover();
    await expectTitleAndSection();

    async function expectArticleStart() {
      await expect(page).toHaveURL(shelly.href + "#_top");
      const heading = page.locator("h1#_top");
      await expect(heading).toBeInViewport({ ratio: 1 });
      const header = await page.locator(".page > .header").boundingBox();
      assert.ok(
        (await heading.boundingBox()).y >= header.y + header.height - 1,
      );
      await expectTitleAndSection();
      if (javaScriptEnabled) await expect(heading).toBeFocused();
    }

    const section = nav.getByRole("link", { name: "Why Use Shelly?" });
    await expect(section).not.toHaveCSS("color", headingColor);
    await section.hover();
    await expect(section).toHaveCSS("color", headingColor);
    await expect(section).toHaveCSS("text-decoration-line", "none");
    await section.click();
    await expectTitleAndSection("#why-use-shelly");
    if (javaScriptEnabled) {
      // Move off the link without scrolling the article away from the fragment.
      await page.mouse.move(0, 0);
      const currentColor = await section.evaluate(
        (link) => getComputedStyle(link).color,
      );
      await section.hover();
      await expect(section).not.toHaveCSS("color", currentColor);
      await expect(section).toHaveCSS("font-weight", "600");
    }
    await title.click();
    await expectArticleStart();
    await page.goBack();
    await expect(page).toHaveURL(shelly.href + "#why-use-shelly");
    if (javaScriptEnabled) {
      await expectRestoredSection(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expectCurrent(page);
      await expect(page).toHaveURL(shelly.href + "#why-use-shelly");
    }

    await nav.getByRole("link", { name: "License" }).click();
    if (javaScriptEnabled) await expectCurrent(page, "#license");
    await title.evaluate((link) => link.focus({ preventScroll: true }));
    await expect(page.locator("#license")).toBeInViewport();
    await expect(page.locator("h1#_top")).not.toBeInViewport();
    await page.keyboard.press("Enter");
    await expectArticleStart();

    await page.goto(new URL("/shelly-alpm/docs/cli-reference/", welcome).href);
    const overview = nav.getByRole("link", { name: "Overview", exact: true });
    await expect(overview).toHaveAttribute("href", "#overview");
    await overview.click();
    await expect(page.locator("#overview")).toBeInViewport();
    if (javaScriptEnabled) await expectCurrent(page, "#overview");
  });
}

void test("the article outline follows native fragments and restored reading positions", async (t) => {
  const page = await openPage(t, {
    viewport: { width: 1422, height: 800 },
  });
  await page.goto(welcome.href);
  await expectCurrent(page);
  await jump(page, aqueous);
  await jump(page, last);
  const length = await page.evaluate(() => history.length);
  await page.locator("#blog").evaluate((h) => h.scrollIntoView());
  await expectCurrent(page, "#blog");
  assert.equal(new URL(page.url()).hash, last);
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await expectCurrent(page, last);
  assert.equal(await page.evaluate(() => history.length), length);

  await page.goto("about:blank");
  await page.goto(welcome.href + last);
  await expectCurrent(page, last);
  await page.reload();
  await expectCurrent(page, last);
  await jump(page, aqueous);
  await jump(page, "#blog");
  await jump(page, last);
  await page.goBack();
  assert.equal(new URL(page.url()).hash, "#blog");
  await expectCurrent(page, "#blog");
  await page.goForward();
  assert.equal(new URL(page.url()).hash, last);
  await expectCurrent(page, last);
  await page.locator(aqueous).evaluate((h) => h.scrollIntoView());
  await expectCurrent(page, aqueous);
  await jump(page, last);

  // Save a history entry at a reading position different from its fragment.
  await jump(page, aqueous);
  await page.locator("#common-tasks").evaluate((h) => h.scrollIntoView());
  await expectCurrent(page, "#common-tasks");
  await jump(page, "#projects");
  await page.goBack();
  assert.equal(new URL(page.url()).hash, aqueous);
  await expectRestoredSection(page);
});

void test("explicit jumps win when two headings share the end or the whole article fits", async (t) => {
  const page = await openPage(t, {
    viewport: { width: 1422, height: 800 },
  });
  await page.goto(welcome.href);
  await settle(page);
  // Both final headings must reach the same scroll limit, including the footer below them.
  const sharedLandingHeight = await page
    .locator("#blog")
    .evaluate((heading) => {
      const root = document.documentElement;
      const headingTop = window.scrollY + heading.getBoundingClientRect().top;
      const scrollPadding = parseFloat(getComputedStyle(root).scrollPaddingTop);
      return Math.ceil(root.scrollHeight - headingTop + scrollPadding + 16);
    });
  await page.setViewportSize({ width: 1422, height: sharedLandingHeight });
  await jump(page, "#blog");
  const ceiling = await page.evaluate(() => window.scrollY);
  await jump(page, last);
  assert.ok(
    Math.abs((await page.evaluate(() => window.scrollY)) - ceiling) <= 1,
    "both links use the same native landing",
  );
  await jump(page, "#blog");
  await page.locator(aqueous).evaluate((h) => h.scrollIntoView());
  await expectCurrent(page, aqueous);
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await expectCurrent(page, last);
  await jump(page, "#blog");

  const height = await page.evaluate(
    () => document.documentElement.scrollHeight + 200,
  );
  await page.setViewportSize({ width: 1422, height });
  await page.goto(welcome.href);
  await expectCurrent(page);
  assert.equal(
    await page.evaluate(
      () =>
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight,
    ),
    0,
  );
  await jump(page, aqueous);
  await jump(page, "#_top");

  // The title and only section can also share the end of a barely scrollable page.
  await page.setViewportSize({ width: 1422, height: 800 });
  await page.goto(new URL("/pori/changelog/version/v0-2-0/", welcome).href);
  const shortHeight = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  await page.setViewportSize({ width: 1422, height: shortHeight - 8 });
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  await expectCurrent(page, "#v0-2-0");
  const bottom = await page.evaluate(() => window.scrollY);
  assert.ok(bottom > 1);
  await jump(page, "#_top");
  assert.ok(
    Math.abs((await page.evaluate(() => window.scrollY)) - bottom) <= 1,
  );
});

void test("both static section lists give the five Welcome projects plain names and their original fragments", async (t) => {
  const page = await openPage(t, {
    viewport: { width: 1422, height: 800 },
    javaScriptEnabled: false,
  });
  const projects = [
    ["Shelly ALPM", "#-shelly-alpm", "🐚"],
    ["Starfish", "#-starfish", "⭐"],
    ["Aqueous", "#-aqueous", "💧"],
    ["Pearl", "#-pearl", "🦪"],
    ["Pori", "#-pori", "🪸"],
  ];
  await page.goto(welcome.href);
  await expect(outline(page).getByRole("link")).toHaveCount(12);
  for (const [name, href, emoji] of projects) {
    await expect(
      outline(page).getByRole("link", { name, exact: true }),
    ).toHaveAttribute("href", href);
    await expect(page.locator(href)).toHaveText(emoji + " " + name);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: /Browse Docs navigation/ }).click();
  const drawer = page.getByRole("list", { name: "Sections in Welcome" });
  const sections = drawer.getByRole("link");
  await expect(sections).toHaveCount(11);
  await drawer.getByRole("link", { name: "Aqueous", exact: true }).hover();
  for (const section of await sections.all()) {
    await expect(section).toHaveCSS("text-decoration-line", "none");
  }
  for (const [name, href] of projects) {
    await expect(
      drawer.getByRole("link", { name, exact: true }),
    ).toHaveAttribute("href", href);
  }
});
