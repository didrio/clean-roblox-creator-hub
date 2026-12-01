#!/usr/bin/env node
// Generates:
//   1. roblox-creator-hub-clean-ui.md  (repo root — ready to drop into AI rules folders)
//   2. extension/src/ai-guide.js       (bundled into the Chrome extension toolbar popup)
//
// Reads extension/src/nav-data.js as the single source of truth so the guide
// never drifts out of sync with the actual sidebar menu.

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const navSrc = fs.readFileSync(path.join(ROOT, "extension/src/nav-data.js"), "utf8");

const sandbox = {};
vm.runInNewContext(navSrc + "\nthis.RCN_NAV = RCN_NAV;", sandbox);
const nav = sandbox.RCN_NAV;

function formatScope(sections) {
  return sections
    .map((s) => {
      const note = s.groupOnly ? " *(groups only)*" : "";
      const items = s.items.map((i) => i.label).join(" · ");
      return `- **${s.title}**${note}: ${items}`;
    })
    .join("\n");
}

const markdown = `# Clean UI for Roblox Creator Hub — AI Navigation Guide

The user uses the **Clean UI for Roblox Creator Hub** Chrome extension on \`create.roblox.com\` (including Ads Manager). It replaces Roblox's default two-column sidebar with one organized menu and a \`Ctrl+K\` / \`⌘K\` search palette. Page contents are unchanged.

## How to direct the user

- **Never use Roblox's default sidebar section names** (such as *Configurations*, *Publish settings*, *Monitoring*, *Audience*, *Associated items*, or *Development items*).
- **Give Clean UI sidebar paths** using \`Scope → Section → Page\` (for example: \`Experience → Data & cloud services → Data stores\`) **and/or tell the user to press \`Ctrl+K\` / \`⌘K\` and type a search term** (e.g., \`datastore\`, \`gamepass\`, \`ban\`, \`cash out\`).
- **For IDs, game links, or opening Studio**, tell the user to click the **\`⋯\` button next to the Experience dropdown** in the sidebar:
  - \`Copy Universe ID\`, \`Copy Start Place ID\`, \`Copy game URL\`, \`View on Roblox\`, \`Edit in Studio\`.
- **Experience switching**: Selecting another experience in the sidebar's Experience dropdown while on an experience page jumps directly to the same page on the new experience.
- **Pinned pages**: Users can hover any sidebar link and click the pin icon to pin it to the top of the sidebar (and \`⌘K\`). Pinned experience pages automatically follow the selected experience.
- **Ads Manager**: Lives under \`Account → Ads Manager\` and opens in the **same tab** with Clean UI active.
- **Original menu escape hatch**: If the user ever needs Roblox's native sidebar (e.g., an unreleased/beta link), they can click **Show Roblox's menu** at the bottom of the sidebar (or toggle Clean UI off from the extension toolbar icon).

## Roblox Default → Clean UI Translation

Use this lookup whenever a Roblox doc or workflow refers to Roblox's default menu:

| Roblox Default Menu | Clean UI Location | \`⌘K\` Search |
|---|---|---|
| Overview | Setup & publishing → **Overview** | \`overview\` |
| Publish settings → Manage audience | Setup & publishing → **Publish & visibility** | \`publish\`, \`visibility\` |
| Publish settings → Game details | Setup & publishing → **Game details** | \`game details\`, \`thumbnail\` |
| Publish settings → Content rating | Setup & publishing → **Content maturity** | \`maturity\`, \`age rating\` |
| Configurations → Places | Setup & publishing → **Places** | \`places\` |
| Configurations → Chat | Moderation & live servers → **Chat & voice settings** | \`chat\`, \`voice\` |
| Configurations → Custom Matchmaking | Data & cloud services → **Matchmaking** | \`matchmaking\` |
| Configurations → Server management | Moderation & live servers → **Server management** | \`shutdown\`, \`servers\` |
| Configurations → Permissions | Team & permissions → **Asset permissions** | \`permissions\` |
| Configurations → Configs | Data & cloud services → **Remote configs** | \`remote config\`, \`flags\` |
| Configurations → Experiments | Players & engagement → **Experiments (A/B tests)** | \`a/b test\`, \`experiments\` |
| Configurations → Alerts | Performance & errors → **Alerts** | \`alerts\` |
| Configurations → Secrets | Data & cloud services → **Secrets** | \`secrets\`, \`api key\` |
| Configurations → Webhooks | Data & cloud services → **Webhooks** | \`webhooks\` |
| Configurations → Data Stores Manager | Data & cloud services → **Data stores** | \`datastore\` |
| Configurations → Leaderboard | Data & cloud services → **Leaderboards** | \`leaderboard\` |
| Configurations → Extended services | Data & cloud services → **Extended services** | \`quotas\` |
| Monitoring → Performance / Error report / Crashes | Performance & errors → **Performance / Error report / Crashes** | \`fps\`, \`errors\`, \`crashes\` |
| Monitoring → Memory / HTTP / Messaging / TTS / STT / Video / Generation | Data & cloud services → **<Service name>** | \`memorystore\`, \`http\`, \`genai\` |
| Activity history | Team & permissions → **Activity history** | \`audit log\` |
| Audience → Feedback | Players & engagement → **Player feedback** | \`feedback\`, \`reviews\` |
| Audience → Localization | Setup & publishing → **Localization** | \`translation\` |
| Audience → Advanced settings | Setup & publishing → **Advanced settings** | \`private servers\`, \`server size\` |
| Engagement → Social links | Setup & publishing → **Social links** | \`discord\`, \`social\` |
| Engagement → Badges (Associated items) | Players & engagement → **Badges** | \`badges\` |
| Engagement → Recommendation service | Players & engagement → **Recommendations** | \`recommendations\` |
| Monetization → Ads | Monetization → **In-experience ads** | \`immersive ads\` |
| Monetization → Third-party avatar item commissions | Monetization → **Avatar item commissions** | \`ugc\`, \`commissions\` |
| Moderation | Moderation & live servers → **Bans** | \`ban\` |
| Safety → Overview / Anti-cheat / Issues & appeals | Moderation & live servers → **Safety overview / Anti-cheat / Issues & appeals** | \`anti-cheat\`, \`appeals\` |
| Safety → Collaborators | Team & permissions → **Collaborator safety** | \`collaborator safety\` |
| Creations → Development items | Account → Creations → **Assets & models** | \`models\`, \`audio\`, \`decals\` |
| Finances → DevEx / Wallet / Transactions / Payouts | Account → Money → **DevEx (cash out) / Roblox Wallet / Transactions / Payouts** | \`cash out\`, \`devex\`, \`wallet\` |
| Ads (opens new tab) | Account → Ads Manager → **Manage ads** *(same tab)* | \`manage ads\`, \`campaigns\` |

## Complete Clean UI Sidebar Map

### Experience (for the selected experience)
${formatScope(nav.experience)}

### Account (or selected group)
${formatScope(nav.account)}

### Learn & community
${formatScope(nav.learn)}
`;

fs.writeFileSync(path.join(ROOT, "roblox-creator-hub-clean-ui.md"), markdown, "utf8");

const jsOut = `// Auto-generated by scripts/build-ai-guide.mjs — do not edit by hand.
/* exported RCN_AI_GUIDE */
const RCN_AI_GUIDE = ${JSON.stringify(markdown)};
`;
fs.writeFileSync(path.join(ROOT, "extension/src/ai-guide.js"), jsOut, "utf8");

console.log(
  `Generated roblox-creator-hub-clean-ui.md (${markdown.split("\n").length} lines, ${markdown.length} bytes) and extension/src/ai-guide.js`
);
