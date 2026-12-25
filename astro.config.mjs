// @ts-check

import { defineConfig } from "astro/config";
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
          href: "https://fluxer.gg/seafoam-labs",
        },
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/Seafoam-Labs",
        },
      ],
      sidebar: [
        { slug: "welcome" },
        {
          label: "Shelly ALPM",
          items: [
            "shelly-alpm/overview",
            "shelly-alpm/installation",
            {
              label: "Documentation",
              items: [{ autogenerate: { directory: "shelly-alpm/docs" } }],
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
            { autogenerate: { directory: "starfish" } },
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
            { autogenerate: { directory: "aqueous" } },
            {
              label: "Config References",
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
              items: [{ autogenerate: { directory: "pearl/docs" } }],
            },
            {
              label: "Plugins",
              items: [
                "pearl/plugins",
                "pearl/docs/plugins",
                "pearl/plugins/create",
                "pearl/plugins/development",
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
              items: [
                "sched-ext/docs/usage",
                "sched-ext/docs/configuration",
                "sched-ext/docs/troubleshooting",
              ],
            },
            {
              label: "helicoprion",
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
            { autogenerate: { directory: "pori" } },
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
        Sidebar: "./src/components/overrides/Sidebar.astro",
        PageTitle: "./src/components/overrides/PageTitle.astro",
        PageFrame: "./src/components/overrides/PageFrame.astro",
        SocialIcons: "./src/components/overrides/SocialIcons.astro",
        Footer: "./src/components/overrides/Footer.astro",
      },
      plugins: [starlightChangelogs()],
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
