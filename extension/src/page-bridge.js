// Runs in the page's own JavaScript world (manifest "world": "MAIN") so it can
// reach the Creator Hub's Next.js router and report SPA history transitions.
// The content script (isolated world) communicates via window.postMessage.
//
// Messages in:  { source: "rcn", type: "navigate", href }
//               { source: "rcn", type: "hello" }
// Messages out: { source: "rcn-page", type: "route", href }
(() => {
  if (window.__rcnBridge) return;
  window.__rcnBridge = true;

  let routeMatchers = null;

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  // Next.js publishes every Pages Router route it can render in __BUILD_MANIFEST.
  // Only hand a URL to router.push when it matches one of those routes;
  // anything else (docs, store, other Roblox sites) gets a normal navigation.
  function buildMatchers() {
    const pages = window.__BUILD_MANIFEST?.sortedPages;
    if (!Array.isArray(pages)) return null;
    return pages
      .filter((p) => !p.startsWith("/_") && p !== "/404" && p !== "/500")
      .map((p) => {
        const pattern = p
          .split("/")
          .map((seg, i) => {
            if (i === 0 && seg === "") return "";
            if (/^\[\[\.\.\.[^\]]+\]\]$/.test(seg)) return "(?:/.*)?";
            if (/^\[\.\.\.[^\]]+\]$/.test(seg)) return "/.+";
            if (/^\[[^\]]+\]$/.test(seg)) return "/[^/]+";
            return "/" + escapeRegex(seg);
          })
          .join("");
        return new RegExp("^" + (pattern || "/") + "/?$");
      });
  }

  function isClientRoute(pathname) {
    routeMatchers ||= buildMatchers();
    if (!routeMatchers) return false;
    return routeMatchers.some((re) => re.test(pathname));
  }

  function navigate(href) {
    let url;
    try {
      url = new URL(href, location.href);
    } catch {
      return;
    }
    const router = window.next?.router;
    if (url.origin === location.origin && router && isClientRoute(url.pathname)) {
      router.push(url.pathname + url.search + url.hash).catch(() => location.assign(url.href));
    } else {
      location.assign(url.href);
    }
  }

  let lastAnnounced = "";
  function announce(force = false) {
    if (!force && location.href === lastAnnounced) return;
    lastAnnounced = location.href;
    window.postMessage({ source: "rcn-page", type: "route", href: location.href }, location.origin);
  }

  window.addEventListener("message", (event) => {
    if (event.source !== window || event.origin !== location.origin) return;
    const data = event.data;
    if (!data || data.source !== "rcn") return;
    if (data.type === "navigate" && typeof data.href === "string") navigate(data.href);
    if (data.type === "hello") announce(true);
  });

  // Hook Next.js router events when present.
  function hookRouter() {
    const events = window.next?.router?.events;
    if (!events) return false;
    events.on("routeChangeComplete", () => announce());
    events.on("hashChangeComplete", () => announce());
    return true;
  }
  if (!hookRouter()) {
    let tries = 0;
    const t = setInterval(() => {
      if (hookRouter() || ++tries > 40) clearInterval(t);
    }, 250);
  }

  // Also observe History API transitions (supports Next.js App Router & SPA links).
  for (const fn of ["pushState", "replaceState"]) {
    const orig = history[fn];
    if (typeof orig === "function") {
      history[fn] = function (...args) {
        const ret = orig.apply(this, args);
        queueMicrotask(() => announce());
        return ret;
      };
    }
  }
  window.addEventListener("popstate", () => queueMicrotask(() => announce()));
})();
