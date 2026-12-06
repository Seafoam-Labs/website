import { defineRouteMiddleware } from "@astrojs/starlight/route-data";
import config from "virtual:starlight/user-config";

export const onRequest = defineRouteMiddleware(({ locals }, next) => {
  const { hasSidebar, head, siteTitle } = locals.starlightRoute;
  if (!hasSidebar) return next();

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
