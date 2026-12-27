# Design

Design conventions and implementation details for the website. Project setup
and commands are documented in [README.md](README.md).

## Appearance preferences

The **Appearance** footer menu and the compact Docs drawer's **Theme** view offer
**Use device theme**
(`auto`), **Dark theme**, and **Light theme**. Device theme follows system changes
while the page is open, with light as the fallback.
Without JavaScript, the site uses Classic and the device theme.

The build-time `enableCustomPalettes` flag in
[features.ts](src/config/features.ts) defaults to `true`, exposing **Color palette**
choices for **Classic (Default)** and **Sea Glass**. New visitors use Classic and
the device theme; returning visitors retain their saved choices.
Set the flag to `false` and rebuild and deploy to hide the palette controls and
always use Classic without reading or overwriting saved palette preferences.
Theme selection and device-theme updates are unaffected. Re-enabling the flag
restores the controls and saved palettes. Verify both flag states when changing
this behavior.

Selections are stored under `seafoam-appearance` and `seafoam-palette`.
Unrecognized values fall back to the defaults; legacy `starlight-theme` values
are ignored. If browser storage is unavailable, a changed preference still
applies to the current page and the active control reports that it could not be saved.
The empty status region remains exposed before an update, with polite, atomic
feedback that does not take focus.

[appearance.ts](src/data/appearance.ts) supplies the option labels and allowed
values to both the provider and controls.
[ThemeProvider.astro](src/components/overrides/ThemeProvider.astro) restores
preferences before first paint and owns state updates, persistence, and system
theme changes. [AppearanceSettings.astro](src/components/appearance/AppearanceSettings.astro)
shares the native radio groups between the drawer and the footer. Each form owns
its own groups, so arrow keys stay in the visible view. Both reflect the same
selection when the viewport changes. The footer disclosure uses a native
popover above Starlight's fixed header and isolated content pane. The default Starlight selector remains suppressed.

The root's `data-appearance` stores the choice (`auto`, `light`, or `dark`);
`data-theme` stores only the resolved `light` or `dark` value for Starlight.
`data-palette` selects the palette. CSS sets `color-scheme` from the appearance
choice so palette colors and native controls agree.

## Color palettes

[global.css](src/styles/global.css) imports both
[Classic](src/styles/themes/classic.css) and
[Sea Glass](src/styles/themes/sea-glass.css). Classic defines the fallback roles
on `:root`; Sea Glass overrides them within `:root[data-palette="sea-glass"]`.
Each `light-dark(light, dark)` pair follows the active `color-scheme`.
Typography, spacing, and layout stay outside palette files, and `global.css`
maps shared color roles to Starlight's properties.

Printing resolves the palette's light colors and uses Starlight's print text and
page-background roles. This keeps documentation legible with or without printed
background graphics without changing the saved screen preferences. Printed
Markdown tables wrap within the page width instead of retaining their screen
scrolling region. Code prints in the same readable ink as body text, including
when background graphics are disabled. Starlight continues to own semantic
aside colors.

| Color roles                                                                                                       | Responsibility                                                |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `--sf-canvas`, `--sf-surface`                                                                                     | Page background and shared panels                             |
| `--sf-text`, `--sf-text-muted`                                                                                    | Primary and supporting text                                   |
| `--sf-action`, `--sf-on-action`, `--sf-action-hover`, `--sf-action-pressed`                                       | Action fill, foreground, and interaction states               |
| `--sf-link`, `--sf-link-hover`, `--sf-focus`, `--sf-boundary`                                                     | Links, focus indicators, and control boundaries               |
| `--sf-nav-link-hover`                                                                                             | Header text-link hover color, distinct from the resting text  |
| `--sf-shelly-surface`, `--sf-starfish-surface`, `--sf-aqueous-surface`, `--sf-pearl-surface`, `--sf-pori-surface` | Project-card backgrounds, named independently of their colors |
| `--sf-card-ink`, `--sf-card-border`                                                                               | Project-card text and borders                                 |
| `--sf-card-action-hover`, `--sf-card-action-pressed`, `--sf-on-card-action`                                       | Project-card action states                                    |
| `--sf-hero-seafoam`, `--sf-hero-labs`                                                                             | The two hero-title color roles                                |

New components consume these roles rather than hard-coded theme colors. Keep
link and focus roles distinct even when their values match. Sea Glass assigns
amethyst to Shelly and Pearl, honey to Starfish and Pori, and rose to Aqueous;
Classic uses the canvas with a card border. These choices belong to the palette.
Filled action states derive from each palette's normal fill: hover mixes 90%
of `--sf-action` with 10% black, and press mixes 80% with 20% black, in sRGB.
This darkens the fill while preserving its hue and follows future palette
changes automatically. The label keeps `--sf-on-action` at full opacity;
check its contrast in every state when changing a palette's base colors.

The older product-page gradients still use the legacy Tailwind colors in
`global.css`, so changing the palette does not yet recolor every existing
treatment. The replacement Devario showcase uses the semantic palette roles.

### Adding a palette

