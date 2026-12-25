// Run against the production preview.
// Set DRAWER_URL for another preview and DRAWER_BROWSER for Firefox or WebKit.
import assert from "node:assert/strict";
import { env, platform } from "node:process";
import test from "node:test";
import { chromium, firefox, webkit, expect } from "@playwright/test";
import sharp from "sharp";

const browserType = { chromium, firefox, webkit }[
  env.DRAWER_BROWSER ?? "chromium"
];
const pearl = new URL(
  "/pearl/overview/",
  env.DRAWER_URL ?? "http://127.0.0.1:4321",
);
const destinations = [
  "Home",
  "Devario",
  "Shelly ALPM",
  "Starfish",
  "Aqueous",
  "Pearl",
  "Pori",
  "Go to Seafoam Labs",
];

for (const javaScriptEnabled of [false, true]) {
  test(`the site menu keeps keyboard navigation off the covered page ${javaScriptEnabled ? "with" : "without"} scripting`, async (t) => {
    const browser = await browserType.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: { width: 320, height: 700 },
      javaScriptEnabled,
      reducedMotion: "reduce",
    });
    await page.goto(pearl.href);
    const trigger = page.getByRole("button", {
      name: "Open menu",
      exact: true,
    });
    await trigger.press("Enter");
    const drawer = page.locator(".docs-menu");
    const last = drawer.getByRole("link", { name: "Go to Seafoam Labs" });
    await last.focus();
    await expect(last).toBeFocused();
    for (const key of ["Tab", "Tab", "Shift+Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      assert.ok(
        await page.evaluate(
          () =>
            document.activeElement === document.body ||
            Boolean(document.activeElement.closest("dialog[open]")),
        ),
        `covered control received focus after ${key}`,
      );
    }
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
    const breadcrumb = page.locator(".reader-breadcrumbs");
    await breadcrumb.press("Enter");
    await expect(page.locator("#starlight__sidebar")).toBeVisible();
  });
}

