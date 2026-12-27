// Run against a production build with its Pagefind index.
import assert from "node:assert/strict";
import { env } from "node:process";
import { after, before, test } from "node:test";
import { chromium, firefox, webkit, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

const engine = { chromium, firefox, webkit }[env.SEARCH_BROWSER ?? "chromium"];
const baseURL = env.SEARCH_URL ?? "http://127.0.0.1:4321";
const guide = "/shelly-alpm/docs/aur-safety/";
let browser;
before(async () => {
  browser = await engine.launch();
});
after(async () => browser.close());

async function load(t, path = guide, width = 412) {
  const context = await browser.newContext({
    baseURL,
    viewport: { width, height: 762 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  const dialog = page.getByRole("dialog", { name: "Search", exact: true });
  return {
    page,
    open: page.locator("site-search [data-search-open]"),
    dialog,
    input: dialog.getByRole("searchbox"),
    matches: dialog.getByRole("listitem").getByRole("link"),
    all: dialog.getByRole("link", { name: /^View all \d+ results$/ }),
  };
}

test("mobile search shows tappable pages above the keyboard and opens a result from its edge", async (t) => {
  const { page, open, dialog, input, matches, all } = await load(t);
  await open.tap();
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute("enterkeyhint", "search");
  await expect(
    dialog.getByRole("button", { name: "Clear search" }),
  ).toBeHidden();
  await page.setViewportSize({ width: 412, height: 438 });
  await input.fill("devario");
  await expect(matches).toHaveCount(3);
  await expect(matches.first()).toHaveAttribute("href", "/devario/overview/");
  await expect(all).toBeInViewport({ ratio: 1 });
  await expect(all).toHaveAttribute("href", /\/search\/\?q=devario$/);
  for (const match of await matches.all()) {
    await expect(match).toBeInViewport({ ratio: 1 });
    assert.ok((await match.boundingBox()).height >= 44);
  }
  await input.fill("Install Devario");
  await expect(dialog.getByRole("status")).toContainText("for Install Devario");
  const install = matches.filter({ hasText: "Install Devario" });
  await expect(install).toContainText("USB");
  const bounds = await install.boundingBox();
  await install.tap({ position: { x: bounds.width - 4, y: 6 } });
  await expect(page).toHaveURL(new URL("/devario/installation/", baseURL).href);
});

test("exact titles and project names lead the preview without duplicating pages", async (t) => {
  const { open, dialog, input, matches, all } = await load(t);
  await open.tap();
  for (const [query, path] of [
    ["PeArL", "/pearl/overview/"],
    ["settings", "/pearl/docs/settings/"],
    ["Shelly   ALPM", "/shelly-alpm/overview/"],
    ["Install Devario", "/devario/installation/"],
  ]) {
    await input.fill(query);
    await expect(dialog.getByRole("status")).toContainText(`for ${query}`);
    await expect(matches.first()).toHaveAttribute("href", path);
    await expect(matches).toHaveCount(3);
    const links = await matches.evaluateAll((rows) => rows.map((a) => a.href));
    assert.equal(new Set(links).size, 3);
    await expect(all).toBeVisible();
  }
  await input.fill("installation");
  await expect(matches.locator("strong")).toHaveText([
    "Installation",
    "Installation",
    "Installation",
  ]);
});

test("Pearl previews use descriptions and View all keeps the overview first", async (t) => {
  const { page, open, input, matches, all } = await load(t);
  await open.tap();
  await page.setViewportSize({ width: 412, height: 436 });
  await input.fill("pearl");
  await expect(matches).toHaveCount(3);
  await expect(matches.first()).toHaveAttribute("href", "/pearl/overview/");
  const summaries = matches.locator("small");
  await expect(summaries.first()).toContainText("GTK desktop shell");
  await expect(summaries.nth(1)).toContainText("pearlctl");
  await expect(summaries.nth(2)).toContainText("Pearl Settings");
  for (const summary of await summaries.all()) {
    await expect(summary).not.toContainText(/OUTPUT_ID|protocol|\[--/);
  }
  await expect(all).toBeInViewport({ ratio: 1 });
  await all.tap();
  const results = page.locator("#page-search .pagefind-ui__result");
  await expect(results).toHaveCount(10);
  await expect(
    results.first().locator(".pagefind-ui__result-link").first(),
  ).toHaveAttribute("href", "/pearl/overview/");
  await expect(results.locator(".pagefind-ui__result-tags")).toHaveCount(0);
});

test("View all follows the final match when the software keyboard opens and closes", async (t) => {
  const { page, open, dialog, input, matches, all } = await load(t);
  await open.tap();
  await input.fill("devario");
  await expect(all).toBeVisible();
  const last = await matches.last().boundingBox();
  const original = await all.boundingBox();
  assert.ok(original.y >= last.y + last.height);
  assert.ok(original.y - last.y - last.height <= 16);
  for (const height of [436, 773, 436]) {
    await page.setViewportSize({ width: 412, height });
    await expect(dialog).toHaveCSS("height", `${height}px`);
    await expect(all).toBeInViewport({ ratio: 1 });
    assert.deepEqual(await all.boundingBox(), original);
  }
});

test("the field and View all stay put when the results scroll on a small phone", async (t) => {
  const { page, open, dialog, input, matches, all } = await load(t, "/", 320);
  await open.tap();
  await page.setViewportSize({ width: 320, height: 312 });
  await input.fill("devario");
  await expect(matches).toHaveCount(3);
  await expect(all).toBeInViewport({ ratio: 1 });
  const top = await input.boundingBox();
  const bottom = await all.boundingBox();
  await dialog.locator(".results").evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(matches.last()).toBeInViewport({ ratio: 1 });
  assert.deepEqual(await input.boundingBox(), top);
  assert.deepEqual(await all.boundingBox(), bottom);
  await all.tap();
  await expect(page).toHaveURL(new URL("/search/?q=devario", baseURL).href);
  await expect(page.locator("#page-search-input")).toHaveValue("devario");
  await expect(
    page.locator("#page-search .pagefind-ui__result-link").first(),
  ).toBeVisible();
});

test("clear keeps focus, Cancel and Escape return to the same reading position", async (t) => {
  const { page, open, dialog, input, matches, all } = await load(t);
  await page.evaluate(() => window.scrollTo(0, 550));
  const y = await page.evaluate(() => window.scrollY);
  const button = await open.boundingBox();
  // An actual touch avoids Playwright scrolling the sticky header into view.
  await page.touchscreen.tap(button.x + 22, button.y + 22);
  await expect(input).toBeFocused();
  await page.locator(".reader-breadcrumbs").focus();
  await expect(input).toBeFocused();
  await input.fill("devario");
  await expect(matches).toHaveCount(3);
  await dialog.getByRole("button", { name: "Clear search" }).tap();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("");
  await expect(matches).toHaveCount(0);
  await expect(all).toBeHidden();
  // Require an exact phrase so Pagefind cannot match a shorter prefix.
  await input.fill('"this phrase has no matching document xyz85440"');
  await expect(dialog.getByRole("status")).toContainText("No results");
  await dialog.getByRole("button", { name: "Cancel" }).tap();
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  assert.equal(await page.evaluate(() => window.scrollY), y);
  await page.keyboard.press("Control+k");
  await expect(input).toBeFocused();
  await input.fill("devario");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  await expect(open).toHaveCSS("outline-style", "solid");
  assert.equal(await page.evaluate(() => window.scrollY), y);
});

if (engine === chromium) {
  test("touch feedback follows the pressed search control and clears on a canceled gesture", async (t) => {
    const { page, open, dialog, input } = await load(t);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const cdp = await page.context().newCDPSession(page);
    const background = (button) =>
      button.evaluate((el) => getComputedStyle(el).backgroundColor);
    // Hold a finger in place before release, when Chrome can still defer :active.
    const interruptPress = async (button) => {
      const idle = await background(button);
      const box = await button.boundingBox();
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
      });
      await expect(button).not.toHaveCSS("background-color", idle);
      assert.deepEqual(await button.boundingBox(), box);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchCancel",
        touchPoints: [],
      });
      await expect(button).toHaveCSS("background-color", idle);
    };
    const resting = await background(open);
    await interruptPress(open);
    await expect(dialog).toBeHidden();
    await open.tap();
    await expect(input).toBeFocused();
    const cancel = dialog.getByRole("button", { name: "Cancel" });
    await interruptPress(cancel);
    await expect(input).toBeFocused();
    // A simulated hover left behind here would fade out over the returning page.
    await expect(open).toHaveCSS("background-color", resting);
    await cancel.tap();
    await expect(open).toBeFocused();
    assert.equal(await background(open), resting);
  });
}

test("keyboard Search submits the trimmed query and ignores whitespace", async (t) => {
  const { page, open, input } = await load(t);
  await open.tap();
  await input.fill("  ");
  await input.press("Enter");
  await expect(input).toBeFocused();
  await input.fill("  aur safety  ");
  await input.press("Enter");
  await expect(page).toHaveURL(new URL("/search/?q=aur+safety", baseURL).href);
  await expect(page.locator("#page-search-input")).toHaveValue("aur safety");
});

test("search supports accessible names, large text and keyboard focus", async (t) => {
  const { page, open, dialog, input, matches, all } = await load(t, guide, 320);
  await open.press("Enter");
  await input.fill("devario");
  await expect(matches).toHaveCount(3);
  const scan = await new AxeBuilder({ page })
    .include("#mobile-search")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  assert.deepEqual(scan.violations, []);
  await page.setViewportSize({ width: 320, height: 256 });
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await expect(all).toBeInViewport({ ratio: 1 });
  assert.ok(
    await input.evaluate((el) => {
      const style = getComputedStyle(el);
      return (
        el.clientWidth -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight) >=
        64
      );
    }),
  );
  await expect(dialog).toBeInViewport({ ratio: 1 });
  for (const control of await dialog.locator("button, a").all()) {
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
    await expect(control).toBeInViewport();
  }
});

