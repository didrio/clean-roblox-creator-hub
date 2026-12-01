// Clean UI for Roblox Creator Hub — content script (isolated world).
// Replaces the Roblox Creator Hub sidebar with a unified menu + Ctrl/Cmd+K search.
// The navigation map lives in nav-data.js (RCN_NAV).
/* global RCN_NAV, chrome */
(() => {
  if (window.__rcnLoaded) return;
  window.__rcnLoaded = true;

  const EXP_BASE = "/dashboard/creations/experiences/";
  const CACHE_MAX_AGE = 10 * 60 * 1000;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

  // ---------------------------------------------------------------- storage
  const store = {
    async get(key, fallback) {
      try {
        if (globalThis.chrome?.storage?.local) {
          const r = await chrome.storage.local.get(key);
          return r[key] ?? fallback;
        }
        const raw = localStorage.getItem("rcn:" + key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    },
    async set(key, value) {
      try {
        if (globalThis.chrome?.storage?.local) await chrome.storage.local.set({ [key]: value });
        else localStorage.setItem("rcn:" + key, JSON.stringify(value));
      } catch {
        /* storage unavailable: settings just won't persist */
      }
    },
  };

  // ---------------------------------------------------------------- state
  const state = {
    prefs: { context: "user", lastExperience: {}, collapsed: {}, native: false, desktopCollapsed: false, recent: [], pinned: [], expSort: "created" },
    authState: "loading", // "loading" | "authed" | "signed_out"
    me: null,
    groups: [],
    experiences: {}, // contextKey -> [{ id, name, rootPlaceId?, shared? }]
    extraExperiences: {}, // universeId -> { name, rootPlaceId? }
  };

  let dataVersion = 0;
  const bumpData = () => ++dataVersion;

  const ctxKey = () => state.prefs.context;
  const currentGroupId = () => (ctxKey().startsWith("group:") ? ctxKey().slice(6) : null);
  const contextExperiences = () => state.experiences[ctxKey()] || [];

  function savePrefs() {
    store.set("prefs", state.prefs);
  }

  function saveCache() {
    if (!state.me) return;
    store.set("cache", {
      ts: Date.now(),
      userId: String(state.me.id),
      me: state.me,
      groups: state.groups,
      experiences: state.experiences,
    });
  }

  function currentExperienceId() {
    const m = location.pathname.match(/^\/dashboard\/creations\/experiences\/(\d+)/);
    return m ? m[1] : null;
  }

  function selectedExperienceId() {
    const fromUrl = currentExperienceId();
    if (fromUrl) return fromUrl;
    const list = contextExperiences();
    const last = state.prefs.lastExperience[ctxKey()];
    if (last && list.some((e) => String(e.id) === String(last))) return String(last);
    return list[0] ? String(list[0].id) : null;
  }

  function findExperience(id) {
    if (!id) return null;
    for (const list of Object.values(state.experiences)) {
      const hit = list.find((e) => String(e.id) === String(id));
      if (hit) return hit;
    }
    const extra = state.extraExperiences[id];
    return extra ? { id: String(id), ...extra } : null;
  }

  function experienceName(id) {
    return findExperience(id)?.name || `Experience ${id}`;
  }

  // ---------------------------------------------------------------- data
  async function getJSON(url) {
    const res = await fetch(url, { credentials: "include" });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res.json();
  }

  async function loadCachedIdentity() {
    const cache = await store.get("cache", null);
    if (cache && Date.now() - cache.ts < CACHE_MAX_AGE && cache.me) {
      state.me = cache.me;
      state.authState = "authed";
      state.groups = cache.groups || [];
      state.experiences = cache.experiences || {};
      bumpData();
      return true;
    }
    return false;
  }

  async function refreshData() {
    let me;
    try {
      me = await getJSON("https://users.roblox.com/v1/users/authenticated");
    } catch {
      state.authState = "signed_out";
      state.me = null;
      render();
      return;
    }
    // If the user switched Roblox accounts, discard any cached lists from the old user.
    if (state.me && String(state.me.id) !== String(me.id)) {
      state.experiences = {};
      state.extraExperiences = {};
      state.prefs.context = "user";
      state.prefs.recent = [];
      savePrefs();
    }
    state.me = me;
    state.authState = "authed";

    try {
      const g = await getJSON("https://apis.roblox.com/creator-home-api/v1/groups?surface=CreatorHub");
      state.groups = (g.groups || g.data || [])
        .map((x) => ({
          id: String(x.id ?? x.groupId ?? x.group?.id ?? ""),
          name: x.name ?? x.groupName ?? x.group?.name ?? "Group",
        }))
        .filter((x) => x.id);
    } catch {
      state.groups = [];
    }

    if (ctxKey() !== "user" && !state.groups.some((g) => "group:" + g.id === ctxKey())) {
      state.prefs.context = "user";
      savePrefs();
    }

    // Sync group context from URL on initial load if present.
    const urlGid = new URLSearchParams(location.search).get("groupId");
    if (urlGid && state.groups.some((g) => g.id === urlGid)) {
      state.prefs.context = "group:" + urlGid;
      savePrefs();
    }

    await loadExperiences(ctxKey());
    bumpData();
    saveCache();
  }

  async function fetchUniverseSearch(creatorType, targetId) {
    const url =
      "https://apis.roblox.com/universes/v1/search?" +
      new URLSearchParams({
        CreatorType: creatorType,
        CreatorTargetId: String(targetId),
        Surface: "CreatorHubCreations",
        PageSize: "50",
        IsArchived: "false",
        SortParam: "LastUpdated",
        SortOrder: "Desc",
      });
    const r = await getJSON(url);
    return (r.data || []).map((u) => ({
      id: String(u.id),
      name: u.name,
      rootPlaceId: u.rootPlaceId ? String(u.rootPlaceId) : null,
      created: u.created ?? u.createdTime ?? null,
      updated: u.updated ?? u.updatedTime ?? null,
      shared: creatorType === "Team",
    }));
  }

  function sortExperiences(list) {
    const mode = state.prefs.expSort || "created";
    const indexed = list.map((e, i) => ({ e, i }));
    const ts = (s) => {
      const n = s ? Date.parse(s) : NaN;
      return Number.isFinite(n) ? n : null;
    };
    indexed.sort((a, b) => {
      if (mode === "name") {
        return a.e.name.localeCompare(b.e.name, undefined, { sensitivity: "base", numeric: true });
      }
      if (mode === "created") {
        const ta = ts(a.e.created);
        const tb = ts(b.e.created);
        if (ta !== null && tb !== null && ta !== tb) return tb - ta;
        // Roblox Universe IDs increase monotonically with creation time.
        return Number(b.e.id) - Number(a.e.id);
      }
      // "updated": prefer updated timestamp, else keep LastUpdated API order.
      const ua = ts(a.e.updated);
      const ub = ts(b.e.updated);
      if (ua !== null && ub !== null && ua !== ub) return ub - ua;
      return a.i - b.i;
    });
    return indexed.map((x) => x.e);
  }

  async function loadExperiences(key) {
    if (!state.me) return;
    try {
      if (key === "user") {
        const [owned, shared] = await Promise.all([
          fetchUniverseSearch("User", state.me.id).catch(() => []),
          fetchUniverseSearch("Team", state.me.id).catch(() => []),
        ]);
        const seen = new Set(owned.map((e) => e.id));
        state.experiences[key] = [...owned, ...shared.filter((e) => !seen.has(e.id))];
      } else {
        state.experiences[key] = await fetchUniverseSearch("Group", key.slice(6));
      }
      bumpData();
    } catch {
      state.experiences[key] ||= [];
    }
  }

  async function ensureExperienceDetails(id) {
    if (!id) return null;
    const existing = findExperience(id);
    if (existing && existing.name && existing.rootPlaceId) return existing;
    try {
      const r = await getJSON(`https://games.roblox.com/v1/games?universeIds=${encodeURIComponent(id)}`);
      const g = r.data?.[0];
      if (!g) return existing;
      const details = {
        id: String(id),
        name: g.name || existing?.name || `Experience ${id}`,
        rootPlaceId: g.rootPlaceId ? String(g.rootPlaceId) : existing?.rootPlaceId || null,
      };
      if (existing) {
        existing.name = details.name;
        if (details.rootPlaceId) existing.rootPlaceId = details.rootPlaceId;
      } else {
        state.extraExperiences[id] = { name: details.name, rootPlaceId: details.rootPlaceId };
      }
      bumpData();
      render();
      return details;
    } catch {
      return existing;
    }
  }

  // ---------------------------------------------------------------- urls
  function hrefFor(item, scope, expId, section) {
    if (/^https?:/.test(item.path)) return item.path;
    let path = scope === "experience" ? EXP_BASE + expId + item.path : item.path;
    const gid = currentGroupId();
    const isGroupScoped = item.groupScoped !== undefined ? item.groupScoped : !!section?.groupScoped;
    if (gid && scope === "account" && isGroupScoped) {
      const u = new URL(path, location.origin);
      u.searchParams.set("groupId", gid);
      path = u.pathname + u.search;
    }
    return path;
  }

  // How well an item's URL describes the current page (0 = not at all).
  function matchScore(item, href) {
    let u;
    try {
      u = new URL(href, location.origin);
    } catch {
      return 0;
    }
    if (u.origin !== location.origin) return 0;
    const here = location.pathname.replace(/\/+$/, "") || "/";
    const prefixes = [u.pathname.replace(/\/+$/, "") || "/"];
    if (item.also) {
      for (const a of item.also) {
        const p = (item.base ? item.base + a : a).replace(/\/+$/, "") || "/";
        prefixes.push(p);
      }
    }
    let best = 0;
    for (const p of prefixes) {
      if (p === "/") {
        if (here === "/") best = Math.max(best, 10);
      } else if (here === p) {
        best = Math.max(best, p.length * 10 + 1);
      } else if (here.startsWith(p + "/")) {
        best = Math.max(best, p.length * 10);
      }
    }
    if (!best) return 0;
    const cur = new URLSearchParams(location.search);
    for (const [k, v] of u.searchParams) {
      if (k === "groupId") continue;
      if (cur.get(k) === v) best += 5;
      else return 0;
    }
    return best;
  }

  // ---------------------------------------------------------------- dom helpers
  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) if (c != null) el.append(c);
    return el;
  }

  const SVG_NS = "http://www.w3.org/2000/svg";
  function icon(d, cls, viewBox = "0 0 16 16") {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", cls);
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.75");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    svg.append(path);
    return svg;
  }
  const chevron = () => icon("M6 3.5 10.5 8 6 12.5", "rcn-chevron");
  const selectCaret = () => icon("M4.5 6.2 8 9.8 11.5 6.2", "rcn-select-caret");
  const checkIcon = () => icon("M3.5 8.5 6.5 11.5 12.5 4.5", "rcn-check-ico");
  const expIcon = () => icon("M8 2.2 13.2 5.1v5.8L8 13.8 2.8 10.9V5.1L8 2.2ZM8 8l5.2-2.9M8 8v5.8M8 8 2.8 5.1", "rcn-exp-ico");
  const extIcon = () => icon("M9 3h4v4M13 3 7.5 8.5M11 9.5V13H3V5h3.5", "rcn-ext");
  const searchIcon = () => icon("M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM13.5 13.5 10.3 10.3", "rcn-search-ico");
  function pinIcon(filled = false) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", filled ? "rcn-pin-ico rcn-pin-filled" : "rcn-pin-ico");
    const body = document.createElementNS(SVG_NS, "path");
    body.setAttribute("d", "M9.5 2.2 13.8 6.5 12.6 7.7 11.6 7.2 9.2 9.6 9.6 11.2 8.4 12.4 3.6 7.6 4.8 6.4 6.4 6.8 8.8 4.4 8.3 3.4Z");
    body.setAttribute("fill", filled ? "currentColor" : "none");
    body.setAttribute("stroke", "currentColor");
    body.setAttribute("stroke-width", "1.35");
    body.setAttribute("stroke-linejoin", "round");
    const needle = document.createElementNS(SVG_NS, "path");
    needle.setAttribute("d", "M6 10 2.5 13.5");
    needle.setAttribute("fill", "none");
    needle.setAttribute("stroke", "currentColor");
    needle.setAttribute("stroke-width", "1.6");
    needle.setAttribute("stroke-linecap", "round");
    svg.append(body, needle);
    return svg;
  }
  const dotsIcon = () => {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "rcn-dots");
    for (const cx of [3.5, 8, 12.5]) {
      const c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("cx", String(cx));
      c.setAttribute("cy", "8");
      c.setAttribute("r", "1.25");
      c.setAttribute("fill", "currentColor");
      svg.append(c);
    }
    return svg;
  };
  const brandIcon = () => {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 20 20");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "rcn-brand-ico");
    const outer = document.createElementNS(SVG_NS, "path");
    outer.setAttribute("d", "M6.1 2.4 17.6 5.5 14.5 17 3 13.9Z");
    outer.setAttribute("fill", "currentColor");
    const hole = document.createElementNS(SVG_NS, "path");
    hole.setAttribute("d", "M8.8 7.6 12.4 8.6 11.4 12.2 7.8 11.2Z");
    hole.setAttribute("fill", "var(--rcn-bg)");
    svg.append(outer, hole);
    return svg;
  };

  // ---------------------------------------------------------------- sidebar
  let root, backdrop, toggleBtn, restoreBtn;
  let openPopover = null; // null | "exp-picker" | "ctx-picker" | "exp-actions"
  let toastTimer = null;
  let lastAutoExpandedHref = null;
  let lastScrolledTo = null;

  function sectionOpen(section) {
    const saved = state.prefs.collapsed[section.id];
    return saved === undefined ? !section.collapsed : !saved;
  }

  function findActiveMatch(expId) {
    let best = { score: 0, href: null, sectionId: null };
    const consider = (item, scope, section) => {
      const href = hrefFor(item, scope, expId, section);
      const score = matchScore({ ...item, base: scope === "experience" ? EXP_BASE + expId : "" }, href);
      if (score > best.score) best = { score, href, sectionId: section.id };
    };
    if (currentExperienceId()) {
      for (const s of RCN_NAV.experience) for (const it of s.items) consider(it, "experience", s);
    } else {
      for (const s of RCN_NAV.account) for (const it of s.items) consider(it, "account", s);
      for (const s of RCN_NAV.learn) for (const it of s.items) consider(it, "learn", s);
    }
    return best;
  }

  function pinKey(scope, path) {
    return `${scope}:${path}`;
  }

  function isPinned(scope, path) {
    return (state.prefs.pinned || []).includes(pinKey(scope, path));
  }

  function togglePin(key, label) {
    const pinned = [...(state.prefs.pinned || [])];
    const idx = pinned.indexOf(key);
    if (idx >= 0) {
      pinned.splice(idx, 1);
      if (label) showToast(`Unpinned ${label}`);
    } else {
      pinned.push(key);
      if (label) showToast(`Pinned ${label}`);
    }
    state.prefs.pinned = pinned;
    bumpData();
    savePrefs();
    render();
  }

  function resolvePinnedEntries(expId) {
    const out = [];
    for (const key of state.prefs.pinned || []) {
      const sep = key.indexOf(":");
      if (sep < 0) continue;
      const scope = key.slice(0, sep);
      const path = key.slice(sep + 1);
      if (scope === "experience" && !expId) continue;
      const sections = RCN_NAV[scope];
      if (!Array.isArray(sections)) continue;
      for (const section of sections) {
        if (section.groupOnly && !currentGroupId()) continue;
        const item = section.items.find((it) => it.path === path);
        if (item) {
          out.push({ scope, section, item, href: hrefFor(item, scope, expId, section) });
          break;
        }
      }
    }
    return out;
  }

  function renderLinkRow(item, scope, section, expId, activeHref, inPinnedList = false) {
    const href = hrefFor(item, scope, expId, section);
    const external = !!item.external;
    const pinned = isPinned(scope, item.path);
    const key = pinKey(scope, item.path);
    return h(
      "li",
      { class: pinned ? "rcn-item rcn-item-pinned" : "rcn-item" },
      h(
        "a",
        {
          class: inPinnedList ? "rcn-link rcn-link-pinned" : "rcn-link",
          href,
          target: external ? "_blank" : null,
          rel: external ? "noopener noreferrer" : null,
          "aria-current": href === activeHref ? "page" : null,
          "data-rcn-label": item.label,
          title: inPinnedList && scope === "experience" ? `${item.label} (${experienceName(expId)})` : null,
        },
        h("span", { class: "rcn-link-label", text: item.label }),
        external ? extIcon() : null,
        external ? h("span", { class: "rcn-sr-only", text: "(opens in new tab)" }) : null,
      ),
      h(
        "button",
        {
          type: "button",
          class: pinned ? "rcn-pin-btn is-pinned" : "rcn-pin-btn",
          "aria-label": pinned ? `Unpin ${item.label}` : `Pin ${item.label} to top`,
          "aria-pressed": String(pinned),
          title: pinned ? "Unpin" : "Pin to top",
          "data-rcn-pin": key,
          "data-rcn-pin-label": item.label,
        },
        pinIcon(pinned),
      ),
    );
  }

  function renderSection(section, scope, expId, activeHref) {
    const listId = "rcn-list-" + section.id;
    const items = section.items.map((item) => renderLinkRow(item, scope, section, expId, activeHref, false));
    const open = sectionOpen(section);
    const btn = h(
      "button",
      {
        type: "button",
        class: "rcn-section-btn",
        "aria-expanded": String(open),
        "aria-controls": listId,
        "data-rcn-section": section.id,
      },
      chevron(),
      h("span", { class: "rcn-section-title", text: section.title }),
      h("span", { class: "rcn-section-count", "aria-hidden": "true", text: String(section.items.length) }),
    );
    return h(
      "div",
      { class: "rcn-section" },
      btn,
      h("ul", { class: "rcn-list", id: listId, hidden: !open }, items),
    );
  }

  function scopeHeader(label, sections, isFirst = false) {
    const setAll = (collapsed) => {
      for (const s of sections) state.prefs.collapsed[s.id] = collapsed;
      savePrefs();
      render();
    };
    return h(
      "div",
      { class: isFirst ? "rcn-scope rcn-scope-first" : "rcn-scope" },
      h("span", { class: "rcn-scope-label", text: label }),
      h(
        "span",
        { class: "rcn-scope-actions" },
        h("button", { type: "button", onclick: () => setAll(false), "aria-label": `Expand all ${label} sections`, text: "Expand" }),
        h("button", { type: "button", onclick: () => setAll(true), "aria-label": `Collapse all ${label} sections`, text: "Collapse" }),
      ),
    );
  }

  function showToast(msg) {
    let el = document.getElementById("rcn-toast");
    if (!el) {
      el = h("div", { id: "rcn-toast", role: "status", "aria-live": "polite" });
      document.body.append(el);
    }
    el.textContent = msg;
    el.classList.add("rcn-toast-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("rcn-toast-show"), 1800);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied ${label}`);
    } catch {
      showToast(`Could not copy ${label}`);
    }
  }

  function buildExperienceMenu(expId) {
    const exp = findExperience(expId);
    const placeId = exp?.rootPlaceId;
    const withPlace = async (fn) => {
      closeExpMenu();
      const details = placeId ? exp : await ensureExperienceDetails(expId);
      if (!details?.rootPlaceId) {
        showToast("Start Place ID unavailable for this experience");
        return;
      }
      fn(details.rootPlaceId);
    };
    return h(
      "div",
      { class: "rcn-exp-menu", role: "menu", "aria-label": "Experience actions" },
      h("button", {
        type: "button",
        role: "menuitem",
        class: "rcn-exp-menu-item",
        text: "Copy Universe ID",
        onclick: () => {
          closeExpMenu();
          copyText(String(expId), "Universe ID");
        },
      }),
      h("button", {
        type: "button",
        role: "menuitem",
        class: "rcn-exp-menu-item",
        text: "Copy Start Place ID",
        onclick: () => withPlace((pid) => copyText(pid, "Start Place ID")),
      }),
      h("button", {
        type: "button",
        role: "menuitem",
        class: "rcn-exp-menu-item",
        text: "Copy game URL",
        onclick: () => withPlace((pid) => copyText(`https://www.roblox.com/games/${pid}`, "game URL")),
      }),
      h("div", { class: "rcn-exp-menu-sep", role: "separator" }),
      h("button", {
        type: "button",
        role: "menuitem",
        class: "rcn-exp-menu-item",
        onclick: () => withPlace((pid) => window.open(`https://www.roblox.com/games/${pid}`, "_blank", "noopener,noreferrer")),
      }, h("span", { text: "View on Roblox" }), extIcon()),
      h("button", {
        type: "button",
        role: "menuitem",
        class: "rcn-exp-menu-item",
        text: "Edit in Studio",
        onclick: () => withPlace((pid) => {
          location.assign(`roblox-studio://1+launchmode:edit+task:EditPlace+placeId:${pid}+universeId:${expId}`);
        }),
      }),
    );
  }

  function closeExpMenu() {
    if (!openPopover) return;
    openPopover = null;
    root?.querySelectorAll(".rcn-exp-menu, .rcn-picker-menu").forEach((el) => el.remove());
    root?.querySelectorAll(".rcn-exp-more, .rcn-picker-btn").forEach((el) => el.setAttribute("aria-expanded", "false"));
  }

  function buildCustomPicker({ id, ariaLabel, groups, selectedValue, selectedLabel, popoverKey, leadingIcon, headerNode, onSelect }) {
    const isOpen = openPopover === popoverKey;
    const menuId = id + "-menu";
    const btn = h(
      "button",
      {
        type: "button",
        id,
        class: "rcn-picker-btn",
        "aria-label": ariaLabel,
        "aria-haspopup": "listbox",
        "aria-expanded": String(isOpen),
        "aria-controls": menuId,
        title: selectedLabel,
        onclick: (e) => {
          e.stopPropagation();
          openPopover = isOpen ? null : popoverKey;
          render();
          if (openPopover === popoverKey) {
            const activeOpt = root?.querySelector(`#${menuId} [aria-selected="true"]`) || root?.querySelector(`#${menuId} [role="option"]`);
            activeOpt?.focus();
          }
        },
        onkeydown: (e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            if (!isOpen) {
              openPopover = popoverKey;
              render();
              const activeOpt = root?.querySelector(`#${menuId} [aria-selected="true"]`) || root?.querySelector(`#${menuId} [role="option"]`);
              activeOpt?.focus();
            }
          }
        },
      },
      leadingIcon ? leadingIcon() : null,
      h("span", { class: "rcn-picker-label", text: selectedLabel }),
      selectCaret(),
    );

    let menu = null;
    if (isOpen) {
      const nodes = [];
      if (headerNode) nodes.push(headerNode);
      for (const grp of groups) {
        if (grp.label) {
          nodes.push(h("div", { class: "rcn-picker-group", role: "presentation", text: grp.label }));
        }
        for (const opt of grp.options) {
          const selected = String(opt.value) === String(selectedValue);
          nodes.push(
            h(
              "button",
              {
                type: "button",
                role: "option",
                class: "rcn-picker-opt",
                "aria-selected": String(selected),
                title: opt.label,
                onclick: (e) => {
                  e.stopPropagation();
                  openPopover = null;
                  onSelect(opt.value);
                },
                onkeydown: (e) => {
                  const opts = [...(e.currentTarget.closest(".rcn-picker-menu")?.querySelectorAll('[role="option"]') || [])];
                  const idx = opts.indexOf(e.currentTarget);
                  if (e.key === "ArrowDown" && opts.length) {
                    e.preventDefault();
                    opts[(idx + 1) % opts.length].focus();
                  } else if (e.key === "ArrowUp" && opts.length) {
                    e.preventDefault();
                    opts[(idx - 1 + opts.length) % opts.length].focus();
                  } else if (e.key === "Home" && opts.length) {
                    e.preventDefault();
                    opts[0].focus();
                  } else if (e.key === "End" && opts.length) {
                    e.preventDefault();
                    opts[opts.length - 1].focus();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    closeExpMenu();
                    root?.querySelector(`#${id}`)?.focus();
                  }
                },
              },
              h("span", { class: "rcn-picker-opt-label", text: opt.label }),
              selected ? checkIcon() : null,
            ),
          );
        }
      }
      menu = h("div", { id: menuId, class: "rcn-picker-menu", role: "listbox", "aria-label": ariaLabel }, nodes);
    }

    return h("div", { class: "rcn-picker-wrap" }, btn, menu);
  }

  function render() {
    if (!root) return;
    const scrollTop = root.querySelector(".rcn-body")?.scrollTop ?? 0;
    const focusedSection = document.activeElement?.closest?.("#rcn-root [data-rcn-section]")?.dataset.rcnSection;
    const expId = selectedExperienceId();
    const active = findActiveMatch(expId);
    const activeHref = active.href;

    // Auto-expand the active page's section ONCE on route arrival, without
    // overriding manual collapse clicks on the same page.
    if (activeHref && activeHref !== lastAutoExpandedHref) {
      lastAutoExpandedHref = activeHref;
      if (active.sectionId && state.prefs.collapsed[active.sectionId] !== false) {
        const allSections = [...RCN_NAV.experience, ...RCN_NAV.account, ...RCN_NAV.learn];
        const sec = allSections.find((s) => s.id === active.sectionId);
        if (sec && !sectionOpen(sec)) {
          state.prefs.collapsed[sec.id] = false;
          savePrefs();
        }
      }
    }

    // Context switcher (Personal / Groups)
    const ctxOpts = [
      { value: "user", label: state.me ? `${state.me.displayName || state.me.name} (you)` : "Personal" },
      ...state.groups.map((g) => ({ value: "group:" + g.id, label: g.name })),
    ];
    const currentCtxLabel = ctxOpts.find((o) => o.value === ctxKey())?.label || ctxOpts[0].label;
    const ctxPicker = buildCustomPicker({
      id: "rcn-ctx",
      ariaLabel: "Working as",
      groups: [{ options: ctxOpts }],
      selectedValue: ctxKey(),
      selectedLabel: currentCtxLabel,
      popoverKey: "ctx-picker",
      onSelect: (val) => onContextChange(val),
    });

    // Experience picker (groups "Shared with me" separately when present)
    const exps = [...contextExperiences()];
    if (expId && !exps.some((e) => e.id === expId)) {
      exps.unshift({ id: expId, name: experienceName(expId), shared: false });
    }
    const owned = sortExperiences(exps.filter((e) => !e.shared));
    const shared = sortExperiences(exps.filter((e) => e.shared));
    let expPicker = null;
    if (exps.length) {
      const expGroups = shared.length
        ? [
            ...(owned.length ? [{ label: "Your experiences", options: owned.map((e) => ({ value: e.id, label: e.name })) }] : []),
            { label: "Shared with me", options: shared.map((e) => ({ value: e.id, label: e.name })) },
          ]
        : [{ options: owned.map((e) => ({ value: e.id, label: e.name })) }];
      const currentExpLabel = exps.find((e) => e.id === expId)?.name || exps[0].name;
      const sortMode = state.prefs.expSort || "created";
      const sortBar =
        exps.length > 1
          ? h(
              "div",
              { class: "rcn-picker-sort", role: "group", "aria-label": "Sort experiences" },
              h("span", { class: "rcn-picker-sort-label", text: "Sort" }),
              h(
                "div",
                { class: "rcn-picker-sort-btns" },
                [
                  ["created", "Created"],
                  ["updated", "Updated"],
                  ["name", "A–Z"],
                ].map(([mode, label]) =>
                  h("button", {
                    type: "button",
                    class: sortMode === mode ? "rcn-sort-btn is-active" : "rcn-sort-btn",
                    "aria-pressed": String(sortMode === mode),
                    text: label,
                    onclick: (e) => {
                      e.stopPropagation();
                      state.prefs.expSort = mode;
                      savePrefs();
                      render();
                    },
                  }),
                ),
              ),
            )
          : null;
      expPicker = buildCustomPicker({
        id: "rcn-exp",
        ariaLabel: "Experience",
        groups: expGroups,
        selectedValue: expId,
        selectedLabel: currentExpLabel,
        popoverKey: "exp-picker",
        leadingIcon: expIcon,
        headerNode: sortBar,
        onSelect: (val) => onExperienceChange(val),
      });
    }

    const accountLabel = currentGroupId()
      ? state.groups.find((g) => g.id === currentGroupId())?.name || "Group"
      : "Account";
    const accountSections = RCN_NAV.account.filter((s) => !s.groupOnly || currentGroupId());

    const emptyExpHint =
      state.authState === "signed_out"
        ? "Sign in to load your experiences."
        : state.authState === "loading"
          ? "Loading experiences…"
          : "No experiences yet in this account.";

    const expPickerRow = expPicker
      ? h(
          "div",
          { class: "rcn-exp-picker" },
          expPicker,
          expId
            ? h(
                "button",
                {
                  type: "button",
                  class: "rcn-exp-more",
                  "aria-label": "Experience actions",
                  "aria-haspopup": "menu",
                  "aria-expanded": String(openPopover === "exp-actions"),
                  title: "Copy IDs, view on Roblox, or edit in Studio",
                  onclick: (e) => {
                    e.stopPropagation();
                    openPopover = openPopover === "exp-actions" ? null : "exp-actions";
                    if (openPopover === "exp-actions") ensureExperienceDetails(expId);
                    render();
                  },
                },
                dotsIcon(),
              )
            : null,
          openPopover === "exp-actions" && expId ? buildExperienceMenu(expId) : null,
        )
      : null;

    const pinnedEntries = resolvePinnedEntries(expId);
    const pinnedBlock = pinnedEntries.length
      ? [
          h(
            "div",
            { class: "rcn-scope rcn-scope-first" },
            h("span", { class: "rcn-scope-label", text: "Pinned" }),
            h("span", { class: "rcn-section-count", "aria-hidden": "true", text: String(pinnedEntries.length) }),
          ),
          h(
            "ul",
            { class: "rcn-list rcn-pinned-list", "aria-label": "Pinned pages" },
            pinnedEntries.map((p) => renderLinkRow(p.item, p.scope, p.section, expId, activeHref, true)),
          ),
        ]
      : null;

    const body = h(
      "div",
      { class: "rcn-body" },
      pinnedBlock,
      scopeHeader("Experience", RCN_NAV.experience, !pinnedEntries.length),
      expId
        ? RCN_NAV.experience.map((s) => renderSection(s, "experience", expId, activeHref))
        : h("p", { class: "rcn-hint", text: emptyExpHint }),
      scopeHeader(accountLabel, accountSections),
      accountSections.map((s) => renderSection(s, "account", expId, activeHref)),
      scopeHeader("Learn & community", RCN_NAV.learn),
      RCN_NAV.learn.map((s) => renderSection(s, "learn", expId, activeHref)),
    );

    const header = h(
      "div",
      { class: "rcn-header" },
      h(
        "div",
        { class: "rcn-brand" },
        h(
          "a",
          { href: "/", class: "rcn-home", title: "Creator Hub Home" },
          brandIcon(),
          h("span", { text: "Creator Hub" }),
        ),
      ),
      state.groups.length
        ? h(
            "div",
            { class: "rcn-field" },
            h("span", { class: "rcn-field-label", text: "Working as" }),
            ctxPicker,
          )
        : null,
      expPickerRow,
      h(
        "button",
        {
          type: "button",
          class: "rcn-search-btn",
          onclick: () => openPalette(),
          "aria-keyshortcuts": isMac ? "Meta+K" : "Control+K",
        },
        h("span", { class: "rcn-search-left" }, searchIcon(), h("span", { text: "Search pages…" })),
        h("span", { class: "rcn-kbd", text: isMac ? "⌘K" : "Ctrl K" }),
      ),
    );

    const footer = h(
      "div",
      { class: "rcn-footer" },
      h("button", { type: "button", onclick: () => setNative(true), text: "Show Roblox's menu" }),
    );

    root.replaceChildren(header, body, footer);
    root.querySelector(".rcn-body").scrollTop = scrollTop;
    if (focusedSection) {
      root.querySelector(`[data-rcn-section="${CSS.escape(focusedSection)}"]`)?.focus();
    }
    if (activeHref && activeHref !== lastScrolledTo) {
      lastScrolledTo = activeHref;
      root.querySelector('a[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
    }
  }

  function onSidebarClick(e) {
    if (openPopover && !e.target.closest(".rcn-exp-menu, .rcn-exp-more, .rcn-picker-wrap")) {
      closeExpMenu();
    }
    const pinBtn = e.target.closest("[data-rcn-pin]");
    if (pinBtn) {
      e.preventDefault();
      e.stopPropagation();
      togglePin(pinBtn.dataset.rcnPin, pinBtn.dataset.rcnPinLabel);
      return;
    }
    const sectionBtn = e.target.closest("[data-rcn-section]");
    if (sectionBtn) {
      const id = sectionBtn.dataset.rcnSection;
      const open = sectionBtn.getAttribute("aria-expanded") === "true";
      state.prefs.collapsed[id] = open;
      savePrefs();
      render();
      return;
    }
    const link = e.target.closest("a[href]");
    if (link && link.closest("#rcn-root")) {
      if (link.target === "_blank") return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      go(link.getAttribute("href"));
      if (isNarrow()) setOpen(false);
    }
  }

  async function onContextChange(nextCtx) {
    if (nextCtx === state.prefs.context) {
      render();
      return;
    }
    state.prefs.context = nextCtx;
    savePrefs();
    closeExpMenu();
    if (!state.experiences[ctxKey()]) {
      render();
      await loadExperiences(ctxKey());
      saveCache();
    }
    render();
    const gid = currentGroupId();
    go(gid ? `/dashboard/creations?groupId=${encodeURIComponent(gid)}` : "/dashboard/creations");
  }

  function onExperienceChange(newId) {
    state.prefs.lastExperience[ctxKey()] = newId;
    savePrefs();
    closeExpMenu();
    const cur = currentExperienceId();
    if (cur && cur !== newId) {
      const rest = location.pathname.slice((EXP_BASE + cur).length);
      const item = RCN_NAV.experience
        .flatMap((s) => s.items)
        .map((it) => ({ it, score: matchScore({ ...it, base: EXP_BASE + cur }, EXP_BASE + cur + it.path) }))
        .sort((a, b) => b.score - a.score)[0];
      const target = item && item.score ? item.it.path : /^\/[\w-]+$/.test(rest) ? rest : "/overview";
      go(EXP_BASE + newId + target);
    } else {
      render();
    }
  }

  // ---------------------------------------------------------------- navigation
  function go(href) {
    const url = new URL(href, location.href);
    if (url.origin !== location.origin) {
      location.assign(url.href);
      return;
    }
    recordRecent(url);
    window.postMessage({ source: "rcn", type: "navigate", href: url.href }, location.origin);
    if (!bridgeSeen) location.assign(url.href);
  }

  let bridgeSeen = false;
  let pollTimer = null;
  let lastHref = location.href;

  function onRouteChange() {
    if (location.href === lastHref) return;
    lastHref = location.href;
    closeExpMenu();

    const exp = currentExperienceId();
    if (exp) {
      state.prefs.lastExperience[ctxKey()] = exp;
      savePrefs();
      ensureExperienceDetails(exp);
    }
    const gid = new URLSearchParams(location.search).get("groupId");
    if (gid && ctxKey() !== "group:" + gid && state.groups.some((g) => g.id === gid)) {
      state.prefs.context = "group:" + gid;
      savePrefs();
    } else if (!gid && !exp && location.pathname.replace(/\/+$/, "") === "/dashboard/creations" && ctxKey() !== "user") {
      state.prefs.context = "user";
      savePrefs();
    }

    recordRecent(new URL(location.href));
    syncMount();
    render();
  }

  window.addEventListener("message", (e) => {
    if (e.source !== window || e.origin !== location.origin) return;
    const d = e.data;
    if (!d || d.source !== "rcn-page") return;
    if (!bridgeSeen) {
      bridgeSeen = true;
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    }
    if (d.type === "route") onRouteChange();
  });
  pollTimer = setInterval(onRouteChange, 1000);

  function recordRecent(url) {
    const path = url.pathname + url.search;
    const idx = getPaletteIndex();
    const entry = idx.find((x) => x.href === path || x.href === url.href);
    if (!entry) return;
    const recent = (state.prefs.recent || []).filter((r) => r.href !== entry.href);
    recent.unshift({ href: entry.href, label: entry.label, crumb: entry.crumb, external: !!entry.external });
    state.prefs.recent = recent.slice(0, 8);
    savePrefs();
  }

  // ---------------------------------------------------------------- native / drawer toggles
  function setNative(on) {
    state.prefs.native = on;
    savePrefs();
    closeExpMenu();
    document.documentElement.classList.toggle("rcn-native", on);
    if (!on) root?.querySelector(".rcn-search-btn")?.focus();
  }

  function setOpen(open) {
    document.documentElement.classList.toggle("rcn-open", open);
    toggleBtn?.setAttribute("aria-expanded", String(open));
    if (open) root?.querySelector(".rcn-search-btn")?.focus();
  }

  function setDesktopCollapsed(collapsed) {
    state.prefs.desktopCollapsed = collapsed;
    savePrefs();
    closeExpMenu();
    document.documentElement.classList.toggle("rcn-collapsed", collapsed);
  }

  // ---------------------------------------------------------------- palette
  let palette, palInput, palList;
  let palItems = [];
  let palIndex = 0;
  let palReturnFocus = null;
  let palIndexCacheKey = null;
  let palIndexCache = [];

  function getPaletteIndex() {
    const selected = selectedExperienceId();
    const cur = currentExperienceId();
    const pinnedSet = new Set(state.prefs.pinned || []);
    const key = `${ctxKey()}|${selected}|${cur}|${dataVersion}`;
    if (key === palIndexCacheKey) return palIndexCache;

    const out = [];
    const exps = [...contextExperiences()];
    if (cur && !exps.some((e) => e.id === cur)) exps.unshift({ id: cur, name: experienceName(cur) });

    for (const exp of exps) {
      for (const s of RCN_NAV.experience) {
        for (const it of s.items) {
          const isOverview = it.path === "/overview";
          const pinBoost = exp.id === selected && pinnedSet.has(pinKey("experience", it.path)) ? 10 : 0;
          out.push({
            label: isOverview ? `${exp.name} — Overview` : it.label,
            crumb: `${exp.name} › ${s.title}`,
            href: hrefFor(it, "experience", exp.id, s),
            hay: `${it.label} ${s.title} ${exp.name} ${it.keywords || ""} ${isOverview ? "experience game" : ""}`.toLowerCase(),
            boost: (exp.id === selected ? 15 : 0) + (isOverview ? 5 : 0) + pinBoost,
          });
        }
      }
    }
    const accountSections = RCN_NAV.account.filter((s) => !s.groupOnly || currentGroupId());
    for (const s of accountSections) {
      for (const it of s.items) {
        const pinBoost = pinnedSet.has(pinKey("account", it.path)) ? 10 : 0;
        out.push({
          label: it.label,
          crumb: s.title,
          href: hrefFor(it, "account", null, s),
          hay: `${it.label} ${s.title} ${it.keywords || ""}`.toLowerCase(),
          boost: 5 + pinBoost,
          external: !!it.external,
        });
      }
    }
    for (const s of RCN_NAV.learn) {
      for (const it of s.items) {
        const pinBoost = pinnedSet.has(pinKey("learn", it.path)) ? 10 : 0;
        out.push({
          label: it.label,
          crumb: s.title,
          href: hrefFor(it, "learn", null, s),
          hay: `${it.label} ${s.title} ${it.keywords || ""}`.toLowerCase(),
          boost: 2 + pinBoost,
          external: !!it.external,
        });
      }
    }

    palIndexCacheKey = key;
    palIndexCache = out;
    return out;
  }

  function search(q) {
    const query = q.trim().toLowerCase();
    const idx = getPaletteIndex();
    if (!query) {
      const expId = selectedExperienceId();
      const pinned = resolvePinnedEntries(expId).map((p) => ({
        href: p.href,
        label: p.item.label,
        crumb: p.scope === "experience" ? `${experienceName(expId)} › ${p.section.title}` : p.section.title,
        external: !!p.item.external,
        group: "Pinned",
      }));
      const pinnedHrefs = new Set(pinned.map((p) => p.href));
      const recent = (state.prefs.recent || [])
        .filter((r) => !pinnedHrefs.has(r.href))
        .map((r) => ({ ...r, group: "Recent" }));
      const combined = [...pinned, ...recent];
      return combined.length ? combined : idx.slice(0, 12);
    }
    const tokens = query.split(/\s+/);
    const scored = [];
    for (const x of idx) {
      if (!tokens.every((t) => x.hay.includes(t))) continue;
      const label = x.label.toLowerCase();
      let score = x.boost;
      if (label === query) score += 200;
      else if (label.startsWith(query)) score += 100;
      for (const t of tokens) {
        if (label.includes(t)) score += 25;
        if (label.split(/\W+/).some((w) => w.startsWith(t))) score += 10;
      }
      scored.push({ ...x, score });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, 60);
  }

  // Safely highlight query token matches using DOM text nodes + <mark>.
  function highlightText(text, tokens) {
    const frag = document.createDocumentFragment();
    if (!tokens.length) {
      frag.append(text);
      return frag;
    }
    const escaped = tokens.filter(Boolean).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!escaped.length) {
      frag.append(text);
      return frag;
    }
    const re = new RegExp(`(${escaped.join("|")})`, "gi");
    const parts = text.split(re);
    for (let i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      if (i % 2 === 1) frag.append(h("mark", { class: "rcn-mark", text: parts[i] }));
      else frag.append(parts[i]);
    }
    return frag;
  }

  function updatePaletteSelection(nextIndex, scroll = true) {
    if (!palItems.length) return;
    const prevEl = palList.querySelector('[aria-selected="true"]');
    if (prevEl) prevEl.setAttribute("aria-selected", "false");
    palIndex = nextIndex;
    const nextEl = document.getElementById("rcn-opt-" + palIndex);
    if (nextEl) {
      nextEl.setAttribute("aria-selected", "true");
      if (scroll) nextEl.scrollIntoView({ block: "nearest" });
    }
    palInput.setAttribute("aria-activedescendant", "rcn-opt-" + palIndex);
  }

  function buildPalette() {
    palInput = h("input", {
      class: "rcn-pal-input",
      type: "text",
      role: "combobox",
      "aria-expanded": "true",
      "aria-controls": "rcn-pal-list",
      "aria-autocomplete": "list",
      "aria-label": "Search Creator Hub pages",
      placeholder: "Search pages… (try “passes”, “ban”, “cash out”)",
      autocomplete: "off",
      spellcheck: "false",
    });
    palList = h("ul", { class: "rcn-pal-list", id: "rcn-pal-list", role: "listbox", "aria-label": "Pages" });
    const foot = h(
      "div",
      { class: "rcn-pal-foot", "aria-hidden": "true" },
      h("span", { text: "↑↓ choose" }),
      h("span", { text: "Enter open" }),
      h("span", { text: (isMac ? "⌘" : "Ctrl") + "+Enter new tab" }),
      h("span", { text: "Esc close" }),
    );
    palette = h(
      "div",
      { id: "rcn-palette", hidden: true, role: "dialog", "aria-modal": "true", "aria-label": "Search pages" },
      h("div", { class: "rcn-pal-box" }, palInput, palList, foot),
    );
    palette.addEventListener("mousedown", (e) => {
      if (e.target === palette) closePalette(true);
    });
    palInput.addEventListener("input", () => {
      palIndex = 0;
      renderResults();
    });
    palInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const n = palItems.length;
        if (!n) return;
        updatePaletteSelection((palIndex + (e.key === "ArrowDown" ? 1 : -1) + n) % n, true);
      } else if (e.key === "Enter") {
        e.preventDefault();
        choose(palItems[palIndex], e.metaKey || e.ctrlKey);
      } else if (e.key === "Escape") {
        e.preventDefault();
        closePalette(true);
      } else if (e.key === "Tab") {
        e.preventDefault();
      }
    });
    palList.addEventListener("mousemove", (e) => {
      const li = e.target.closest("[data-rcn-i]");
      if (li && +li.dataset.rcnI !== palIndex) {
        updatePaletteSelection(+li.dataset.rcnI, false);
      }
    });
    palList.addEventListener("click", (e) => {
      const li = e.target.closest("[data-rcn-i]");
      if (li) choose(palItems[+li.dataset.rcnI], e.metaKey || e.ctrlKey);
    });
    document.body.append(palette);
  }

  function renderResults() {
    const rawQuery = palInput.value.trim();
    const tokens = rawQuery ? rawQuery.toLowerCase().split(/\s+/) : [];
    palItems = search(rawQuery);
    const nodes = [];
    let lastGroup = null;
    palItems.forEach((x, i) => {
      if (x.group && x.group !== lastGroup) {
        nodes.push(h("li", { class: "rcn-pal-group", role: "presentation", text: x.group }));
        lastGroup = x.group;
      }
      nodes.push(
        h(
          "li",
          {
            id: "rcn-opt-" + i,
            class: "rcn-pal-item",
            role: "option",
            "aria-selected": String(i === palIndex),
            "data-rcn-i": i,
          },
          h("span", { class: "rcn-pal-title" }, highlightText(x.label, tokens)),
          h("span", { class: "rcn-pal-path" }, highlightText(x.crumb || "", tokens)),
        ),
      );
    });
    if (!palItems.length) {
      nodes.push(h("li", { class: "rcn-pal-empty", role: "presentation", text: "No matching pages." }));
    }
    palList.replaceChildren(...nodes);
    palInput.setAttribute("aria-activedescendant", palItems.length ? "rcn-opt-" + palIndex : "");
    palList.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }

  function choose(item, newTab) {
    if (!item) return;
    closePalette(false);
    if (newTab || item.external) {
      window.open(new URL(item.href, location.href).href, "_blank", "noopener,noreferrer");
    } else {
      go(item.href);
    }
  }

  function openPalette() {
    if (!palette) buildPalette();
    closeExpMenu();
    palReturnFocus = document.activeElement;
    palette.hidden = false;
    palInput.value = "";
    palIndex = 0;
    renderResults();
    palInput.focus();
  }

  function closePalette(restoreFocus = true) {
    if (!palette || palette.hidden) return;
    palette.hidden = true;
    if (restoreFocus) palReturnFocus?.focus?.();
  }

  // ---------------------------------------------------------------- global events
  const isNarrow = () => window.matchMedia("(max-width: 899px)").matches;
  const nativeMenuButton = () =>
    document.querySelector('button[aria-label="menu"]') ||
    document.querySelector('[data-testid="MenuIcon"], [data-testid="MenuOpenIcon"]')?.closest("button");

  document.addEventListener(
    "click",
    (e) => {
      if (openPopover && !e.target.closest?.(".rcn-exp-menu, .rcn-exp-more, .rcn-picker-wrap")) {
        closeExpMenu();
      }
      if (!root || state.prefs.native || !document.documentElement.classList.contains("rcn-active")) return;

      // Intercept Roblox's header ☰ button on BOTH desktop and narrow screens:
      // narrow toggles slide-over drawer; desktop toggles sidebar collapse.
      const btn = e.target.closest?.("button");
      if (btn && btn === nativeMenuButton()) {
        e.preventDefault();
        e.stopPropagation();
        if (isNarrow()) {
          setOpen(!document.documentElement.classList.contains("rcn-open"));
        } else {
          setDesktopCollapsed(!document.documentElement.classList.contains("rcn-collapsed"));
        }
        return;
      }

      if (
        isNarrow() &&
        document.documentElement.classList.contains("rcn-open") &&
        !e.target.closest?.("#rcn-root, #rcn-toggle, #rcn-palette")
      ) {
        setOpen(false);
      }
    },
    true,
  );

  document.addEventListener(
    "keydown",
    (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        e.stopPropagation();
        if (palette && !palette.hidden) closePalette(true);
        else openPalette();
      } else if (e.key === "Escape") {
        if (openPopover) {
          closeExpMenu();
        } else if (document.documentElement.classList.contains("rcn-open")) {
          setOpen(false);
        }
      }
    },
    true,
  );

  // ---------------------------------------------------------------- mounting
  // Identify ONLY Roblox's primary docked navigation drawer (never modal drawers
  // like "All tools" or empty placeholder shells).
  function findNavDrawer() {
    for (const d of document.querySelectorAll(".MuiDrawer-root")) {
      if (d.classList.contains("MuiDrawer-modal")) continue;
      if (!d.querySelector(".MuiDrawer-paper") && d.childElementCount === 0) continue;
      if (d.classList.contains("MuiDrawer-docked") || d.querySelector(".MuiDrawer-paper")) {
        return d;
      }
    }
    return null;
  }

  function markSlot() {
    const drawer = findNavDrawer();
    if (!drawer) return false;
    if (!drawer.hasAttribute("data-rcn-drawer")) {
      document.querySelectorAll("[data-rcn-drawer]").forEach((el) => el.removeAttribute("data-rcn-drawer"));
      drawer.setAttribute("data-rcn-drawer", "");
    }
    const slot = drawer.parentElement;
    if (slot && !slot.hasAttribute("data-rcn-slot")) {
      document.querySelectorAll("[data-rcn-slot]").forEach((el) => el.removeAttribute("data-rcn-slot"));
      slot.setAttribute("data-rcn-slot", "");
    }
    return true;
  }

  function isDashboardLayout() {
    return !!findNavDrawer() || !!nativeMenuButton();
  }

  function mount() {
    if (root) return;
    root = h("nav", { id: "rcn-root", "aria-label": "Creator Hub" });
    root.addEventListener("click", onSidebarClick);

    backdrop = h("div", {
      id: "rcn-backdrop",
      "aria-hidden": "true",
      onclick: () => setOpen(false),
    });

    toggleBtn = h(
      "button",
      {
        id: "rcn-toggle",
        type: "button",
        "aria-controls": "rcn-root",
        "aria-expanded": "false",
        onclick: () => setOpen(!document.documentElement.classList.contains("rcn-open")),
      },
      "☰ Menu",
    );

    restoreBtn = h("button", {
      id: "rcn-restore",
      type: "button",
      onclick: () => setNative(false),
      text: "Use Clean UI",
    });

    document.body.append(backdrop, root, toggleBtn, restoreBtn);
    document.documentElement.classList.toggle("rcn-native", !!state.prefs.native);
    document.documentElement.classList.toggle("rcn-collapsed", !!state.prefs.desktopCollapsed);
    render();
  }

  function syncMount() {
    markSlot();
    const active = isDashboardLayout();
    if (active && !root) mount();
    document.documentElement.classList.toggle("rcn-active", active);
    if (!active) {
      setOpen(false);
      closeExpMenu();
    }
    if (root) {
      if (!backdrop.isConnected) document.body.append(backdrop);
      if (!root.isConnected) document.body.append(root);
      if (!toggleBtn.isConnected) document.body.append(toggleBtn);
      if (!restoreBtn.isConnected) document.body.append(restoreBtn);
      toggleBtn.hidden = !!nativeMenuButton();
    }
  }

  async function start() {
    state.prefs = { ...state.prefs, ...(await store.get("prefs", {})) };
    const cached = await loadCachedIdentity();

    syncMount();

    // React may mount or re-create the dashboard shell asynchronously (including
    // after resizing across 900px or navigating from a standalone page like /rewards).
    let pending = false;
    new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        syncMount();
      });
    }).observe(document.body, { childList: true, subtree: true });

    window.addEventListener("resize", () => {
      if (!isNarrow()) setOpen(false);
      syncMount();
    });

    // Live-sync changes made from the toolbar popup (or another Creator Hub tab).
    if (globalThis.chrome?.storage?.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "local" || !changes.prefs?.newValue) return;
        const next = changes.prefs.newValue;
        const prevNative = !!state.prefs.native;
        state.prefs = { ...state.prefs, ...next };
        if (!!state.prefs.native !== prevNative) {
          closeExpMenu();
          document.documentElement.classList.toggle("rcn-native", !!state.prefs.native);
        }
        bumpData();
        render();
      });
    }

    window.postMessage({ source: "rcn", type: "hello" }, location.origin);
    if (!cached) {
      await refreshData();
    } else {
      refreshData().then(render);
    }
    const exp = currentExperienceId();
    if (exp) ensureExperienceDetails(exp);
    recordRecent(new URL(location.href));
    render();
  }

  start();
})();