async function openDrawer(t, viewport) {
  const browser = await browserType.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
  await page.goto(pearl.href);
  await page.evaluate(() => document.fonts.ready);
  const trigger = page.getByRole("button", { name: "Open menu", exact: true });
  await trigger.focus();
  await trigger.press("Enter");
  const drawer = page.locator(".docs-menu");
  await expect(drawer).toBeVisible();
  await expect(
    drawer.getByRole("button", { name: "Theme", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    drawer.getByRole("button", { name: "Close menu" }),
  ).toBeFocused();
  return { page, drawer, trigger };
}

if (browserType === chromium) {
  async function touchPage(t) {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    await page.goto(pearl.href);
    return page;
  }

  test("custom tap feedback preserves edge taps and keyboard focus", async (t) => {
    const page = await touchPage(t);
    const trigger = page.getByRole("button", {
      name: "Open menu",
      exact: true,
    });
    const highlight = "-webkit-tap-highlight-color";
    const transparent = "rgba(0, 0, 0, 0)";
    const brand = page.locator(".site-header .site-title");
    await expect(brand).toHaveCSS(highlight, transparent);
    await expect(brand.locator("span")).toHaveCSS(highlight, transparent);
    await expect(trigger).toHaveCSS(highlight, transparent);
    const breadcrumb = page.locator(".reader-breadcrumbs");
    await expect(breadcrumb).toHaveCSS(highlight, transparent);

    // Only the paint is inset. Pressing must not resize the button or hide focus.
    const original = await bounds(breadcrumb);
    await breadcrumb.focus();
    await page.keyboard.down("Space");
    await expect(breadcrumb.locator(".reader-path-current")).toHaveCSS(
      "text-decoration-line",
      "none",
    );
    await expect(breadcrumb).toHaveCSS("outline-style", "solid");
    assert.deepEqual(await bounds(breadcrumb), original);
    const fill = await breadcrumb.evaluate((el) => {
      const style = getComputedStyle(el, "::before");
      return [
        style.inset,
        style.borderRadius,
        style.opacity,
        style.pointerEvents,
      ];
    });
    assert.deepEqual(fill, ["4px 8px", "8px", "1", "none"]);
    await page.keyboard.up("Space");
    const guideClose = page.locator(".sidebar-close");
    await expect(guideClose).toHaveCSS(highlight, transparent);
    assert.equal(
      await breadcrumb.evaluate(
        (el) => getComputedStyle(el, "::before").animationName,
      ),
      "none",
    );
    await guideClose.tap();

    // Tap inside the target but outside the glyph.
    await trigger.tap({ position: { x: 2, y: 22 } });
    const drawer = page.getByRole("dialog", { name: "Site menu" });
    await expect(drawer).toBeVisible();
    const close = drawer.getByRole("button", { name: "Close menu" });
    await expect(close).toHaveCSS(highlight, transparent);
    await expect(
      drawer.getByRole("link", { name: "Devario", exact: true }),
    ).toHaveCSS(highlight, transparent);

    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await expect(close).toHaveCSS("outline-style", "solid");
    await page.emulateMedia({ forcedColors: "active" });
    await expect(brand).not.toHaveCSS(highlight, transparent);
    await expect(close).not.toHaveCSS(highlight, transparent);
    await expect(close).toHaveCSS("outline-style", "solid");
  });

  test("a quick tap beyond the breadcrumb fill opens the guide and fades the fill", async (t) => {
    const page = await touchPage(t);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const breadcrumb = page.locator(".reader-breadcrumbs");
    const { width } = await bounds(breadcrumb);
    await breadcrumb.tap({ position: { x: width - 2, y: 22 } });
    await expect(
      page.locator("#starlight__sidebar:popover-open"),
    ).toBeVisible();

    const fade = await breadcrumb.evaluate((el) => {
      const style = getComputedStyle(el, "::before");
      const animation = el
        .getAnimations({ subtree: true })
        .find((item) => item.animationName === style.animationName);
      if (!animation) return null;
      const frames = animation.effect.getKeyframes();
      return {
        duration: animation.effect.getTiming().duration,
        from: frames[0].opacity,
        to: frames.at(-1).opacity,
      };
    });
    assert.deepEqual(fade, { duration: 180, from: "1", to: "0" });
    await expect
      .poll(() =>
        breadcrumb.evaluate((el) => getComputedStyle(el, "::before").opacity),
      )
      .toBe("0");
  });

  test("guide rows show a temporary rounded fill distinct from the current page", async (t) => {
    const page = await touchPage(t);
    await page.locator(".reader-breadcrumbs").tap();
    const guide = page.locator("#starlight__sidebar");
    const current = guide.locator('a[aria-current="page"]');
    await expect(current).toBeVisible();
    const background = (el) => getComputedStyle(el).backgroundColor;
    const selected = await current.evaluate(background);

    for (const row of [
      guide.locator(".docs-guide-sections a").first(),
      guide.locator('a[href="/pearl/installation/"]'),
      guide.locator("summary").filter({ hasText: "Pearl" }),
      current,
    ]) {
      await row.hover();
      const before = await bounds(row);
      const resting = await row.evaluate(background);
      await page.mouse.down();
      const pressed = await row.evaluate(background);
      assert.notEqual(pressed, resting);
      assert.notEqual(pressed, selected);
      await expect(row).not.toHaveCSS("border-radius", "0px");
      await expect(row).toHaveCSS("text-decoration-line", "none");
      assert.deepEqual(await bounds(row), before);

      // Release off the row so the next check stays in the same guide.
      await page.mouse.move(1, 1);
      await page.mouse.up();
      await expect(row).toHaveCSS("background-color", resting);
    }
  });

  test("guide groups move with the caret and skip closing links on Tab", async (t) => {
    const page = await touchPage(t);
    await page.locator(".reader-breadcrumbs").tap();
    const guide = page.locator("#starlight__sidebar");
    const summary = guide.locator("summary").filter({ hasText: /^Devario$/ });
    const group = summary.locator("..");
    const caret = summary.locator(".caret");
    const duration = () =>
      group.evaluate((el) => {
        const style = getComputedStyle(el, "::details-content");
        return style.transitionDuration.split(",")[0];
      });

    // Reduced motion applies to the list and its arrow.
    assert.equal(await duration(), "0s");
    await expect(caret).toHaveCSS("transition-duration", "0s");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    assert.equal(await duration(), "0.2s");
    await expect(caret).toHaveCSS("transition-duration", "0.2s");
    // Leave room below the heading so collapsing the list won't clamp scrollTop.
    await guide.evaluate((el) => (el.scrollTop = 0));
    const expanded = await bounds(group);
    const heading = await bounds(summary);
    assert.ok(expanded.height > heading.height);

    await summary.press("Enter");
    await page.keyboard.press("Tab");
    await expect(guide.locator("summary:focus")).toHaveText("Starfish");
    await expect
      .poll(async () => (await bounds(group)).height)
      .toBe(heading.height);

    await summary.tap();
    await expect
      .poll(async () => (await bounds(group)).height)
      .toBe(expanded.height);
    assert.deepEqual(await bounds(summary), heading);
  });

  test("the open drawer fits the visual viewport during pinch zoom", async (t) => {
    const page = await touchPage(t);
    await page.getByRole("button", { name: "Open menu", exact: true }).tap();
    const dialog = page.getByRole("dialog", { name: "Site menu" });
    const close = dialog.getByRole("button", { name: "Close menu" });
    const cdp = await page.context().newCDPSession(page);
    for (const scale of [2, 3, 1]) {
      await cdp.send("Emulation.setPageScaleFactor", {
        pageScaleFactor: scale,
      });
      await expect
        .poll(() =>
          dialog.evaluate((el) =>
            Math.abs(el.getBoundingClientRect().width - visualViewport.width),
          ),
        )
        .toBeLessThanOrEqual(1);
      assert.ok(
        await close.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return (
            box.left >= visualViewport.offsetLeft &&
            box.right <= visualViewport.offsetLeft + visualViewport.width + 1
          );
        }),
      );
    }
  });
}

