# Docs footer verification

The compact Appearance screenshots and results below record the earlier design with the theme icon in the Docs footer. Below 62rem, readers now open Theme from the hamburger menu. [Current specification](../../../DOCS_FOOTER_SPEC.md) · [Mobile Docs menu tests](../../../tests/browser/mobile-docs-menu.mjs)

December 7, 2026. The production preview used the Pearl overview for layout measurements. The footer appeared once, inside the main landmark and after Starlight’s article footer, on all 540 generated sidebar pages. The comparison also covered the eight directory index pages outside those routes.

## Responsive layout

The reference-width screenshots use Classic dark. Measurements are CSS pixels at the default 16px browser font. The small-width ranges include desktop Chromium with its scrollbar and Firefox and WebKit with overlay scrollbars. The glyph measurement is the longest visible edge of each SVG path.

| Viewport                                   | Usable footer width | Upper layout               | Appearance | Visible social glyphs |
| ------------------------------------------ | ------------------: | -------------------------- | ---------- | --------------------: |
| [240px](viewport-240-classic-dark.png)     |             193–208 | Brand above stacked groups | Icon       |             15.3–17.1 |
| [320px](viewport-320-classic-dark.png)     |             269–282 | Brand above two columns    | Icon       |             17.0–18.9 |
| [390px](viewport-390-classic-dark.png)     |             329–342 | Brand above two columns    | Icon       |             18.4–20.4 |
| [768px](viewport-768-classic-dark.png)     |                 704 | Three columns              | Icon       |             26.8–29.3 |
| 991px                                      |                 704 | Three columns              | Icon       |             26.8–29.3 |
| 992px / 993px                              |       502.4 / 502.7 | Brand above two columns    | Labeled    |             22.3–24.3 |
| [1440px desktop](desktop-classic-dark.png) |                 808 | Three columns              | Labeled    |             29.1–31.8 |

At 240px, “Seafoam Labs” and “Docs” occupied two lines beside the mascot. Copyright and Appearance shared a row even with 193px of usable space. At 320px the full namemark occupied one line. Social links centered under the rendered mascot and text within 0.1px. Both rules spanned the reading column, with the lower rule below Pori and About. All resting links and the Appearance trigger measured at least 44 × 44px. In shipping Firefox with a 12px default font, the trigger and every radio label also retained the 44px minimum at all four reference widths.

The layout changed at exactly 256px and 576px of footer space. At a fixed 1160px viewport, resizing the guide sidebar changed the footer from 620px and three columns to 394.4px and two columns. The Appearance label stayed visible. Crossing 991/992px in either direction preserved the open panel, focused radio and selection. [Desktop with 768px of footer space](desktop-768px-footer.png) · [Desktop footer detail](desktop-detail-classic-dark.png)

## Production and browser checks

The 549-page production build used Node 26.13.0 and pnpm 12.15.0. ESLint, Prettier, Astro’s type check and all 36 unit tests passed. The independent run of the footer, mobile Docs navigation and article-outline suites passed 30/30 in Playwright Chromium 158.0.8127.18, 32/32 in Firefox 159.0 and 30/30 in WebKit 27.2. Firefox also covered 12px and 20px browser defaults. One earlier WebKit run timed out waiting for an article link in the JavaScript-disabled mobile guide drawer. Two subsequent full WebKit runs passed.

The footer suite resolves `@playwright/test` and `@axe-core/playwright` from the QA installation via `NODE_PATH`. It accepts `FOOTER_URL` and `FOOTER_BROWSER`. Set `FOOTER_NO_PALETTES_URL` to a separate production preview built with custom palettes disabled to exercise that configuration. [Regression suite](../../../tests/browser/docs-footer.mjs)

