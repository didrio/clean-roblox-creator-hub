# Clean UI for Roblox Creator Hub — AI Navigation Guide

The user uses the **Clean UI for Roblox Creator Hub** Chrome extension on `create.roblox.com` (including Ads Manager). It replaces Roblox's default two-column sidebar with one organized menu and a `Ctrl+K` / `⌘K` search palette. Page contents are unchanged.

## How to direct the user

- **Never use Roblox's default sidebar section names** (such as *Configurations*, *Publish settings*, *Monitoring*, *Audience*, *Associated items*, or *Development items*).
- **Give Clean UI sidebar paths** using `Scope → Section → Page` (for example: `Experience → Data & cloud services → Data stores`) **and/or tell the user to press `Ctrl+K` / `⌘K` and type a search term** (e.g., `datastore`, `gamepass`, `ban`, `cash out`).
- **For IDs, game links, or opening Studio**, tell the user to click the **`⋯` button next to the Experience dropdown** in the sidebar:
  - `Copy Universe ID`, `Copy Start Place ID`, `Copy game URL`, `View on Roblox`, `Edit in Studio`.
- **Experience switching**: Selecting another experience in the sidebar's Experience dropdown while on an experience page jumps directly to the same page on the new experience.
- **Pinned pages**: Users can hover any sidebar link and click the pin icon to pin it to the top of the sidebar (and `⌘K`). Pinned experience pages automatically follow the selected experience.
- **Ads Manager**: Lives under `Account → Ads Manager` and opens in the **same tab** with Clean UI active.
- **Original menu escape hatch**: If the user ever needs Roblox's native sidebar (e.g., an unreleased/beta link), they can click **Show Roblox's menu** at the bottom of the sidebar (or toggle Clean UI off from the extension toolbar icon).

## Roblox Default → Clean UI Translation

Use this lookup whenever a Roblox doc or workflow refers to Roblox's default menu:

| Roblox Default Menu | Clean UI Location | `⌘K` Search |
|---|---|---|
| Overview | Setup & publishing → **Overview** | `overview` |
| Publish settings → Manage audience | Setup & publishing → **Publish & visibility** | `publish`, `visibility` |
| Publish settings → Game details | Setup & publishing → **Game details** | `game details`, `thumbnail` |
| Publish settings → Content rating | Setup & publishing → **Content maturity** | `maturity`, `age rating` |
| Configurations → Places | Setup & publishing → **Places** | `places` |
| Configurations → Chat | Moderation & live servers → **Chat & voice settings** | `chat`, `voice` |
| Configurations → Custom Matchmaking | Data & cloud services → **Matchmaking** | `matchmaking` |
| Configurations → Server management | Moderation & live servers → **Server management** | `shutdown`, `servers` |
| Configurations → Permissions | Team & permissions → **Asset permissions** | `permissions` |
| Configurations → Configs | Data & cloud services → **Remote configs** | `remote config`, `flags` |
| Configurations → Experiments | Players & engagement → **Experiments (A/B tests)** | `a/b test`, `experiments` |
| Configurations → Alerts | Performance & errors → **Alerts** | `alerts` |
| Configurations → Secrets | Data & cloud services → **Secrets** | `secrets`, `api key` |
| Configurations → Webhooks | Data & cloud services → **Webhooks** | `webhooks` |
| Configurations → Data Stores Manager | Data & cloud services → **Data stores** | `datastore` |
| Configurations → Leaderboard | Data & cloud services → **Leaderboards** | `leaderboard` |
| Configurations → Extended services | Data & cloud services → **Extended services** | `quotas` |
| Monitoring → Performance / Error report / Crashes | Performance & errors → **Performance / Error report / Crashes** | `fps`, `errors`, `crashes` |
| Monitoring → Memory / HTTP / Messaging / TTS / STT / Video / Generation | Data & cloud services → **<Service name>** | `memorystore`, `http`, `genai` |
| Activity history | Team & permissions → **Activity history** | `audit log` |
| Audience → Feedback | Players & engagement → **Player feedback** | `feedback`, `reviews` |
| Audience → Localization | Setup & publishing → **Localization** | `translation` |
| Audience → Advanced settings | Setup & publishing → **Advanced settings** | `private servers`, `server size` |
| Engagement → Social links | Setup & publishing → **Social links** | `discord`, `social` |
| Engagement → Badges (Associated items) | Players & engagement → **Badges** | `badges` |
| Engagement → Recommendation service | Players & engagement → **Recommendations** | `recommendations` |
| Monetization → Ads | Monetization → **In-experience ads** | `immersive ads` |
| Monetization → Third-party avatar item commissions | Monetization → **Avatar item commissions** | `ugc`, `commissions` |
| Moderation | Moderation & live servers → **Bans** | `ban` |
| Safety → Overview / Anti-cheat / Issues & appeals | Moderation & live servers → **Safety overview / Anti-cheat / Issues & appeals** | `anti-cheat`, `appeals` |
| Safety → Collaborators | Team & permissions → **Collaborator safety** | `collaborator safety` |
| Creations → Development items | Account → Creations → **Assets & models** | `models`, `audio`, `decals` |
| Finances → DevEx / Wallet / Transactions / Payouts | Account → Money → **DevEx (cash out) / Roblox Wallet / Transactions / Payouts** | `cash out`, `devex`, `wallet` |
| Ads (opens new tab) | Account → Ads Manager → **Manage ads** *(same tab)* | `manage ads`, `campaigns` |