function near(actual, expected) {
  assert.ok(
    Math.abs(actual - expected) <= 1,
    `expected ${expected}, measured ${actual}`,
  );
}

async function bounds(locator) {
  return locator.evaluate((element) =>
    element.getBoundingClientRect().toJSON(),
  );
}

// Windows WebKit skips ordinary links in its default keyboard configuration.
// Still exercise its focus scrolling and :focus-visible painting on each row.
async function moveFocus(page, link, key) {
  if (browserType === webkit && platform === "win32") {
    await link.focus();
  } else {
    await page.keyboard.press(key);
  }
  await expect(link).toBeFocused();
  assert.ok(await link.evaluate((a) => a.matches(":focus-visible")));
}

void test("keyboard users can change both Theme groups and return to the menu", async (t) => {
  const { page, drawer, trigger } = await openDrawer(t, {
    width: 390,
    height: 844,
  });
  const openTheme = drawer.getByRole("button", { name: "Theme", exact: true });
  const close = drawer.getByRole("button", { name: "Close menu" });
  const originalClose = await bounds(close);
  const theme = drawer.getByRole("region", { name: "Theme" });
  const back = theme.getByRole("button", { name: "Back to site menu" });
  const root = page.locator("html");
  await page.keyboard.press("Shift+Tab");
  await expect(openTheme).toBeFocused();
  await openTheme.press("Space");
  await expect(back).toBeFocused();
  assert.deepEqual(await bounds(close), originalClose);
  await page.keyboard.press("Shift+Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(back).toBeFocused();
  await expect(drawer.getByRole("link")).toHaveCount(0);
  await expect(theme.getByRole("heading", { name: "Theme" })).toBeVisible();
  const scheme = theme.getByRole("group", { name: "Scheme" });
  const palette = theme.getByRole("group", { name: "Color palette" });
  await page.keyboard.press("Tab");
  await expect(
    scheme.getByRole("radio", { name: "Use device theme" }),
  ).toBeFocused();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "dark");
  await page.keyboard.press("ArrowDown");
  await expect(scheme.getByRole("radio", { name: "Dark theme" })).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.keyboard.press("Tab");
  await expect(
    palette.getByRole("radio", { name: "Classic (Default)" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(palette.getByRole("radio", { name: "Sea Glass" })).toBeFocused();
  await expect(root).toHaveAttribute("data-palette", "sea-glass");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(back).toBeFocused();
  await back.press("Enter");
  await expect(openTheme).toBeFocused();
  await expect(drawer.getByRole("link")).toHaveText(destinations);
  await openTheme.press("Enter");
  await back.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expect(openTheme).toBeVisible();
  await expect(theme).toBeHidden();
  await openTheme.click();
  await scheme.getByRole("radio", { name: "Light theme" }).focus();
  await page.setViewportSize({ width: 992, height: 844 });
  await expect(drawer).toBeHidden();
  const desktop = page.locator(".docs-footer site-preferences");
  await desktop.locator("summary").click();
  await expect(
    desktop.getByRole("radio", { name: "Light theme" }),
  ).toBeChecked();
  await expect(desktop.getByRole("radio", { name: "Sea Glass" })).toBeChecked();
  await desktop.getByRole("radio", { name: "Dark theme" }).check();
  await page.setViewportSize({ width: 991, height: 844 });
  await expect(desktop).toBeHidden();
  await trigger.press("Enter");
  await openTheme.click();
  await expect(scheme.getByRole("radio", { name: "Dark theme" })).toBeChecked();
  await page.reload();
  await trigger.click();
  await openTheme.click();
  await expect(scheme.getByRole("radio", { name: "Dark theme" })).toBeChecked();
  await expect(palette.getByRole("radio", { name: "Sea Glass" })).toBeChecked();
});

void test("the Theme view reflows and scrolls its choices independently on a short screen", async (t) => {
  const { page, drawer } = await openDrawer(t, { width: 320, height: 256 });
  const theme = drawer.getByRole("button", { name: "Theme", exact: true });
  const close = drawer.getByRole("button", { name: "Close menu" });
  assert.ok((await bounds(theme)).right <= (await bounds(close)).left);
  const readingPosition = await page.evaluate(() => scrollY);
  await theme.click();
  const region = drawer.getByRole("region", { name: "Theme" });
  const back = region.getByRole("button", { name: "Back to site menu" });
  for (const size of [100, 200]) {
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size + "%";
    }, size);
    await back.focus();
    await page.keyboard.press("Tab");
    await expect(
      region
        .getByRole("group", { name: "Scheme" })
        .getByRole("radio", { checked: true }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown");
    const selected = region.getByRole("radio", { checked: true }).last();
    await expect(selected).toBeFocused();
    await expect(selected.locator("..")).toBeInViewport({ ratio: 1 });
    await expect(back).toBeInViewport({ ratio: 1 });
    const box = await bounds(region);
    const scroll = region.locator("site-preferences");
    assert.ok(
      await scroll.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    assert.ok(box.left >= 0 && box.right <= 320);
    assert.equal(await page.evaluate(() => scrollY), readingPosition);
  }
});

void test("drawer covers the masthead and reaches the viewport edges with space above its footer", async (t) => {
  const { page, drawer } = await openDrawer(t, { width: 390, height: 640 });
  const rows = drawer.getByRole("link");
  await expect(rows).toHaveText(destinations);
  await expect(
    drawer.getByRole("list", { name: "Projects" }).getByRole("link"),
  ).toHaveCount(6);
  const project = rows.nth(1);
  const start = await bounds(project);
  const divider = drawer.getByRole("separator");
  const originalRule = await bounds(divider);
  for (const width of [280, 320, 383, 384, 390, 810, 991]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(async () => (await bounds(drawer)).bottom).toBe(844);
    await expect.poll(async () => (await bounds(drawer)).right).toBe(width);
    const box = await bounds(drawer);
    near(box.top, 0);
    const close = await bounds(
      drawer.getByRole("button", { name: "Close menu" }),
    );
    assert.ok(close.left >= box.left && close.top >= box.top);
    assert.ok(
      close.right <= box.right &&
        close.bottom <= (await bounds(rows.first())).top,
    );
    near(close.height, 44);
    near(close.width, 44);
    near(box.right, width);
    near(box.width, width < 384 ? width : 288);
    near((await bounds(rows.last())).bottom, box.bottom - 12);
    near((await bounds(project)).top, start.top);
    const rule = await bounds(divider);
    near(rule.top - originalRule.top, 204);
    near(rule.width, box.width);
    near(rule.left, box.left);
    near(rule.height, 1);
    near((await bounds(rows.last())).top - rule.bottom, 12);
  }

  // A reserved root scrollbar gutter can clip the painted rule even when its bounds are correct.
  const rule = await bounds(divider);
  const strip = await page.screenshot({
    clip: { x: rule.left, y: rule.top - 1, width: rule.width, height: 2 },
  });
  const { data, info } = await sharp(strip)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const stride = info.width * info.channels;
  const firstPixel = data.subarray(stride, stride + info.channels);
  const lastPixel = data.subarray(2 * stride - info.channels);
  assert.deepEqual(lastPixel, firstPixel);
  assert.notDeepEqual(lastPixel, data.subarray(stride - info.channels, stride));
});

void test("the full row remains clickable around inset fills and adjacent focus rings", async (t) => {
  const { page, drawer } = await openDrawer(t, { width: 390, height: 640 });
  const rows = drawer.getByRole("link");
  const devario = rows.nth(1);
  const shelly = rows.nth(2);
  const box = await bounds(devario);
  const fill = (row) =>
    row.evaluate((a) => {
      const style = getComputedStyle(a, "::before");
      return {
        top: parseFloat(style.top),
        bottom: parseFloat(style.bottom),
        height: parseFloat(style.height),
        outline: parseFloat(style.outlineWidth),
        offset: parseFloat(style.outlineOffset),
      };
    });
  await moveFocus(page, rows.first(), "Tab");
  await moveFocus(page, devario, "Tab");
  await devario.hover();
  const painted = await fill(devario);
  near(box.height, 52);
  near(painted.height, 46);
  near(painted.top, 3);
  near(painted.bottom, 3);
  near(painted.outline, 2);
  near(painted.offset, 3);
  const outerTop = box.top + painted.top - painted.outline - painted.offset;
  near(
    outerTop -
      (await bounds(drawer.getByText("Projects", { exact: true }))).bottom,
    6,
  );
  await moveFocus(page, shelly, "Tab");
  assert.ok(await devario.evaluate((a) => a.matches(":hover")));
  const next = await bounds(shelly);
  const ring = await fill(shelly);
  near(next.top - box.bottom, 12);
  near(
    next.top +
      ring.top -
      ring.outline -
      ring.offset -
      (box.bottom - painted.bottom),
    13,
  );
  await shelly.hover();
  await moveFocus(page, devario, "Shift+Tab");
  assert.ok(await shelly.evaluate((a) => a.matches(":hover")));
  assert.deepEqual(await bounds(devario), box);
  for (const y of [box.top + 1, box.bottom - 1]) {
    const x = box.left + box.width / 2;
    await page.mouse.move(x, y);
    assert.ok(await devario.evaluate((a) => a.matches(":hover")));
    assert.ok(
      await devario.evaluate(
        (a, point) => a.contains(document.elementFromPoint(...point)),
        [x, y],
      ),
    );
  }
});

void test("the guide drawer and desktop masthead supply the site drawer's colors and return button", async (t) => {
  const { page, drawer } = await openDrawer(t, { width: 390, height: 844 });
  const guide = page.locator("#starlight__sidebar");
  const background = (element, pseudo) =>
    getComputedStyle(element, pseudo).backgroundColor;
  assert.equal(
    await drawer.evaluate(background),
    await guide.evaluate(background),
  );
  assert.equal(
    await page
      .getByRole("dialog", { name: "Site menu" })
      .evaluate(background, "::backdrop"),
    await page.locator(".page > .sidebar").evaluate(background, "::before"),
  );
  assert.equal(
    await drawer
      .locator('[aria-current="page"]')
      .evaluate(background, "::before"),
    await guide.locator('a[aria-current="page"]').evaluate(background),
  );
  const buttonStyle = (link) => {
    const style = getComputedStyle(link);
    return [
      style.color,
      style.border,
      style.borderRadius,
      style.padding,
      style.fontSize,
      style.fontWeight,
      style.gap,
      link.getBoundingClientRect().height,
      link.querySelector("svg").getBoundingClientRect().width,
    ];
  };
  const mobileButton = drawer.getByRole("link", { name: "Go to Seafoam Labs" });
  const compactStyle = await mobileButton.evaluate(buttonStyle);
  await mobileButton.focus();
  await page.setViewportSize({ width: 1200, height: 844 });
  const desktopButton = page.getByRole("link", { name: "Go to Seafoam Labs" });
  await expect(drawer).toBeHidden();
  await expect(desktopButton).toBeFocused();
  assert.deepEqual(await desktopButton.evaluate(buttonStyle), compactStyle);

  // Cross the breakpoint again with a link whose desktop destination is inside Projects.
  await page.setViewportSize({ width: 991, height: 844 });
  const hamburger = page.getByRole("button", {
    name: "Open menu",
    exact: true,
  });
  await expect(hamburger).toBeFocused();
  await page.keyboard.press("Enter");
  await drawer.getByRole("link", { name: "Devario", exact: true }).focus();
  await page.setViewportSize({ width: 992, height: 844 });
  await expect(drawer).toBeHidden();
  await expect(page.locator(".docs-projects-menu summary")).toBeFocused();
});

void test("the drawer slides from the right as the scrim fades, reversing both on close", async (t) => {
  const browser = await browserType.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 640 } });
  await page.goto(pearl.href);
  const drawer = page.locator(".docs-menu");
  // Record actual CSS transitions before input; the browser may finish before a slow test runner polls it.
  const motions = [];
  await page.exposeFunction("recordDrawerMotion", (motion) =>
    motions.push(motion),
  );
  await drawer.evaluate((element) => {
    element.addEventListener("transitionrun", (event) => {
      if (event.propertyName !== "translate") return;
      const slide = element
        .getAnimations()
        .find((a) => a.transitionProperty === "translate");
      const fade = element
        .closest("dialog")
        .getAnimations({ subtree: true })
        .find((a) => a.transitionProperty === "opacity");
      if (!slide || !fade) return;
      const positions = slide.effect
        .getKeyframes()
        .map((frame) => frame.translate);
      const opacities = fade.effect
        .getKeyframes()
        .map((frame) => Number(frame.opacity));
      window.recordDrawerMotion({
        fromRight: positions[0].startsWith("100%"),
        toRight: positions.at(-1).startsWith("100%"),
        opacities,
      });
    });
  });
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await expect.poll(() => motions.length).toBe(1);
  assert.deepEqual(motions[0], {
    fromRight: true,
    toRight: false,
    opacities: [0, 1],
  });
  await drawer.evaluate((element) =>
    Promise.all(element.getAnimations().map((a) => a.finished)),
  );
  await drawer.getByRole("button", { name: "Close menu" }).click();
  await expect.poll(() => motions.length).toBe(2);
  assert.deepEqual(motions[1], {
    fromRight: false,
    toRight: true,
    opacities: [1, 0],
  });
  await expect(drawer).toBeHidden();
});

test("Enter cannot activate a project link after Escape starts the drawer exit", async (t) => {
  const browser = await browserType.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "no-preference",
  });
  await page.goto(pearl.href);
  const trigger = page.getByRole("button", { name: "Open menu", exact: true });
  const dialog = page.locator("#docs-site-menu");
  const drawer = dialog.locator(".docs-menu");
  const project = drawer.getByRole("link", { name: "Devario", exact: true });
  await trigger.press("Enter");
  await expect(drawer).toBeVisible();
  await drawer.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished)),
  );
  await project.focus();
  await expect(project).toBeFocused();
  await page.keyboard.press("Escape");
  assert.ok(
    await dialog.evaluate((element) => element.open),
    "exercise the animated exit",
  );
  await page.keyboard.press("Enter");
  await expect(dialog).toHaveJSProperty("open", false);
  await expect(page).toHaveURL(pearl.href);
  await expect(trigger).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(
    drawer.getByRole("button", { name: "Theme", exact: true }),
  ).toBeFocused();
  await project.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new URL("/devario/overview/", pearl).href);
});

