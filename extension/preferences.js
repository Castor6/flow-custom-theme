"use strict";

// The same stored values drive the popup, content script and locale rule.
const flowPreferences = {
  defaults: { tone: "mist", chinese: true },

  async read() {
    const { tone, chinese } = await chrome.storage.sync.get(this.defaults);
    return {
      tone: ["mist", "paper", "warm", "site"].includes(tone) ? tone : this.defaults.tone,
      chinese: chinese !== false,
    };
  },

  watch(render) {
    let revision = 0;
    const refresh = async () => {
      const request = ++revision;
      const prefs = await this.read().catch(() => this.defaults);
      if (request === revision) render(prefs);
    };
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "sync" && (changes.tone || changes.chinese)) refresh();
    });
    refresh();
  },
};
