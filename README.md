# Clean UI for Roblox Creator Hub

A Chrome extension that replaces the Roblox Creator Hub (`create.roblox.com`) sidebar with one clean, organized menu of every page, quick experience actions, and a <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd> command palette to jump to any page in any of your experiences.

It only changes navigation. Page content and everything else on the site stay untouched.

## Install (unpacked)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the `extension/` folder in this repo.
4. Open or reload https://create.roblox.com/dashboard/creations.

After editing any file, click the reload icon on the extension's card in `chrome://extensions`, then reload the Creator Hub tab.

## What you get

**Sidebar** (replaces Roblox's two-column menu)

- **Pinned pages**: hover any link and click the pin icon to pin your most-used pages to the top of the sidebar (and to the top of <kbd>⌘K</kbd>). Pinned experience pages automatically follow whichever experience you currently have selected.
- **Working as**: appears automatically when you belong to any Roblox groups so you can switch between your personal account and your groups.
- **Experience**: pick from your own and **Shared with me** experiences, with a `⋯` quick-actions menu (**Copy Universe ID**, **Copy Start Place ID**, **Copy game URL**, **View on Roblox**, and **Edit in Studio**). Every page for the selected experience is organized below:
  Setup & publishing · Monetization · Players & engagement · Moderation & live servers · Analytics · Performance & errors · Team & permissions · Data & cloud services
- **Account** (or the selected group's name): Creations · Money · Group (groups only) · Ads Manager · Licensing & IP · Developer tools · Settings
- **Learn & community**: docs, API references, DevForum, Changelog, Roadmap, Creator Store, and Roblox.com.

Sections open and close freely and remember your preferences. **Expand / Collapse** at each heading toggles a whole scope at once. The current page is highlighted (including detail pages such as a pass's configure page), and its section auto-expands when you arrive on a new route.

Switching experiences while on an experience page jumps to the same page on the other experience (for example, Passes on game A → Passes on game B).

**Search** (<kbd>Ctrl</kbd>+<kbd>K</kbd> / <kbd>⌘</kbd>+<kbd>K</kbd>, or the search button)

- Searches every page across every experience in the current account or group, plus account and documentation pages.
- Understands common synonyms: "gamepass", "cash out", "ban", "datastore", "a/b test", "thumbnail", and more.
- Highlights matched terms and shows recently visited pages when empty.
- <kbd>↑</kbd>/<kbd>↓</kbd> to choose, <kbd>Enter</kbd> to open, <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Enter</kbd> for a new tab, <kbd>Esc</kbd> to close.

**Responsive & native controls**

- **Desktop collapse**: Roblox's header menu button collapses and expands the Clean UI sidebar smoothly.
- **Narrow windows (`<900px`)**: the sidebar becomes a slide-over drawer with a dimmed backdrop, opened from the header's menu button.
**Escape hatch & toolbar popup**

- **Escape hatch**: **Show Roblox's menu** at the bottom restores the original sidebar; **Use Clean UI** brings the Clean UI sidebar back.
- **Toolbar popup**: click the extension icon in Chrome's toolbar to toggle Clean UI on/off live across open tabs, or copy/download the optional AI navigation guide.
- **Non-dashboard pages**: standalone pages without a sidebar (such as `/rewards`) stay untouched while keeping <kbd>⌘K</kbd> search available.

## Using with AI coding assistants

If you use an AI coding assistant (Claude Code, Cursor, Antigravity, Windsurf, ChatGPT, etc.) on your Roblox project, it will normally direct you using Roblox's default nested sidebar names (like *Configurations → Data Stores Manager* or *Publish settings → Manage audience*).

You can give your AI [`roblox-creator-hub-clean-ui.md`](roblox-creator-hub-clean-ui.md) so it always gives you Clean UI paths, `⌘K` search terms, and `⋯` quick actions instead:

- **Drop into your AI tool's rules folder** (auto-loaded with no edits to `AGENTS.md` / `CLAUDE.md`): `.claude/rules/`, `.agents/rules/`, `.cursor/rules/`, or `.windsurf/rules/`
- **Or click the extension icon in Chrome's toolbar** to copy or download `roblox-creator-hub-clean-ui.md` anytime.

After editing [`extension/src/nav-data.js`](extension/src/nav-data.js), run `node scripts/build-ai-guide.mjs` to keep both `roblox-creator-hub-clean-ui.md` and the bundled popup guide in sync.

## Accessibility

- Real `<a href>` links so screen readers, middle-click, new tabs, and link copying all work natively.
- Section headers use `aria-expanded` / `aria-controls`; the active page uses `aria-current="page"`.
- Command palette uses ARIA `combobox` / `listbox` / `aria-activedescendant` and works completely from the keyboard.
- Follows Roblox's light/dark theme (`color-scheme` included) with visible focus outlines and `prefers-reduced-motion` support.

## Customizing the menu

All labels, sections, order, and search keywords live in [`extension/src/nav-data.js`](extension/src/nav-data.js). Each entry looks like:

```js
{ label: "Passes", path: "/monetization/passes", also: ["/passes"], keywords: "game pass gamepass" }
```

- `path` for experience pages is relative to `/dashboard/creations/experiences/<id>`.
- `also` lists extra path prefixes that should highlight the entry (detail pages).
- `keywords` adds extra search terms for the command palette.
- `collapsed: true` on a section makes it start closed on first load.
- `groupScoped: true` appends `?groupId=` when working as a group.

## Architecture

| File | Role |
|---|---|
| `extension/manifest.json` | Manifest V3 config. Runs on `create.roblox.com` (including Ads Manager), excluding `/docs`, `/store`, and `/talent`. |
| `extension/icons/` | 16px, 48px, and 128px extension icons. |
| `extension/src/nav-data.js` | Navigation map and search keywords. |
| `extension/src/content.js` | Sidebar, experience quick actions, and command palette. Loads experiences and groups using Roblox's read-only dashboard APIs via your existing login. |
| `extension/src/page-bridge.js` | Runs in the page's `MAIN` world to use Next.js client-side routing when available and report SPA history transitions. |
| `extension/src/styles.css` | Scoped `#rcn-*` styles matching Roblox's light and dark themes. Only hides Roblox's docked navigation drawer (`[data-rcn-drawer]`). |

Read-only `GET` APIs used:

- `users.roblox.com/v1/users/authenticated` — signed-in user
- `apis.roblox.com/creator-home-api/v1/groups?surface=CreatorHub` — your groups
- `apis.roblox.com/universes/v1/search` — your own and shared-with-me experiences (50 most recently updated per context)
- `games.roblox.com/v1/games?universeIds=…` — experience name and start place ID when needed for quick actions or unlisted experiences

API responses are cached for 10 minutes in `chrome.storage.local` (automatically invalidated if you switch Roblox accounts).
