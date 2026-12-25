import { loadPagefind, resultSummary, resultUrl } from "./pagefind";

export function setupMobileSearch(
  dialog: HTMLDialogElement,
  provider: HTMLElement,
  openButton: HTMLButtonElement,
) {
  const form = dialog.querySelector("form");
  const input = dialog.querySelector("input");
  const clear = dialog.querySelector<HTMLButtonElement>(".clear");
  const cancel = dialog.querySelector<HTMLButtonElement>(".cancel");
  const results = dialog.querySelector<HTMLElement>(".results");
  const list = dialog.querySelector("ul");
  const row = dialog.querySelector("template");
  const status = dialog.querySelector<HTMLElement>("[role=status]");
  const all = dialog.querySelector<HTMLAnchorElement>(".view-all");
  const allLabel = all?.querySelector("span");
  if (
    !form ||
    !input ||
    !clear ||
    !cancel ||
    !results ||
    !list ||
    !row ||
    !status ||
    !all ||
    !allLabel
  )
    return;

  // A phone keyboard can shrink the visual viewport without resizing the page.
  const viewport = window.visualViewport;
  const fitViewport = () => {
    if (!viewport) return;
    dialog.style.top = viewport.offsetTop.toString() + "px";
    dialog.style.left = viewport.offsetLeft.toString() + "px";
    dialog.style.width = viewport.width.toString() + "px";
    dialog.style.height = viewport.height.toString() + "px";
  };

  let request = 0;
  let timer: number | undefined;
  let index: ReturnType<typeof loadPagefind> | undefined;
  const getIndex = () =>
    (index ??= loadPagefind(provider.dataset.bundlePath ?? "/pagefind/"));
  const showMessage = (text: string, announceOnly = false) => {
    status.classList.toggle("sr-only", announceOnly);
    status.textContent = text;
  };
  const clearMatches = () => {
    list.replaceChildren();
    all.hidden = true;
    results.scrollTop = 0;
    dialog.removeAttribute("data-matches");
  };
  const showMatches = async (term: string, id: number) => {
    // Avoid flashing a loading message for every keystroke on a warm index.
    const loading = window.setTimeout(() => {
      if (id === request) showMessage("Searching…", list.childElementCount > 0);
    }, 250);
    try {
      const pagefind = await getIndex();
      if (id !== request) return;
      const { results: matches } = await pagefind.search(term);
      if (id !== request) return;
      const pages = await Promise.all(
        matches.slice(0, 3).map((hit) => hit.data()),
      );
      // A slower query must never overwrite a newer query or a cleared field.
      if (id !== request) return;
      const next = document.createDocumentFragment();
      for (const page of pages) {
        const item = document.importNode(row.content, true);
        const link = item.querySelector("a");
        const title = item.querySelector("strong");
        const preview = item.querySelector("small");
        if (!link || !title || !preview) continue;
        link.href = resultUrl(page.url, provider);
        title.textContent = page.meta.title ?? page.url;
        preview.textContent = resultSummary(page);
        next.append(item);
      }
      const count = matches.length;
      // Commit the new rows together. Keep the first reveal active across edits.
      const showAll = count > pages.length;
      if (
        list.contains(document.activeElement) ||
        (!showAll && document.activeElement === all)
      )
        input.focus({ preventScroll: true });
      list.replaceChildren(next);
      results.scrollTop = 0;
      all.hidden = !showAll;
      if (showAll)
        allLabel.textContent = `View all ${count.toString()} results`;
      if (count && !dialog.hasAttribute("data-matches"))
        dialog.setAttribute("data-matches", "");
      showMessage(
        count === 0
          ? "No results found. Try another search."
          : `${count.toString()} ${count === 1 ? "result" : "results"} for ${term}`,
        count > 0,
      );
    } catch {
      if (id !== request) return;
      index = undefined;
      clearMatches();
      showMessage("Search could not load. Reload this page to try again.");
    } finally {
      window.clearTimeout(loading);
    }
  };

  const stopSearch = () => {
    request++;
    window.clearTimeout(timer);
  };
  const update = () => {
    if (import.meta.env.DEV) return;
    stopSearch();
    const id = request;
    const term = input.value.trim();
    if (!term) {
      clearMatches();
      showMessage("");
      return;
    }
    // Keep the previous preview visible while typing, but always submit the current text.
    const url = new URL(form.action);
    url.searchParams.set("q", term);
    all.href = url.href;
    timer = window.setTimeout(() => void showMatches(term, id), 120);
  };
  input.addEventListener("input", (event) => {
    if (!(event instanceof InputEvent && event.isComposing)) update();
  });
  input.addEventListener("compositionend", update);
  clear.addEventListener("click", () => {
    input.value = "";
    update();
    input.focus({ preventScroll: true });
  });
  form.addEventListener("submit", (event) => {
    input.value = input.value.trim();
    if (!input.value) {
      event.preventDefault();
      input.focus({ preventScroll: true });
    }
  });
  const close = () => {
    if (!dialog.open || dialog.inert) return;
    stopSearch();
    // Keep the native backdrop until the fade ends, as in the site menu.
    dialog.focus({ preventScroll: true });
    dialog.inert = true;
    const fade = dialog
      .getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSTransition &&
          animation.transitionProperty === "opacity",
      );
    const finish = () => {
      if (dialog.inert) dialog.close();
    };
    if (fade) void fade.finished.then(finish, finish);
    else finish();
  };
  // Touch browsers can defer :active until release. Only paint on contact,
  // leaving activation and the decision to cancel a gesture to the browser.
  for (const button of [openButton, cancel]) {
    button.addEventListener("pointerdown", (event) => {
      if (event.isPrimary && event.pointerType === "touch")
        button.setAttribute("data-pressed", "");
    });
    const release = (event: PointerEvent) => {
      if (event.isPrimary) button.removeAttribute("data-pressed");
    };
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
  }
  cancel.addEventListener("click", () => {
    // Keep the fill with Cancel as the dialog fades, even on a very quick tap.
    cancel.setAttribute("data-pressed", "");
    close();
  });
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    cancel.removeAttribute("data-pressed");
    viewport?.removeEventListener("resize", fitViewport);
    viewport?.removeEventListener("scroll", fitViewport);
    input.value = "";
    update();
  });

  const open = () => {
    dialog.inert = false;
    fitViewport();
    viewport?.addEventListener("resize", fitViewport);
    viewport?.addEventListener("scroll", fitViewport);
    // Keep the same native input focused throughout index loading, including on iOS.
    dialog.showModal();
    if (import.meta.env.PROD)
      void getIndex().catch(() => {
        index = undefined;
      });
  };
  return { open, close };
}
