import { flushSync } from "react-dom";

import { shop } from "./store";

/** The view-transition name shared by a watch card's panel and the detail view's panel. */
export const WATCH_VT = "watch-stage";

type VTDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

/**
 * Opens a watch's detail view. Where the browser supports view transitions, the panel the
 * visitor tapped grows into the detail view's panel; elsewhere it simply opens.
 * `from` is the tapped element: a watch panel ([data-stage]) or anything that contains one.
 */
export function openWatch(id: string, from?: Element | null) {
  const doc = document as VTDocument;
  const el = (from?.matches("[data-stage]") ? from : from?.querySelector("[data-stage]")) ?? from;
  const busy = document.querySelector("[data-watch-detail-stage]"); // a detail view is already open
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!(el instanceof HTMLElement) || !doc.startViewTransition || busy || still) {
    shop.view(id);
    return;
  }
  el.style.viewTransitionName = WATCH_VT;
  document.documentElement.dataset["vt"] = "";
  const vt = doc.startViewTransition(() => {
    el.style.viewTransitionName = "";
    flushSync(() => shop.view(id));
  });
  vt.finished.finally(() => {
    delete document.documentElement.dataset["vt"];
  });
}

/** Shows a watch from anywhere: the pop-up on the home page, its own page elsewhere. */
export function showWatch(id: string) {
  if (window.location.pathname === "/") shop.view(id);
  else window.location.assign(`/watch/${id}`);
}
