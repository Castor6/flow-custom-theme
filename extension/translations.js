"use strict";

const flowTranslations = (() => {
  const messages = new Map([
    ["Download app", "下载应用"],
    ["A more powerful Flow", "更强大的 Flow"],
    ["Introducing Nano Banana 3", "全新 Nano Banana 3"],
    ["Meet the new image editor", "全新图片编辑器"],
    ["Try deep thinking", "试试深度思考"],
    ["Try it", "立即体验"],
    ["Watch", "观看演示"],
    ["Extend Video", "延长视频"],
    ["Relight", "重新打光"],
    ["Make an image from your idea or reference", "根据创意或参考图生成图片"],
    ["Turn your idea or image into a video clip", "将创意或图片变成视频短片"],
    ["Change any detail you want in your image", "修改图片中的任意细节"],
    ["Bring a still image to life with natural motion and camera moves", "为静态图片添加自然动作和运镜"],
    ["Build your character, portrait to full body", "从肖像到全身，打造你的角色"],
    ["Give your image a preset or custom look", "为图片应用预设或自定义风格"],
    ["Change your clip’s look and keep its motion", "改变视频风格，保留原有动作"],
    ["Swap a person, pet, or object in your photo", "替换照片中的人物、宠物或物品"],
    ["Cut out your subject as a transparent PNG", "抠出主体并保存为透明背景 PNG"],
    ["Extend your clip for up to 10 seconds", "视频最多可再延长 10 秒"],
    ["Design a poster around your text and idea", "根据文字和创意设计海报"],
    ["See yourself in any outfit from a photo", "用照片试穿不同服装"],
    ["Relight your photo in a new look", "调整照片光照，营造全新氛围"],
    ["Erase people or objects from your image", "移除图片中的人物或物品"],
    ["Agent settings for this project", "此项目的智能体设置"],
    ["Quick generation, brainstorming, and everyday edits. Powered by Gemini Hydrogen",
      "快速生成、创意构思和日常编辑。使用 Gemini Hydrogen。"],
    ["Multi-step videos, code, web research, and voiceovers. Powered by Gemini Neon",
      "分步制作视频、编写代码、联网调研和配音。使用 Gemini Neon。"],
  ]);

  // Only known UI labels are eligible. Never walk prompt text, names or media captions.
  const labels = [
    "flow-app-header a.header-get-app-button span",
    "flow-compact-promotion-banner-card .compact-banner-headline-text",
    "flow-compact-promotion-banner-card .compact-banner-cta-label",
    "flow-compact-promotion-banner-card .compact-banner-dismiss-button",
    "flow-quick-action-card .quick-action-card-title",
    "flow-quick-action-card .quick-action-card-desc",
    "flow-settings-dialog .agent-settings-title",
    ":is(.agent-settings-popover, flow-settings-dialog) .radio-option-caption",
    ":is(.agent-settings-popover, flow-settings-dialog) .radio-option-status-line",
  ].join(",");
  const excluded = "[contenteditable],input,textarea,[role=textbox],.ProseMirror,flow-editable-text,flow-project-card,flow-rich-text-editor";
  const previous = new WeakMap();
  let body = null;

  function translate(label, enabled) {
    if (label.closest(excluded)) return;
    for (const node of label.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const last = previous.get(node);
      if (last && node.data === last.translated) {
        if (!enabled) {
          node.data = last.original;
          previous.delete(node);
        }
        continue;
      }
      if (!enabled) continue;
      const key = node.data.trim();
      const remaining = label.matches(".radio-option-status-line")
        ? key.match(/^(\d{1,3}(?:\.\d+)?%) remaining$/i) : null;
      const message = remaining ? "剩余 " + remaining[1] : messages.get(key);
      if (!message) continue;
      const translated = node.data.replace(key, message);
      previous.set(node, { original: node.data, translated });
      node.data = translated;
    }
    if (!label.matches(".compact-banner-dismiss-button")) return;
    const text = label.getAttribute("aria-label");
    const last = previous.get(label);
    if (!enabled && last && text === last.translated) {
      label.setAttribute("aria-label", last.original);
      previous.delete(label);
    } else if (enabled && text) {
      const headline = text.match(/^Dismiss (.+) banner$/)?.[1];
      if (messages.has(headline)) {
        const translated = "关闭“" + messages.get(headline) + "”横幅";
        previous.set(label, { original: text, translated });
        label.setAttribute("aria-label", translated);
      }
    }
  }

  function collect(root, hits) {
    if (root.nodeType === Node.ELEMENT_NODE) {
      if (root.matches(labels)) hits.add(root);
      if (root.childElementCount) {
        for (const label of root.querySelectorAll(labels)) hits.add(label);
      }
    } else if (root.nodeType === Node.TEXT_NODE && root.parentElement?.matches(labels)) {
      hits.add(root.parentElement);
    }
  }

  const observer = new MutationObserver((changes) => {
    const hits = new Set();
    for (const change of changes) {
      if (change.type === "childList") {
        for (const node of change.addedNodes) collect(node, hits);
      } else if (change.type === "characterData") {
        collect(change.target, hits);
      } else if (change.target.matches(labels)) {
        hits.add(change.target);
      }
    }
    for (const label of hits) translate(label, true);
  });

  return {
    observe(root, enabled) {
      const next = enabled ? root : null;
      if (body === next) return;
      observer.disconnect();
      if (body?.isConnected) {
        for (const label of body.querySelectorAll(labels)) translate(label, false);
      }
      body = next;
      if (!body) return;
      for (const label of body.querySelectorAll(labels)) translate(label, true);
      observer.observe(body, {
        subtree: true, childList: true, characterData: true,
        attributes: true, attributeFilter: ["aria-label"],
      });
    },
  };
})();