Create a file under `src/styles/themes/` defining the same roles within
`:root[data-palette="your-palette"]`, import it in `global.css`, and add its
value and label to `paletteOptions` in `appearance.ts`. The provider and
controls then accept it without separate value lists. Check text, action, focus,
and boundary contrast in both appearances, including hover and pressed states.

## Actions and links

Shared treatments in `global.css` apply to native elements. Use an anchor with
`href` for navigation and a button for an action; set `type="button"` unless it
submits a form. The existing Starlight `LinkButton` variants use these same
treatments, including hero actions on documentation and product pages.

| Classes                          | Treatment                                                           |
| -------------------------------- | ------------------------------------------------------------------- |
| `sf-action sf-action--secondary` | Outlined action on a neutral surface                                |
| `sf-action sf-action--card`      | Outlined action using the project-card color roles                  |
| `sf-icon-control`                | Icon-only link or button with an accessible name                    |
| `sf-link`                        | Underlined contextual link                                          |
| `sf-nav-link`                    | Navigation link, underlined on hover and when `aria-current="page"` |

Normal actions have a minimum height of 3rem and 1.5rem horizontal padding.
Icon controls have a minimum 2.75rem square target; glyphs are 1.25rem with a
0.5rem gap to labels. Keep at least 0.75rem between adjacent controls in the
owning layout.
Labels wrap and controls grow with their content.

Focus adds a separate 2px outline with a 3px offset, preserving the current fill
and space around the control. Card actions use the card ink for focus.
Keep that outline clear of clipping containers. Contextual links retain their
color after a visit; hover thickens the underline. Shared action and icon buttons
transition their background, text, and border colors over 140ms with `ease-out`
when entering and leaving hover. Press feedback uses 75ms. Navigation disclosure
and footer appearance triggers use the same color timing. Focus outlines remain
immediate, and reduced-motion preferences disable these transitions.

Project-card “Learn more” links fill with a shallow wave on hover, rising and
moving sideways over 360ms before resting fully filled. A single SVG mask reveals
both the fill and an `aria-hidden` copy of the label so the text keeps its
contrasting color at the waterline. Leaving hover reverses the transition from
its current position. Reduced motion makes the fill immediate; touch devices,
forced colors, and browsers without CSS masking retain the ordinary action
treatment. Keyboard focus keeps the shared immediate outline. The effect is
local to `ProjectCard.astro` and uses the existing card action colors.

Use native `disabled` only for an unavailable button, with a visible explanation
at the call site. Disabled buttons do not receive hover or pressed treatments.
Navigation links remain usable; do not simulate a disabled link with these styles.
Unclassed links and buttons keep their existing component or framework styling.

## Menu links

[MenuLink.astro](src/components/navigation/MenuLink.astro) renders one complete
anchor row for the Projects and Site menus. It requires `href` and `label` and
accepts an optional `description`, a named Starlight `icon`, `current`, and `rel`.
The caller marks the current link with `aria-current="page"`. Its label is bold
in the Docs masthead menus and underlined in the main-site menus. Icons are decorative beside the
visible label. Links use normal browser navigation without client JavaScript.

Rows with a description use the project treatment: an 18px label, 14px
description, and minimum height of 72px, reducing to 64px from 64rem wide.
Ordinary rows have a 16px label and a minimum height of 52px. These dimensions
are expressed in rem; rows grow with wrapped or enlarged text. The same markup
serves both arrangements.

Hover-capable pointers and active presses highlight the whole row with the
palette's action colors. Touch scrolling uses native link behavior; hover-only
styles do not leave a selected-looking row behind on touch devices. Keyboard
focus uses the shared 2px outline and 3px offset, independently of the fill.
The containing menu must leave room around rows for that outline. Popup
containers own placement, dismissal, and scrolling.

## Navigation disclosures

[NavigationDisclosure.astro](src/components/navigation/NavigationDisclosure.astro)
provides a native `details` / `summary` control. Supply non-interactive trigger
content in the `trigger` slot and the navigation list in the default slot. The
trigger content must include its visible label or an accessible text alternative
for an icon. The browser owns expanded/collapsed semantics and Enter/Space
activation; do not add redundant roles or `aria-expanded` to the summary.
The Site menu and main-site Projects triggers use the palette's action fill and contrasting text on hover,
matching the header's icon controls, with no underline. The same fill marks the
open state on the main site. In compact Docs, the drawer’s X uses the shared
icon control with the text color over the guide tree’s paper. It retains the
hover, press and keyboard focus treatments of the guide tree’s close button.

Use `align="start"` (the default) for Projects and `align="end"` for Site menu.
Mark their containing navigation row with `data-navigation-header`. For floating menus, the popup
starts 12px below that element's measured bottom, including when its controls
wrap. Desktop placement follows the trigger; compact placement follows the capsule
edge. The Header supplies its current arrangement and viewport gutter through
CSS properties, so popup placement also follows text enlargement. Standalone
disclosures fall back to a 64rem breakpoint with 24px desktop or 16px compact
viewport gutters.