for (const reducedMotion of ["no-preference", "reduce"]) {
  test(`search fades once and preserves matching rows during edits with motion set to ${reducedMotion}`, async (t) => {
    const { page, open, input, dialog, matches, all } = await load(t);
    await page.emulateMedia({ reducedMotion });
    const motion = reducedMotion === "no-preference";
    const opening = await open.evaluate((trigger) => {
      const panel = document.getElementById("mobile-search");
      const output = panel.querySelector(".search-output");
      output.addEventListener("animationstart", (event) => {
        if (event.target === output)
          output.dataset.fades = String(Number(output.dataset.fades || 0) + 1);
      });
      trigger.click();
      const form = panel.querySelector("form");
      return {
        focused: document.activeElement === form.querySelector("input"),
        times: form
          .getAnimations()
          .map((a) => Math.round(a.effect.getComputedTiming().endTime)),
      };
    });
    assert.equal(opening.focused, true);
    assert.deepEqual(opening.times, motion ? [140] : []);
    await input.fill("devario");
    await expect(matches).toHaveCount(3);
    const output = dialog.locator(".search-output");
    if (motion) await expect(output).toHaveAttribute("data-fades", "1");
    const pending = await input.evaluate((el) => {
      const panel = el.closest("dialog");
      const rows = panel.querySelector("ul");
      const first = rows.firstElementChild;
      el.value = "pearl";
      el.dispatchEvent(new Event("input", { bubbles: true }));
      const link = panel.querySelector(".view-all");
      return {
        sameRows:
          rows.firstElementChild === first && rows.childElementCount === 3,
        query: new URL(link.href).searchParams.get("q"),
        visible: !link.hidden,
      };
    });
    assert.deepEqual(pending, {
      sameRows: true,
      query: "pearl",
      visible: true,
    });
    await expect(dialog.getByRole("status")).toContainText("results for pearl");
    await expect(matches.first()).toContainText(/pearl/i);
    await expect(all).toBeVisible();
    await output.evaluate((el) =>
      Promise.all(el.getAnimations().map((a) => a.finished)),
    );
    assert.equal(await output.getAttribute("data-fades"), motion ? "1" : null);
    const closing = await dialog.evaluate((panel) => {
      const cancel = panel.querySelector(".cancel");
      const resting = getComputedStyle(cancel).backgroundColor;
      cancel.click();
      return {
        pressed: getComputedStyle(cancel).backgroundColor !== resting,
        times: panel
          .getAnimations()
          .map((a) => Math.round(a.effect.getComputedTiming().endTime)),
      };
    });
    if (motion) {
      assert.ok(closing.times.includes(105));
      assert.equal(closing.pressed, true);
    } else assert.deepEqual(closing.times, []);
    await expect(page.locator("#mobile-search")).toBeHidden();
    await expect(open).toBeFocused();
    await open.tap();
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("");
    await expect(matches).toHaveCount(0);
    await input.press("Escape");
    await expect(open).toBeFocused();
  });
}

test("desktop Docs keeps the inline search and its existing results popover", async (t) => {
  const { page, dialog } = await load(t, guide, 1200);
  const search = page.locator("#site-search-input");
  await search.fill("devario");
  await expect(dialog).toBeHidden();
  const preview = page.locator("#starlight__search .pagefind-ui__drawer");
  await expect(preview).toBeVisible();
  await expect(preview.locator(".pagefind-ui__result-link")).toHaveCount(3);
  await expect(
    preview.locator(".pagefind-ui__result-link").first(),
  ).toHaveAttribute("href", "/devario/overview/");
  await page.keyboard.press("Escape");
  await expect(preview).toBeHidden();
  await expect(search).toBeFocused();
});
