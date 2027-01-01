import assert from "node:assert/strict";
import { resolve } from "node:path";
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";

const dir = resolve(process.env.FLOW_TEST_DIR || "extension");
const channel = process.env.FLOW_TEST_CHANNEL || "chromium";
const host = "https://flow.google.com";
const errors = [];
let context;
let popup;
let page;

function fixture(language) {
  return `<!doctype html>
    <html lang="${language}" class="dark-theme other">
    <head><style>
      .dark-theme { color-scheme:dark; background: black; }
      flow-header-user-icon svg { color: white; fill: white; }
      .compact-layout { display: flex; flex-direction: column; }
      .agent-card { border-radius: 28px; }
      .base-prompt-box { background: #202124; color: white; border-radius: 28px; }
      .base-prompt-box:has(.ProseMirror:focus-visible) { outline: 2px solid black; }
    </style></head>
    <body class="dark-theme">
      <flow-app-header>
        <a class="header-get-app-button"><span>Download app</span></a>
        <flow-header-user-icon>
          <a href="https://www.google.com/intl/${language}/about/products" role="button">
            <svg width="24" height="24"><path id="apps" d="M4 4h4v4H4z"/></svg>
          </a>
          <a href="/account"><svg width="24" height="24"><circle id="avatar" r="8"/></svg></a>
        </flow-header-user-icon>
      </flow-app-header>
      <flow-quick-action-card>
        <button class="quick-action-card-title">  Extend Video </button>
        <span class="quick-action-card-desc">Extend your clip for up to 10 seconds</span>
        <span class="quick-action-card-title" contenteditable="true">Watch</span>
      </flow-quick-action-card>
      <flow-compact-promotion-banner-card>
        <span class="compact-banner-headline-text">A more powerful Flow</span>
        <button class="compact-banner-dismiss-button" aria-label="Dismiss A more powerful Flow banner"></button>
      </flow-compact-promotion-banner-card>
      <flow-project-card><span class="project-title-text">Extend Video</span></flow-project-card>
      <flow-creative-agent-prompt-box>
        <div class="compact-layout">
          <div class="prompt-box-anchor">
            <flow-base-prompt-box>
              <div class="base-prompt-box compact single-row"><flow-rich-text-editor>
                <div class="ProseMirror" contenteditable="true" role="textbox">Relight</div>
              </flow-rich-text-editor></div>
            </flow-base-prompt-box>
          </div>
        </div>
      </flow-creative-agent-prompt-box>
      <input value="Download app"><textarea>Watch</textarea>
      <canvas></canvas><video></video><img alt="Watch">
    </body></html>`;
}

async function waitForTone(tone, target = page) {
  await target.waitForFunction(expected =>
    (document.documentElement.dataset.flowLight || "site") === expected, tone);
}

async function waitForRule(enabled) {
  await popup.waitForFunction(async expected =>
    (await chrome.declarativeNetRequest.getEnabledRulesets()).includes("chinese") === expected,
  enabled);
}

before(async () => {
  // Use an empty temporary browser profile. Branded Chrome requires the test API
  // over Playwright's private pipe instead of command-line extension loading.
  context = await chromium.launchPersistentContext("", {
    headless: true,
    channel,
    ignoreDefaultArgs: ["--disable-extensions"],
    args: channel === "chrome"
      ? ["--enable-unsafe-extension-debugging"]
      : ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
  });
  context.setDefaultTimeout(7000);
  context.on("weberror", event => errors.push(event.error().message));
  if (channel === "chrome") {
    const session = await context.browser().newBrowserCDPSession();
    await session.send("Extensions.loadUnpacked", { path: dir });
    await session.detach();
  }
  const isExtension = worker => worker.url().endsWith("/background.js");
  const worker = context.serviceWorkers().find(isExtension)
    ?? await context.waitForEvent("serviceworker", { predicate: isExtension });
  const id = new URL(worker.url()).host;
  console.log("Browser", context.browser().version(), "extension", id);
  popup = await context.newPage();
  await popup.goto("chrome-extension://" + id + "/popup.html");
  await popup.locator('input[value="mist"]:checked').waitFor({ state: "attached" });
  await waitForRule(true);

  // Real extension rules run before these local responses. No requests reach Google.
  await context.route(/^https?:/, route => {
    const url = new URL(route.request().url());
    const lang = url.searchParams.get("hl") === "zh-CN" ? "zh-CN" : "en";
    return route.fulfill({ contentType: "text/html; charset=utf-8", body: fixture(lang) });
  });
  page = await context.newPage();
});