The panel uses a 22.5rem width, 1rem padding, 1.5rem corners, and the shared surface
and boundary roles. Its height follows the content. When the full list fits in
the visible viewport, the panel can use the bottom clearance to avoid an
unnecessary scrollbar. Taller lists scroll within the available space.
With JavaScript, a manual popover places it above surrounding
content without a backdrop or layout shift. Without the enhancement, the same
links expand in normal document flow through native `details`.

When fewer than 240px remain below the capsule, the popup uses the viewport's
height with 8px vertical gutters and inner padding. Text and link targets retain
their size. If this covers the focused trigger, focus moves to the first link;
Escape still closes the popup and returns focus to its trigger.

Opening a dropdown preserves trigger focus. The full-height Docs site drawer
focuses Theme first. Tab continues to Close and the navigation links. Escape
closes the menu and returns focus to its trigger. Outside pointer presses and
focus departure dismiss dropdowns without redirecting focus.
The component emits a bubbling `navigation-disclosure-toggle` event with
`detail.open` before placing the popup, so the owning Header can first reveal
its floating capsule. The Header coordinates other disclosures and Search; it
can close a disclosure by setting its native `open` property to `false`. When a
navigation arrangement changes on resize, that owner closes hidden menus and
places any affected focus on a visible control.

## Projects menu

[ProjectsMenu.astro](src/components/navigation/ProjectsMenu.astro) combines the
shared disclosure and menu links. It reads the six project labels, descriptions,
and overview destinations from `navigation.ts` in this order: Devario, Shelly ALPM,
Starfish, Aqueous, Pearl, and Pori. The current overview receives `aria-current="page"` and the menu’s current-label treatment. Matching accepts either trailing-slash form; other pages, including
documentation within a project, do not mark an overview as the current page.

In the desktop Docs masthead, the Projects label links to the Projects section of Welcome at
`/welcome/#projects`. Its separate chevron toggles the six project links.
The desktop label uses the same text-only hover color as Home. Moving over the
label or chevron previews the list with the chevron pointing down. The pointer
can cross the gap to the links. Activating the chevron keeps the list open when
the pointer leaves and turns the chevron up. A second activation closes it.
On opening, the list fades in and settles 10px downward over 250ms using CSS
`ease`. Pinning continues the same entrance. Dismissal is immediate, and readers
who prefer reduced motion see the list in its final position immediately.
In a short window the list scrolls below the still-usable label throughout the
entrance.
Escape closes the list and returns keyboard focus from a project item to the
chevron. Opening and dismissing it by hover leaves the reader’s focus in place.

The main site's Projects label inherits DM Sans 600 from the shared disclosure trigger.
In the main site's header it uses 1.25rem type with a 1.5rem line height.
There its content adds 0.5rem
horizontal padding to the shared trigger, giving 8px vertical
and 16px horizontal padding at the default text size. The label and 32px
chevron form a centered group with a 0.5rem gap. The chevron points down when
closed and up when open, following the native disclosure state. Rows retain the
shared 12px spacing so adjacent hover and focus treatments remain separate.
Panel height follows these rows and their content, with scrolling handled by
the disclosure. The containing header supplies `data-navigation-header` for
placement below its full height.

## Site menu

[SiteMenu.astro](src/components/navigation/SiteMenu.astro) uses the shared disclosure
with end alignment. Home is first and matches the header’s Home link. On the
main site it uses Starlight’s `siteTitleHref`. Docs, Blog and About come from
[navigation.ts](src/data/navigation.ts), followed by links from Starlight’s
`social` configuration. In Docs, Home opens Welcome and the six project
overviews follow as individual rows. Below a full-width divider,
**Go to Seafoam Labs** opens the main homepage. Main-site social rows
retain the configured labels, icons, destinations, normal tab behavior, and
`rel="me"`. Only an exact
internal destination receives `aria-current="page"`, accepting either
trailing-slash form.

Below 62rem, the Docs hamburger opens a drawer from the right edge over the
full height of the visible viewport. It fills the width below 24rem and uses
the smaller of 18rem and 85vi at larger compact widths. Its paper, current
row, hover fill and scrim match the guide tree opened by the breadcrumb.
Both drawers slide over 300ms as the exposed masthead and article dim.
Readers who prefer reduced motion see the change immediately. A Theme button
sits immediately before the X at the top of the drawer. The X stays in place
above a full-width divider in both views. Below it, the navigation moves 24px
left as Theme enters from 24px to the right. Both movements take 250ms with
`cubic-bezier(0.2, 0.1, 0.12, 1.07)`. The outgoing view fades over 90ms and
blurs to 2px over 70ms. After 30ms the incoming view fades in and sharpens
over 120ms. Back and the centered Theme heading appear above the settings.
Back reverses the motion and restores focus to Theme at the same navigation
scroll position. Go to Seafoam Labs belongs to the main menu. With reduced
motion the views switch immediately. The X, Escape and a tap on the scrim
dismiss either view and return focus to the hamburger.

The exposed masthead, breadcrumb and article form one dismissal area for
either drawer. A click or tap anywhere in that area closes the open drawer.
Following an underlying link, opening Search or switching drawers takes a
second activation. Both backdrops support native dismissal without JavaScript.

