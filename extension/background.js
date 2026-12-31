"use strict";

importScripts("preferences.js");

// Static rules run before navigation, so switching languages never reloads a live editor.
async function updateLanguageRule() {
  const { chinese } = await flowPreferences.read();
  await chrome.declarativeNetRequest.updateEnabledRulesets({
    enableRulesetIds: chinese ? ["chinese"] : [],
    disableRulesetIds: chinese ? [] : ["chinese"],
  });
}

chrome.runtime.onInstalled.addListener(updateLanguageRule);
chrome.runtime.onStartup.addListener(updateLanguageRule);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.chinese) updateLanguageRule();
});
