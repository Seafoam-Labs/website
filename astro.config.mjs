// @ts-check

import { defineConfig } from "astro/config";
import { readFile } from "node:fs/promises";
import starlight from "@astrojs/starlight";
import tailwindcss from "@tailwindcss/vite";
import starlightChangelogs, {
  makeChangelogsSidebarLinks,
} from "starlight-changelogs";

// https://astro.build/config
export default defineConfig({
  site: import.meta.env.PROD
    ? "https://www.seafoam-labs.org"
    : "http://localhost:4321",
  integrations: [
    starlight({
      title: "Seafoam Labs",
      routeMiddleware: "./src/docs-route-middleware.ts",
      editLink: {
        baseUrl: "https://github.com/Seafoam-Labs/website/edit/main/",
      },
      logo: {
        src: "./src/assets/images/shellheart-small.webp",
        replacesTitle: true,
      },
      favicon: "/favicon.png",
      head: [
        {
          tag: "meta",
          attrs: {
            name: "darkreader-lock",
          },
        },
        {
          tag: "meta",
          attrs: {
            property: "og:image",
            content: "/og-shellheart.webp",
          },
        },
        {
          tag: "meta",
          attrs: {
            property: "twitter:image",
            content: "/og-shellheart.webp",
          },
        },
        {
          tag: "link",
          attrs: {
            rel: "icon",
            href: "/favicon.ico",
            sizes: "48x48",
          },
        },
        {
          tag: "link",
          attrs: {
            rel: "alternate",
            type: "application/rss+xml",
            title: "Seafoam Labs: Shelly news and updates",
            href: "/shelly-alpm/feeds/news/rss.xml",
          },
        },
      ],
      social: [
        {
          icon: "patreon",
          label: "Patreon",
          href: "https://www.patreon.com/cw/SeafoamLabs/membership",
        },
        {
          icon: "fluxer",
          label: "Fluxer",
          href: "https://fluxer.gg/vOjrMXcE",
        },
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/Seafoam-Labs",
        },
      ],
      // Open project groups by default. Nested groups expand along the active guide's path.
      sidebar: [
        { slug: "welcome" },
        {
          label: "Shelly ALPM",
          items: [
            "shelly-alpm/overview",
            "shelly-alpm/installation",
            {
              label: "Documentation",
              collapsed: true,
              items: [
                {
                  autogenerate: {
                    directory: "shelly-alpm/docs",
                    collapsed: true,
                  },
                },
              ],
            },
            ...makeChangelogsSidebarLinks([
              {
                type: "all",
                base: "shelly-alpm/changelog",
                label: "Changelog",
              },
            ]),
          ],
        },
        {
          label: "Devario",
          items: [
            "devario/overview",
            "devario/installation",
            "devario/setup",
            "devario/package-requests",
            "devario/graphics",
            "devario/platform",
            "devario/dracut",
            "devario/readiness",
            {
              label: "For organizations",
              collapsed: true,
              items: ["devario/for-business", "devario/pilot"],
            },
          ],
        },
        {
          label: "Starfish",
          items: [
            { autogenerate: { directory: "starfish", collapsed: true } },
            ...makeChangelogsSidebarLinks([
              {
                type: "all",
                base: "starfish/changelog",
                label: "Changelog",
              },
            ]),
          ],
        },
        {
          label: "Aqueous",
          items: [
            { autogenerate: { directory: "aqueous", collapsed: true } },
            {
              label: "Config References",
              collapsed: true,
              items: [
                {
                  link: "aqueous/docs/toml/wm/",
                  label: "wm.toml",
                },
                {
                  link: "aqueous/docs/toml/outputs/",
                  label: "outputs.toml",
                },
                {
                  link: "aqueous/docs/toml/rules/",
                  label: "rules.toml",
                },
                {
                  link: "aqueous/docs/toml/layout/",
                  label: "layout.toml",
                },
                {
                  link: "aqueous/docs/toml/input/",
                  label: "input.toml",
                },
              ],
            },
            ...makeChangelogsSidebarLinks([
              {
                type: "all",
                base: "aqueous/changelog",
                label: "Changelog",
              },
            ]),
          ],
        },
        {
          label: "Pearl",
          items: [
            "pearl/overview",
            "pearl/installation",
            {
              label: "Documentation",
              collapsed: true,
              items: [
                { autogenerate: { directory: "pearl/docs", collapsed: true } },
              ],
            },
            ...makeChangelogsSidebarLinks([
              {
                type: "all",
                base: "pearl/changelog",
                label: "Changelog",
              },
            ]),
          ],
        },
        {
          label: "sched_ext",
          items: [
            "sched-ext/overview",
            "sched-ext/installation",
            {
              label: "Documentation",
              collapsed: true,
              items: [
                "sched-ext/docs/usage",
                "sched-ext/docs/configuration",
                "sched-ext/docs/troubleshooting",
              ],
            },
            {
              label: "helicoprion",
              collapsed: true,
              items: [
                {
                  slug: "helicoprion/overview",
                  label: "Benchmarking guide",
                },
              ],
            },
          ],
        },

        {
          label: "Pori",
          items: [
            { autogenerate: { directory: "pori", collapsed: true } },
            ...makeChangelogsSidebarLinks([
              {
                type: "all",
                base: "pori/changelog",
                label: "Changelog",
              },
            ]),
          ],
        },
      ],
      expressiveCode: {
        themes: ["catppuccin-macchiato", "catppuccin-latte"],
      },
      customCss: ["./src/styles/global.css"],
      components: {
        ThemeProvider: "./src/components/overrides/ThemeProvider.astro",
        ThemeSelect: "./src/components/overrides/ThemeSelect.astro",
        Header: "./src/components/overrides/Header.astro",
        Search: "./src/components/overrides/Search.astro",
        MobileMenuToggle: "./src/components/overrides/MobileMenuToggle.astro",
        MobileMenuFooter: "@astrojs/starlight/components/LanguageSelect.astro",
        Sidebar: "./src/components/overrides/Sidebar.astro",
        TableOfContents: "./src/components/overrides/TableOfContents.astro",
        MarkdownContent: "./src/components/overrides/MarkdownContent.astro",
        PageTitle: "./src/components/overrides/PageTitle.astro",
        PageFrame: "./src/components/overrides/PageFrame.astro",
        TwoColumnContent: "./src/components/overrides/TwoColumnContent.astro",
        SocialIcons: "./src/components/overrides/SocialIcons.astro",
        Footer: "./src/components/overrides/Footer.astro",
      },
      plugins: [starlightChangelogs()],
    }),
  ],
  vite: {
    plugins: [
      tailwindcss(),
      {
        name: "seafoam-wiki-sidebar-breakpoint",
        enforce: "pre",
        async load(id) {
          // Starlight 0.43 hard-codes this switch in its popover and its inline
          // scroll-state restoration. Keep both native behaviors at the documentation breakpoint.
          if (
            !/\/@astrojs\/starlight\/dist\/components\/(PageFrame|SidebarPersister)\.astro$/.test(
              id.replaceAll("\\", "/"),
            )
          )
            return;
          const source = await readFile(id, "utf8");
          const original = "matchMedia('(min-width: 50em)')";
          if (!source.includes(original))
            this.error(
              `Review the documentation sidebar breakpoint after the Starlight update in ${id}.`,
            );
          return source.replace(original, "matchMedia('(min-width: 62rem)')");
        },
      },
    ],
  },
});