Home and the six projects have 18px leading icons. The footer centers the
desktop masthead’s outlined **Go to Seafoam Labs** link and its external-link
arrow. The 52px Home and project targets keep
12px between projects. Their fills are inset 3px vertically, with a 2px focus
outline offset 3px from the fill. Spare height sits above the footer divider.
On short screens, the footer scrolls with the links in one column.

The narrow main-site header includes a native Projects disclosure after Home, with the six
project links from `navigation.ts`. Expanding it keeps the links inside the Site
menu's existing scrollable panel. These rows use the ordinary link treatment;
the wider standalone Projects menu retains its descriptions. Both placements
identify the current overview. Escape closes the containing Site menu and
returns focus to its trigger.

The main site’s 20px hamburger and its accessible name, Open menu, become an X and Close menu
when the native disclosure opens. CSS follows the `open` attribute, so both the
icon and name also change without JavaScript. The shared trigger supplies the
44px target, circular open fill, and focus outline.

Rows use the ordinary 52px minimum height with 12px gaps for separate hover and
focus treatments. On the main site, a 1px boundary divider with 12px space above
and below separates the site links from the configured social links.
The main-site panel follows its content height. The Header controls compact
visibility, closes the menu when switching to desktop, and moves any affected
focus to a visible counterpart.

## Social links

[SocialIcons.astro](src/components/overrides/SocialIcons.astro) renders the
configured social links as 20px icons in targets of at least 44px, with 4px gaps.
Each link retains its configured accessible name, destination, and `rel="me"`,
using normal browser navigation. The group can wrap when space is limited.

The links reuse `sf-nav-link` for their neutral text color and shared focus
outline. Hover and press use the link color without adding a filled background.
The icons remain decorative alongside visually hidden labels. The main-site header shows the icons in its full navigation and the labeled rows
in its compact Site menu.

## Header

[Header.astro](src/components/overrides/Header.astro) owns the primary navigation
capsule and coordinates Projects, Site menu, and Search. Opening one
closes the others. At 62rem and above on the main site, Search replaces the middle navigation with the field
and retains the logo or narrow-screen Site menu and the desktop social links. In desktop Docs, the
field stays visible beside the primary navigation. Escape dismisses results and restores focus to
the current search control. Outside dismissal respects the clicked target.

On the main site, the Home, Docs, Blog and About links use `--sf-nav-link-hover` for hover
feedback instead of an underline. All four links use DM Sans 600, with no
underline at rest or on hover. The current page retains `aria-current="page"`,
and keyboard focus keeps the shared outline.
The navigation hover role is separate because Sea Glass's ordinary link hover
color matches the header's resting text in dark mode. Contextual links within
page content retain their underlines.

[Search.astro](src/components/overrides/Search.astro) uses the Pagefind index
generated by Starlight. Below 62rem the magnifier or Control/Command+K opens
[a full-screen search dialog](src/components/search/MobileSearch.astro) over
the current page. Its native input takes focus immediately and stays editable
while the index loads. The magnifier inside the field is decorative. The X
clears the query and keeps focus in the field. Cancel and Escape dismiss search
and return focus to the trigger without moving the reader. The dialog fades
through the page background over 140ms on entry and 105ms on exit.
The magnifier and Cancel respond as soon as a finger lands. Cancel keeps its
rounded fill through the closing fade. Returning focus to the magnifier
preserves the keyboard outline without replaying the tap highlight.

The mobile preview, desktop preview and results page prioritize whole page
titles and project names before pagination. Matching ignores case and extra
spaces. A project name opens its overview, even when the title differs.
Ties and other results retain Pagefind's order. The index stores the names
in a private filter so ranking needs no additional page downloads.

The dialog follows the visible viewport above the software keyboard. Up to
three matching pages appear as full-width links as the reader types. Preview
text uses the page description, clamped to two lines on mobile. Keep it short
and specific enough to distinguish pages with the same title. Pages without
a description use Pagefind's excerpt. The full results page retains matched
sections. The first matches fade in together over 100ms. While the query
changes, existing rows stay visible until the new set is ready. Clearing the
field resets the fade. Reduced motion skips all three animations.

**View all** appears when more than three pages match. It stays directly
below the list when the keyboard closes. If space is tight,
only the list scrolls between the field and the button. The button shows
the total and opens the same page as the keyboard Search key, with the
trimmed query in `?q=`. The status region announces the count or a message
when there are no matches.

At 62rem and above, the header uses Pagefind UI. Its native
popover previews three matching pages with short excerpts and a **View all
results** link. The magnifying-glass button and Enter open the
same full results page, carrying the search term in `?q=`. Empty or whitespace-only
queries keep the header search open and focus its input without navigating. The X
inside the field clears the query and keeps search open, returning focus to the
input. The X is hidden when the field is empty. The preview omits nested section
matches and the provider's Load more button. When the preview cannot fit the available viewport
height, including space lost to a software keyboard, it shows the result count
and full-results link. A long summary can scroll within the available height.
Focus moves to the full-results link if resizing hides a focused preview result.

