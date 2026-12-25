// Both the mobile dialog and Pagefind UI import this module before pagination.
import * as pagefind from "../pagefind.js";
export * from "../pagefind.js";

// The name filter is a lookup for ranking, not a user-facing facet.
export async function filters() {
  const values = await pagefind.filters();
  delete values.searchName;
  return values;
}

/** @param {string} text */
const normalize = (text) => text.trim().replace(/\s+/g, " ").toLowerCase();

/** @type {typeof pagefind.search} */
export const search = async (term, options) => {
  const response = await pagefind.search(term, options);
  const names = response.filters.searchName ?? {};
  delete response.filters.searchName;
  delete response.totalFilters.searchName;
  if (!term || response.results.length < 2) return response;

  const query = normalize(term).replace(/^"(.+)"$/, "$1");
  const exact = Object.keys(names).filter(
    (name) => names[name] && normalize(name) === query,
  );
  if (!exact.length) return response;

  // A filter-only lookup returns IDs without fetching any page fragments.
  const hits = await pagefind.search(null, { filters: { searchName: exact } });
  const preferred = new Set(hits.results.map((hit) => hit.id));
  response.results.sort(
    (a, b) => Number(preferred.has(b.id)) - Number(preferred.has(a.id)),
  );
  return response;
};
