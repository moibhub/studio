/* The router, reached without a hook. A link that used one would render again on every
   address change; these links are drawn once and only ask the router to move when pressed. */
import type { createBrowserRouter } from "react-router";

let router: ReturnType<typeof createBrowserRouter> | null = null;
export const connect = (r: ReturnType<typeof createBrowserRouter>) => {
  router = r;
};

/* Another page, with the blade crossing between the two. */
export const visit = (to: string) => {
  void router?.navigate(to, { viewTransition: true });
};

/* A section of this page: a history entry, so Back returns to where you were. The router
   notes the current position first; the scroll itself is done by motion/scroll.ts. */
export function mark(id: string) {
  if (!router) return;
  const next = id === "main" ? "" : `#${id}`;
  if (router.state.location.hash !== next) void router.navigate({ hash: next }, { preventScrollReset: true });
}

/* Where each history entry was scrolled to. The router files the first page of every visit
   under one shared name, so give each address its own, and start a new visit fresh:
   a link to a section must open at that section, not where the last visit ended. */
export const placeKey = (l: { key: string; pathname: string; hash: string }) =>
  l.key === "default" ? `first:${l.pathname}${l.hash}` : l.key;
export function forgetPlace() {
  const store = "react-router-scroll-positions";
  try {
    const load = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (load?.type !== "navigate" && load?.type !== "reload") return;
    const places = Object.entries(JSON.parse(sessionStorage.getItem(store) ?? "{}"));
    const here = location.pathname + location.hash;
    const entry = load.type === "reload" ? (history.state as { key?: string } | null)?.key : undefined;
    const kept = places.filter(([k]) => k !== entry && !(k.startsWith("first:") && here.endsWith(k.slice(6))));
    sessionStorage.setItem(store, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    /* storage may be blocked; nothing depends on it */
  }
}