[The search route](src/pages/search/index.astro) uses the ordinary Starlight
shell and [SearchResults.astro](src/components/search/SearchResults.astro) for results
in the document flow. It includes section matches and loads ten pages at a time;
Pagefind's Load more button exposes additional matches. Queries initialize from
the URL, and edits replace the current query parameter without creating a browser
history entry for every keystroke. The search page is excluded from the index.
Its header search icon and Control/Command+K focus the page's field instead of
opening a second search interface. The field's clear button uses the header's X
icon, retains an accessible label, and returns focus to the field after clearing.

All three presentations share [the Pagefind initializer](src/components/search/pagefind.ts)
and result URL handling. The desktop header and full results page also share
[Pagefind UI styles](src/styles/search.css). The initializer waits for search metadata and WASM before running a query.
Desktop Docs accepts text in its native field while the index loads and transfers the query and caret
to Pagefind, keeping the reader’s current focus. Initial loading failure asks the visitor to reload; the development server
keeps Starlight's production-only search notice. Indexed queries must be checked
against a fresh production build and preview. The search page ships directly,
without a feature flag.

On first open, the inline main-site header shows “Loading search…” in the pill. The editable
field takes its place at the same size and position when Pagefind is ready.
Once initialized, the field fades in over 140ms and out over 105ms.
Navigation returns after the closing animation, while
Escape returns keyboard focus immediately. The closing interface is inert and
its results are dismissed. Reduced-motion preferences skip both animations.

Pagefind 1.5.2 has a retained limitation after initialization: a failed index
chunk download can appear as no results, while failed result-detail downloads
can leave incomplete results. Its default UI does not expose these failures
reliably. The handoff review explicitly accepted retaining the installed
provider and documenting this behavior instead of adding a custom network
adapter. Reloading the page retries these downloads. Recheck this behavior when
Pagefind is deliberately upgraded; do not treat an empty result as proof of a
successful network request in failure tests.

The compact capsule has a 4rem minimum height, 16px outer gutters, and 8px
inner padding, increasing to 12px where space permits. Icon targets stay at least
44px while text can grow. Below a container width of 22.5rem, the Site menu
replaces the logo at the start of the row, followed by Search. Projects moves
into that menu as an expandable group; the standalone Projects trigger is hidden.
Home remains the first link in that menu. Wider compact headers retain the logo and trailing menu.
The two menu placements reuse the same component; only the appropriate instance
is displayed or keyboard-accessible, including without JavaScript. Resizing
closes a hidden menu and transfers affected focus to the visible menu trigger
or desktop link. Focus within Projects moves to the hamburger when narrowing
and to the standalone Projects trigger when widening. The rem breakpoint responds
to enlarged text, and controls can still wrap when that text needs more space.

Outside the documentation, a container width of 64rem reveals the inline page and social links.
The main site's desktop header uses 2rem horizontal padding and centers within a 77.5rem maximum width to
match the homepage content. Its
text links and the search input use 1.25rem text. The logo grows to 2.5rem, and
search and social icons use 1.5rem glyphs in targets of at least 3rem.

The compact site header uses a 4rem minimum capsule with 0.25rem outer spacing
above and below. The Projects
trigger omits its inner vertical padding, retaining its label, caret, and 48px
target at the default text size. A single-row header is 4.5rem tall;
wrapped or enlarged controls can increase its height. The initial CSS
offset matches these dimensions, and the resize observer keeps it synchronized
with the actual frame.

Pages start with an edge-to-edge bar. The main site uses `--sf-surface`. Docs uses the reader’s
paper color at every width, white in light appearance and the palette canvas in dark appearance.
The Docs masthead has a 1px bottom border in `--sf-reader-rule`.
On the main site, the header leaves with the first downward scroll on viewports
taller than `32rem`. It returns after `12px` of upward travel and hides again after `24px`
of downward travel. Opening a page partway down starts with navigation visible.
The main site brings back its inset pill, leaving the gutters visible and tappable until the
pill rejoins the backdrop at the top.

Documentation articles below a viewport width of 62rem use a solid 56px masthead with the existing Search
and site menu. The search dialog covers both the masthead and breadcrumb without
adding a row or shifting the guide.
A full-width breadcrumb below the masthead starts with **Docs** and shows the configured documentation
hierarchy through the current guide. Tapping anywhere on the row opens the
full documentation tree at that guide. The row stays with the masthead while
reading and wraps on narrow screens. At heights up to 32rem both rows travel
with the document. Inside the tree, section links sit directly under the
highlighted current guide. Subsections are indented one level further.
Following a section returns to its heading. Without scripting, the native
Close button reveals the selected heading.
The [mobile documentation reader specification](MOBILE_WIKI_READER_SPEC.md) covers
guide navigation, section links, Back to top, theming and keyboard operation.

