// Run against the production preview. FOOTER_BROWSER selects chromium, firefox or webkit.
import assert from "node:assert/strict";
import { env, platform } from "node:process";
import { after, before, test } from "node:test";
import { AxeBuilder } from "@axe-core/playwright";
import { chromium, firefox, webkit, expect } from "@playwright/test";

const engine = { chromium, firefox, webkit }[env.FOOTER_BROWSER ?? "chromium"];
const baseURL = env.FOOTER_URL ?? "http://127.0.0.1:4321";
const pearl = "/pearl/overview/";
const enlargedText = `
  html { font-size: 200% !important; }
  .docs-footer * { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; }
  .docs-footer p { margin-block-end: 2em !important; }
`;
const links = [
  ["Seafoam Labs Docs", "/welcome/"],
  ["GitHub", "https://github.com/Seafoam-Labs"],
  ["Patreon", "https://www.patreon.com/cw/SeafoamLabs/membership"],
  ["Fluxer", "https://fluxer.gg/vOjrMXcE"],
  ["Devario", "/devario/overview/"],
  ["Shelly ALPM", "/shelly-alpm/overview/"],
  ["Starfish", "/starfish/overview/"],
  ["Aqueous", "/aqueous/overview/"],
  ["Pearl", pearl],
  ["Pori", "/pori/overview/"],
  ["Docs", "/welcome/"],
  ["Blog", "/blog/"],
  ["About", "/about/"],
];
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

async function openPage(t, options = {}, route = pearl) {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
    ...options,
  });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(route);
  if (options.javaScriptEnabled !== false) await settle(page);
  return page;
}

function footer(page) {
  const nav = page.getByRole("navigation", {
    name: "Docs footer",
    exact: true,
  });
  const utilities = nav.locator("+ div");
  return {
    nav,
    utilities,
    trigger: utilities.locator("summary"),
    panel: utilities.locator("[popover]"),
  };
}

async function rect(locator) {
  return locator.evaluate((el) => el.getBoundingClientRect().toJSON());
}

function near(actual, expected, tolerance = 1) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `measured ${actual}, expected ${expected} ± ${tolerance}`,
  );
}

async function layout(page) {
  const { nav } = footer(page);
  const brand = await rect(
    nav.getByRole("link", { name: links[0][0], exact: true }),
  );
  const projects = await rect(nav.getByRole("heading", { name: "Projects" }));
  const explore = await rect(nav.getByRole("heading", { name: "Explore" }));
  if (explore.top > projects.bottom) {
    near(projects.left, explore.left);
    return 1;
  }
  near(projects.top, explore.top);
  assert.ok(explore.left > projects.left);
  if (projects.top > brand.bottom) return 2;
  near(brand.top, projects.top);
  return 3;
}

async function expectLabel(trigger, visible) {
  if (!visible) {
    await expect(trigger).toBeHidden();
    return;
  }
  await expect(trigger).toHaveAccessibleName("Appearance");
  await expect(trigger.getByText("Appearance")).toBeVisible();
  await expect(trigger.locator("svg")).toBeVisible();
  assert.equal(
    await trigger.evaluate((el) => getComputedStyle(el).borderTopStyle),
    "solid",
  );
}

async function checkTarget(locator) {
  await locator.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  const box = await rect(locator);
  assert.ok(
    box.width >= 44 && box.height >= 44,
    `target measures ${box.width} × ${box.height}`,
  );
  await expect
    .poll(() =>
      locator.evaluate((el) => {
        const { left, top, width, height } = el.getBoundingClientRect();
        return [2, width / 2, width - 2].every((x) =>
          el.contains(document.elementFromPoint(left + x, top + height / 2)),
        );
      }),
    )
    .toBe(true);
}