void test("Theme and navigation crossfade in both directions below the fixed toolbar", async (t) => {
  const { page, drawer, trigger } = await openDrawer(t, {
    width: 390,
    height: 360,
  });
  const navigation = drawer.locator(".docs-menu-links");
  const theme = drawer.locator(".docs-menu-theme");
  const views = drawer.locator(".docs-menu-views");
  const toolbar = drawer.locator(".docs-menu-actions");
  const openTheme = drawer.getByRole("button", { name: "Theme", exact: true });
  const close = drawer.getByRole("button", { name: "Close menu" });
  const back = drawer.getByRole("button", { name: "Back to site menu" });
  const scroll = await navigation.evaluate((el) => {
    el.scrollTop = 120;
    return el.scrollTop;
  });
  assert.ok(scroll > 0);
  const navBox = await bounds(navigation);
  const toolbarBox = await bounds(toolbar);
  near(toolbarBox.left, navBox.left);
  near(toolbarBox.right, navBox.right);
  near(toolbarBox.bottom, navBox.top);
  await expect(toolbar).toHaveCSS("border-block-end-width", "1px");
  const originalClose = await bounds(close);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // At 60ms the incoming and outgoing content are both visible and still moving.
  await views.evaluate((el) => {
    el.addEventListener("transitionrun", (event) => {
      if (
        event.target !== el.firstElementChild ||
        event.propertyName !== "translate"
      )
        return;
      for (const pane of el.children) {
        for (const animation of pane.getAnimations()) {
          animation.pause();
          animation.currentTime = 60;
        }
      }
    });
  });
  const waitForSlide = () =>
    expect
      .poll(() =>
        navigation.evaluate(
          (el) =>
            el
              .getAnimations()
              .find((animation) => animation.transitionProperty === "translate")
              ?.playState,
        ),
      )
      .toBe("paused");
  const inspectSlide = async (incoming, outgoing) => {
    await waitForSlide();
    for (const pane of [incoming, outgoing]) {
      const { transitions, opacity, blur } = await pane.evaluate((el) => {
        const style = getComputedStyle(el);
        const transitions = Object.fromEntries(
          el.getAnimations().map((animation) => {
            const { duration, delay, easing } = animation.effect.getTiming();
            return [animation.transitionProperty, [duration, delay, easing]];
          }),
        );
        return {
          transitions,
          opacity: Number(style.opacity),
          blur: parseFloat(style.filter.slice(5)),
        };
      });
      assert.deepEqual(transitions.translate, [
        250,
        0,
        "cubic-bezier(0.2, 0.1, 0.12, 1.07)",
      ]);
      assert.deepEqual(
        transitions.opacity,
        pane === incoming ? [120, 30, "ease-out"] : [90, 0, "ease-out"],
      );
      assert.deepEqual(
        transitions.filter,
        pane === incoming ? [120, 30, "ease-out"] : [70, 0, "ease-out"],
      );
      assert.ok(opacity > 0 && opacity < 1);
      assert.ok(blur > 0 && blur < 2);
      await expect(pane).toHaveCSS("visibility", "visible");
      await expect(pane).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    }
    const nav = await bounds(navigation);
    const settings = await bounds(theme);
    assert.ok(nav.left < navBox.left && nav.left > navBox.left - 24);
    assert.ok(settings.left > navBox.left && settings.left < navBox.left + 24);
    near(nav.top, toolbarBox.bottom);
    near(settings.top, toolbarBox.bottom);
    await expect(incoming).toHaveCSS("z-index", "1");
    const outgoingReceivesInput = await outgoing.evaluate((el) => {
      el.querySelector("a, button").focus({ preventScroll: true });
      const { left, top, width, height } = el.getBoundingClientRect();
      const hit = document.elementFromPoint(left + width / 2, top + height / 2);
      return el.contains(document.activeElement) || el.contains(hit);
    });
    assert.equal(outgoingReceivesInput, false);
    assert.deepEqual(await bounds(toolbar), toolbarBox);
    assert.deepEqual(await bounds(close), originalClose);
    assert.equal(await navigation.evaluate((el) => el.scrollTop), scroll);
    await views.evaluate((el) => {
      for (const pane of el.children)
        for (const animation of pane.getAnimations()) animation.finish();
    });
  };

  await openTheme.click();
  await inspectSlide(theme, navigation);
  await expect(toolbar).toHaveCSS("border-block-end-width", "1px");
  await expect(theme).toHaveCSS("border-block-start-width", "0px");
  near((await bounds(theme)).left, navBox.left);
  near((await bounds(navigation)).left, navBox.left - 24);
  await expect(drawer.getByRole("link")).toHaveCount(0);
  await back.click();
  await inspectSlide(navigation, theme);
  near((await bounds(theme)).left, navBox.left + 24);
  near((await bounds(navigation)).left, navBox.left);
  await expect(openTheme).toBeFocused();
  await expect(drawer.getByRole("link")).toHaveText(destinations);

  await openTheme.click();
  await waitForSlide();
  await close.click();
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await expect(openTheme).toBeFocused();
  await expect(back).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openTheme.press("Enter");
  assert.equal(
    await views.evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  near((await bounds(theme)).left, navBox.left);
  await back.press("Enter");
  near((await bounds(theme)).left, navBox.left + 24);
});

for (const javaScriptEnabled of [true, false]) {
  void test(`outside clicks and taps only dismiss either drawer ${javaScriptEnabled ? "with" : "without"} JavaScript`, async (t) => {
    const browser = await browserType.launch();
    t.after(() => browser.close());
    for (const hasTouch of [false, true]) {
      const page = await browser.newPage({
        viewport: { width: 946, height: 960 },
        hasTouch,
        javaScriptEnabled,
        reducedMotion: "reduce",
      });
      await page.goto(pearl.href);
      await expect
        .poll(() => page.evaluate(() => document.fonts.status))
        .toBe("loaded");
      const breadcrumb = page.locator(".reader-breadcrumbs");
      const hamburger = page.getByRole("button", {
        name: "Open menu",
        exact: true,
      });
      const guide = page.locator("#starlight__sidebar");
      const site = page.locator(".docs-menu");
      const articleLink = page
        .locator("main")
        .getByRole("link", { name: "Aqueous", exact: true })
        .first();
      const center = async (locator) => {
        const box = await bounds(locator);
        return [box.x + box.width / 2, box.y + box.height / 2];
      };
      const article = await center(articleLink);
      const destination = new URL(await articleLink.getAttribute("href"), pearl)
        .href;
      const shared = [
        await center(page.locator(".wiki-brand")),
        await center(breadcrumb),
        [480, 680],
        article,
      ];
      const headerControls = [
        await center(
          page.locator(".header-search .sf-icon-control:visible").first(),
        ),
        await center(hamburger),
      ];
      const activateAt = ([x, y]) =>
        hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
      for (const [trigger, drawer, points] of [
        [breadcrumb, guide, [...shared, ...headerControls]],
        [hamburger, site, shared],
      ]) {
        for (const point of points) {
          if (hasTouch) await trigger.tap();
          else await trigger.click();
          await expect(drawer).toBeVisible();
          await activateAt(point);
          await expect(guide).toBeHidden();
          await expect(site).toBeHidden();
          await expect(page.locator("site-search")).not.toHaveAttribute(
            "data-open",
            "",
          );
          await expect(page).toHaveURL(pearl.href);
          if (javaScriptEnabled) await expect(trigger).toBeFocused();
        }
      }
      // The same article link responds to a fresh activation after dismissal.
      await activateAt(article);
      await expect(page).toHaveURL(destination);
      await page.close();
    }
  });

  void test(`the site drawer covers a short, partially scrolled viewport ${javaScriptEnabled ? "with" : "without"} JavaScript`, async (t) => {
    const browser = await browserType.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({
      viewport: { width: 600, height: 320 },
      javaScriptEnabled,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    await page.goto(pearl.href);
    await page.evaluate(() => scrollTo(0, 24));
    const trigger = page.getByRole("button", {
      name: "Open menu",
      exact: true,
    });
    const before = await bounds(trigger);
    assert.ok(before.top < 0 && before.bottom > 0);
    const open = () =>
      page.touchscreen.tap(before.x + before.width / 2, before.bottom - 4);
    await open();
    const drawer = page.locator(".docs-menu");
    await expect(drawer).toBeVisible();
    near((await bounds(drawer)).top, 0);
    near((await bounds(drawer)).bottom, 320);
    assert.equal(await page.evaluate(() => scrollY), 24);
    await page.touchscreen.tap(200, 318);
    await expect(drawer).toBeHidden();
    assert.equal(await page.evaluate(() => scrollY), 24);
    const brand = await bounds(page.locator(".wiki-brand"));
    const tapBrand = () =>
      page.touchscreen.tap(
        brand.left + 8,
        Math.max(1, brand.top + brand.height / 2),
      );
    await open();
    await expect(drawer).toBeVisible();
    await tapBrand();
    await expect(drawer).toBeHidden();
    await expect(page).toHaveURL(pearl.href);
    assert.equal(await page.evaluate(() => scrollY), 24);
    await tapBrand();
    await expect(page).toHaveURL(new URL("/welcome/", pearl).href);
  });
}

void test("the guide protects keyboard focus and releases the masthead for Escape or the Search shortcut", async (t) => {
  const browser = await browserType.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 946, height: 720 },
    reducedMotion: "reduce",
  });
  await page.goto(pearl.href);
  const breadcrumb = page.locator(".reader-breadcrumbs");
  const guide = page.locator("#starlight__sidebar");
  const current = guide.locator('a[aria-current="page"]');
  await breadcrumb.press("Enter");
  await expect(current).toBeFocused();
  await page.locator(".wiki-brand").focus();
  await expect(current).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(breadcrumb).toBeFocused();
  await breadcrumb.press("Space");
  await expect(current).toBeFocused();
  await page.keyboard.press("Control+k");
  await expect(guide).toBeHidden();
  await expect(page.locator("site-search input:visible")).toBeFocused();
});