At 62rem and above, the Docs masthead shows the same mascot beside the visible **Seafoam Labs Docs**
wordmark on the left. The full brand links to Welcome. It shares the mobile typography, 9px gap
and optical alignment. Its leading edge sits 16px from the viewport edge, or at the left safe-area
inset when that is larger. The full-width, square-edged masthead stays pinned at the top
while the article scrolls in either direction, including in short desktop windows.
The brand stays vertically centered at the left. Home and Projects are centered
as a pair across the full visible header. The Docs header uses the placeholder **Search**. Its editable field and the button-styled
**Go to Seafoam Labs** link with its trailing external-link icon sit together at the outer right. The leading magnifier submits the query.
Its background stays transparent on hover and press, and keyboard focus outlines the button.
The field uses 70% of the available space beside the site link, up to 19.6rem wide. A 0.75rem gap
groups the two controls, with at least 1.5rem between Search and the centered navigation.
Both controls use the navigation’s 1rem type, 0.75rem corner radii
and 0.5rem vertical padding. Their outlines measure about 42px high at the default text size, with at
least 44px of clickable height. The Search magnifier is 1.125rem. An empty field with room
for the shortcut displays two quiet keycaps
at the right, Ctrl and K (⌘ and K on Apple devices). Typing hides the hint and clicking it focuses the field. The button ends at the 16px right gutter or the device’s
right safe-area inset, whichever is larger. Focusing or typing starts the search provider. Escape or
a click elsewhere dismisses the preview and leaves the field and navigation in place. Without
JavaScript, the form sends the query to the full Search page.
On Welcome, Home uses a bold label and `aria-current="page"`. The controls can wrap when text is enlarged.
Navigation labels use 1rem DM Sans,
with 0.5rem between links, a 1.3125rem Projects chevron and targets of at least 44 CSS pixels.
The documentation reader has a permanent guide tree and a right-hand **On this page** on articles
with headings. Both sidebars scroll independently below the masthead. The measured
`--sl-nav-height` keeps focused content and linked sections clear of the header.
The guide tree’s resize target runs flush with the article side of its native scrollbar.
Hovering or dragging reveals a neutral 5px strip for the full height of the pane.
Keyboard focus reveals the strip in the focus color. Left and Right adjust the width,
and Home and End select its limits.
The default rail is 14–16rem and is capped at 24% of the viewport at enlarged text sizes.
The guide tree ranges from the smaller of 12rem or 20% of the viewport to the smaller of
32rem or 36%. Its width preference is local to the browser. Resizing the guide tree gives
space to or takes space from the article while the right-hand index keeps its width.
Without JavaScript, a grid reserves the actual header height and provides an article
scroll area below it. The native Projects disclosure scrolls within the available space.

On the main site, keyboard focus in the header reveals the controls
immediately. Open Search, navigation menus and the mobile outline hold the
header in view. A pointer press holds a moving control in place through release.
After interaction ends, the next hide starts a fresh downward-travel count.
On touchscreens, tapping a menu closed lets the reader scroll the header away
even when the browser leaves focus on the button.
Before revealing, the header checks the bounds of the focused article or sidebar
control, including `8px` for its focus outline. The main site checks its inset pill
and any visible outline row.

Hide and reveal transitions take `150ms`. The initial departure tracks the
page directly. Keyboard focus, explicit opening and reduced motion take effect
immediately. The enhancement resets when leaving its viewport range and on page
restoration.
No hidden state is saved. Print and no-JavaScript layouts retain their existing
behavior. Run `node --test tests/header-scroll.test.ts` for the focused
direction, interaction, geometry, and overlap tests.

For route coverage, exercise the homepage, a standalone page, a project page,
Search, the 404 page, and documentation pages with and without an outline. The
[mobile scroll header specification](MOBILE_SCROLL_HEADER_SPEC.md) covers the
hide-on-scroll behavior on main-site routes.

On the main site's desktop header, Home, Projects, Docs, Blog, and About each have 1rem horizontal padding and
a 1rem gap between controls. The page-links group inherits the header's gap
so it keeps the same spacing as Home and Projects. Projects includes its label
and chevron within that padding. Disclosure padding also uses rem so these
insets stay equal when the root text size changes.
These rem dimensions follow the root text size. The container query follows
root text size so enlarged text keeps the compact arrangement longer. Controls
can wrap without changing their reading order.

The desktop header places a separate Home text link between the logo and
Projects, using the header's ordinary spacing. The logo and Home are independent
links and keyboard stops. In Docs, both open Welcome at `/welcome/`, and Home is
marked current there. The main site keeps Starlight's SiteTitle
component and accessible site name. Its logo and Home link use
Starlight's `siteTitleHref`. Compact layouts keep
the logo in the header and provide Home as the first site-menu entry. The desktop
Home link uses the shared focus outline and the same weight as the other text
links.
On the main site, opening inline Search hides the desktop Home link with the other navigation links,
retaining the logo. Desktop Docs keeps Home and Projects visible while searching. When resizing hides the desktop Home link, focus moves to the
site-menu trigger. When the compact menu disappears, its focused Home entry
transfers focus to the desktop Home link.

The header uses Starlight’s frame. A resize observer supplies its measured height
to `--sl-nav-height` for content and anchor spacing. CSS supplies the initial offsets.
On the main site the header stays in normal flow without JavaScript so its native
disclosures can expand. It also stays in normal flow in short viewports.