test("reference layouts, typography, both rules, centered glyphs and hit targets", async (t) => {
  const page = await openPage(t);
  const { nav, utilities, trigger } = footer(page);
  const brand = nav.getByRole("link", { name: links[0][0], exact: true });
  const socials = nav.getByRole("list").first();
  for (const [width, columns, glyph] of [
    [240, 1, 16],
    [320, 2, 18],
    [390, 2, 20],
    [768, 3, 28],
    [1440, 3, 32],
  ]) {
    await page.setViewportSize({ width, height: 850 });
    await settle(page);
    assert.equal(await layout(page), columns);
    const navBox = await rect(nav);
    const brandBox = await rect(brand);
    const art = await rect(brand.locator("[aria-hidden]"));
    const text = await brand.evaluate((el) => {
      const range = document.createRange();
      const name = el.querySelector("[translate]");
      range.selectNodeContents(name.firstChild);
      const site = range.getBoundingClientRect();
      range.selectNodeContents(name.querySelector("span"));
      const docs = range.getBoundingClientRect();
      return {
        right: Math.max(site.right, docs.right),
        siteY: site.top,
        docsY: docs.top,
      };
    });
    if (width === 240) assert.ok(text.docsY > text.siteY + 10);
    else near(text.docsY, text.siteY);
    const first = await rect(socials.getByRole("link").first());
    const last = await rect(socials.getByRole("link").last());
    near(first.top, last.top);
    near((first.left + last.right) / 2, (art.left + text.right) / 2, 3);
    if (columns < 3)
      near(
        (brandBox.left + brandBox.right) / 2,
        (navBox.left + navBox.right) / 2,
      );
    for (const icon of await socials.locator("svg").all()) {
      const artwork = await icon.evaluate((svg) => {
        const ink = svg.getBBox();
        const scale =
          svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
        return Math.max(ink.width, ink.height) * scale;
      });
      near(artwork, glyph, width === 1440 ? 3 : 2);
    }
    for (const link of await nav.getByRole("link").all())
      await checkTarget(link);
    await expectLabel(trigger, width >= 992);
    const utility = await rect(utilities);
    const copyright = await rect(utilities.getByRole("paragraph"));
    near(utility.left, navBox.left);
    near(utility.right, navBox.right);
    near(copyright.left, utility.left);
    if (width >= 992) {
      await checkTarget(trigger);
      const button = await rect(trigger);
      near(button.right, utility.right);
      near(
        (copyright.top + copyright.bottom) / 2,
        (button.top + button.bottom) / 2,
      );
    }
    assert.ok(
      (await rect(nav.getByRole("link", { name: "Pori" }))).bottom <
        utility.top,
    );
    await expect(utilities).toHaveCSS("border-top-width", "1px");
    await expect(nav.locator("..")).toHaveCSS("border-top-width", "1px");
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    assert.ok(overflow <= 1, `page overflow at ${width}px: ${overflow}px`);
    t.diagnostic(
      `${engine.name()} ${browser.version()}: ${width}px viewport, ${navBox.width.toFixed(1)}px footer`,
    );
  }
  await expect(brand).toHaveCSS("font-family", /Space Grotesk/);
  await expect(brand).toHaveCSS("font-weight", "600");
  for (const heading of await nav.getByRole("heading", { level: 2 }).all()) {
    await expect(heading).toHaveCSS("font-family", /Space Grotesk/);
    await expect(heading).toHaveCSS("font-weight", "600");
  }
  await expect(nav.getByRole("link", { name: "Blog" })).toHaveCSS(
    "font-family",
    /DM Sans/,
  );
  await expect(utilities.getByRole("paragraph")).toHaveCSS(
    "font-family",
    /DM Sans/,
  );
  assert.ok(
    await page.evaluate(() =>
      ['600 18px "Space Grotesk"', '400 16px "DM Sans"'].every((font) =>
        document.fonts.check(font),
      ),
    ),
  );
});

test("the viewport and the article width select their own boundaries", async (t) => {
  const page = await openPage(t);
  const { nav, trigger, panel } = footer(page);
  const container = nav.locator("..");
  await page.setViewportSize({ width: 240, height: 830 });
  await container.evaluate((el) => (el.style.inlineSize = "193px"));
  await expect(trigger).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const width of [255, 256, 257, 575, 576, 577]) {
    await container.evaluate(
      (el, size) => (el.style.inlineSize = size + "px"),
      width,
    );
    near((await rect(nav)).width, width);
    assert.equal(await layout(page), width < 256 ? 1 : width < 576 ? 2 : 3);
    await expectLabel(trigger, true);
  }
  await container.evaluate((el) => el.style.removeProperty("inline-size"));
  const divider = page.getByRole("separator", { name: "Navigation width" });
  await page.setViewportSize({ width: 1200, height: 850 });
  await divider.press("Home");
  assert.equal(await layout(page), 3);
  await divider.press("End");
  assert.equal(await layout(page), 2);
  await expectLabel(trigger, true);
  await page.evaluate(() =>
    localStorage.removeItem("seafoam-docs-navigation-width"),
  );
  await page.reload();
  await trigger.click();
  const dark = panel.getByRole("radio", { name: "Dark theme" });
  await dark.check();
  await dark.focus();
  for (const width of [991, 992, 993, 1440, 991]) {
    await page.setViewportSize({ width, height: 850 });
    await settle(page);
    await expectLabel(trigger, width >= 992);
    const usable = (await rect(nav)).width;
    assert.equal(await layout(page), usable >= 576 ? 3 : 2);
    if (width < 992) {
      await expect(panel).toBeHidden();
      await expect(
        page.getByRole("button", { name: "Open menu", exact: true }),
      ).toBeFocused();
    } else {
      if (width === 992) {
        await expect(panel).toBeHidden();
        await trigger.press("Enter");
        await expect(panel).toBeVisible();
        await page.keyboard.press("Tab");
      }
      await expect(dark).toBeFocused();
      await expect(dark).toBeChecked();
    }
    t.diagnostic(`${width}px viewport, ${usable.toFixed(1)}px footer`);
  }
});