after(async () => {
  await context?.close();
  assert.deepEqual(errors, []);
});

test("only Flow home and project navigations receive a locale, preserving links", async () => {
  for (const [path, expected] of [
    ["/", "/?hl=zh-CN"],
    ["/?src=bookmark#start", "/?src=bookmark&hl=zh-CN#start"],
    ["/project/mock?tab=a%2Bb&item=2#keep", "/project/mock?tab=a%2Bb&item=2&hl=zh-CN#keep"],
    ["/project/mock/scene/4", "/project/mock/scene/4?hl=zh-CN"],
    ["/project/mock?src=link&hl=en", "/project/mock?src=link&hl=en"],
    ["/?hl=zh-CN&src=direct", "/?hl=zh-CN&src=direct"],
    ["/u/2/?pli=1&hl=zh-CN", "/u/2/?pli=1&hl=zh-CN"],
    ["/u/0/", "/u/0/?hl=zh-CN"],
    ["/u/2/?pli=1#start", "/u/2/?pli=1&hl=zh-CN#start"],
    ["/u/12/project/mock/scene/4?item=2#keep", "/u/12/project/mock/scene/4?item=2&hl=zh-CN#keep"],
    ["/u/1/project/mock?src=link&hl=en", "/u/1/project/mock?src=link&hl=en"],
  ]) {
    await page.goto(host + path);
    await waitForTone("mist");
    assert.equal(page.url(), host + expected);
    const title = (await page.locator("button.quick-action-card-title").textContent()).trim();
    assert.equal(title, expected.includes("hl=en") ? "Extend Video" : "延长视频");
  }
  for (const url of [
    host + "/academy", host + "/api/generate", "https://example.org/project/mock",
    host + "/u/2/academy/", host + "/u/2/api/generate", host + "/u/abc/project/mock",
    host + "/u/2/other/project/mock", host + "/u/2/privacy/?hl=zh-CN",
  ]) {
    await page.goto(url);
    assert.equal(page.url(), url);
    assert.equal(await page.locator("html").getAttribute("class"), "dark-theme other");
    assert.equal(await page.locator("html").getAttribute("data-flow-light"), null);
  }
});

test("only UI text changes and input, project title and original media stay untouched", async () => {
  await page.goto(host + "/");
  await waitForTone("mist");
  assert.equal(await page.locator("button.quick-action-card-title").textContent(), "  延长视频 ");
  assert.equal(await page.locator(".compact-banner-dismiss-button").getAttribute("aria-label"),
    "关闭“更强大的 Flow”横幅");
  assert.equal(await page.locator("flow-app-header .header-get-app-button").innerText(), "下载应用");
  assert.equal(await page.locator(".project-title-text").innerText(), "Extend Video");
  assert.equal(await page.locator(".ProseMirror").innerText(), "Relight");
  assert.equal(await page.locator("span[contenteditable]").innerText(), "Watch");
  assert.equal(await page.locator("input").inputValue(), "Download app");
  assert.equal(await page.locator("textarea").inputValue(), "Watch");
  assert.equal(await page.locator(".base-prompt-box").evaluate(n => getComputedStyle(n).backgroundColor),
    "rgb(255, 255, 255)");
  assert.deepEqual(await page.locator("canvas,video,img").evaluateAll(nodes =>
    nodes.map(n => getComputedStyle(n).filter)), ["none", "none", "none"]);
  const requestUrl = await page.evaluate(async () => (await fetch("/project/test?resource=1")).url);
  assert.equal(requestUrl, host + "/project/test?resource=1");
});

test("the app launcher is black in all light palettes without recoloring the avatar", async () => {
  const fills = () => page.locator("#apps, #avatar").evaluateAll(
    nodes => nodes.map(node => getComputedStyle(node).fill));
  for (const tone of ["mist", "warm", "paper", "site", "mist"]) {
    await popup.locator("." + tone).click();
    await waitForTone(tone);
    const white = "rgb(255, 255, 255)";
    assert.deepEqual(await fills(), [tone === "site" ? white : "rgb(0, 0, 0)", white]);
  }
});