The reader’s breadcrumb opens Starlight’s native documentation sidebar. Its
[backdrop button](src/components/overrides/MobileMenuToggle.astro) dismisses the drawer with or without JavaScript.
The Docs hamburger’s **Home** link opens Welcome, and its **Go to Seafoam Labs**
link opens the main homepage.
The documentation reader switches all navigation to its desktop layout at a viewport width of
62rem. Other pages use the site header’s container breakpoints. Opening documentation navigation closes site menus,
and opening a site menu or Search closes the compact documentation sidebar.

When resizing hides a focused navigation control, the Header moves focus to its
visible counterpart, the home link, or the relevant menu control. Opening Search
from inside a menu first establishes its visible trigger as the return target.
Appearance changes do not reset an open menu.

At viewport heights of 32rem or less, the mobile documentation masthead and
breadcrumb scroll with the article. Skip links use a small reading offset there.
Compact documentation navigation fills
the viewport, with a native Close documentation button supplied by
[Sidebar.astro](src/components/overrides/Sidebar.astro). That override retains
Starlight's sidebar content, state persistence, and navigation behavior.

## Homepage components

The homepage retains Starlight's configured hero and original Chel image. Its
scoped layout places the introduction before the mascot on compact screens and
beside it on desktop. Copy and actions stay left aligned; the compact mascot
is centered below them. The title uses solid palette colors, followed by the
approved tagline and one Learn more link to the documentation. Product-page heroes keep
their existing presentation.

The homepage uses one [ProjectCard.astro](src/components/home/ProjectCard.astro) for
the five explicit project descriptions. Palette roles select each surface;
the collection owns its responsive columns. Cards have natural content height
and align actions within desktop rows. Aqueous and Pearl retain their overview
destinations, as confirmed during the handoff. Heading permalinks can wrap with
enlarged text instead of widening the page.

The homepage Devario feature replaces the previous desktop illustration and
feature list. Overview is a text link beside the heading, followed by the
description and the Download ISO and Copy checksum controls. Desktop places
the enlarged fish alongside this content, with View on GitHub in the upper
right. Compact layouts wrap the heading and controls as needed, then place
the fish and GitHub link below the introduction.

The feature title reads DEVARIO in self-hosted Poppins Bold (700) with 0.23em
letter spacing, scoped to this block. The Latin WOFF2 comes from Google Fonts
and its OFL license is stored alongside the font in `src/assets/fonts/`.
The spacing matches the approximately 0.22985em measured from the raster
wordmark and Poppins's glyph metrics.

Hovering the Devario block or focusing one of its controls reveals a left-to-right
sRGB gradient through the title and fish together, using the project buttons'
SVG wave mask and 360ms ease-out transition. Leaving the block reverses the fill.
The solid title uses the inverse of the wave mask, so it disappears wherever
the gradient appears instead of leaving a dark or light fringe beneath its edges.
The sampled visible wordmark endpoints are #5EC4B0 and #0A9CF4; these reproduce the raster
colors rather than claiming the original design file's gradient stops.
This branding treatment is an explicitly requested exception to the project's
gradient-text restriction. Reduced motion makes the fill immediate. Touch,
forced colors, and browsers without the required CSS retain the solid title
and monochrome fish; the decorative duplicate stays hidden from assistive technology.

