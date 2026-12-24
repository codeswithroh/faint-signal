import { useSyncExternalStore } from "react";

export const VIEWS = ["story", "desk", "evidence", "break-in", "kit"] as const;
export type View = (typeof VIEWS)[number];

const PATHS: Record<View, string> = { story: "/", desk: "/desk", evidence: "/evidence", "break-in": "/break-in", kit: "/kit" };
const TITLES: Record<View, string> = { story: "Faint Signal", desk: "The desk · Faint Signal", evidence: "Evidence · Faint Signal", "break-in": "Break in · Faint Signal", kit: "Add a partner · Faint Signal" };
const listeners = new Set<() => void>();

const current = (): View => VIEWS.find((view) => PATHS[view] === location.pathname.replace(/(.)\/$/, "$1")) ?? "story";

const announce = (): void => {
  document.title = TITLES[current()];
  listeners.forEach((listener) => listener());
};

window.addEventListener("popstate", announce);

export const goTo = (view: View): void => {
  if (view === current()) return;
  history.pushState(null, "", PATHS[view]);
  window.scrollTo(0, 0);
  announce();
};

export const pathOf = (view: View): string => PATHS[view];

export const useView = (): View =>
  useSyncExternalStore((listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, current);