test("standalone composer has no rectangular backing, while the conversation card stays rounded", async () => {
  const wrapper = page.locator(".compact-layout");
  const surface = () => wrapper.evaluate(el => {
    const style = getComputedStyle(el);
    return [style.backgroundColor, style.boxShadow, style.borderRadius];
  });
  const bare = ["rgba(0, 0, 0, 0)", "none", "0px"];
  assert.deepEqual(await surface(), bare);
  await page.locator(".ProseMirror").focus();
  assert.deepEqual(await surface(), bare);
  const field = page.locator(".base-prompt-box");
  assert.deepEqual(await field.evaluate(el => {
    const style = getComputedStyle(el);
    return [style.backgroundColor, style.borderRadius, style.outlineColor];
  }), ["rgb(255, 255, 255)", "28px", "rgb(35, 92, 168)"]);
  await wrapper.evaluate(el => {
    el.classList.add("agent-card");
    el.insertAdjacentHTML("afterbegin", '<div class="card-session-header">New chat</div>');
  });
  const [background, shadow, radius] = await surface();
  assert.equal(background, "rgb(237, 242, 249)");
  assert.match(shadow, /inset/);
  assert.equal(radius, "28px");
  await wrapper.evaluate(el => {
    el.querySelector(".card-session-header").remove();
    el.classList.remove("agent-card");
  });
  assert.deepEqual(await surface(), bare);
});

test("dynamically inserted settings and updated percentages are translated", async () => {
  await page.evaluate(() => {
    history.pushState(null, "", "/project/mock");
    document.body.insertAdjacentHTML("beforeend", `
      <flow-settings-dialog><span class="agent-settings-title">Agent settings for this project</span></flow-settings-dialog>
      <div class="agent-settings-popover"><span class="radio-option-status-line">100% remaining</span></div>`);
    document.body.classList.add("dark-theme", "cdk-global-scrollblock");
    document.documentElement.className = "other dark-theme";
  });
  await page.locator("html.light-theme:not(.dark-theme) body.light-theme:not(.dark-theme)").waitFor();
  assert.equal(await page.locator(".agent-settings-title").textContent(), "此项目的智能体设置");
  assert.equal(await page.locator(".radio-option-status-line").textContent(), "剩余 100%");
  await page.locator(".radio-option-status-line").evaluate(el => { el.firstChild.data = "47.5% remaining"; });
  await page.getByText("剩余 47.5%", { exact: true }).waitFor();
  await page.locator("button.quick-action-card-title").evaluate(el => { el.textContent = "Relight"; });
  await page.getByRole("button", { name: "重新打光" }).waitFor();
});

test("popup changes both tabs live, keeps the draft, and restores native classes", async () => {
  const second = await context.newPage();
  await second.goto(host + "/u/2/project/second");
  await waitForTone("mist", second);
  await page.locator(".ProseMirror").fill("Watch my unsubmitted draft");
  for (const [tone, color] of [["warm", "rgb(250, 247, 240)"], ["paper", "rgb(255, 255, 255)"], ["site", "rgb(0, 0, 0)"]]) {
    await popup.locator("." + tone).click();
    await waitForTone(tone);
    await waitForTone(tone, second);
    assert.equal(await page.locator("html").evaluate(el => getComputedStyle(el).backgroundColor), color);
  }
  assert.equal(await page.locator("body.dark-theme.cdk-global-scrollblock").count(), 1);
  assert.equal(await page.locator("html.other.dark-theme:not(.light-theme)").count(), 1);
  assert.equal(await page.locator(".ProseMirror").innerText(), "Watch my unsubmitted draft");
  await second.close();
});

test("language can be disabled without reloading, and reset reenables the rules", async () => {
  const original = page.url();
  await popup.locator("#chinese").uncheck();
  await waitForRule(false);
  await page.locator(".radio-option-status-line").getByText("47.5% remaining").waitFor();
  assert.equal(page.url(), original);
  assert.equal(await page.locator(".ProseMirror").innerText(), "Watch my unsubmitted draft");
  assert.equal(await page.locator(".compact-banner-dismiss-button").getAttribute("aria-label"),
    "Dismiss A more powerful Flow banner");
  await page.goto(host + "/project/new");
  assert.equal(page.url(), host + "/project/new");
  assert.equal(await page.locator("html").getAttribute("class"), "dark-theme other");
  await popup.reload();
  await popup.locator("input[value=site]:checked").waitFor({ state: "attached" });
  assert.equal(await popup.locator("#chinese").isChecked(), false);
  await popup.getByRole("button", { name: "恢复默认" }).click();
  await waitForRule(true);
  await waitForTone("mist");
  await page.reload();
  assert.equal(page.url(), host + "/project/new?hl=zh-CN");
  await page.locator("flow-app-header").getByText("下载应用").waitFor();
});
