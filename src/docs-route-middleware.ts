import { defineRouteMiddleware } from "@astrojs/starlight/route-data";
import config from "virtual:starlight/user-config";

export const onRequest = defineRouteMiddleware(({ locals }, next) => {
  const { hasSidebar, head, id, siteTitle, toc } = locals.starlightRoute;
  if (!hasSidebar) return next();

  if (id === "welcome" && toc) {
    const projectLabels = new Map([
      ["-shelly-alpm", "Shelly ALPM"],
      ["-starfish", "Starfish"],
      ["-aqueous", "Aqueous"],
      ["-pearl", "Pearl"],
      ["-pori", "Pori"],
    ]);
    const projects = toc.items.find((item) => item.slug === "projects");
    for (const child of projects?.children ?? []) {
      const label = projectLabels.get(child.slug);
      if (label) child.text = label;
    }
  }

  // Changelog titles include their project name before Starlight’s site suffix.
  const siteSuffix = ` ${config.titleDelimiter} ${siteTitle}`;
  for (const tag of head) {
    if (tag.tag === "title" && tag.content?.endsWith(siteSuffix)) {
      tag.content += " Docs";
    }
    if (
      tag.tag === "meta" &&
      tag.attrs?.property === "og:site_name" &&
      tag.attrs.content === siteTitle
    ) {
      tag.attrs.content = `${siteTitle} Docs`;
    }
  }
  return next();
});