## Complete Clean UI Sidebar Map

### Experience (for the selected experience)
- **Setup & publishing**: Overview · Game details · Publish & visibility · Content maturity · Places · Social links · Localization · Advanced settings
- **Monetization**: Monetization overview · Passes · Developer products · Subscriptions · Creator rewards · In-experience ads · Shop · Managed pricing · Avatar item commissions · Avatar creation tokens · Commerce · Roblox Plus
- **Players & engagement**: Badges · Events & updates · Notifications · Player feedback · Referral rewards · Experiments (A/B tests) · Recommendations
- **Moderation & live servers**: Bans · Chat & voice settings · Server management · Anti-cheat · Issues & appeals · Safety overview
- **Analytics**: Retention · Engagement · Acquisition · Demographics · Economy · Funnels · Journeys · Explore · Custom dashboards
- **Performance & errors**: Performance · Error report · Crashes · Alerts
- **Team & permissions**: Collaborators · Asset permissions · Activity history · Collaborator safety
- **Data & cloud services**: Data stores · Leaderboards · Matchmaking · Remote configs · Secrets · Webhooks · Extended services · Memory stores · HTTP service · Messaging service · Text-to-speech · Speech-to-text · Video service · Generation service

### Account (or selected group)
- **Creations**: Home · Experiences · Avatar items · Assets & models · Share links · Analytics (all experiences)
- **Money**: Roblox Wallet · DevEx (cash out) · Transactions · Payouts · Payment methods · Billing · Account information
- **Group** *(groups only)*: Group profile · Members · Roles & permissions · Group payouts · Revenue sharing · Group activity history · Group moderation
- **Ads Manager**: Manage ads · Manage ads (classic) · Asset library · Ad integrations · Ad payment settings · Ad payment activity · Ad account overview · Campaign forecaster · Sponsored items
- **Licensing & IP**: License agreements · Browse licenses · Rights manager
- **Developer tools**: API keys · OAuth 2.0 apps · Account webhooks · Translator portal
- **Settings**: Preferences · Notification settings · Eligibility · Data sharing · Advanced settings

### Learn & community
- **Learn**: Documentation · Get started · Tutorials · Engine API reference · Open Cloud API · Changelog · Roadmap
- **Community & resources**: DevForum · Talent Hub · Creator programs · Creator Rewards program · Creator Store · Creator Store: Models · Creator Store: Plugins · Creator Store: Audio · Creator Store: Decals · Roblox.com