The fish uses a lossless WebP mask that preserves the dimensions and every alpha
value of the 1253 × 839 [official Devario logo](https://raw.githubusercontent.com/Seafoam-Labs/devario-os/refs/heads/main/iso/late-airootfs/usr/share/devario/fastfetch/devario-logo.png).
The full-color source is kept in `devario-logo.png`. The showcase displays the top
640 rows of the mask so only the fish is visible. CSS supplies black ink in light
mode and white ink in dark mode for both palettes.

Astro encodes the 1774 × 887 dither texture as WebP at quality 85. This luminance
mask keeps the upper fish solid and dissolves the lower portion into fine
stippling. The gradient wave sits inside both masks, preserving the silhouette
and dithering throughout the transition.

The shared site footer uses the approved Seafoam Shore v2 artwork: daylight in
light mode and twilight in dark mode, for both Classic and Sea Glass. Links,
the appearance control, copyright, and separate CDN77 sponsorship and JetBrains
support credits are real content above the illustration. The original shellheart
identifies the brand. Pages with Starlight's documentation sidebar place their
Docs footer inside the article gutters, below the article metadata and pagination.

The Docs footer links the masthead mascot and **Seafoam Labs Docs** namemark to
Welcome. GitHub, Patreon and Fluxer center beneath the combined brand. Projects
and Explore stay expanded. Below 16rem of usable footer width the link groups
stack. From 16rem they share a row beneath the brand, and from 36rem all three
groups share a row. The social glyphs scale with that space, while each link
keeps a target of at least 44 × 44 CSS pixels. The namemark and group headings
use Space Grotesk 600. Links, copyright and preferences use DM Sans.

[SiteFooter.astro](src/components/SiteFooter.astro) owns the shared footer.
The [PageFrame override](src/components/overrides/PageFrame.astro) places it
after the page content, outside the reading column and main landmark, on pages
without a documentation sidebar. Its gutters match the homepage at each breakpoint.

Standalone page content and footer links share `--sf-site-content-width`
(77.5rem) and `--sf-site-gutter` (1rem, 1.5rem from 48rem, and 2rem from 64rem)
from `global.css`. The non-sidebar content panels use those same dimensions,
so page titles and section starts align with the footer. Top-level prose and
ordinary lists retain a 75ch maximum reading measure inside that frame;
structured content such as the About team grid can use its full width.
Documentation keeps its existing content width, padding, and sidebar columns.

The shared footer groups Explore and Community beside the brand. A single
Projects link returns to the homepage's project section; the header menu retains
the individual project links. Sponsor and supporter credits follow the navigation
with 3.5rem of separation, increasing to 4.5rem from 64rem wide. Their grid fits as
many columns as the available width permits, keeping each at least 20rem wide
unless the container is narrower. The current two entries share a row where
space permits; additional entries wrap into new rows. Credit content keeps its
natural height so longer descriptions move the remaining footer content down.
A final utility row places copyright beside a visibly labeled Appearance control,
separated from the credits by one horizontal rule. The navigation and credits
stack on narrow screens, and the utility row wraps without clipping its controls.
The shared footer always labels its Appearance trigger. In Docs, copyright
follows a second divider below the taller link group. At 62rem and above,
the outlined Appearance disclosure sits beside the copyright. Below 62rem the
theme controls live in the hamburger drawer. Crossing this breakpoint closes
the previous view and retains the selected scheme and palette.

The panoramic artwork is used at every viewport width. It scales from 1080px to
its native 2172px width, preserving its aspect ratio. Narrower screens clip the
sides around the shell, starfish, and pearl cluster, whose center is 75% across
the image. The horizontal offset is clamped to the image edges so wider screens
reveal more of the scene without introducing blank space. Clipping is confined
to the decorative artwork; footer links and controls remain outside it.

Beyond 2172px, a CSS transparency mask softens both outer edges into the active
page background. The fade grows with the side gutters up to 12rem. Responsive
WebP exports live in `public/images/shoreline/`; their `sizes` hints describe the
full rendered image width, including the cropped portion. Negative top margins
compensate for the image's transparent upper area. The illustration does not
intercept pointer input and is omitted from print.

The homepage frame lets the illustration span the viewport while its hero,
project content, and footer links share a 77.5rem maximum width. The former
resource cards and standalone Powered by block are removed. Their useful
destinations and credit remain in the footer or documentation; the package repository
is still linked from the documentation introduction. The footer distinguishes CDN77 under
"Sponsored by" from JetBrains under "Supported by" and retains the JetBrains
subscription attribution and trademark notice.

## Release checksum

[devario-release.ts](src/data/devario-release.ts) keeps the ISO URL and its checksum-file URL. No digest
is stored in the repository. [DevarioShowcase.astro](src/components/home/DevarioShowcase.astro)
passes the checksum-file URL to [CopyChecksum.astro](src/components/home/CopyChecksum.astro),
which fetches and parses that file at build time, so each build publishes the
digest the mirror serves. Rebuild the site after publishing a new ISO.
No download size is displayed without verified metadata.

[CopyChecksum.astro](src/components/home/CopyChecksum.astro) copies the digest through
the browser clipboard API and reports success only after the write succeeds.
Its status region exists before the action and does not take focus. There is
no separate checksum-file link in the homepage card. The digest itself becomes
available for manual selection when copying fails, the API is unavailable,
or JavaScript is disabled. The setup documentation retains its checksum-file link.

## Typography and icons

Headings use Space Grotesk 600; body text and controls use DM Sans 400/500/600/700.
The WOFF2 files are self-hosted in [src/assets/fonts/](src/assets/fonts/), with
each family's SIL Open Font License retained alongside the fonts.

The footer's appearance control uses the local
[starfish-and-pearl SVG](src/assets/icons/starfish-pearl.svg) as a 24px alpha
mask. It inherits the control's current color in both themes and palettes,
including hover, focus, and open states. The pearl's curved highlight is a
transparent cutout, so it works on each control background.

## Verification

Run `pnpm run test:theme` to check preference initialization, persistence, and
device-theme updates.

When checking the controls in a browser, select options by clicking the radio,
the label text, and the row padding. All three targets must apply and save the
choice without dismissing the panel, and all use the pointer cursor. Also check
Tab departure and Escape, including after clicking empty panel padding.

### Known issue with Back to top during keyboard scrolling

1. In Chromium or Firefox with animated keyboard scrolling enabled, open
   `/welcome/#common-tasks` at 390 × 700 CSS pixels. Let the page settle and
   hover over the **Back to top** arrow in the bottom-right corner.
2. Press `End` or `Page Down`. Click the arrow about 50 ms after the page starts
   moving, then let scrolling finish.

The expected final `window.scrollY` is `0`. When the bug occurs, the **Welcome**
heading receives focus and the page scrolls down again (`window.scrollY > 0`).
