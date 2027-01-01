"use strict";

(() => {
  // Manifest wildcards can span multiple segments and cannot require a numeric account.
  if (!/^\/(?:u\/\d+\/)?(?:project\/.+)?$/.test(location.pathname)) return;

  const html = document.documentElement;
  const originals = new Map();
  let tone = "site";
  let localize = false;

  // Angular can apply a dark class after bootstrap or replace the body on navigation.
  const themeObserver = new MutationObserver(applyTheme);
  const bodyObserver = new MutationObserver(() => {
    applyTheme();
    flowTranslations.observe(document.body, localize);
  });

  function applyTheme() {
    themeObserver.disconnect();
    const roots = [html, document.body].filter(Boolean);
    for (const element of originals.keys()) {
      if (!roots.includes(element)) originals.delete(element);
    }
    for (const element of roots) {
      const classes = element.classList;
      if (tone === "site") {
        const original = originals.get(element);
        if (!original) continue;
        classes.toggle("dark-theme", original.dark);
        classes.toggle("light-theme", original.light);
        originals.delete(element);
        continue;
      }
      if (!originals.has(element) || classes.contains("dark-theme")) {
        originals.set(element, {
          dark: classes.contains("dark-theme"),
          light: classes.contains("light-theme") && !classes.contains("dark-theme"),
        });
      }
      if (classes.contains("dark-theme")) classes.remove("dark-theme");
      if (!classes.contains("light-theme")) classes.add("light-theme");
      themeObserver.observe(element, { attributes: true, attributeFilter: ["class"] });
    }
    if (tone === "site") delete html.dataset.flowLight;
    else html.dataset.flowLight = tone;
  }

  function syncLanguage(enabled) {
    const language = html.lang || new URLSearchParams(location.search).get("hl") || "";
    localize = enabled && /^zh(?:-cn|-hans)?$/i.test(language);
    flowTranslations.observe(document.body, localize);
  }

  let chinese;
  bodyObserver.observe(html, { childList: true });
  new MutationObserver(() => syncLanguage(chinese)).observe(html, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  flowPreferences.watch((prefs) => {
    tone = prefs.tone;
    chinese = prefs.chinese;
    applyTheme();
    syncLanguage(chinese);
  });
})();
