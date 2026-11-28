// The navigation map. Edit this file to rename, regroup, or add pages.
//
// Every item is { label, path, also?, keywords?, external?, groupScoped? }.
//   - also: extra path prefixes that should highlight this item (e.g. detail pages
//     such as /passes/<id>/configure)
//   - Experience item paths are relative to /dashboard/creations/experiences/<id>
//   - keywords: extra search terms for the Ctrl/Cmd+K palette
//   - external: true opens in a new tab (other Roblox sites)
//   - groupScoped: true appends ?groupId=<id> when working as a group (defaults to
//     the parent section's groupScoped setting)
//
// Sections with collapsed: true start closed on first load; after that the
// sidebar remembers what you opened and closed.

/* exported RCN_NAV */
const RCN_NAV = {
  experience: [
    {
      id: "exp-overview",
      title: "Overview",
      items: [
        { label: "Experience overview", path: "/overview", keywords: "home dashboard realtime concurrent players insights" },
        { label: "Activity history", path: "/activity-history", keywords: "audit log changes who changed feed" },
      ],
    },
    {
      id: "exp-listing",
      title: "Store page & access",
      items: [
        { label: "Game details", path: "/game-details", also: ["/configure"], keywords: "name title description genre thumbnails icon basic settings configure" },
        { label: "Audience & visibility", path: "/manage-audience", keywords: "public private publish release unlisted friends who can play access audience reach" },
        { label: "Content maturity", path: "/content-rating", keywords: "questionnaire age rating guidelines mature 17+ 13+" },
        { label: "Social links", path: "/social-links", keywords: "discord youtube twitter x guilded community" },
        { label: "Localization", path: "/localization", keywords: "translation languages translate automatic" },
        { label: "Advanced settings", path: "/advanced-settings", keywords: "join server size fill private servers vip game join" },
      ],
    },
    {
      id: "exp-build",
      title: "Places & team",
      items: [
        { label: "Places", path: "/places", keywords: "start place version history subplaces teleport" },
        { label: "Collaborators", path: "/collaborators", keywords: "team create edit access members invite" },
        { label: "Permissions", path: "/permissions", keywords: "asset permissions access" },
        { label: "Configs", path: "/configs", keywords: "remote config feature flags live values" },
        { label: "Experiments", path: "/experiments", keywords: "a/b test ab testing variants" },
        { label: "Secrets", path: "/secrets", keywords: "api key secret store httpservice credentials" },
        { label: "Webhooks", path: "/webhooks", keywords: "events callbacks integrations" },
        { label: "Extended services", path: "/extended-services", keywords: "unlock higher limits quotas" },
      ],
    },
    {
      id: "exp-servers",
      title: "Servers & data",
      collapsed: true,
      items: [
        { label: "Server management", path: "/server-management", keywords: "shutdown restart servers instances job id migrate" },
        { label: "Matchmaking", path: "/matchmaking", keywords: "custom matchmaking attributes server fill" },
        { label: "Data stores", path: "/analytics/data-stores", keywords: "datastore manager player data saves keys" },
        { label: "Leaderboard", path: "/leaderboard", keywords: "leaderboards ranking scores" },
        { label: "Alerts", path: "/alerts", keywords: "alerting monitoring notify threshold" },
      ],
    },
    {
      id: "exp-engagement",
      title: "Player engagement",
      collapsed: true,
      items: [
        { label: "Events & updates", path: "/events", keywords: "live events update announcements calendar" },
        { label: "Notifications", path: "/notifications", keywords: "push experience notifications messages" },
        { label: "Badges", path: "/associated-items", also: ["/badges"], keywords: "badge achievements associated items" },
        { label: "Referral rewards", path: "/referral-reward-details", keywords: "invite friends referrals" },
        { label: "Recommendation service", path: "/recommendation-service", keywords: "recommendations personalized content" },
        { label: "Player feedback", path: "/feedback", keywords: "reviews feedback ratings" },
      ],
    },
    {
      id: "exp-money",
      title: "Monetization",
      items: [
        { label: "Monetization overview", path: "/monetization/overview", keywords: "revenue earnings robux" },
        { label: "Passes", path: "/monetization/passes", also: ["/passes"], keywords: "game pass gamepass gamepasses" },
        { label: "Developer products", path: "/monetization/developer-products", also: ["/developer-products"], keywords: "dev products consumables purchases robux" },
        { label: "Subscriptions", path: "/monetization/subscriptions", also: ["/experience-subscriptions"], keywords: "recurring monthly" },
        { label: "Shop", path: "/monetization/shop", keywords: "personalized shop storefront" },
        { label: "Managed pricing", path: "/monetization/managed-pricing", keywords: "price optimization regional pricing dynamic" },
        { label: "Commerce", path: "/monetization/commerce", keywords: "physical products merch" },
        { label: "In-experience ads", path: "/monetization/immersive-ads", keywords: "immersive ads rewarded video placements" },
        { label: "Avatar item commissions", path: "/monetization/avatar-items", keywords: "third-party avatar items affiliate ugc" },
        { label: "Avatar creation tokens", path: "/monetization/avatar-creation-tokens", also: ["/avatar-creation-tokens"], keywords: "avatar creation" },
        { label: "Creator rewards", path: "/monetization/creator-rewards", keywords: "engagement payouts rewards program" },
        { label: "Roblox Plus", path: "/monetization/roblox-plus", keywords: "premium payouts subscribers" },
      ],
    },
    {
      id: "exp-analytics",
      title: "Analytics",
      collapsed: true,
      items: [
        { label: "Retention", path: "/analytics/retention", keywords: "d1 d7 d30 returning cohorts" },
        { label: "Engagement", path: "/analytics/engagement", keywords: "playtime session length dau mau" },
        { label: "Acquisition", path: "/analytics/acquisition", keywords: "discovery impressions home sort traffic sources" },
        { label: "Demographics", path: "/analytics/audience", keywords: "age country platform device audience" },
        { label: "Economy", path: "/analytics/economy", keywords: "in-game currency sources sinks economy events" },
        { label: "Funnels", path: "/analytics/funnels", keywords: "onboarding conversion steps" },
        { label: "Journeys", path: "/analytics/journeys", keywords: "player paths flows" },
        { label: "Explore", path: "/analytics/explore", keywords: "custom query breakdown" },
        { label: "Custom dashboards", path: "/analytics/dashboards", keywords: "dashboard charts tiles" },
      ],
    },
    {
      id: "exp-health",
      title: "Performance & errors",
      collapsed: true,
      items: [
        { label: "Performance", path: "/analytics/performance", keywords: "fps frame rate memory server health stability stats" },
        { label: "Error report", path: "/analytics/errors", keywords: "script errors console logs bugs" },
        { label: "Crashes", path: "/analytics/crashes", keywords: "client crash rate" },
      ],
    },
    {
      id: "exp-services",
      title: "Service usage",
      collapsed: true,
      items: [
        { label: "Memory stores", path: "/analytics/memory-stores", keywords: "memorystore queues sorted maps" },
        { label: "HTTP service", path: "/analytics/http-service", keywords: "httpservice requests external" },
        { label: "Messaging service", path: "/analytics/messaging-service", keywords: "messagingservice cross-server" },
        { label: "Text-to-speech", path: "/analytics/text-to-speech", keywords: "tts voice" },
        { label: "Speech-to-text", path: "/analytics/speech-to-text", keywords: "stt voice transcription" },
        { label: "Video service", path: "/analytics/video-service", keywords: "video" },
        { label: "Generation service", path: "/analytics/generative-ai", keywords: "generative ai genai" },
      ],
    },
    {
      id: "exp-safety",
      title: "Safety & moderation",
      collapsed: true,
      items: [
        { label: "Bans", path: "/safety/bans", keywords: "ban kick moderation players" },
        { label: "Anti-cheat", path: "/safety/anti-cheat", keywords: "exploits cheaters hacks" },
        { label: "Issues & appeals", path: "/safety/issues-and-appeals", keywords: "violations moderation appeal takedown" },
        { label: "Safety overview", path: "/safety/overview", keywords: "safety status" },
        { label: "Collaborator safety", path: "/safety/collaborators", keywords: "collaborators risk" },
        { label: "Chat settings", path: "/chat", keywords: "text chat voice chat communication filter" },
      ],
    },
  ],

  account: [
    {
      id: "acc-creations",
      title: "Creations",
      groupScoped: true,
      items: [
        { label: "Home", path: "/", groupScoped: false, keywords: "home creator hub start overview" },
        { label: "Experiences", path: "/dashboard/creations", keywords: "games my experiences list create new shared" },
        { label: "Avatar items", path: "/dashboard/creations?activeTab=AvatarItems", keywords: "ugc clothing accessories bundles catalog" },
        { label: "Development items", path: "/dashboard/creations?activeTab=Model", keywords: "models meshes audio decals images plugins packages assets inventory" },
        { label: "Share links", path: "/dashboard/creations?activeTab=ShareLink", keywords: "invite links" },
        { label: "Analytics (all experiences)", path: "/dashboard/analytics", keywords: "compare experiences stats" },
      ],
    },
    {
      id: "acc-money",
      title: "Money",
      groupScoped: true,
      collapsed: true,
      items: [
        { label: "Roblox Wallet", path: "/dashboard/roblox-wallet", also: ["/dashboard/finance/overview"], keywords: "finance overview earnings balance" },
        { label: "DevEx (cash out)", path: "/dashboard/devex", keywords: "developer exchange cash out robux to usd money payout" },
        { label: "Transactions", path: "/dashboard/transactions", keywords: "sales purchases history revenue" },
        { label: "Payouts", path: "/dashboard/transactions?paymentType=Payouts", keywords: "group payouts paid" },
        { label: "Payment methods", path: "/dashboard/payments", keywords: "card credit card" },
        { label: "Billing", path: "/dashboard/billing", keywords: "invoices charges" },
        { label: "Account information", path: "/dashboard/account-information", keywords: "legal address tax entity invoicing" },
      ],
    },
    {
      id: "acc-group",
      title: "Group",
      groupOnly: true,
      groupScoped: true,
      items: [
        { label: "Group profile", path: "/dashboard/group/profile", keywords: "name description emblem" },
        { label: "Members", path: "/dashboard/group/members", keywords: "users join requests" },
        { label: "Roles & permissions", path: "/dashboard/group/roles", keywords: "ranks permissions" },
        { label: "Group payouts", path: "/dashboard/group/payouts", keywords: "pay members robux split" },
        { label: "Revenue sharing", path: "/dashboard/group/revenue-share-agreements", keywords: "split percentages agreements" },
        { label: "Group activity history", path: "/dashboard/group/activity-history", keywords: "audit log" },
        { label: "Group moderation", path: "/dashboard/group/moderation", keywords: "wall bans" },
      ],
    },
    {
      id: "acc-promote",
      title: "Ads Manager",
      collapsed: true,
      items: [
        { label: "Manage ads", path: "/advertise/manage", also: ["/advertise"], keywords: "ads manager campaigns sponsor advertise" },
        { label: "Manage ads (classic)", path: "/advertise/classic", keywords: "ads classic legacy campaigns" },
        { label: "Asset library", path: "/advertise/creative-library", keywords: "ad creatives images videos assets" },
        { label: "Ad integrations", path: "/advertise/ad-integrations", keywords: "integrations attribution tracking" },
        { label: "Ad payment settings", path: "/advertise/billing/paymentsettings", keywords: "ads billing credit card payment method" },
        { label: "Ad payment activity", path: "/advertise/billing/paymentactivity", keywords: "ads invoices spend receipts billing history" },
        { label: "Ad account overview", path: "/advertise/account/overview", keywords: "ad account overview" },
        { label: "Campaign forecaster", path: "/advertise/manage?showForecaster=true", keywords: "forecast estimate budget impressions reach" },
        { label: "Sponsored items", path: "https://www.roblox.com/sponsorships/list", keywords: "sponsorships", external: true },
      ],
    },
    {
      id: "acc-ip",
      title: "Licensing & IP",
      groupScoped: true,
      collapsed: true,
      items: [
        { label: "License agreements", path: "/dashboard/license-manager/creator-agreements", keywords: "license manager ip licenses offered requested" },
        { label: "Browse licenses", path: "/explore/licenses", groupScoped: false, keywords: "ip brands licensing explore" },
        { label: "Rights manager", path: "/dashboard/rights-manager", keywords: "copyright claims takedown ip holder" },
      ],
    },
    {
      id: "acc-dev",
      title: "Developer tools",
      groupScoped: true,
      collapsed: true,
      items: [
        { label: "API keys", path: "/dashboard/credentials", keywords: "open cloud credentials tokens" },
        { label: "OAuth 2.0 apps", path: "/dashboard/credentials?activeTab=OAuthTab", keywords: "oauth apps login" },
        { label: "Account webhooks", path: "/settings/webhooks", groupScoped: false, keywords: "webhooks notifications" },
        { label: "Translator portal", path: "/dashboard/translator-portal", groupScoped: false, keywords: "translation localization translator" },
      ],
    },
    {
      id: "acc-settings",
      title: "Settings",
      collapsed: true,
      items: [
        { label: "Preferences", path: "/settings/preferences", keywords: "theme dark light mode language appearance" },
        { label: "Notification settings", path: "/settings/notifications", keywords: "email alerts" },
        { label: "Eligibility", path: "/settings/eligibility", keywords: "unlock requirements id verification paid access public publish" },
        { label: "Data sharing", path: "/settings/data-collection", keywords: "privacy data collection telemetry sharing" },
        { label: "Advanced settings", path: "/settings/advanced", keywords: "advanced" },
      ],
    },
  ],

  learn: [
    {
      id: "learn-docs",
      title: "Learn",
      collapsed: true,
      items: [
        { label: "Documentation", path: "https://create.roblox.com/docs", keywords: "docs help guides" },
        { label: "Get started", path: "https://create.roblox.com/docs/get-started", keywords: "beginner tutorial" },
        { label: "Tutorials", path: "https://create.roblox.com/docs/tutorials", keywords: "learn guides" },
        { label: "Engine API reference", path: "https://create.roblox.com/docs/reference/engine", keywords: "luau classes api reference scripting" },
        { label: "Open Cloud API", path: "https://create.roblox.com/docs/cloud", keywords: "rest api web" },
        { label: "Changelog", path: "/updates", keywords: "release notes what's new updates" },
        { label: "Roadmap", path: "/updates/roadmap", keywords: "upcoming features" },
      ],
    },
    {
      id: "learn-community",
      title: "Community & resources",
      collapsed: true,
      items: [
        { label: "DevForum", path: "https://devforum.roblox.com", keywords: "forum community help questions", external: true },
        { label: "Talent Hub", path: "https://create.roblox.com/talent", keywords: "hire jobs team" },
        { label: "Creator programs", path: "/build", keywords: "programs accelerator fund" },
        { label: "Creator Rewards program", path: "/rewards", keywords: "rewards program" },
        { label: "Creator Store", path: "https://create.roblox.com/store/", keywords: "toolbox marketplace store assets" },
        { label: "Creator Store: Models", path: "https://create.roblox.com/store/models", keywords: "toolbox marketplace free models" },
        { label: "Creator Store: Plugins", path: "https://create.roblox.com/store/category/plugins", keywords: "studio plugins" },
        { label: "Creator Store: Audio", path: "https://create.roblox.com/store/audio", keywords: "sounds music sfx" },
        { label: "Creator Store: Decals", path: "https://create.roblox.com/store/category/2d/decals", keywords: "images textures" },
        { label: "Roblox.com", path: "https://www.roblox.com/", keywords: "main site roblox player website", external: true },
      ],
    },
  ],
};