for (const [width, height, textSize] of [
  [390, 360, 100],
  [320, 256, 100],
  [320, 256, 200],
]) {
  void test(`focused links and the footer scroll fully into view at ${width} × ${height} with ${textSize}% text`, async (t) => {
    const viewport = { width, height };
    const { page, drawer, trigger } = await openDrawer(t, viewport);
    if (textSize !== 100)
      await page.addStyleTag({ content: `html { font-size: ${textSize}% }` });
    const rows = drawer.getByRole("link");
    const scrollArea = drawer.locator(".docs-menu-links");
    const box = await bounds(scrollArea);
    const rule = drawer.getByRole("separator");
    near(
      (await bounds(rule)).top - (await bounds(rows.nth(6))).bottom,
      (16 * textSize) / 100,
    );
    assert.ok((await bounds(rule)).top > box.bottom);
    const links = await rows.all();
    const readingPosition = await page.evaluate(() => scrollY);
    for (const [key, order] of [
      ["Tab", links],
      ["Shift+Tab", links.slice(0, -1).reverse()],
    ]) {
      for (const link of order) {
        await moveFocus(page, link, key);
        const focused = await bounds(link);
        const footer = (await link.getAttribute("href")) === "/";
        const ring = footer ? 5 : 2;
        assert.ok(
          focused.top - ring >= box.top && focused.bottom + ring <= box.bottom,
          `${await link.innerText()}: ${focused.top}–${focused.bottom}, ring ${ring}px inside ${box.top}–${box.bottom}`,
        );
        if (footer && textSize === 100)
          assert.ok((await bounds(rule)).top >= box.top);
        assert.equal(await page.evaluate(() => scrollY), readingPosition);
      }
    }
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}
