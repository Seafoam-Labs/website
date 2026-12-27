/// <reference types="astro/client" />
/// <reference types="@astrojs/starlight" />

declare module "virtual:starlight/user-config" {
  const Config: import("@astrojs/starlight/types").StarlightConfig;
  export default Config;
}

declare module "virtual:starlight/components/*" {
  const Component: (props: Record<string, unknown>) => unknown;
  export default Component;
}

declare module "virtual:starlight/project-context" {
  const project: Pick<import("astro").AstroConfig, "trailingSlash">;
  export default project;
}

// Starlight emits the browser module with the search index after compilation.
declare module "*/pagefind.js" {
  type Filters = Record<string, Record<string, number>>;
  export interface PagefindResult {
    url: string;
    meta: { title?: string; description?: string; project?: string };
    excerpt: string;
    plain_excerpt: string;
    sub_results: { url: string }[];
  }
  export function init(): Promise<void>;
  export function filters(): Promise<Filters>;
  export function search(
    term: string | null,
    options?: object,
  ): Promise<{
    results: { id: string; data: () => Promise<PagefindResult> }[];
    filters: Filters;
    totalFilters: Filters;
  }>;
}
