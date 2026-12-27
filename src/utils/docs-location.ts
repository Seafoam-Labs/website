import type { StarlightRouteData } from "@astrojs/starlight/route-data";

export function resolveDocsLocation(
  route: StarlightRouteData,
  pathname: string,
) {
  type Entry = StarlightRouteData["sidebar"][number];
  let nearest: Extract<Entry, { type: "link" }> | undefined;
  let ancestors: string[] = [];
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;

  function visit(items: Entry[], groups: string[]) {
    for (const item of items) {
      if (item.type === "group") {
        visit(item.entries, [...groups, item.label]);
      } else if (
        item.isCurrent ||
        (!nearest?.isCurrent &&
          item.href.startsWith("/") &&
          path.startsWith(
            item.href.endsWith("/") ? item.href : `${item.href}/`,
          ) &&
          item.href.length > (nearest?.href.length ?? 0))
      ) {
        nearest = item;
        ancestors = groups;
      }
    }
  }
  visit(route.sidebar, []);
  let label = route.entry.data.title;
  if (nearest?.isCurrent) label = nearest.label;
  else if (nearest) {
    ancestors = [...ancestors, nearest.label];
    // Generated changelog pages share the index H1. The page number and
    // release heading distinguish their actual locations within that index.
    const suffix = path.slice(nearest.href.length).replace(/^\/|\/$/g, "");
    if (/^\d+$/.test(suffix)) label = `Page ${suffix}`;
    else if (suffix.startsWith("version/") && !suffix.includes("..."))
      label = route.headings[0]?.text ?? label;
  }
  return {
    breadcrumbLabels: [...ancestors, label],
    label,
    matchedSidebarEntry: nearest,
  };
}