if (engine === firefox) {
  test("62rem follows a 20px browser default at 1239/1240px", async (t) => {
    const large = await firefox.launch({
      firefoxUserPrefs: { "font.size.variable.x-western": 20 },
    });
    t.after(() => large.close());
    const page = await large.newPage({
      baseURL,
      viewport: { width: 1239, height: 800 },
    });
    await page.goto(pearl);
    await expect(page.locator("html")).toHaveCSS("font-size", "20px");
    await expectLabel(footer(page).trigger, false);
    await page.setViewportSize({ width: 1240, height: 800 });
    await expectLabel(footer(page).trigger, true);
  });
  test("a small browser font retains 44px preference targets", async (t) => {
    const small = await firefox.launch({
      firefoxUserPrefs: { "font.size.variable.x-western": 12 },
    });
    t.after(() => small.close());
    const page = await small.newPage({
      baseURL,
      viewport: { width: 390, height: 844 },
    });
    await page.goto(pearl);
    await expect(page.locator("html")).toHaveCSS("font-size", "12px");
    const menu = page.getByRole("dialog", { name: "Site menu" });
    await page.getByRole("button", { name: "Open menu", exact: true }).click();
    const theme = menu.getByRole("button", { name: "Theme", exact: true });
    await checkTarget(theme);
    await theme.click();
    const panel = menu.getByRole("region", { name: "Theme" });
    for (const label of await panel.locator("label").all()) {
      assert.ok((await rect(label)).height >= 44);
    }
  });

  test("the browser preference to keep focus rings also applies to pointer-selected radios", async (t) => {
    const withRings = await firefox.launch({
      firefoxUserPrefs: {
        "browser.display.always_show_rings_after_key_focus": true,
      },
    });
    t.after(() => withRings.close());
    const page = await withRings.newPage({
      baseURL,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    await page.goto(pearl);
    const { trigger, panel } = footer(page);
    await trigger.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown");
    const dark = panel.getByRole("radio", { name: "Dark theme" });
    await expect(dark).toBeFocused();
    await dark.click();
    await expect(dark.locator("..")).toHaveCSS("outline-width", "2px");
    const light = panel.getByRole("radio", { name: "Light theme" });
    await light.tap();
    await expect(light).toBeChecked();
    assert.ok(await light.evaluate((el) => el.matches(":focus-visible")));
    await expect(light.locator("..")).toHaveCSS("outline-width", "2px");
  });
}

test("Docs links, current page, article metadata and the search index", async (t) => {
  const page = await openPage(t);
  const { nav, utilities } = footer(page);
  await expect(
    page.getByRole("main").getByRole("navigation", { name: "Docs footer" }),
  ).toHaveCount(1);
  await expect(nav.getByRole("link")).toHaveCount(links.length);
  for (const [i, [name, href]] of links.entries()) {
    const link = nav.getByRole("link").nth(i);
    await expect(link).toHaveAccessibleName(name);
    await expect(link).toHaveAttribute("href", href);
    if (href.startsWith("/")) {
      assert.equal((await page.request.get(href)).status(), 200, href);
    } else {
      await expect(link).toHaveAttribute("rel", "me");
      assert.equal(await link.getAttribute("target"), null);
    }
  }
  await expect(
    nav.getByRole("link", { name: "Pearl", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(utilities.getByRole("paragraph")).toHaveText(
    `© ${new Date().getFullYear()} Seafoam Labs`,
  );
  // These are the conditional edit and pagination links from the pre-footer production build.
  const routes = [
    [pearl, ["/pearl/installation/"]],
    [
      "/pearl/docs/audio-power/",
      ["/pearl/docs/connectivity/", "/pearl/docs/notifications-media/"],
    ],
    [
      "/aqueous/showcase/",
      ["/aqueous/desktop-session/", "/aqueous/configuration/"],
    ],
    ["/pearl/changelog/2/", ["/pearl/changelog/", "/pearl/changelog/3/"]],
    ["/welcome/", []],
  ];
  for (const [route, pagination] of routes) {
    await page.goto(route);
    const metadata = page.locator("main footer");
    const destinations = await metadata
      .getByRole("link")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")));
    const expected = [...pagination];
    if (!route.includes("changelog"))
      expected.unshift(
        `https://github.com/Seafoam-Labs/website/edit/main/src/content/docs${route.slice(0, -1)}.mdx`,
      );
    assert.deepEqual(destinations, expected);
    assert.ok(
      await nav.evaluate((el) =>
        Boolean(
          document.querySelector("main footer").compareDocumentPosition(el) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      ),
    );
    if (route !== pearl && route !== "/welcome/")
      await expect(nav.locator("[aria-current]")).toHaveCount(0);
    await expect(nav.locator("h2[id]")).toHaveCount(0);
    await expect(utilities.locator("site-preferences")).toHaveCount(1);
  }
  await expect(nav.locator('a[href="/welcome/"]')).toHaveCount(2);
  await expect(page.locator("#projects")).toHaveCount(1);
  await expect(page.locator(".sl-markdown-content #projects")).toBeVisible();
  await expect(nav.locator("..")).toHaveAttribute("data-pagefind-ignore", "");
  const unrelatedMatches = await page.evaluate(async () => {
    const pagefind = await import("/pagefind/pagefind.js");
    const search = await pagefind.search("Fluxer");
    const entries = await Promise.all(search.results.map((r) => r.data()));
    return entries.filter((entry) =>
      entry.url.includes("/pearl/docs/audio-power/"),
    ).length;
  });
  assert.equal(unrelatedMatches, 0);
});

test("standalone footers, sponsor credits and the printed article", async (t) => {
  const page = await openPage(t);
  for (const path of ["/", "/about/", "/blog/", "/search/"]) {
    await page.goto(path);
    const site = page.getByRole("contentinfo", { name: "Seafoam Labs" });
    await expect(footer(page).nav).toHaveCount(0);
    await expect(
      site.getByRole("heading", { name: "Sponsored by" }),
    ).toBeVisible();
    await expect(
      site.getByRole("heading", { name: "Supported by" }),
    ).toBeVisible();
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await expectLabel(site.locator("summary"), true);
    }
  }
  await page.goto(pearl);
  await footer(page).trigger.click();
  await page.emulateMedia({ media: "print" });
  await expect(footer(page).trigger).toBeHidden();
  await expect(page.getByRole("radio")).toHaveCount(0);
  await expect(page.locator("main h1")).toBeVisible();
});

test("keyboard order, both radio groups, Escape and leaving the disclosure", async (t) => {
  const page = await openPage(t);
  const { nav, trigger, panel } = footer(page);
  const targets = [...(await nav.getByRole("link").all()), trigger];
  const tab = "Tab";
  const reverse = "Shift+Tab";
  // Windows MiniBrowser skips links with both Tab and Alt+Tab in its default configuration.
  const skipsLinks = engine === webkit && platform === "win32";
  await page.locator("main footer a").last().focus();
  for (const target of targets) {
    if (skipsLinks) await target.focus();
    else await page.keyboard.press(tab);
    await expect(target).toBeFocused();
    await expect(target).toHaveCSS("outline-style", "solid");
  }
  assert.equal(new URL(page.url()).pathname, pearl);
  for (const target of targets.slice(0, -1).reverse()) {
    if (skipsLinks) await target.focus();
    else await page.keyboard.press(reverse);
    await expect(target).toBeFocused();
  }
  await nav.getByRole("link", { name: "Docs", exact: true }).press("Enter");
  await expect(page).toHaveURL(new URL("/welcome/", baseURL).href);
  await expect(trigger).toBeVisible();
  await expect(panel.getByRole("radio")).toHaveCount(0);
  await trigger.press("Space");
  await expect(panel).toBeVisible();
  await page.keyboard.press(tab);
  const device = panel.getByRole("radio", { name: "Use device theme" });
  await expect(device).toBeFocused();
  await page.keyboard.press("ArrowDown");
  const dark = panel.getByRole("radio", { name: "Dark theme" });
  await expect(dark).toBeChecked();
  await expect(dark).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(panel).toBeHidden();
  await trigger.press("Enter");
  await expect(panel).toBeVisible();
  await page.keyboard.press(tab);
  await expect(dark).toBeFocused();
  await page.keyboard.press(tab);
  await expect(
    panel.getByRole("radio", { name: "Classic (Default)" }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  const seaGlass = panel.getByRole("radio", { name: "Sea Glass" });
  await expect(seaGlass).toBeChecked();
  await seaGlass.press("Space");
  await expect(seaGlass).toBeFocused();
  await seaGlass.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await trigger.press("Space");
  await expect(panel).toBeHidden();
  await trigger.press("Enter");
  await expect(panel).toBeVisible();
  const about = nav.getByRole("link", { name: "About" });
  if (skipsLinks) await about.focus();
  else await page.keyboard.press(reverse);
  await expect(about).toBeFocused();
  await expect(panel).toBeHidden();
  await trigger.press("Enter");
  await expect(panel).toBeVisible();
  await seaGlass.focus();
  await page.keyboard.press(tab);
  await expect(panel).toBeHidden();
});

test("theme radio rows follow pointer and keyboard focus in the drawer and footer", async (t) => {
  for (const width of [390, 1440]) {
    for (const action of ["click", "tap"]) {
      const page = await openPage(t, {
        viewport: { width, height: 850 },
        hasTouch: action === "tap",
      });
      const { trigger, panel } = footer(page);
      let options = panel;
      let beforeOptions = trigger;
      if (width === 390) {
        const drawer = page.getByRole("dialog", { name: "Site menu" });
        const openMenu = page.getByRole("button", {
          name: "Open menu",
          exact: true,
        });
        await openMenu[action]();
        const themeButton = drawer.getByRole("button", {
          name: "Theme",
          exact: true,
        });
        await themeButton[action]();
        options = drawer.getByRole("region", { name: "Theme" });
        beforeOptions = options.getByRole("button", {
          name: "Back to site menu",
        });
      } else {
        await trigger[action]();
      }
      const light = options.getByRole("radio", { name: "Light theme" });
      const dark = options.getByRole("radio", { name: "Dark theme" });
      const classic = options.getByRole("radio", { name: "Classic (Default)" });
      const seaGlass = options.getByRole("radio", { name: "Sea Glass" });

      await light[action]();
      await expect(light).toBeChecked();
      await expect(light.locator("..")).toHaveCSS("outline-style", "none");
      await beforeOptions.press("Tab");
      await expect(light).toBeFocused();
      await expect(light.locator("..")).toHaveCSS("outline-width", "2px");
      for (const [key, radio] of [
        ["ArrowUp", dark],
        ["Tab", classic],
        ["ArrowRight", seaGlass],
      ]) {
        await page.keyboard.press(key);
        await expect(radio).toBeChecked();
        await expect(radio).toBeFocused();
        await expect(radio.locator("..")).toHaveCSS("outline-width", "2px");
      }
      const changes = await options.evaluateHandle((el) => {
        const values = [];
        el.addEventListener("change", ({ target }) =>
          values.push(target.value),
        );
        return values;
      });
      // Press the actual, already-focused circle. The surrounding label has a different focus path.
      await seaGlass[action]();
      await expect(seaGlass).toBeChecked();
      await expect(seaGlass.locator("..")).toHaveCSS("outline-style", "none");
      assert.deepEqual(await changes.jsonValue(), []);
      // WebKit can leave pointer focus outside native radios; Tab returns to the group.
      if (
        engine === webkit &&
        !(await seaGlass.evaluate((el) => el.matches(":focus")))
      ) {
        await beforeOptions.press("Tab");
        await page.keyboard.press("Tab");
      }
      await expect(seaGlass).toBeFocused();
      await page.keyboard.press("ArrowLeft");
      await expect(classic).toBeFocused();
      await expect(classic.locator("..")).toHaveCSS("outline-width", "2px");
      assert.deepEqual(await changes.jsonValue(), ["classic"]);
      await page.keyboard.press("Shift+Tab");
      await expect(dark).toBeFocused();
      await expect(dark.locator("..")).toHaveCSS("outline-width", "2px");
      await options.getByText("Dark theme", { exact: true })[action]();
      await expect(dark).toBeChecked();
      await expect(dark.locator("..")).toHaveCSS("outline-style", "none");
      await classic[action]();
      await expect(classic).toBeChecked();
      await expect(classic.locator("..")).toHaveCSS("outline-style", "none");
      await expect(options).toBeVisible();
    }
  }
});

test("pointer and touch hit areas preserve native link and disclosure behavior", async (t) => {
  for (const touch of [false, true]) {
    const page = await openPage(t, {
      hasTouch: touch,
      viewport: { width: touch ? 390 : 1440, height: 850 },
    });
    const { nav, trigger, panel } = footer(page);
    // An intercepted destination keeps this test local while exercising real link navigation.
    for (const [name, destination] of links.slice(1, 4)) {
      await page.route(destination, (route) => route.fulfill({ body: name }));
      const link = nav.getByRole("link", { name, exact: true });
      const size = await rect(link);
      for (const x of [size.width / 2, 3]) {
        await link[touch ? "tap" : "click"]({
          position: { x, y: size.height / 2 },
        });
        await expect(page).toHaveURL(destination);
        await page.goBack();
      }
    }
    if (touch) {
      const menu = page.getByRole("dialog", { name: "Site menu" });
      await expect(trigger).toBeHidden();
      await page.getByRole("button", { name: "Open menu", exact: true }).tap();
      await menu
        .getByRole("button", { name: "Theme", exact: true })
        .tap({ position: { x: 5, y: 22 } });
      const theme = menu.getByRole("region", { name: "Theme" });
      await theme.getByText("Dark theme", { exact: true }).tap();
      await page.setViewportSize({ width: 844, height: 390 });
      await expect(
        theme.getByRole("radio", { name: "Dark theme" }),
      ).toBeChecked();
      await theme.getByRole("button", { name: "Back to site menu" }).tap();
      await menu.getByRole("button", { name: "Close menu" }).tap();
    } else {
      await trigger.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await trigger.getByText("Appearance").click();
      await trigger.locator("svg").click();
      await expect(panel).toBeHidden();
      await trigger.locator("svg").click();
      await panel.getByText("Dark theme", { exact: true }).click();
      await expect(
        panel.getByRole("radio", { name: "Dark theme" }),
      ).toBeChecked();
      await expect(panel).toBeVisible();
    }
    const about = nav.getByRole("link", { name: "About" });
    // The brand is outside the open panel; scrolling it into view exercises repositioning.
    const brand = nav.getByRole("link", { name: links[0][0], exact: true });
    await brand.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await settle(page);
    await checkTarget(brand);
    await brand[touch ? "tap" : "click"]();
    await expect(page).toHaveURL(new URL("/welcome/", baseURL).href);
    if (!touch) {
      await about.evaluate((el) => el.scrollIntoView({ block: "center" }));
      const b = await rect(about);
      await page.mouse.move(b.left + 6, b.top + b.height / 2);
      await page.mouse.down();
      await page.mouse.move(b.right + 12, b.top + b.height / 2, { steps: 6 });
      await page.mouse.up();
      assert.equal(new URL(page.url()).pathname, "/welcome/");
      let activation;
      await page.exposeFunction("recordLinkEvent", (event) => {
        activation = event;
      });
      await about.evaluate((el) => {
        for (const type of ["contextmenu", "click"])
          el.addEventListener(
            type,
            (event) => {
              window.recordLinkEvent({
                type,
                modified: event.ctrlKey || event.metaKey,
                canceled: event.defaultPrevented,
              });
            },
            { once: true },
          );
      });
      await about.click({ button: "right" });
      assert.deepEqual(activation, {
        type: "contextmenu",
        modified: false,
        canceled: false,
      });
      await page.keyboard.press("Escape");
      if (engine === firefox) {
        const [popup] = await Promise.all([
          page.waitForEvent("popup"),
          about.click({ modifiers: ["ControlOrMeta"] }),
        ]);
        await expect(popup).toHaveURL(new URL("/about/", baseURL).href);
        await popup.close();
      } else {
        // Headless Chromium and Windows WebKit do not expose a new tab for this gesture.
        await about.click({ modifiers: ["ControlOrMeta"] });
      }
      assert.deepEqual(activation, {
        type: "click",
        modified: true,
        canceled: false,
      });
    }
  }
});

test("palette roles and contrast in resting, hover, focused, pressed and expanded states", async (t) => {
  const page = await openPage(t, { colorScheme: "light" });
  const { nav, trigger, utilities, panel } = footer(page);
  const link = nav.getByRole("link", { name: "Blog" });
  // Resolve light-dark() and color-mix() with the browser's active color scheme.
  async function colors(locator, properties) {
    return locator.evaluate((el, properties) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext("2d");
      const probe = document.createElement("span");
      el.closest(".docs-footer").append(probe);
      const values = {};
      for (const [property, token] of Object.entries(properties)) {
        probe.style.color = `var(${token})`;
        ctx.fillStyle = getComputedStyle(probe).color;
        ctx.fillRect(0, 0, 1, 1);
        const expected = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = getComputedStyle(el)[property];
        ctx.fillRect(0, 0, 1, 1);
        const actual = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
        values[property] = { expected, actual };
      }
      probe.remove();
      return values;
    }, properties);
  }
  function luminance(rgb) {
    const [r, g, b] = rgb.map((channel) => {
      const s = channel / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function ratio(a, b) {
    const values = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (values[1] + 0.05) / (values[0] + 0.05);
  }
  async function checkColors(locator, properties) {
    const result = await colors(locator, properties);
    for (const { actual, expected } of Object.values(result))
      assert.deepEqual(actual, expected);
    return Object.fromEntries(
      Object.entries(result).map(([key, pair]) => [key, pair.actual]),
    );
  }
  for (const palette of ["Classic (Default)", "Sea Glass"])
    for (const theme of ["Light theme", "Dark theme"]) {
      await trigger.press("Enter");
      await panel.getByRole("radio", { name: palette }).check();
      await panel.getByRole("radio", { name: theme }).check();
      await page.keyboard.press("Escape");
      await page.mouse.move(0, 0);
      const paper = await nav.evaluate((el) => {
        for (let ancestor = el; ancestor; ancestor = ancestor.parentElement) {
          const color = getComputedStyle(ancestor).backgroundColor;
          if (color === "rgba(0, 0, 0, 0)" || color === "transparent") continue;
          const ctx = document.createElement("canvas").getContext("2d");
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
          return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
        }
      });
      const ink = await checkColors(link, { color: "--sf-text" });
      const muted = await checkColors(utilities.getByRole("paragraph"), {
        color: "--sf-text-muted",
      });
      await nav.getByRole("link").last().focus();
      await page.keyboard.press("Tab");
      await expect(trigger).toBeFocused();
      const focus = await checkColors(trigger, { outlineColor: "--sf-focus" });
      await checkColors(nav.getByRole("heading").first(), {
        color: "--sf-text-muted",
      });
      await checkColors(
        nav.getByRole("link", { name: "GitHub" }).locator("svg"),
        { color: "--sf-text" },
      );
      await checkColors(utilities, { borderTopColor: "--sf-boundary" });
      await checkColors(nav.locator(".."), { borderTopColor: "--sf-boundary" });
      await link.hover();
      const hover = await checkColors(link, { color: "--sf-nav-link-hover" });
      await expect(link).toHaveCSS("text-decoration-line", "underline");
      await trigger.hover();
      const active = await checkColors(trigger, {
        color: "--sf-on-action",
        backgroundColor: "--sf-action",
      });
      await page.mouse.down();
      const pressed = await checkColors(trigger, {
        color: "--sf-on-action",
        backgroundColor: "--sf-action-pressed",
      });
      await page.mouse.up();
      await expect(panel).toBeVisible();
      await page.mouse.move(0, 0);
      await checkColors(trigger, {
        color: "--sf-on-action",
        backgroundColor: "--sf-action",
      });
      const surface = await checkColors(panel, {
        color: "--sf-text",
        backgroundColor: "--sf-surface",
      });
      const contrasts = [
        ratio(ink.color, paper),
        ratio(muted.color, paper),
        ratio(hover.color, paper),
        ratio(active.color, active.backgroundColor),
        ratio(pressed.color, pressed.backgroundColor),
        ratio(surface.color, surface.backgroundColor),
      ];
      assert.ok(
        Math.min(...contrasts) >= 4.5,
        `${palette} ${theme} text contrast: ${contrasts}`,
      );
      assert.ok(ratio(focus.outlineColor, paper) >= 3);
      t.diagnostic(
        `${palette} ${theme}: minimum text ${Math.min(...contrasts).toFixed(2)}:1, focus ${ratio(focus.outlineColor, paper).toFixed(2)}:1`,
      );
      await page.keyboard.press("Escape");
    }
});

test("system appearance updates live and explicit choices survive reload and navigation", async (t) => {
  const page = await openPage(t, { colorScheme: "light" });
  const { trigger, panel, nav } = footer(page);
  const root = page.locator("html");
  await trigger.press("Enter");
  await expect(
    panel.getByRole("radio", { name: "Use device theme" }),
  ).toBeChecked();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "dark");
  await panel.getByRole("radio", { name: "Light theme" }).check();
  await panel.getByRole("radio", { name: "Sea Glass" }).check();
  await page.emulateMedia({ colorScheme: "light" });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.reload();
  await nav.getByRole("link", { name: "Pori" }).click();
  await expect(page).toHaveURL(new URL("/pori/overview/", baseURL).href);
  await expect(trigger).toBeVisible();
  await trigger.press("Enter");
  await expect(panel.getByRole("radio", { name: "Light theme" })).toBeChecked();
  await expect(panel.getByRole("radio", { name: "Sea Glass" })).toBeChecked();
  await expect(root).toHaveAttribute("data-appearance", "light");
  await expect(root).toHaveAttribute("data-palette", "sea-glass");
  assert.deepEqual(
    await page.evaluate(() =>
      ["seafoam-appearance", "seafoam-palette"].map((key) =>
        localStorage.getItem(key),
      ),
    ),
    ["light", "sea-glass"],
  );
});

test("progressive enhancement, invalid values and a polite storage error", async (t) => {
  const page = await openPage(t, {
    javaScriptEnabled: false,
    colorScheme: "light",
  });
  const { nav, trigger, utilities } = footer(page);
  await expect(nav.getByRole("link")).toHaveCount(links.length);
  await expect(utilities.getByRole("paragraph")).toContainText("Seafoam Labs");
  await expect(trigger).toBeHidden();
  const ink = nav.getByRole("link", { name: "Blog" });
  const light = await ink.evaluate((el) => getComputedStyle(el).color);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(ink).not.toHaveCSS("color", light);
  await nav.getByRole("link", { name: "Pori" }).click();
  await expect(page).toHaveURL(new URL("/pori/overview/", baseURL).href);
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole("dialog", { name: "Site menu" });
  await page
    .getByRole("button", { name: "Open menu", exact: true })
    .press("Enter");
  await expect(menu.getByRole("link", { name: "Home" })).toBeVisible();
  await expect(
    menu.getByRole("button", { name: "Theme", exact: true }),
  ).toHaveCount(0);
  const blocked = await openPage(t);
  await blocked.addInitScript(() => {
    localStorage.setItem("seafoam-palette", "invalid");
    localStorage.setItem("seafoam-appearance", "invalid");
    Storage.prototype.setItem = () => {
      throw new DOMException("Storage blocked", "SecurityError");
    };
  });
  await blocked.reload();
  const root = blocked.locator("html");
  await expect(root).toHaveAttribute("data-appearance", "auto");
  await expect(root).toHaveAttribute("data-palette", "classic");
  const controls = footer(blocked);
  await controls.trigger.press("Enter");
  await controls.panel.getByRole("radio", { name: "Sea Glass" }).check();
  await expect(root).toHaveAttribute("data-palette", "sea-glass");
  const status = controls.utilities.getByRole("status");
  await expect(status).toHaveAttribute("aria-atomic", "true");
  await expect(status).toHaveText(
    "Your choice applies to this page, but your browser could not save it.",
  );
});

// Point this at a separate production build made with enableCustomPalettes disabled.
test(
  "disabling palettes hides the group and preserves the saved choice",
  { skip: !env.FOOTER_NO_PALETTES_URL },
  async (t) => {
    const page = await openPage(t, { baseURL: env.FOOTER_NO_PALETTES_URL });
    await page.evaluate(() =>
      localStorage.setItem("seafoam-palette", "sea-glass"),
    );
    await page.reload();
    const { panel, trigger } = footer(page);
    await trigger.press("Enter");
    await expect(panel.getByRole("group")).toHaveCount(1);
    await expect(panel.getByRole("group", { name: "Theme" })).toBeVisible();
    await expect(panel.getByRole("radio")).toHaveCount(3);
    await page.setViewportSize({ width: 390, height: 844 });
    const menu = page.getByRole("dialog", { name: "Site menu" });
    await page.getByRole("button", { name: "Open menu", exact: true }).click();
    await menu.getByRole("button", { name: "Theme", exact: true }).click();
    const theme = menu.getByRole("region", { name: "Theme" });
    await expect(theme.getByRole("group")).toHaveCount(1);
    await expect(theme.getByRole("group", { name: "Scheme" })).toBeVisible();
    await expect(theme.getByRole("radio")).toHaveCount(3);
    await expect(page.locator("html")).toHaveAttribute(
      "data-palette",
      "classic",
    );
    assert.equal(
      await page.evaluate(() => localStorage.getItem("seafoam-palette")),
      "sea-glass",
    );
  },
);

test("the shared footer panel retains keyboard access, placement and scrolling on compact standalone pages", async (t) => {
  const page = await openPage(t, {}, "/about/");
  const controls = page
    .getByRole("contentinfo", { name: "Seafoam Labs" })
    .locator("site-preferences");
  const trigger = controls.locator("summary");
  const panel = controls.locator("[popover]");
  for (const [width, height] of [
    [240, 640],
    [667, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await settle(page);
    await trigger.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await expect(trigger).toBeInViewport({ ratio: 1 });
    await trigger.press("Enter");
    await expect(panel).toBeVisible();
    await settle(page);
    const p = await rect(panel);
    const button = await rect(trigger);
    assert.ok(
      p.left >= 23 &&
        p.right <= width - 23 &&
        p.top >= 23 &&
        p.bottom <= height - 23,
    );
    near(
      button.top >= p.bottom ? button.top - p.bottom : p.top - button.bottom,
      12,
    );
    await page.keyboard.press("Tab");
    const checked = panel.getByRole("radio", { name: "Use device theme" });
    await expect(checked).toBeFocused();
    for (const label of await panel.locator("label").all()) {
      const target = await rect(label);
      assert.ok(target.width >= 44 && target.height >= 44);
    }
    const last = panel.getByRole("radio", { name: "Sea Glass" });
    await last.scrollIntoViewIfNeeded();
    await last.check();
    await expect(last).toBeInViewport({ ratio: 1 });
    await last.press("Escape");
    await expect(trigger).toBeFocused();
    await checkTarget(trigger);
  }
  await page.addStyleTag({ content: enlargedText });
  for (const width of [320, 240]) {
    await page.setViewportSize({ width, height: 1000 });
    await settle(page);
    await trigger.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    const target = await rect(trigger);
    assert.ok(target.left >= -1 && target.right <= width + 1);
    await trigger.press("Enter");
    await expect(panel).toBeVisible();
    assert.ok(
      await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    const last = panel.getByRole("radio", { name: "Sea Glass" });
    await last.focus();
    await expect(last).toBeInViewport({ ratio: 1 });
    await last.press("Escape");
    await expect(trigger).toBeFocused();
  }
});

test("resizing a long desktop article keeps the open footer panel and focused option within the viewport", async (t) => {
  for (const enlarged of [false, true]) {
    const page = await openPage(
      t,
      { viewport: { width: 1200, height: 1000 } },
      "/pearl/docs/audio-power/",
    );
    if (enlarged) await page.addStyleTag({ content: enlargedText });
    await settle(page);
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    const { trigger, panel } = footer(page);
    await trigger.press("Enter");
    await expect(panel).toBeVisible();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown");
    const selected = panel.getByRole("radio", { name: "Sea Glass" });
    await expect(selected).toBeChecked();
    await expect(selected.locator("..")).toBeInViewport({ ratio: 1 });
    for (const width of [1024, 992, 1200]) {
      // Let the article reflow below the existing scroll position without scrolling to the new footer.
      await page.setViewportSize({ width, height: 1000 });
      await settle(page);
      await expect(selected).toBeFocused();
      await expect(selected.locator("..")).toBeInViewport({ ratio: 1 });
      const geometry = await panel.evaluate((el) => {
        const { top, bottom, left, right } = el.getBoundingClientRect();
        return {
          top,
          bottom,
          left,
          right,
          overflow: el.scrollWidth - el.clientWidth,
        };
      });
      assert.ok(
        geometry.top >= 23 &&
          geometry.bottom <= 977 &&
          geometry.left >= 23 &&
          geometry.right <= width - 23,
        JSON.stringify(geometry),
      );
      assert.ok(geometry.overflow <= 1, JSON.stringify(geometry));
    }
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  }
});

test("WCAG A/AA scans the closed footer and open panel, with forced-color focus and radio indicators", async (t) => {
  const page = await openPage(t);
  const { trigger, panel, nav } = footer(page);
  for (const open of [false, true]) {
    if (open) await trigger.press("Enter");
    const result = await new AxeBuilder({ page })
      .include(".docs-footer")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    assert.deepEqual(
      result.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((n) => n.target),
      })),
      [],
    );
  }
  await page.keyboard.press("Escape");
  await page.emulateMedia({ forcedColors: "active" });
  if (
    await page.evaluate(() => matchMedia("(forced-colors: active)").matches)
  ) {
    const mascot = nav.locator(".mascot");
    await expect(mascot).toHaveCSS("mask-image", /mascot-mono/);
    if (
      await page.evaluate(() => CSS.supports("forced-color-adjust", "none"))
    ) {
      await expect(mascot).toHaveCSS("forced-color-adjust", "none");
    }
    await trigger.press("Enter");
    const checked = panel.getByRole("radio", { checked: true }).first();
    await checked.focus();
    await expect(checked).toHaveCSS("appearance", "auto");
    await expect(checked.locator("..")).toHaveCSS("outline-width", "2px");
  }
});
