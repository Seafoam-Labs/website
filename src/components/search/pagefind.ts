import type { PagefindResult } from "/pagefind/pagefind.js";

interface PagefindSearch {
  triggerSearch: (term: string) => void;
}

interface SearchOptions {
  pageSize: number;
  showSubResults: boolean;
  excerptLength: number;
}

declare global {
  interface Window {
    PagefindUI: new (options: Record<string, unknown>) => PagefindSearch;
  }
}

export async function loadPagefind(bundlePath: string) {
  // Starlight writes these assets with the index; reuse its installed provider.
  const pagefind = (await import(
    /* @vite-ignore */ `${bundlePath}ranked/pagefind.js`
  )) as typeof import("/pagefind/pagefind.js");
  await pagefind.init();
  // init starts the worker; filters waits for its metadata and WASM to be ready.
  await pagefind.filters();
  return pagefind;
}

export function resultUrl(url: string, container: HTMLElement) {
  return container.hasAttribute("data-strip-trailing-slash")
    ? url.replace(/(.)\/(#.*)?$/, "$1$2")
    : url;
}

// Prefer an editor's summary to a fragment of a command or configuration file.
export function resultSummary(page: PagefindResult) {
  const text = page.meta.description ?? page.plain_excerpt;
  return text.replaceAll("`", "").replace(/\s+/g, " ").trim();
}

export async function createPagefindSearch(
  container: HTMLElement,
  options: SearchOptions,
  clearIcon: HTMLTemplateElement,
) {
  const bundlePath = container.dataset.bundlePath ?? "/pagefind/";
  await loadPagefind(bundlePath);
  await import(/* @vite-ignore */ `${bundlePath}pagefind-ui.js`);

  // Both Astro search components serialize these values from Starlight's configuration.
  const config = JSON.parse(container.dataset.config ?? "{}") as Record<
    string,
    unknown
  >;
  const translations = JSON.parse(
    container.dataset.translations ?? "{}",
  ) as Record<string, string>;
  const search = new window.PagefindUI({
    ...config,
    ...options,
    element: container,
    baseUrl: import.meta.env.BASE_URL,
    bundlePath: `${bundlePath}ranked/`,
    showImages: false,
    translations,
    processResult: (result: PagefindResult) => {
      const page = {
        ...result,
        url: resultUrl(result.url, container),
        meta: { ...result.meta },
        sub_results: result.sub_results.map((section) => ({
          ...section,
          url: resultUrl(section.url, container),
        })),
      };
      if (result.meta.description) {
        // Pagefind UI renders this field as HTML. Keep summaries plain text.
        const summary = document.createElement("span");
        summary.textContent = resultSummary(result);
        page.excerpt = summary.innerHTML;
      }
      // Pagefind UI would otherwise repeat these fields as tags below each row.
      delete page.meta.description;
      delete page.meta.project;
      return page;
    },
  });

  const form = container.querySelector("form");
  if (form) {
    form.action = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/search/`;
    form.method = "get";
  }
  const input = container.querySelector("input");
  if (input) input.name = "q";
  const clearButton = container.querySelector<HTMLButtonElement>(
    ".pagefind-ui__search-clear",
  );
  if (clearButton) {
    clearButton.type = "button";
    const clearLabel = document.createElement("span");
    clearLabel.id = `${container.id}-clear-label`;
    clearLabel.hidden = true;
    clearButton.setAttribute("aria-labelledby", clearLabel.id);
    // Retain Pagefind's translated text node and its native clear action.
    clearLabel.append(...clearButton.childNodes);
    clearButton.append(clearLabel, clearIcon.content.cloneNode(true));
  }
  return search;
}
