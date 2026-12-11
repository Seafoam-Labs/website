# Seafoam Labs

Website for Seafoam Labs, built with [Astro](https://github.com/withastro/astro) and
[Starlight](https://github.com/withastro/starlight).

## Requirements

- Node.js 26.x
- pnpm (pinned in `package.json`)

Keep the `packageManager` and `engines.pnpm` pins aligned. The deployment
buildpack passes `--prod=false` when installing dependencies; pnpm 12 releases
affected by [pnpm#14553](https://github.com/pnpm/pnpm/issues/14553) reject that
flag. Validate the buildpack install command before upgrading the pnpm pin.

## Changelog Rate Limits

Changelog pages are fetched from the GitHub API on every dev start, `astro check`, and build, so
the anonymous 60 requests per hour can run out and fail the build with `403 - rate limit
exceeded`. Export a token with `Contents: read` to raise the cap to 5,000 per hour:

```bash
GH_API_TOKEN=$(gh auth token) pnpm run build
```

## Project structure

```text
public/                 Static files served at their public paths
src/
├─ assets/              Images, fonts and icons imported by the site
├─ components/
│  ├─ appearance/       Appearance settings and the shared radio form
│  ├─ docs/             Guide components and the legacy scheduler redirect
│  │  └─ reader/        Breadcrumb, sidebar controls, outline and Back to top
│  ├─ home/             Devario showcase, checksum control and project cards
│  ├─ navigation/       Site menus, links and disclosures
│  ├─ overrides/        Starlight extension points registered in astro.config.mjs
│  ├─ search/           Search results and the Pagefind initializer
│  └─ SiteFooter.astro  Footer for standalone pages
├─ config/              Feature flags
├─ content/             Published guides, blog articles and feed entries
├─ data/                Site navigation, appearance choices, team and release data
├─ layouts/             Layout shared by the Aqueous TOML reference routes
├─ loaders/             Loaders for remote content
├─ pages/               Custom page routes and the RSS endpoint
├─ styles/              Shared controls, search, Docs reader and theme styles
├─ utils/               Shared logic for dates, checksums, scrolling and Docs locations
└─ content.config.ts    Content collections and their schemas
```

Place custom routes in `src/pages/` and images that Astro processes in `src/assets/`.

Starlight looks for `.md` or `.mdx` files in the `src/content/docs/` directory. Each file is exposed as a route based on
its file name.

Custom RSS feed is generated from the Markdown files in `src/content/news/`. Each file is exposed as a route based on
its file name, and the content is used to populate the RSS feed that are defined under `src/pages` for example
`src/pages/shelly-alpm/feeds/news/rss.xml.ts` which corresponds to the URL `/shelly-alpm/feeds/news/rss.xml`.

Astro [custom pages](https://starlight.astro.build/guides/pages/#custom-pages) are placed in the `src/pages/` directory.
Each file is exposed as a route based on its file name.

Images can be added to `src/assets/` and embedded in Markdown with a relative link.

**Styling Note:**  
When styling components, prefer to use the theme variables from
[Starlight's `props.css`](https://github.com/withastro/starlight/blob/main/packages/starlight/style/props.css) instead
of Tailwind CSS classes whenever possible. This helps maintain consistency with the design scheme.

See [DESIGN.md](DESIGN.md) for palettes, typography, and appearance controls.

Keep component styles in a scoped Astro style block. 
The large header stylesheet sits beside [Header.astro](src/components/overrides/Header.astro) and is imported by its scoped block.
The [global stylesheet](src/styles/global.css) is Starlight’s `customCss` entry and imports the palettes and shared controls. 
The page frame imports the Docs reader styles. 
Both search components import the shared search styles.

**Conceptual Note:** There is a separation between "content" (Markdown files in `src/content/`) and "pages" (Astro
components in `src/pages/`). Content is for writing documentation, blog and RSS updates, while pages are for
"standalone" content (e.g. marketing or direct links) and custom routes. This separation helps keep things organized and
makes it easier to manage different types of information.

Static assets, like favicons, can be placed in the `public/` directory.

## Commands

All commands are run from the root of the project, from a terminal:

- `pnpm install` to install dependencies

<!-- Separator -->

- `pnpm run dev` to start the local development server
- `pnpm run format` to format code with Prettier
- `pnpm run lint` to lint code with ESLint
- `pnpm run check` to run Astro's type checking diagnostics
- `pnpm run test:theme` to run appearance preference tests

<!-- Separator -->

- `pnpm run build` to build the production site
- `pnpm run preview` to preview the production build locally

<!-- Separator -->

- `pnpm run astro ...` to run Astro CLI commands, like `astro add` or `astro check`
- `pnpm run astro -- --help` to get help using the Astro CLI

## Useful links

### Formatting

- <https://github.com/withastro/prettier-plugin-astro>
- <https://github.com/tailwindlabs/prettier-plugin-tailwindcss>

### Linting

- <https://github.com/eslint/eslint>
- <https://github.com/typescript-eslint/typescript-eslint>
- <https://github.com/ota-meshi/eslint-plugin-astro>
- <https://docs.astro.build/en/guides/typescript/#type-checking>
