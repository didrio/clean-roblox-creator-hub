/* global RCN_AI_GUIDE, chrome */
(() => {
  const FILENAME = "roblox-creator-hub-clean-ui.md";
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

  const toggleEl = document.getElementById("enabled-toggle");
  const statusEl = document.getElementById("toggle-status");
  const downloadBtn = document.getElementById("download-btn");
  const copyBtn = document.getElementById("copy-btn");
  const feedbackEl = document.getElementById("feedback");
  const versionEl = document.getElementById("version");
  const kbdEl = document.getElementById("kbd-shortcut");

  if (kbdEl) kbdEl.textContent = isMac ? "⌘K" : "Ctrl+K";

  try {
    const manifest = globalThis.chrome?.runtime?.getManifest?.();
    if (manifest?.version && versionEl) versionEl.textContent = "v" + manifest.version;
  } catch {
    /* keep static fallback */
  }

  let feedbackTimer = null;
  function showFeedback(msg) {
    feedbackEl.textContent = msg;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      feedbackEl.textContent = "";
    }, 2400);
  }

  function renderToggleState(enabled) {
    toggleEl.checked = enabled;
    statusEl.textContent = enabled ? "Active on create.roblox.com" : "Showing Roblox's original menu";
  }

  async function loadPrefs() {
    try {
      if (globalThis.chrome?.storage?.local) {
        const res = await chrome.storage.local.get("prefs");
        return res.prefs || {};
      }
      const raw = localStorage.getItem("rcn:prefs");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  async function savePrefs(prefs) {
    try {
      if (globalThis.chrome?.storage?.local) {
        await chrome.storage.local.set({ prefs });
      } else {
        localStorage.setItem("rcn:prefs", JSON.stringify(prefs));
      }
    } catch {
      /* ignore */
    }
  }

  loadPrefs().then((prefs) => renderToggleState(!prefs.native));

  toggleEl.addEventListener("change", async () => {
    const enabled = toggleEl.checked;
    renderToggleState(enabled);
    const prefs = await loadPrefs();
    prefs.native = !enabled;
    await savePrefs(prefs);
  });

  downloadBtn.addEventListener("click", () => {
    const blob = new Blob([RCN_AI_GUIDE], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = FILENAME;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showFeedback(`Downloaded ${FILENAME}`);
  });

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(RCN_AI_GUIDE);
      showFeedback("Copied AI guide to clipboard");
    } catch {
      showFeedback("Could not copy — try Download .md instead");
    }
  });
})();
