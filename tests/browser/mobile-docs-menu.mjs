// Run against pnpm run preview. Supply @playwright/test locally or via NODE_PATH.
// Set DRAWER_URL for another preview and DRAWER_BROWSER for Firefox or WebKit.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { env, platform } from "node:process";
import test from "node:test";
import sharp from "sharp";

const { chromium, firefox, webkit, expect } = createRequire(import.meta.url)(
  "@playwright/test",
);
const browserType = { chromium, firefox, webkit }[
  env.DRAWER_BROWSER ?? "chromium"
];
const pearl = new URL(
  "/pearl/overview/",
  env.DRAWER_URL ?? "http://localhost:4321",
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

async function openDrawer(t, viewport) {
  const browser = await browserType.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport });
  await page.goto(pearl.href);
  await page.evaluate(() => document.fonts.ready);
  const trigger = page.locator("[data-docs-site-menu] > summary");
  await trigger.focus();
  await trigger.press("Enter");
  const drawer = page.locator(".docs-menu");
  await expect(drawer).toBeVisible();
  await expect(trigger).toBeFocused();
  return { page, drawer, trigger };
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

void test("drawer meets the masthead and viewport with space above its footer", async (t) => {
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
    near(box.top, (await bounds(page.locator(".header-content"))).bottom);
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

for (const viewport of [
  { width: 390, height: 360 },
  { width: 320, height: 256 },
]) {
  void test(`focused links and the footer scroll fully into view at ${viewport.width} × ${viewport.height}`, async (t) => {
    const { page, drawer, trigger } = await openDrawer(t, viewport);
    const rows = drawer.getByRole("link");
    const box = await bounds(drawer);
    const rule = drawer.getByRole("separator");
    near((await bounds(rule)).top - (await bounds(rows.nth(6))).bottom, 16);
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
        assert.ok(
          focused.top - 2 >= box.top && focused.bottom + 2 <= box.bottom,
          await link.innerText(),
        );
        if ((await link.getAttribute("href")) === "/")
          assert.ok((await bounds(rule)).top >= box.top);
        assert.equal(await page.evaluate(() => scrollY), readingPosition);
      }
    }
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}
