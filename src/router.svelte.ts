/** ~History router. All paths are relative to import.meta.env.BASE_URL. */
import { tick } from "svelte";

export const BASE = import.meta.env.BASE_URL; // "/" in dev, "/golden/" on the site

export type RouteName = "home" | "works" | "work" | "about" | "lab" | "notfound";
export interface Route {
  name: RouteName;
  path: string; // relative, starts with "/"
  id?: string;
  query: URLSearchParams;
}

export function relPath(pathname: string): string {
  const b = BASE.replace(/\/$/, "");
  let p = pathname.startsWith(b) ? pathname.slice(b.length) : pathname;
  if (!p.startsWith("/")) p = "/" + p;
  if (p.length > 1) p = p.replace(/\/+$/, "");
  p = p.replace(/\/index\.html$/, "") || "/";
  return p;
}

export function parse(pathname: string, search = ""): Route {
  const path = relPath(pathname);
  const query = new URLSearchParams(search);
  if (path === "/") return { name: "home", path, query };
  if (path === "/works") return { name: "works", path, query };
  if (path === "/about") return { name: "about", path, query };
  if (path === "/lab") return { name: "lab", path, query };
  const m = path.match(/^\/w\/([a-z0-9-]+)$/);
  if (m) return { name: "work", path, id: m[1], query };
  return { name: "notfound", path, query };
}

/** Build an href inside the app: href("/works") → "/golden/works". */
export function href(p: string): string {
  return BASE + p.replace(/^\//, "");
}

type Transition = (swap: () => Promise<void>, to: Route, from: Route) => Promise<void>;
let transition: Transition | null = null;
export function setTransition(t: Transition | null) {
  transition = t;
}

class Router {
  current = $state<Route>(
    typeof location !== "undefined" ? parse(location.pathname, location.search) : parse("/"),
  );
  /** increments on every real navigation (not on replaceQuery) */
  nav = $state(0);
  busy = false;

  constructor() {
    if (typeof window === "undefined") return;
    addEventListener("popstate", () => {
      this.current = parse(location.pathname, location.search);
      this.nav++;
    });
    document.addEventListener("click", (e) => this.onClick(e));
  }

  private onClick(e: MouseEvent) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.("a");
    if (!a || a.target === "_blank" || a.hasAttribute("download") || a.dataset.external !== undefined) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith(BASE.replace(/\/$/, "") || "/")) return;
    if (url.hash && url.pathname === location.pathname) return;
    e.preventDefault();
    this.go(url.pathname + url.search);
  }

  async go(to: string, opts: { replace?: boolean } = {}) {
    if (this.busy) return;
    const url = new URL(to.startsWith("/") && !to.startsWith(BASE) && BASE !== "/" ? href(to) : to, location.href);
    const next = parse(url.pathname, url.search);
    const from = this.current;
    const swap = async () => {
      if (opts.replace) history.replaceState(null, "", url.pathname + url.search);
      else history.pushState(null, "", url.pathname + url.search);
      this.current = next;
      this.nav++;
      await tick();
      window.scrollTo(0, 0);
    };
    if (transition && next.path !== from.path) {
      this.busy = true;
      try {
        await transition(swap, next, from);
      } finally {
        this.busy = false;
      }
    } else await swap();
  }

  /** Update the query string without a navigation (e.g. ?step=3). */
  replaceQuery(params: Record<string, string | null>) {
    const url = new URL(location.href);
    for (const [k, v] of Object.entries(params)) {
      if (v === null) url.searchParams.delete(k);
      else url.searchParams.set(k, v);
    }
    history.replaceState(null, "", url.pathname + url.search);
  }
}

export const router = new Router();
