// Run against the production preview. HEADER_BROWSER selects chromium, firefox or webkit.
import assert from "node:assert/strict";
import { env } from "node:process";
import { after, before, test } from "node:test";
import { chromium, firefox, webkit } from "@playwright/test";

const engine = { chromium, firefox, webkit }[env.HEADER_BROWSER ?? "chromium"];
const baseURL = env.HEADER_URL ?? "http://127.0.0.1:4321";
let browser;
before(async () => {
  browser = await engine.launch();
});
after(async () => {
  await browser?.close();
});

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
}

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`the revealed header keeps an opaque pill at ${viewport.width}px`, async (t) => {
    const context = await browser.newContext({
      baseURL,
      viewport,
      reducedMotion: "reduce",
    });
    t.after(() => context.close());
    const page = await context.newPage();
    await page.goto("/");
    await settle(page);

    await page.evaluate(() => window.scrollTo(0, 600));
    await settle(page);
    assert.equal(
      await page.locator(".page > .header").getAttribute("data-header-hidden"),
      "",
    );

    await page.evaluate(() => window.scrollBy(0, -20));
    await settle(page);
    const header = await page.evaluate(() => {
      const frame = document.querySelector(".page > .header");
      const capsule = document.querySelector(".site-header");
      return {
        attached: frame.hasAttribute("data-header-attached"),
        hidden: frame.hasAttribute("data-header-hidden"),
        background: getComputedStyle(capsule).backgroundColor,
        backdrop: getComputedStyle(document.querySelector(".page"), "::before")
          .backgroundColor,
      };
    });
    assert.equal(header.hidden, false);
    assert.equal(header.attached, false);
    assert.notEqual(header.background, "rgba(0, 0, 0, 0)");
    assert.equal(header.background, header.backdrop);
  });
}
