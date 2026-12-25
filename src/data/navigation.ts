export const docsHomeHref = "/welcome/";
export const docsProjectsHref = `${docsHomeHref}#projects`;

export const sitePages = [
  { label: "Docs", href: docsHomeHref },
  { label: "Blog", href: "/blog/" },
  { label: "About", href: "/about/" },
];

export const projectPages = [
  {
    label: "Devario",
    description: "Linux desktop",
    href: "/devario/overview/",
  },
  {
    label: "Shelly ALPM",
    description: "Visual package manager",
    href: "/shelly-alpm/overview/",
  },
  {
    label: "Starfish",
    description: "Package dependency viewer",
    href: "/starfish/overview/",
  },
  {
    label: "Aqueous",
    description: "Wayland compositor",
    href: "/aqueous/overview/",
  },
  {
    label: "Pearl",
    description: "Desktop shell for Aqueous",
    href: "/pearl/overview/",
  },
  {
    label: "Pori",
    description: "Persistent Linux mounts",
    href: "/pori/overview/",
  },
] as const;