- The masthead, article metadata and pagination matched the pre-change output on Welcome, Pearl overview, Audio and Power, Aqueous showcase and Pearl changelog page 2. Home, Blog, About and Search retained their masthead, footer links, sponsor credits, shoreline and labeled Appearance control. The shared panel now omits an extra Tab stop when its contents scroll. All internal footer destinations resolved. Welcome retained its original Projects fragment.
- The 93-page Pagefind index retained all article text. The sole index-content change was removal of the old footer’s copyright and preference boilerplate from 87 pages. Footer links and copyright worked with JavaScript disabled. The uninitialized preferences control stayed hidden. The printed article omitted Appearance.
- Both palettes passed in light and dark. Device mode followed system changes while open. Explicit values persisted across reload and navigation. Invalid values fell back to device appearance and Classic. A separate 549-page build with palettes disabled applied Classic, offered only Theme and preserved a previously saved Sea Glass choice. [Classic light](viewport-390-classic-light.png) · [Sea Glass light](viewport-390-sea-glass-light.png) · [Sea Glass dark](viewport-390-sea-glass-dark.png)

## Accessibility and input

Across all three engines, 48 scoped axe-core 4.14.0 scans covered the open and closed footer at 390px and desktop in all four palette and appearance combinations. The scans returned zero violations and zero incomplete checks. The weakest measured text contrast was 5.47:1, the weakest focus indicator was 5.00:1 and the weakest divider was 3.75:1. Browser checks covered hover, press, focus, open and checked states, forced colors, reduced motion and WCAG text spacing. [Keyboard focus](viewport-390-keyboard-focus.png) · [Narrow open panel](viewport-240-open-appearance.png)

- Chromium and Firefox traversed all 13 links and Appearance with native Tab and Shift+Tab. Windows Playwright WebKit skipped anchors in its native tab sequence. Individual link focus, visible outlines, radio navigation and Escape were checked separately there. Escape returned focus to Appearance. Leaving the disclosure for a link or browser chrome closed it.
- With Sea Glass selected on the Audio and Power guide, resizing the viewport from 667px through 320px to 240px kept the open panel, focused radio and its full label visible in all three engines. This also passed at 200% text size with WCAG text spacing. The panel had no horizontal overflow.
- Mouse tests covered centers and padding, label and chevron activation, cancelled drags, context menus and opening a link in a new tab. Trusted touch events activated the intended link or control on the first tap and preserved the outside destination. Chromium also scrolled the article and panel with a swipe and passed emulated pen activation and drag cancellation. Firefox and WebKit accepted touch taps and viewport rotation. Their Windows test ports did not produce native scrolling from the injected swipes. Back to top remained usable.
- On Windows 10 22H2, shipping Firefox 157.0 at native 400% page zoom turned a 1280 × 900 viewport into 320 × 225 CSS pixels. Native 200% text-only zoom retained the viewport dimensions. At 240px with doubled text, the open panel measured 156px for both its scroll width and its client width, and its final radio and focus ring were reachable. With a real 20px default font, Appearance switched at exactly 1240px. [400% page zoom](400-percent-panel.png) · [200% text-only zoom](200-percent-text-only-panel.png)
- NVDA 2026.3.2 object review in shipping Firefox spoke the 13 link names in order, both level-two headings, expanded and collapsed Appearance, the group names and checked radio positions. Native accessible actions activated GitHub and selected Dark and Sea Glass. NVDA read the storage-failure message from the polite, atomic status. The browser accessibility tree exposed the named landmark and semantic lists.

## Pending hands-on checks

Shipping Safari with full keyboard navigation and VoiceOver, physical VoiceOver or TalkBack swipe and double-tap, device rotation, safe-area insets and physical stylus input remain pending. NVDA ran on a private Windows desktop with recorded speech output. Foreground landmark navigation and spontaneous announcement of a blocked-storage message still require a person-operated session.

## Masthead follow-up

At 240 × 550, a stylesheet that doubles the root text size while the browser default stays at 16px makes the existing sticky Docs masthead intercept clicks on Appearance. Chromium also reproduced the obstruction at 260px and 280px wide. Appearance was reachable at 320px wide and at 240px with 150% text. In shipping Firefox, both native 200% text-only zoom and a 32px browser default let the masthead scroll away and Appearance open. Visitor frequency is unknown. The agreed follow-up is to consider using the masthead’s existing measured height to let it scroll away when too little of the article is visible. [Obstructed at 240 × 550](masthead-240x550-doubled-bottom.png) · [Default text at the same size](masthead-240x550-default-bottom.png)
