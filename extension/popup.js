"use strict";

const statusLine = document.getElementById("status");
const chineseInput = document.getElementById("chinese");

function render({ tone, chinese }) {
  document.querySelector('input[value="' + tone + '"]').checked = true;
  chineseInput.checked = chinese;
}

flowPreferences.watch(render);

async function save(patch) {
  try {
    await chrome.storage.sync.set(patch);
    statusLine.textContent = Object.hasOwn(patch, "chinese")
      ? "已保存，语言下次打开时生效"
      : "配色已保存";
  } catch {
    statusLine.textContent = "保存失败，请重新打开扩展再试";
    render(await flowPreferences.read().catch(() => flowPreferences.defaults));
  }
}

document.querySelector("fieldset").addEventListener("change", (event) => {
  save({ tone: event.target.value });
});
chineseInput.addEventListener("change", () => save({ chinese: chineseInput.checked }));
document.getElementById("reset").addEventListener("click", () => save(flowPreferences.defaults));
